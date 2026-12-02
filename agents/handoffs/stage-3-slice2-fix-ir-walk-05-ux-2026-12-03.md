# Handoff: IR-WALK-05 — fresh load ต้องไม่แย่ง focus (branch `pond`)

- Stage / Task: Stage 3 Build, follow-up 3 (ตัดสิน + แก้ IR-WALK-05)
- Owner: UX & Builder
- Status: needs-review — แก้แล้ว, 48/48 tests, browser re-check ผ่าน, รอ QA ตรวจซ้ำ
- Acceptance criteria: IR-WALK-05 ใน `agents/handoffs/stage-4-qa-risk-ir-walk-04-retest-2026-12-03.md`
- Attempts / changed approach: 1 รอบ — เลือก **กัน fallback** ไม่ใช่แก้ข้อกำหนด เพราะ handoff เดิมระบุไว้ชัดว่า initial render ไม่ควรแย่ง focus และพฤติกรรมที่ถูกต้องคือปล่อยให้เบราว์เซอร์จัดการเอง
- Next owner: QA & Risk (rerun IR-WALK-05 + IR-WALK-04 + suite)

## การตัดสิน
คงข้อกำหนดเดิม: **fresh load ไม่ย้าย focus** — fallback ของ IR-WALK-04 มีไว้สำหรับ "ผู้ใช้มี focus อยู่แล้วแต่ control หาย" ไม่ใช่สำหรับการโหลดหน้าแรก

## สาเหตุ
`else if (!restoreFocus(focusKey))` ทำงานเมื่อ `focusKey === null` ด้วย (initial render, หรือผู้ใช้คลิกด้วยเมาส์แล้ว focus อยู่ที่ `<body>`)
`restoreFocus(null)` คืน `false` → fallback ไปโฟกัส `#view-title` ทุกครั้งที่โหลดหน้า

## สิ่งที่แก้
- เปลี่ยนเงื่อนไขเป็น `else if (focusKey && !restoreFocus(focusKey))` — fallback ทำงานเฉพาะเมื่อ **มี** control ที่เคย focus
- route-change branch (IR-WALK-03) ไม่เปลี่ยน; การอัปเดตจำนวน (QA-UI-02) ไม่เปลี่ยน
- เพิ่ม test `IR-WALK-05` กันการถอยหลัง

ไฟล์: `work/app/src/ui/app.js`, `work/app/test/ui-copy.test.js`, `work/app/README.md`
ไม่แตะ core/store/catalog/runbook; branch `pond`; ไม่ commit/push/deploy

## หลักฐาน
```
$ cd work/app && npm test
ℹ tests 48  ℹ pass 48  ℹ fail 0     (เพิ่ม guard 1 ตัว)
```
Browser re-check (Chromium 390×844, localhost, mock):
| กรณี | ผล |
|---|---|
| fresh load | `document.activeElement` = **BODY** (ไม่แย่ง focus) |
| clear-search ด้วย Enter (IR-WALK-04) | 4 การ์ด, focus = `view-title` |
| Enter เปิดการ์ดสินค้า (IR-WALK-03) | focus = `view-title` ของ detail |
| ปุ่มจำนวน (QA-UI-02) | จำนวนเพิ่ม, focus ยังอยู่ "เพิ่มจำนวน" |
| simHold ด้วย Enter (IR-WALK-04) | สถานะ held, focus = `view-title` |
| console | `window.__errs = []` |

## ข้อจำกัด / สิ่งที่ยังไม่ยืนยัน
- ยังไม่มี screen reader, contrast tool, font scaling 200% หรือ user test
- พฤติกรรมเมื่อผู้ใช้คลิกด้วยเมาส์แล้ว action ลบ control: focus ยังอยู่ที่ `<body>` (ไม่ fallback) — ตั้งใจ เพราะไม่มี focus ที่จะรักษา; ถ้าต้องการให้ keyboard-less ผู้ใช้ได้ประโยชน์ด้วย ต้องเปิดเป็น finding ใหม่ ไม่ใช่แก้เงียบ ๆ

## ขั้นตอนถัดไป
1. QA: `npm test` (ต้อง 48/48) + ตรวจ fresh load focus = BODY + reproduction IR-WALK-04 ยังผ่าน
2. ตรวจว่า IR-WALK-01–03 และ QA-UI-01–04 ไม่ถอย
3. คงขอบเขต walkthrough ภายในตาม `work/product/slice2-internal-demo-scope.md`
