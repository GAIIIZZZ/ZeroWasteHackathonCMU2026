# Handoff: IR-WALK-04 — focus หลัง action ที่ลบ control (branch `pond`)

- Stage / Task: Stage 3 Build, follow-up 2 บน internal walkthrough
- Owner: UX & Builder
- Status: needs-review — แก้แล้ว, tests + browser re-check ผ่าน, รอ QA ตรวจซ้ำ
- Acceptance criteria: IR-WALK-04 ใน `agents/handoffs/stage-4-qa-risk-walkthrough-retest-2026-12-03.md`
- Attempts / changed approach: 1 รอบ; ไม่แตะ route-change logic เดิม (IR-WALK-03) แต่เพิ่ม fallback เมื่อ route ไม่เปลี่ยนและ control เดิมหาย
- Next owner: QA & Risk (rerun IR-WALK-04 reproduction + suite)

## สาเหตุ
`restoreFocus()` ค้นหา control เดิมจาก `data-act`/`data-v` ถ้าไม่เจอจะเงียบ ๆ ปล่อยให้ focus ตกไป `<body>`
กรณีที่เจอ: `clearSearch` (ปุ่มลบตัวเองหลังล้างคำค้น) และ `simHold`/`simArrive`/`simPay` (แผงจำลอง re-render จนปุ่มเดิมหาย) — route ไม่เปลี่ยน (`home:` / `order:<id>` เดิม) จึงไม่เข้า branch ของ IR-WALK-03

## สิ่งที่แก้
- `restoreFocus()` คืนค่า `true/false` ว่าได้ย้าย focus จริงหรือไม่
- `render()`: ถ้า route ไม่เปลี่ยนและ `restoreFocus()` คืน `false` → โฟกัส `#view-title` ของหน้าปัจจุบัน (preventScroll)
- ไม่แตะ logic กรณี route เปลี่ยน และไม่แตะกรณี control ยังอยู่ (เช่นปุ่มจำนวน)

ไฟล์: `work/app/src/ui/app.js`, `work/app/test/ui-copy.test.js`, `work/app/README.md`
ไม่แตะ core / store / catalog / runbook; ยังอยู่ branch `pond`; ไม่ commit/push/deploy

## หลักฐาน
```
$ cd work/app && npm test
ℹ tests 47  ℹ pass 47  ℹ fail 0     (เพิ่ม guard 1 ตัวสำหรับ IR-WALK-04)
```
Browser re-check (Chromium 390×844, localhost, mock):
| กรณี | ผล |
|---|---|
| ค้นหา `zz` → focus ปุ่มล้าง → Enter | กลับมา 4 การ์ด, `document.activeElement.id = view-title` (ไม่ใช่ BODY) |
| ส่งคำขอ → focus ปุ่ม "ร้านกดยืนยันกันของ" → Enter | สถานะเปลี่ยนเป็น held, focus = `view-title`, heading ใหม่ "ร้านกันของไว้ให้แล้ว" |
| เปิดการ์ดด้วย Enter (IR-WALK-03 เดิม) | focus = `view-title` ของหน้า detail |
| ปุ่มจำนวน (QA-UI-02 เดิม) | จำนวน 0→1 และ focus ยังอยู่ "เพิ่มจำนวน" |
| console | `window.__errs = []` |

## ข้อจำกัด
- ยังไม่มี screen reader / contrast tool / font scaling / user test; หลักฐานคือ DOM + คีย์บอร์ดจริงผ่าน CDP
- หลัง action ที่ลบ control focus จะไปที่ heading ไม่ใช่ control ถัดไปโดยเฉพาะ — เป็นทางเลือกที่คาดเดาได้และประกาศบริบทให้ screen reader

## ขั้นตอนถัดไป
1. QA รัน `npm test` (ต้อง 47/47) และ reproduction เดิมของ IR-WALK-04 ทั้งสองกรณี
2. ตรวจว่า IR-WALK-01–03 และ QA-UI-01–04 ยังผ่าน
3. ถ้าผ่าน: คงขอบเขต walkthrough ภายในตาม `work/product/slice2-internal-demo-scope.md` ต่อไป
