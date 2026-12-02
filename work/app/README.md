# TanKin MVP — draft

สถานะ: **draft** — UI slice 2 เป็นงานภายในเพื่อทดสอบหน้าจอเท่านั้น ยังไม่ผ่าน user test
ยังไม่มีการเชื่อม backend, payment, OTP หรือข้อมูลจริงใด ๆ ทั้งสิ้น — ทุก listing เป็น mock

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
- ค่าเริ่มต้นตาม product decision: active order/customer = 1, no-show ทำได้เฉพาะเมื่อพ้น deadline (คืนสต็อก ไม่มีบทลงโทษบัญชี)

### Customer UI (slice 2)
- `index.html` + `src/ui/app.js` + `styles.css` — SPA เล็ก ๆ ไม่มี build step, ไม่มี dependency
- 4 หน้าจอ: รายการสินค้า (ค้นหาได้) → รายละเอียดสินค้า → ตะกร้า → สถานะออเดอร์
- ครบ state: empty cart, sold-out (ปิดปุ่ม + ป้าย "หมดแล้ว"), ค้นหาไม่เจอ, ตะกร้าข้ามร้าน, เพดาน 1 ออเดอร์, hold หมดอายุ, ยกเลิก, จ่ายแล้ว
- countdown ของ hold + ปุ่ม "+10 นาที" สำหรับสาธิตการหมดอายุโดยไม่ต้องรอจริง
- ไทย/อังกฤษสลับได้ทั้งแอป; error message ทุกตัวมีสองภาษา
- แผง "จำลองร้าน (demo)" ติดป้ายชัดว่าไม่ใช่ระบบจริง (กันของ / ถึงร้าน / จ่ายเงิน)
- mock listing มีป้าย "ข้อมูลตัวอย่าง (mock)" ตลอดเวลา + ช่องความปลอดภัยตัวอย่าง (เวลาทำ/แพ็ก, ควรบริโภคภายใน, วิธีเก็บ, สารก่อภูมิแพ้ + สถานะ "ไม่ทราบ")

### QA status (internal only)
- **40 automated tests pass** (`npm test`) — core 28 + store/UI logic 12
- Core QA-01 (duplicate product lines over-reserving stock) is fixed; independent retest reported 27/27 core tests pass, and the repro now returns `OUT_OF_STOCK` with zero reservation.
- UI slice 2 received an internal mock-UI QA pass with known limitations; it is **not user-tested**. Four findings remain open: QA-UI-01 through QA-UI-04 below.

## Known defects / next fixes

1. **QA-UI-01 — impact overclaim:** paid screen says the user reduced food waste, but no counterfactual waste is measured. Replace with neutral pickup wording before presenting externally.
2. **QA-UI-02 — focus loss:** changing quantity re-renders the UI and loses keyboard focus. Preserve focus and add a regression test.
3. **QA-UI-03 — untranslated accessible names:** quantity controls and language toggle use English aria-labels in Thai. Localize and verify the accessibility tree.
4. **QA-UI-04 — small touch targets:** quantity buttons are 40×40px, below the UI handoff's 44×44px target. Increase hit area and recheck layout.

These are internal QA findings, not evidence of user testing. See `../../agents/handoffs/stage-4-qa-risk-slice2-customer-ui-2026-12-03.md` for reproduction and limitations.

## ยังไม่ทำ (planned)
- ฝั่งร้านจริง (merchant app) — ตอนนี้มีแต่แผงจำลองในหน้าลูกค้า
- persistence (state อยู่ใน memory, refresh แล้วหาย)
- การแจ้งเตือน, QR จริง, payment จริง, หลายออเดอร์ต่อร้าน
- หน้าแผนที่/ร้าน และการพอร์ตดีไซน์จาก prototype เดิม
- ชุด mock listing ที่แยกจาก real listing จริง (ตอนนี้ทั้งแอปเป็น mock)

## รัน
```bash
cd work/app
npm test                      # node --test, ไม่ต้องติดตั้ง dependency
node scripts/serve.mjs        # UI ที่ http://localhost:4173/ (mock data)
node scripts/demo-flow.mjs    # เดิน flow ตัวอย่างจริงและพิมพ์ trace
node scripts/qa-01-repro.mjs  # reproduction ของ QA-01 (exit 1 = ยังพบ defect)
```

## ข้อจำกัดและนโยบายที่กำหนดสำหรับ internal review
- UI เป็น DOM ฝั่ง client ล้วน ไม่มี auth/API — ทุกคนที่เปิดหน้าเป็น "ลูกค้า demo" คนเดียวกัน
- Product & Evidence กำหนดค่าเริ่มต้นสำหรับ internal implementation แล้ว: active order/customer = 1, hold = 30 นาที (ไม่เกินเวลาปิดรับของ), no-show เป็นบันทึกเพื่อปฏิบัติการหลัง deadline โดยไม่มีบทลงโทษบัญชี ดู `../product/slice1-order-flow-decisions.md`
- ค่าเหล่านี้เป็น assumptions ไม่ใช่ผล user validation; **QA-01 แก้แล้วและผ่านการทดสอบซ้ำอิสระ 27/27 (core)** — ส่วน UI slice 2 ผ่าน internal mock-UI review แบบมีข้อจำกัดและยังมี QA-UI-01–04 ค้าง; ไม่มี user test
- ผู้ใช้ยกเลิกได้ก่อนถึงร้าน (requested/held) แต่ไม่ใช่หลังถึงร้าน; UI สื่อตามกฎนี้
- ช่องความปลอดภัยในหน้าสินค้าเป็น **placeholders** เพื่อออกแบบหน้าจอ ไม่ผ่านการตรวจทานด้านอาหาร และห้ามใช้เดโมอาหารจริง
- ห้ามตีความงานนี้ว่าเป็น backend concurrency-safe, payment จริง, food-safe หรือพร้อม pilot
