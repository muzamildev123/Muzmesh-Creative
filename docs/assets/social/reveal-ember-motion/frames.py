import sys, pathlib
from playwright.sync_api import sync_playwright
html, outdir, times = pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]), sys.argv[3]
outdir.mkdir(parents=True, exist_ok=True)
ts = [i/30 for i in range(210)] if times == "all" else [float(x) for x in times.split(",")]
with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    pg = b.new_page(viewport={"width":1080,"height":1350})
    pg.goto(html.as_uri()); pg.wait_for_load_state("networkidle"); pg.evaluate("document.fonts.ready.then(()=>1)")
    for i,t in enumerate(ts):
        pg.evaluate(f"seek({t})")
        pg.screenshot(path=str(outdir/f"f{i:04d}.png"))
    b.close()
