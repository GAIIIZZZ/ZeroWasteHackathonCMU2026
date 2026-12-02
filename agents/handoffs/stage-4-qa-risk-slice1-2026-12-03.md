# QA & Risk Review: Slice 1 — core order flow

- Stage / Task: Stage 4 Independent QA / Risk, slice 1
- Owner: QA & Risk
- Status: needs-review; **verdict: fail for the proposed AC** (one reproducible blocker). Formal approval is also blocked because AC 1–9 are still marked proposed, not approved.
- Scope: `work/app/src/core/order-machine.js` and its Node tests/demo; no UI, API, persistence, auth, or production system.
- Inputs: proposed AC 1–9 and unresolved policy questions in `agents/handoffs/stage-2-slice1-core-flow-ux-2026-12-03.md`; shared principles and team workflow.

## Test plan / run

| Type | Procedure | Expected | Actual | Result |
|---|---|---|---|---|
| Automated, internal | `cd work/app && npm test` | Existing suite passes | 17 tests, pass 17, fail 0 | Pass for covered assertions only; not AC sign-off |
| Automated demo, internal | `cd work/app && node scripts/demo-flow.mjs` | Demonstrate request → hold → arrive → pay, plus expiry and cancel | Trace completed; demo values show clientTotal ignored, stock conversion and release | Pass as simulation only; no real shop/customer/payment |
| Internal manual CLI reproduction | Start stock=2, submit one request with two lines for the same product, each qty=2; then call shopHold | Request must fail atomically for insufficient aggregate stock; no reservation remains | `createRequest` returns `ok:true`, `reserved:4`, `available:0`; `shopHold` returns `OUT_OF_STOCK`, leaves order `requested` and reserved=4 | **Fail / blocker** |
| UI / customer / merchant / user testing | Not run; no UI or live service in scope | — | No evidence | Not tested |

## Bug report

### QA-01 — Duplicate product lines bypass aggregate stock validation

- Severity: High / blocker for this core slice
- Category: Functional / stock integrity
- File: `work/app/src/core/order-machine.js`, `checkLines` around lines 87–99 and reservation loop around 120–124
- Reproduction: with one open shop and product `p` at price 10, stock 2, call `createRequest(state, {orderId:'dup-lines', customerId:'c', shopId:'s', items:[{productId:'p',qty:2},{productId:'p',qty:2}], now:0})`; then call `shopHold(result.state, 'dup-lines', {now:0})`.
- Expected: reject the request as `OUT_OF_STOCK` before mutation, or normalize/aggregate duplicate product lines and reserve only if the total quantity is available. No partial/over-reservation.
- Actual: request succeeds, records two lines and reserves 4 against physical stock 2. Shop hold then fails `OUT_OF_STOCK`, leaving the order `requested` and reservation at 4.
- Evidence: reproduced using Node 24 `node --input-type=module -e ...` against the checked-out module; output showed `ok:true`, `reserved:4`, `available:0`, followed by `holdOk:false`, `holdError:"OUT_OF_STOCK"`, `status:"requested"`, `reserved:4`.
- Relevant proposed AC: 1 (sufficient stock for all quantities) and 2 (atomic all-or-none reservation). The proposed AC does not explicitly state duplicate-line normalization, but this case violates their stock/atomic intent.
- Suggested owner action: UX & Builder should aggregate quantities by `productId` before validating/reserving (or explicitly reject duplicate IDs), then add regression coverage verifying request failure/unchanged reserved stock and successful normalized totals where valid. Re-run full suite and this exact reproduction.

## AC and policy status

- The handoff explicitly says AC 1–9 await Product & Evidence sign-off. Therefore this review does **not** promote them to approved criteria or certify the implementation against a locked spec.
- Current code/tests appear to cover many proposed behaviors (single-shop/positive integer quantities, total derived from catalog, per-request stock reserve, hold deadline/retry, cancellation/rejection/expiry release, expiry at arrival, double-pay refusal and history), but QA-01 fails the proposed stock/atomic criteria.
- `maxActivePerCustomer=2`, `holdMinutes=30`, and no-show account consequences remain policy assumptions/unresolved. No-show can currently be marked for any `held` order without checking a deadline; this should be judged only after Product & Evidence resolves the intended no-show rule.
- Pure in-memory state transitions and a demo trace do not establish atomicity under concurrent requests or persistence. No backend/DB transaction or concurrency test is present in this slice; do not describe it as production-safe stock reservation.

## Food-safety minimum for a public-facing demo

Before showing actual surplus-food listings to people outside the team, require per-item (not only per-order) fields and consumer-visible values:

1. **Prepared/packed time** with an unambiguous local date/time and timezone.
2. **Consume-by/use-by deadline** as date + time (where applicable), set/attested by the shop; reject publication if missing or already passed. Do not infer this from pickup time or label a best-before date as a safety deadline.
3. **Storage condition and handling instruction** (e.g. chilled / frozen / ambient, as determined by the responsible shop), plus whether the cold chain must be maintained.
4. **Allergen/ingredient disclosure** from the shop, including an explicit “unknown / not provided” state rather than an empty field that looks safe.
5. **Pickup window** and a visible issue-report/contact route; disable/remove listing when its deadline passes and record who attested/updated the safety fields.

This is a risk-control recommendation, not legal advice, a food-safety guarantee, or a substitute for review by the responsible food-safety expert and local authority. If the public demo uses only clearly synthetic/mock listings, label them as such and do not serve real food through the demo.

## Privacy / impact checklist

- Current slice: no real personal data or payment integration observed in the inspected module/tests/demo. Customer/shop IDs are synthetic demo identifiers. Keep them synthetic.
- Before UI: define the minimum customer identifier the shop needs; avoid exposing/storing full name, phone, precise location, or payment data unless justified and approved. Set retention/deletion and access rules before collecting real records.
- Payment: `method` is a label in an in-memory simulation, not a payment record or completed external charge.
- Impact: order count or units sold are not measured waste avoided. Any estimate needs stated assumptions (e.g. item weight and counterfactual disposal), a method, and limitations; report as an estimate, not observed impact.
- No legal compliance, food safety, user validation, or real-world impact claim is supported by this run.

## Verdict and next gate

**FAIL for the proposed AC / BLOCKED for formal approval.** QA-01 is a reproducible stock-integrity blocker; proposed AC are not yet approved. No user testing was performed. Do not present the core slice as passed or public-demo-ready with real food until the duplicate-line defect is fixed and verified, Product & Evidence locks AC/policies, and the minimum item safety disclosures and human review are in place. After fix, QA should rerun the existing suite plus the reproduction above; Product & Evidence should decide active-order cap, hold duration, and no-show policy.
