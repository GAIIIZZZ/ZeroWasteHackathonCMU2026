// Runnable end-to-end trace of the core flow on demo data (no network, no real customers).
import {
  createState, available, createRequest, shopHold, customerArrive, payAtShop, customerCancel, expireHolds,
} from '../src/core/order-machine.js';

const MIN = 60_000;
const th = (s) => console.log(s);

let s = createState({
  now: 0,
  holdMinutes: 30,
  shops: { s1: { name: 'Bake & Bean (demo)', open: true, closesAt: 20 * 60 * MIN } },
  products: {
    p1: { shopId: 's1', name: 'ขนมปังรวม 4 ชิ้น', price: 39, stock: 4 },
    p2: { shopId: 's1', name: 'กล่องครัวซองต์', price: 59, stock: 2 },
  },
});

th(`เริ่ม: p1 เหลือ ${available(s, 'p1')} / p2 เหลือ ${available(s, 'p2')}`);

let r = createRequest(s, {
  orderId: 'FD-1001', customerId: 'demo-customer', shopId: 's1',
  items: [{ productId: 'p1', qty: 2 }], now: 0, clientTotal: 1,
});
th(`Request: ${r.ok ? `ok #${r.order.id} ยอด ฿${r.order.total} (client ส่งมา ฿${r.order.clientTotal} ถูกเพิกเฉย)` : r.error}`);
th(`  หลัง request p1 ว่าง ${available(r.state, 'p1')} (จองไว้ 2)`);
s = r.state;

r = shopHold(s, 'FD-1001', { now: 5 * MIN });
th(`Shop กันของ: ${r.ok ? `${r.order.status}, รับได้ถึงนาทีที่ ${(r.order.holdExpiresAt / MIN).toFixed(0)} (hold 30 นาทีจากนาทีที่ 5)` : r.error}`);
s = r.state;

r = customerArrive(s, 'FD-1001', { now: 12 * MIN });
th(`ลูกค้าถึงร้าน (สแกน): ${r.ok ? r.order.status : r.error}`);
s = r.state;

r = payAtShop(s, 'FD-1001', { method: 'cash', now: 14 * MIN });
th(`จ่ายที่ร้าน: ${r.ok ? r.order.status : r.error}; p1 คงเหลือ ${r.state.products.p1.stock}, จองค้าง ${r.state.products.p1.reserved}`);

// Second order: hold then let the deadline pass.
s = createRequest(r.state, {
  orderId: 'FD-1002', customerId: 'demo-other', shopId: 's1',
  items: [{ productId: 'p2', qty: 1 }], now: 15 * MIN,
}).state;
s = shopHold(s, 'FD-1002', { now: 16 * MIN }).state;
r = expireHolds(s, { now: 47 * MIN });
th(`เลยกำหนดรับ: ${r.expired.map((o) => o.id).join(', ') || 'ไม่มี'} → คืนสต็อก p2 ว่าง ${available(r.state, 'p2')}`);

// Third order: customer cancels while held.
s = createRequest(r.state, {
  orderId: 'FD-1003', customerId: 'demo-third', shopId: 's1',
  items: [{ productId: 'p1', qty: 1 }], now: 50 * MIN,
}).state;
s = shopHold(s, 'FD-1003', { now: 51 * MIN }).state;
const c = customerCancel(s, 'FD-1003', { now: 52 * MIN });
th(`ลูกค้ายกเลิก: ${c.ok ? c.order.status : c.error}; p1 ว่าง ${available(c.state, 'p1')}`);

th('\nประวัติ FD-1001: ' + s.orders['FD-1001'].history.map((h) => `${h.status}/${h.by}`).join(' → '));
