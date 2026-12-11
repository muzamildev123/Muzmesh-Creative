# Concept E proof: Star letters (draft experiment, 11 Dec 2026)

A working proof that the concept E painting can be made interactive while looking like the image. Internal review only; not approved, not a deliverable.

- `concept-e-proof.html`: open it next to the image files (one file, WebGL2, no libraries). Add `#try=Name` to auto-play a name, and `#try=Name&from=Friend` to see the friend knot.
- `concept-e-proof-sky.jpg`: Codex edit of concept E with the painted meteors and flare removed (so they can move in code), 1080×1350. Codex regenerated the sky, so clouds differ slightly from the original concept.
- `concept-e-proof-sky-clean@2x-source.png`: the 1122×1402 Codex original of that edit (not a true 2x).
- `concept-e-proof-depth.png`: depth map from Depth Anything V2 Small (run locally), used for the tilt parallax.
- Screenshots: phone letters, phone knot, desktop idle (headless Chrome, Metal).
- Shaders: depth tilt, cloud drift, star twinkle (dark sky only), city light flicker, lantern breathing, light rays, grain. Code layer: meteors, the star and lens flare, name to letters of light, shooting star, friend knot, fortune card.

## v2 (11 Dec 2026, second pass)

- Share card: 1080×1350 PNG drawn on the device from the painting (name in starlight, trail, fortune; both names on a shared star). Saved through the viewer's download, the phone share sheet, or a plain download, in that order.
- Sound (off by default): soft WebAudio bells when letters form, the star launches, the knot ties, the countdown ticks, and on taps.
- Midnight countdown: plays on its own at 23:59:50 local time on 31 Dec; `#midnight` previews it. Ends in a meteor storm.
- Taps: the sky sends a meteor, clouds glow warm from inside, the lantern flares with a bell. "Tap the sky" hint for first visits.
- Friend flow: knot now centred and labelled with both names; "See what a friend sees" previews it inside the artifact viewer (which drops `#from=` links).
- Robustness: name cap 32 with fit-to-width, dot size scales with text size, Urdu/Arabic tested, reduced motion shows a still frame and the card, no-WebGL fallback shows the still painting, adaptive resolution if frames run slow, 44px tap targets.
- Tested in headless Chrome (Metal GPU) at phone and desktop sizes: no script errors; 60 fps on this Mac including 6x CPU throttle (does not simulate a weak phone GPU). Not yet tested on a real iPhone or Android.
- v2.2: compact fortune card (secondary actions as text links), letters rise from the name field, an occasional fireball when idle, name band moved below the top buttons. Frame rate measured over 2 s at the busiest moments (2027 storm, friend knot) with 6x CPU throttle: 60 fps.
- Hosted proof: https://claude.ai/artifact/PzULaMXHAXxZ77odZ9ogg5 (the first proof link belongs to the earlier account and was not updated).
- v2.3: code review fixes (emoji-only names, dead code, tilt label on desktop).
- v2.4: formed letters shimmer and shed falling sparks while they hold.
- concept-e-proof-friend-flow.mp4: 15 s screen recording of the friend flow (headless Chrome; plays about 2x faster than real time because capture could not keep 10 fps).
- v2.5: Still/Move label correct when the phone asks for reduced motion. Page weight about 530 KB (page 35 KB, painting 400 KB, depth map 94 KB).
