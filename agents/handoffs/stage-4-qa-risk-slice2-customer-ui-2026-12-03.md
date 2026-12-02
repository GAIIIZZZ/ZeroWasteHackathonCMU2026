# QA & Risk Review: Slice 2 — customer UI (mock)

- Stage / Task: Stage 4 Independent QA / Risk, slice 2
- Owner: QA & Risk
- Status: reviewed; **verdict: pass with known limitations for internal mock-UI testing only**. Slice-2 UI has no approved/locked acceptance criteria yet, so this is a bounded smoke review against the handoff’s requested scope, not a formal product sign-off.
- Scope: `work/app/` static UI, store layer, core flow, mock catalog. No API, persistence, real shop, real food, payment, production release, or user testing.
- Input: `agents/handoffs/stage-3-slice2-customer-ui-ux-2026-12-03.md`.

## Test run performed

- `cd work/app && npm test` — **40 tests, pass 40, fail 0**.
- `node scripts/qa-01-repro.mjs` — returned `OUT_OF_STOCK`, `reserved:0`, `available:2`; PASS and exit 0.
- Started `node scripts/serve.mjs`; opened `http://localhost:4173/` in Chromium with viewport **390 × 844**.
- Interactions were exercised in the browser and observed through rendered DOM; console hook remained empty (`window.__qa_errors=[]`).
- Classification: automated/internal tests plus manual browser testing by QA. **Not user-tested, not shop-tested, screen reader not tested.**

## Test plan / results

| Flow / state | Reproduction | Expected | Actual | Result |
|---|---|---|---|---|
| Empty cart | Open basket from home without adding items | Empty message and browse action | Thai empty-cart message and browse action rendered | Pass |
| Search no results + language | Search `zz-no-match`; toggle TH/EN | No-results state and localized copy | Thai “ไม่พบสินค้าที่ค้นหา”; English “Nothing matches that search”; banner also switches | Pass |
| Product detail / mock safety copy | Open p1; inspect detail | Item/safety fields visible, clearly labelled as sample | Packed/consume-by/storage/allergen values labelled sample; unknown allergen explicit; disclaimer says not reviewed by responsible food-safety person; persistent mock banner present | Pass with safety limitation |
| Cross-shop cart conflict | Add p1 (s1), try adding p4 (s2), in TH then EN | Clear localized error; original cart remains | Thai and English errors appeared; badge/count and original p1 line remained 1 | Pass |
| Active-order cap | Place one request, add another product, attempt second request | Localized cap error; second cart retained | Thai and English cap messages appeared; second cart line stayed in cart | Pass |
| Cancellation | Cancel the active requested order | Return to home; reservation released; no charge implied | Returned home; cart for next request remained; no error | Pass |
| Hold / expiry | Request p2, simulated shop hold; use +10 minutes three times | Live hold/code visible; then expired, released, no active code | Hold showed ~29:59 after browser elapsed a second and four-digit mock code; after fast-forward terminal expiry message rendered, code disappeared, restart shown | Pass (simulated clock, not 30-minute wall-clock wait) |
| Happy path / sold-out | Request last p3; simulate hold → arrive → pay; restart | Paid state; stock-zero item disabled and labelled sold out | Paid state rendered; p3 card became `soldout`, “หมดแล้ว”, and disabled | Pass |
| Bilingual messages | Trigger cross-shop, cap, no-results, product safety, paid state in TH/EN | Meaningful translation | Alerts and headings switched; see QA-UI-01/02 for content/accessibility issues | Partial |
| Mobile layout / console | Inspect at 390 × 844 across tested views | No horizontal clipping; no uncaught console errors | `scrollWidth=390` at `innerWidth=390`; no console errors observed. Home content scrolls vertically | Pass for checked viewport |
| Keyboard / semantic a11y | Focus quantity increase button and press Enter; inspect DOM labels/sizes | Keyboard operation remains usable; Thai names localized; match the stated ≥44 px target | Enter increments quantity, then focus resets to BODY; group and +/- labels remain English in Thai; +/- targets are 40 × 40 px | **Fail / findings QA-UI-02–04** |

## Bug reports / findings

### QA-UI-01 — Paid confirmation makes an unverified waste-reduction claim

- Severity: High for external/public-facing use; content/impact risk.
- Reproduction: complete the mock flow through “จ่ายเงินที่ร้าน” / “Pay at the shop”; inspect the paid status card in either language.
- Expected: neutral completion wording unless avoided waste has actually been measured against a stated counterfactual.
- Actual: Thai `ขอบคุณที่ช่วยลดขยะอาหาร` / English `Thanks for cutting food waste.`
- Why this matters: a completed order does not establish that the item would otherwise have been discarded. The shared principles require separating order count from real impact.
- Suggested copy: neutral language such as `ขอบคุณที่มารับสินค้า` / `Thanks for picking up your order.` Do not replace it with another causal waste claim absent evidence.
- Release gate: fix before presenting this paid-state screen outside the team or making impact claims.

### QA-UI-02 — Keyboard focus is lost after quantity updates

- Severity: Medium; accessibility / interaction.
- Reproduction: on product detail, focus the `increase` quantity button and press Enter once.
- Expected: quantity increments and focus remains on the same logical control (or is deliberately moved to a useful next target).
- Actual: quantity increments, the app re-renders, and `document.activeElement` becomes `BODY`.
- Impact: keyboard users lose their place after one action and must tab back through the page to continue.
- Suggested fix: preserve and restore focus by stable action/product identifier after re-render; add a keyboard regression test.

### QA-UI-03 — Quantity-control accessible names are not localized

- Severity: Medium; accessibility / localization.
- Reproduction: open product detail, switch to Thai, inspect the quantity group and +/- buttons (`[role=group]`, `.qty button`).
- Expected: Thai accessible name for the group and decrement/increment controls in Thai mode.
- Actual: `aria-label="quantity"`, `aria-label="decrease"`, `aria-label="increase"`; the language-toggle button also has fixed English `Change language` in Thai mode.
- Suggested fix: add localized aria-label strings and test the accessibility tree in both languages.

### QA-UI-04 — Quantity buttons are 40 × 40 despite the handoff’s ≥44 px target

- Severity: Low; usability/accessibility target mismatch.
- Reproduction: on product detail at 390 × 844, inspect `.qty button` bounding rectangles.
- Expected: meet the handoff’s stated target ≥44 px in both dimensions, or provide a tested equivalent hit area.
- Actual: each +/- button measured 40 × 40 CSS px.
- Suggested fix: enlarge controls/hit areas to the stated target and recheck layout at the same viewport.

## Risk / impact checklist

- **Food safety:** all product data is synthetic and marked mock; each detail shows sample packed/consume-by/storage/allergen data and a disclaimer. These placeholders are not verified safety data and are not evidence to serve real food. Keep public demos on clearly labelled mock listings until the responsible human reviews real per-item fields and handling.
- **Privacy:** inspected UI/store uses a shared synthetic `demo-customer` and mock catalog; no real identity/payment information was observed. It is client-side and represents one demo user, not private accounts.
- **Impact:** paid-state copy currently overclaims impact (QA-UI-01). Order/payment simulation is not observed waste avoided. Do not report reduction in food waste from orders alone.
- **Accessibility:** basic semantic labels/focus styling exist, but focus retention, localized names, 44 px touch target, keyboard navigation across all views, contrast measurement, and real screen-reader use have not all been validated. Screen reader testing was not performed.
- **Evidence status:** browser run is internal manual QA, not a user test. No user/shop validation or language review by an external speaker was conducted.

## Verdict / next gate

**Pass with known limitations for internal mock-UI testing only.** The requested functional paths were exercised successfully, tests and QA-01 reproduction pass, and no console error or horizontal overflow appeared at 390 × 844. Slice-2 AC are not formally locked, and QA-UI-01–04 remain open. Before any external/public-facing demo, remove the unverified impact claim and decide/resolve the accessibility findings; maintain explicit mock-data and no-real-food boundaries. No legal compliance, food-safety, production, user-validation, or impact certification is made.

Next owners: UX & Builder to address QA-UI-01–04 and provide a rerunnable UI test/review build; Product & Evidence to approve slice-2 criteria and decide internal demo boundaries after review.
