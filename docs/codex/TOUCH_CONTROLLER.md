# M21 addendum — touchscreen controller

Integrate into the ongoing M21 campaign; do not restart or displace the existing player-facing fidelity fixes. This is an optional responsive overlay, not a different golf simulation.

The two SVG files here are editable, transparent vector layout templates transcribed from the owner's supplied Shot View and Overhead View mockups. They are not copies of the full screenshots. The original screenshots are named A - 1(1).jpeg and Untitled design - 1(1).png; if available locally or supplied in the accompanying ZIP, preserve them unchanged as comparison references. The SVGs and coordinates are sufficient to proceed without waiting for those screenshots. Do not distribute reference screenshots as runtime backgrounds.

## Visual design and geometry

Neutral grey semi-transparent flat controls, default 50% opacity, adjustable 10–80%, completely transparent outside controls. Use the templates as a basis for independent interactive CSS/SVG elements, not a static flattened input surface. Shot-view labels A/B/X/Y remain legible; overhead has a circular white-chevron Back button and grey pill-shaped R2/L2. No extra decorative controls.

The following centers are normalized to the actual displayed gameplay viewport (not the device pixel size, browser window including letterbox bars, or WebGL backing buffer):

| Control | Shot view x,y (%) | Overhead view x,y (%) |
|---|---|---|
| Left analogue stick | 9.8,76.5 | 14.9,75.7 |
| Y | 62.9,82.1 | hidden |
| X | 73.7,81.8 | hidden |
| B | 85.7,68.4 | hidden |
| A | 85.5,85.3 | hidden |
| Back | hidden | 6.0,50.8 |
| R2 | hidden | 80.9,70.8 |
| L2 | hidden | 81.1,90.1 |

Shot joystick diameter about 31% of viewport height; face buttons about 16%. Overhead stick about 36% height, Back about 13%, trigger pills about 23% width and 12% height at the reference aspect ratio. Keep circles circular and use bounded size and safe-area adjustments on very small or unusual displays. Preserve shot meter visibility between X and the A/B column; maintain the club rail. Never squash the game, introduce a sidebar or move the original HUD simply to fit controls. SVG templates express the reference proportions, not mandatory stretched fullscreen bitmaps.

## Input and settings

Use native Pointer Events, per-pointer ownership, pointer capture, touch-action scoped to the actual controls, release/cancel/lost capture handling and multi-touch. Implement a continuous 360-degree analogue stick, calibrated deadzone and magnitude, movable thumb pad and spring return. Support simultaneous stick and button use and correct press/hold/release behavior. Route virtual inputs through the same logical actions as the existing physical controller, using the verified current mapping rather than assuming button names imply particular actions. Preserve Y spin cycling and the second shaping timer; verify horizontal and vertical sign against actual play. Use existing touch-interactive contextual HUD/menu controls for club change, pause and entry to overhead when needed; do not add L2/R2 to shot view or A/B/X/Y to overhead. Back returns from overhead. Hidden controls are disabled, not merely invisible.

Add Auto/On/Off Touchscreen Controller, opacity (default 50%) and size adjustment to existing controller options with persisted local preferences. Auto shows on touch devices when no physical gamepad is actively used; explicit On overrides automatic hiding. Do not manufacture phantom seats or use a touchscreen to control another player's turn. Reset all virtual inputs on view/state/turn changes, pause, page visibility/focus loss and pointer cancellation. Hide during noninteractive flight, celebrations and cinematics. Support solo, local, CPUs and online wherever each mode is implemented.

## Acceptance

Keep the existing 720p render budget independent of displayed responsive geometry. Verify real rendered output on phone landscape, tablet and desktop, including safe areas, resize/orientation changes and gamepad/touch switching. Play a complete normal-input hole with touch alone through aim, club choice, overhead planning and return, power, spin, shaping and putt; ensure the original HUD remains readable. Test concurrent touches and cancellation. Use lightweight targeted checks and inspect actual screenshots; do not stop at static mockups or passing CSS checks. Preserve working M21 changes and continue the main fidelity campaign. Commit and deploy only verified rights-cleared runtime changes through the established workflow.

END OF M21 TOUCHSCREEN CONTROLLER ADDENDUM
