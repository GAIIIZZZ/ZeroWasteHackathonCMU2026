# QA Retest: Internal walkthrough steps 1–12

- Stage / Task: Stage 4 QA & Risk, retest of `work/app/WALKTHROUGH.md` after IR-WALK-01–03 fixes
- Owner: QA & Risk
- Status: **pass with known limitations** for the permitted internal mock walkthrough; one additional focus-management finding recorded below.
- Scope: `work/product/slice2-internal-demo-scope.md` — `pond`, localhost only, synthetic catalog/order data. No external audience, real food, payment, production deploy, or push.
- Builder handoff: `agents/handoffs/stage-3-slice2-fix-ir-walk-ux-2026-12-03.md`.

## Test plan / actual run

- `cd work/app && npm test` — **46 tests, pass 46, fail 0**.
- Started local `node scripts/serve.mjs 4174` to avoid using another process on the default port; tested `http://localhost:4174/` in Chromium at 390 × 844; stopped the server after the run.
- Followed walkthrough steps 1–12 on the live DOM, using synthetic listings and simulated merchant actions. Browser error hook remained empty (`window.__qa_errors=[]`).
- This is internal manual browser QA plus automated tests. It is not user testing, food-safety review, screen-reader testing, or accessibility sign-off.

## Walkthrough run results

| Step | Expected | Actual | Result |
|---|---|---|---|
| Preflight | Local mock banner; first load does not steal focus | Thai mock banner visible; initial focus remained BODY; viewport 390 × 844 | Pass |
| 1 Search `zz` | No-results state and “ดูรายการสินค้า” button; clear returns listings | Button appeared in Thai; clicking cleared query and restored 4 cards. Repeated in EN: `Browse listings` cleared query and restored 4 cards | Pass |
| 2 Product detail | p1 price/stock, sample safety fields and allergen unknown | Product detail showed 4 available, sample safety data, `ไม่ทราบ`, and review disclaimer | Pass |
| 3 Keyboard quantity | Product card Enter focuses new heading; Tab once reaches +; Enter increments and retains focus | Enter on p1 card focused `#view-title` H2; one Tab focused `เพิ่มจำนวน`; Enter changed 0→1 and retained focus | Pass |
| 4 Cart | Correct item and total | One p1 line, `฿39` due at shop | Pass |
| 5 Request | Request pending shop confirmation | `ส่งคำขอแล้ว รอร้านยืนยัน` | Pass |
| 6 Hold | 30-minute hold and mock code | Hold status and code `2398`; first read was `29:59` after a second had elapsed in the browser, consistent with the running countdown | Pass (simulated) |
| 7 Expiry | +10 ×3 expires; code removed; stock returned | Expired state shown, code hidden; after restart p1 displayed `เหลือ 4 ที่` | Pass (fast-forward, not a real 30-minute wait) |
| 8 Paid last p3 | Neutral paid copy | p3 flow reached paid; text `ขอบคุณที่มารับสินค้า` | Pass |
| 9 Sold out | p3 disabled and labelled out | `หมดแล้ว`, `disabled=true` | Pass |
| 10 EN | Language and accessible names change | EN banner and copy visible; language aria-label `Change language` | Pass |
| 11 Cap | Create active A, then second B request blocked; B stays in cart | Exact setup with p1 request then p2 request showed EN cap error; p2 line and badge count 1 remained | Pass; no extra setup beyond the runbook |
| 12 Cross-shop | Cancel A, add same-shop item then second-shop Pad Thai; conflict without badge change | Cancelled A; p2 remained, p1 added, p4 attempt showed cross-shop error; badge stayed 2 | Pass |

## Prior findings retested

- **IR-WALK-01:** steps 1–10 leave no active order, but revised step 11 now creates order A before the second request. Verified cap path works exactly as written.
- **IR-WALK-02:** explicit localized no-results recovery control exists and restores all four listings in both TH and EN.
- **IR-WALK-03:** activating a listing with Enter focuses the product detail heading; one Tab reaches +; quantity update retains focus.
- Regression paths requested: expiry/code clearing/stock release, paid copy, sold-out lock, cap retention, cross-shop badge unchanged, EN copy all passed.

## New finding

### IR-WALK-04 — Same-route action that removes its control drops keyboard focus

- Severity: Medium, accessibility; not a screen-reader finding.
- Repro A: Search `zz`; focus the `ดูรายการสินค้า` clear-search button; press Enter.
- Expected: after results return, focus moves to a useful target (search field, list heading, or first result).
- Actual: query clears and four cards return, but `document.activeElement` becomes `BODY`.
- Repro B: Place a request; focus `ร้านกดยืนยันกันของ`; activate it.
- Expected: after the requested→held state update removes that button, focus lands on the held-status heading or next relevant control.
- Actual: held state renders, but focus becomes `BODY`.
- Likely common cause: route-change focus handling covers a new view/order, but same-route updates whose focused control disappears have no fallback; `restoreFocus()` cannot find the old `data-act` control.
- Suggested fix: add a deliberate fallback when the prior focused control no longer exists, keyed to the resulting status/empty-state (not a global BODY fallback). Add keyboard regression tests for clear-search and simulated hold.
- Scope note: the exact 12-step runbook uses mouse for these two actions, so walkthrough flow passes; this remains a broader keyboard-usability limitation and must not be represented as an accessibility sign-off.

## Risk / limitations

- Mock listings and all shop/payment actions remained synthetic/simulated; safety fields are placeholders, not food-safety evidence.
- No screen reader, contrast tool, 200% font scaling, external language review, or user test was performed.
- No waste reduction or other impact was measured. The paid copy is neutral; order counts are not avoided-waste measurements.
- Branch remains `pond`; no app source edits, commit, push, or deploy were made by QA.

## Verdict / next gate

**Pass with known limitations** for the internal localhost walkthrough steps 1–12 and the requested regressions. IR-WALK-01–03 pass on independent rerun. IR-WALK-04 is new and recorded as a separate internal finding; it does not block the mouse-led mock walkthrough under the approved scope, but keyboard focus behavior remains incomplete. Keep the no-screen-reader/no-user-validation limitation explicit. Product & Evidence retains the internal-only boundary; any real food, external audience, data collection, payment, or deployment still requires explicit approval.
