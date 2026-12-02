# TanKin (ทันกิ๋น) — v1 draft checkpoint

สถานะนี้เป็น **checkpoint สำหรับพัฒนาและสาธิตภายใน** ไม่ใช่ stable release, production system หรือ pilot-ready product. ข้อมูลร้าน/สินค้าเป็น mock ทั้งหมด

## สิ่งที่ทำแล้ว

- Core order-flow state machine: `requested → held → arrived → paid` พร้อม cancel, reject, expiry และ no-show
- จอง/คืนสต็อก, ตรวจจำนวนสินค้ารวม, คิดยอดจาก catalog, hold deadline และ history log
- Customer UI แบบ SPA 4 หน้าจอ: รายการ → รายละเอียด → ตะกร้า → สถานะออเดอร์ พร้อม mock merchant controls, TH/EN และ states หลัก
- แก้ QA-01: สินค้า ID ซ้ำในตะกร้าจะถูกรวมก่อนตรวจสต็อกและจอง
- รายละเอียดการรันและข้อจำกัดอยู่ใน [`work/app/README.md`](work/app/README.md)

## ตรวจแล้ว

- `cd work/app && npm test` — 40 tests ผ่าน
- `node scripts/qa-01-repro.mjs` — กรณีจองเกินสต็อกถูกปฏิเสธและไม่มี stock ค้างจอง
- `node scripts/demo-flow.mjs` — flow จำลองเดินจนถึงสถานะจ่ายที่ร้านได้
- QA ภายในรายงานว่า UI ผ่าน mock-flow review ที่ viewport 390×844 แต่ยังมีข้อบกพร่องด้านข้อความและ accessibility ด้านล่าง; ไม่มี user test

## จุดบกพร่อง/งานค้าง

1. **QA-UI-01 — ข้อความอ้างผลกระทบเกินหลักฐาน:** หน้าจอหลังจ่ายบอกว่าช่วยลด food waste ทั้งที่ยังไม่มีข้อมูลพิสูจน์ ควรเปลี่ยนเป็นข้อความกลางก่อนนำเสนอภายนอก
2. **QA-UI-02 — keyboard focus หาย:** ปรับจำนวนแล้ว UI re-render และ focus กลับไปที่ body
3. **QA-UI-03 — accessible labels ยังเป็นอังกฤษในภาษาไทย:** quantity controls และ language toggle
4. **QA-UI-04 — ปุ่มจำนวนเล็ก:** 40×40px ต่ำกว่าเป้าหมาย 44×44px ที่ระบุไว้
5. `work/product/slice1-order-flow-decisions.md` ยังเป็น draft; cap 1 ออเดอร์, hold 30 นาที และ no-show แบบไม่มีบทลงโทษเป็น assumptions ไม่ใช่ผล user/shop validation

รายละเอียด reproduction และผล QA อยู่ใน [`agents/handoffs/`](agents/handoffs/); ให้แก้ QA-UI-01–04 แล้วทดสอบซ้ำก่อนเรียก UI ว่าพร้อมสาธิตต่อคนนอก

## ยังไม่มี / ห้ามอ้างว่ามี

- Backend, persistence, authentication, real merchant app, notifications, QR scanner/QR order จริง หรือ payment จริง
- การทดสอบกับลูกค้าหรือร้านค้า, user validation, ผลลดขยะที่วัดจริง, food-safety certification หรือ legal/PDPA approval
- ห้ามใช้ mock safety fields เป็นข้อมูลอาหารจริง และห้ามใช้ demo นี้รับ/ขาย/ส่งมอบอาหารจริง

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
