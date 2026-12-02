# QA & Risk Retest: QA-UI-01–04 on branch `pond`

- Stage / Task: Stage 4 Independent QA / Risk, retest of slice-2 UI fixes
- Owner: QA & Risk
- Status: **accepted for QA-UI-01–04 with known limitations**; no slice-2 product AC are formally locked.
- Source handoff: `agents/handoffs/stage-3-slice2-fix-qa-ui-ux-2026-12-03.md`.
- Scope restriction honored: tested only the four listed fixes plus the handoff-requested regression paths; QA did not edit product source, core/store/catalog, deploy, or push.

## Evidence and test run

- `git branch --show-current` returned `pond`.
- At start/end review, source changes were limited to builder’s UI/copy/style/readme files plus the new builder handoff; no diff was present for `work/app/src/core/order-machine.js`, `work/app/src/app/store.js`, or `work/app/src/app/catalog.js`.
- `cd work/app && npm test` — **44 tests, pass 44, fail 0**.
- Local browser run: started `node scripts/serve.mjs 4174` (used 4174 for this QA session); opened Chromium at 390 × 844 and stopped the QA server after testing. This is local manual QA, not deployment.
- Console error hook: `window.__qa_errors = []` throughout browser runs.
- Verification types: automated Node tests + internal manual browser testing. No user test or shop test.

## Four finding retests

| Finding | Reproduction | Expected | Actual | Result |
|---|---|---|---|---|
| QA-UI-01: impact overclaim | Complete simulated request → hold → arrive → pay; inspect paid card in TH and EN | Neutral completion copy; no unsupported waste/carbon claim | TH: `ขอบคุณที่มารับสินค้า`; EN: `Thanks for picking up your order.` | Pass |
| QA-UI-02: focus loss | Product p1; focus plus; press Enter twice; then continue to stock limit | Qty increases and focus remains on plus while enabled; when plus disables at 4/4, focus moves to quantity group, not body | Qty reached 2 with focus still `เพิ่มจำนวน`; at 4, plus disabled and active element was `.qty[role=group]` | Pass |
| QA-UI-03: untranslated accessible names | Inspect product detail in Thai, toggle to English, inspect again | Group, decrement/increment, and language control use the active language | TH: `เปลี่ยนภาษา`, `จำนวน`, `ลดจำนวน`, `เพิ่มจำนวน`; EN: `Change language`, `Quantity`, `Decrease quantity`, `Increase quantity` | Pass |
| QA-UI-04: undersized controls | Measure `.qty button` in product detail and cart | At least 44 × 44 CSS px; no clipping at 390 × 844 | Measured 44 × 44 in detail and all four cart stepper buttons; detail/cart document width remained 390 px with viewport width 390 px, and screenshot showed no name/control overlap | Pass |

## Regression checks after the fixes

| Flow | Observed result |
|---|---|
| Cross-shop conflict | p1 in cart then attempted p4 from another shop; localized Thai error shown and original cart count remained 1 |
| Active-order cap | First request accepted; next request blocked with Thai cap message; second cart line remained in cart |
| Hold expiry | Hold showed 30:00 and a mock code; three +10-minute actions yielded expired state, no code, terminal restart path, and expected expiry message |
| Sold out | Paid for last p3 unit, restarted; p3 card showed `หมดแล้ว`, had `disabled=true` and class `card soldout` |
| Paid copy / visual fit | Both paid-language strings were neutral; 390 × 844 layout had no horizontal overflow |
| Console | No browser errors were collected |

## Limitations / risk checklist

- All catalog and merchant actions are synthetic/simulated. Four food fields remain placeholders; no actual food was handled or safety reviewed. This review does not authorize real-food demos, pilots, or public release.
- The screen-reader accessibility tree was not tested with an actual screen reader. Automated test guards and DOM `aria-label` checks are not equivalent to assistive-technology validation.
- Contrast measurement, 200% font scaling, external Thai/English language review, and user testing were not performed.
- The neutral paid copy avoids a causal claim, but no impact has been measured. Do not infer waste avoided from an order count.
- No deploy, push, or source modification was performed by QA.

## Verdict / next gate

**Pass with known limitations** for the four named UI fixes and the specified functional regression checks on branch `pond`. The previous four findings are closed based on the observed browser behavior and passing 44-test suite. This is not a blanket UI/product sign-off because slice-2 acceptance criteria are not locked and assistive-technology/user validation remains outstanding. Product & Evidence should decide the bounded internal-demo scope; retain the mock-only and no-real-food boundaries.
