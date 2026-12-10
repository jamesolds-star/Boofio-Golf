# Boofio Golf — continuing Codex instructions

## Checkout identity

This GitHub repository is the **release export**, not the complete development project. The full project, original-game tools, extracted assets and research are on the owner's Mac at `/Users/olds/Developer/Boofio-Golf`. These checkouts have separate Git histories. Do not replace the full project with this export or assume the export contains every research file.

Read `docs/codex/CONTINUE.md` and `docs/codex/STATE.md` before continuing. The first file explains how to install the shared instructions below into the full development project without replacing its existing instructions. Installation is documentation work, not a deployment.

<!-- BEGIN BOOFIO CONTINUING WORK -->
## Goal and priorities

The current owner-directed campaign is `docs/codex/MILESTONE_19.md`. Read it in full and execute its enlarged scope, with the shot meter, HUD and native round-setup presentation first. It supersedes the initial M18-derived short queue; retain the protected public-solo baseline and the operating rules below.

Build a faithful browser recreation of **Mario Golf: Super Rush v4.0.0**, using the owner's existing original-game reference, extracted assets, tools and recordings. Treat fidelity as observable behaviour and presentation that must be compared, not a label earned by passing internal tests.

Preserve the delivered public game at `https://boofio-golf.jamesolds-279.workers.dev/`. Public Single Player is the first protected capability: one golfer, one ball, all six existing courses and all 21 existing selection entries, with no password, room, second controller or multiplayer connection. Preserve existing working local and online play while improving it.

Intentional differences from the original are the approved Boofio intro/title background, **Press A to start**, centred **Play Golf** and **Options** menu choices, removed unwanted menu tiles, public solo access and added online multiplayer. Do not undo these when matching the original. Larger theming, new modes and an engine migration are outside the current fidelity/stabilisation objective.

Online access remains password-free: the owner's separately configured network may host; the guest network `159.196.107.59` may join; at most one host and one guest occupy a room. Preserve automatic reconnect sessions, turn ownership and server-side admission. These checks must never gate public solo or its assets. Never enrol a cloud runner's address as the owner's network.

## Work independently

Read the current state, relevant local instructions, original-game research and the existing behaviour matrix. Maintain one authoritative working backlog. Update it and the concise continuation state as work progresses. Historical milestone results remain historical evidence.

Choose the highest-priority reproducible defect or uncertainty, obtain the missing evidence, fix it in the source, compare the result, run relevant regressions, checkpoint and continue to the next item. A completed subtask, a failed test, an unresolved physical-controller check or a milestone number is not by itself a reason to ask the owner what to do next. Carry out ordinary authorised reversible engineering and release preparation without repeated permission requests.

Use the available original game and tools before inventing approximations. Match the relevant golfer, course, lie, club, wind, shot input, camera and state. Establish which observations are facts and which remain hypotheses. Use separate held-out cases where a fitted rule is supposed to generalise. Internal regression success proves consistency, not original-game parity.

## Evidence and quality

Repair player-visible graphics and behaviour without trading away the target: retain fonts, alpha, transparent-edge colour, gradients, material animation, shadows, terrain detail and shot behaviour. Investigate costs before choosing optimisations. Do not silently reduce the framebuffer, remove scenery, shorten presentation or weaken acceptance thresholds to obtain a pass.

Distinguish accelerated legal-replay progression tests, normal-speed input/play tests, uncaptured frame timing, visual comparisons and physical two-home controller tests. Record the exact tested revision, app/manifest IDs, fixture, conditions and raw evidence. Retain failed and interrupted runs. Do not retry unchanged trials until a favourable sample can be reported as success.

Use the frozen-candidate checks and release policy in `docs/codex/CONTINUE.md`. Preserve a known-good public-solo rollback. Check actual production after any deployment; a localhost pass does not establish hosted performance.

## Resource and stopping discipline

Keep one serial owner for heavy browser/emulator/renderer profiling on the Mac. Delegate independent source analysis or review when useful, then integrate and verify. Inspect disk and memory pressure before expensive campaigns. Preserve originals, useful evidence, user files and unrelated processes; clean only identified disposable task outputs through authorised reversible actions.

Continue while useful authorised work is possible. If an actual access boundary, missing indispensable input, runtime/budget limit or exhausted diagnostic path prevents progress, save the exact continuation point and explain the narrow blocker. Do not bypass tool permissions or claim work continues after the agent stops. When one item is blocked, continue another unblocked item.

Keep updates concise and centred on what changed, what the evidence establishes and what is next. Do not ask the owner to design the next milestone. Never call the whole game perfect on the strength of a finite test set.
<!-- END BOOFIO CONTINUING WORK -->
