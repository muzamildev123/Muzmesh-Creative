"""Animate the MuzMesh ember star icon with a soft glow. Frame 0 is the source image, untouched.

Usage: animate_star.py <source.png> <out.mp4>
Loop: 8 s at 30 fps. Layers: soft rising glow (slow travelling waves), gentle rim breathe.
Needs Pillow, numpy and ffmpeg.
"""
import sys, math, subprocess
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], sys.argv[2]
FPS, T = 30, 8.0
N = int(FPS * T)

im = Image.open(SRC).convert("RGB")
W, H = im.size
base = np.asarray(im).astype(np.float32)
R_, G_, B_ = base[..., 0], base[..., 1], base[..., 2]
luma = base.mean(axis=2)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
xi = xx.astype(int)


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def box(a, r):
    """Separable box blur, edge-padded, radius r."""
    k = 2 * r + 1
    for ax in (0, 1):
        p = np.pad(a, [(r + 1, r) if i == ax else (0, 0) for i in range(2)], mode="edge")
        c = np.cumsum(p, axis=ax, dtype=np.float64)
        a = ((np.take(c, range(k, c.shape[ax]), axis=ax) - np.take(c, range(0, c.shape[ax] - k), axis=ax)) / k).astype(np.float32)
    return a


def blur(a, r):
    r = max(1, int(r / 1.7))
    for _ in range(3):
        a = box(a, r)
    return a


# Rim line = the thin bright outline; curtain = orange light that is not the rim.
rim = smooth(95, 150, luma)
orange = smooth(6, 34, R_ - B_)
rim_near = blur(rim, 12)                       # soft halo of the rim
rim_wide = blur(rim, 30)
rim_band = np.clip(rim_near * 2.2, 0, 1)       # weight for the breathe on the rim

# Row of the first rim hit per column (top of the star); columns without a hit are outside the star.
hit = rim > 0.5
has = hit.any(axis=0)
first = np.where(has, hit.argmax(axis=0), H).astype(np.float32)
above_rim = (yy < first[None, :] + 4).astype(np.float32)
above_rim = blur(above_rim, 6)

curtain_w = orange * above_rim * smooth(1150, 900, yy)
disp_w = curtain_w * (1 - smooth(0.03, 0.22, rim_wide)) * smooth(400, 560, yy)


def s(x, t):
    ph = x / 190.0
    a = math.sin(2 * math.pi * (ph + t / T)) * 0.6
    b = math.sin(2 * math.pi * (ph * 2.1 + 0.7 - 2 * t / T)) * 0.3
    c = math.sin(2 * math.pi * (ph * 0.45 + 0.2 + t / T)) * 0.5
    return a + b + c


col = np.arange(W, dtype=np.float32)
s0 = np.array([s(x, 0.0) for x in col], dtype=np.float32)


def frame(t):
    if t == 0:
        return base
    f = np.array([s(x, t) for x in col], dtype=np.float32) - s0

    def wave(kx, ky, cyc, ph):
        a = 2 * math.pi * (xx / kx - yy / ky + ph)
        return np.sin(a + 2 * math.pi * cyc * t / T) - np.sin(a)

    flame = 0.65 * wave(300.0, 700.0, 1, 0.1) + 0.35 * wave(150.0, 460.0, 2, 0.45)
    disp = (f * 5.0)[None, :] + flame * 5.0
    sy = np.clip(yy + disp * disp_w, 0, H - 1)
    y0 = np.floor(sy).astype(int)
    y1 = np.minimum(y0 + 1, H - 1)
    fr = (sy - y0)[..., None]
    out = base[y0, xi] * (1 - fr) + base[y1, xi] * fr

    gain = 1.0 + ((0.10 * f)[None, :] + 0.12 * flame) * curtain_w
    out = out * np.clip(gain, 0.5, 1.5)[..., None]

    breathe = (1 - math.cos(2 * math.pi * t / T)) / 2  # 0 at t=0
    out = out * (1.0 + 0.12 * breathe * rim_band + 0.07 * breathe * curtain_w)[..., None]
    return np.clip(out, 0, 255)


ff = subprocess.Popen(
    ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
     "-c:v", "libx264", "-crf", "12", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT],
    stdin=subprocess.PIPE)
for i in range(N):
    ff.stdin.write(np.rint(frame(i / FPS)).astype(np.uint8).tobytes())
ff.stdin.close()
ff.wait()
print("frames", N)
