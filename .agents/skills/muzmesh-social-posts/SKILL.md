---
name: muzmesh-social-posts
description: Write, score and plan MuzMesh Creative social posts (LinkedIn, X, Facebook, Instagram), and make their brand v2 images, with the three tested formats, the post and visual rubrics and the 20-posts-a-day mix. Use for any MuzMesh post, caption, post image or card, post idea, content batch, post rating or posting plan, and when someone shares post results or asks to change how MuzMesh posts. Self-updating; the update rules are at the end.
---

# MuzMesh social posts

Version 1.10 · updated 2026-12-10 · changelog in `CHANGELOG.md` (next to this file).

Only for MuzMesh Creative work. Works the same in Claude Code and Codex. Paths below are relative to this skill's folder unless they start with `~` or `docs/`.

**Where it lives.** The team copy is in the Muzmesh-Creative repo at `.agents/skills/muzmesh-social-posts/`. Codex reads it from there, and `.claude/skills/muzmesh-social-posts` links to it for Claude Code. Each machine can also install it once with `./sync.sh install <repo checkout>`. That puts it in `~/.agents/skills/` so it works in every worktree, whatever branch the worktree is on.

## 1. Before you write

0. **Get the newest version.** If this checkout's `.agents/skills/muzmesh-social-posts/SKILL.md` shows a higher version than the installed `~/.agents/skills/muzmesh-social-posts/SKILL.md`, run `~/.agents/skills/muzmesh-social-posts/sync.sh install .` from the repo root and use the new copy.

1. **Check the role of the worktree.** Follow its `AGENTS.md`. In a planning worktree (Strategy, Social-Media), give formats, ideas and plans only, and say the posts get written in a work worktree.
2. **Read the latest decisions.** On the MuzMesh Mac, run `"$HOME/Library/Application Support/MuzMesh/supabase-context/context" read recent` and look for posting rules, targets and allowed topics. A newer Chat log decision overrides this file. If the decision is a lasting change, update this skill (section 8).
3. **Read the brand.** Read `docs/brand/ai/BRAND.md`, or `git show origin/claude/project-thread-0a6298:docs/brand/ai/BRAND.md`, or https://claude.ai/artifact/NK3Tfrv2J1CZfGvVgevsRV. If none can be read, say so before making any card.
4. **Check the examples and results.** Read `references/examples.md` for full samples and the belief bank. Read `results.md` to see which formats are working.

## 2. Hard rules for every post

- First person, founder to founder, posted from a personal profile first. The company page reposts or posts the clip.
- **No price and no delivery time** (Chat log decision, 30 Nov 2026). Leave the price out until a newer decision allows it.
- **No invented facts.** Every number, news item, quote and "I used to think" must be true. Use `[brackets]` for anything the poster has to fill in or check. Check news against 2 sources and put the sources in the first comment.
- **No case studies or client results** until the client approves them. Never criticize a real company or person. Only say what they did right.
- **No emoji.** Never use: revolutionary, unlock, seamless, supercharge, cutting-edge, AI-powered, game-changer, elevate, leverage, world-class, pixel-perfect. The studio line is "AI-assisted, built on brand"; do not claim "designed by people".
- **Links go in the first comment**, not the body. Use 0–3 hashtags.
- **End with an easy question** that can be answered in under 10 words, ideally either/or or yes/no.
- **Visuals look native:** a real screen recording or screenshot, or a simple brand v2 card (diagram, then/now, data list). Never an ad poster with a price or a button. Run `node docs/brand/ai/check-brand.mjs <file>` on every card, and look at it rendered.
- Every post says which aim it serves: **reach** or **orders**.

## 3. The three formats

### A. "I was wrong about…" (reach and comments)
```
[N] months ago, I thought [a common belief about AI, design or launching].
With [named tools] getting better so fast, I expected [what would follow].
Building launch kits for AI startups at MuzMesh, I'm seeing the opposite.
[2–3 lines on what really happens now. One real number from our work, or cut it.]
[X] is getting easier.
[Y] isn't.                    <- the one bold line
[Short question 1]?
[Short question 2]?
[Short question 3]?
[One line on where people still matter.]
So I was wrong. [One-line reframe.]
[Either/or question to the reader]?
```
Visual: the `strike` layout (section 5). Topics come from the belief bank in `references/examples.md`. Use only beliefs the poster really held.

### B. "Built it the same day" build log (reach, proves skill)
```
[Company] released [thing] [today/yesterday], so I spent [real time] building with it.
[What it does, in one line.] [Honest caveat: still early, rough edges.]
I ended up with two things:
- [Concrete build 1, a real number, a wry aside]
- [Concrete build 2, tied to what AI founders need]
[Credit the tools and data, and tag them.]
([A personality aside about a taste choice.])
Links in the comments.
[Yes/no question]?
```
Visual: a real 15–30 s screen recording, with the `screen` layout (section 5) as its cover or as the image when there is no recording. Micro-build rule: at most 45 minutes, one section or one prompt test. One build makes 3 posts: a founder post, an X clip and a company-page video.

### C. "The news, the numbers, what to copy" (reach among AI founders, best fit for leads)
```
[AI startup] just [raised $X / launched / was acquired][, N months after launch].
Most AI startups [common approach]. [Company] [did what differently].
I spent ten minutes on their site. Here's what it does in the first five seconds:
→ [Specific thing they got right]
→ [Specific thing]
→ [Specific thing]
→ [Specific thing]
[One-line opinion. Setup, then payoff: "None of it is clever. All of it is clear."]
Congrats to [founder tags].
[Question answered with a number, e.g. "Which of the four would you add first?"]
```
Visual: the `callouts` layout (section 5). Don't screenshot their site. A weekly variant is the AEO receipt: "We asked ChatGPT/Perplexity [question]. Here's who it cited and what to copy."

## 4. Score before you hand over

Score each draft 0–10 on these 8 criteria:

1. **Hook:** do the first 2 lines, before "…see more", earn the click?
2. **Specificity:** named tools, real numbers, concrete detail.
3. **Comment trigger:** can someone reply in under 10 words?
4. **Fit for AI founders:** would an AI founder at pre-seed or seed care?
5. **Native feel:** does it read like a person, not an ad?
6. **Brand and rules:** does it meet every rule in section 2?
7. **Volume-ready:** can it be made in about 20 minutes, with topics that won't run out?
8. **Lead path:** does it give a founder a reason to open the profile or DM, without a pitch?

**Pass: average ≥ 8.0 and no criterion below 7.** If a draft fails, name the weakest criterion, fix it and score again. Do at most 3 rounds, then drop the idea or flag it. Show the final score row with each post. Scores are judgment. Real results in `results.md` take priority.

## 5. Make the visual

`visuals/make_visual.py` builds layouts from a few text fields, and `visuals/render.sh` exports them. Examples are in `visuals/examples/`, and the 3 Dec 2026 set is on the team page https://claude.ai/artifact/T33ChKwARRx8wRMDGLAVzh.

| Format | Layout | Fields | Theme |
|---|---|---|---|
| A | `strike`: the old belief struck through in grey, the new view large in bone | label, before_kicker, before, after_kicker, after, question | black or paper |
| B | `screen`: a real screenshot in a browser window with its real URL, a two-tone headline and a stack line | label, setup, payoff, url, image, spec, question | black |
| C | `callouts`: a plain page diagram with 4 numbered labels level with each part (headline, button, media, proof row) | label, setup, payoff, points (4), question; optional `media`: `clip` (play icon) or `trace` (text lines, for a page that shows the product working as text) | black or paper |
| Checklist (company page) | `list`: a two-tone headline over 3 to 7 numbered rows | label, setup, payoff, items (3 to 7), question | black or paper |
| **Post Template 2** | `reveal`: brief above a large headline, framed by a dark sweeping curve with fine grain; orange label square and headline stop | label, brief, headline | black |

Template 2 was selected on 9 Dec 2026. Keep the layout clean: no connector line, no extra orange square under the headline and no overlapping ribbons at the bottom. Use a small orange full stop after the headline. The user selected the generated, text-free `visuals/reveal-background.png` as this template's abstract brand background; it is not client work or a result. The generator copies the background alongside the HTML as `muzmesh-reveal-background.png`; keep the two together. Keep the text and wordmark as separate editable elements. Other generated concept images remain references only. An approved Ember edge variation (10 Dec 2026) turns the edge light deep orange on the same black card: add `"variant": "ember"`. Monochrome stays the default. The Ember edge post also has an approved video version: `python3 visuals/animate_reveal.py out.html out.mp4`. The example copy is fictional. `brief` and `headline` accept a string or an array of lines for deliberate line breaks. Shorten copy if it overflows; do not imply a client result without approval. Template 2 does not require a question on the image; the caption still ends with a question.

```
python3 visuals/make_visual.py fields.json out.html   # add "theme": "paper" for Paper
visuals/render.sh out.html                            # out.png (1080×1350), out@2x.png, out-360.png
node docs/brand/ai/check-brand.mjs out.html           # must say "on brand"
```

**Rules:**
- Labels and the question are UPPERCASE.
- `question` is the post's own closing question, shortened.
- End `after` or `payoff` with a full stop to get the single orange stop.
- B uses only a real screen of something we built. Never a mock-up or another company's site.
- **For a real screen, show the real material side by side, nothing added.** A whole page in a fake browser window looked like a template, and so did an annotated close-up with numbered badges, a dashed placeholder box and a key underneath (user feedback twice, 3 Dec 2026; taste-skill's house rule is no caption explaining a picture). Instead, pair two real things so the point needs no explanation: for example the prompt as typed, with the words the AI reused in bone and the rest in ash, above a tight crop of what it wrote back (crop to the part that makes the point, so its text reads at phone size; no browser bar). No badges, markers, arrows, placeholder boxes or keys. Example: `visuals/examples/b-prompt-echo.py`.
- Mix the feed: about a quarter on Paper, the rest black. Never an orange background.

**Taste check (design-taste-frontend).** The third-party taste-skill is installed on the MuzMesh Mac for Claude and Codex. Use its anti-template judgement when reviewing a card or page: real material over mock-ups, no captions explaining a picture, no stock phrases. For MuzMesh work, Brand v2 always wins. Don't use its dealt palettes, fonts, effects or violet rule, and don't run its page gate on post cards; those checks are for full websites.

**Score every visual, then loop.** Open both the PNG and the `-360` preview, and check these 10 points. Each is pass or fail; the score is the number that pass.

1. **One focal point.** Squint: one thing clearly wins.
2. **Readable on a phone.** Every word reads in the 360 preview. Mono is 30px or more, headlines 72px or more at 1080.
3. **25 words or fewer** on the card, not counting the wordmark.
4. **Room to breathe.** At least 35% of the card is empty, with 86px margins.
5. **Adds to the caption.** It shows a contrast, a diagram or a real screen, and doesn't repeat the first line.
6. **Same question as the post**, so people know what to reply.
7. **Orange as small marks only:** the label square and at most one full stop.
8. **Brand v2.** The checker passes, and the right wordmark is used (bone on black, ink on Paper).
9. **Not an ad.** No price, no button, no offer.
10. **Survives long text.** Render a long version of the fields once per new layout or field change. No overflow and no bad breaks.

Only 10/10 ships. Fix what failed, render again and look again. If the text is the problem, shorten the words rather than shrinking the type. After 3 rounds, flag it to the user. If a new layout is needed, add it to `make_visual.py`, test it the same way, and record it in the changelog.

## 6. Output for each post

```
Format: A | B | C   Channel: LinkedIn (person) | LinkedIn company | X | Facebook | Instagram   Aim: reach | orders
Post: <caption>
First comment: <links and sources, or "none">
Visual: <PNG path and layout, or a brief for the recording>   Visual score: N/10
Check before posting: <every [bracket] and claim the poster must verify>
Score: Hook · Spec · Comment · Fit · Native · Brand · Volume · Lead = avg
```
X versions: under 280 characters, or a 3–5 post thread. Same rules.

## 7. The 20-a-day mix

This is a suggestion and not yet the team target. The Chat log has the current target (10 a day on 3 Dec 2026). Don't put more than 1–2 posts a day on one LinkedIn profile.

| Channel | Per day | What |
|---|---|---|
| LinkedIn, 3 founder profiles | 3 | 1 each: 2× C, 1× A or B |
| LinkedIn company page | 1 | B clip, or a repost with a one-line take |
| X | 14 | 4 short versions of the originals, 6 quick C news takes, 4 quote-posts on AI founder news |
| Facebook / Instagram | 2 | The day's best post as a carousel or clip |

That's about 5 originals a day; the rest are rewrites for each channel. Reply to every comment within an hour with a follow-up question. Pass commenters who look like AI founders, and "seeking a web partner" posts, to Sales.

## 8. Keeping this skill up to date

Any agent (Claude, Codex or another) may edit this skill without asking first when one of these happens:

- **The user corrects or approves a change** to a rule, format, template, rubric, mix or wording.
- **A newer Chat log decision** changes a posting rule, a target or the allowed topics.
- **Results show a pattern.** `results.md` has at least 5 posts of a format, and one format or version clearly beats or trails the others. Then promote, demote or rewrite it.
- **A draft keeps failing** the same rule, and changing the template would fix it.

How to update:

1. Edit the installed copy at `~/.agents/skills/muzmesh-social-posts/`, so the change works straight away. If the skill isn't installed on this machine, edit the repo copy in the current worktree instead. Read the current file first, because another agent may have changed it. Make the smallest change that does the job.
2. Keep it true and short. Never weaken the rules on facts, privacy, price or brand unless the user or a Chat log decision says so explicitly. The repo is public, so don't add client names, lead details or secrets. Results numbers are fine.
3. Bump the version and date in the line under the title, and add one line to `CHANGELOG.md`: date, agent, what changed, why.
4. If the installed folder is a git repo, save a local version: `git -C ~/.agents/skills/muzmesh-social-posts add -A && git -C ~/.agents/skills/muzmesh-social-posts commit -m "<what changed>"`. Rolling back is `git -C … log`, then `git -C … revert <sha>`.
5. **Publish it for the team** (standing approval for these skill files only):
   - In a Muzmesh-Creative worktree that is **not on `main`**, run `~/.agents/skills/muzmesh-social-posts/sync.sh publish .`.
   - Commit only `.agents/skills/muzmesh-social-posts` and `.claude/skills/muzmesh-social-posts`, with a message like `Skill: social posts v1.2 (<what changed>)`. Push, then open a PR to `main` or update the existing one.
   - A person reviews and merges it. Never merge it yourself and never push to `main`.
6. Tell the user in one line what changed, with the PR link. On the MuzMesh Mac, also log it: `"$HOME/Library/Application Support/MuzMesh/supabase-context/context" log "<agent>" "Social posts skill updated" "<what changed>" "<PR link and next step>"`.

When the user shares post stats, add them to `results.md` first, then check whether a rule above applies.
