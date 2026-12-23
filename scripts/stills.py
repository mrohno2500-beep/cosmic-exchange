"""
Renders the fallback stills (public/stills/*.webp) from the real scene.

  npm run still
  python3 scripts/stills.py

Needs Python with Playwright and a Chromium that can draw WebGL 2. The
still-frame build draws only when asked, so this works without a GPU.
"""
import base64
import pathlib
import sys

from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5199/"
OUT = pathlib.Path(__file__).parent.parent / "public" / "stills"
SETTLE = 26  # frames that only accumulate the nebula

DRAW = """(settle) => {
  let t = window.__clock ?? 1;
  const step = (n, visible) => {
    __scene.visible = visible;
    for (let i = 0; i < n; i++) __advance((t += 1 / 30));
  };
  __snap();
  step(1, true);
  step(settle, false);
  step(3, true);
  window.__clock = t;
  return document.querySelector('canvas').toDataURL('image/webp', 0.8);
}"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": 1600, "height": 1000})
    page.goto(URL)
    page.wait_for_function("() => window.__advance && window.__snap", timeout=60000)
    page.evaluate("() => { for (let i = 1; i < 4; i++) __advance(i / 30); }")
    page.wait_for_timeout(1500)
    for shot in page.evaluate("[...document.querySelectorAll('[data-shot]')].map((e) => e.dataset.shot)"):
        page.evaluate(
            """(name) => {
              const box = document.querySelector(`[data-shot="${name}"]`).getBoundingClientRect();
              scrollTo({ top: box.top + scrollY + box.height / 2 - innerHeight / 2, behavior: 'instant' });
            }""",
            shot,
        )
        page.wait_for_timeout(150)
        data = page.evaluate(DRAW, SETTLE)
        (OUT / f"{shot}.webp").write_bytes(base64.b64decode(data.split(",", 1)[1]))
        print(shot, flush=True)
    browser.close()
