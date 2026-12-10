# Milestone 20: original-game visual references

Prepared 11 December 2026, Australia/Sydney. All nine images were supplied by the user and inspected directly. These are reference stills, not proof that the current browser game matches them.

The images are copied **byte-for-byte** with descriptive filenames. They have not been resized, cropped, retouched or recompressed. `manifest.json` records each original filename, target path, dimensions, byte count and SHA-256 digest. Use the native extracted game assets for implementation; these composites guide comparison and do not replace recoverable panes, fonts, textures, materials or animations.

## Image index and priorities

| Saved reference | Original filename | Dimensions | Concrete priority | What the still cannot prove |
|---|---|---|---|---|
| [main-menu-native-tiles.webp](main-menu-native-tiles.webp) | `images (10).webp` | 597 × 335 | Restore illustrated native tiles, art, heading strips and selection treatment. Adapt appropriate tiles to **Play Golf** and **Online Multiplayer**, with a coherent Options entry. Preserve the native black controller footer. | Exact font metrics or animation from this small image. Its lower-left XLink watermark is unrelated to the game and must not be copied. |
| [controller-selection-native.webp](controller-selection-native.webp) | `Mario-Golf-Super-Rush-How-To-Play-Multiplayer.webp` | 1200 × 675 | White left selector, dark header, blue focus ribbon with chevron end, large rounded black content frame, red selected-panel outline, black caption area, bottom-right Back/OK prompts. Replace Switch hardware drawings with generic standard gamepad icons. | Browser gamepad detection, reconnect behaviour or correct input bindings. Text confirms that original turn play can share one controller between four humans; it does not require one controller per human. |
| [player-setup-cpu.webp](player-setup-cpu.webp) | `a4490e2fd543a97148528c84a27a4cdb.webp` | 1920 × 1080 | Reproduce player-count and CPU-skill composition: total four, one human, CPU Skill Champ, blue ribbon, character region and black footer. Support one to four humans and zero to three CPUs, within four total seats. Replace blank avatars with selected golfer portraits/models as requested. | CPU shot-planning algorithms, error distributions, automatic seat assignment or live animations. |
| [player-setup-four-humans.webp](player-setup-four-humans.webp) | `2021070109051400-0E6C26C50905218949356D658355C289.webp` | 991 × 557 | Four human slots with blue, red, green and yellow player identities; preserve native selection/footer grammar. The caption says Controllers: 1, showing human count and controller count are separate. | That connected controllers should forcibly equal human seats. Use activated controller count as the requested initial convenience, while preserving solo keyboard/touch access and coherent reconnect behaviour. |
| [character-selection-stats.webp](character-selection-stats.webp) | `images (9)(1).webp` | 739 × 415 | White roster rail, large character, blue name/banner planes, numerical Power, heart-based Stamina, segmented Speed/Control/Spin, distinct icons, Special Shot description and black footer. One Standard Club Set per golfer. | Every golfer's statistics, exact segment values, eye-expression timing, outfit stability or Special Shot animation. Removing Star/Super Star club sets does not remove character Special Shots. |
| [shot-meter-slope-and-clubs.jpg](shot-meter-slope-and-clubs.jpg) | `mario-golf-super-rush-screenshot.jpg` | 1920 × 1080 | Principal HUD/gauge reference: bowed white outline, dark/green checker interior, translucent red risk areas, orange base, miniature flag, distance labels, original hole/par/wind/player header and circular minimap. Unselected clubs are text-only blue rows; the selected SW has one white card containing its icon and 40 yd. Shot Type and Half Shots prompts are visible. | Exact lie-to-bend formula, flag/green distance mapping, original alpha channels, gauge timing, one-to-three arrow growth, half-shot equations, guide-stripe causality, or physics from this one pose. |
| [overhead-aim-and-haze.webp](overhead-aim-and-haze.webp) | `images (11).webp` | 739 × 415 | Overhead rendered course, aerial haze, persistent original HUD/minimap, golfer marker, targeting line, distances, range arc/white spread and compact club list. | Exact equations for every arc or the semantics of every coloured label. Some text and distance conventions are localized; do not copy them into an inconsistent English HUD. |
| [bunker-sand-and-grass.webp](bunker-sand-and-grass.webp) | `mario-golf-super-rush-nintendo-switch.webp` | 1280 × 927 | Fine sand grain, directional texture, grass grain/fringe, bunker-edge blending, sloped-basin shading, character/club cast shadow and ball contact detail. Match texture scale and native art treatment at equal camera scale. | A 16:9 viewport template, complete material/shader parameters, dynamic grain behaviour, friction/drag or cup physics. Strong sharpening or photorealistic effects are not automatically more faithful. |
| [motion-controls-guide-layout.webp](motion-controls-guide-layout.webp) | `Mario_Golf_Super_Rush_motion_controls.webp` | 825 × 465 | Original instructional design: white instruction panel, green input callouts, black/red step cards and black bottom action bar. | Support for motion controllers in a browser, or standard-gamepad mappings. Do not treat sideways Joy-Con labels as the normal pad control scheme. |

## Shared interpretation rules

### Preserve the original visual language

Use the original pane proportions, native fonts, text outlines, selection ribbons, gradients, transparency and black bottom action bars. Keep red/white action glyphs in the original action region. Build responsive placement inside a coherent game safe area; do not substitute corner-mounted browser buttons or generic form controls. The new local/online labels, generic pad pictures and character seat portraits are deliberate user-requested adaptations.

### Preserve real gauge layers while removing mistakes

Red side risk regions are present in the original. Fix duplicated or misaligned overlays without deleting those native effects. Use one calibrated curved coordinate system for the border, fill, checker span, flag, risk regions, markers and arrows, so they remain aligned as slope or selected club changes.

The attached files are RGB composites. They do not expose original layer alpha. Inspect recovered textures and blend declarations, then compare over bright grass, dark foliage and sky. Check premultiplication, clipping, tone mapping and render order separately.

### Do not turn hypotheses into native formulas

The stills show the green checker region and flag, but do not prove a simple flag-distance/end-of-green ratio. Recover the native meter distance domain and measure green near/far boundaries, flag position, lie and selected aim independently. Distinguish lie-induced gauge bending from later user-added shot shaping.

The guide contains diagonal patterning, but its exact dependence on terrain, club, lie or camera needs original-game measurement. The user reports one-to-three growing shaping arrows and adjustment until the second line locks. Measure hold duration, stick magnitude, reversal/release behaviour and per-segment locking. Do not guess a universal linear mapping or derive launch angle from club-list order alone.

Visible **Shot Type** and **Half Shots** labels do not establish that a half shot means half velocity, half carry, half range or half animation time. Inspect the original Golf Guide and record same-lie, same-club toggles, displayed ranges, timing, launch/carry/roll and supported inputs.

### Keep controls, units and version consistent

The close bunker reference shows wind in **m/s**; the gauge reference uses **mph**; the overhead image contains Japanese labels. Choose one coherent English locale/unit policy and apply it to setup, HUD and measurements. Do not copy a fixed yardage, wind number or golfer value merely because it appears in a reference frame.

Use the original **v4.0.0** game as the mechanics authority, with controlled input recordings. The official Nintendo curve article linked below says Right Stick, while the requested button-control behaviour uses Left Stick. Resolve this discrepancy against the in-game guide and actual input; do not silently copy that wording.

The user wants wind options labelled **Light, Normal, Strong, Very Strong**. Recover the corresponding native option/data mapping. These images do not provide numeric ranges, gust timing or weather probabilities.

## Primary sources for mechanics

- [Nintendo: Planning your shot in Mario Golf: Super Rush](https://www.nintendo.com/en-ca/whatsnew/planning-your-shot-in-mario-golf-super-rush/). Explains carry versus the white potential-roll ring, range/elevation/topography views, power/spin inputs and the dependence of red shift-risk regions on club and lie. Character statistics also influence shift risk.
- [Nintendo: Adding curve and unlocking Star Clubs](https://www.nintendo.com/en-ca/whatsnew/adding-curve-and-unlocking-star-clubs-in-mario-golf-super-rush/). Explains that the second rising line is a shaping timer, not an accuracy test; lower selected power shortens the window, and spin statistics can permit multiple curve segments. Treat its Right Stick wording as a discrepancy requiring verification. The article's optional club-set feature is outside this project's requested one-standard-set design.
- [Nintendo: Official May 2021 game description](https://www.nintendo.com/en-gb/News/2021/May/Pre-order-Mario-Golf-Super-Rush-on-Nintendo-Store-and-receive-a-free-water-bottle-1973288.html). Explicitly connects gauge curvature with slope effects, without disclosing a numerical mapping.
- [Nintendo Support: Mario Golf Super Rush update history](https://en-americas-support.nintendo.com/app/answers/detail/a_id/55654/p/1095/c/950). Confirms **Amateur, Pro, Champ** CPU levels and that **Special Shots** pierce foliage from v2.0.0. This does not establish an ordinary-shot canopy law. The notes also describe weather effects on travel/roll, without supplying the needed coefficients.

No official source located in the bounded web research supplied exact half-shot equations, ordinary canopy coefficients, shaping-arrow growth thresholds or numeric wind-tier distributions. Use extracted data and controlled original-game tests for these details.

## Required moving comparisons

Capture matching original/browser sequences, with golfer, standard set, club, lie, aim, course/hole, weather, camera and input timing recorded. Prioritize:

1. Full native menu route through illustrated tiles, local seats, character selection, course options, visible Tee off and playable address; repeat after reload/back navigation.
2. One, two and four humans; one human with three CPUs; connect/disconnect/reconnect; solo without network traffic or a second pad.
3. Flat and directional slopes with woods, irons, wedges and putter; meter idle/fill/shaping/lock/impact/fade; several background brightnesses for alpha defects.
4. Shot Type/Half Shots transitions and correct selected club card, with native range/timing/physics evidence.
5. Overhead/rangefinder rotation and zoom, original distances/markers, accurate minimap and aerial haze.
6. Bunker/grass close detail and distant gradients at matched camera scale/weather, including texture compression and frame-pacing regression checks.

The newly public room flow is a deliberate product requirement, not a behaviour established by these original-game stills: username, generated room name, join by that name, and Start Game once at least two humans are present. Do not retain the old private-IP/password prerequisite.

## Missing referenced attachment

The user mentioned **images (7)** as a special-shot animation reference. No such file was present among these nine uploads. Do not claim to have reviewed it, and do not block the rest of the work waiting for it. Use the existing original-game videos and connected emulator to capture the necessary Special Shot evidence.
