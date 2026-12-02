# Handoff: Slice 1 — fix QA-01 + align with locked decisions

- Stage / Task: Stage 3 Build, fix round 1 on slice 1
- Owner: UX & Builder
- Status: needs-review (blocker fixed locally; independent rerun required)
- Acceptance criteria: `work/product/slice1-order-flow-decisions.md` AC 1–9
- Attempts / changed approach: 1 fix round. Approach: aggregate duplicate `productId` lines before validation and reservation (chosen over "reject duplicates" because a real cart can legitimately contain the same item from two UI actions); set defaults per product decision; gate no-show on the hold deadline.
- Next owner: QA & Risk (rerun `scripts/qa-01-repro.mjs` + full suite) → Product & Evidence (promote spec beyond draft)

## เป้าหมาย
ปิด QA-01 (จองเกินสต็อกด้วย product ID ซ้ำ) และทำให้ค่าเริ่มต้นตรงกับ decision ของ Product & Evidence ก่อนเริ่ม UI

## สิ่งที่ทำจริง
1. `src/core/order-machine.js`
   - `normaliseItems()` รวมบรรทัด `productId` ซ้ำ (รวมจำนวน, คงลำดับแรกที่เจอ) ก่อน `checkLines()` และก่อนจอง — ยอดรวมต้องไม่เกินสต็อกจริง
   - เก็บ `sourceLineCount` ไว้ audit ว่าตะกร้าเดิมมีกี่บรรทัด
   - `maxActivePerCustomer` default เปลี่ยน 2 → **1**
   - `markNoShow()` อนุญาตเฉพาะ `now >= holdExpiresAt`; ก่อนถึงกำหนดคืน `HOLD_ACTIVE` โดยไม่แตะ state; ออเดอร์ที่ `expired` ไปแล้วไม่ถูกเปลี่ยนชื่อเป็น `no_show`
2. `test/order-machine.test.js` — เพิ่ม 10 regression tests (17 → **27**)
3. `scripts/qa-01-repro.mjs` — สคริปต์ reproduction แบบเดียวกับที่ QA ใช้ ทั้งไฟล์รันซ้ำได้ (exit 1 ถ้ายังพบ defect)
4. `scripts/demo-flow.mjs` — แก้ข้อความ "หมดอายุ 35 นาที" ที่กำกวม เป็น "รับได้ถึงนาทีที่ 35 (hold 30 นาทีจากนาทีที่ 5)"
5. `README.md` — อัปเดตสถานะ implemented/ตัวเลข test/คำสั่งรัน (ไม่แก้เนื้อหานโยบายของ Product & Evidence)

## ผลลัพธ์ / ไฟล์ที่แตะ
- `work/app/src/core/order-machine.js`
- `work/app/test/order-machine.test.js`
- `work/app/scripts/qa-01-repro.mjs` (ใหม่)
- `work/app/scripts/demo-flow.mjs`
- `work/app/README.md`

## หลักฐานและผลทดสอบ
```
$ cd work/app && npm test
ℹ tests 27  ℹ pass 27  ℹ fail 0

$ node scripts/qa-01-repro.mjs
request: {"ok":false,"error":"OUT_OF_STOCK","lines":null,"reserved":0,"available":2}
PASS: duplicate lines aggregated (2+2 > stock 2) -> OUT_OF_STOCK, reserved 0
exit=0

$ node scripts/demo-flow.mjs
Shop กันของ: held, รับได้ถึงนาทีที่ 35 (hold 30 นาทีจากนาทีที่ 5)
...
ประวัติ FD-1001: requested/customer → held/shop → arrived/shop → paid/shop
```
regression ที่ครอบเพิ่ม: duplicate lines เกินสต็อก / duplicate lines พอดีสต็อก (merge + total ถูก) / duplicate + qty ไม่ใช่จำนวนเต็ม / duplicate ข้ามร้าน / cap default = 1 / no-show ก่อน deadline / no-show ที่ deadline พอดี / no-show ซ้ำ / ออเดอร์ expired ไม่ถูก relabel / history ของ expired ไม่มี no_show

## สมมติฐาน / สิ่งที่ยังไม่ยืนยัน
- เลือก "รวมจำนวน" แทน "ปฏิเสธบรรทัดซ้ำ" — AC อนุญาตทั้งสองทาง; ถ้า Product ต้องการให้ reject เพื่อให้ UI แจ้งลูกค้าแบบตรงไปตรงมา บอกได้ เปลี่ยนไม่กี่บรรทัด
- ยังไม่มี concurrency จริง: การจองยังเป็น in-memory single-writer ไม่ใช่ DB transaction — ห้ามอ้างว่า reservation ปลอดภัยระดับ production
- ยังไม่มี UI/user test; หลักฐานทั้งหมดเป็น internal automated/CLI

## ความเสี่ยง / blocker
- ไม่มี blocker ทางเทคนิคค้างในฝั่งผม
- สิ่งที่ยังไม่ครอบและต้องมีก่อน demo ต่อคนนอก: food-safety field รายชิ้นตามที่ QA เสนอ (เวลาทำ/แพ็ก, consume-by, การเก็บรักษา, สารก่อภูมิแพ้ที่ระบุ "ไม่ทราบ" ได้, ช่องทางแจ้งปัญหา) + mock listing ที่ติดป้ายชัดเจน
- ยังไม่เริ่ม UI ตามคำสั่ง — รอผล rerun ของ QA

## ขั้นตอนถัดไป
1. `@qa-risk` รัน `node scripts/qa-01-repro.mjs` และ `npm test` ซ้ำอิสระ พร้อมเช็ก AC 1, 2, 6, 9 ตามเกณฑ์ที่ล็อก
2. ถ้าผ่าน `@product-evidence` พิจารณาเลื่อน spec จาก draft และอนุมัติเริ่ม UI slice 2
3. UX & Builder: slice 2 — UI ลูกค้า (list → product → cart → request status) บน module นี้ พร้อม empty/sold-out/hold-expired/error states
