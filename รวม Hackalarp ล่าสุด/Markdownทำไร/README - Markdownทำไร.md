# รวม Hackalarp ล่าสุด: TanKin (ทันกิ๋น)


อัปเดต 3 ธ.ค. 2569 01:00 · CMU Zero Waste Hackathon 2026 · Challenge C03 · ส่งภายใน 3 ธ.ค. 2569 12:00

## ลิงก์ต้นแบบ (สาธารณะ)

- หน้าหลัก: https://tankin.vercel.app
- App (ลูกค้า + ร้านค้า, TH/EN): https://tankin.vercel.app/app/
- Web App นักท่องเที่ยว (EN/中文/TH): https://tankin.vercel.app/tourist/

## ในโฟลเดอร์นี้มีอะไร

| โฟลเดอร์ | ไฟล์ | ใช้ทำอะไร |
|---|---|---|
| 1 เว็บ Prototype | TanKin_App.html | แอปฉบับเต็ม เปิดในเบราว์เซอร์ได้เลย สลับฝั่งลูกค้า/ร้านค้าได้ |
| 1 เว็บ Prototype | TanKin_Tourist_WebApp.html | Web App นักท่องเที่ยว เปิดจาก QR โรงแรม/ทัวร์/สติกเกอร์ร้าน |
| 2 QR | TanKin_QR_main.png | ⭐ ใช้ใส่ช่อง Prototype link (หน้าแรกมีปุ่มไปทั้ง 2 อัน) |
| 2 QR | TanKin_QR_app.png, TanKin_QR_tourist.png | QR ตรงไปแต่ละเว็บ |
| 3 Wireframe | Wireframe_TanKin_v2.png / .svg | Wireframe 39 หน้า (ส่วนรวม / ลูกค้า / ร้านค้า) |
| 4 Text สำหรับใส่ฟอร์ม | 1 Challenge Identification, 2 Prototype Profile | ข้อความล่าสุด แบ่ง section ไว้คัดลอกไปวางในฟอร์ม |
| Markdownทำไร | ไฟล์ .md ของเอกสารทั้ง 2 + ไฟล์นี้ | เวอร์ชัน Markdown อ่านง่าย มีหัวข้อ |

## วิธีลองต้นแบบ (สำหรับกรรมการ)

1. เลือกสินค้า → ใส่ตะกร้า (1 ร้านต่อ 1 ออเดอร์) → กด **Request** (ยังไม่ต้องจ่าย)
2. กดปุ่ม "▶ จำลอง" ให้ร้านกด "กันของแล้ว" → ลูกค้าเห็น QR + รหัส 4 หลัก
3. "▶ จำลอง: ร้านสแกน QR" → ตรวจของแล้วจ่าย (PromptPay / บัตร / Alipay+ / เงินสด)
4. ได้ตรา (Achievement) และแสตมป์ TanKin Stamps
5. สลับไปฝั่ง "ร้านค้า" ที่แถบบนสุด เพื่อดูคำขอ, สแกน, สินค้า, แดชบอร์ด

## หมายเหตุ

- ข้อมูลร้านและสินค้าในเดโมเป็นข้อมูลสมมติ
- ไม่มีระบบแต้ม ไม่มีลดราคาอัตโนมัติ ไม่มีการวัดเป็น กก. ในแอป
