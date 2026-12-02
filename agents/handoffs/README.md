# Agent handoffs

ใช้โฟลเดอร์นี้สำหรับเอกสารส่งต่องานระหว่าง agent เท่านั้น เช่น ร่างแผน ข้อค้นพบ คำถาม review และผลวิเคราะห์ที่ยังรอรับรอง

- Handoff ไม่ใช่ source of truth และไม่ใช่ไฟล์ส่ง hackathon
- ห้ามเก็บ secret, credential, OTP, สำเนาบัตร หรือข้อมูลส่วนบุคคลจริง
- ทุก handoff ต้องมี owner, acceptance criteria, attempts และ next owner; ห้ามส่งงานวนกลับโดยไม่มีรายการแก้เฉพาะเจาะจง
- ถ้าติด blocker หรือชนเพดาน retry ให้บันทึกผลและหยุด ไม่เปิด handoff ใหม่เพื่อเลี่ยงเพดาน
- ห้ามเขียนทับ handoff เดิม ให้สร้างไฟล์ใหม่และอ้างถึงงานก่อนหน้า
- งานที่ตรวจและอนุมัติแล้วจึง promote ไปที่ `work/`

ดูบทบาทและ workflow ทีม 3 agent ที่ `../agent-team-workflow.md`