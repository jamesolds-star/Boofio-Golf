# Continue the Boofio fidelity programme

This is the standing continuation procedure after M18. The current owner-directed campaign is `MILESTONE_19.md`: read its full enlarged scope and use its HUD-first order. This procedure keeps implementation, comparison, verification and prioritisation within Codex so the owner does not have to relay routine decisions through ChatGPT.

## 1. Install once in the full development project

1. Locate the actual full development checkout, expected at `/Users/olds/Developer/Boofio-Golf`, and the independent release-export checkout. Read their existing `AGENTS.md` files and applicable nested instructions. Inspect branch, HEAD, working-tree changes and owned running processes. Preserve newer or uncommitted work; the M18 identifiers in `STATE.md` are a baseline, not an instruction to reset.
2. Retrieve the four guidance files (`AGENTS.md` and `docs/codex/CONTINUE.md`, `STATE.md`, `MILESTONE_19.md`) from the reviewed GitHub documentation branch using the existing authenticated GitHub connection or release checkout. Do not merge or cherry-pick the release repository's history into the full development history. Transfer only the intended documentation.
3. Install `docs/codex/CONTINUE.md` and the current `docs/codex/MILESTONE_19.md` in the full checkout, preserving any later owner-approved revision. Create `docs/codex/STATE.md` only if no current state exists; otherwise merge only missing baseline/reference information and preserve newer checkpoints, active work, evidence and backlog pointers. Merge the section between `BEGIN BOOFIO CONTINUING WORK` and `END BOOFIO CONTINUING WORK` into its root `AGENTS.md`, retaining other valid project instructions and its correct checkout identity. Replace an older copy of this marked section instead of appending duplicates. Reconcile obsolete password/multiplayer-only instructions with the owner's latest public-solo requirements.
4. Locate the existing active behaviour matrix and known-issues record under `research`/the project root. Record their actual paths in `STATE.md`. Reuse existing defect IDs and rows; add a row only when the observed issue is absent. Preserve old milestone evidence instead of rewriting it. `STATE.md` is a short resume pointer and release record, not a second full backlog.
5. Commit the guidance in the development checkout without mixing unrelated changes. Ensure future release exports preserve these root/docs files outside the served application. Installing these instructions must not initiate an application deployment.
6. Read the installed instructions explicitly in the current session, reconcile the current source and deployed release, then begin the highest-priority work. Do not finish at “instructions installed.”

If the full Mac environment is unavailable, state that limitation accurately. Do not claim the original game was played, local code was changed or physical controllers were verified from a remote export checkout. Continue useful work that the available environment can actually support.

## 2. Establish one current truth

Use the current local project, latest results, deployment configuration and live release IDs together. Record development commit, export commit, app ID, asset-manifest digest and actual public URL separately. A change in one does not prove a change in all.

Read `research/ADVANCED_TOOLKIT.md`, the installed Super Rush player/reference pack, applicable grid/tree research and the latest results. Locate a missing attachment in the existing research folders before asking the owner. Do not reinstall working tools or switch emulator/engine simply because another tool exists.

Use the owner's Super Rush v4.0.0 build for controllable state inspection. Measure emulator speed before treating its wall-clock timings as original timing; use suitable normal-speed source footage when emulation is slow. Extracted native layouts, animations, textures and collision data are strong evidence about their own contents, but verify their interpretation in the running original.

For each discrepancy, preserve a small original fixture and matched browser fixture. Record the relevant parameters and a compact outcome. For example, a putting-grid comparison needs the same lie, range, aim, camera and reveal phase, not merely two green screenshots. A tree-response claim needs identified tree geometry, entry path and ball speed, not a single successful collision.

## 3. Repeat the engineering loop

1. **Select and reproduce.** Pick a ranked existing defect or a high-impact unverified behaviour. State an observable expected result and the conditions that distinguish a fix from a cosmetic workaround. Reproduce on the current source; do not assume an old screenshot still describes it.
2. **Investigate.** Read the relevant implementation and original evidence. Make one testable hypothesis. Instrument only enough to locate the cause. For repeated stalls or loading problems, capture the critical path instead of applying unrelated global optimisations.
3. **Implement.** Make the smallest coherent source change that resolves the cause. Update the source exporter/asset pipeline where necessary, rather than patching only generated release output. Preserve native metadata, alpha, colour interpretation, animation and collision semantics.
4. **Compare.** Re-run the reproduction and a relevant held-out case. For visible work, inspect settled frames and motion against the original. For a numerical change, test the changed behaviour and neighbouring cases. Keep reference evidence independent of the implementation's generated expectations.
5. **Verify and checkpoint.** Run the relevant functional/regression checks, record the outcome, commit a reviewable improvement and update the authoritative backlog/state. Clearly distinguish implemented, verified, reference-matched, release-eligible and deployed.
6. **Continue.** Choose the next highest-value unblocked issue. Do not stop because a package or checkpoint is finished. After several experiments with no new information, change the diagnostic approach, save what was ruled out, or work on another item; do not accumulate speculative changes or rerun the same test for a lucky pass.

When the agreed in-scope backlog meets its acceptance criteria and the applicable release checks pass, report the validated coverage and remaining uncertainties and finish that goal. Do not invent new features or expand the scope merely to keep running; do not describe finite coverage as universal perfection.

A genuinely blocked physical two-home check stays open while rendering, loading, normal-speed play and original comparisons continue. Actual controller testing cannot be replaced by injecting an IP address or using a virtual pad.

## 4. Use verification proportional to the change

Keep a repeatable normal-speed player journey: public entry, intro/title, solo setup, tee shot with normal power/shape input, approach, putt, result, settled scorecard, pause/settings, rematch and return to title. Include controller/keyboard focus and release protection. Select additional lies, courses, equipment and characters according to the changed system.

Use the existing 161-case trajectory suite when physics or its shared data changes. Use the existing room/admission/reconnect tests when online state, Worker code or shared session handling changes. For a small menu-label correction, verify the affected states and unit conversions rather than replaying every historical campaign. For shared renderer, asset lifecycle, collision or release-export changes, broaden checks to the concrete affected risks.

Preserve all six public courses and all 21 selection entries. Concentrate detailed original-versus-browser play and expression/equipment verification on Mario and Luigi first, then expand roster coverage. Do not hide working choices to make a test matrix smaller, or describe all 21 golfers as fully verified merely because selection previews render.

Freeze a candidate before its final cohort. Record browser/version, device, framebuffer/DPR, capture status, network/cache setup, disk/memory conditions, fixture and every interval/sample. Keep instrumented diagnosis separate from uncaptured acceptance timing. Repeat after a justified fix or corrected test condition, retaining earlier failures. Do not combine earlier successful revisions with the final candidate to claim one complete pass.

Existing targets remain:

| Check | Target |
| --- | --- |
| Native 1280 × 720, DPR 1 pacing | Mean at least 59.5 FPS; p99 at most 17 ms; maximum interval at most 33.4 ms |
| Final fixed driver/handover cohort | All 10 consecutive planned trials meet every pacing target |
| Final complete two-player-hole cohort | All 3 planned holes meet every pacing target |
| Comparable cold transfer | At most 173.4 MB |
| Tee off to first controllable play | Median at most 12 s cold and 8 s repeat, including the normal flyover |

Native 1080p remains a separately reported longer-term quality target. Do not infer that it passes from 720p. Use comparable ordinary browser profiles for cache claims; temporary isolated contexts, accelerated replays and encoded video frame rates are different evidence.

## 5. Release useful improvements without losing public solo

Continue the authorised source-export, incremental R2 verification and GitHub/Cloudflare workflow documented in the current `DEPLOYMENT.md`. Confirm the target Worker/environment, exact staged bytes, relevant automated checks and rollback before promotion. Update the full project's sources so the next export retains each fix.

Before each maintenance promotion, record the mandatory checks for that change and the specific measured baseline failures that remain accepted debt.

The M18 policy deliberately allowed working public solo to ship with explicitly measured performance debt. Preserve that functional-first policy for a bounded maintenance fix only when its own acceptance checks pass and matched measurements show no material regression in the retained baseline. This is not permission to waive new failures or claim stable 60 FPS. Record any retained miss explicitly. A claim that a performance target is fixed requires that target's complete frozen-candidate cohort to pass. Sustained lag, crashes, loading failures, new memory growth, broken solo or broken session/turn integrity block promotion.

Do not restore an obsolete password/invitation gate or revert the whole site to multiplayer-only M15. Preserve the independently deployable M18 solo rollback and referenced assets. Worker rollback does not automatically reverse room storage; keep room/release compatibility and avoid destructive migrations.

After a deployment, verify the real public URL in a fresh unauthenticated browser: expected IDs, solo entry, a legal hole, settled result/scorecard, rematch and relevant changed behaviour. Show that the hosted game has no localhost dependency. Verify online only when relevant, using actual trusted network admission. Maintain an honest distinction between staged, production and physical two-home checks.

## 6. Keep sessions resumable

Use one active integration thread for this continuing goal. Independent agents may investigate separate issues or review changes; heavy Mac browser/emulator/profiling work must be scheduled serially so contention does not invalidate evidence. Avoid multiple agents editing the same core module or publishing competing releases.

When a fresh thread is needed, it reads the installed `AGENTS.md` and state instead of requiring a fresh milestone essay. If the installed Codex client supports a long-running goal, the same concrete goal and checks may be used there under its normal permissions. Do not promise unlimited background execution or use self-respawning loops to bypass runtime limits.

At a necessary stop, update the short state with: current commits and uncommitted changes, active defect ID, exact reproduction command/fixture, current hypothesis, last observed result, next action, useful evidence paths, owned processes and any precise blocker. Leave the project recoverable. Routine progress reports are informational, not requests for permission to continue.
