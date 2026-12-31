## Context

The app is a static bundle on Cloudflare Pages with no menu: actions are buttons in the header, and the status bar holds status and key hints. The engineering rules (`app.md`, `web.md`) fix most choices here.

## Goals / Non-Goals

**Goals:** a build that cannot ship without a relay; correct caching; About and feedback.

**Non-Goals:** release-please, which the rules pair with an About item: it opens release PRs and publishes tags, so it is a separate PR. Bringing the older dialogs up to the same standard (B-16).

## Decisions

- **The check lives in `vite.config.ts`**, so every way of building runs it. `pnpm verify` and the e2e build pass `VITE_RELAY_URL=/relay`: they never reach a real relay.
- **Status bar, not header**: the header is already full, and version details belong with status.
- **Native `<dialog>`** opened with `showModal()`: the browser traps focus, closes on `Escape` and returns focus. The older dialogs do none of this by hand.
- **The form is uncontrolled and stays mounted**, so a draft survives a failed send or a closed dialog with no state to manage. It is reset only after a send.
- **`no-cors` POST**: Google does not allow the reply to be read, so a refused message looks sent. Only a row in the form's Sheet proves the field ids, so the maintainer checks one.
- **`_headers` names exact paths** besides `/assets/*`, because Pages joins the values when two rules set the same header.

- **Every e2e run maps `docs.google.com` to a dead address**, so a missed stub fails the test instead of posting to the real form.

## Risks / Trade-offs

- [The next deploy fails until the variable is set] → it fails at build time, with the name of the variable, and the README says where to put it.
- [The form's field ids change] → feedback would be lost without an error. The ids sit in one constant.
