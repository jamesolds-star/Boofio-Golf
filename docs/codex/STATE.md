# Boofio Golf — continuation state

Research/handoff prepared **11 December 2026, Australia/Sydney**. This file records a verified release snapshot and new instructions. It does not claim the M20 runtime work has been performed. Preserve any newer local evidence when installing it.

## Verified release snapshot

| Identity | Observed value |
| --- | --- |
| Public URL | https://boofio-golf.jamesolds-279.workers.dev/ |
| Full development checkout | `/Users/olds/Developer/Boofio-Golf` on the owner's Mac |
| Independent export repository | `jamesolds-star/Boofio-Golf` |
| Latest observed export main commit | `064c816f24bfe1757cbfe30e62a449dc10eb9bdf` |
| Commit description | Publish M19 round-setup fidelity corrections |
| Latest export tree | `08d09f326d80ef472814851a2cb961c4d05129ff` |
| Earlier source-audit commit | `afb753ef86e8363743d4808eda17ced3d8b144ef` |
| Public `/api/release` app ID, final independent read | `e57a791e35c68d06d7857593` |
| Earlier interim app ID, observed during research | `820400a521fe6acee9d301e2` |
| Public asset manifest | `3262608e3844327f56a13a506fbefb29453251b55f4b5ae53153e7afbd070639` |
| Renderer dependency observed | Three.js 0.170.0; WebGLRenderer with onBeforeCompile hooks and ShaderMaterial |
| Evidence reviewed here | GitHub main source/configuration and DEPLOYMENT.md; public release endpoint; nine supplied original-game stills; primary external source research |

The full M19 results are recorded as a local project file in DEPLOYMENT.md, not exported in the release repository. Inspect that local report when continuing. This handoff did not run the Mac's game, emulator, performance suite or physical controllers. During research, production first returned app 820400a521fe6acee9d301e2; the final independent endpoint read returned e57a791e35c68d06d7857593 with the unchanged manifest, matching the newest setup release record. This verifies served IDs, not a rerun of the gameplay or performance claims. Recheck live release and source before implementation.

The older docs-only `codex/continuous-fidelity` branch was still at `01158ecad48a825d0b98d1fb280e42625c0b0fbf` during research. The new handoff is based on the newest observed main commit above. Do not roll runtime files back to the old documentation branch.

## New M19 evidence preserved from the concurrent setup correction

The newly committed state reports full-development M19 checkpoint `8151192` and setup candidate `109559e` on `codex/milestone19-continuous-fidelity`, following starting checkpoint `555a269`. These are reported Mac checkpoints; this research session did not inspect that checkout directly. Preserve the owner's three untracked handoff files.

The setup correction changes the default tee to Standard, marks the start hole with its native active state and uses a warm course-map background instead of displaying roughness data as luminance. The source report records controller checks at three viewports, Bonny/Dunes map mean absolute RGB residuals of 10.302/7.307, and an accelerated legal 18-hole Bonny round, rematch and normal keyboard meter shot on the staged Worker. Exact full original option cycling is pending.

The previous M19 production report records seven Worker tests, a fresh solo 18-hole round/rematch/normal keyboard shot, 96 delivery checks and verification of 1,208 R2 objects. Its single first-play sample was 22.688 s / 163.97 MB; this is not a median and still misses the 12 s target. No M19 final pacing cohort or repeat-start profile was reported. These are recorded results, not checks rerun here.

Retain these immediate evidence pointers and next diagnostics:

- `research/milestone19-results.md#package-b-setup-correction-candidate`
- `reports/milestone19/setup/revised-05/`
- `reports/milestone19/public-solo-standard-18-01/`
- Held-out sidehill gauge residuals: 5.2, 7.96 and 15.33 px; green-boundary offset: 8 px. Inspect the original held-out frames before changing the source.
- Existing relevant commands: `node tests/meter_fidelity.mjs` and `python3 -B tools/meter_compare.py`, with fresh evidence output locations. Confirm their actual invocation/options in the full checkout.

Preserve these changes and measured defects as M20 begins; do not redo a completed setup correction or replace it with a generic screen.

## Current campaign

Read **MILESTONE_20.md** through its end marker. It supersedes conflicting M19 product decisions while carrying forward unfinished M19 fidelity, physics, animation and performance work.

| Priority | Current outcome |
| --- | --- |
| Immediate player journey | Restore illustrated Play Golf/Online Multiplayer tiles, original black footers, unskippable audible intro with browser-required initial gesture if needed, and visible Tee off. |
| Main fidelity priority | Correct the curved gauge, layers, alpha, checker/risk/flag regions, shaping arrows, club selector, Shot Type/Half Shots, trajectory guide, top-left HUD, rangefinder/overhead view and fonts. |
| Local play | One-person solo remains public; add/reconcile 1–4 humans and optional CPUs up to four golfers, real controller ownership and Amateur/Pro/Champ behaviour. |
| Public online play | Anyone may create/join a uniquely named room from any network; anonymous reconnect identity; minimum two to start; four-human room cap as the implementation choice. Remove old fixed IP/password/private-host prerequisites. |
| Original menus/data | Four requested wind tiers, native character stats/selection, one standard club set per character; retain Special Shots and all six existing courses/21 selections. |
| Continuing environment/gameplay | Soft canopy versus solid wood, reliable recovery, organic wind/sway, weather, animated course NPCs, surface response, ball/cup scale and capture, lighting/sand/grass/haze. |
| Integrated release work | Measured delivery/memory/frame improvements, correct export, public solo rollback and verified hosted release. |

## Source findings that should guide implementation

- The current private backend assumes one active room per build, two seats, fixed Mario/Luigi and a Bonny opening-hole fixture. The latest request requires a real room/seat/lifecycle generalisation, not relabelled buttons.
- Current shot-result acceptance compares two browser reports. It is **not independent server-authoritative physics**. Explicitly resolve outcome authority for public rooms; do not require every phone's foreground render loop for progress.
- The current Durable Object implementation already uses WebSocket hibernation and persisted state. Reuse that work.
- Ponlai's pinned source offers useful reference fitting, profiling and wind principles, but its full WebGPU/TSL pipeline is not compatible with Boofio's custom WebGL shaders without porting. No demo or Boofio speedup was benchmarked in this research.
- All nine reference images are copied unchanged under references/m20/ with a checksum manifest. The mentioned images(7) special-animation reference was not supplied; obtain the required motion evidence from existing original-game material.
- Native screenshots show four humans sharing one controller. Auto-detected controllers can initialise seats, but controller count and human count are different concepts. Preserve solo keyboard/touch access and stable controller claims.
- The four requested wind labels are authoritative product requirements. Their exact numeric mapping, the gauge flag formula, half-shot formula and canopy law still require native data/controlled observations.

## Backlog and next action

Expected active behaviour matrix: `research/Super_Rush_Research_Pack/behaviour_matrix.tsv`; confirm its current location. Preserve real issue IDs and historical M15–M19 evidence. Update KNOWN_ISSUES.md and this short state during implementation rather than creating a competing backlog.

**Next action:** reconcile the actual full checkout and latest results, install this handoff, capture the current broken entry/setup route and a matched original gauge sequence, then implement the immediate route repairs and gauge/HUD package. Delegate source-only room/controller and rendering-cost analysis while keeping heavy Mac measurements serial. Continue into the remaining packages without asking for a new prompt.

Preserve the independently deployable public-solo rollback recorded in DEPLOYMENT.md. The earlier known export was `11cafb3ca2cc3502e9e7398f5d09a16ff4380037`, Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99`; confirm current compatibility and retained assets before using it. Never use these historical IDs as an instruction to reset newer source.

At the next necessary handoff, replace this next-action section with the active issue, actual source/export revisions, exact command, hypothesis, last outcome, next step, evidence paths, owned processes and narrow blockers. Keep current product decisions and historical observations clearly separated.
