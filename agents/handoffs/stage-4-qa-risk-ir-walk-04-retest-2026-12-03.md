# QA Retest: IR-WALK-04 and prior UI regressions

- Stage / Task: Stage 4 Independent QA / Risk, retest of IR-WALK-04 on branch `pond`
- Owner: QA & Risk
- Status: **pass with known limitations for the requested fixes; one new initial-focus discrepancy recorded as IR-WALK-05**.
- Source handoff: `agents/handoffs/stage-3-slice2-fix-ir-walk-04-ux-2026-12-03.md`.
- Boundaries: internal mock UI, localhost only. No source code changes, commit, push, deploy, real food, payment, external contact, or user test by QA.

## Test plan / actual run

- `cd work/app && npm test` — **47 tests, pass 47, fail 0**.
- Started the app locally with `node scripts/serve.mjs 4174` and tested in Chromium at 390 × 844; stopped the server after testing.
- Keyboard input used CDP key events; focus and rendered DOM state were read after each action. Console error hook remained empty (`window.__qa_errors=[]`).
- Test type: automated Node tests plus internal manual browser QA; not user-tested or screen-reader-tested.

## IR-WALK-04 reproduction results

| Case | Reproduction | Expected | Actual | Result |
|---|---|---|---|---|
| Clear search | Search `zz`; focus “ดูรายการสินค้า”; press Enter | Query clears, four cards return, focus lands on view heading rather than BODY | `query=''`, 4 listing cards, `activeElement.id='view-title'`, tag H2 | Pass |
| Simulated hold | Create request; focus “ร้านกดยืนยันกันของ”; press Enter | State becomes held; focus moves to new status heading | Status `ร้านกันของไว้ให้แล้ว`; `activeElement.id='view-title'`, tag H2 | Pass |
| Related same-order actions | Focus and activate simulated arrive, then simulated pay | New state heading receives focus after old action disappears | Arrived and paid states each focused `#view-title` | Pass |

## Prior findings / regressions checked

- **IR-WALK-01:** created active order A, then attempted B; cap alert displayed and B stayed in cart. After cancel, the separate cross-shop attempt displayed its alert; badge remained unchanged at 2.
- **IR-WALK-02:** `zz` empty state button cleared the search and returned 4 cards. Verified TH `ดูรายการสินค้า` and EN `Browse listings`.
- **IR-WALK-03:** Enter on a product card moved focus to the product detail H2 (`#view-title`).
- **QA-UI-01:** completed simulated payment in TH/EN showed neutral text: `ขอบคุณที่มารับสินค้า` / `Thanks for picking up your order.`
- **QA-UI-02:** quantity changed 0→1 with Enter and focus stayed on `เพิ่มจำนวน`.
- **QA-UI-03:** TH labels were `เปลี่ยนภาษา`, `จำนวน`, `ลดจำนวน`, `เพิ่มจำนวน`; EN labels were `Change language`, `Quantity`, `Decrease quantity`, `Increase quantity`.
- **QA-UI-04:** quantity controls measured 44 × 44 CSS px.
- Functional regressions: expiry removed the code; after an earlier p1 unit had been paid in that browser session, p1 displayed 3 remaining after expiry (the expected remaining stock for that test state). Sold-out p3 was disabled and labelled `หมดแล้ว`; no console errors were observed.

## New finding — IR-WALK-05: initial render focuses the page heading

- Severity: Low / needs product-UX decision; focus-management contract mismatch.
- Reproduction: open a fresh `localhost` page in Chromium without interacting. A temporary focus-call instrumentation hook recorded an app call to `H2#view-title.focus()` during the initial `render()`; after bringing the tab to front, `document.activeElement` was that H2.
- Evidence: focus call stack pointed to `render()` in `work/app/src/ui/app.js` at the new fallback (`document.getElementById('view-title')?.focus({ preventScroll: true })`) when `restoreFocus(focusKey)` returns false.
- Expected based on the preceding IR-WALK-03 builder handoff (`agents/handoffs/stage-3-slice2-fix-ir-walk-ux-2026-12-03.md`, line 33): “render ครั้งแรก … ไม่แย่ง focus” (initial render should not steal focus). Initial `focusKey` is null, so the new same-route fallback also runs on first render.
- Actual: first-load heading receives programmatic focus even though no user action occurred.
- Risk/limitation: this is a focus behavior discrepancy, not a demonstrated screen-reader failure. Heading focus on load might be a deliberate design choice, but it contradicts the previously stated behavior and should be explicitly decided. If preserving the prior contract, guard the same-route fallback on first render; otherwise document the changed behavior and assess it with assistive-technology testing before any accessibility claim.

## Risk and scope notes

- Mock data and simulated merchant/payment actions only; safety fields remain placeholders. No real food or personal data was used.
- No screen reader, contrast tool, 200% font scaling, user test, or external language review was performed.
- The paid copy remains neutral; no impact was measured.
- Branch remained `pond`; QA did not edit product files, commit, push, or deploy.

## Verdict / next gate

**Pass with known limitations for IR-WALK-04 and the requested prior regressions.** IR-WALK-01–03 and QA-UI-01–04 also passed the checks listed above. **IR-WALK-05 remains open as a behavior discrepancy**: decide whether initial-load heading focus is intended, then update the implementation or documented expectation and add a test. This result is not screen-reader/accessibility sign-off, user validation, food-safety review, or approval to expand beyond internal localhost mock use.
