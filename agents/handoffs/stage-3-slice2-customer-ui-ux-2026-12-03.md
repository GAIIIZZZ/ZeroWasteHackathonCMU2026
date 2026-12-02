# Handoff: Slice 2 — customer UI on mock listings

- Stage / Task: Stage 3 Build, slice 2 (customer UI)
- Owner: UX & Builder
- Status: needs-review (draft) — internal UI only, mock data
- Acceptance criteria: ไม่มี AC ที่ล็อกสำหรับ UI; อ้างอิงพฤติกรรมจาก `work/product/slice1-order-flow-decisions.md` และ QA retest `agents/handoffs/stage-4-qa-risk-slice1-retest-2026-12-03.md`
- Attempts / changed approach: 1 รอบ — ทำ store layer + tests ก่อน แล้วจึงต่อ DOM (ไม่อ้างว่าเป็น TDD เต็มรูปแบบ เพราะ UI rendering ไม่มี test อัตโนมัติ)
- Next owner: QA & Risk (ตรวจ UI/state/ข้อความ + a11y เบื้องต้น), Product & Evidence (ตัดสินว่า UI นี้ใช้ demo ภายในได้แค่ไหน)

## เป้าหมาย
ทำให้ flow หลักจาก prototype กลับมาใช้ได้บน core ที่ผ่านการทดสอบแล้ว โดยไม่ใส่ข้อมูลจริงหรืออ้างว่าอาหารปลอดภัย

## สิ่งที่ทำจริง
- `work/app/index.html`, `styles.css`, `src/ui/app.js` — SPA ไม่มี build step/dependency
  - 4 หน้าจอ: list (ค้นหา) → product detail → cart → order status
  - state ครบ: empty cart, sold-out, no-search-results, ตะกร้าข้ามร้าน, cap 1 ออเดอร์, hold หมดอายุ, cancel, paid
  - countdown hold + ปุ่ม "+10 นาที" (เร่งเวลาเพื่อสาธิต expiry)
  - ไทย/อังกฤษทั้งแอป + error message สองภาษา
  - แผง "จำลองร้าน (demo)" ติดป้ายว่าไม่ใช่ระบบจริง
  - mock banner ติดทุกหน้า; หน้าสินค้ามีช่องความปลอดภัยตัวอย่าง 4 ช่อง (รวม allergen = "ไม่ทราบ")
- `work/app/src/app/store.js` — cart/session layer + error mapping (ไม่มี persistence)
- `work/app/src/app/catalog.js` — 4 mock listings, 2 ร้าน, stock 4/2/1/3
- `work/app/scripts/serve.mjs` — static server zero-dependency (port 4173)
- core: เพิ่ม `pickupCode()` 4 หลัก (UI ต้องแสดงรหัสให้ร้าน) — เป็นการเพิ่ม field ไม่เปลี่ยน transition
- `work/app/README.md` — อัปเดตสถานะ implemented/planned/ข้อจำกัด
- ไม่แตะ snapshot ใน `รวม Hackalarp ล่าสุด/`

## หลักฐานและผลทดสอบ
```
$ npm test
ℹ tests 40  ℹ pass 40  ℹ fail 0

$ node scripts/qa-01-repro.mjs
PASS: duplicate lines aggregated (2+2 > stock 2) -> OUT_OF_STOCK, reserved 0
```
ตรวจ UI ด้วยเบราว์เซอร์จริงที่ 390×844 (mock data) แล้วกดผ่าน flow ด้วยมือ:
- list → product → add → cart → request → sim hold → sim arrive → sim pay → restart **ผ่าน**
- hold countdown เริ่ม 30:00, ปุ่ม +10 นาที 3 ครั้ง → สถานะ `expired` + alert "เลยเวลารับแล้ว ร้านคืนของให้คนอื่น" + รหัสหายไป **ผ่าน**
- p3 (stock 1) ซื้อจนหมด → การ์ดเป็น `soldout`, ปุ่ม disabled, ป้าย "หมดแล้ว" **ผ่าน**
- ออเดอร์ที่ยัง active แล้วขอใบที่ 2 → alert เพดาน 1 ใบ และตะกร้ายังอยู่ **ผ่าน**
- เพิ่มสินค้าคนละร้านในตะกร้าเดียว → alert ข้ามร้าน, จำนวนในตะกร้าไม่เปลี่ยน **ผ่าน**
- สลับ EN/TH ทั้งหน้า list/order และข้อความ mock banner **ผ่าน**
- console error ระหว่างทดสอบ: ไม่มี (`window.__errs = []`)

## สมมติฐาน / สิ่งที่ยังไม่ยืนยัน
- ยังไม่มี **user test** ใด ๆ — ทั้งหมดเป็นการกดเองด้วย mock data
- ยังไม่ทดสอบ concurrency และไม่มี persistence; refresh แล้ว state หาย (ออกแบบให้เป็น demo)
- ข้อความ UI ทั้งไทย/อังกฤษยังไม่ผ่านการ review ด้านภาษา/น้ำเสียง โดยคนอื่น
- ยังไม่ทดสอบ screen reader จริง; ทำแค่ semantic/aria พื้นฐาน (aria-live, label, focus ring, target ≥44px)
- การเลือกสี/ฟอนต์ยังไม่ผ่านการตรวจ contrast ด้วยเครื่องมือ (ประเมินด้วยตา + screenshot)

## ความเสี่ยง / blocker
- **ไม่ใช่ blocker ทางโค้ด** แต่มีข้อจำกัดที่ต้องคงไว้: ทุก listing เป็น mock, แผงร้านเป็นปุ่มจำลอง, ไม่มี backend/payment/QR จริง
- UI ยังไม่แสดง field ความปลอดภัยแบบ "บังคับกรอก" — เป็นเพียงการแสดงผลข้อมูลตัวอย่าง; ก่อนเดโมอาหารจริงต้องมีข้อมูลที่ผู้รับผิดชอบยืนยันและมี mock/real แยกกัน
- ถ้า QA เห็นว่าข้อความ "ร้านอาจปฏิเสธได้ถ้าของไม่พอ" หรือการให้ลูกค้ายกเลิกได้จนถึงก่อนถึงร้าน สื่อผิดจาก decision ต้องแก้ที่ copy ไม่ใช่ logic

## ขั้นตอนถัดไป
1. `@qa-risk` ตรวจ UI slice 2: กด flow ตามรายการข้างบน (หรือรัน `node scripts/serve.mjs`), ตรวจ empty/sold-out/expired/cap, ข้อความไทย–อังกฤษ, และ a11y เบื้องต้น — รายงานเป็น pass/fail/blocked
2. `@product-evidence` ตัดสินว่า UI นี้ใช้สาธิตภายในได้หรือไม่ และต้องการ copy/ขั้นตอนไหนเพิ่ม
3. หลัง review: พิจารณา persistence + merchant view จริงเป็น slice ถัดไป (ยังต้องมี AC และอนุมัติก่อน)
