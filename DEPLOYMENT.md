# Boofio Golf production

The public homepage opens the intro. Watch it or choose Skip, press A, then select **Play Golf → Single Player**. Choose one of 21 golfers, the standard club set, a course and round length. Solo supports 18 holes on all six courses and uses the game running in the browser. Local Golf retains shared-screen two-player play.

## Online Golf

Open the normal homepage and choose **Play Golf → Online Golf**. The owner chooses **Create or open room**. The friend chooses **Join**. Each player chooses a different golfer with **Ready as Mario** or **Ready as Luigi**. The current online round is Bonny Greens hole 1, calm, standard equipment, specials off. After a refresh, choose Online Golf and the same room action to resume the seat. Both players confirm a rematch. From the lobby **Leave seat** releases that browser's seat. The seated owner can close the room. Closing a tab keeps its seat available for reconnect.

The Worker reads two comma-separated text settings in `wrangler.jsonc`. `MULTIPLAYER_GUEST_IPS` initially contains 159.196.107.59. `MULTIPLAYER_HOST_IPS` contains the separately verified owner network. To update a changed address, verify it on that home's actual network, update the source configuration and promote the checked build. The dashboard location is **Workers & Pages → boofio-golf → Settings → Variables and Secrets**. Use **Text** for both names and match the source settings on subsequent deployments. Each entry is an exact IPv4 or IPv6 address. An empty, invalid or overlapping list disables room admission.

Only multiplayer reads Cloudflare's incoming client-IP metadata. Worker subrequests and the cross-zone sentinel are rejected. With Pseudo IPv4 overwrite the Class E header selects the accompanying original IPv6 address. Arbitrary forwarding headers have no authority. A random Secure, HttpOnly, SameSite=Strict cookie identifies a browser for up to seven days. The Durable Object reserves each seat atomically. Each WebSocket reconnect checks the network and session again. Open sockets renew at most five minutes after admission. Rooms expire after a day of inactivity. The old password and invite endpoints are disabled. Keeping the previous Worker version and objects allows code rollback without a room migration.

On two real devices, choose different golfers, Ready, finish the hole, reload the guest after one stroke, take the next shot and agree to a rematch. Independent home Wi-Fi and physical Bluetooth remain owner/friend checks.

## Release

The private release repository is jamesolds-star/Boofio-Golf. Workers Builds follows main using Node 22.22.0, the committed lockfile, `npm ci && npm run build && npm test` and `node upload.mjs --verify && npx wrangler deploy`. The target Worker is boofio-golf. The STATIC, ASSETS_BUCKET and ROOMS bindings retain their existing names. The public hostname serves the allowlisted runtime and keeps the bucket private. A room service or secret is unnecessary for solo.

In the development project, prepare the verified private derivatives and run `python3 -B tools/public_solo_export.py`. The exporter stages the six courses, roster and shared presentation resources in hosting/deploy. It preserves the approved intro, final frame, lossless Bonny hill and native character material bindings. Run `node build.mjs` and `npm test` inside hosting using the pinned Node. Use `node upload.mjs --estimate` for the incremental account footprint, `--apply` to upload and verify missing objects, and `--verify` to check the inventory. The uploader preserves previous releases and enforces the existing account storage limit.

Version-qualified game assets have immutable browser caching. Asset aliases and static entry files require revalidation. The Worker supports conditional GET, HEAD and single byte ranges. Some new native terrain arrays use a single lossless gzip object. The Worker streams decoded identity responses and ranges when required.

Use `python3 -B tools/stage_hosting.py` to copy reviewed application sources and metadata to the independent release checkout. Stage the exact files and run `python3 -B tools/verify_release_checkout.py` with GOLF_NODE_BIN pointing to pinned Node. Promote the tested Git tree and check the actual hostname and both identifiers at /api/release. Keep a release-specific room namespace and the pinned R2 bytes when rolling back.

To restore the verified public solo version, run `npx wrangler rollback c06fec7b-731c-41ef-a523-3675d5d6ca99 --name boofio-golf` and verify that `/api/release` returns app `4fbe270033f3af3f98c1fcc0`. Keep its R2 objects. This rollback restores solo and leaves public multiplayer unavailable. Each application's room namespace is release-specific. The pre-solo deployment that also served the shared clip used version `dd6a9aa6-fb48-4f8f-a8ee-da3fac6c2ad7`. The earlier M15 campaign recorded `2b90e374-61c7-4448-90b5-0e24e252c91e`.
