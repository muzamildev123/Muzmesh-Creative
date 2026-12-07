// The copper light curtain behind the v2 hero. Same light as the current
// homepage (src/scripts/home/story.js): each column is one fold of light, its
// brightness from a sharpened sine, its height from slow noise, brighter towards
// the bottom and the right. Drawn at 150×56 and stretched, so it reads as soft
// streaks. Still frame for reduced motion; paused when off screen or hidden.
(() => {
  const cv = document.getElementById('v2-curtain');
  if (!cv) return;
  const cx = cv.getContext('2d'), W = cv.width, H = cv.height, img = cx.createImageData(W, H), d = img.data;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nz = a => .5 + .3 * Math.sin(a * 1.7) + .2 * Math.sin(a * 3.3 + 1.3);
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let phone = innerWidth < 760;
  addEventListener('resize', () => { phone = innerWidth < 760; });
  const col = new Float32Array(W), reachTop = new Float32Array(W);

  function draw(t) {
    for (let x = 0; x < W; x++) {
      const u = x / W;
      const warp = Math.sin(x * .09 + t * .2) * 2.2 + Math.sin(x * .027 - t * .09) * 3.1;
      const p = .5 + .5 * Math.sin(x * .62 + warp + t * .3);
      const amp = .35 + .65 * nz(x * .17 + t * .06);
      // the headline sits on the left, so the light gathers to the right
      col[x] = Math.pow(p, 2.2) * amp * (phone ? .5 : .18 + .7 * sm(.3, .85, u));
      reachTop[x] = .2 + .55 * nz(x * .045 + t * .07) + .2 * nz(x * .21 - t * .11);
    }
    for (let y = 0; y < H; y++) {
      const v = y / (H - 1);
      for (let x = 0; x < W; x++) {
        const reach = 1 - reachTop[x];
        const k = Math.min(1, col[x] * (.06 + .94 * sm(reach - .18, reach + .5, v)));
        const i = (y * W + x) * 4;
        d[i] = 255 * Math.min(1, k * 1.15);
        d[i + 1] = 118 * Math.pow(k, 1.35);
        d[i + 2] = 34 * k * k;
        d[i + 3] = 255;
      }
    }
    cx.putImageData(img, 0, 0);
  }

  const t0 = performance.now();
  let raf = 0, last = 0, onScreen = true;
  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (now - last < 12) return;
    last = now;
    draw(4 + (now - t0) / 1000);
  }
  const start = () => { if (!raf && !reduce && onScreen && !document.hidden) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  draw(4);
  start();
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? start() : stop(); }).observe(cv);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
})();
