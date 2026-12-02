# Handoff: Slice 1 — core order flow (request → hold → arrive → pay)

- Stage / Task: Stage 3 Build, slice 1 (core business rules) — เริ่มงานหลังผู้ใช้สั่ง "เริ่มงานได้"
- Owner: UX & Builder
- Status: draft (needs-review)
- Acceptance criteria: ดูหัวข้อ "เกณฑ์รับงานที่เสนอ" ด้านล่าง — ต้องให้ Product & Evidence ยืนยันก่อนถือว่าล็อก
- Attempts / changed approach: 1 รอบ (อ่าน prototype แล้วแยก state machine ออกมาเป็น module บริสุทธิ์ + tests)
- Next owner: Product & Evidence (ยืนยัน AC + นโยบายที่ค้าง) → QA & Risk (ตรวจอิสระ)

## เป้าหมาย
แปลง flow แกนของ prototype (Request → ร้านกันของ → ลูกค้าถึงร้าน → จ่ายที่ร้าน) ให้เป็น logic ที่ทดสอบได้จริง
ก่อนลงทุนทำ UI เพื่อไม่ให้ UI ล็อกพฤติกรรมที่ยังไม่มีใครตัดสินใจ

## Inputs and sources
- `รวม Hackalarp ล่าสุด/1 เว็บ Prototype/TanKin_App.html` (บรรทัด 353–375, 454–512) — flow และสถานะ 4 ขั้น, `st.order` เดียวทั้งระบบ, QR เป็นภาพวาด + รหัส 4 หลักตายตัว, สต็อกลดตอนจ่ายเท่านั้น
- `agents/shared-agent-principles.md` ข้อ 3–5 (คุม scope, ไม่ overclaim, ความปลอดภัย)
- `agents/agent-team-workflow.md` Stage 2–3

## สิ่งที่ทำจริง
- `work/app/src/core/order-machine.js` — pure state machine, ทุกฟังก์ชันคืน `{ok, state, order?, error?}` ไม่แก้ state เดิม
- `work/app/test/order-machine.test.js` — 17 tests
- `work/app/scripts/demo-flow.mjs` — เดิน flow จริงบน demo data พิมพ์ trace
- `work/app/README.md` — สถานะ implemented / planned / ข้อจำกัด
- **ไม่แตะ** snapshot ใน `รวม Hackalarp ล่าสุด/` และไม่แตะ prototype เดิม

## หลักฐานและผลทดสอบ
```
$ cd work/app && npm test
ℹ tests 17  ℹ pass 17  ℹ fail 0   (node v24.18.0, ไม่มี dependency)
```
```
$ node scripts/demo-flow.mjs
Request: ok #FD-1001 ยอด ฿78 (client ส่งมา ฿1 ถูกเพิกเฉย)
Shop กันของ: held, หมดอายุ 35 นาที
ลูกค้าถึงร้าน (สแกน): arrived
จ่ายที่ร้าน: paid; p1 คงเหลือ 2, จองค้าง 0
เลยกำหนดรับ: FD-1002 → คืนสต็อก p2 ว่าง 2
ลูกค้ายกเลิก: cancelled; p1 ว่าง 2
ประวัติ FD-1001: requested/customer → held/shop → arrived/shop → paid/shop
```

## ความต่างจาก prototype ที่ตั้งใจแก้ (ข้อบกพร่องที่พบ)
1. prototype ลด `qty` ตอนจ่าย แต่ไม่จองของตอน request → ลูกค้า 2 คนขอของชิ้นสุดท้ายพร้อมกันได้ทั้งคู่ (ตอนนี้จองทันที)
2. prototype ไม่มี deadline ของการ hold → ของถูกล็อกตลอดกาลถ้าลูกค้าไม่มา (ตอนนี้ `holdExpiresAt` + `expireHolds`)
3. prototype ยกเลิกได้เฉพาะตอน `requested` แต่ไม่มีการคืนสต็อกให้สอดคล้อง (ตอนนี้ cancel ได้ถึงก่อน arrived และคืนสต็อกทุกกรณี)
4. prototype ไม่ตรวจสต็อกซ้ำตอนร้านกดกันของ (ตอนนี้ตรวจ และคืน error `OUT_OF_STOCK` โดยไม่เปลี่ยนสถานะ)
5. prototype คิดยอดจาก client (`cartTotal()`) — ตอนนี้คิดจากราคาในระบบ, เก็บ client value ไว้ audit เท่านั้น
6. QR/รหัสใน prototype เป็นของตกแต่ง (`qrSvg(seed)`, code `4821`) — **ยังไม่ทำ QR จริง** และไม่ควรอ้างว่าใช้งานได้

## เกณฑ์รับงานที่เสนอ (รอ Product & Evidence ยืนยัน)
1. ลูกค้าสร้าง request ได้เมื่อ: ร้านเปิด, ทุกสินค้าอยู่ร้านเดียวกัน, จำนวนเป็นจำนวนเต็ม > 0, สต็อกว่างพอ, และจำนวน active order ของลูกค้ายังไม่เกินเพดาน — ไม่งั้นได้ error code ที่ระบุชัดและไม่มีการจองค้าง
2. การจองเป็น atomic: ถ้าบรรทัดใดขาด ของทั้งออเดอร์ไม่ถูกจอง
3. `total` คิดจากราคาในระบบเท่านั้น ค่าที่ client ส่งมาไม่ถูกใช้
4. ร้านกด "กันของ" แล้วสถานะเป็น `held` และมี deadline = min(now + holdMinutes, เวลาปิดรับของ)
5. hold ซ้ำ (ดับเบิลแทป/retry) ต้องไม่ยืด deadline และไม่ error
6. ยกเลิก/ปฏิเสธ/หมดเวลา ต้องคืนสต็อกให้เท่าเดิมเสมอ และ reserved ต้องไม่ติดลบ
7. สแกน/ถึงร้านได้เฉพาะ hold ที่ยังไม่หมดอายุ; ถ้าเลย deadline ต้องปิดเป็น `expired` พร้อมคืนของ
8. จ่ายที่ร้านแล้ว สต็อกจริงลดและ reserved คืนเป็น 0; จ่ายซ้ำต้องถูกปฏิเสธและไม่ขยับสต็อก
9. ทุก transition ต้องมี history entry (status, เวลา, ผู้กระทำ, เหตุผลเมื่อมี)

## สมมติฐาน / สิ่งที่ยังไม่ยืนยัน
- `maxActivePerCustomer = 2` และ `holdMinutes = 30` เป็นค่าตั้งต้นที่ผมเลือกเอง ยังไม่มีหลักฐานผู้ใช้รองรับ (prototype ใช้กฎ "1 ออเดอร์" แบบชั่วคราว)
- ยังไม่ตัดสินว่า no-show ควรมีผลอย่างไรกับบัญชีลูกค้า (ตอนนี้แค่คืนสต็อก + บันทึกสถานะ)
- ยังไม่มีการจ่ายเงินจริงทุกช่องทาง; `method` เป็นแค่ label

## ความเสี่ยง / blocker
- **Food safety:** ระบบไม่มีที่ให้ร้านระบุสภาพ/เวลาหมดอายุของสินค้าแต่ละชิ้นก่อนปล่อย — ควรมีใน slice ถัดไปหรืออย่างน้อยใน UI (ให้ QA & Risk เสนอขั้นต่ำ)
- **Privacy:** ตอนนี้ยังไม่เก็บข้อมูลส่วนบุคคลใด ๆ; เมื่อทำ UI ต้องกำหนดว่าลูกค้าแสดงชื่ออะไรให้ร้านเห็น
- **ไม่มี blocker ทางเทคนิค** — งานเดินต่อได้ แต่ไม่ควรเริ่ม UI ก่อน AC ข้อ 1–9 ถูกยืนยัน เพราะ UI จะฝังนโยบายเหล่านี้

## ขั้นตอนถัดไป
1. @product-evidence: ยืนยัน/แก้ AC ข้อ 1–9 + ตัดสิน `maxActivePerCustomer`, `holdMinutes`, นโยบาย no-show
2. @qa-risk: ตรวจ logic เทียบ AC แบบอิสระ + เสนอ minimum food-safety field ที่ต้องมีก่อน demo ต่อสาธารณะ
3. UX & Builder (หลัง AC ล็อก): slice 2 — UI ลูกค้า (list → product → cart → request status) ต่อกับ module นี้ พร้อม empty/loading/error/sold-out states และข้อความไทย/อังกฤษ
