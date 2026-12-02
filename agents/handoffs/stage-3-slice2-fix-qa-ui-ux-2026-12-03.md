# Handoff: Slice 2 — fix QA-UI-01–04 (branch `pond`)

- Stage / Task: Stage 3 Build, fix round 1 on slice 2 UI
- Owner: UX & Builder
- Status: needs-review — แก้ครบ 4 จุด, tests + browser re-check ผ่าน, รอ QA ตรวจซ้ำอิสระ
- Acceptance criteria: QA findings ใน `agents/handoffs/stage-4-qa-risk-slice2-customer-ui-2026-12-03.md` (QA-UI-01…04) — ไม่มี slice-2 AC ที่ lock
- Attempts / changed approach: 1 รอบ; แยก copy/a11y strings ออกเป็น module เพื่อให้มี regression test แทนการเช็กด้วยตา
- Next owner: QA & Risk (rerun 4 จุด + suite) → Product & Evidence (ตัดสินขอบเขต demo ภายใน)

## ขอบเขตที่แตะ (เฉพาะ 4 จุดตามคำสั่ง)
ไฟล์ที่เปลี่ยน: `work/app/src/ui/app.js`, `work/app/styles.css`, `work/app/README.md`, เพิ่ม `work/app/src/ui/copy.js` + `work/app/test/ui-copy.test.js`
**ไม่แตะ** core (`src/core/order-machine.js`), store, catalog, snapshot ใน `รวม Hackalarp ล่าสุด/`
Branch: `pond` (working tree, ยังไม่ commit/push — ตามคำสั่งห้าม push)

## สิ่งที่ทำ

### QA-UI-01 — paid state อ้างลดขยะเกินหลักฐาน
- เปลี่ยนเป็น `ขอบคุณที่มารับสินค้า` / `Thanks for picking up your order.`
- ย้ายข้อความไป `PAID_COPY` ใน `src/ui/copy.js` และเพิ่ม test ที่ fail ถ้ามีคำว่า ขยะ/waste/carbon/CO2 หรือข้อความเดิมกลับมา
- title คงเดิม (`รับของเรียบร้อย` / `Picked up — all done`) — เป็นการบอกสถานะ ไม่ใช่ causal claim

### QA-UI-02 — focus หายหลังอัปเดตจำนวน
- `render()` จำ control ที่ focus อยู่ (`id` หรือ `data-act`+`data-v`) แล้วคืน focus หลัง `innerHTML` ถูกเขียนใหม่
- input ค้นหา: คืน focus + caret ไปท้ายข้อความ (ลบโค้ด refocus แบบ manual เดิมออก ใช้ทางเดียวกัน)
- ถ้าปุ่มที่ focus กลายเป็น disabled (ถึงเพดานสต็อก) จะย้าย focus ไปที่กลุ่ม `.qty` (`role=group tabindex=-1`) แทนการตกไป `<body>`

### QA-UI-03 — accessible name ไม่แปลภาษา
- เพิ่ม `A11Y` ใน `src/ui/copy.js`: `qtyGroup/dec/inc/lang` ทั้ง TH/EN
- ใช้กับ product detail, cart line steppers และปุ่มสลับภาษา
- test ตรวจว่าทั้งสองภาษามีครบ ไม่ว่าง และไทยไม่ fallback เป็นอังกฤษ + ตรวจว่า app.js ไม่มี `aria-label="quantity|decrease|increase"` แบบ hardcode

### QA-UI-04 — ปุ่ม 44px
- `.qty button` 40×40 → **44×44** CSS px
- ตรวจภาพที่ 390×844: ปุ่ม/product detail และแถวตะกร้าไม่ล้น ไม่ตัดชื่อสินค้า

## หลักฐานและผลทดสอบ
```
$ cd work/app && npm test
ℹ tests 44  ℹ pass 44  ℹ fail 0        (เดิม 40 + UI copy/a11y guard 4)
```
Browser re-check (Chromium, viewport 390×844, mock data):
| ตรวจ | ผล |
|---|---|
| aria-label ไทย | lang = `เปลี่ยนภาษา`, group = `จำนวน`, ปุ่ม = `ลดจำนวน` / `เพิ่มจำนวน` |
| ปุ่มแตะ | ทั้งสองปุ่มวัดได้ `[44,44]` |
| คีย์บอร์ด Enter บนปุ่ม + | จำนวน 1→2, focus ยังอยู่ที่ `เพิ่มจำนวน` |
| ถึงเพดาน (4/4) | ปุ่ม + disabled, focus ย้ายไปที่ `role=group` (ไม่ตกไป BODY) |
| paid TH | `รับของเรียบร้อย` / `ขอบคุณที่มารับสินค้า` |
| paid EN | `Picked up — all done` / `Thanks for picking up your order.` |
| console | `window.__errs = []` ตลอดการกด |

## สมมติฐาน / สิ่งที่ยังไม่ยืนยัน
- ยังไม่มี **screen reader** จริง, contrast measurement, หรือ user test — ที่ทำคือ DOM/aria + screenshot เท่านั้น
- focus restore ทำงานกับ control ที่มี `id` หรือ `data-act`; control อื่นในอนาคตต้องเพิ่ม key
- ข้อความไทย/อังกฤษยังไม่ผ่าน native review
- การวัด 44px เป็น CSS px ที่ viewport 390 — ยังไม่ทดสอบ font scaling 200%

## ความเสี่ยง / blocker
- ไม่มี blocker; ข้อจำกัดเดิมยังอยู่: mock ทั้งหมด, ไม่มี backend/persistence/payment/QR จริง, แผงร้านเป็นปุ่มจำลอง
- ห้ามตีความ handoff นี้เป็นการรับรองผ่าน — การตรวจของผมเองไม่ใช่ gate

## ขั้นตอนถัดไป (สำหรับ QA)
```bash
cd work/app
npm test                    # ต้องได้ 44/44
node scripts/serve.mjs      # http://localhost:4173/
```
1. เปิด product detail → Tab ไปปุ่ม + → กด Enter 2 ครั้ง → เช็ก focus ยังอยู่ที่ปุ่มเดิม และจำนวนเพิ่ม
2. เปิด DevTools accessibility: ตรวจชื่อกลุ่ม/ปุ่มเป็นไทยเมื่อ lang = TH, อังกฤษเมื่อ EN
3. วัด bounding box ของ `.qty button` → ต้อง ≥44×44
4. เดินจนถึง paid ทั้ง TH/EN → ต้องไม่มีข้อความอ้างลดขยะ
5. ตรวจว่า 4 จุดนี้ไม่ทำให้ flow เดิม (cap, cross-shop, expiry, sold-out) เสีย
