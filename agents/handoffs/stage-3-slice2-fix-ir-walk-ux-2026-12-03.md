# Handoff: Internal walkthrough follow-up — IR-WALK-01–03 (branch `pond`)

- Stage / Task: Stage 3 Build, bounded follow-up on slice-2 internal walkthrough
- Owner: UX & Builder
- Status: needs-review — แก้ครบ 3 ข้อ, tests + browser re-check ผ่าน, รอ QA ตรวจซ้ำ
- Acceptance criteria: findings ใน `agents/handoffs/stage-4-qa-risk-internal-walkthrough-2026-12-03.md`; ขอบเขตตาม `work/product/slice2-internal-demo-scope.md` (internal, localhost, mock only)
- Attempts / changed approach: 1 รอบ — ข้อ 1 แก้ที่ runbook (setup ที่ขาด), ข้อ 2 เพิ่ม control ที่มีอยู่แล้วใน i18n (`browse`), ข้อ 3 เพิ่ม route-change focus ที่ระดับ `render()`
- Next owner: QA & Risk (rerun runbook end-to-end) → Product & Evidence (คงขอบเขต demo เดิม)

## ไฟล์ที่แตะ
- `work/app/WALKTHROUGH.md` — แก้ขั้น 1, 3, 11, 12
- `work/app/src/ui/app.js` — ปุ่ม `clearSearch`, `#view-title` focus, route focus
- `work/app/test/ui-copy.test.js` — +2 tests (46 ทั้งหมด)
- `work/app/README.md` — อัปเดตตัวเลข tests + สถานะ IR-WALK
- ไม่แตะ core / store / catalog; ยังอยู่ branch `pond`, ไม่ commit/push/deploy

## สิ่งที่ทำ

### IR-WALK-01 — ขั้น 11 ไม่มี setup ออเดอร์ active
เดิมขั้น 1–10 จบด้วยการจ่ายเงิน (terminal) จึงไม่มี active order ให้ทดสอบ cap
ตอนนี้ขั้น 11 ระบุลำดับคลิกครบ: **สร้างออเดอร์ A (ส่งคำขอ ไม่ต้องกันของ) → กลับหน้าแรก → สินค้า B → ส่งคำขอ** แล้วจึงเห็น error เพดาน
ขั้น 12 แยกเป็น cross-shop หลังยกเลิก และระบุสินค้าร้านที่สองให้ชัด ("ข้าวกล่องผัดไทย")

### IR-WALK-02 — "ปุ่มกลับ" ใน runbook ไม่มีจริง
เลือกทาง "เพิ่ม control" เพราะข้อความใน empty state เขียนว่า "ลองคำอื่น หรือดูรายการทั้งหมด" แต่ไม่มีทางกดจริง
- เพิ่ม `<button data-act="clearSearch">` ใช้ข้อความ `browse` ที่มีอยู่แล้วทั้ง TH/EN ("ดูรายการสินค้า" / "Browse listings")
- handler `clearSearch` ล้างค่าแล้ว re-render
- runbook อัปเดตให้ตรงกับสิ่งที่เห็น

### IR-WALK-03 — เปิดสินค้าด้วยคีย์บอร์ดแล้ว focus ตกไป BODY
- ทุกหน้าจอมี heading `id="view-title" tabindex="-1"` (list / product / cart / order ปกติ / order terminal = 5 จุด)
- `render()` เทียบ route (`view` + `orderId`): ถ้าเปลี่ยนหน้า จะย้าย focus ไป heading ของหน้าใหม่แทนการพยายามคืน focus ไปยัง element ที่หายไปแล้ว
- render ครั้งแรก (เปิดหน้าเว็บ) **ไม่** แย่ง focus
- การอัปเดตจำนวน/ภาษา/สถานะ ยังใช้ `restoreFocus` เดิม (focus อยู่กับปุ่ม)

## หลักฐานและผลทดสอบ
```
$ cd work/app && npm test
ℹ tests 46  ℹ pass 46  ℹ fail 0
```
Browser re-check (Chromium, 390×844, localhost, mock):
| ตรวจ | ผล |
|---|---|
| เปิดหน้าเว็บครั้งแรก | focus เริ่มที่ BODY (ไม่ถูกแย่ง) |
| ค้นหา `zz` → empty state | มีปุ่ม "ดูรายการสินค้า", กดแล้วกลับมา 4 การ์ด |
| Enter บนการ์ดสินค้า | เปิด detail และ `document.activeElement` = `view-title` (H2) |
| Tab 1 ครั้งจาก heading (qty = 0) | ไปที่ปุ่ม "เพิ่มจำนวน" (ปุ่ม − ถูกข้ามเพราะ disabled) |
| Enter บนปุ่ม + | จำนวน 0→1, focus ยังอยู่ "เพิ่มจำนวน" |
| กลับหน้าแรก | focus = `view-title` (hero) |
| ขั้น 11 ตาม runbook ใหม่ | ได้ error เพดาน, ของยังอยู่ในตะกร้า 1 บรรทัด |
| ยกเลิก → เพิ่ม p4 (อีกร้าน) | error ตะกร้าข้ามร้าน, badge คงเดิม = 2 |
| console | `window.__errs = []` ตลอด |

## สมมติฐาน / ข้อจำกัด
- ยังไม่มี screen reader จริง / contrast measurement / 200% font scaling / user test — ที่ทำคือ DOM + คีย์บอร์ดผ่าน CDP + screenshot
- route focus ใช้ `id="view-title"` จุดเดียวต่อหน้า; หน้าจอใหม่ในอนาคตต้องใส่ id นี้ (มี test นับจำนวน 5 จุด ช่วยจับลืม)
- ปุ่ม `clearSearch` เป็นการเพิ่ม control ใหม่เล็กน้อย ไม่ใช่ฟีเจอร์ใหม่ และไม่เปลี่ยน flow

## ความเสี่ยง / blocker
- ไม่มี blocker; ขอบเขตยังเป็น mock-only/localhost ตาม scope doc
- การแก้ของผมเองไม่ใช่การรับรอง — ต้องให้ QA รัน runbook ซ้ำ

## ขั้นตอนถัดไป
```bash
cd work/app && npm test        # ต้อง 46/46
node scripts/serve.mjs         # http://localhost:4173/
```
1. เดิน `WALKTHROUGH.md` ขั้น 1–12 ตามลำดับจริง โดยไม่ต้อง setup เพิ่มเอง
2. ยืนยัน IR-WALK-01 (ขั้น 11 ทำได้ทันที), 02 (ปุ่มใน empty state), 03 (Enter เปิดการ์ด → focus อยู่ heading; Tab 1 ครั้งถึงปุ่ม +)
3. ตรวจว่า QA-UI-01–04 และ regression เดิม (cap/cross-shop/expiry/sold-out/EN) ยังผ่าน
