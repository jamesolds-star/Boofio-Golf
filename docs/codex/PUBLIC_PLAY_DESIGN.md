# Public play, local players and browser entry

Implementation reference for Milestone 20. Prepared 11 December 2026.

## 1. Scope and current source

The user's current requirement is public play: anyone can enter a username, create a named room, or join somebody else's room by its name. This replaces earlier password, owner-network and fixed-guest-network arrangements. Keep the existing Worker, R2 delivery and Durable Objects deployment. Keep local Play Golf independent of multiplayer availability.

This audit inspected the release-export repository `jamesolds-star/Boofio-Golf` at **`afb753ef86e8363743d4808eda17ced3d8b144ef`**. The full development checkout may have additional work. Reconcile it before editing; do not overwrite newer changes to reproduce this snapshot.

| Source at the audited commit | Existing behavior to change |
| --- | --- |
| `private-access.mjs` | IP-derived host/guest roles, IP-bound sessions, one active room per build version. |
| `game-worker.mjs` | Two seats, two ready flags, Mario/Luigi only, automatic start when both are ready, repeated network eligibility checks. |
| `room.mjs` | Fixed Bonny opening hole, two-player turn/completion logic, two penalties, specials initially off. |
| `app/online.mjs` | Checks the visitor's network, joins `/api/active`, assumes two people, uses a 48-character hexadecimal identifier. |
| `app/controller.mjs` | Explicitly describes one shared controller or two retained player slots. |

The backend already uses `acceptWebSocket`, serialized socket attachments and persistent room state. Preserve those mechanisms. Its existing result agreement between two browsers is **not independent server simulation**. Updating menu labels alone will not satisfy this milestone.

Pinned source: [repository snapshot](https://github.com/jamesolds-star/Boofio-Golf/tree/afb753ef86e8363743d4808eda17ced3d8b144ef).

## 2. Entry and local play

Use recovered menu artwork for **Play Golf** and **Online Multiplayer**, preserving the original pane treatment, bottom black bar and highlighted button glyphs. The user has chosen these names and this separation.

Play Golf starts local setup. One human and zero CPUs is a complete single-player mode. Support one through four human seats and CPUs in remaining seats, with four golfers maximum. With one human, zero through three CPUs are valid. Do not require a username, room, password, online handshake or second controller for solo.

Populate human seats from exposed controllers, then let each player press A to confirm the assignment. Use standard gamepad icons in the supplied controller-screen layout. A connected controller may remain hidden from the browser until operated, so do not infer a confirmed roster solely from operating-system connection count. Keyboard or touch can operate one human seat; they must not accidentally create an extra player beside that person's controller.

Keep player seats distinct from browser gamepad indices. Poll current gamepad state, handle connection events, and retain seat ownership across menus, turns, pause and rematch. Device indices can be reused after disconnection. During a round, disconnection should offer reassignment or reconnection while retaining the golfer and score. Clear held-input state on focus changes and reassignment to prevent an accidental shot.

Implement the original CPU skill tiers **Amateur, Pro and Champ**, documented in [Nintendo's version 3.0.0 update notes](https://en-americas-support.nintendo.com/app/answers/detail/a_id/55654/p/1095/c/950), and verify their presentation and behavior in the installed v4.0.0 original. Tiers must produce different club selection, risk, aim error, power error and putting judgment through legal shot commands. Test their relative performance across repeated seeded fixtures. A CPU must use the same surface, wind, tree and cup simulation as humans. It must not teleport the ball, manufacture scores or stall the turn loop. CPU setup is required locally; online CPU filling is not required by this design.

## 3. Public room experience

Online Multiplayer asks for a display name and offers Create Room and Join Room. Remember the name locally for convenience. No account or password is needed.

Create immediately allocates a room, makes the creator its host and displays a short generated room name with a Copy action. Join accepts that name and enters that room. Sharing the name is how people find one another; it is not an additional authentication challenge. No public room directory is required.

Use **two to four human players per room** for this milestone. Four is an implementation choice consistent with the local roster; the user explicitly specified a minimum of two. Each browser/phone represents one online human in this scope.

Show Start Game as soon as at least two connected human participants are present. Reserve disconnected seats during the reconnect grace period, but do not count them toward the start minimum. The host controls it. If character or rule selections are incomplete, show the concrete remaining requirement beside the disabled control. Starting seals the participating roster and rules, then enters loading. The first tee opens after required clients acknowledge compatible assets and readiness. Do not retain the old behavior that silently starts as soon as two Ready flags become true.

Expose room name, host, player portraits/names, chosen rules and loading state in the recovered visual style. Handle unknown, full, already-started and expired rooms with brief useful messages. Never send a visitor into a generic network-restriction screen.

## 4. Identity, uniqueness and isolation

Keep the existing anonymous-session concept but remove IP-derived eligibility and permanent host/guest roles. Issue an opaque, server-validated session in a secure, HttpOnly, same-site cookie. A username is display text, not proof of ownership. A person is host only within a room they created or inherited under the documented host-transfer rule.

Do not bind sessions to source IP. Refreshing or changing from Wi-Fi to mobile data should recover the same participant when the valid session is present. Preserve origin checks and server-side seat validation. Decide how a second tab using the same seat behaves; replacing the prior connection with an explicit message is reasonable. Never create a duplicate golfer silently.

Generate readable room names with cryptographic randomness. Normalize a bounded ASCII format consistently for creation and joining; allow harmless case/spacing differences. Route each normalized name to its own Durable Object. Atomically initialize an unused candidate, returning a collision response and retrying if it already exists. Do not use a globally shared active-room object or an eventually consistent lookup as the final arbiter of uniqueness.

Separate the room protocol namespace from a single current build identifier. Store the room's compatible protocol, physics and asset versions explicitly. A deployment must not accidentally route an old room name to a different match. Return a clear refresh/version response when compatibility cannot be maintained.

Validate and render usernames as text. Allow ordinary international names within a reasonable length; remove control characters and never interpret markup. If names duplicate, distinguish participants with their seat/portrait rather than using name equality for authority.

## 5. Room state and lifecycle

Persist a canonical room record containing identifier, creation/expiry times, host, participants, stable seat IDs, golfer choices, rules, versions, seed, phase, round state, command sequence and the latest accepted result. Keep enough bounded history to deduplicate commands and recover interruptions.

Use these phases, or equivalent explicit states:

| Phase | Allowed transitions and responsibilities |
| --- | --- |
| Lobby | Join/leave, choose golfer, host edits rules, start when eligible. |
| Loading | Freeze roster/configuration, collect compatible-ready acknowledgements, handle timeout/reconnect. |
| Playing | Validate active seat and sequence, accept one shot, resolve it, publish canonical state. |
| Results | Retain final scores, collect rematch intentions, let host start the next configured round. |
| Closing/expired | Reject new gameplay and release resources with a clear client outcome. |

Capacity checks, seat claims, start and shot acceptance must be atomic. Use the existing storage backend correctly; no storage migration is required simply to obtain a newer example's API syntax. Handle asynchronous interleaving explicitly. Duplicate starts and retransmitted shot commands must be idempotent.

Use monotonically increasing revisions and command IDs. On reconnect, send an authoritative snapshot and any necessary pending-command status. Do not replay unacknowledged inputs blindly. Generalize every two-seat assumption, including turn choice, honours, holed-player exclusion, penalties, scoreboard, hole advancement and rematch.

Keep hibernating WebSockets. Restore persisted state on wake and socket metadata through attachments. Attachments are not durable identity storage after a connection closes. Combine expiry and disconnect deadlines through the room's alarm scheduling rather than maintaining a permanent polling loop.

Choose a documented reconnect grace period. In the lobby, transfer host to the oldest eligible connected participant after that grace period; close an empty room after expiry. During a match, retain the seat during grace, then apply an explicit withdrawal/forfeit policy. Never invent completed strokes to conceal a disconnect. A room must have a recoverable outcome when a host or guest disappears.

## 6. Explicit decision: who determines the ball result?

**Required decision: choose and implement one coherent shot-outcome authority model, recording its trust, availability and measured resource limits.** Server-side resolution using the project's shared deterministic physics is preferred when practical. In that model, clients send legal shot inputs; the server resolves the result, updates score/turn and broadcasts it. Clients may animate or predict, then reconcile. No client can directly change the canonical score or another player's turn.

First inspect how much of the existing simulation is already independent of rendering. Reuse its tested rules, collision data and trajectory code. Do not replace the golf simulation with a generic engine merely to move authority. Package only required physics geometry and course metadata for the selected course, avoiding rendering models/textures in the authoritative path. Profile CPU duration, memory, terrain loading and determinism against the actual Cloudflare deployment limits before choosing execution placement.

If direct server execution is unsuitable within the measured platform limits, a bounded host-authoritative/replay model is an acceptable milestone implementation. Specify the selected resolver, deterministic inputs and versions, server parameter/result validation, discrepancy handling, resolver disconnect and reassignment, replay/checkpoint recovery, and time bounds. Preserve server authority over membership, rules, command order, turn transitions and accepted score updates. A host-computed result is not independent server simulation and does not provide the same protection against a dishonest resolver; state that limitation explicitly.

Do not introduce new permanent simulation infrastructure or require an engine rewrite simply to achieve the preferred model. Complete the chosen design's shared fixtures and lifecycle tests. The current two-browser agreement mechanism can remain temporarily during development, but relabelling it does not satisfy the new model. Requiring four reports would make each shot depend on every phone's foreground loop. Resolve independently of rendering; if a chosen client resolver disappears, use the documented recovery/transfer or bounded pause/termination policy. Never hang indefinitely or fabricate an outcome. A coherent tested fallback can satisfy public play without being claimed as independently server-simulated physics.

## 7. Bounds that do not change the public flow

Apply cheap server limits to room creation/join frequency, message size, pending commands, username length, simultaneous seats and retained history. Expire abandoned rooms and sessions. Validate methods, versions, origin and command schema before expensive work. Reuse the existing per-socket rate limits after measuring sensible values for the new protocol.

These are backend resource controls. Do not add passwords, accounts, fixed network admission, default CAPTCHA, owner launch files or email verification. Public access means every ordinary visitor can follow the same Create/Join flow; it does not mean a client can issue another player's commands.

## 8. Intro audio and mobile input

Remove Skip and Enable Sound overlays. Default application audio to enabled and play the complete intro before the final-frame Press A to start screen. Audible autoplay is browser-controlled: a fresh phone may require a real interaction. If playback is denied, hold before the intro and show one branded Tap/click to begin entry. Start playback from the beginning directly in that input handler and resume Web Audio there. Handle the returned playback promise; do not continue as if a rejected play request succeeded.

Use `playsinline` on iPhone. A gamepad poll is not a documented portable user-activation trigger, so support an initial tap, click or Enter when required. Do not simulate trusted clicks, run acceptance browsers with autoplay restrictions disabled, or promise to override device mute. An initial browser-required entry action is not a video skip or a sound toggle. Handle media errors with a clear retry state.

Phone support includes playing a complete hole with touch, not only joining a room. Provide usable aim, club, power timing, shaping, putt, camera and menu actions. Keep the native HUD unobscured; adapt controls to safe areas and orientation. Use pointer capture and reset input on `pointercancel`, lost capture and visibility changes. Restrict `touch-action` to appropriate interactive regions.

On return from another app or a locked screen, reacquire room state and input ownership. Do not advance physics by one huge elapsed-time step. Browsers may pause animation callbacks in hidden pages; server outcome resolution and reconnect must account for this.

## 9. Required evidence

- Fresh public visitors on previously unknown networks can create/join by name; two independent rooms remain isolated.
- Simultaneous final-seat joins cannot overfill a four-player room; the fifth visitor receives a useful response.
- One human has no Start control; two produce it; duplicate start/shot requests execute once.
- Refresh, duplicate tab, host loss and network change preserve or resolve seats under the documented policy.
- Wrong-seat commands, invalid results and stale protocol versions cannot change scores.
- Local solo completes without room calls. Test one human, humans plus CPUs and four human seats.
- Touch completes a real hole, including power/shaping and putting. Test fresh iPhone Safari and Android Chrome entry without autoplay overrides.
- Separate automated browser/virtual-controller evidence from physical-controller and cross-network evidence. Never imply unperformed hardware tests passed.

## Primary references

These explain browser/platform behavior, not proof of this game's implementation:

- [Cloudflare Durable Objects WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) — room coordination, hibernation and attachment lifetime.
- [Cloudflare Durable Object storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) — transactional, strongly consistent per-object storage; backend-specific APIs.
- [MDN autoplay guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) — audible playback restrictions and rejected play promises.
- [Chrome autoplay policy](https://developer.chrome.com/blog/autoplay/) — interaction/engagement conditions and Web Audio behavior.
- [MDN user activation](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/User_activation) — trusted activation-triggering events.
- [WebKit video policies](https://webkit.org/blog/6784/new-video-policies-for-ios/) — direct gesture handling and inline playback; foundational policy documentation.
- [MDN Gamepad API](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API) — visibility, connection events, polling and reused indices.
- [MDN Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) — capture, cancellation and touch behavior.
- [MDN Page Visibility](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API) — hidden-page behavior and background throttling.

