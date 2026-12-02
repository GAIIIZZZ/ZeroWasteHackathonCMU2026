# TanKin Agent Workflow

เอกสารนี้กำหนด workflow ของ TanKin ที่มี agent ใช้งานจริง 3 ตัว ไฟล์ `agents/shared-agent-principles.md` และ soul ของแต่ละบทบาทเป็น source of truth ของคำสั่งประจำ bot หากฝังข้อความเหล่านั้นไว้ใน bot แล้ว ไม่ต้องอ่านซ้ำทุก task; เมื่อแก้ไฟล์ให้ซิงก์คำสั่งใน bot ให้ตรงกัน ให้อ่าน/ใช้ workflow นี้เมื่อเริ่มมอบหมายงาน หาก workflow ยังไม่ได้ฝังไว้ใน bot ผู้ใช้เป็นเจ้าของผลิตภัณฑ์และผู้อนุมัติการตัดสินใจสำคัญ

## ไฟล์ soul เฉพาะบทบาท

- Product & Evidence Agent: `agents/product-evidence/soul.md`
- UX & Builder Agent: `agents/ux-builder/soul.md`
- Independent QA & Risk Agent: `agents/qa-risk/soul.md`

## 1. เป้าหมายและขอบเขต

เป้าหมายคือพัฒนา TanKin จาก prototype สาธิตไปสู่ MVP ที่ทดสอบสมมติฐานหลักได้ โดยไม่กล่าวอ้างเกินสิ่งที่มีหลักฐาน

สถานะตั้งต้นจาก repo นี้:
- มี HTML prototype, wireframe, QR และเอกสาร hackathon
- prototype สาธิต flow ได้ แต่ข้อมูลและธุรกรรมเป็นตัวอย่าง ไม่ใช่ระบบ marketplace ที่เชื่อม backend/payment จริง
- ไฟล์เดิมใน `รวม Hackalarp ล่าสุด/` เป็น snapshot/deliverables เดิม ให้ถือเป็น baseline และห้ามย้ายหรือลบทิ้งโดยไม่ได้รับอนุมัติ

## 2. Agent ที่ใช้งานจริง (3 ตัว)

### 1) Product & Evidence Agent
Soul: `agents/product-evidence/soul.md`
- คุม scope, backlog, acceptance criteria, decision log และเอกสารหลัก
- ตรวจแหล่งอ้างอิง/สมมติฐาน ทำ claim → evidence → limitation
- เตรียมเครื่องมือวิจัยได้ แต่ใช้ผลจากผู้ใช้จริงเฉพาะที่มนุษย์เก็บมาให้ ห้ามแต่งหลักฐาน
- เป็น coordinator มอบหมายงานให้ 2 agent อื่นได้ แต่ห้ามสร้าง agent ซ้อน

### 2) UX & Builder Agent
Soul: `agents/ux-builder/soul.md`
- ออกแบบ flow และสร้างฟีเจอร์ที่ Product & Evidence Agent/ผู้ใช้อนุมัติ
- ทำทีละ vertical slice ใช้ test-first workflow และส่ง code/tests ให้ตรวจอิสระ
- แยก `implemented`, `simulated` และ `planned`; ไม่ต่อระบบเงินจริงหรือ deploy production เอง

### 3) Independent QA & Risk Agent
Soul: `agents/qa-risk/soul.md`
- ทดสอบงานของ UX & Builder Agent โดยอิสระเทียบ acceptance criteria
- ตรวจความเสี่ยงอาหาร ความเป็นส่วนตัว และความสมเหตุสมผลของตัวชี้วัด impact
- รายงาน pass/fail/blocked จากผลที่รันจริง ไม่แก้เกณฑ์ให้ผู้สร้างผ่าน

## 3. Workflow และ gates

### Stage 0 — Audit
Product & Evidence Agent ตรวจ repo, prototype, deploy และเอกสาร บันทึก source of truth, ข้อขัดแย้ง, สถานะฟีเจอร์ และสิ่งที่ยังไม่ทราบ

**Gate:** มีรายการงานที่จัดลำดับและเกณฑ์รับงานชัดเจน

### Stage 1 — Evidence / Discovery
Product & Evidence Agent ตรวจแหล่งข้อมูลและเตรียมวิธีเก็บหลักฐาน มนุษย์เป็นผู้สัมภาษณ์/ทดสอบกับผู้ใช้ ถ้ายังไม่มีผู้ใช้ ให้เรียกงานว่า desk research หรือ internal review เท่านั้น

**Gate:** ไม่มี claim ว่า user-validated หากไม่มีข้อมูลจากผู้ใช้จริง

### Stage 2 — Scope / UX
Product & Evidence Agent เลือกสมมติฐานและล็อก scope; UX & Builder ออกแบบ flow; ทั้งคู่ระบุ acceptance criteria ก่อนเริ่มเขียนโค้ด ส่วนความเสี่ยงส่งให้ QA & Risk ตรวจ

**Gate:** MVP เน้น flow แกนหลัก เช่น ดูรายการ → Request → ร้านกันของ → รับสินค้าที่ร้าน ฟีเจอร์อื่นที่ไม่จำเป็นให้พักไว้

### Stage 3 — Build
UX & Builder ทำทีละ vertical slice ใช้ TDD และเก็บงานที่ผ่านอนุมัติใน `work/`

**Gate:** test ที่เกี่ยวข้องผ่าน, error states ถูกพิจารณา และไม่มี secret/ข้อมูลส่วนบุคคลจริงใน repo

### Stage 4 — Independent QA / Risk
QA & Risk ทดสอบ implementation และตรวจความเสี่ยง/impact โดยไม่เป็นผู้เขียนงานชิ้นเดียวกัน

**Gate:** blocker ต้องปิดหรือระบุชัดใน known limitations/release notes ก่อนเสนอปล่อยงาน

### Stage 5 — Demo / Release decision
Product & Evidence สรุปสิ่งที่ทำจริงและหลักฐาน; ผู้ใช้อนุมัติ deployment, การติดต่อภายนอก, การเก็บข้อมูลจริง, payment หรือ pilot ก่อนดำเนินการ

**Gate:** ระบุ demo/staging/production/pilot ให้ชัด ห้ามใช้ `pilot-ready` หากยังไม่ผ่านการตรวจและอนุมัติ

## 4. แยก handoff กับงานจริง

### `agents/handoffs/` — งานส่งต่อระหว่าง agent
- ใช้เก็บแผน ร่าง วิเคราะห์ ผล review และคำถามที่ส่งให้ agent อื่น
- เป็นพื้นที่ประสานงาน ไม่ใช่ source of truth และไม่ใช่เอกสารส่ง hackathon
- ห้ามใส่ secret, credential, OTP, บัตรประชาชน หรือข้อมูลส่วนบุคคลจริง
- รูปแบบชื่อแนะนำ: `<stage>-<task>-<agent>-<date>.md` เช่น `stage-2-mvp-scope-product-2026-12-03.md`
- ห้ามเขียนทับ handoff ของบทบาทอื่น; สร้าง handoff ใหม่แล้วอ้างถึงไฟล์เดิม

### `work/` — งานจริงที่ผ่านการตัดสินใจแล้ว
- ใช้เก็บ canonical spec, source code, tests, evidence ที่ได้รับอนุญาต, QA results และ deliverables ที่ทีมอนุมัติ
- ทำ subfolder ตามงานเมื่อจำเป็น เช่น `work/product/`, `work/research/`, `work/app/`, `work/qa/`, `work/evidence/`, `work/deliverables/`
- งานใน `work/` ที่ยังไม่ผ่าน review ต้องติดสถานะ `draft` ชัดเจน; ห้ามส่งออกหรือเผยแพร่โดยถือว่า approved อัตโนมัติ
- ไฟล์เดิมใน `รวม Hackalarp ล่าสุด/` ไม่ถูกย้ายมา/ทับด้วยงานใหม่จนกว่าผู้ใช้จะสั่ง

### Promote handoff → work
1. Agent ส่ง handoff พร้อมหลักฐาน/สมมติฐาน/ข้อจำกัด
2. Product & Evidence ตรวจ scope และความสอดคล้อง
3. QA & Risk ตรวจตามประเภทงาน
4. Product & Evidence สรุปสิ่งที่ผ่านลง `work/` โดยคง handoff เดิมไว้
5. ขอผู้ใช้อนุมัติเรื่อง scope ใหญ่, side effect ภายนอก, privacy, payment, food safety หรือ release

## 5. รูปแบบ handoff ที่ต้องมี

```md
# Handoff: <ชื่อเรื่อง>
- Stage / Task:
- Owner: Product & Evidence | UX & Builder | QA & Risk
- Status: draft | needs-review | blocked | accepted
- Acceptance criteria:
- Attempts / changed approach:
- Next owner:

## เป้าหมาย
## Inputs and sources
## สิ่งที่ทำจริง
## ผลลัพธ์ / ไฟล์ที่แตะ
## หลักฐานและผลทดสอบ
## สมมติฐาน / สิ่งที่ยังไม่ยืนยัน
## ความเสี่ยง / blocker
## ขั้นตอนถัดไป
```

## 6. Definition of Done

งานหนึ่งชิ้นเสร็จเมื่อ:
- ตรงกับ acceptance criteria ที่อนุมัติแล้ว
- ไฟล์อยู่ใน folder ที่ถูกต้อง และไม่มีข้อมูลลับ/ข้อมูลส่วนบุคคลจริง
- ระบุแหล่งข้อมูล สมมติฐาน และสถานะการทำงานตรงตามจริง
- ถ้าเป็นโค้ด มีผล test/lint/build ที่รันจริง; ถ้าไม่มี test ให้บอกเหตุผลและข้อจำกัด
- งานที่ต้อง review ผ่าน Independent QA & Risk ตามความเสี่ยง
- มี handoff สรุปสิ่งที่เปลี่ยน สิ่งที่ยังไม่ทำ และผู้รับช่วงต่อ

## 7. Anti-loop / stop policy

ทุก task ที่ส่งต่อ ต้องกำหนด owner คนเดียว, ผลส่งมอบ, acceptance criteria และเพดานการลองซ้ำก่อนเริ่ม หากยังไม่มี ให้ Product & Evidence กำหนดก่อนมอบหมาย

- **ลองซ้ำเครื่องมือ/วิธีเดิมได้ไม่เกิน 2 ครั้งรวมครั้งแรก** ถ้าครั้งถัดไปใช้ input/วิธีเดิมและได้ผลเดิม ให้หยุดทันที; retry ต้องระบุว่าเปลี่ยนอะไรหรือได้หลักฐานใหม่อะไร
- **แก้ตาม review ได้ไม่เกิน 2 รอบ** หากรอบที่ 2 ยังไม่ผ่าน ให้ตั้งสถานะ `blocked` พร้อมแนบ error/test/evidence และส่งให้ Product & Evidence หรือผู้ใช้ตัดสินใจ ห้ามวนแก้ไม่สิ้นสุด
- **handoff ตีกลับได้หนึ่งรอบ** ผู้รับส่งรายการแก้ที่เฉพาะเจาะจงกลับเจ้าของงานได้หนึ่งครั้ง; ถ้ายังเห็นต่าง ให้ Product & Evidence สรุปทางเลือกหรือยกระดับผู้ใช้ ห้ามส่งวนระหว่าง agent
- **ติด blocker แล้วหยุด** เช่น ขาดข้อมูล/สิทธิ์/อนุมัติ ต้องใช้ข้อมูลส่วนบุคคลจริง มีความเสี่ยงกฎหมาย หรือบริการภายนอกไม่พร้อม ให้ระบุสิ่งที่ขาดและคำถามที่ต้องตัดสินใจ ห้ามเดาหรือเรียกเครื่องมือซ้ำโดยไม่มีเหตุผลใหม่
- **ผ่านเกณฑ์แล้วปิดงาน** เมื่อ acceptance criteria และ checks ผ่าน ให้บันทึกผลและหยุด; งาน polish/feature request ใหม่ต้องเปิด task ใหม่
- **ไม่สร้าง agent ซ้อนต่อเอง** มีเพียง Product & Evidence Agent ที่มอบหมายงานระหว่าง 3 agent ได้ และห้ามมอบหมายซ้ำเพื่อเลี่ยงเพดาน retry

รูปแบบ blocker:

```md
- Status: blocked
- Attempts: <จำนวนครั้งและวิธีที่ลอง>
- Evidence: <ผลลัพธ์/error ที่ตรวจได้>
- Missing decision/input: <สิ่งที่ต้องการ>
- Options: <ทางเลือกถัดไป 1–3 ข้อ>
- Recommended next step: <ข้อเสนอ>
```