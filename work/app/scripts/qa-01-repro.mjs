// QA-01 regression repro: duplicate product lines must never over-reserve.
// Run: node scripts/qa-01-repro.mjs   (exit code 1 = defect reproduced)
import { createState, createRequest, shopHold } from '../src/core/order-machine.js';

const state = createState({
  now: 0,
  maxActivePerCustomer: 1,
  shops: { s: { name: 'QA shop', open: true, closesAt: 20 * 3600 * 1000 } },
  products: { p: { shopId: 's', name: 'Bread', price: 10, stock: 2 } },
});

const r = createRequest(state, {
  orderId: 'dup-lines',
  customerId: 'c',
  shopId: 's',
  items: [{ productId: 'p', qty: 2 }, { productId: 'p', qty: 2 }],
  now: 0,
});

console.log('request:', JSON.stringify({
  ok: r.ok,
  error: r.error ?? null,
  lines: r.order?.items ?? null,
  reserved: r.state.products.p.reserved ?? 0,
  available: 2 - (r.state.products.p.reserved ?? 0),
}));

if (r.ok) {
  const h = shopHold(r.state, 'dup-lines', { now: 0 });
  console.log('hold:', JSON.stringify({ ok: h.ok, error: h.error ?? null, status: h.order?.status, reserved: h.state.products.p.reserved }));
  console.error('FAIL: duplicate lines were accepted and over-reserved stock');
  process.exit(1);
}

if (r.error !== 'OUT_OF_STOCK') {
  console.error(`FAIL: expected OUT_OF_STOCK, got ${r.error}`);
  process.exit(1);
}
if ((r.state.products.p.reserved ?? 0) !== 0) {
  console.error('FAIL: rejected request left a reservation behind');
  process.exit(1);
}

console.log('PASS: duplicate lines aggregated (2+2 > stock 2) -> OUT_OF_STOCK, reserved 0');
