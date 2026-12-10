# MILESTONE 20 — Original Presentation, Complete Local Play and Public Rooms

Owner-directed continuation, **11 December 2026, Australia/Sydney**.

**Read this entire directive through END OF MILESTONE 20 DIRECTIVE, then implement it.** This is a substantial continuation of M19, with new reference images and changed local/online requirements. Work through reviewable checkpoints and keep checking the result against the original without requesting routine approval. Do not finish at a plan, an installed instruction file, or a relabelled menu.

## 0. Goal, precedence and protected game

The goal remains a faithful, smooth, enjoyable browser recreation of **Mario Golf: Super Rush v4.0.0**, with the owner's specified menu removals, Boofio intro and added public multiplayer. Use the original game, extracted data/assets, existing tools and normal-speed footage as evidence. Improve the actual playable game and publish the verified result at:

https://boofio-golf.jamesolds-279.workers.dev/

Continue from the current full development checkout and newest valid work. Initial source research inspected **afb753ef86e8363743d4808eda17ced3d8b144ef**, an **M19 interim maintenance release**. During preparation, main advanced to **064c816f24bfe1757cbfe30e62a449dc10eb9bdf**, with round-setup corrections; this handoff preserves that newer source. The last independently read public app ID was **820400a521fe6acee9d301e2**, while the new deployment record describes candidate **e57a791e35c68d06d7857593**. Reconcile actual live deployment instead of assuming a commit is already serving. These are observations, not reset instructions. Inspect the latest local M19 results. Do not claim M19 was completed merely because a release was deployed.

Read AGENTS.md, CONTINUE.md, STATE.md, THREEJS_RESEARCH.md, PUBLIC_PLAY_DESIGN.md, references/m20/README.md, the installed Super Rush research pack and MILESTONE_19.md. Carry forward every unfinished M19 package: HUD/menus, trees, vegetation/weather/NPCs, surfaces/cup, lighting/textures/haze, delivery and pacing. This directive overrides conflicting older product decisions.

### Decisions that now take precedence

- **Public solo stays fully playable.** Play Golf is the local route; one human and zero CPUs is single player. It requires no username, password, room, online session or second controller.
- Local Play Golf supports **one to four humans**, optional CPUs, and **four golfers total maximum**. Detected and claimed gamepads initialise the human count. Keyboard/touch solo remains available.
- **Online Multiplayer is public to anyone from any network.** Any visitor can create or join a uniquely named room. The old fixed guest IP, owner-network restriction, private launcher and password/invitation-token requirements are retired. A room name is explicitly requested by the owner.
- Use **two to four human players per online room** as the chosen product limit. Start Game appears once at least two humans are present. The creator hosts that room; there is no privileged owner Mac requirement.
- Use **native illustrated tiles** for Play Golf and Online Multiplayer, with Options available. The supplied native layout and black footer conventions supersede earlier instructions to centre every button or reduce everything to plain controls.
- There is **one standard club set per character**. Remove Star/Super Star set selection, progression-dependent equipment variants and their runtime dependencies. Retain each character's own standard values and their Special Shot when enabled.
- Wind choices are exactly **Light, Normal, Strong, Very Strong**. Recover their native numeric behaviour. There must be a visible, functional Tee off / A start action on round setup.
- Remove **Skip** and **Enable Sound** overlays. Play the complete approved intro with sound enabled by default, then show its last-frame background with **Press A to start**. Honour actual browser audio restrictions using the entry design below.
- Keep the current renderer for the main implementation. Selectively apply useful modern Three.js techniques; a full Ponlai/WebGPU migration is not a prerequisite for the requested fixes.

Preserve all six existing courses, all 21 existing character selections, normal scoring, penalties, rematch, controller/keyboard controls and independently deployable public solo. Do not replace working play with a restricted demo to make the test matrix easier.

## 1. Research conclusions to act on

The linked Reddit project is **HuberyLL/ponlai**, inspected at 3ed91bcb2bae595e8af5568740b82a33972128fc. It is substantive rendering work. Its strongest immediate contributions are deterministic reference fitting, CPU/GPU/startup measurement and hierarchical wind animation.

Boofio uses Three.js 0.170.0, WebGLRenderer, onBeforeCompile modifications and ShaderMaterial. Ponlai pins 0.187.0 and uses a custom WebGPU/TSL pipeline with private renderer integrations. Three's official migration guide requires porting those WebGL custom materials/hooks to node materials/TSL; changing an import does not perform that port. A version upgrade and a renderer migration are separate changes.

Do not import a cinematic island's ocean, extensive volumetrics, auto-exposure or tone treatment without a matched Super Rush need and measured benefit. Ponlai's demo and profiler policy do not establish sustained native 60 FPS, fast first play or phone support for this game. Its dormant vegetation Physics module is not a golf canopy solver.

Apply the following methods immediately:

1. Fix camera, state, clock/animation phase and input for original/candidate comparisons.
2. Measure multiple regions and views to separate wrong colour conversion, lighting, material response, texture scale, haze and exposure. Fit against several native scenes; reserve held-out scenes.
3. Profile the actual game's CPU, GPU passes, allocation/GC, first-use compilation and loading critical path. Keep diagnostic instrumentation separate from final displayed-frame measurements.
4. Benchmark selective glTF/Meshopt/KTX2 processing, cache reuse, vegetation deformation and spatial-query acceleration only where the measured costs justify them.
5. Preserve original assets and material/animation metadata. Adapt useful third-party code with its required notices; do not inherit another project's weaker acceptance thresholds, user-question policy or unrelated assets.

Use THREEJS_RESEARCH.md for the inspected files, primary sources and bounded experiments. The result of an experiment may be adoption or a documented rejection; it must inform implementation rather than become another open-ended research detour.

## 2. Establish an exact reference contract

All nine uploaded images are stored unchanged under **docs/codex/references/m20/** with checksums and a detailed audit. Inspect them directly.

| Reference | Required use |
| --- | --- |
| main-menu-native-tiles.webp | Illustrated tiles, native heading/focus planes, original menu artwork and bottom controls. Exclude the unrelated XLink watermark. |
| controller-selection-native.webp | White left panel, blue selection ribbon, large framed panel, generic gamepad adaptation, native black footer and red button cues. |
| player-setup-cpu.webp | Total/Human/CPU Skill layout, native panel hierarchy and CPU selection. Replace blank pawns with golfer portraits/models as requested. |
| player-setup-four-humans.webp | Four human seats; the original caption says Controllers: 1, confirming shared-controller turn play. |
| character-selection-stats.webp | Roster rail, animated golfer, native name panels, Power/Stamina/Speed/Control/Spin, Special Shot text and footer. |
| shot-meter-slope-and-clubs.jpg | Curved gauge, white contour, green checker, red risk areas, flag marker, selected white club card, Shot Type/Half Shots, top-left HUD and striped guide. |
| overhead-aim-and-haze.webp | High overhead camera, carry/roll annotations, targeting line/arc, minimap, distance text and aerial depth. |
| bunker-sand-and-grass.webp | Sand grain, grass/fringe detail, boundary blending, slope shading and character/club contact shadows. This is a cropped 1280 × 927 material reference, not a viewport template. |
| motion-controls-guide-layout.webp | Native guide panel, typography, coloured callouts and footer composition. It does not require browser Joy-Con motion support. |

The owner also mentioned images(7), but that file was not supplied. Continue using the local original game and existing Special Shot footage; do not ask for it unless it becomes indispensable to a specific unresolved question.

For each important requirement, record whether it is **observed native behaviour**, **owner-requested adaptation**, **measured approximation** or **unresolved hypothesis**. Still images establish composition and visible states. They cannot uniquely determine an alpha channel, complete animation, wind distribution, collision coefficient or shot formula.

Record a fixture's version, course/hole, tee/pin, golfer, standard equipment, lie, aim, shot type, power/spin/shape, wind/weather, camera, viewport and phase. Use original normal-speed footage for timing when Ryujinx is slow. Native layout/data/animation identifiers are preferable to manually tracing compressed screenshots.

### Initial priority and work order

First reproduce and repair the missing start action and plain-button menu regression. In the same initial package, reconstruct the shot meter/HUD and selected-club behaviour. Follow with complete local controller/CPU play and real public-room implementation. Source-only investigations can run in parallel; keep heavy rendering/emulator measurements serial. Integrate trees, world animation, surfaces/cup and performance continuously. All packages remain in scope.

Preserve the newly landed Standard-tee default, native active start-hole marker and warm map-background fixes. STATE.md carries their source checkpoints/evidence plus existing held-out meter residuals and reproduction commands. Reproduce the remaining issues on the newest source; do not recreate fixes already present or discard useful calibration work.

## 3. Package A — Entry, native menus and a complete route to the tee

### A1. Approved intro and browser audio

Remove both Skip and Enable Sound elements, their focus targets, and hidden app keyboard/gamepad shortcuts that bypass the intro. Default audio to enabled and attempt audible inline playback when the browser permits it.

If audible playback is blocked, hold the approved poster and present one branded **Tap/click to begin** entry action, with keyboard Enter support. In the trusted interaction handler, call video playback and resume the audio context directly; do not defer both behind an awaited download. Then play the complete intro from its beginning with no skip or sound overlay.

This is the supported response to browser restrictions, not a silent/muted fallback that defeats the owner's request. Gamepad polling alone is not a portable documented user-activation event. Test actual supported browsers; a fresh phone may need that initial tap. Application code cannot override device mute, volume or browser permission choices.

Transition on successful completion to the approved last-frame background and **Press A to start**, with equivalent keyboard/touch activation. Consume/release the preceding input so it cannot activate two screens. Prevent double audio, repeated video listeners and stale playback after returning to title. Handle media/network errors with a clear retry path; an unskippable intro must not become a permanent broken-media lockout.

Acceptance: fresh and returning desktop/phone profiles under ordinary autoplay policy; complete audible intro when permitted/unlocked; no Skip/Enable Sound; correct last frame; controller/keyboard/touch title entry; no accidental double activation. Do not use developer autoplay exemptions as proof.

### A2. Restore illustrated native tiles

Recover the actual native tile artwork, pane geometry, font, focus treatment, transitions and sounds. Use two substantial illustrated tiles labelled **Play Golf** and **Online Multiplayer**; use an appropriate removed original tile's artwork for the latter. Keep Options accessible in the same visual language. Preserve artwork, composition and transparent edges when changing labels.

Do not replace a tile with a small plain HTML button, CSS dashboard card or a screenshot containing foreign watermarks. Trace why the interim export lost its art: asset mapping, loading order, CSS, fallback or state routing. Fix the full source/export path so re-export/reload cannot revert it.

Use the original black action bars and red/white controller prompts **where the original shows them**, at their native relative positions. Do not force a black bar over gameplay states that do not have one. Preserve a logical layout/safe area at 720p, 1080p, common laptop ratios and phone landscape. Keep portrait room entry usable and provide an intelligible gameplay adaptation; never stretch all art or clip an essential control behind a notch/keyboard.

Touch targets may be larger than the visible native glyph. Focus, pointer, keyboard and gamepad actions must invoke the same state transitions. Keep Back/OK/Start ordering and native selection highlights consistent.

### A3. Round/course setup must be complete

Preserve the improved original-style course/map panel and rebuild any remaining controls with native assets. Provide an unmistakable **Tee off** / **A: Tee off** action in the map panel's lower area or the correct native footer, with a clear focus state. It must be visible and reachable by gamepad, keyboard and touch in every supported viewport, not merely an invisible handler.

Include the supported 3, 6, 9 and 18-hole choices, relevant start-hole/course options and Special Shots setting. Preserve existing valid rule choices while removing special club sets. Confirm every displayed choice changes the real round and survives Back, character changes, reload where intended, and rematch.

Wind selections must be exactly **Light / Normal / Strong / Very Strong**. Search native localization strings, enums, configuration and code references with the installed tools. Confirm the values in v4.0.0. Recover bounds/distributions/direction rules and weather dependencies; do not guess four arbitrary mph numbers or convert labels into a decorative difficulty setting. Test each choice through setup → first HUD → actual shot → handover/rematch.

Choose one coherent locale/unit policy. The references mix mph, m/s and Japanese labels; they do not authorise inconsistent conversions. Convert once at the display boundary, apply correct rounding, and keep shot simulation, HUD arrows and vegetation driven by the same authoritative wind state.

In a public room, the host selects the course/round rules and all clients see the canonical configuration. Starting must freeze that configuration for the round.

### A4. Pause, options, results and fonts

Finish the native pause/options work without reverting to clinical browser forms. Preserve recovered panes, gradients, masks, focus states and fonts. Match transition duration and sounds. Verify resume does not leak menu inputs into a shot.

Repair any remaining faint scorecard/incorrect inherited opacity; inspect the fully settled results screen, not only an early fade frame. Preserve scoring, rematch and return. Native Nice Shot and related overlays require correct glyphs/art, outlines, colours, scale, placement, entry/hold/exit animation and timing. A generic font with similar words is not sufficient.

## 4. Package B — Shot meter, club controls and complete HUD

This is the main fidelity package. Fix shared asset/geometry/binding causes rather than adding compensating overlays.

### B1. Trace every meter layer and use one geometry

Inventory the standard-set native textures/panes/material/animation bindings for the meter. Separate ordinary, putting and Special Shot states from Star/Super Star equipment variants. Removing upgraded sets does not justify deleting genuine standard-shot red risk regions or character Special Shots.

For each drawn layer, record its source, purpose, coordinate system, mask, alpha/blend mode, depth/order and lifetime. Identify duplicated DOM/canvas/WebGL layers and incorrect handover cleanup. Resolve straight versus premultiplied alpha, colour-space conversion and edge RGB correctly.

Build the frame/outline, dark interior, green checker, coloured fill, risk areas, moving timer, shaping arrows, flag and labels around one calibrated curved coordinate path. They must remain registered during lie/club/aim changes, fills, shaping and fades. Do not bend only one image while another border remains straight. Preserve native red risk width, transparency, checker frequency and orange/base details.

Compare over bright grass, dark trees and sky at matched camera scale. A still RGB screenshot cannot reveal exact alpha; native blend data and multiple backgrounds can discriminate a false match. Fix material/render ordering rather than hiding defects with global opacity.

### B2. Calibrate lie curvature, green/checker span and flag placement

Measure local slopes along and across the aim direction using the actual native terrain/collision interpretation. Test flat, uphill, downhill, both sidehills and compound lies with aim rotated and club/character held constant. Separate lie-induced gauge bending from the player's subsequent shot shaping.

The owner observes that the flag relates ball-to-hole distance to the aimed green extent. Investigate that directly. Hold cup/ball/club fixed while rotating aim across different near/far green intersections; then vary club, lie, elevation, pin and green shape. Measure mini-flag position along the gauge, displayed distances, checker boundaries and any off-axis treatment. Test competing hypotheses against held-out cases.

Do not hardcode a screenshot position, a universal far-green ratio or a club-range ratio without evidence. Recover native data/code where possible. Record the supported formula, units, limits and confidence. Native slope support is documented; its exact geometry is still a calibration task.

### B3. Correct timed shaping and one-to-three arrows

Implement the actual standard-set shot state machine: ready/aim → power selection and supported spin input → shaping interval → locked shot → animation/flight. Nintendo describes the second rising line as the **shaping timer**, not the old accuracy minigame.

Use the user's requested **left-stick** interaction and verify it against the original v4.0.0 Pro Controller guide and input capture. A Nintendo web article says Right Stick, so do not blindly copy that conflicting wording.

Match one, two and three directional arrows, their native growth, spacing, angle, appearance and lock timing. Measure how hold duration, stick magnitude, direction changes, release and deadzone affect strength. The direction should update while the current native shaping interval is open. Lock at the actual native boundary; where a standard character has multiple segments, respect each segment's own commitment rather than letting later input rewrite an already committed segment.

Verify low and high power windows, brief tap, long hold, diagonal input, reversal, release, last-interval input, pause and reconnect. Use simulation time/input timestamps rather than rendered-frame counts. Preserve character-specific standard spin/segment differences. Show matching animation/arrow feedback and use the same resulting parameters in physics.

### B4. One standard set, selected club card, Shot Type and Half Shots

Remove upgraded-set selection from character UI, footer actions, round payload, saved settings, unlock paths and asset preload. Convert older saved selections to the corresponding standard set explicitly. Keep archived source assets intact; remove unnecessary runtime dependencies instead of deleting original masters.

Each character retains their own standard power/control/spin and supported clubs. Do not flatten the roster to one generic stat line. Do not remove Special Shots.

Match the reference club list: **unselected dark-blue rows show club abbreviations; the selected club has one white detail card with its icon and maximum displayed distance.** Correct row order, spacing, selected position, focus animation, labels, Club Info and available footer prompts.

Read the original Golf Guide and native data for **Shot Type** and **Half Shots**, then implement their actual supported states and transitions. Capture the same club/lie before and after toggling: displayed range, power timing, selected card, launch height, carry, rollout, animations and allowed spin/shaping. Do not assume half shots mean half initial speed, half time, or a universal multiplier for every club. Hide/disable only states the original or the intentionally reduced rules actually do not support.

### B5. Trajectory guide, top view, rangefinder and minimap

Recover the striped/diagonal guide assets, masks, gradient, timing and depth treatment. Match its position and curvature to the aim/lie and actual club/shot-type parameters. Test the owner's observation about terrain-dependent pattern direction; do not make stripe angle an invented terrain formula.

Club-dependent arc height must use recovered or calibrated launch behaviour. List index is not a reliable loft equation. Check woods, hybrids/irons, wedges, half shots and putting separately, including different lies and wind. Preserve the distinction between an aiming aid and the final random/risk-adjusted trajectory.

Rebuild the overhead camera and target/range display against overhead-aim-and-haze.webp and original motion. Match camera angle/height/zoom, carry labels, rollout spread/ring, targeting arc, golfer marker, line widths, fonts and outlines. Nintendo distinguishes the airborne distance from possible rollout; do not merge both into an invented range number.

The minimap must use the correct course/hole geometry, orientation, player/cup markers, masking and scale. Range/elevation views must reflect actual terrain and obstacles. Update projections coherently while camera and aim rotate; no stale mirrored map or invented course drawing.

Preserve the putting lattice work while correcting remaining range boundaries, terrain eligibility, line/marker motion, reveal/fade and slope semantics. Measure the original at each range; do not force a guessed fixed grid count from one screenshot.

### B6. Top-left and transient HUD

Match hole, par, hole yardage, golfer portrait/name, stroke, score, energy, wind text/arrow and units as a composed group. Distinguish header hole yardage from current remaining distance. Recover actual fonts and pane spacing rather than visually approximate defaults. Check alpha, outlines, shadows, backgrounds and entrance/exit behaviour.

Maintain independent per-player state, including stamina/energy where applicable, Special Shot availability, lie/range and score. Audit flight trail, distance, landing/impact and turn-transition cues. Keep scene haze/tone mapping out of HUD compositing unless the native effect explicitly includes it.

### B7. Required evidence

Capture matched ready → power → spin → shaping → lock → swing → flight → landing → handover sequences, including standard sets, different clubs/shot types, four slope directions, aim rotation and a held-out golfer. Compare aligned crops and real-time clips. Record component errors and capture uncertainty instead of accepting one global similarity score. Verify 720p, 1080p and smaller/mobile layouts without asset stretching or missing controls.

## 5. Package C — Complete local play, controllers, CPUs and character selection

### C1. Player/controller setup

Play Golf must immediately offer a complete local flow. Use the original controller/player pane composition and generic gamepad icons representing actual available/claimed controllers. Keep native blue ribbon, red focus border, white panels, black frame/caption/footer and original control prompts.

Detect exposed gamepads and have each participating pad press A to claim a stable logical seat. Initialise humans from claimed controllers, up to four. Do not rely on getGamepads().length, create a phantom keyboard player, or count a disconnected/reused browser index as the same person without reconciliation.

One keyboard/touch player remains possible with no pad. Preserve an explicit shared-controller turn-play choice if the existing implementation supports it; the original reference proves four humans can share one controller. Detection is a convenience, not a requirement for solo access.

Separate human count, controller assignment and CPU count. Total golfers must be one to four; CPUs fill only free seats, up to three. Do not silently alter the roster because an idle pad reconnects after the round starts. Handle disconnection by pausing/reclaiming the correct seat, preserving golfer, ball, score, rules and turn.

Verify input ownership through every menu, aiming, power, shaping, handover, pause and rematch. Only the current human may shoot; CPU turns cannot be seized by a held button. The title-entry release guard must also protect seat claiming and Ready/Start.

### C2. Real CPU golfers

Implement the original named skill levels **Amateur, Pro, Champ** and verify the relevant native settings. A common CPU Skill selector matching the original is sufficient; each CPU must receive the selected skill and its own legal state.

CPU decisions must select club/shot type, aim, power, spin/shaping and appropriate Special Shot use through the same rules and simulation. Use bounded planning based on course geometry, hazards, lie, wind and cup. Different skill levels must change meaningful decision quality and calibrated execution error, not just a label or a forced score.

Keep seeded choices reproducible for tests. Run expensive planning away from the interactive frame when profiling requires it, and cancel stale work on pause/menu/rematch. No teleported ball, directly assigned birdie, skipped penalty, forced holed putt or unlimited perfect trajectory search. Test one human plus one CPU, one plus three, and mixed local humans/CPUs to completion, including a bunker, tree recovery and putting.

### C3. Native character selection

Use the supplied King Bob-omb screen as the composition reference and recover real values for the full roster. Correct name/banner, roster rail, large animated model, Power number, Stamina hearts, segmented Speed/Control/Spin rows, coloured icons, Special Shot description and black footer.

Remove interactive Club Set switching because only standard equipment remains. Preserve the other relevant native controls. Use selected golfer portraits/models in the player seat display instead of blank avatars, with clear human/CPU ownership and selection state.

Verify outfits, masks, eyes, texture wrap, material animations, equipment, hand alignment, idle and reactions in both selection and actual gameplay. Preserve M17 material fixes. Prioritise deep normal-play verification of Mario/Luigi, then Shy Guy and King Bob-omb and affected roster members; do not equate 21 visible thumbnails with full equipment/expression parity.

### C4. Special Shot animation and effects

Match the full original Special Shot sequence: charge-up and controller activation, character/equipment swing, ball trail and camera, landing/impact, effect lifetime and handover. Recover the correct skeletal/material animations, masks, alpha, particles, sounds and timing. Verify each supported character's effect on nearby balls and terrain separately from its appearance, including smoke occlusion, individual bombs and other existing special behaviours. Do not replace character-specific effects with one generic flash.

Prioritise deep Mario/Luigi comparisons and affected Shy Guy/King Bob-omb sequences, then cover other implemented specials according to changed bindings and known defects. Preserve roster availability and report actual sequence coverage. Use the connected original game and existing recordings; the missing images(7) attachment does not block this work. Removing upgraded club sets must not remove these Special Shots.

## 6. Package D — Public named rooms and playable phones

Use PUBLIC_PLAY_DESIGN.md as the implementation reference. Keep the current Cloudflare Worker/R2/Durable Object architecture. It already supplies useful hibernating WebSockets and persistence.

### D1. Exact visitor flow

Online Multiplayer → enter display name → Create Room or Join Room.

Create generates a short, readable, random unique room name and places the creator in that room. Show the name with a copy action so it can be spoken/shared. Join accepts the name, normalises it consistently and joins that room. No account, password, fixed IP, private launcher or special invitation URL is required.

Use two to four humans per room. Show the host's **Start Game** control as soon as at least two connected human participants are present. Reserve disconnected seats during the reconnect grace period, but do not count them toward the start minimum. Use an explicit host start action, seal the participating roster/rules, then a clear loading/readiness barrier before the first shot; do not retain the current automatic start when two flags happen to become ready. Show connected/loading/ready state in native-looking panes.

Users on a phone must be able to complete the round, not merely enter the lobby. Keyboard/gamepad/touch must operate all necessary actions.

### D2. Replace actual two-player assumptions

Audit private-access.mjs, game-worker.mjs, room.mjs, app/online.mjs, app/controller.mjs and their source generators. The reviewed baseline is one active room per build, fixed host/guest networks, two seats, Mario/Luigi, a Bonny opening-hole fixture and two-client outcome agreement.

Generalise membership, character/rule selection, holes, turn order/honours, holed-player exclusion, penalties, scoring, room completion and rematch. Do not merely widen an array while leaving players[1-player], fixed golfer settings or a single global room underneath.

Create/claim room names atomically and retry collisions. Keep each room's state isolated. A fifth player receives a clear room-full result; simultaneous joins cannot overfill. Set protocol, physics and asset versions consistently, and reject incompatible commands with a recoverable message.

Separate display names from identity and authority. Issue opaque anonymous server-validated sessions, restore the same seat on refresh, and keep host authority specific to the creator's room. A matching name or knowledge of the room name must not permit stealing a seat or host controls. Do not bind sessions to an IP: phones may change networks.

Persist canonical roster, rules, seed, turn/sequence, ball states, score and lifecycle. Use idempotent start/shot/rematch commands. Define lobby/round disconnect grace, seat reservations, host transfer or closure, forfeits and expiry so a backgrounded or disconnected phone cannot hang the game indefinitely.

### D3. Explicit shot-outcome authority

The existing server compares two browser outcomes; it does not independently simulate physics. Decide and implement an appropriate authority model, with its trust and cost documented.

Prefer reusing the existing deterministic pure shot simulation on the authoritative side if it fits measured Worker/Durable Object limits. Do not rewrite calibrated golf physics or move all rendering assets server-side. If a bounded host-authoritative/replay design is necessary, identify that limitation honestly and preserve server membership, turn, parameter, sequence and result validation. Do not call it independently server-simulated.

Never require all clients' foreground rendering loops or four matching reports to finish every shot. Background tabs and locked phones can stop rendering. Canonical progress, reconnection and state resynchronisation must not depend on a participant continuing to draw frames.

### D4. Public operation and mobile input

Use bounded username/message lengths, safe text rendering, origin/membership checks, create/join/command rate limits, idle expiry, history limits and resource cleanup. These must not reintroduce passwords, IP admission or default CAPTCHA screens. Do not delete the private R2 asset manifest protection or expose arbitrary bucket objects while making room admission public.

Implement touch aim, club selection, power/spin, shaping, putting, camera and menu control. Use pointer capture and pointer-cancel/release handling so leaving a control or switching apps cannot leave a stick/button stuck. Scope touch-action to the correct game areas; keep room text input and scrolling usable.

On visibility changes, avoid applying one huge elapsed-time step. Restore the canonical snapshot on return, including any shot resolved while away. Test refresh, background/foreground, brief loss of network and a Wi-Fi/mobile-data change where actual devices are available.

### D5. Acceptance

Verify two independent simultaneous rooms; previously unknown-network creation/join; start visibility at one/two/four people; capacity races; duplicate commands; host disconnect; guest refresh; mismatched versions; a complete two-player round and a four-player round/rematch. Verify at least one real touch-controlled hole through drive, shape, approach and putt.

A complete solo round must still make zero room requests/WebSockets. Physical controllers and real multi-home/mobile-data results must be identified separately from browser automation. Do not claim those checks occurred if only virtual inputs or local profiles were available.

## 7. Package E — Finish trees, living scenery, surfaces and cup behaviour

These M19 requirements remain required work; adding public rooms does not replace them.

### E1. Trees

Inventory every native tree family and all scaled/mirrored placements. Separate solid trunks/substantial branches from permeable canopy and visibility fading. The owner observes light slowing at the edge and stronger slowing/snags/downward deflection through deeper foliage. Test that mechanism against the original rather than treating a radial formula as proven.

Use recovered collision/data and controlled paths at multiple heights, depths and speeds. Measure entry/exit velocity, deflection, foliage path length, gravity/drop and landing. Calibrate ordinary shots separately from Special Shots; Nintendo specifically changed Special Shots to penetrate foliage.

Do not turn the entire canopy into a rigid wall, let visual alpha determine collision, or rebuild every waving leaf's collider each frame. Use acceleration structures only if profiling shows query cost; a BVH supplies queries, not the native canopy law.

Resolve contacts without repeated energy loss/gain from boundary re-entry. A slowed airborne ball must continue to fall into a legal state. Prevent invisible canopy floors, endless bounce, suspended balls, duplicate penalties and stuck turns. Preserve legal relief as a bounded fallback after actual stuck-state detection, not a substitute for correct tree behaviour. Show all-family coverage and held-out original comparisons.

### E2. Wind, weather, flowers and NPCs

Recover native animation channels before inventing replacements. Use the actual round wind state for coherent tree/flower motion with anchored roots, restrained trunks, flexible branches and finer leaf/flower motion. Preserve observed ambient movement in nominally calm conditions, spatial gust coherence and per-instance/species variation; avoid a whole forest rocking synchronously.

Ponlai's wind/deformation hierarchy is a useful implementation reference. Calibrate amplitudes/cadence to Super Rush, not its island. Apply consistent deformation to shadows, bounds and any relevant depth/motion passes, and keep conservative culling so moving branches do not disappear.

Scale rain, gusts, cloud/shadow response, wetness, haze and related audio by supported native weather/intensity. Match discrete weather transitions where the original uses them; do not increase every effect linearly by assumption. Keep gameplay weather effects measured separately from appearance and preserve ball/flag/HUD readability.

Animate course NPCs, including small Shy Guys, from appropriate recovered idle/cheer/react clips and native placements. Bind the correct rig/materials, vary observed phases, keep feet grounded and trigger supported reactions. Do not make all spectators swing golfers' clubs or loop one unverified animation. Bound CPU/GPU costs through appropriate animation update/culling without visibly freezing nearby characters.

### E3. Surface response, gravity and contact

Use native surface classification for green, fringe, fairway, rough/deep rough, sand and other supported surfaces. Separate launch penalties, airborne drag, landing restitution, skid/spin transfer and roll resistance. Recover coefficients or measure controlled incoming speeds/spins and stopping distances on flat and sloped terrain. Do not change gravity globally to fake rough/sand grip.

Maintain correct ground normals, continuous/swept collision where needed, slope acceleration, stable rest and surface transitions. Eliminate penetration, hovering, seam hopping and tunnel-through-ground defects while preserving actual bridges/platforms and legal penalty/drop semantics. Rendered texture normals are not automatically physical terrain.

### E4. Ball and cup

Verify model units/transforms, visible ball/cup ratio, physical ball radius, rim/opening/depth and terrain cutout against matched original cameras. Separate any native flight-size/readability treatment from the physical collider.

Map capture and miss behaviour across speed, lateral offset, height, slope, airborne entry, lip/glancing contact and flag/pin states. Do not enlarge an invisible magnetic zone merely to make a held-out putt fall. Match rim occlusion, below-surface entry, sound and exactly one score event with clean handover.

Run the existing 161 trajectory cases and affected tree/cup/platform checks. If native evidence invalidates an older numerical expectation, document that independent evidence and change only the affected expectation. Never regenerate all expected values from the candidate to manufacture a pass.

## 8. Package F — Native materials, lighting, haze and measured optimisation

Use bunker-sand-and-grass.webp to correct **texture scale, grain, direction, normal response, fringe and boundary blending**. Inspect recovered albedo/detail/normal channels, UV transforms, colour interpretation, mipmaps and anisotropy before inventing procedural noise. Preserve native coarse colour gradients while sharpening appropriate local detail. Stronger contrast alone is not fidelity.

Fit sun direction, direct/ambient balance, shadow contact/softness, grass/sand colour and atmospheric depth across multiple original views. Use regions to diagnose the cause: a wrong colour transfer curve cannot be fixed reliably by increasing light intensity. Keep course-specific lighting, rock relief and existing authored scenery.

Match aerial perspective in the overhead view and long vistas without a grey fullscreen veil. Preserve foreground clarity and distant landmark readability. Do not apply scene fog/tone mapping to UI or use haze to hide missing geometry. Check moving camera transitions as well as stills.

Benchmark selective geometry/texture compression with original masters retained. Preserve alpha-edge RGB, eye cutouts, atlas wrapping, normals, gradients, morph/skin/animation tracks and club transforms. Measure actual transfer, decode/transcode, GPU upload/memory and time to control; smaller downloads can still start slower. KTX2 and useful query optimisations do not require a complete WebGPU migration.

Profile known/new stalls during power/shaping, address/handover, tree queries, NPC animation, weather changes, asset parse and shader first draw. Reuse buffers/materials, batch native-compatible work, avoid per-frame allocations and prepare measured first-use work during existing loading. Do not secretly lower framebuffer, remove scenery or shorten required presentation.

Track resource lifetime over repeated character/course changes, aborts, rematches and room joins/leaves. Fix large assets being fetched repeatedly, leaked listeners/mixers/geometry/textures, growing caches and competing loops. Measure current Mac memory/disk pressure instead of assuming all lag is caused by historical swapping.

## 9. Integration, acceptance and release

Keep checkpoints small enough to review even though the campaign is large. After each major package, inspect as a player, compare against original motion and use an independent reviewer where available. Resolve shared-source/export issues so future releases cannot reintroduce plain buttons, missing art, obsolete rules or old private admission.

### Minimum final coverage

| Area | Evidence required |
| --- | --- |
| Entry/menu | Real autoplay handling, complete intro, last-frame title, illustrated tiles, native footer, visible Tee off, no ghost focus/double input. |
| Local | Solo 18-hole progression and rematch; normal-speed drive/shape/approach/putt; all six courses exercised; four humans and mixed human/CPU configurations; stable controller claims. |
| CPU | Amateur/Pro/Champ cause distinct legal decisions/execution; no fabricated scores; bounded planning; complete round with three CPUs. |
| HUD | Matched sequences and held-out lie/club/character cases; no duplicated/misaligned layers; flag/checker/risk/shape timing, selected club card and native typography correct. |
| Special Shots | Matched charge-to-handover original/browser sequences, correct character-specific animation/VFX/audio, independent gameplay-effect checks and explicit roster coverage. |
| Rules | Four wind tiers drive actual state; selected holes/course/specials persist; standard sets only; actual Shot Type/Half Shot behaviour. |
| Online | Independent rooms, arbitrary-network entry, host start at minimum two, up to four humans, rules/turn/score integrity, reconnect/background recovery, capacity/idempotency and rematch. |
| Phone | Real touch journey through a complete hole; responsive native-style controls; no unsupported autoplay or gamepad claims. |
| World | All tree-family dispatch, calibrated canopy/wood cases, no stuck round; moving trees/flowers/NPCs; weather, surfaces and cup checks. |
| Rendering | Matched sand/grass/lighting/haze views and held-out view; stable outfits/eyes/alpha/animation; improvements measured without undisclosed quality cuts. |
| Performance | Frozen-candidate native timing, loading breakdown, cache reuse and lifecycle/pressure checks, with every planned run retained. |

Use CONTINUE.md's existing native 720p targets: mean ≥59.5 FPS, p99 ≤17 ms, maximum interval ≤33.4 ms; **10/10 fixed trials and 3/3 complete two-player holes**. Retain comparable cold-transfer ≤173.4 MB and median Tee off-to-control ≤12 s cold / ≤8 s repeat targets, including the normal flyover. Measure four-player/CPU/mobile workloads separately and label the workload precisely. Native 1080p remains a separate target; neither dynamic scaling nor an encoded 60 FPS recording establishes a native pass.

Freeze the actual candidate before final cohorts. Include browser/device/framebuffer/cache/pressure metadata and raw intervals. Diagnose with instrumentation, then measure the player-visible result without competing captures or emulator loads. Retain failures and do not retry unchanged runs until one looks acceptable.

Deploy the verified candidate through the established GitHub/Workers/R2 pipeline when the applicable release checks pass. Preserve the independently deployable public-solo rollback and compatible room schema/assets. Do not force a broad partial release merely to claim M20 shipped. A bounded maintenance release may retain explicitly measured old performance debt under CONTINUE.md's policy; it must not introduce new failures or be labelled campaign completion.

Verify the actual public URL and release IDs from a fresh unauthenticated browser after promotion. Complete solo and changed public-room journeys there, not only on localhost. Preserve the distinction between verified code, staged builds, deployed bytes and unperformed physical-device checks.

## 10. Autonomy, deliverables and truthful completion

The owner has asked you to keep assessing and improving the work. Choose the next highest-priority unblocked issue, perform the original comparison, implement, review, test and continue. Do not ask James to choose among routine engineering steps, approve each checkpoint or produce another milestone prompt.

Continue the existing authoritative behaviour matrix and known-issues record. Produce research/milestone20-results.md with package status, exact tested/deployed IDs, matched reference evidence, public-play journeys, raw timing/loading pointers and real remaining gaps. Update DEPLOYMENT.md only with actual deployment/rollback facts. Keep STATE.md concise and resumable.

At a genuine permissions/access/input/resource/runtime boundary, checkpoint all safe work and state the narrow blocker, precise next command, hypothesis, evidence and owned processes. Continue other useful unblocked work when possible. Do not bypass permissions, self-respawn around runtime limits, invent elapsed work or promise universal perfection.

The final report must say what is implemented, reference-matched, verified and deployed separately. If a package remains partial, identify the exact missing behaviour and evidence. A passed automated suite, one good screenshot or a new milestone number cannot stand in for the game looking and playing correctly.

**END OF MILESTONE 20 DIRECTIVE**
