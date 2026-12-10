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

### Current requested campaign: Milestone 19

The owner has expanded and reprioritised the next run. Read [MILESTONE_19.md](MILESTONE_19.md) in full. Its scope supersedes the earlier scorecard/loading-first short queue. This is a directive and planning update; it does not claim any M19 game implementation or deployment has occurred.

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

Initial next action: install/reconcile all four guidance files in the full checkout, confirm the actual source/release/environment, then capture the original shot-meter sequence and round-setup journey and reproduce their current mismatches. Start Package A and the connected Package B work. Source-only tree/material/loading investigations may run independently; do not run competing heavy measurements. Save active evidence, hypotheses and exact next commands here as implementation begins.

Useful original local evidence locations recorded in M18:

- `reports/milestone18/production-final-round/` — final production solo round/scorecard.
- `reports/milestone18/production-round-a-02/public-entry.mp4` — short public-entry, one-hole and rematch recording; not the full 18-hole campaign. The supplied copy has no audio stream and its encoding rate does not prove render FPS.
- `reports/milestone18/release-20261210-055827-c2b1d57-0c59fc2c/release/summary.json` — final fixed trials.
- `reports/milestone18/pair-pacing-20261210-060310-c2b1d57-ce6a6b5f/pair-summary.json` — final full-hole timing failures.
- `research/milestone18-results.md` — current functional, hosted-loading and deployment evidence links.
- `research/ADVANCED_TOOLKIT.md` and the installed Super Rush research pack — original reference/tool commands.

These are paths in the full Mac project, not a claim that their large assets exist in the release repository. Resolve changed paths from the current report. Update the active hypothesis, exact reproduction command, latest outcome, next action, owned processes and remaining blockers here at a necessary handoff.
