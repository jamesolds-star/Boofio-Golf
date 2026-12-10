# MILESTONE 19 — Original HUD, Shot Meter, Gameplay and Living World

**Owner:** James Olds  
**Reference:** Mario Golf: Super Rush v4.0.0  
**Public game:** https://boofio-golf.jamesolds-279.workers.dev/  
**Directive prepared:** 10 December 2026, Australia/Sydney

Read this entire directive through **END OF MILESTONE 19 DIRECTIVE**, then implement it. This is the owner's enlarged M19 scope. It supersedes the earlier M18-derived work order in the continuation documents. Every package below is required work; the HUD, shot meter and original round-setup presentation have first priority.

The goal is a faithful, responsive, enjoyable recreation using the existing original game, native data, tools and reference footage. James wants the visible and playable result repeatedly assessed and corrected by Codex. Do not finish after adding approximate versions of each feature. Do not stop after research, a plan, a passing build or an intermediate checkpoint while useful authorised implementation remains.

## 0. Protected baseline, working context and authority

Preserve public Single Player with one golfer and one ball, all six currently supported courses and all 21 existing selection entries. It must continue to work without a password, invitation, room connection, second player or second controller. Keep the approved intro and its final-frame title background, **Press A to start**, and the centred **Play Golf** / **Options** main-menu adaptation.

Preserve password-free online play: the separately configured owner network may host, and the guest network `159.196.107.59` may join. Keep one host/one guest, automatic reconnect sessions, turn ownership and server-side admission. Restrict only online admission; never restrict public solo or public game assets. Do not replace the owner's configured IP with a cloud tool's egress address.

The full development project is expected at `/Users/olds/Developer/Boofio-Golf`. The private GitHub repository `jamesolds-star/Boofio-Golf` is an independent release export with a separate Git history. Read actual local instructions, branch/HEAD and working-tree changes. Preserve newer work and existing valid project instructions. Transfer guidance files into the full project without replacing it with the export or merging unrelated histories.

Read the current `AGENTS.md`, `docs/codex/CONTINUE.md`, `docs/codex/STATE.md`, `research/ADVANCED_TOOLKIT.md`, installed Super Rush research pack, grid/tree addendum if present, active behaviour matrix, `KNOWN_ISSUES.md`, `DEPLOYMENT.md` and latest results. Locate existing files/tools before asking the owner to supply them again. Update the marked standing-instruction section idempotently; preserve newer continuation state.

### M18 reference baseline

Recheck these identifiers before work; they are historical anchors, not reset instructions:

| Item | Recorded M18 final baseline |
| --- | --- |
| Development checkpoint | `c2b1d57` |
| Export/production commit | `336fb3e325e296660f1240656dfcdc9d24d9a9d6` |
| App ID | `18a5137ad7a8b65054f14cfe` |
| Manifest | `222b08e3173f5794bf153e0023be5270a4ac45723a49f553309b11075a94df36` |
| Public solo rollback | Export `11cafb3ca2cc3502e9e7398f5d09a16ff4380037`; Worker `c06fec7b-731c-41ef-a523-3675d5d6ca99` |
| Final fixed 720p pacing | 10/10 passed |
| Final complete two-player holes | 1/3 passed every criterion; two 50.0 ms intervals |
| Production solo time, Tee off to control | Median 28.13 s cold / 8.87 s repeat |
| Production solo transfer | Median 170.40 MB cold / 0.106 MB repeat |

Source: full project's `research/milestone18-results.md`. Keep final-build evidence distinct from earlier M18 cohorts. The long solo campaign used accelerated legal replay; only Mario, Luigi and Shy Guy completed holes in the listed roster tests. Twenty-one selection previews do not establish full gameplay fidelity for every golfer.

Ordinary reversible engineering, original-game inspection, relevant tool use, testing, source/export updates, Git checkpoints and the existing authorised deployment workflow are approved. Resolve implementation decisions independently. Respect actual tool/account boundaries. Do not introduce a new approval step at each package or ask James to approve routine fixes. Preserve original assets, user data and useful evidence. An engine migration, added courses/modes or new theming is outside M19 unless subsequently requested.

## 1. Establish reference truth and keep checking the work

Build a small reusable set of precisely matched original/browser fixtures. Record original version, course/hole, tee/pin, golfer, equipment, ball lie, aim, shot type, power/spin/shape, wind/weather, camera, viewport and animation phase. Capture transitions and settled states. Use native data and original execution to understand behaviour; use reliable normal-speed original footage for timing when emulator execution is slow.

Use existing source readers and recovered textures, fonts, panes, material animations, skeletal clips, collision and placement data before reconstructing them manually. Trace and repair a shared conversion or binding error when it explains several defects. Keep reference captures independent of the browser's generated expectations.

Separate three kinds of statement in the behaviour matrix: **observed in the original**, **inferred and being tested**, and **owner-requested adaptation**. The owner has supplied valuable observations about flag placement, canopy resistance and wind motion. Test the proposed mechanism against controlled original cases instead of silently converting an unverified formula into a game rule.

For each change, repeat: **reproduce → inspect evidence → form a testable hypothesis → implement → compare frames and motion → check a held-out case → run affected regressions → checkpoint → continue**. When a comparison fails, correct it and recheck. Do not ask the owner to assess every attempt. After several attempts with no new information, change the diagnostic method and record what was ruled out; do not retry unchanged tests until a lucky pass appears.

Use one authoritative existing backlog. Add M19 requirement IDs only where equivalent rows do not already exist. Maintain links from each requirement to its original evidence, source changes, acceptance fixture, measured result and production status. An acceptance table may be a generated view of this backlog, not a competing tracker. Set measurement tolerances from reference precision before tuning; do not weaken them after a failure.

## 2. Package A — Shot meter and complete HUD: highest priority

### A1. Trace and correct every shot-meter layer

The owner reports persistently wrong curvature, two strange overlays, incorrect transparency, animation and effects. Map every visible layer to its actual owner: native pane, canvas, shader, DOM/CSS, legacy meter, effect and debug layer. Eliminate unintended duplicate rendering and stale state while retaining the original's intentional layers and second-phase timer.

Recover and match the meter's silhouette, position, dimensions, outline, inner fill, colour stops, opacity, masks, clipping, highlights, distance labels, risk regions, pin marker, ticks, shape segments, arrows and special state. Match reveal, charge, power selection, spin/shape input, release and disappearance. All elements must use a consistent coordinate system through any curve/deformation; a curved outline around a straight legacy fill is not a completed fix.

Inspect premultiplied versus straight alpha, texture/vertex/material colour, blend mode, UVs and inherited pane animation as needed. Do not compensate for a wrong native interpretation with unrelated global opacity, exposure or CSS overrides.

### A2. Calibrate lie-dependent curvature and input response

Nintendo explicitly describes a gauge that indicates slope-induced shot curvature [S1]. Measure its actual shape and response in v4.0.0.

Use flat, uphill, downhill, left-sidehill, right-sidehill and compound lies. Rotate aim while holding ball position fixed; repeat with driver, iron/wedge and putter where applicable. Distinguish the lie under the ball/stance, target elevation, selected club and manual shaping. Use the current terrain data consistently, and determine which variables the original actually uses. A signed local slope expressed relative to aim is a candidate model, not a proven proprietary formula.

Verify curvature direction, magnitude, neutral behaviour, range changes and updates while aiming. Match the original without jitter or rebuilding expensive geometry every input frame. Check visual gauge behaviour and the resulting launch/curve separately so a correct-looking meter cannot conceal incorrect physics.

Nintendo describes the second rising line as the time available for shaping, with independent shape segments where supported [S2]. Match the native input window, segment count, arrow direction/strength, timing, spin feedback, risk presentation and release. Confirm actual controller mapping in the original: official web explanations are not a substitute for the functioning Pro Controller bindings.

### A3. Determine the flag/pin marker mathematically from evidence

The owner's observation is that the marker relates ball-to-flag distance to the end of the green in the current shot direction. Investigate that relationship explicitly. Do not hard-code a screenshot position or assume a ratio to maximum club distance without testing.

Use discriminating cases:

- Hold ball, cup and club fixed; rotate aim so the far-green intersection changes while true cup distance does not.
- Hold aim and lie fixed; change club or putting range.
- Compare narrow/wide/irregular greens, different pin positions, near/far cups and uphill/downhill targets.
- Record marker position along the meter, displayed range, actual/projected cup distance, elevation and relevant near/far green boundaries.

Compare candidate relationships, including selected range, aim projection and green-edge intersection, against native data and observed motion. Fit only the relationship supported by evidence, then check held-out holes. Define behaviour for off-green targets, a ray that misses the green, a marker beyond range and very small distances. Keep any remaining uncertainty explicit rather than pretending an unmeasured coefficient is original.

### A4. Wind, other HUD elements and typography

Match wind speed, units, rounding, arrow shape/orientation, positioning and animation. Check how direction transforms when the camera and aim rotate. The actual selected wind state, HUD and shot simulation must agree. Keep changes in weather presentation distinct from changes in authoritative wind physics.

Audit the rest of the visible HUD: course/hole/par, player/stroke/score, club and range, lie/elevation, energy/special state, rangefinder, minimap, aim/landing information, putting grid, flight distance and trail. Fix wrong fonts, anchoring, alpha, gradients, outlines/shadows, scale and transitions. Preserve useful distinctions such as carry versus rollout rather than merging them into one invented number [S3].

Remove player-facing simulation-unit suffixes such as `u` through correct display conversions. The M18 recording shows `Elevation +5 u` and `145 u`/`72 u` next to `yd` displays; reproduce on current code before changing it. Keep raw world units in diagnostics.

Recover the exact typography/art and animation for **Nice Shot**, score/reaction callouts and related overlays. Match glyphs, spacing, stroke/shadow, colour, scale, position, entrance/hold/exit and trigger conditions. Do not use a generic browser font with a similar name or emit Nice Shot after every legal shot.

### A5. HUD acceptance

Capture the full ready → charge → power/spin → shaping → release → flight → landing → handover sequence for matched fixtures. Include ordinary and special shots, multiple clubs and lie orientations, aim changes, putting ranges, calm and stronger winds, and a held-out golfer/lie.

Inspect both individual aligned frames and real-time motion over changing scenery. Check input timing and behaviour as well as pixels. At native 720p, use registered crops/difference views and component measurements; explain capture/antialiasing uncertainty rather than accepting a single overall similarity score. Check 1080p and 850×600 layouts without stretching native assets or moving controls into corners.

## 3. Package B — Original round setup, menus and results

The screen for choosing holes, wind and Special Shots must be rebuilt from the original's actual presentation and behaviour. This is a required M19 delivery, not an optional cosmetic follow-up.

Record the original Play Golf setup journey. Recover the native layout, background/panes, fonts, option labels, ordering, row spacing, arrows, focus animation, selection effects, controller glyphs, transitions and relevant sounds. Build an explicit mapping from original choices to supported browser behaviour: round length/start hole, course/tee/pin where applicable, wind/weather, Special Shots, equipment and other exposed rules. Confirm the original's valid values/defaults and dependencies; do not invent options from memory.

Every selectable option must affect the resulting round. Verify setup → tee → pause/resume → result → rematch and remembered/reset values. Public solo must remain a genuine one-golfer mode. Show only meaningful choices for the current mode. If a setting is exposed online, the server and both seats must agree on it; do not display controls that are silently ignored by the current restricted online round.

Use the original visual language for online-specific additions while preserving the approved simplified main menu and public access model. Recheck pause/settings screens, native focus and Back/Confirm behaviour so this work does not merely move the mismatched presentation elsewhere.

Correct the faint scorecard. Hold a fresh card for several seconds after its transition, both after a short round and a full round, and compare with the original. The supplied M18 still and brief video card establish a legibility concern but do not identify its cause. Inspect native colours, alpha and fade/compositing ownership. The current native scorecard uses a canvas above a hidden semantic table; blindly revealing that table may create another duplicate overlay.

Acceptance requires a controller-driven setup journey showing the intended settings take effect, readable settled and animated menus/results, correct keyboard navigation and input-release protection, and responsive placement at the supported sizes. Compare the completed journey directly with the original, not only with M15/M17 browser screenshots.

## 4. Package C — Tree passage, snagging and complete coverage

The owner reports that ordinary balls are still blocked by trees. The required investigation covers every distinct tree family and its placed variants across the six supported courses, not only the previously repaired cypress.

Treat the following as the owner's observed behaviour to verify and reproduce: outer foliage permits a lightly affected passage; deeper traversal can cause stronger slowing, snags or downward deflection. If controlled original evidence shows a distinct response for a family or shot type, reproduce that verified response and record the exception rather than forcing a universal radial rule. Determine how path, canopy density, depth, entry speed and actual wood contact produce that outcome. Do not model an entire canopy as a solid wall or a sphere that invariably reflects the ball. Conversely, allowing canopy passage must not make verified solid trunks and substantial branches intangible.

Separate these systems explicitly:

1. **Solid contact:** original trunk/large-branch/prop collision geometry and the resulting deflection.
2. **Canopy traversal:** resistance or impulses while the ball passes through foliage, with behaviour calibrated from the original.
3. **Visibility:** foliage fading/cutout/occlusion when it covers the ball or camera, independently of physical resistance.
4. **Recovery:** handling of a genuinely invalid or stuck state, independently of ordinary foliage play.

Inventory native collision/placement data and current browser dispatch by tree family, including mirrored/scaled instances. Check whether imported foliage triangles or broad-phase bounds have accidentally become solid colliders. Native data should guide where solid and canopy regions actually exist.

For each family, test a clear shot, canopy graze, shallow passage, deep passage and visible trunk/branch approach, with different heights, at least two meaningful speeds and an additional held-out path. Cover every indexed family in browser validation. Reuse original calibration where recovered data demonstrates the same response class; collect additional original cases for distinct parameters, unexplained differences or held-out failures rather than repeating hundreds of equivalent shots. Record entry/exit location, direction, speed, foliage path length, subsequent gravity/drop, landing and handover. Distinguish a radial-density model, path-length accumulation, speed dependence and discrete branch impulses through the observations. Do not assert a universal constant percentage or centre-distance formula without evidence.

Make resistance continuous in simulation time/distance as appropriate so changing rendering FPS does not change the result. Prevent repeated boundary events from multiplying a single collision or injecting energy. A ball with horizontal speed removed in foliage still needs coherent vertical motion and a legal eventual state; it must not hang indefinitely on an invisible canopy floor.

Keep a bounded recovery for actual invalid states, but normal tree passage must not routinely be replaced by an automatic penalty after three seconds. Match the original's resulting lie and penalty rules. Keep native platform/void handling and legal stroke-and-distance cases working.

Test ordinary and Special Shots separately. Nintendo's v2 update specifically describes Special Shots piercing foliage [S4]; it does not publish an ordinary-ball damping law. Preserve the v4 behaviour being recreated rather than applying the same response indiscriminately to every shot.

Acceptance: each indexed tree family resolves to the intended implementation; held-out canopy and solid-contact cases agree with original behaviour within measured uncertainty; no pass-through wall, invisible support, endless bounce, stuck turn or duplicate stroke; two online seats agree on the resulting legal outcome. Present the family coverage and original comparisons, not merely a single successful cypress hit.

## 5. Package D — Organic vegetation, wind, weather and course NPCs

### D1. Wind-driven trees and flower patches

The owner specifically requires visibly living trees and flowers with organic motion linked to wind strength. Recover native skeletal, vertex or material animation and wind-related data where available. Check missing channels/bindings before creating a replacement motion system.

Use the actual round's wind/weather state as the common source for wind-dependent presentation. Calibrate amplitude, direction, cadence and gust response against original scenes. Preserve ambient motion seen in nominally calm conditions; do not freeze the whole landscape whenever the displayed wind rounds to zero. Distinguish baseline ambient motion, sustained wind and gust variation instead of making every plant follow one identical sine wave.

Match appropriate hierarchy: anchored roots/stems, restrained lower trunk movement, more flexible branches/canopy, and finer leaf/flower motion where observed. Vary phase and response across instances and species while retaining coherent wind direction across nearby vegetation. Avoid rigid rocking of entire trees, stretching at roots, synchronized rows of identical clones or abrupt wind changes.

Cover every visible animated tree/flower family and instanced variant in the supported courses. Where the original deliberately has a rigid object or family, document that evidence rather than forcing every object to wobble. Keep nearby motion convincing and distant motion/LOD transitions continuous. Ensure culling bounds encompass the animation and relevant depth/shadow passes follow its deformation where the original does, preventing clipped branches or detached shadows. Use efficient shared animation parameters and batching; do not allocate new geometry/materials or recompile shaders per frame.

Rendering motion must not accidentally desynchronise authoritative ball collision. If moving solid geometry affects shots in the original, reproduce that deliberately with compatible shared simulation; purely cosmetic leaf motion need not be streamed as network state.

Acceptance requires fixed-view and moving-camera clips in calm, moderate and strong available wind states, including trees and flower patches, near and far instances, a wind-direction change and a held-out course. Inspect motion over complete cycles, not still images.

### D2. Weather intensity and coherent effects

Use the original's supported weather states and transitions on the existing courses. Strengthen the presentation in a calibrated way as conditions intensify: rain/other applicable particles, direction and speed, density, opacity, splashes where observed, sky/cloud appearance, light/shadow response, distant haze, ground/water appearance, vegetation and appropriate audio. Fit curves to the native states rather than multiplying every effect by an arbitrary common number.

Weather options in round setup, the HUD, environment and shot simulation must describe the same state. Use deterministic authoritative parameters where weather changes ball outcomes; separate cosmetic randomness. Do not manufacture unsupported course weather modes or silently apply an extreme-weather filter everywhere.

Test gameplay effects separately from appearance. Official update notes describe rain affecting travel/run and blizzard conditions affecting wind/travel in their relevant courses [S4]; they do not establish universal coefficients for every surface or course. Calibrate supported effects using controlled shots and native data. Preserve appropriate visibility of the ball, flag, cup and HUD as intensity increases.

Use bounded particle/resource lifetimes, reliable cleanup and representative weather profiling. Stronger weather must not introduce runaway draw calls, memory growth or shader-compilation stalls.

### D3. Animate the course NPCs properly

Inventory the placed spectators and course characters, including the little Shy Guys mentioned by the owner. Recover their actual idle/reaction clips, skeleton and material/face animation bindings, native placement and relevant event triggers. Native model loading alone is not an animation implementation.

Match idle cycles, pauses, breathing/gestures and reactions seen in the original. Repeated NPCs should have the original's phase variation and believable timing; avoid clones moving in lockstep. Do not use a golfer's swing/celebration clip as a generic spectator idle. Respect actual pause, camera visibility and course-state behaviour.

Verify animation continues correctly after load, camera cuts, pause/resume, handover and rematch, with valid bounds, shadows, eyes/materials and no outfit flicker. Pool/reuse mixers and assets; apply distance/visibility optimisation without visible freezing or pops. Provide before/after motion evidence for representative groups and coverage for every supported NPC family found in the placement inventory.

## 6. Package E — Terrain response, gravity, ball scale and cup behaviour

### E1. Calibrate surface-specific contact and rolling

Use the original surface classifications and geometry. Distinguish fairway, green, rough/deep rough, fringe, bunker sand and other actual surfaces encountered in the supported courses. Recover available parameters first; otherwise measure behaviour in controlled native fixtures.

For each materially different surface, compare landing bounce, skid, spin transfer, rolling deceleration and stopping distance across several incoming speeds/spins. Repeat relevant cases on flat, uphill, downhill, sidehill and compound terrain, including boundaries. Separate launch penalties from post-landing resistance and any verified wet/dry effects. Do not assign arbitrary grip numbers solely because one surface looks rougher.

Use gravity and ground reaction coherently so rolling responds naturally to the actual slope while matching the game's arcade behaviour. Keep gravity, normal response, rolling/sliding friction, restitution, spin and airborne drag conceptually distinct. Do not fix a grass/sand difference by changing gravity globally. Do not import real-world regulation physics as proof of Super Rush's rules.

Audit ball-ground contact against the rendered terrain and authoritative collision mesh. Handle swept motion/substeps where needed to prevent fast tunnelling, hovering, penetration, seam hopping or an artificial speed gain at triangle boundaries. Correct normals, surface lookup and coordinate transforms before adding visual offsets. Retain bridges, authored platforms, valid drop/penalty areas and deliberately unsupported terrain. A normal map's apparent bumps are not automatically physical collision geometry.

Acceptance includes matched reference trajectories and held-out lies/surface transitions, stable rest, uphill slowing/downhill acceleration where observed, valid sidehill roll and reliable turn completion. Preserve the shared rule interpretation between solo and online.

### E2. Match ball and cup dimensions and capture rules

Recover original model units/scales/transforms where possible, then verify matched camera views. Measure ball/cup diameter ratios at address, near the lip, during entry and from relevant gameplay cameras. Keep physical ball radius, visible ball size, cup opening/rim/depth, terrain cutout, collision geometry and capture allowance explicit and consistent.

If the original uses an enlarged flight sprite or distance-dependent visibility treatment, reproduce it separately from the physical ball radius. Do not let screen readability silently enlarge the ball collider or cup. Do not choose regulation real-golf dimensions without confirming their mapping to the game's world scale.

Map capture with slow and fast centre entries, lateral offsets, glancing/lip contacts, uphill/downhill approaches, side slopes, airborne approaches and pin/flag contact. Include clear near-misses and high-speed crossings. Determine the original speed/position/height conditions and any genuine assistance. Do not add a broad magnetic zone or enlarge the cup to make one replay hole successfully.

Show correct occlusion by the rim, transition below the surface, entry animation/audio where present, exactly one score event and clean handover/result state. The ball must neither skate across a visibly open cup when the original captures it nor disappear into solid ground outside it. Keep applicable v4 pin/flag behaviour in mind [S4].

Run the existing 161 trajectory regressions and affected tree/platform/cup checks. Preserve proven invariants. If correcting original-game fidelity intentionally changes an old numerical expectation, document the independent reference evidence and update only the affected expectation; do not regenerate all expected outputs from the new implementation to manufacture a pass.

## 7. Package F — Lighting, sand, texture detail and atmospheric depth

Improve the current rendering towards the original's course-specific appearance. Start with matched tee-wide, green/rough/sand boundary, shaded foliage and long-distance views under known weather. Verify native material bindings, texture formats, colour-space conversion, normals, light direction, ambient contribution, shadow colour/softness/bias, alpha testing/blending, fog parameters and tone response.

Match native sand appearance and bunker boundaries: texture scale/orientation, fine detail, shading, slopes, joins and the transition into adjacent turf. Preserve authored mowing/terrain patterns. Resolve UV seams, wrong repeat/clamp modes, material masks and mismatched normals instead of blurring away evidence. Avoid uniform glossy sand or a generic replacement material.

Improve texture sampling/sharpness where justified by the original, while keeping gradients smooth and distant detail stable. Evaluate mipmaps, filtering, suitable anisotropy, native texture precision and compression before applying global sharpening. Inspect banding, halos, shimmer, alpha fringes and moving-camera transitions. Preserve RGB in transparent texels where required; the existing toolkit already identified that as consequential for foliage.

Apply calibrated atmospheric perspective/haze so distant scenery loses contrast and blends with its sky appropriately. Match colour, depth/height response and weather dependence; do not simply add a grey overlay over everything. Keep the foreground, ball, cup, HUD and intended distant landmarks readable. Lighting changes must improve multiple matched views, including a held-out view and weather state, rather than one flattering screenshot.

Compression is part of this package and delivery optimisation, but its acceptance includes decode cost, texture/GPU memory and reference-image quality. Preserve the original source assets and create reproducible derived runtime assets. Do not silently remove foliage, lower the framebuffer, flatten normals or replace animations to pay for new effects.

## 8. Package G — Loading, frame pacing and resource control throughout

HUD and original-menu fidelity take first implementation priority. Measure the cost of every new visual/animation system as it is integrated so the larger scope does not create another lagging candidate.

Before heavy campaigns, inspect current disk and memory pressure and identify task-owned processes. M18 recorded only 151 MiB of free disk space during an interrupted run; do not assume that condition remains, or retry into it. Clean only identified disposable task outputs through authorised reversible actions. Preserve ROM/reference assets, useful reports, user files and unrelated applications. Continue source work if a resource constraint blocks valid measurement, and report the specific constraint only when it genuinely needs the owner.

Use one serial owner for heavyweight browser/emulator/GPU profiling. Independent agents may inspect sources/assets or review changes, but do not run competing timing campaigns on the same Mac. Retain failures and record environmental conditions.

Profile hosted cold and repeat startup on the same frozen build: request discovery/queuing, connection/TTFB/transfer, decompression, decoding, scene/animation creation, shader/GPU preparation and flyover. Load only the required course/character/equipment and near-term resources before first play, using measured dependencies. Test ordinary browser cache behaviour, asset versions and response headers. The final M18 repeat transfer was tiny; large redownloads are not established as its current solo warm-path bottleneck.

Investigate the known whole-hole stalls during Mario shaping and Luigi ready, plus any new stalls introduced by meter, vegetation, NPC, weather or material work. Attribute CPU/GPU/GC/preparation costs before optimising. Keep per-frame work bounded, reuse resources, batch appropriately and prepare expensive work away from interactive input when the evidence supports it.

Retain these existing targets:

| Check | Required target for a claimed pass |
| --- | --- |
| Native 1280×720, DPR 1 | Mean ≥59.5 FPS, p99 ≤17 ms, maximum interval ≤33.4 ms |
| Fixed driver/handover | 10/10 consecutive planned trials meet all criteria |
| Complete two-player holes | 3/3 planned trials meet all criteria |
| Comparable cold transfer | ≤173.4 MB |
| Tee off → first control | Median ≤12 s cold and ≤8 s repeat, including normal flyover |

Also time representative normal-speed solo play and scenes exercising the new stronger-weather/vegetation load. Record native 1080p separately; a 720p pass does not establish 1080p. Match workload, browser, framebuffer, device and cache conditions when comparing results. Keep uncaptured acceptance timing distinct from recording/instrumentation. An encoded video's nominal frame rate cannot establish actual game pacing.

## 9. Execution, integration and self-review

Work through coherent checkpoints rather than one giant unreviewed patch. Checkpoints may remain local until integration is verified; saving a package does not require publishing its partial changes. The recommended order is baseline/reference fixtures; meter/HUD and round setup; tree/cup/surface behaviour; vegetation/weather/NPC animation; lighting/material refinement; final integration and hosted verification. Source-only investigations may overlap. All requested packages remain in scope, and cost checks occur throughout.

After each checkpoint, inspect the result as a player and against the original. Check for new defects in adjacent states: duplicate overlays after handover, incorrect menu focus after Back, stale wind after rematch, wrong material after character changes, or animation/collision drift after reload. Use an independent reviewer/agent on each major package when available; the integration owner resolves findings and rechecks.

The final candidate must include:

- A normal-speed journey using ordinary input through native-style setup, tee shot/power/shaping, approach, putt, result effects, settled scorecard, pause/settings, rematch and return to title. Include Mario and Luigi; preserve Shy Guy's repaired materials and audit the full selection roster for regressions.
- A full legal solo round for progression, with accelerated replay clearly labelled if used for that separate check, plus representative complete holes and relevant changed systems across all six courses. Reuse proven fixtures; do not replay the entire historical campaign after every small text correction.
- Held-out meter/pin/lie, tree, surface/cup and visual/weather cases. A calibration screenshot or one successful putt cannot stand in for those checks.
- Relevant physics, asset/export, menu/input and online tests. If shared physics or round rules change, two independent browsers must agree on shots, lies, penalties, scoring, refresh/reconnect and rematch.
- Complete frozen-candidate timing and hosted-startup cohorts, with every sample retained and exact revision/app/manifest identifiers.

### Acceptance map

Record every row against the existing authoritative backlog. These are required outcomes, not optional ideas:

| Requirement | Evidence needed before calling it complete |
| --- | --- |
| Meter layers/alpha/effects | Original-matched settled and transition frames; no unintended overlays |
| Lie curvature and shaping | Controlled lie/aim/club cases, correct input timing, held-out behaviour |
| Pin/flag marker | Discriminating native measurements, implemented rule, held-out ranges/greens |
| Wind and HUD | Correct state/units/direction/typography and native animation across camera/aim changes |
| Round setup and menus | Original presentation, real rule changes, correct input/defaults/rematch |
| Nice Shot and scorecard | Native trigger/art/timing and a readable settled card |
| Tree response | All-family mapping, canopy/wood distinction, calibrated paths and no stuck turns |
| Vegetation | Appropriate trees/flowers animate organically with coherent wind response |
| Weather | Intensity changes are visible, measured and consistent with rules/performance |
| Course NPCs | Correct native idles/reactions and stable lifecycle across supported families |
| Surface/terrain physics | Measured bounce/skid/roll/slope response and reliable rendered-ground contact |
| Ball/cup | Verified visual/physical scale and capture/miss behaviour across speeds/offsets |
| Lighting/sand/textures/haze | Multiple original-matched views and moving-camera checks, preserved gradients/detail |
| Delivery/performance | Required 720p/transfer/loading targets pass on the frozen candidate; retain every result |
| Public solo/online | Production solo remains independent; changed shared systems retain online agreement |

Do not describe M19 as complete while required rows remain approximations without adequate evidence. Required 720p, transfer and loading rows remain open or partial while their stated targets fail unless the owner explicitly changes the criteria; do not seek routine waivers while useful work remains. Native 1080p stays a separately reported longer-term target. Eligibility for an intermediate maintenance deployment is not final M19 acceptance. A genuinely inaccessible reference or physical check must be named precisely. Continue other available authorised work instead of asking James to choose the next task.

## 10. Publication, evidence and continuation

Use the current authorised source-export, GitHub and Cloudflare/R2 process. Patch the full source and conversion/staging pipeline so a later export retains the fixes. Promote only a verified candidate with an explicit rollback and compatible room state. Keep existing referenced asset objects available for rollback.

M18 allowed functioning public solo to ship with honestly recorded performance debt. A bounded, verified intermediate maintenance release may retain that measured debt if its own mandatory checks pass and matched evidence shows no material regression. Record the specific retained misses before promotion. This does not make the entire enlarged M19 complete or permit a new crash, freeze, memory leak, loading failure, physics regression or authentication dependency. Claims of fixed performance require the corresponding full cohorts to pass.

When the candidate is eligible, deploy through the existing workflow without another routine confirmation request. Verify the actual public hostname in a fresh unauthenticated browser: correct release/manifest, intro/title, Single Player, setup choices, a legal hole, settled results, rematch and changed behaviours. Demonstrate no localhost dependency. Never revert the whole site to multiplayer-only M15 to solve an online issue.

Keep the real two-home physical-controller check explicitly unverified until it actually occurs. It must not prevent unrelated M19 work. Do not weaken IP admission or substitute a test fixture for a real connection from the friend's network.

Update `research/milestone19-results.md`, the existing behaviour matrix/known issues, development log and deployment instructions where changed. Save compact original/browser comparison clips with genuine game audio where available, measurement tables, raw timing paths, tree-family coverage and exact reproduction commands. Avoid piles of redundant large recordings that exhaust the Mac. Keep original, browser and accelerated footage clearly labelled.

The final report should identify what was corrected and why, measured reference matches, held-out results, remaining approximations/limits, exact development/export/public IDs, deployment status and rollback. Report progression, normal-speed play, frame pacing, fidelity and physical two-home evidence separately. Do not equate a clean build or 161 internal tests with a perfect clone.

Keep working autonomously until the agreed M19 acceptance is satisfied or a real access/input/resource/runtime boundary prevents further useful authorised work. At a necessary stop, save current commits and changes, active requirement, exact command/fixture, hypothesis, last result, next action, useful evidence and owned processes. Inform James of the narrow blocker only when his action is required. Do not invent new scope to keep running, self-respawn around runtime limits or claim work continues after the agent stops.

## Original-reference notes

These primary sources help distinguish mechanics; the local v4 original and recovered data must establish exact rendering, timing and coefficients. The following summaries are intentionally narrow.

- **[S1] Nintendo UK:** describes the shot gauge as indicating curvature caused by slopes. It does not publish its deformation formula. https://www.nintendo.com/en-gb/News/2021/May/Pre-order-Mario-Golf-Super-Rush-on-Nintendo-Store-and-receive-a-free-water-bottle-1973288.html
- **[S2] Nintendo, Adding curve:** explains the second rising line as the remaining shaping time and describes separately shaped segments. Verify actual controller bindings in the original because web wording differs across official pages. https://www.nintendo.com/en-ca/whatsnew/adding-curve-and-unlocking-star-clubs-in-mario-golf-super-rush/
- **[S3] Nintendo, Planning your shot:** distinguishes airborne carry from possible rollout, describes distance/elevation scanning and explains club/terrain-dependent shift-risk regions. https://www.nintendo.com/en-ca/whatsnew/planning-your-shot-in-mario-golf-super-rush/
- **[S4] Nintendo update history:** v2 specifically changes Special Shots to penetrate foliage; v3 describes weather effects in relevant courses; v4 changes spin following Pin/Flag Shots. These notes do not supply normal canopy-drag or cup-capture formulas. https://en-americas-support.nintendo.com/app/answers/detail/a_id/55654/p/1095/c/950
- **[S5] Nintendo Japan:** official basic-play visuals for wind/terrain, club/aim, gauge, spin and curved shots. https://www.nintendo.com/jp/switch/at9ha/about/index.html

Also inspect the original's in-game Golf Guide and available tutorials/challenges for putting, wind, spin and approaches. Existing browser milestone comparisons prove changes between browser versions; they are not substitutes for original-versus-browser comparisons.

**END OF MILESTONE 19 DIRECTIVE**
