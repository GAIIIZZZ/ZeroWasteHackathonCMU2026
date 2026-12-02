# QA & Risk Retest: Slice 1 after QA-01 fix

- Stage / Task: Stage 4 Independent QA / Risk, retest of slice 1
- Owner: QA & Risk
- Status: reviewed; **pass with known limitations** for the requested internal criteria (AC 1, 2, 6, 9) and the previously failing QA-01 reproduction.
- Criteria source: `work/product/slice1-order-flow-decisions.md` (draft; locked for internal implementation/review only, assumptions not user-validated).
- Build handoff reviewed: `agents/handoffs/stage-3-slice1-fix-qa01-ux-2026-12-03.md`.
- Scope: in-memory Node state machine and its regression tests/scripts only. No UI, API, database, authentication, concurrent clients, payment, or user testing.

## Test run performed independently

From `work/app`:

1. `npm test` — **27 tests, pass 27, fail 0**.
2. `node scripts/qa-01-repro.mjs` — output: `{"ok":false,"error":"OUT_OF_STOCK","lines":null,"reserved":0,"available":2}`; script printed `PASS: duplicate lines aggregated (2+2 > stock 2) -> OUT_OF_STOCK, reserved 0`; exit 0.
3. `node scripts/demo-flow.mjs` — completed the scripted simulated flow; corrected hold text states “รับได้ถึงนาทีที่ 35 (hold 30 นาทีจากนาทีที่ 5)”.
4. Additional internal Node CLI checks were run against the module for aggregate failure with multiple products, active-order cap, early/deadline no-show, release outcomes, and event fields. No source or tests were modified by QA.

Classification: automated/internal tests and internal CLI checks. **Not user-tested, not shop-tested, not production-tested.**

## Requested AC results

| AC | Verification steps | Expected | Actual | Result |
|---|---|---|---|---|
| 1 | Request a product with stock 2 using duplicate lines qty 2 + qty 2; request twice for same customer with default config | First request rejected for aggregate stock shortfall without reservation; a second active order rejected at default cap 1 | QA reproduction returned `OUT_OF_STOCK`, available 2, reserved 0. Separate CLI check confirmed the full returned state equals the original after failure. Default cap test passed; second order returned `TOO_MANY_ACTIVE`, reservation unchanged | Pass |
| 2 | Include an in-stock product line before an aggregate-short product in one request; inspect returned state | All-or-nothing; no earlier line reservation survives failure | Additional CLI assertion confirmed state deep-equal to original, with both products unreserved | Pass |
| 6 | Exercise cancel, reject, expiry, no-show before deadline, no-show exactly at deadline, and duplicate no-show / already-expired no-show | Each allowed close releases once; early no-show is rejected with unchanged state; an already expired order remains expired; reserved never negative | Existing regression suite passed; additional check confirmed early no-show returns `HOLD_ACTIVE` unchanged, deadline no-show returns `no_show` with reserved 0; cancel/reject/expiry each returned reserved 0 | Pass |
| 9 | Inspect history for successful requested/held/arrived/paid/cancelled/rejected/expired/no_show paths | Each event carries status, timestamp, actor; applicable close reason is recorded | Internal CLI assertions confirmed required status/time/by fields on all sampled events. Cancel/reject/expiry include reason; no-show event status is `no_show` and order `closeReason` is `no_show` | Pass |

## Defect status

QA-01 is closed for the reproduced path: duplicate `productId` lines are aggregated before validation/reservation; over-stock aggregate requests fail with zero reservation, while an in-stock duplicate request is merged and can be held. Regression coverage exists for both cases. The default active cap is now 1; no-show is blocked before the exclusive deadline and allowed at/after it; auto-expired orders are not relabelled or released twice.

No additional blocker was found within the requested AC scope and inspected module.

## Known limitations / release gates

- The acceptance criteria remain a draft for internal review and the selected policy values remain assumptions, not user/shop evidence. This QA result does not promote the spec or authorize a pilot, external demo with real food, production release, or legal/food-safety claims.
- This is a pure in-memory module. No concurrent requests, persistence, backend enforcement, auth, or transaction isolation were tested; do not claim production-level reservation/stock safety.
- UI states and localization were not tested because no UI exists in this slice. No customer/shop user test occurred.
- For any external demo, use clearly labelled mock listings only until per-item food-safety data and responsible human review are in place. No real food should be served through the demo based on this QA result.
- Order counts are not observed waste reduction; no impact estimate was evaluated in this retest.

## Verdict / next gate

**Pass with known limitations** for the requested internal slice-1 criteria AC 1, 2, 6, and 9; prior QA-01 blocker is reproduced as fixed and the full suite passes. UX & Builder may proceed to UI slice 2 within the approved internal scope. Keep mock listing labels explicit and preserve the separate food-safety, human-approval, and release gates. Product & Evidence remains responsible for promoting the draft spec and any broader release decision.
