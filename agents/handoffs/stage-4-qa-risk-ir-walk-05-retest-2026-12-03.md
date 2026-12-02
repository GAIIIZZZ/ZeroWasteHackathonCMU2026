# QA Retest: IR-WALK-05 and UI regressions

- Stage / Task: Stage 4 Independent QA / Risk, retest of IR-WALK-05 on branch `pond`
- Owner: QA & Risk
- Status: **accepted with known limitations** for IR-WALK-05, IR-WALK-04 reproductions, and requested UI regressions.
- Source handoff: `agents/handoffs/stage-3-slice2-fix-ir-walk-05-ux-2026-12-03.md`.
- Scope: internal synthetic-data UI on localhost only. QA made no product-source edits, commit, push, or deploy.

## Test plan / actual run

- `cd work/app && npm test` — **48 tests, pass 48, fail 0**.
- Started local `node scripts/serve.mjs 4174`; opened Chromium at **390 × 844** and stopped the local server after testing.
- Used browser focus instrumentation and keyboard Enter events to verify the state transitions/focus targets. `window.__qa_errors` remained empty.
- This is automated + internal browser QA only; it is not user testing or a screen-reader test.

## Required focus checks

| Case | Reproduction | Expected | Actual | Result |
|---|---|---|---|---|
| IR-WALK-05 fresh load | Open a fresh localhost page, bring tab forward, do not interact | BODY remains active; app does not move focus on initial render | `document.activeElement` was BODY; focus instrumentation recorded no app focus calls on load | Pass |
| IR-WALK-04A clear search | Search `zz`, focus clear button, press Enter | Four listings return and focus moves to `#view-title` | Query cleared, 4 cards rendered, active element was H2 `#view-title` | Pass |
| IR-WALK-04B simulated hold | Create request, focus “ร้านกดยืนยันกันของ”, press Enter | Status becomes held and focus moves to the new heading | Held status rendered; focus was H2 `#view-title` (“ร้านกันของไว้ให้แล้ว”) | Pass |
| Same-order status updates | Focus and activate simulated arrive/pay | Focus follows the updated status heading when previous button disappears | Arrived and paid headings received focus | Pass |
| IR-WALK-03 route change | Focus product card and press Enter | Product detail receives focus at its heading | `#view-title` H2 became active | Pass |

## Prior UI findings/regressions

- **QA-UI-01 paid copy:** TH `ขอบคุณที่มารับสินค้า`; EN `Thanks for picking up your order.` — neutral in the live paid state.
- **QA-UI-02 quantity focus:** Enter changed quantity 0→1 and focus remained on `เพิ่มจำนวน`.
- **QA-UI-03 accessible names:** TH `เปลี่ยนภาษา / จำนวน / ลดจำนวน / เพิ่มจำนวน`; EN `Change language / Quantity / Decrease quantity / Increase quantity`.
- **QA-UI-04 touch targets:** both quantity buttons measured **44 × 44 CSS px**.
- **IR-WALK-01 cap:** after order A, second request showed cap alert and kept B in the cart.
- **IR-WALK-02 search recovery:** clear-search returned 4 cards (tested in Thai; prior browser run confirmed EN recovery as well).
- Cross-shop attempt after cancellation showed the localized error and did not change the badge (count stayed 2).
- Expiry fast-forward removed the pickup code; sold-out p3 became disabled and labelled `Sold out` in EN.
- Console errors: none observed.

## Limitations / risk checklist

- All listings, identities, and merchant/payment actions were synthetic or simulated; no real food, payment, or personal data was used.
- Screen reader, contrast measurement, 200% font scaling, native language review, and user testing were not performed. Do not call this accessibility sign-off or user validation.
- Food-safety fields remain placeholders; no food-safety or legal-compliance claim is supported.
- No waste-reduction impact was measured; order count is not avoided waste.
- Branch remained `pond`; QA did not alter product source, commit, push, or deploy.

## Verdict / next gate

**Pass with known limitations** for the requested 48-test run, fresh-load focus behavior, both IR-WALK-04 reproductions, and the listed regressions. IR-WALK-05 is closed by independent browser observation: fresh load leaves focus at BODY; focus moves only after interaction/action as intended. Retain the internal, localhost, mock-only boundary; broader accessibility and real-world gates remain open.
