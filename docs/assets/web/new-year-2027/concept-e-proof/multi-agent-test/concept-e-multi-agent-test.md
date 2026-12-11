# Concept E proof: multi-agent test (11 Dec 2026)

Question: does a multi-agent setup improve the "name becomes a star" animation compared with one agent working alone?

Hosted blind comparison: https://claude.ai/artifact/SsDw4cc8aoZqJzbTjWGWZ8 (Version 1 and Version 2; "Reveal" says which is which).

## Setup
- Baseline: the single-agent comet peel (proof v3, commit acea0e2).
- Claude workflow with 3 builders working at the same time, each on its own copy of the page and sharing one recording and measuring script: A motion craft, B light and beauty, C story and timing.
- The user capped the run at about 5 minutes, so the builders were stopped after 1 to 4 test rounds each.
- All four versions were recorded the same way and scored by a separate judge agent that did not know which was which. Smoothness carried the most weight.

## Blind scores (out of 100)
| Blind label | Made by | Score | Main notes |
|---|---|---|---|
| V3 | Builder A, motion | 79 (winner) | Longest readable hold, letters streak into the comet, smoothest launch, best under 6x CPU throttle |
| V2 | Single agent (baseline) | 69 | Clean peel and a nice sparkle stream; speed kink at launch; a background meteor crosses the name |
| V4 | Builder B, light | 62 | Large lens flare on the head; fails 60 fps at 6x throttle |
| V1 | Builder C, story | 55 | White bloom turns letters into a blob; a hook after the peel |

## Merge (Version 1 on the comparison page)
The winner plus the judge's picks:
- a light sparkle stream as the letters peel (from the baseline)
- softer glow where the two friend comets overlap
- no background meteors while a name plays
- friend exit kept clear of the big star

Measured alone at phone size: no frames over 25 ms in the solo run. Worst head-speed change is about 1,100 px/s² against about 8,900 for the baseline (lower is smoother). At 6x CPU throttle, 1 frame of 544 was over 25 ms. The 0.3 s stall seen during the joint recording does not happen when the version runs alone, so it was load from recording four at once.

## Takeaways
- One of three builders beat the single agent clearly, mainly on launch smoothness. The other two made things worse, so the blind judge step is essential.
- Caveats: builders were stopped early, the judge looked closely at only two of the four friend sequences, and none of this is tested on a real phone yet.
- Brand checker: the comparison page is on brand. The two animation pages show the same 11 scene-colour notes as before; concept pages are unbranded at the user's request.
