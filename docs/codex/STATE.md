# Boofio Golf — continuation state

Updated: **11 December 2026, Australia/Sydney**. The M18 results below are retained as historical evidence, not as the current release state.

## Current release

| Identity | M19 interim production release |
| --- | --- |
| Public URL | https://boofio-golf.jamesolds-279.workers.dev/ |
| Full development checkout | `/Users/olds/Developer/Boofio-Golf` |
| M19 source starting checkpoint | `555a269` on `codex/milestone19-continuous-fidelity` |
| Full development M19 checkpoint | `8151192` on `codex/milestone19-continuous-fidelity` |
| Independent release repository | `jamesolds-star/Boofio-Golf` |
| Release commit / tree | `afb753ef86e8363743d4808eda17ced3d8b144ef` / `3547d664e6f5312fd9fd3bf52c8d841bf69d68af` |
| Worker build | `eccbd092-2179-4c5a-b870-f85ab2eb6991`, success |
| Production deployment / Worker version | `27119de5-619b-4c33-b5f8-2fdf55e929a4` / `a53323fb-be3f-411d-b8ca-b66ebb18ab23`, 100% traffic |
| Public app ID | `820400a521fe6acee9d301e2` |
| Asset manifest | `3262608e3844327f56a13a506fbefb29453251b55f4b5ae53153e7afbd070639` |
| Source evidence | `research/milestone19-results.md`; release repository `DEPLOYMENT.md` |

The release build and seven Worker tests passed. On production, a fresh browser completed one Mario golfer's full 18-hole round, rematched hole 1 and made a normal-speed keyboard shot. Diagnostics recorded zero browser errors and zero missing resources. The production delivery harness passed 96 checks; all 1,208 R2 manifest objects were verified. One first-play sample took 22.688 s and transferred 163.97 MB: the sample is below the cold-transfer limit but above the 12 s control target. No M19 frame-pacing cohort or repeat-start profile has run. M19 remains incomplete.

The known-good M18 public-solo rollback remains release commit `11cafb3ca2cc3502e9e7398f5d09a16ff4380037`, Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99`, app `4fbe270033f3af3f98c1fcc0`. Its R2 objects were preserved.

## Historical M18 release evidence

- Public solo is deployed with six courses and 21 selection entries. A fresh production browser completed an 18-hole Bonny round in 51 strokes, a rematch hole and a subsequent normal keyboard drive. The long functional campaign used accelerated legal replay, which is progression/scoring evidence rather than a complete normal-speed controller campaign.
- Each other course completed a staged solo hole. Mario, Luigi and Shy Guy completed holes; all 21 selection previews rendered. Full gameplay/equipment/expression coverage for every golfer has not thereby been established.
- Public solo recorded no room requests, WebSockets, missing resources or game errors in the reported production campaign. Password-free online owner room creation/closure and two-browser replay/reconnect/rematch passed their reported checks. Actual two-home Bluetooth play remains unverified.
- Final candidate: **10/10 fixed 720p trials passed; only 1/3 complete two-player holes passed every pacing criterion.** Two 50.0 ms intervals occurred during Mario shaping and Luigi ready. Earlier Delivery A's 3/3 result is a different cohort and must not substitute for this final result.
- Final production solo medians: **170.40 MB cold transfer; 0.106 MB repeat transfer; 28.13 s cold and 8.87 s repeat from Tee off to control.** Scene-ready medians were 23.15 s and 3.86 s. Navigation-to-control medians were 31.95 s and 11.15 s. Keep these metric origins separate.
- The report records an interrupted campaign when free disk fell to 151 MiB. Inspect current capacity and pressure; this historical observation neither proves a present problem nor explains every stall.

## Authoritative backlog and active work

The active behaviour matrix is `research/Super_Rush_Research_Pack/behaviour_matrix.tsv`. The M15 crosswalk and M16 status table remain historical. `KNOWN_ISSUES.md` records limitations. M19 began from `555a269`; the owner's three untracked handoff files remain preserved and outside release commits.

### Current requested campaign: Milestone 19

The owner expanded and reprioritised this run. Read [MILESTONE_19.md](MILESTONE_19.md) in full. Its scope supersedes the earlier scorecard/loading-first short queue. An interim candidate is deployed, but that release does not satisfy the remaining M19 acceptance work.

Reconcile each package below with the existing authoritative backlog and retain its real IDs. All packages are required by the owner:

| Order | Current work |
| --- | --- |
| First | Package A: shot-meter geometry/lie curvature, intended versus duplicated layers, alpha/animation/effects, measured flag-marker placement, shaping, wind, HUD and original Nice Shot typography. |
| First, connected | Package B: original round-setup controls and presentation, real holes/wind/Special Shot settings, pause/settings and readable native scorecard. |
| Next | Package C: tree-family coverage, canopy passage/snags, solid wood contact, independent visibility fading and reliable recovery. |
| Next | Package D: organic wind-driven trees/flowers, weather intensity and properly animated course NPCs. |
| Next | Package E: original surface grip/skid/roll/bounce, slope/ground contact, native ball/cup dimensions and measured capture allowances. |
| Integrated throughout | Package F: lighting, shadows, native sand/terrain detail, texture sampling/compression and smooth atmospheric depth. |
| Integrated throughout | Package G: hosted loading, existing shaping/ready stalls, resource lifecycle and frozen-candidate timing. |

The flag-marker/green-boundary relationship and ordinary-canopy resistance law require original-game measurements. The original slope-responsive gauge is supported by Nintendo's guidance; its exact geometry and formula still need calibration. Preserve those distinctions while implementing the owner's requested outcomes.

Retain the concrete M18 evidence: the faint scorecard in the still and short recording, player-facing `u` labels, slow cold/repeat startup, and final 50.0 ms whole-hole stalls. They are incorporated into M19 rather than discarded. The normal two-home physical-controller check remains open while other work proceeds.

## Next action and evidence pointers

Current source candidate at development commit `109559e`: Package B changes the setup default to Standard, uses the native active start-hole marker and renders a flat warm course-map background. The Chrome/controller fixture passed at three viewports, with measured Bonny/Dunes map residuals of 10.302/7.307 mean absolute RGB. A fresh Standard-tee route then completed all 18 Bonny holes, rematch and a normal keyboard meter shot on the staged loopback Worker. The full round used accelerated legal replay. Exact full original option cycling is still pending. Evidence: `research/milestone19-results.md#package-b-setup-correction-candidate`, `reports/milestone19/setup/revised-05/` and `reports/milestone19/public-solo-standard-18-01/`. The current public production release has not changed yet.

Next action: export the reviewed source through `python3 -B tools/public_solo_export.py`, build and run the prescribed Worker tests on pinned Node 22.22.0, verify solo functionality and assets, then promote the incremental M19 candidate while retaining the M18 rollback. After hosted verification, continue Package A by inspecting the held-out sidehill residuals (5.2, 7.96 and 15.33 px) and the 8 px green-boundary offset against the original held-out frames; correct the meter source, then rerun `node tests/meter_fidelity.mjs` and `python3 -B tools/meter_compare.py` in fresh M19 evidence directories. M19 performance, vegetation/weather, course-wide tree, surface and physical two-home checks remain open; none blocks those tasks.

Useful original local evidence locations recorded in M18:

- `reports/milestone18/production-final-round/` — final production solo round/scorecard.
- `reports/milestone18/production-round-a-02/public-entry.mp4` — short public-entry, one-hole and rematch recording; not the full 18-hole campaign. The supplied copy has no audio stream and its encoding rate does not prove render FPS.
- `reports/milestone18/release-20261210-055827-c2b1d57-0c59fc2c/release/summary.json` — final fixed trials.
- `reports/milestone18/pair-pacing-20261210-060310-c2b1d57-ce6a6b5f/pair-summary.json` — final full-hole timing failures.
- `research/milestone18-results.md` — current functional, hosted-loading and deployment evidence links.
- `research/ADVANCED_TOOLKIT.md` and the installed Super Rush research pack — original reference/tool commands.

These are paths in the full Mac project, not a claim that their large assets exist in the release repository. Resolve changed paths from the current report. Update the active hypothesis, exact reproduction command, latest outcome, next action, owned processes and remaining blockers here at a necessary handoff.
