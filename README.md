# TanKin — demo1 buyer/seller prototype

TanKin เป็น interactive prototype แบบ static สำหรับสาธิต buyer/seller flow ด้วยข้อมูล mock; มี local state ใน browser แต่ไม่มี backend/auth จริง ไม่ใช่ production/pilot หรือระบบทำธุรกรรมจริง. การเผยแพร่ demo1 บน Vercel ใช้ข้อมูลสังเคราะห์เท่านั้น.

## สิ่งที่ทำแล้ว

- Core order-flow state machine: `requested → held → arrived → paid` พร้อม cancel, reject, expiry และ no-show
- จอง/คืนสต็อก, ตรวจจำนวนสินค้ารวม, คิดยอดจาก catalog, hold deadline และ history log
- Buyer/seller local role UI: buyer ส่งคำขอ, seller ยืนยันก่อนเริ่ม hold, buyer บันทึกว่ามาถึง, seller ปิดการรับสินค้า/การชำระจำลอง
- กติกา prototype: หนึ่งร้านต่อคำขอ, active order ต่อ buyer = 1, hold 30 นาที และ missed-pickup cooldown 30 นาที; มีปุ่ม `+10 นาที` เร่งเวลา และปุ่มข้าม cooldown สำหรับ demo เท่านั้น
- `localStorage` เก็บ orders/stock/cart/role ใน browser profile เดิมเพื่อให้ refresh แล้วยังอยู่ (ไม่มี sync ข้ามอุปกรณ์)
- Buyer UI + Seller dashboard แบบ SPA พร้อม TH/EN และสถานะหลัก
- แก้ QA-01: สินค้า ID ซ้ำในตะกร้าจะถูกรวมก่อนตรวจสต็อกและจอง
- รายละเอียดการรันและข้อจำกัดอยู่ใน [`work/app/README.md`](work/app/README.md)

## ตรวจแล้ว

- `cd work/app && npm test` — **61/61 tests ผ่านใน working tree ปัจจุบัน**
- `node scripts/qa-01-repro.mjs` — duplicate request เกิน stock ถูกปฏิเสธและไม่เหลือ reservation
- Local browser smoke ที่ 390×844 เดิน buyer request → seller confirm → buyer arrival → seller complete, expiry/cooldown/reload, เร่ง cooldown 30 → 20 นาทีด้วย `+10` และข้ามเพื่อเปิด request ใหม่; นี่ไม่ใช่ independent QA หรือ user testing
- Independent scoped QA ก่อนเพิ่มปุ่มข้าม cooldown รายงาน 58/58 + QA-01 ผ่านและไม่พบ finding ใหม่ใน scope; current working tree หลังเพิ่มปุ่มมี 61/61 tests และ local browser smoke ที่ 390×844 ผ่าน แต่ปุ่มใหม่ยังไม่มี independent retest และยังไม่ใช่ user test/full accessibility audit

## UX findings ที่แก้และ retest แล้ว

- **QA-UI-01:** ข้อความหลังจ่ายเป็นกลาง ไม่อ้างว่าลด food waste
- **QA-UI-02:** ปรับจำนวนแล้ว focus อยู่กับปุ่ม; เมื่อถึงเพดานย้ายไปกลุ่มจำนวน
- **QA-UI-03:** accessible labels สลับไทย/อังกฤษตามภาษา
- **QA-UI-04:** ปุ่มจำนวน 44×44px
- **IR-WALK-01–05:** แก้ขั้นตอน walkthrough, ปุ่มกลับจากผลค้นหาว่าง, focus เมื่อเปลี่ยนหน้า/เมื่อ action ลบ control และไม่แย่ง focus ตอนเปิดหน้าใหม่

## ข้อจำกัด/งานค้าง

- `work/product/slice1-order-flow-decisions.md` ระบุค่า prototype: cap 1 active order, hold 30 นาที และ cooldown 30 นาทีหลัง missed pickup; ยังไม่ใช่ user/shop-validated policy
- มี localStorage persistence เฉพาะ browser profile เดิม แต่ยังไม่มี backend/API, authentication/authorization จริง, หลายผู้ใช้/หลายอุปกรณ์ หรือ real seller account
- ยังไม่มี user validation, ผลลดขยะที่วัดจริง, food-safety certification หรือ legal/PDPA approval
- ยังไม่ได้ทดสอบ screen reader, contrast measurement, 200% font scaling หรือให้เจ้าของภาษาภายนอกตรวจ
- ใช้ mock safety fields เป็นข้อมูลอาหารจริงไม่ได้ และห้ามใช้ demo นี้รับ/ขาย/ส่งมอบอาหารจริง

ผล QA และข้อจำกัดอยู่ใน [`agents/handoffs/`](agents/handoffs/) และ [`work/app/README.md`](work/app/README.md)

## ขอบเขตการเดโม

ใช้ localhost หรือ Vercel static demo URL กับข้อมูลสังเคราะห์เท่านั้น ห้ามใช้ข้อมูล mock กับอาหารจริง ห้ามรับ/ขาย/ส่งมอบอาหารจริง เก็บข้อมูลลูกค้าจริง หรืออ้างว่าเป็นระบบ production/pilot พร้อมใช้

## วิธีรันในเครื่อง

```bash
cd work/app
npm test
node scripts/serve.mjs
```

เปิด `http://localhost:4173/` — อย่าเปิด `index.html` ด้วย `file://` เพราะหน้าใช้ JavaScript modules

## Agent workflow

- กติกากลาง: [`agents/shared-agent-principles.md`](agents/shared-agent-principles.md)
- Workflow ทีม 3 agent: [`agents/agent-team-workflow.md`](agents/agent-team-workflow.md)
- Handoffs: [`agents/handoffs/`](agents/handoffs/)
- งานจริง: [`work/`](work/)
