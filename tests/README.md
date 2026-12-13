`bun run test` checks photo import and recovery, build locking, and React lifecycles. Happy DOM exercises effects, state, event registration and CSS in StrictMode. The GPU renderer and Next image component are stubbed.

Run `bun run build` then `bun run test:browser` for the homepage print stack, mobile swipes, album navigation, keyboard focus, modal scroll isolation and reduced motion. Install Chromium with `node node_modules/playwright-core/cli.js install chromium`, or set `CHROMIUM_PATH` to an existing Chromium executable. `TEST_BASE_URL` can target an already running local server.
