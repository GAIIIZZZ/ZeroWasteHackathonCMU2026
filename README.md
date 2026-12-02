# TanKin (ทันกิ๋น) — v2 draft checkpoint

สถานะนี้เป็น **checkpoint สำหรับพัฒนาและสาธิตภายใน** รวม core และ UX/runbook fixes ที่ผ่าน internal QA; ไม่ใช่ stable release, production system หรือ pilot-ready product. ข้อมูลร้าน/สินค้าเป็น mock ทั้งหมด

## สิ่งที่ทำแล้ว

- Core order-flow state machine: `requested → held → arrived → paid` พร้อม cancel, reject, expiry และ no-show
- จอง/คืนสต็อก, ตรวจจำนวนสินค้ารวม, คิดยอดจาก catalog, hold deadline และ history log
- Customer UI แบบ SPA 4 หน้าจอ: รายการ → รายละเอียด → ตะกร้า → สถานะออเดอร์ พร้อม mock merchant controls, TH/EN และ states หลัก
- แก้ QA-01: สินค้า ID ซ้ำในตะกร้าจะถูกรวมก่อนตรวจสต็อกและจอง
- รายละเอียดการรันและข้อจำกัดอยู่ใน [`work/app/README.md`](work/app/README.md)

## ตรวจแล้ว

- `cd work/app && npm test` — **48/48 tests ผ่าน**
- `node scripts/qa-01-repro.mjs` — กรณีจองเกินสต็อกถูกปฏิเสธและไม่มี stock ค้างจอง
- `node scripts/demo-flow.mjs` — flow จำลองเดินจนถึงสถานะจ่ายที่ร้านได้
- Independent QA retest รายงานว่า QA-UI-01–04 และ IR-WALK-01–05 ผ่านใน mock UI ที่ viewport 390×844 แบบมีข้อจำกัด; ไม่มี user test หรือ screen-reader test

## UX findings ที่แก้และ retest แล้ว

- **QA-UI-01:** ข้อความหลังจ่ายเป็นกลาง ไม่อ้างว่าลด food waste
- **QA-UI-02:** ปรับจำนวนแล้ว focus อยู่กับปุ่ม; เมื่อถึงเพดานย้ายไปกลุ่มจำนวน
- **QA-UI-03:** accessible labels สลับไทย/อังกฤษตามภาษา
- **QA-UI-04:** ปุ่มจำนวน 44×44px
- **IR-WALK-01–05:** แก้ขั้นตอน walkthrough, ปุ่มกลับจากผลค้นหาว่าง, focus เมื่อเปลี่ยนหน้า/เมื่อ action ลบ control และไม่แย่ง focus ตอนเปิดหน้าใหม่

## ข้อจำกัด/งานค้าง

- `work/product/slice1-order-flow-decisions.md` ยังเป็น draft; cap 1 ออเดอร์, hold 30 นาที และ no-show แบบไม่มีบทลงโทษเป็น assumptions ไม่ใช่ผล user/shop validation
- ยังไม่มี backend, persistence, authentication, real merchant app, notifications, QR scanner/QR order จริง หรือ payment จริง
- ยังไม่มี user validation, ผลลดขยะที่วัดจริง, food-safety certification หรือ legal/PDPA approval
- ยังไม่ได้ทดสอบ screen reader, contrast measurement, 200% font scaling หรือให้เจ้าของภาษาภายนอกตรวจ
- ใช้ mock safety fields เป็นข้อมูลอาหารจริงไม่ได้ และห้ามใช้ demo นี้รับ/ขาย/ส่งมอบอาหารจริง

ผล QA และข้อจำกัดอยู่ใน [`agents/handoffs/`](agents/handoffs/) และ [`work/app/README.md`](work/app/README.md)

## ขอบเขตการเดโม

ใช้เฉพาะ localhost และข้อมูลสังเคราะห์ภายในทีมเท่านั้น ห้ามใช้ข้อมูล mock กับอาหารจริง ห้ามรับ/ขาย/ส่งมอบอาหารจริง หรืออ้างว่าเป็นระบบ production/pilot พร้อมใช้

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
