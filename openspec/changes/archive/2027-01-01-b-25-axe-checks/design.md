## Context

The design system ("Industry") sets secondary text by mixing the text colour at 38% to 68%, and uses the base accent for buttons and links. On its light grey ground, most of those miss the 4.5:1 that WCAG 2.1 AA asks of small text.

## Goals / Non-Goals

**Goals:** no axe violations on any screen or dialog a journey reaches, and a check that keeps it so.

**Non-Goals:** everything left in B-16: rows as controls, dialog focus, a skip link, reduced motion.

## Decisions

- **One `--color-text-muted` token, at 70%**, replaces every lighter text mix. It gives at least 4.9:1 on each ground text sits on, selected and hovered rows included. The levels between 38% and 68% carried no meaning.
- **Accent fills and accent text use `--color-accent-700`** (5.8:1 on the page), and `-800` for counts, which also sit on selected rows. The base accent stays for borders, focus rings and dots, which need 3:1.
- **The rows keep their markup.** B-5 and B-16 change them.
- **The check is an automatic fixture in the shared harness**, so a new journey cannot forget it. It looks at the last screen only, so journeys that open a dialog also check there.
- **Every spec uses the default page-bound actor.** The harness gave actors a page of their own, so two specs that stub the network could not use it and would have missed the check. Sharing the page also means a stub on `page` now applies.

## Risks / Trade-offs

- [The look changes: darker greys and buttons] → colours stay within the palette; layout and sizes do not move.
- [axe finds only part of what matters] → the spec claims contrast and structure, not full accessibility.
- [Feed content can bring its own violations] → not checked: the app does not control it.
