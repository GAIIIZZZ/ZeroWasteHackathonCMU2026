# Slice 1 — Order flow decisions & acceptance criteria

- Status: **draft** — Product & Evidence has locked these defaults for internal implementation/review of slice 1; not user-validated, not production approval, and not approval to handle or demo real food.
- Owner: Product & Evidence
- Scope: request → reserve → shop hold → arrival → pay at shop; related cancellation, rejection, expiry and no-show outcomes.
- Next owner: UX & Builder (align implementation and regression tests) → QA & Risk (independent rerun).

## Decisions for this slice

| Decision | Value | Evidence status | Limitation |
|---|---|---|---|
| Maximum active orders per customer | **1** across `requested`, `held`, and `arrived`; terminal orders do not count. | `assumption` | Handoff says the prototype had a temporary one-order rule, but this is not user research or evidence that one is optimal. Use the conservative existing baseline for this slice; revisit only with evidence/product-owner approval. |
| Hold duration | **30 minutes** from the shop's hold action, capped at the pickup closing time; deadline is exclusive (`now >= deadline` means expired). | `assumption` | Proposed in the slice-1 handoff; no user/shop evidence supports the duration. The demo trace's “35 minutes” is an absolute timestamp from a hold made at minute 5, not a 35-minute duration. |
| No-show consequences | Record a no-show outcome for operational history only when the hold deadline has passed and the customer has not arrived. Release the reservation. **No strike, ranking change, account restriction, fee, or automatic ban** in this MVP slice. | `assumption` | No user/shop policy evidence. Do not infer intent or impose penalties. If automatic expiry already closed the order, keep it `expired`; do not reopen/relabel it. |

These are bounded implementation defaults for an internal prototype. Any real-world pilot, account enforcement, food-safety decision, external contact, payment, or production release still requires the human product owner’s explicit approval.

## Acceptance criteria — slice 1

1. A request is accepted only for an open shop, one shop per order, known products belonging to that shop, positive integer quantities, enough available stock for the **aggregate quantity of each product**, and a customer with fewer than one active order. A duplicate `productId` in multiple cart lines must either be aggregated before validation/reservation or rejected; it must never bypass aggregate stock validation. Failure returns a clear error and leaves all reservations unchanged.
2. Reservation is all-or-nothing across the order. For every rejected request, every product's reservation remains unchanged; successful requests reserve exactly the requested quantity once.
3. The order total is calculated from the product records, not client-supplied totals. Client totals may be retained for audit only and must not affect amount due.
4. A shop hold transitions `requested` → `held` with deadline `min(hold action time + 30 minutes, pickup closing time)`. A hold after closing/pickup cutoff is refused.
5. Repeating hold on an already-held order is an idempotent success/no-op and does not extend the deadline.
6. Customer cancellation before arrival, shop rejection, expiry, or an allowed no-show outcome releases the order's reservation exactly once; reserved quantities never become negative. No-show is permitted only at/after the hold deadline and has no account penalty or restriction.
7. Arrival is allowed only for a still-live hold. At or after its deadline, arrival is refused, the order is closed as expired, and the reservation is released.
8. Payment is allowed only after arrival; it converts reserved units to sold units once. A repeated payment is refused without changing stock. `method` remains a simulation label, not proof of a real charge.
9. Every successful state transition records status, time, actor, and reason when applicable. Failed operations that are specified as no-ops must not create a false transition/history entry.

## Current evidence and gaps

- The initial QA report reproduced duplicate-line over-reservation. The builder normalized repeated product IDs before validation/reservation; the independent retest reports the exact repro now fails atomically with `OUT_OF_STOCK` and zero reserved units. See the fix and retest handoffs below.
- Independent QA retest reports 27/27 core tests passing and pass with known limitations for the requested internal criteria AC 1, 2, 6, and 9. This remains internal verification, not user/shop/production validation or sign-off of every criterion.
- Current source now defaults to `maxActivePerCustomer = 1` and gates no-show on the hold deadline. The cap, 30-minute hold, and no-penalty no-show policy remain assumptions, not user/shop evidence.
- Food-safety fields remain a separate release gate for any demo involving actual food: prepared/packed date-time with timezone; consume-by/use-by date-time; storage/handling instructions; allergen/ingredient disclosure with an explicit unknown state; pickup window and issue-report/contact route; responsible-shop attestation/update trace. These are QA & Risk recommendations, not a safety guarantee or legal-compliance finding. Until reviewed and approved by the responsible human, use clearly labelled mock listings only and do not serve real food through the demo.
- No user validation, food-safety certification, legal review, real payment, backend persistence, or concurrency safety is established by this slice.

## Next steps

1. UX & Builder: fix QA-UI-01–04 in the customer UI handoff; do not change the core policy values without Product & Evidence approval.
2. QA & Risk: rerun the full test suite, QA-01 reproduction, and UI/accessibility checks after the fixes; report remaining limitations.
3. Product & Evidence: keep this slice spec in `draft` until the decision owner confirms the internal criteria and QA evidence; user/shop validation is still outstanding.
4. Human product owner: explicitly approve any real-food demonstration, external contact, production release, or pilot.
