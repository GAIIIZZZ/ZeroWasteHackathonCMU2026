// MOCK listings for internal UI development only.
// Every item is synthetic: no real shop, no real food, no real safety data.
// `safety` fields intentionally show the "unknown" state allowed by QA's
// minimum-disclosure list; they are placeholders, not a safety claim.
export const MOCK_CATALOG = [
  {
    id: 'p1', shopId: 's1', emoji: '🥖', price: 39, fullPrice: 79, stock: 4,
    name: { th: 'ขนมปังรวม 4 ชิ้น', en: 'Mixed bread, 4 pcs' },
    note: { th: 'อบเช้านี้ ขายไม่หมด', en: 'Baked this morning, unsold' },
    safety: {
      packed: { th: 'ตัวอย่าง: วันนี้ 07:30', en: 'Sample: today 07:30' },
      consumeBy: { th: 'ตัวอย่าง: วันนี้ 20:00', en: 'Sample: today 20:00' },
      storage: { th: 'ตัวอย่าง: อุณหภูมิห้อง', en: 'Sample: ambient' },
      allergens: 'unknown',
    },
  },
  {
    id: 'p2', shopId: 's1', emoji: '🥐', price: 59, fullPrice: 120, stock: 2,
    name: { th: 'กล่องครัวซองต์ 3 ชิ้น', en: 'Croissant box, 3 pcs' },
    note: { th: 'อบใหม่เมื่อเช้า', en: 'Fresh from this morning' },
    safety: {
      packed: { th: 'ตัวอย่าง: วันนี้ 08:00', en: 'Sample: today 08:00' },
      consumeBy: { th: 'ตัวอย่าง: พรุ่งนี้ 09:00', en: 'Sample: tomorrow 09:00' },
      storage: { th: 'ตัวอย่าง: อุณหภูมิห้อง', en: 'Sample: ambient' },
      allergens: { th: 'ตัวอย่าง: มีกลูเตน นม', en: 'Sample: contains gluten, milk' },
    },
  },
  {
    id: 'p3', shopId: 's1', emoji: '🍰', price: 45, fullPrice: 95, stock: 1,
    name: { th: 'เค้กส้มชิ้นใหญ่', en: 'Large orange cake slice' },
    note: { th: 'เหลือชิ้นสุดท้าย', en: 'Last slice' },
    safety: {
      packed: { th: 'ตัวอย่าง: วันนี้ 09:00', en: 'Sample: today 09:00' },
      consumeBy: { th: 'ตัวอย่าง: วันนี้ 18:00', en: 'Sample: today 18:00' },
      storage: { th: 'ตัวอย่าง: แช่เย็น', en: 'Sample: chilled' },
      allergens: 'unknown',
    },
  },
  {
    id: 'p4', shopId: 's2', emoji: '🍱', price: 65, fullPrice: 130, stock: 3,
    name: { th: 'ข้าวกล่องผัดไทย', en: 'Pad Thai lunch box' },
    note: { th: 'ทำเสร็จ 11:00 ขายไม่หมด', en: 'Cooked 11:00, unsold' },
    safety: {
      packed: { th: 'ตัวอย่าง: วันนี้ 11:00', en: 'Sample: today 11:00' },
      consumeBy: { th: 'ตัวอย่าง: วันนี้ 16:00', en: 'Sample: today 16:00' },
      storage: { th: 'ตัวอย่าง: แช่เย็น', en: 'Sample: chilled' },
      allergens: { th: 'ตัวอย่าง: มีถั่วลิสง ไข่', en: 'Sample: contains peanut, egg' },
    },
  },
];

export const MOCK_SHOPS = {
  s1: { name: { th: 'ร้านเบเกอรี่ตัวอย่าง', en: 'Sample Bakery' }, open: true, closesAt: 20 * 3600 * 1000 },
  s2: { name: { th: 'ร้านข้าวกล่องตัวอย่าง', en: 'Sample Lunch Shop' }, open: true, closesAt: 18 * 3600 * 1000 },
};

export const catalogById = Object.fromEntries(MOCK_CATALOG.map((p) => [p.id, p]));
