# Concept E: Star letters, winter (experiment, 12 Dec 2026)

A winter version of the concept E proof. Draft for review, not approved.

- Page: `concept-e-winter.html` (open it from this folder; it uses `../concept-e-proof-depth.png`). Hosted: https://claude.ai/artifact/BqneLrywitAVLfydp4jM4m
- Scene: `concept-e-winter-sky-source.png` (895×1120), a snowy edit of the clean concept E painting made by the user with Nano Banana. `concept-e-winter-sky.jpg` is that image resized to 1080×1350 for the page, so it is slightly soft. The layout matches the original, so the existing depth map is reused.
- Motion: the Version 1 engine from the multi-agent test (smoother comet), plus:
  - falling snow in three depth layers, with wind and sway, and the near flakes soft and large; it moves with tilt
  - flakes near the comet are pushed along its wake and pick up its colour; flakes near the lantern glow warm
  - rare twinkling glints on the snowy roofs and steps (shader)
  - the saved card has snow on it too
- Checks (headless Chrome, phone 390×844 at 2x): no frames over 25 ms in the solo run, head motion the same as Version 1, no console errors. Not yet tested on a real phone.
- Brand: unbranded on purpose (user request for concept pages). The checker lists the same scene colours as the other concept E pages.
- Screens: `concept-e-winter-phone.png` and `@2x` (comet leaving the name, snow falling).
