# Internal Review: Walkthrough runbook verification

- Stage / Task: Stage 4 QA & Risk, internal mock walkthrough dry-run
- Owner: QA & Risk
- Status: `needs-review` for runbook edits; **verdict: pass with known limitations for the app flow, but the runbook is not fully reproducible as written**.
- Scope source: `work/product/slice2-internal-demo-scope.md` (internal, localhost, synthetic data only).
- Runbook checked: `work/app/WALKTHROUGH.md`.
- Branch: `pond`. QA did not modify app source, deploy, or push. Local test server was stopped after the run.

## Test plan / actual run

1. Preflight: `cd work/app && npm test` — **44 tests, pass 44, fail 0**.
2. Started the static server on `localhost:4174` (not exposed to LAN; chose alternate local port for this QA run) and used Chromium at 390 × 844.
3. Walked the UI with synthetic catalog only: search miss → product safety fields → keyboard quantity → cart → request → hold → +10 min ×3 expiry → p3 final unit paid → sold-out → EN → cap/cross-shop regression.
4. Confirmed browser console errors remained empty and p1 returned to “เหลือ 4 ที่” after expiry.
5. No external audience, actual food, personal data, payment, or deployment was involved. This is internal manual QA, not a user test or accessibility sign-off.

## Findings

### IR-WALK-01 — Step 11 has no active-order setup after steps 1–10

- Severity: Medium (runbook reproducibility; not an order-machine defect).
- Reproduction: Follow runbook steps 1–10 in order. Step 7 expires the first order; step 8 pays and reaches a terminal state; step 9 restarts; step 10 changes language. Immediately before step 11, the UI has no active order (`[data-act=viewOrder]` absent and no active status card). Step 11 then says “มีออเดอร์ active อยู่แล้ว” and asks the presenter to add another product and submit.
- Expected: the runbook provides the exact click sequence that creates an active order before attempting the second request.
- Actual: the active-order precondition is missing. I had to add an extra setup sequence (add p1 → cart → request) before adding p2 and reproducing the cap alert. With that extra setup, the app correctly showed the cap error and retained the second cart line.
- Recommendation: insert explicit setup actions before step 11, or move the cap demonstration earlier while a request is already active. Keep step 12 as a separate cross-shop demonstration after cancellation.

### IR-WALK-02 — Search-miss expected “back button” is not an explicit control

- Severity: Low (runbook expectation mismatch; recoverability is available through the search field).
- Reproduction: On home, search `zz`; inspect the empty state.
- Expected in runbook step 25: empty state plus a “ปุ่มกลับ” (back button).
- Actual: no custom button/link exists in the empty-state DOM (`.empty [data-act]` and `.empty a` both absent). The text says “ลองคำอื่น หรือดูรายการทั้งหมด”; the visible native clear affordance belongs to the search input, not a separate back button.
- Recommendation: describe the existing recovery as clearing the search field / trying another term, or add an explicit localized control if a “back/view all” button is required. Do not present a nonexistent custom button in the walkthrough.

### IR-WALK-03 — Opening a product with the keyboard drops focus to BODY

- Severity: Medium (new accessibility issue, separate from the fixed quantity-update issue QA-UI-02).
- Reproduction: On the listing, focus the p1 product card button and press Enter.
- Expected: focus moves to a useful target in the newly rendered product detail (e.g. detail heading/back control/quantity group), or is otherwise managed deliberately.
- Actual: product detail opens, but `document.activeElement` becomes `BODY`. In the walkthrough after opening via mouse, reaching the plus control required four Tab presses (language, basket, back, plus); the runbook says “Tab → Enter” without specifying this sequence.
- Recommendation: add route-change focus management and clarify the exact Tab steps. QA-UI-02 remains passed for quantity updates: focus stayed on plus for 1→2 and moved to the quantity group at 4/4.

## Runbook path results

- Steps 1–10: core mock states reproduced; placeholder allergen reads “ไม่ทราบ”; request → hold displayed 30:00 and a mock code; fast-forward produced expiry and removed the code; p1 stock returned to 4; p3 completed simulated payment with neutral copy and became disabled/sold-out; EN labels and banner switched.
- Steps 11–12: once an active-order setup was added, cap message retained the second cart; after cancel, cross-shop message appeared and badge remained unchanged.
- No console errors observed. `scrollWidth` matched the 390 px viewport in tested views.

## Risk / impact and limitations

- The walkthrough stayed within the Product & Evidence boundary: localhost, mock listings and simulated shop/payment only.
- Food safety values are placeholders, not reviewed data; no real food was present or served.
- No screen reader, measured contrast, 200% font scaling, or user test was performed. Do not call this an accessibility sign-off or user validation.
- Paid-state copy is neutral. No waste reduction or other impact was measured.

## Verdict / next step

**Pass with known limitations for the app’s internal mock flow; runbook needs correction before it can be followed literally.** The missing active-order setup is the main walkthrough blocker; the search-miss wording and keyboard route-focus issue should also be resolved or explicitly bounded. Route IR-WALK-01–03 to UX & Builder for a new, bounded follow-up; Product & Evidence retains authority over demo scope. Do not expand beyond the approved internal localhost walkthrough.
