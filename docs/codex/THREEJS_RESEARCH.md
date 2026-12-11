# Three.js research and adoption decisions

**Prepared:** 11 December 2026, Australia/Sydney.  
**Purpose:** Inform Boofio's next implementation milestone while preserving its native 720p performance budget and Super Rush reference fidelity.  
**Scope:** Primary-source review. No demonstration was run, benchmark reproduced, package installed or production configuration changed for this research.

## Decision

Adopt Ponlai's reproducible capture, reference-fitting and profiling methods. Benchmark selected asset-delivery, vegetation-motion and material techniques in Boofio's existing renderer. Keep a full WebGPU/TSL migration outside the main HUD and multiplayer work unless a separate experiment establishes a worthwhile benefit.

The Three.js advances are real. They provide rendering capabilities, not the original game's menu layouts, shot-meter deformation, input timing, canopy resistance or golf rules. Those still require native assets, controlled original-game observations and measured implementation. Super Rush's appearance is the target; cinematic realism is not an acceptance criterion.

## Inspected baselines

| Project | Inspected revision | Relevant facts |
| --- | --- | --- |
| Boofio | `afb753ef86e8363743d4808eda17ced3d8b144ef` | Package pins Three `0.170.0`. `app/main.js` uses `WebGLRenderer`, multiple `onBeforeCompile` hooks and `ShaderMaterial`. Reconfirm the checkout before changing it. |
| [Ponlai](https://github.com/HuberyLL/ponlai/tree/3ed91bcb2bae595e8af5568740b82a33972128fc) | `3ed91bcb2bae595e8af5568740b82a33972128fc` | Commits inspected through 10 December 2026. Pins Three and its types to `0.187.0`; rendering uses WebGPU/TSL. |
| [Three.js](https://github.com/mrdoob/three.js/releases/tag/r187) | Stable release `r187` | Official latest-release API returned r187, published 30 October 2026. Recheck releases before a later upgrade. |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh/tree/3db180e5d24e44036b88a76fbdb6579278b80730) | `3db180e5d24e44036b88a76fbdb6579278b80730` | Inspected package version `0.10.1`, peer requirement `three >= 0.159.0`. This declared range includes r170; it is not an integration test. |
| [glTF Transform](https://github.com/donmccurdy/glTF-Transform/tree/c5cfdeb0d57162b4d920104d2e8c203331f2810b) | `c5cfdeb0d57162b4d920104d2e8c203331f2810b` | Reviewed official compression documentation. Inspect the existing installed toolkit before adding or replacing versions. |

## What Ponlai contributes

### Rendering architecture

Ponlai separates rendering, island content, simulation and application layers. Its source includes a render-pass graph, shared weather and wind, atmospheric lighting, ocean rendering, temporal reconstruction and vegetation detail levels. Its [README](https://github.com/HuberyLL/ponlai) describes an island inspired by Ghost of Tsushima and identifies its game as an early prototype. This is a different art target and gameplay system from Boofio.

The pipeline also depends on private Three internals. Its [integration procedure](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/packages/render/three/README.md) requires checking internal dependencies, generated shader output, visual parity and first-use compilation when upgrading. These dependencies make wholesale adoption more involved than importing a standalone effect.

### Performance evidence and limits

Ponlai's [profiler documentation](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/docs/reference/profile-frame.md) says its reference measurements use one machine, do not impose a frame-rate target and do not gate merges. Several heavier weather conditions are outside its default acceptance set. Its [automatic-quality model](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/app/QualityDetect.ts) is fitted on one GPU.

These measurements do not establish a speedup for Boofio or sustained 60 FPS on its Mac and target phones. The useful part is the method: separate CPU work, GPU passes, startup and hitches; control competing workloads; and measure player-visible pacing separately from instrumented diagnostics. Preserve Boofio's stricter release gates.

### Reference fitting

Ponlai's [reference-fitting workflow](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/skills/fitting-a-look-to-reference-images/SKILL.md) matches views and lighting geometry, measures colour by region, diagnoses which layer causes an error, tests whether the model can express the required response, then fits parameters across several views.

Adapt that method for Boofio's light, shadow and distance haze. Use original native captures for quantitative fitting and keep additional views out of calibration to expose overfitting. Uploaded compressed screenshots remain useful for composition and behaviour. Do not import another project's acceptance thresholds or permission workflow: Boofio's directive and evidence requirements govern completion.

### Vegetation and sand

The implemented [wind system](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/packages/render/weather/Wind.ts) shares direction, speed and spatial gusts. Its [deformation code](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/packages/render/vegetation/Deform.ts) layers whole-plant, branch and leaf motion. These principles suit Boofio's trees and flower patches: nearby plants respond to the same gust without moving identically.

Port a small compatible implementation first. Keep roots fixed; use per-part flexibility and per-instance phase; update depth/shadow deformation consistently; calibrate motion to Super Rush footage. Do not copy Ponlai's wind-speed values into the golf rules.

Its [vegetation Physics module](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/packages/render/vegetation/Physics.ts) explicitly says no module imports it. It is future strand-shaping work, not ball-through-canopy physics. Golf tree response needs separate evidence and simulation.

Ponlai credits [Tidewater](https://github.com/dgreenheck/tidewater) for substantial rendering work, including sand-grain techniques. Tidewater currently describes its own WebGPU/WGSL engine, a 60 FPS target on an Apple M5 Pro, and initial shader compilation that may take a minute or more. Those author claims do not meet Boofio's loading requirement. Read relevant techniques without adopting its entire engine or material style. First inspect the original sand/grass textures, UV scale, normals, filtering and lighting.

## Version upgrade versus renderer migration

These are separate engineering decisions:

1. **Version upgrade:** change the pinned Three version while retaining `WebGLRenderer`; inspect intervening migration notes and test existing custom materials, loaders, animation, alpha, shadows and output colour.
2. **Renderer migration:** replace the rendering backend and port affected material/post-processing code.

The [official WebGPU guide](https://threejs.org/manual/pages/webgpurenderer) documents the node-material/TSL stack and WebGL2 fallback. It also identifies the need to port `ShaderMaterial`, `RawShaderMaterial`, `onBeforeCompile` customizations and `EffectComposer` effects. Boofio uses affected mechanisms. Generic fallback support does not establish that a project with WebGPU-specific compute and private backend access, such as Ponlai, will function unchanged on WebGL2.

No project-specific speedup has been demonstrated here. An upgrade must earn adoption through Boofio screenshots, first-play latency and complete-shot/complete-hole timings, with its exact device and browser recorded.

## Adopt, benchmark or defer

| Technique or tool | Decision | Expected benefit and adoption condition |
| --- | --- | --- |
| Deterministic capture, region measurements, pass profiling | **Adopt** | Diagnose actual discrepancies and preserve reproducible comparisons. |
| Native material/channel/colour-space audit | **Adopt** | Correct eye, foliage, sand and UI appearance before adding effects. |
| glTF Transform + Meshopt | **Benchmark** | Reduce transfer/parse cost while preserving geometry, UVs and animation within measured tolerances. |
| KTX2/Basis textures | **Benchmark** | Reduce GPU memory and upload cost where image quality and transcode latency remain acceptable. |
| Shared gusts and layered vegetation motion | **Benchmark** | Match original organic motion within existing GPU and shadow budgets. |
| Calibrated haze and shadow/detail filtering | **Benchmark** | Improve matched Super Rush views without washing out the HUD or introducing shimmer. |
| three-mesh-bvh | **Conditional benchmark** | Accelerate expensive spatial queries only if profiling identifies them as a bottleneck. |
| Full WebGPU/TSL or Ponlai migration | **Defer** | Separate experiment requiring material parity, target-device support and measurable overall benefit. |
| Ocean FFT, extensive volumetrics, cinematic post effects | **Defer** | Add only when an original-game reference demonstrates a missing effect and budget permits it. |

### Compression distinctions

[Meshopt](https://gltf-transform.dev/modules/extensions/classes/EXTMeshoptCompression) reduces geometry/animation transmission size and decodes before GPU upload. Compression alone does not directly improve frame rate. Default preprocessing can quantize data, so retain masters and measure position, UV and animation error. Apply complementary HTTP compression with correct response headers where beneficial.

[KTX2/Basis](https://gltf-transform.dev/modules/extensions/classes/KHRTextureBasisu) can keep textures compressed in GPU memory, reducing upload and residency cost. File size improvement is not guaranteed. Test UASTC/ETC1S by texture class; do not use a blanket setting for fine normal maps, foliage alpha and UI masks. Preserve colour-space/channel metadata and colour near transparent texels. Native fonts and gauges may be better left lossless.

[KTX2Loader exists in Three r170](https://github.com/mrdoob/three.js/blob/r170/examples/jsm/loaders/KTX2Loader.js). This experiment does not require a renderer migration. Serve the matching transcoder correctly and detect device support as described in the [loader documentation](https://threejs.org/docs/pages/KTX2Loader.html).

### Collision acceleration distinctions

[three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh/blob/master/API.md) offers accelerated raycasting, shape queries, nearest-point queries, serialization and worker construction. It does not supply canopy grip, friction, cup capture or gravity calibration. Build/load structures before active shots; preserve world/local transforms. Large deformations may require rebuilding rather than refitting. Parallel construction needs SharedArrayBuffer/cross-origin isolation; a single-worker fallback exists. Do not rebuild collision geometry for every animated leaf each frame.

## Concrete experiment plan

Run experiments sequentially on the same representative Bonny route. Use isolated switches and reversible commits; retain untouched source assets.

### 1. Establish one trustworthy baseline

Record commit, asset manifest, browser, device, power mode, canvas/render size, quality settings and host memory pressure. Capture one tee, curved-meter lie, bunker, canopy traversal, putt and handover. Record cold and repeat time-to-control, transfer bytes, CPU/GPU timings where available, p99 frame interval and worst interval. Diagnostic captures and low-resolution profiles do not substitute for native 1280×720 acceptance.

### 2. Test delivery without changing the look

Choose a terrain asset, one golfer/animation set and alpha-heavy foliage. Compare current output against selective Meshopt and KTX2 candidates. Measure download, decode/transcode, upload, memory and total time-to-control separately. Compare eyes, alpha edges, texture seams and animations at matched states. Reject a smaller file if it loads later or visibly degrades the reference. Check cache behaviour over a repeated round before converting more assets.

### 3. Test one vegetation patch

Animate one tree type and one flower patch using the shared wind design. Verify roots, shadow alignment, species variation and continuity at each configured wind level. Keep visual motion separate from ball collision. Measure its incremental CPU/GPU cost during the same shot and handover; then extend only the validated implementation.

### 4. Fit the scene's appearance

Audit native bindings first. Fit exposure/colour conversion and light balance, then distance haze and material detail. Compare several native views and unseen validation views. Keep HUD typography, gauge alpha and menus out of scene fog/tone mapping unless the original demonstrates otherwise. Reject sharpening halos, unstable grain and flattened gradients.

### 5. Test spatial acceleration only when warranted

If profiling shows terrain/rangefinder/collision queries dominate, compare existing queries with BVH-backed equivalents on identical saved shots. Verify hit identity, coordinate transforms and outcome consistency. Include construction time and memory in the result.

### 6. Make an evidence-based adoption decision

Each experiment produces its exact revision/configuration, before/after captures, metrics and adopt/reject reason. Preserve the native 720p gate: mean FPS and p99 criteria from the active acceptance file, maximum interval **33.4 ms**, all fixed driver/handover trials and complete-hole trials required by that file. Do not conceal a failed native run through upscaling or dynamic resolution. Test representative phones separately and label untested hardware honestly.

Only after these changes pass should an optional Three upgrade or WebGPU port be considered. Use an isolated branch and the same evidence set. Stop that experiment if its measured benefit cannot justify migration and maintenance cost; continue the main game's HUD and playability work.

## Source handling

Keep exact versions and source links in the implementation report. Retain relevant notices for adapted MIT code. Ponlai's [credits](https://github.com/HuberyLL/ponlai/blob/3ed91bcb2bae595e8af5568740b82a33972128fc/CREDITS.md) distinguish its own code from downloaded assets and other licences. Source inspection is not a claim that a repository is verified on Boofio's devices.

