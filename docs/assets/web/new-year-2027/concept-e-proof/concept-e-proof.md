# Concept E proof: Star letters (draft experiment, 11 Dec 2026)

A working proof that the concept E painting can be made interactive while looking like the image. Internal review only; not approved, not a deliverable.

- `concept-e-proof.html`: open it next to the image files (one file, WebGL2, no libraries). Add `#try=Name` to auto-play a name, and `#try=Name&from=Friend` to see the friend knot.
- `concept-e-proof-sky.jpg`: Codex edit of concept E with the painted meteors and flare removed (so they can move in code), 1080×1350. Codex regenerated the sky, so clouds differ slightly from the original concept.
- `concept-e-proof-sky-clean@2x-source.png`: the 1122×1402 Codex original of that edit (not a true 2x).
- `concept-e-proof-depth.png`: depth map from Depth Anything V2 Small (run locally), used for the tilt parallax.
- Screenshots: phone letters, phone knot, desktop idle (headless Chrome, Metal).
- Shaders: depth tilt, cloud drift, star twinkle (dark sky only), city light flicker, lantern breathing, light rays, grain. Code layer: meteors, the star and lens flare, name to letters of light, shooting star, friend knot, fortune card.
