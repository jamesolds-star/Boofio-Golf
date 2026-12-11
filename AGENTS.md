# Boofio Golf — continuing Codex instructions

## Checkout identity

This GitHub repository is the **release export**, not the complete development project. The full project, original-game tools, extracted assets and research are on the owner's Mac at `/Users/olds/Developer/Boofio-Golf`. These checkouts have separate Git histories. Do not replace the full project with this export or assume the export contains every research file.

Read `docs/codex/CONTINUE.md` and `docs/codex/STATE.md` before continuing. The first file explains how to install the shared instructions below into the full development project without replacing its existing instructions. Installation is documentation work, not a deployment.

<!-- BEGIN BOOFIO CONTINUING WORK -->
## Goal and current priorities

Build a faithful, playable browser recreation of **Mario Golf: Super Rush v4.0.0**, using the owner's existing original game, tools, extracted native assets and footage. Fidelity means matched behaviour, animation and presentation; an internal test pass alone does not establish it.

The active campaign is **docs/codex/MILESTONE_21.md**. Read it through its end marker. Start with Mario and Luigi on Bonny Greens hole 1 through ordinary input, comparing their actual club, grip, address, contact and complete hole against Super Rush v4.0.0. Use the full local project and the original game. Preserve unfinished M19/M20 requirements, including HUD, local play/CPU and public named rooms. Use docs/codex/MILESTONE_20.md, THREEJS_RESEARCH.md, PUBLIC_PLAY_DESIGN.md and the nine references under docs/codex/references/m20/.

Track the independent player feedback in KNOWN_ISSUES.md. Inspect responsive gameplay composition, horizontal controls, planted stance, sand/rough escape, the moving second sweep, contextual spin/shot type, aerial camera and course music in ordinary play.

Protect public local play at https://boofio-golf.jamesolds-279.workers.dev/. **Play Golf includes single player**: one human and no CPUs must start a complete local round without a username, password, room, second controller or WebSocket. Preserve all six existing courses and all 21 selection entries. Implement local play for up to four total humans/CPUs, with detected/claimed controllers providing the default human count and keyboard/touch remaining valid for solo.

## Latest owner decisions supersede older conflicting instructions

- Keep **Standard Golf only**. Play Golf goes directly to its standard round setup; do not add Speed Golf, Battle Golf, Target Golf or a golf-mode chooser. Keep **button/stick controls only**; do not add motion-control setup, motion input or motion gameplay. The M20 motion-guide reference is a layout reference, not an instruction to support motion controls.
- Use native illustrated tiles for **Play Golf** and **Online Multiplayer**, with Options available. Preserve the native black footer, red/white button indicators, original typography and selection treatments. Generic flat buttons are not a substitute. The latest supplied layouts supersede earlier requests to centre every control.
- Online play is **public from any network**. Any visitor can enter a display name, create a randomly named room or join a named room. The creator is that room's host. Start Game appears at two humans. Use a maximum of four humans per online room as the current implementation choice. Retire fixed owner/guest IP admission, the old 159.196.107.59 restriction, passwords, special host launchers and invitation-token prerequisites. Room names are explicitly requested. Preserve anonymous reconnect identity and server-side membership/turn checks.
- Use exactly **one standard club set per character**. Remove Star/Super Star selection and upgrade-set dependencies. Retain character-specific standard stats, normal spin/shaping and character Special Shots when enabled by the rules.
- The approved intro is unskippable in normal app navigation, defaults to sound on, has no Skip or Enable Sound overlays, and ends on its last-frame background with Press A to start. If audible autoplay is blocked, use one branded tap/click/Enter interaction before the intro; do not pretend browser policy or device mute can be overridden.
- Wind choices are **Light, Normal, Strong, Very Strong**. Recover and validate the underlying values in the original. Course setup must visibly expose Tee off / the native A action.
- Match original art and behaviour first. Selectively benchmark modern rendering techniques; do not convert the whole engine to Ponlai/WebGPU merely because a demo looks impressive.

These changes are authorised product work. Historical M15–M19 documents remain evidence; their old access restrictions, two-seat limits and exclusions of CPU play do not override the latest owner request.

- The owner set a hard rendering ceiling of **1280 × 720** on 11 December 2026. Keep the live game, gameplay canvases, native HUD canvases and all new capture/test viewports at or below that backing resolution, including high-DPI displays. Do not run a 1080p profile, capture or campaign. References to 1080p commands below are archival instructions only and are superseded by this cap.

## Work independently and compare against evidence

Use one authoritative backlog and preserve existing defect IDs. Reproduce a real discrepancy, inspect the original assets/game, make a testable hypothesis, implement a coherent fix, compare matched frames and motion, run the relevant regressions, checkpoint and continue. Do not stop at an implementation plan or ask the owner to approve routine decisions already within this goal.

Use the actual original golfer, course, club, lie, wind, input and camera state. Separate direct observations, user-requested adaptations, inferred formulas and unresolved details. Still images establish composition, not hidden alpha channels, complete motion curves or exact physics coefficients. Use held-out cases for fitted rules. The original emulator's wall-clock timing is not a reliable timing reference when it runs below native speed.

Do not trade away fonts, transparent-edge colour, gradients, material animations, scenery or shot behaviour to make a performance number pass. Profile before optimising. Keep all output at or below 1280 × 720.

## Verification, release and continuation

Follow the frozen-candidate checks and release policy in CONTINUE.md and MILESTONE_20.md. Distinguish normal-speed play, accelerated legal progression, uncaptured pacing, screenshot comparisons and physical controller testing. Record exact source/export commits, app and manifest IDs, fixture and raw results; retain failed runs. Do not retry unchanged tests until a favourable result appears.

Continue the already authorised source/export/GitHub/R2/Cloudflare workflow when its applicable release gates pass. Preserve an independently deployable solo rollback and its assets. A documentation commit or passing localhost test does not establish that a public release is updated. Verify the public site after deployment, including solo and the changed online flow.

Keep one serial owner of heavy Mac emulator/browser/GPU profiling. Delegate independent source analysis and review where useful. Preserve originals, user files and unrelated processes. Check actual disk/memory pressure before expensive work; do not attribute every stall to historical swapping.

Continue until the agreed scope meets its checks or a genuine access/input/runtime limit prevents more useful authorised work. At a necessary stop, record exact state, next command, evidence and narrow blockers; continue other unblocked items where possible. Do not bypass permission boundaries or promise work will continue after the agent stops. Do not call finite tested coverage universal perfection.
<!-- END BOOFIO CONTINUING WORK -->
