# TanKin — demo1 buyer/seller system demo (static mock)

สถานะ: interactive prototype สำหรับเดโมบน localhost หรือ Vercel แบบ static — buyer/seller role และกฎออเดอร์ทำงานใน browser, เก็บ state ใน `localStorage` ของ browser profile นั้น ไม่มี backend/auth จริง
ข้อมูลร้าน/สินค้า/ออเดอร์/การชำระเป็น mock ทั้งหมด — ไม่ใช่ production, pilot-ready หรือระบบรับ/ขายอาหารจริง

## สิ่งที่ implement แล้ว (implemented)

### Core (slice 1)
- `src/core/order-machine.js` — state machine แกนหลักของ flow
  `requested → held → arrived → paid` พร้อมทางออก `cancelled / rejected / expired / no_show`
- การจองสต็อกตอน Request และคืนสต็อกเมื่อยกเลิก/ร้านปฏิเสธ/หมดเวลา
- ตรวจสต็อกซ้ำตอนร้านกด "กันของ" (กัน race ระหว่าง request กับของที่ขายหน้าร้าน)
- คิดราคาจากข้อมูลสินค้าฝั่งระบบเท่านั้น ค่า total ที่ client ส่งมาถูกเก็บไว้ตรวจสอบแต่ไม่ใช้
- hold มี deadline = min(เวลากดกันของ + holdMinutes, เวลาปิดรับของของร้าน)
- history log ทุก transition (ใครทำ เมื่อไร เพราะอะไร)
- รวมบรรทัดสินค้า `productId` ซ้ำก่อนตรวจสต็อก/จอง (แก้ QA-01) — จองเกินสต็อกไม่ได้อีก
- code รับของ 4 หลักต่อออเดอร์ (แสดงให้ร้าน — เป็น demo ไม่ใช่ความลับ)
- ค่าใน prototype: active order/customer = 1, hold = 30 นาที (ไม่เกินเวลาปิดรับ), expiry/no-show ตั้ง cooldown ซื้อ 30 นาทีให้ buyer คนเดิม ดู `../product/slice1-order-flow-decisions.md`

### Buyer + Seller UI (role-system prototype)
- `index.html` + `src/ui/app.js` + `styles.css` — SPA ไม่มี build step; หน้าเลือก role แยก buyer และ seller accounts ที่เป็น mock
- Buyer: รายการ → รายละเอียด → ตะกร้า → สถานะออเดอร์; หนึ่งตะกร้า/คำขอใช้ได้ร้านเดียว และมี active order ได้ทีละหนึ่ง
- Seller: dashboard แยก role สำหรับดูคำขอ, ยืนยัน/ปฏิเสธ, ปรับ mock stock และปิดการรับสินค้า
- Buyer request จะรอ seller confirm; confirm จึงกันของและเริ่ม hold 30 นาที; buyer บันทึกว่ามาถึงก่อน seller ปิด order/ชำระจำลอง
- เมื่อ hold หมดเวลา ระบบคืน reservation, ปิดออเดอร์และพักการซื้อของ buyer คนนั้น 30 นาที; ปุ่ม `+10 นาที (เร่งเวลา)` ใช้เร่งเวลาทั้งช่วง hold และ cooldown ส่วน `ข้ามเวลาพัก (เดโม)` ข้าม cooldown เพื่อสาธิตต่อทันที
- `localStorage` เก็บ role session, order, cart, stock, clock origin และเวลาเร่ง demo เพื่อให้ hold/cooldown ยังถูกต้องหลัง refresh ใน browser เดิม; ไม่มี server/backend และไม่มี sync ข้ามอุปกรณ์
- เวลาเปิดรับของของร้านเป็น mock schedule ผูกกับ clock origin (18/20 ชั่วโมง) ไม่มี daily reopen; เมื่อปิดแล้ว request ใหม่ถูกปฏิเสธ ให้ล้างข้อมูล demo เพื่อเริ่มรอบใหม่
- ไทย/อังกฤษ; mock listing ติดป้ายข้อมูลตัวอย่างและ safety/allergen fields เป็น placeholders; keyboard focus/touch targets มี automated guards

### QA status (internal only)
- **Current working tree: 61 automated tests pass** (`npm test`); seller reject/stock, buyer arrival permissions, clock offset persistence, cutoff behavior, and demo cooldown bypass have regression tests.
- `node scripts/qa-01-repro.mjs` returns `OUT_OF_STOCK` with zero reserved units for duplicate lines above stock.
- Implementation-context browser smoke at 390×844 covered buyer request → seller confirm → buyer arrival → seller pickup completion, seller rejection/stock edits, expiry cooldown, refresh persistence, and the cooldown controls: `+10` reduced remaining cooldown from 30 to 20 minutes, while the demo-only skip enabled a new request with no horizontal overflow.
- Final independent read-only QA before the cooldown-skip addition reran the 58-test suite and repro, checked 390×844 width plus TH/EN payment simulation notes, and found no new issues in that earlier scope. The new cooldown shortcut has tests and implementation-context browser coverage, but no independent retest, screen-reader review, or user workflow testing.

## Previous UI QA iteration (before role-system addition)

1. **QA-UI-01 — impact overclaim:** paid copy is now neutral `ขอบคุณที่มารับสินค้า` / `Thanks for picking up your order.`; guarded by a test that rejects waste-reduction wording.
2. **QA-UI-02 — focus loss:** every re-render records the active control (`id` or `data-act`/`data-v`) and restores focus; when a stepper hits its limit the focus moves to the quantity group instead of `<body>`.
3. **QA-UI-03 — untranslated accessible names:** quantity group, increment/decrement and language toggle read their `aria-label` from `src/ui/copy.js` in TH/EN.
4. **QA-UI-04 — small touch targets:** quantity buttons are 44×44 CSS px, verified at 390×844 with no clipping.

Independent QA rechecked the UI in Chromium at 390×844; details and limitations are in `../../agents/handoffs/stage-4-qa-risk-slice2-fix-retest-2026-12-03.md`. This is internal evidence, not user testing.

## Walkthrough follow-up (IR-WALK-01–05, independent retest passed with limitations)

- **IR-WALK-01:** `WALKTHROUGH.md` step 11 includes the exact setup clicks to create an active order before testing the cap; step 12 names the second-shop item explicitly. QA retested the cap path.
- **IR-WALK-02:** the no-results state has a localized "ดูรายการสินค้า / Browse listings" button (`data-act="clearSearch"`). QA verified that it restores the listings.
- **IR-WALK-03:** view changes move focus to the new screen heading (`#view-title`); QA verified opening a product with Enter.
- **IR-WALK-04:** when a keyboard action removes the focused control (clear-search, simulated shop hold/arrive/pay), focus moves to the current/new heading. QA retested clear-search and status actions.
- **IR-WALK-05:** fallback runs only after a previously focused control disappears; fresh load leaves focus on `<body>`. QA verified both cases.
- The earlier QA handoff reports 48/48 tests and passes for those findings plus QA-UI-01–04; those results apply to that earlier UI version only, not the current seller/cooldown changes. No screen-reader validation or user testing was done.

## ยังไม่ทำ (planned)
- backend/API และฐานข้อมูลจริง; authentication/authorization ฝั่ง server; role ต่อผู้ใช้หลายคน/หลายอุปกรณ์
- ระบบร้านจริงสำหรับจัดการ listing, orders และ stock ที่ซิงก์กับผู้ซื้อแบบ real-time
- payment/QR/OTP/notification จริง และ operational tooling สำหรับ refund/dispute
- การตรวจสอบร้าน, user/shop validation, accessibility audit, food-safety/legal/PDPA review
- ผลกระทบ food-waste ที่วัดจากข้อมูลจริง; ห้ามอนุมานกิโลกรัมจากจำนวนออเดอร์อย่างเดียว

## Deploy บน Vercel (static demo)

- Project root: `work/app`
- Framework preset: `Other`; build command ว่าง; output directory: `.`
- ใช้ deployment แบบ preview/shareable demo; ไฟล์เป็น static HTML/CSS/JS ไม่มี build step
- การ deploy ไม่เพิ่ม backend หรือแชร์ localStorage ข้าม browser; ทุกคนจะได้ข้อมูล mock แยกใน browser ของตัวเอง

## รัน
```bash
cd work/app
npm test                      # node --test, ไม่ต้องติดตั้ง dependency
node scripts/serve.mjs        # UI ที่ http://localhost:4173/ (mock data)
# runbook สำหรับ walkthrough ภายใน: WALKTHROUGH.md
node scripts/demo-flow.mjs    # เดิน flow ตัวอย่างจริงและพิมพ์ trace
node scripts/qa-01-repro.mjs  # reproduction ของ QA-01 (exit 1 = ยังพบ defect)
```

## ข้อจำกัดและนโยบายของ internal prototype
- Buyer/seller role เป็นการเลือกบัญชีทดลองในเครื่อง ไม่ใช่ authentication; ไม่มี backend/API และ localStorage แก้ไขได้ผ่าน DevTools
- state ใช้ได้เฉพาะ browser profile/origin เดียว ไม่รองรับหลายอุปกรณ์หรือหลายคนพร้อมกัน; จึงไม่ใช่ concurrency-safe marketplace
- Product & Evidence: active order/customer = 1, hold = 30 นาที (ไม่เกินเวลาปิดรับ), missed-pickup cooldown = 30 นาทีจาก deadline. Cooldown มาจากความต้องการของ product owner แต่ยังไม่ผ่าน user/shop validation; ดู `../product/slice1-order-flow-decisions.md`
- `ข้ามเวลาพัก (เดโม)` เป็น shortcut สำหรับการนำเสนอใน browser เท่านั้น; ไม่ได้เปลี่ยนกฎ cooldown 30 นาทีและห้ามตีความเป็นนโยบาย production
- ลูกค้ายกเลิกได้ก่อนถึงร้าน (`requested`/`held`); หลังร้านยืนยัน ลูกค้าต้องมาถึงก่อน deadline; หากหมดเวลา reservation จะคืนและ buyer ถูกพักคำขอ 30 นาที
- รายการ/ช่องความปลอดภัยอาหารเป็น placeholders ไม่ผ่านการตรวจทาน; ห้ามใช้เดโมนี้กับอาหารจริง
- การยืนยันร้าน, “ชำระ”, pickup code และ stock เป็น simulation เท่านั้น; ไม่มี charge จริง
- ไม่กล่าวอ้าง food-waste impact, food-safe, legal compliance, production readiness หรือ pilot readiness
