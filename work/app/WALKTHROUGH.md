# Internal mock walkthrough — runbook

ขอบเขต: ตาม `work/product/slice2-internal-demo-scope.md` — **internal, localhost, mock-only**
ไม่ใช่ user test, food-safety review, accessibility sign-off หรือหลักฐานผลกระทบ

## 1. ก่อนเริ่ม (2 นาที)

```bash
cd work/app
npm test            # ต้องได้ 61/61 ก่อน walkthrough ภายใน
node scripts/serve.mjs
# เปิด http://localhost:4173/ (แนะนำ DevTools device: 390 × 844)
```

Pre-flight checklist
- [ ] เห็นแบนเนอร์ "ข้อมูลตัวอย่าง (mock)" ทุกหน้า
- [ ] branch `pond`, demo1 commit; Vercel deployment is the explicitly approved static mock demo only (no unrelated deploy/push)
- [ ] ใช้ข้อมูลสังเคราะห์เท่านั้น — ห้ามใส่ข้อมูลผู้ซื้อหรืออาหารจริง
- [ ] ปิดเซิร์ฟเวอร์เมื่อจบ (`Ctrl+C`) — อย่าทิ้ง process ค้าง

## 2. เส้นทาง walkthrough (~8 นาที)

| # | ทำ | สิ่งที่ควรเห็น | จุดที่ควรพูด |
|---|---|---|---|
| 1 | หน้า role gate: เลือก “ผู้ซื้อ” | buyer home พร้อมรายการ mock | role นี้เป็นบัญชีจำลองใน browser ไม่ใช่ login จริง |
| 2 | เปิดสินค้า, เพิ่มลงตะกร้า, ส่งคำขอ | order status เป็น “รอร้านยืนยัน”; ยังไม่มี pickup action | เลือกสินค้าได้ร้านเดียว; ยังไม่ตัดเงิน |
| 3 | กด “เปลี่ยนบทบาท” → เลือกร้านเบเกอรี่ตัวอย่าง | seller dashboard เห็นคำขอใหม่และปุ่มยืนยัน/ปฏิเสธ | ร้านต้องยืนยันก่อน buyer จะไปขั้นตอนไปรับ |
| 4 | seller กด “ยืนยันออเดอร์” แล้วเปลี่ยนกลับ buyer | สถานะ “ร้านกันของ”, pickup code และ hold countdown 30 นาที | stock ถูก reserve ใน state ตัวอย่างของ browser |
| 5 | buyer กด “ฉันมาถึงร้านแล้ว”; สลับ seller | seller เห็น “ลูกค้ามาถึงแล้ว” และปุ่มปิดการรับสินค้า | เป็นการกดจำลอง ไม่ได้ยืนยันตำแหน่งจริง |
| 6 | seller กด “ปิดการรับสินค้า” แล้วเปลี่ยนกลับ buyer | receipt ขอบคุณ; order เป็น `paid` | การรับของ/ชำระเป็น simulation ไม่มี charge |
| 7 | รีเซ็ต demo ที่ role gate; ทำ request → seller confirm → buyer; กด `+10 นาที` สามครั้ง | order `expired`, reservation คืน, buyer เห็นพักคำขอ 30 นาทีและมีปุ่ม “ข้ามเวลาพัก (เดโม)” | เวลาถูกเร่งเพื่อสาธิต; shortcut ข้าม cooldown เป็น demo-only ไม่เปลี่ยนนโยบาย 30 นาที |
| 8 | ตรวจว่าคำขอใหม่ยังถูกปิด; กด `+10 นาที (เร่งเวลา)` หนึ่งครั้งให้พักเหลือ 20 นาที แล้วกด “ข้ามเวลาพัก (เดโม)” และเริ่มออเดอร์ใหม่ | countdown ลด 30 → 20 นาทีเมื่อเร่งเวลา; หลังข้าม cooldown ปุ่ม request ใช้ได้ทันที; refresh แล้วยังไม่กลับมาติด cooldown | ทั้งสองปุ่มเป็น demo-only shortcut ไม่เปลี่ยนนโยบายพัก 30 นาที |
| 9 | เปลี่ยนภาษา TH/EN และดู inventory seller | labels เปลี่ยนภาษา; seller stock controls ปรับเฉพาะ mock stock | ไม่มี sync ข้ามอุปกรณ์หรือหลายคนพร้อมกัน |

ถ้าต้องการเริ่มเส้นทางใหม่: กด “เปลี่ยนบทบาท” กลับ role gate → “ล้างข้อมูลเดโม” → ยืนยัน การล้างลบ state ตัวอย่างใน localStorage ของ browser นี้เท่านั้น

## 3. พูด / ไม่พูด

| พูดได้ | ห้ามพูด |
|---|---|
| “interactive prototype ภายใน มี buyer/seller role และกฎออเดอร์ใน browser” | “มีบัญชีผู้ใช้/ระบบ login จริง” หรือ “marketplace ใช้งานได้จริง” |
| “state เก็บใน localStorage ของ browser profile นี้” | “ข้อมูล sync ข้ามเครื่อง/มี backend” หรือ “จองได้ปลอดภัยพร้อมกันหลายคน” |
| “ร้านต้องยืนยันก่อน buyer จะไปต่อ; รับของและชำระเป็น simulation” | “รองรับ PromptPay/บัตร” หรือ “รับเงินจริง” |
| “ชุดทดสอบและ local smoke ผ่านใน working tree” | “ผ่าน user testing” / “ผ่าน independent QA ของ role system” / “ผ่าน accessibility audit” |
| “ช่องความปลอดภัยเป็น placeholders ยังไม่ผ่านผู้รับผิดชอบ” | “อาหารปลอดภัย” / “ถูกกฎหมาย” |
| “ออเดอร์ยังไม่ใช่น้ำหนักขยะที่ลดได้” | “ลดขยะได้ X กิโลกรัม” |

## 4. เก็บ feedback

บันทึกเป็น internal review (ไม่ใช่ user validation) โดยระบุ: หน้าจอ/ขั้นที่พบ, สิ่งที่คาด, สิ่งที่เกิด, ระดับ (blocker / ควรแก้ / ไอเดีย)
ถ้าเป็นบั๊ก ให้แนบ viewport, ภาษา, และลำดับคลิก — ส่งเข้า handoff ใหม่ ไม่แก้ handoff เดิมของคนอื่น

## 5. หยุดทันทีเมื่อ

- มีการแชร์ Vercel URL ไปยังผู้ชมอื่นนอกกลุ่มที่เจ้าของเดโมตั้งใจ
- มีข้อเสนอให้ใช้อาหารจริง เก็บข้อมูลจริง หรือทดลองกับข้อมูล/ผู้ใช้จริง
- มีการขอเชื่อม payment/OTP, backend, custom domain หรือ deploy เพิ่มนอกเหนือจาก demo1 ที่อนุมัติแล้ว

ในกรณีเหล่านี้ ให้หยุดและขออนุมัติจากเจ้าของผลิตภัณฑ์ก่อน
