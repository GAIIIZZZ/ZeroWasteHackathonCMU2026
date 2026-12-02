# Slice 2 — Internal demo scope decision

- Status: **permitted, internal-only mock walkthrough** on branch `pond`; this is not a release, pilot, user test, or approval for an external audience.
- Decision owner: Product & Evidence
- Evidence reviewed: slice-2 fix/retest handoffs and the latest IR-WALK-05 QA retest, especially `agents/handoffs/stage-4-qa-risk-ir-walk-05-retest-2026-12-03.md`.
- Evidence status: latest QA run reports 48/48 automated tests passing and independent Chromium checks at 390×844 for IR-WALK-05, both IR-WALK-04 reproductions, IR-WALK-01–03, and QA-UI-01–04. This supports a bounded internal walkthrough only; it does not establish user validation or broad accessibility conformance.

## Allowed for this walkthrough

- Run locally on `localhost` from the uncommitted `pond` working tree; do not expose it over LAN, tunnel, public URL, or deploy it.
- Audience: TanKin team and internal reviewers only, with the mock/simulation limitations stated before the walkthrough.
- Use synthetic catalogue, shop, order, and customer data only. Keep the mock label visible on listings and make clear that shop actions and payment are simulated.
- Walk through the tested interface states: browse/search, product detail, cart, simulated request/hold/arrival/payment, cancellation/expiry/sold-out, Thai/English copy, keyboard focus behavior, and the measured 44×44 CSS-pixel quantity controls.
- Purpose: inspect the implementation and collect internal engineering/design feedback. Record any feedback as internal review, not user validation.

## Not allowed / claims to avoid

- No actual food, tasting, food handoff, real shop, external customer, real order, charge/payment, account credentials, personal data, or external outreach.
- No production or staging deployment, public sharing, push, pilot, or representing the prototype as a functioning marketplace.
- Do not claim food safety, legal compliance, impact/waste avoided, user validation, screen-reader accessibility, WCAG conformance, measured contrast, or 200% font-scaling support. QA did not test screen readers, tool-based contrast, font scaling, or users; food-safety fields in the UI are placeholders. Keyboard checks cover the documented paths only; a mouse-triggered action that removes its control can leave focus at `<body>` by design.
- A neutral paid-state message avoids an unsupported impact claim; it does not measure impact.

## Exit / escalation gate

If the demo audience or setting changes beyond the internal team, or if anyone proposes real food, external contact, collection of real data, payment, deployment, or a pilot, stop and obtain explicit human product-owner approval first. A real-food demo also needs the item-level safety disclosures and review described in the QA & Risk handoff; mock placeholders are not a substitute.

## Decision

**Internal-only, localhost, synthetic-data walkthrough: permitted within the boundaries above.** QA-UI-01–04 are accepted by the independent retest with known limitations. This decision does not close any broader accessibility, food-safety, product-validation, or release gate.
