"""Animate the approved MuzMesh ember icon. Frame 0 is the source image, untouched.

Usage: animate_icon.py <source.png> <out_dir>
Loop: 6 s at 30 fps. Layers: curtain shimmer, rim breathe, eye glance, blink.
"""
import sys, math, pathlib
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], pathlib.Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
FPS, T = 30, 6.0
N = int(FPS * T)

im = Image.open(SRC).convert("RGB")
W, H = im.size
base = np.asarray(im).astype(np.float32)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# Rim circle measured from the source: top (627,447), meets the tile edges at y~720.
CX, CY, R = 627.0, 962.7, 515.7
dist = np.sqrt((xx - CX) ** 2 + (yy - CY) ** 2)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# Curtain weight: outside the dome, above the lower tile area, fading out right at the rim.
curtain_w = smooth(R + 4, R + 40, dist) * smooth(780, 640, yy)
disp_w = curtain_w * smooth(250, 360, yy) * smooth(180, 250, xx) * smooth(1074, 1004, xx)
# Rim band weight.
rim_w = np.exp(-((dist - R) / 16.0) ** 2) * smooth(800, 700, yy)


def s(x, t):
    """Periodic column signal, zero at t=0 after subtracting its rest state."""
    ph = x / 95.0
    a = math.sin(2 * math.pi * (ph + t / T * 1)) * 0.6
    b = math.sin(2 * math.pi * (ph * 2.3 + 0.7 - t / T * 2)) * 0.3
    c = math.sin(2 * math.pi * (ph * 0.45 + 0.2 + t / T * 1)) * 0.5
    return a + b + c


def curtain_field(t):
    col = np.arange(W, dtype=np.float32)
    f = np.array([s(x, t) - s(x, 0.0) for x in col], dtype=np.float32)
    return f  # shape (W,)


def bump(t, t0, t1):
    if t <= t0 or t >= t1:
        return 0.0
    return math.sin(math.pi * (t - t0) / (t1 - t0)) ** 2


# ---- eyes: masks cut from the source ----
EYES = [(470, 640, 640, 900), (700, 595, 870, 855)]  # x0,y0,x1,y1 padded boxes
eye_data = []
luma = base.mean(axis=2)
for (x0, y0, x1, y1) in EYES:
    crop = base[y0:y1, x0:x1]
    l = luma[y0:y1, x0:x1]
    m = smooth(3, 12, l)
    # keep only the biggest blob around the centre by trimming the box edge
    m[:6, :] = 0; m[-6:, :] = 0; m[:, :6] = 0; m[:, -6:] = 0
    ys, xs = np.nonzero(m > 0.5)
    cy_, cx_ = ys.mean(), xs.mean()
    # background colour: median of dark pixels in the box
    from PIL import ImageFilter
    # inpaint: normalised blur of the surroundings, so the hole matches the dome around it
    keep = (1 - np.clip(m * 4, 0, 1)).astype(np.float32)
    def blur(a, r):
        k = np.exp(-0.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2).astype(np.float32); k /= k.sum()
        a = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, mode="edge"), k, "valid"), 0, a)
        return np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3 * r, mode="edge"), k, "valid"), 1, a).astype(np.float32)
    num = np.stack([blur((crop[..., c] * keep).astype(np.float32), 22) for c in range(3)], -1)
    den = blur(keep, 22)[..., None] + 1e-4
    bgfill = num / den
    dark = crop[m < 0.02]
    sd = dark.std(axis=0)
    rng = np.random.default_rng(7)
    bgfill = np.clip(bgfill + rng.normal(0, 1, crop.shape) * sd, 0, 255).astype(np.float32)
    bg = bgfill
    eye_data.append(dict(box=(x0, y0, x1, y1), crop=crop, mask=m, cx=cx_, cy=cy_, bg=bgfill))


def render(t):
    out = base.copy()
    if t == 0:
        return out

    # curtain shimmer: vertical displacement + brightness, per column
    f = curtain_field(t)
    def wave(kx, ky, cyc, ph):
        a = 2 * math.pi * (xx / kx - yy / ky + ph)
        return np.sin(a + 2 * math.pi * cyc * t / T) - np.sin(a)
    # flames rising: two travelling waves, zero at t=0
    w1 = wave(120.0, 340.0, 2, 0.1)
    w2 = wave(61.0, 210.0, 3, 0.45)
    flame = 0.6 * w1 + 0.4 * w2
    disp = (f * 9.0)[None, :] + flame * 6.0  # px
    sy = np.clip(yy + disp * disp_w, 0, H - 1)
    y0 = np.floor(sy).astype(int)
    y1 = np.minimum(y0 + 1, H - 1)
    fr = (sy - y0)[..., None]
    shifted = base[y0, xx.astype(int)] * (1 - fr) + base[y1, xx.astype(int)] * fr
    out = shifted
    gain = 1.0 + ((0.28 * f)[None, :] + 0.30 * flame) * curtain_w
    gain = np.clip(gain, 0.35, 1.9)
    out = out * gain[..., None]

    # rim breathe
    breathe = (1 - math.cos(2 * math.pi * t / T)) / 2  # 0 at t=0
    out = out * (1.0 + 0.16 * breathe * rim_w)[..., None]
    # slight whole-curtain swell
    out = out * (1.0 + 0.14 * breathe * curtain_w)[..., None]

    # eyes: glance + blink
    glance = bump(t, 1.2, 3.0)
    gx = 7.0 * glance
    gy = -2.5 * glance
    blink = max(bump(t, 4.3, 4.65), bump(t, 4.85, 5.1))
    sy_scale = 1.0 - 0.9 * blink
    if glance == 0 and blink == 0:
        return np.clip(out, 0, 255)
    for e in eye_data:
        x0, y0, x1, y1 = e["box"]
        crop, mask, cx, cy, bg = e["crop"], e["mask"], e["cx"], e["cy"], e["bg"]
        # erase the eye on the box with its background colour (plus original grain)
        region = out[y0:y1, x0:x1]
        erased = region * (1 - mask[..., None]) + bg * mask[..., None]
        # inverse affine for translate + y scale about the eye centre
        eye_img = Image.fromarray(np.clip(crop, 0, 255).astype(np.uint8))
        mk_img = Image.fromarray((mask * 255).astype(np.uint8))
        sc = max(sy_scale, 0.05)
        a, b, c = 1, 0, -gx
        d, e_, f_ = 0, 1 / sc, cy - (cy + gy) / sc
        eye_t = np.asarray(eye_img.transform(eye_img.size, Image.AFFINE, (a, b, c, d, e_, f_), Image.BICUBIC)).astype(np.float32)
        mk_t = np.asarray(mk_img.transform(mk_img.size, Image.AFFINE, (a, b, c, d, e_, f_), Image.BICUBIC)).astype(np.float32)[..., None] / 255
        out[y0:y1, x0:x1] = erased * (1 - mk_t) + eye_t * mk_t
    return np.clip(out, 0, 255)


for i in range(N):
    t = i / FPS
    frame = render(t)
    Image.fromarray(np.rint(frame).astype(np.uint8)).save(OUT / f"f{i:04d}.png")
print("frames", N)
