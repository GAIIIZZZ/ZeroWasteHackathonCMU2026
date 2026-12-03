# Slice 2 — Internal demo scope decision

- Status: **demo1 static mock walkthrough** on branch `pond`; the product owner authorized commit/push and a Vercel demo deployment using synthetic data only. This is not a production release, pilot, user test, or functioning transaction system.
- Decision owner: Product & Evidence
- Evidence reviewed: slice-2 fix/retest handoffs and the latest IR-WALK-05 QA retest, especially `agents/handoffs/stage-4-qa-risk-ir-walk-05-retest-2026-12-03.md`.
- Evidence status: current working tree has 58 automated tests passing, QA-01 repro passing, and implementation-context browser smoke for the full buyer/seller path, expiry cooldown, seller rejection/stock, and state persistence. A final independent read-only QA reran tests/repro and checked 390×844 layout plus payment copy in Thai/English; no new issues in reviewed scope. This is not user validation, full independent seller-flow browser QA, or broad accessibility conformance.

## Allowed for this walkthrough

- Run locally on `localhost` or use the explicitly approved Vercel static demo deployment; use synthetic catalogue/shop/order data only and do not expose credentials or personal data.
- Audience: team, reviewers and judges chosen by the product owner; a Vercel URL may be accessible beyond that group, so show only synthetic data and state the limitations first.
- Use synthetic catalogue, shop, order, and customer data only. Keep the mock label visible on listings and make clear that shop actions and payment are simulated.
- Walk through: role gate, buyer browse/detail/cart/request, switch to seller for confirm/reject, switch back for the held pickup and buyer-arrival action, seller completion (payment simulation), expiry/cooldown, stock controls, Thai/English, and the previously reviewed keyboard-focus/touch paths.
- Purpose: inspect the implementation and collect internal engineering/design feedback. Record any feedback as internal review, not user validation.

## Not allowed / claims to avoid

- No actual food, tasting, food handoff, real shop, external customer, real order, charge/payment, account credentials, personal data, or external outreach.
- No unrelated production/staging deployment, custom domain, public marketing, pilot, or representing the prototype as a functioning marketplace. The approved Vercel static demo is for synthetic data only.
- Do not claim food safety, legal compliance, impact/waste avoided, user validation, screen-reader accessibility, WCAG conformance, measured contrast, or 200% font-scaling support. QA did not test screen readers, tool-based contrast, font scaling, or users; food-safety fields in the UI are placeholders. Keyboard checks cover the documented paths only; a mouse-triggered action that removes its control can leave focus at `<body>` by design.
- A neutral paid-state message avoids an unsupported impact claim; it does not measure impact.

## Exit / escalation gate

The product owner has authorized one Vercel static demo deployment for demo1 using mock data only. Any real food, external data collection, payment, backend, custom domain, additional deployment, or pilot still requires explicit approval first.

## Decision

**Internal-only, localhost, synthetic-data walkthrough: permitted within the boundaries above.** QA-UI-01–04 acceptance applies to the pre-role UI iteration with known limitations. A final independent read-only review of the current fixes found no new issue in its scope; it did not independently exercise the full seller flow in the browser or assistive technologies. This does not close broader accessibility, food-safety, product-validation, or release gates.
