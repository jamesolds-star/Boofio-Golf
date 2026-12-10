# Boofio Golf production

The public homepage opens the intro. Watch it or choose Skip, press A, then select **Play Golf → Single Player**. Choose one of 21 golfers, the standard club set, a course and round length. Solo supports 18 holes on all six courses and uses the game running in the browser. Local Golf retains shared-screen two-player play.

## Release

The private release repository is jamesolds-star/Boofio-Golf. Workers Builds follows main using Node 22.22.0, the committed lockfile, `npm ci && npm run build && npm test` and `node upload.mjs --verify && npx wrangler deploy`. The target Worker is boofio-golf. The STATIC, ASSETS_BUCKET and ROOMS bindings retain their existing names. The public hostname serves the allowlisted runtime and keeps the bucket private. A room service or secret is unnecessary for solo.

In the development project, prepare the verified private derivatives and run `python3 -B tools/public_solo_export.py`. The exporter stages the six courses, roster and shared presentation resources in hosting/deploy. It preserves the approved intro, final frame, lossless Bonny hill and native character material bindings. Run `node build.mjs` and `npm test` inside hosting using the pinned Node. Use `node upload.mjs --estimate` for the incremental account footprint, `--apply` to upload and verify missing objects, and `--verify` to check the inventory. The uploader preserves previous releases and enforces the existing account storage limit.

Version-qualified game assets have immutable browser caching. Asset aliases and static entry files require revalidation. The Worker supports conditional GET, HEAD and single byte ranges. Some new native terrain arrays use a single lossless gzip object. The Worker streams decoded identity responses and ranges when required.

Use `python3 -B tools/stage_hosting.py` to copy reviewed application sources and metadata to the independent release checkout. Stage the exact files and run `python3 -B tools/verify_release_checkout.py` with GOLF_NODE_BIN pointing to pinned Node. Promote the tested Git tree and check the actual hostname and both identifiers at /api/release. Keep a release-specific room namespace and the pinned R2 bytes when rolling back.

The M15 rollback version is `2b90e374-61c7-4448-90b5-0e24e252c91e`. In this folder, select a retained Worker version with `npx wrangler rollback VERSION --name boofio-golf` and verify its /api/release. The original source export and release metadata remain in Git history. After the solo deployment prefer its known-good version when rolling back a later multiplayer change.
