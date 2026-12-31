## 1. Deployment

- [x] 1.1 Fail a production build without `VITE_RELAY_URL`, with tests; pass it in `pnpm verify` and the e2e build
- [x] 1.2 Replace `.env.production` with `.env.example`, ignore other `.env` files, and update the README and the `add-deploy-scripts` change
- [x] 1.3 Add `public/_headers`, with a test, and check it with `wrangler pages dev`

## 2. About and feedback

- [x] 2.1 Take the version and build from the build
- [x] 2.2 Add `sendFeedback`, with tests
- [x] 2.3 Add the About and feedback dialogs to the status bar, with component tests
- [x] 2.4 Pause keyboard shortcuts while either is open
- [x] 2.5 Cover both journeys end to end, with the form stubbed and Google unreachable

## 3. Check

- [x] 3.1 Look at both dialogs in the browser
- [x] 3.2 `./run verify`, then `sonar-check`
