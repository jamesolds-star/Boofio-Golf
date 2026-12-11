# Boofio Golf — continuation state

Updated: **11 December 2026, Australia/Sydney**. The M18 results below are retained as historical evidence, not as the current release state.

## Active Milestone 21

The touchscreen addendum and its two original SVG templates are preserved at checkpoint `7eb0e3fb99b36198ffe941468b4df5c841cc1ed3`. Mario's six-stroke touch-only hole and five pairs of rendered gameplay layouts are under `reports/milestone21/touch-controls-hole-02/`. The workspace has recovered sufficient storage for normal capture, isolated export and rollback verification.

Pinned directive `fabea9e594182c8c7bb5cf7661189804297f9548` in the independent release repository. The full project recovered the 49 M20 gameplay, documentation and test changes at `25ae088` on `codex/milestone21-gameplay`. The post-crash source checkpoint is `5309943`. Both primary golfers finished Bonny hole 1 in five ordinary strokes with planted roots. Mario also finished hole 3 from the homepage using touch alone. Four local human seats took their first shots without room traffic. Continue the independent player feedback in KNOWN_ISSUES.md. The named-room playthrough, fresh native gallery derivatives and frozen release checks have separate evidence under `reports/milestone21/`.

## Current release

The spin-title correction is frozen at source `cf11f391be1db908db25fb887f3d762d463bdc20`, app `b9c7d453399305114b133ada`, with the same immutable assets as the touchscreen release below. The normal input comparisons in `reports/milestone21/{spin-callout-20261211,notice-high-01,notice-low-02,notice-touch-01}` cover a 7% Bonny drive, a near-full drive, Super Backspin and two ordinary putts. The public endpoint identifies the active build.

The M21 touchscreen release went live on 11 December at 23:03 AEDT. Cloudflare built GitHub main `14d76e5c5788160cc31cfa0427d859da413e13cc` (tree `c9041e98887a5d58eba0a57c290ab087425c3fac`) from full-project source `9fbc36071b27b7ccbb06988d72298b0656f13dce`. Workers Build `fd22da0f-ac1b-49cf-8a27-c39a4c2c6d96` reverified 1,222 R2 objects and deployed version `ca615457-4ee8-40f4-b452-8364fa991630` to 100% of traffic in deployment `803869c2-18f7-4ca5-a096-1b3f2553ff13`. The public app is `6d10a1f77f32b9e2b3b241c3` and its asset manifest is `eba30bb5cca7fc808aeb15f66fbd41fd176215eaaeb2cc101b5ff2cfb4410ec1`. [Public release endpoint](https://boofio-golf.jamesolds-279.workers.dev/api/release)

The frozen build met all pacing thresholds in 9/10 fixed trials and 1/3 complete two-player holes. The eighth fixed trial had a 100.1 ms interval during Mario's swing. The two longer holes had 66.7 ms and 50.0 ms intervals during Mario's address. All three whole-hole p99s were 16.8 ms. On Cloudflare staging Luigi reached first control in 27.30 s, completed Bonny hole 1 in five strokes and played the first rematch shot. His normal-speed hole averaged 59.78 FPS, with a 16.8 ms p99 and a 66.7 ms maximum. The 12 s cold-start and 33.4 ms maximum-frame targets remain open. See `reports/milestone21/{release-20261211-113929-9fbc360-44d0a98a,pair-pacing-20261211-115045-9fbc360-d9038cb3,frozen08-cloudflare-luigi,clean-release-qaim_ihp}`.

Fresh public browsers completed Bonny hole 1 with keyboard Mario and touchscreen Luigi in five strokes each. Mario took a rematch drive. Both solo sessions had zero room requests, missing resources or page errors. A desktop host and touch guest tied 6/6, agreed on all 12 strokes, restored the guest to seat 2 after a browser restart and reached the first tee in rematch epoch 2. A separate touchscreen round finished with Mario 5, Champ Luigi 4, Champ Peach 4 and Champ Yoshi 3. All four scorecards were reachable, the controls hid on all CPU turns, and the round made zero room requests. These browser sessions ran on one Mac. Physical phones, tablets, Bluetooth pads and the two-home route still need independent play. The public content check matched 83 response hashes, all 108 hole records and 21 golfer headers. The production sample uses the project's Node delivery client because Cloudflare returns 1010 to the legacy Python HTTP client. See `reports/milestone21/{public08-mario,public08-luigi-touch,public08-room,public-local-four-touch-01,public08-content-identity}`.

### Previous public baseline

| Identity | M19 Package B setup correction release |
| --- | --- |
| Public URL | https://boofio-golf.jamesolds-279.workers.dev/ |
| Full development checkout | `/Users/olds/Developer/Boofio-Golf` |
| M19 source starting checkpoint | `555a269` on `codex/milestone19-continuous-fidelity` |
| Full development M19 checkpoints | `109559e` setup correction; `6816cdf` Standard-tee solo validation, on `codex/milestone19-continuous-fidelity` |
| Independent release repository | `jamesolds-star/Boofio-Golf` |
| Release commit / tree | `064c816f24bfe1757cbfe30e62a449dc10eb9bdf` / `08d09f326d80ef472814851a2cb961c4d05129ff` |
| Worker build | `abe895ce-fac9-4f69-8c42-dd272ce70a7b`, success |
| Production deployment / Worker version | `8f03b702-023d-4b3a-9056-4b5561f94117` / `a44f2ab6-0cad-4f4b-b764-079898943179`, 100% traffic |
| Public app ID | `e57a791e35c68d06d7857593` |
| Asset manifest | `3262608e3844327f56a13a506fbefb29453251b55f4b5ae53153e7afbd070639` |
| Source evidence | `research/milestone19-results.md`; release repository `DEPLOYMENT.md` |

The clean frozen release tree built on pinned Node 22.22.0 and seven Worker tests passed. The production browser completed Mario's 18-hole Bonny round (47 strokes), rematched hole 1 and made a normal-speed keyboard shot. Diagnostics recorded zero browser errors, missing resources, room requests or admission traffic. The production delivery harness passed 96 checks; all 1,208 R2 manifest objects were verified and reused with zero added bytes. One first-play sample took 20.664 s to control (15.650 s scene-ready; 24.257 s navigation-to-play) and transferred 163.96 MB. That sample exceeds the 12 s control target and does not establish a median or repeat path. No M19 frame-pacing cohort has run. M19 remains incomplete.

The known-good M18 public-solo rollback remains release commit `11cafb3ca2cc3502e9e7398f5d09a16ff4380037`, Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99`, app `4fbe270033f3af3f98c1fcc0`. Its R2 objects were preserved.

## Historical M18 release evidence

- Public solo is deployed with six courses and 21 selection entries. A fresh production browser completed an 18-hole Bonny round in 51 strokes, a rematch hole and a subsequent normal keyboard drive. The long functional campaign used accelerated legal replay, which is progression/scoring evidence rather than a complete normal-speed controller campaign.
- Each other course completed a staged solo hole. Mario, Luigi and Shy Guy completed holes; all 21 selection previews rendered. Full gameplay/equipment/expression coverage for every golfer has not thereby been established.
- Public solo recorded no room requests, WebSockets, missing resources or game errors in the reported production campaign. Password-free online owner room creation/closure and two-browser replay/reconnect/rematch passed their reported checks. Actual two-home Bluetooth play remains unverified.
- Final candidate: **10/10 fixed 720p trials passed; only 1/3 complete two-player holes passed every pacing criterion.** Two 50.0 ms intervals occurred during Mario shaping and Luigi ready. Earlier Delivery A's 3/3 result is a different cohort and must not substitute for this final result.
- Final production solo medians: **170.40 MB cold transfer; 0.106 MB repeat transfer; 28.13 s cold and 8.87 s repeat from Tee off to control.** Scene-ready medians were 23.15 s and 3.86 s. Navigation-to-control medians were 31.95 s and 11.15 s. Keep these metric origins separate.
- The report records an interrupted campaign when free disk fell to 151 MiB. Inspect current capacity and pressure; this historical observation neither proves a present problem nor explains every stall.

## Historical M20 handoff

The active campaign is Milestone 20. Its complete directive is `docs/codex/MILESTONE_20.md`; the original-game and public-room references are `docs/codex/THREEJS_RESEARCH.md`, `docs/codex/PUBLIC_PLAY_DESIGN.md`, and the nine checksummed images under `docs/codex/references/m20/`. M20 supersedes conflicting M19 product decisions while carrying forward every unfinished M19 fidelity, physics, environment and performance requirement. M19 remains incomplete; its historical results are in `research/milestone19-results.md`.

The authoritative behaviour matrix is `research/Super_Rush_Research_Pack/behaviour_matrix.tsv`; retain its existing IDs. `KNOWN_ISSUES.md` is the known-issues record. Update these and `research/milestone20-results.md` as evidence is added. Preserve historical reports and failed attempts.

M20 priority sequence: restore the audible intro/title entry and illustrated native tiles; complete visible course setup and the shot meter/HUD/club controls; implement claimed local seats and legal CPU play; implement public named rooms on the existing Worker/DO; continue M19 tree, vegetation, weather, NPC, surface, cup, material and performance work throughout. Public solo stays independent. Online admission is public on any network, with named rooms and two-to-four human seats; do not carry forward M19 IP/password restrictions.

### Owner scope clarification

- Keep Standard Golf as the only golf mode. Play Golf goes directly to standard setup; do not add Speed, Battle, Target or a golf-mode chooser. Keep button/stick input only; no motion controls or motion-input paths. The M20 motion-guide still is composition-only. The current main menu already exposes Play Golf, Online Multiplayer and Options without a mode chooser.
- Hard maximum output is **1280 × 720** on all displays. Do not render, capture or test at 1080p. Source now caps the Three.js framebuffer and screen-space HUD/planning/gauge canvases to this size; `tests/render_resolution.mjs` checks high-DPI desktop and phone viewports. Historical 1080p results remain untouched.

### Current M19 carry-forward evidence

- Package B Standard-tee default, native active start-hole marker and warm course-map background are deployed. The three-viewport setup fixture passed; exact native option cycling and full pause/settings parity remain open.
- The `flyer__frame_mt` shot-meter frame is now rendered and committed in source at current development HEAD `c5b5789`, after M19 checkpoints `109559e` and `6816cdf`. Real-Chrome meter coverage passed 45 viewport/state fixtures. The matched putt comparison has an 8 px checker-boundary residual; held-out sidehill residuals remain 5.2, 7.96 and 15.33 px. See `research/milestone19-results.md#native-gauge-frame-follow-up` and `reports/milestone19/meter-browser-frame-05/`.
- M19 production solo completed an accelerated legal 18-hole Mario/Bonny progression (47 strokes), rematched hole 1 and accepted a normal-speed keyboard shot. The accelerated round is progression evidence, not a normal-speed full round or timing pass. The deployment passed 96 delivery checks and reused all 1,208 R2 objects.
- The production first-play sample was 20.664 s Tee off to control (15.650 s scene-ready; 24.257 s navigation-to-play) at 163.956 MB. This single sample misses the 12 s target and does not establish a median. No complete M19 frame cohort or repeat-start profile has run. Earlier final M18 cohorts remain 10/10 fixed-driver pacing passes but only 1/3 complete two-player holes passing the maximum-interval limit.

## Historical M19/M20 checkout and evidence

The development checkout is `/Users/olds/Developer/Boofio-Golf`, branch `codex/milestone19-continuous-fidelity`, source HEAD `6ab33e2a1ef3905f22382097a340444e4c20e286`. The working tree contains intentional M19/M20 source, test, manifest and report edits; do not reset or blanket-stage them. The owner handoff files `Milestone_17_Stabilisation_and_Private_Play.md`, `Milestone_18_Public_Single_Player_First.md`, and `milestone17-results.md` remain untracked and untouched. The independent export repository is `jamesolds-star/Boofio-Golf`; the M20 documentation handoff was read at `codex/milestone20-reference-build` checkpoint `276eee8fde0e96ba5275787f9829f9a7ab148f22`. Do not merge the export history into development.

Cloudflare's read-only deployment API confirmed the public Worker `boofio-golf` is currently version `a44f2ab6-0cad-4f4b-b764-079898943179` at 100%, deployment `8f03b702-023d-4b3a-9056-4b5561f94117`; current app ID is `e57a791e35c68d06d7857593`, manifest `3262608e3844327f56a13a506fbefb29453251b55f4b5ae53153e7afbd070639`. The known-good solo rollback remains M18 Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99`, app `4fbe270033f3af3f98c1fcc0`, with its R2 assets retained. The public endpoint could not be queried by command-line DNS in this environment; validate the real URL in a fresh browser before and after any release.

### Current M20 gameplay HUD evidence

- `reports/milestone20/meter-layout-native-20261211-run7/` passed 45 viewport/state fixtures with the production meter module and shipping CSS. The M19 8 px checker and 5.2/7.96/15.33 px held-out slope residuals remain open.
- `reports/milestone20/local-cpu-native-hud-20261211/run7/` passed a normal UI one-hole route with one human and one Champ CPU, checked the 22×32 native wind icon at the production 1280×720 viewport, compared its CSS transform against the current shot vector/aim to within 0.000003°, played a human shot into the CPU response and resumed from pause. Browser errors: zero. This remains a single CPU response, not a completed round or a three/four-seat test.
- `reports/milestone20/local-cpu-native-hud-20261211/run13/` completed one Bonny hole in the production overlay: Luigi and Champ Mario both holed, 4–3, result screen and scorecard rendered, pause/resume passed and browser errors were zero. Inputs used the internal replay hook, plus one test-only live-physics suggestion for the human's final approach; this is not normal keyboard/controller evidence or an 18-hole result. One-plus-three and mixed human/CPU seats remain untested. The harness now requires `BOOFIO_BUILD=production` and waits for each injected shot to register.
- On dirty source HEAD `6ab33e2`, the owner-mandated 1280×720 maximum is enforced in the Three.js framebuffer and screen-space overlays. Oversized legacy browser fixtures were reduced or retired, and the browser runner rejects its old `--1080p` flag before opening Chrome. `node tests/controller.mjs`, `node tests/finder_control.mjs`, `node tests/finder_layout.mjs`, `node tests/render_resolution.mjs`, syntax checks and `git diff --check` all passed. These are synthetic and structural checks only; there is no new browser frame or Ryujinx comparison for this correction.
- Native range-finder controls now map Switch Pro right-stick axes to the elevation/yaw scan, and R exposes the extracted `glf_rangefinder_default` and `glf_rangefinder_zoom` graph states. The actual terrain/obstacle profile is not drawn. Angular rate, bounds, graph timing and original view transition remain unverified; see `research/milestone20-results.md#switch-controls-and-resolution` and the updated behaviour matrix rows C03–C05, C09, S06–S07.
- The candidate's ball mesh now remains at its calibrated `0.04267` world-unit radius through all shot phases and camera distances; the view no longer applies the old 8-pixel minimum enlargement. `node tests/ball_presentation.mjs` and source syntax checks pass, but this is not a rendered or matched-original validation. The flight marker remains a separate visual effect; tee-to-cup apparent-size parity is open.
- Club tabs now use a mild translucent left-to-right darkening layer; the selected tab's dark upper and light range strip remain visible underneath. `node tests/club_tab_presentation.mjs` passes as a CSS source-contract check. No browser render or matched-original gradient comparison has run.
- Offline source trace found native wind emitter sets `leaf_a_map_scale`, `_gust`, `_strong` and `leaf_ndc_map_scale` in the recovered `wind.cbvfx.vfxb`; strong includes `wind_A/B` and `leaf_A/B`. The existing parser resolves texture slots but not emission timing or movement, and all 64 tree material descriptors have `wind_tremble_mode=0`. This identifies the native resource family but does not yet implement or validate moving foliage; see `research/milestone20-results.md#native-wind-asset-trace`.
- `node tests/wind_indicator.mjs`, `node tests/hole_distance.mjs`, relevant JavaScript syntax checks and `git diff --check` pass. The CSS-angle test uses a 1e-4° tolerance because the browser serializes the matrix to six decimals; the measured residual was 0.0000022°.
- Failed/interrupted attempts are preserved: run3 hit sandbox loopback `EPERM`; run4 exposed the arrow mismatch; run5 failed in the diagnostic harness's module-scope read; run6 exposed only the too-tight 1e-6° CSS serialization tolerance; run7 passed after correcting the harness and tolerance. Runs 9–10 accidentally served the archived page due a missing production flag; run10 retains that diagnostic. Runs 11–12 exposed the shot-queue overwrite race; run12 was interrupted. Run13 passed after those fixes. The fresh CUA screenshot destination also failed once. Do not delete or overwrite these attempts.
- Native US-English message IDs 1455–1458 identify Light, Normal, Strong and Strongest. The M20 label Very Strong is an owner-approved adaptation, but native numeric ranges/distribution and course/weather direction rules are not recovered. The setup still has the prior mixed six-value wind list.

Prior live Ryujinx inspection saw Standard Golf Hole 1, Mario Stroke 2, bunker lie, Wind 9 mph. Keyboard Z/X and pointer focus changed the visible state, but no clean power-lock/impact/flight sequence or timing trace was established; this remains contextual presentation evidence. The current emulator window was not rechecked during this continuation. CUA did not accept `Minus`, `-` or `KP_Subtract` as a virtual system-button key. The emulator Actions menu identifies F5 as *Pause Emulation*, not the game's in-round pause control. Preserve the supplied Ryujinx key map in chat for further inspection. All nine M20 reference files are in `docs/codex/references/m20/`; their SHA-256 and byte counts match `manifest.json`. The bundle is ignored by the broad `references/` rule and must be explicitly force-added to the development documentation commit; never include it in the served application or release asset manifest.

The latest disk check after clearing the project npm download cache reported 135 MiB available on the project volume, with filesystem capacity still at 100%. The run13 local browser campaign has closed; no new browser/emulator capture or pacing cohort was run in this continuation. Keep large browser/emulator capture, export and pacing campaigns paused until disk capacity recovers; small static checks pass.

Next: after storage capacity allows, capture the native default/zoom finder states and a clean shot-meter/strike-to-flight sequence in Ryujinx, then compare the web candidate at 1280×720 only. Meanwhile continue source-backed ball-size, shot/camera timing, terrain/penalty, minimap, NPC, weather/shadow and character-contact fixes; recover numeric wind-tier behavior before changing setup values. No M20 release build or production promotion has been made; production remains on the verified M19 Package B solo release until a coherent candidate meets the documented release policy.

Useful original local evidence locations recorded in M18:

- `reports/milestone18/production-final-round/` — final production solo round/scorecard.
- `reports/milestone18/production-round-a-02/public-entry.mp4` — short public-entry, one-hole and rematch recording; not the full 18-hole campaign. The supplied copy has no audio stream and its encoding rate does not prove render FPS.
- `reports/milestone18/release-20261210-055827-c2b1d57-0c59fc2c/release/summary.json` — final fixed trials.
- `reports/milestone18/pair-pacing-20261210-060310-c2b1d57-ce6a6b5f/pair-summary.json` — final full-hole timing failures.
- `research/milestone18-results.md` — current functional, hosted-loading and deployment evidence links.
- `research/ADVANCED_TOOLKIT.md` and the installed Super Rush research pack — original reference/tool commands.

These are paths in the full Mac project, not a claim that their large assets exist in the release repository. Resolve changed paths from the current report. Update the active hypothesis, exact reproduction command, latest outcome, next action, owned processes and remaining blockers here at a necessary handoff.
