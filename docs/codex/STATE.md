# Boofio Golf — continuation state

Baseline reviewed: **10 December 2026, Australia/Sydney**. These are recorded M18 facts, not an instruction to reset newer work.

## Current release

| Identity | M18 Delivery B baseline |
| --- | --- |
| Public URL | https://boofio-golf.jamesolds-279.workers.dev/ |
| Full development checkout | `/Users/olds/Developer/Boofio-Golf` |
| Reported development checkpoint | `c2b1d57` |
| Independent release repository | `jamesolds-star/Boofio-Golf` |
| Release commit | `336fb3e325e296660f1240656dfcdc9d24d9a9d6` |
| Release Git tree | `1fd5692d14cf1baee1d7e7c8c9ffb2a3b36a7de9` |
| Public app ID | `18a5137ad7a8b65054f14cfe` |
| Asset manifest | `222b08e3173f5794bf153e0023be5270a4ac45723a49f553309b11075a94df36` |
| Reported Worker version | `ec13740c-0ec0-4ded-b065-82c361377819`, 100% traffic |
| Source evidence | Full project's `research/milestone18-results.md`; release repository's `DEPLOYMENT.md` |

The review independently read the private GitHub release commit/tree and public `/api/release`; the returned app/manifest IDs matched the report. It also inspected the supplied recording and scorecard. It did not rerun the Mac's entire acceptance campaign or play across the two homes. Preserve that distinction.

The known-good independently deployed **public solo** rollback is release commit `11cafb3ca2cc3502e9e7398f5d09a16ff4380037`, Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99`, app `4fbe270033f3af3f98c1fcc0`, with the same manifest. Recheck the current `DEPLOYMENT.md` before using it.

## What the report establishes

- Public solo is deployed with six courses and 21 selection entries. A fresh production browser completed an 18-hole Bonny round in 51 strokes, a rematch hole and a subsequent normal keyboard drive. The long functional campaign used accelerated legal replay, which is progression/scoring evidence rather than a complete normal-speed controller campaign.
- Each other course completed a staged solo hole. Mario, Luigi and Shy Guy completed holes; all 21 selection previews rendered. Full gameplay/equipment/expression coverage for every golfer has not thereby been established.
- Public solo recorded no room requests, WebSockets, missing resources or game errors in the reported production campaign. Password-free online owner room creation/closure and two-browser replay/reconnect/rematch passed their reported checks. Actual two-home Bluetooth play remains unverified.
- Final candidate: **10/10 fixed 720p trials passed; only 1/3 complete two-player holes passed every pacing criterion.** Two 50.0 ms intervals occurred during Mario shaping and Luigi ready. Earlier Delivery A's 3/3 result is a different cohort and must not substitute for this final result.
- Final production solo medians: **170.40 MB cold transfer; 0.106 MB repeat transfer; 28.13 s cold and 8.87 s repeat from Tee off to control.** Scene-ready medians were 23.15 s and 3.86 s. Navigation-to-control medians were 31.95 s and 11.15 s. Keep these metric origins separate.
- The report records an interrupted campaign when free disk fell to 151 MiB. Inspect current capacity and pressure; this historical observation neither proves a present problem nor explains every stall.

## Authoritative backlog and active work

**Installation action:** locate the existing active behaviour matrix and known-issues file, then replace this paragraph with their actual paths. Reconcile the following initial queue with existing row IDs; do not create a second independent defect tracker. Update this file to show only the current priority links, active experiment and release/resume state.

### Initial order

**0. Establish a usable measurement environment.** Check current disk, memory and owned browser/emulator processes. Identify disposable task caches without deleting originals, reference recordings, evidence or user files. Use one controlled foreground browser for timing. If capacity prevents valid testing, continue source analysis and save a specific capacity blocker rather than retrying heavy campaigns into failure.

**1. Reproduce the scorecard's faint presentation and correct verified UI-unit defects.** The supplied final-round `scorecard.webp` has exceptionally faint title, scores and controls. The 72.93-second `public-entry.mp4` also shows a faint one-hole card at 64.4/64.6 s, then a rematch loading screen by 64.8 s. Hold a fresh scorecard several seconds after its transition, after both a normal hole and a full round, before assigning a cause. Compare settled panes/text/focus with the original. Inspect alpha, native material/vertex colours, animation state, compositing and overlay ownership as hypotheses. Do not blindly reveal the hidden semantic table: the release's native scorecard intentionally draws a canvas above it.

The supplied video directly shows `Elevation +5 u` near 24 s and `145 u` / `72 u` near 51 s alongside a `yd` distance display. Audit player-facing distance/elevation formatting and verify the original's intended units and conversion. Correct presentation consistently across setup, flyover, clubs, meter, rangefinder, putts, HUD and score screens. Do not rename raw physics units or change simulation distances to hide a display issue. Search the final current build first: the short clip belongs to Delivery A, whereas the final 18-hole evidence belongs to Delivery B.

**2. Reduce actual hosted time to play.** Profile one frozen build through request discovery/queuing, connection/TTFB/transfer, decompression, texture/model decode, scene creation, shader/GPU preparation and normal presentation. Compare cold/repeat and hosted/loopback using matched conditions. The earlier loopback and final production cohorts are useful clues, not a controlled proof of one bottleneck.

Load only assets needed for the selected solo course, golfer, equipment and current route before first play; verify where this is already done. Choose compression, cache/header changes, conversion, preload or lifecycle work from measured costs. Preserve alpha-edge RGB, colour space, animation/material bindings, geometry/collision accuracy and visual detail. Smaller downloads alone are not success if decode, GPU memory or first draw becomes worse. The low final repeat transfer suggests that repeated bulk downloads are not established as the current solo warm-path cause. Keep the normal flyover in the first-control metric; an explicit Skip action is a separate measurement.

**3. Resolve the remaining real-play stalls.** Reproduce Mario shaping and Luigi ready on the final source, separating CPU work, GPU work, allocations/collection, asset/shader preparation and environmental contention. Use existing timing tools before adding more. A single captured trace can identify a hypothesis; promotion of a claimed pacing fix needs all planned uncaptured trials on the frozen candidate. Preserve native resolution and fidelity.

**4. Continue the existing original-game parity backlog.** Prioritise Mario and Luigi normal-speed tee-to-cup play, input timing, camera transitions, putting and ground/cup contact, then widen coverage. Revisit unresolved putting-grid boundaries/marker motion, tree-family coverage/canopy response, eye/expression animation and equipment against the existing original evidence and matrix. Inspect menus, pause/settings, minimap, HUD fonts/layout/alpha, gradients, wind and shot-shaping indicators, trail, terrain joins, lighting and shadows through matched fixtures. Existing tests and recovered assets are starting evidence, not a declaration that these areas match perfectly. Do not invent exact tree resistance or grid rules from earlier player hypotheses.

**5. Complete the physical two-home check when the people/devices are available.** Normal public URL, owner Create/open, friend Join from `159.196.107.59`, distinct golfers, Ready, one legal hole, guest refresh/reconnect, next shot and rematch. A changed network address affects online admission only. This check must not block unrelated fixes or public solo.

## Next action and evidence pointers

Initial next action: install/reconcile the guidance in the full checkout, confirm the actual source/release/environment, then reproduce a settled scorecard and trace current unit formatting. In parallel, a source-only review may map the hosted startup critical path; do not run competing heavy measurements.

Useful original local evidence locations recorded in M18:

- `reports/milestone18/production-final-round/` — final production solo round/scorecard.
- `reports/milestone18/production-round-a-02/public-entry.mp4` — short public-entry, one-hole and rematch recording; not the full 18-hole campaign. The supplied copy has no audio stream and its encoding rate does not prove render FPS.
- `reports/milestone18/release-20261210-055827-c2b1d57-0c59fc2c/release/summary.json` — final fixed trials.
- `reports/milestone18/pair-pacing-20261210-060310-c2b1d57-ce6a6b5f/pair-summary.json` — final full-hole timing failures.
- `research/milestone18-results.md` — current functional, hosted-loading and deployment evidence links.
- `research/ADVANCED_TOOLKIT.md` and the installed Super Rush research pack — original reference/tool commands.

These are paths in the full Mac project, not a claim that their large assets exist in the release repository. Resolve changed paths from the current report. Update the active hypothesis, exact reproduction command, latest outcome, next action, owned processes and remaining blockers here at a necessary handoff.
