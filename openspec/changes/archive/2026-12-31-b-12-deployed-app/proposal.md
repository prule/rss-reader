## Why

Three gaps show only once the app is deployed. A production build without the relay's address succeeds, then cannot fetch any feed. The browser is not told which files it may keep. A reader cannot see which version they run, or tell the developer about a problem.

## What Changes

- A production build fails, and says why, when `VITE_RELAY_URL` is missing. `.env.production` is replaced by `.env.example`; **whoever deploys must now set the value** in `.env.production.local` or the environment.
- `public/_headers` tells Cloudflare Pages to serve fingerprinted files as immutable and the page itself as `no-cache`.
- The status bar gets an **About** item: version, build and a link to the source.
- Beside it, a **Send feedback…** item: a message and an optional email, sent to the Google Form every app shares.

**Offline**: About works. Sending feedback fails, says so and keeps the text. **Stored data**: none. No change to nodes, entries, the Dexie schema or exports.

## Capabilities

### New Capabilities

- `app-info`: what the app tells the reader about itself, and how the reader reaches the developer.

### Modified Capabilities

- `pwa-shell`: adds the check on a production build, and how deployed files are cached.

## Impact

- **Code**: `vite.config.ts`, `src/components/AppInfo.tsx`, `src/lib/feedback.ts`, `src/components/StatusBar.tsx`, `src/hooks/useKeyboard.ts`.
- **Deployment**: `public/_headers`, `.env.example`, `README.md`. The open `add-deploy-scripts` change named `.env.production`; its text is updated.
- **Privacy**: the first data the app sends anywhere but the relay. It is sent only when the reader presses Send, and the form says where it goes.
- **No new dependencies.**
