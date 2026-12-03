import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STATUS, ERR, createState, available, createRequest, shopHold, shopReject,
  customerCancel, expireHolds, customerArrive, payAtShop, markNoShow,
} from '../src/core/order-machine.js';

const MIN = 60_000;

function base(overrides = {}) {
  return createState({
    now: 0,
    holdMinutes: 30,
    maxActivePerCustomer: 2,
    shops: {
      s1: { name: 'Bake & Bean', open: true, closesAt: 20 * 60 * MIN },
      s2: { name: 'Closed Shop', open: false, closesAt: 20 * 60 * MIN },
    },
    products: {
      p1: { shopId: 's1', name: 'Mixed bread', price: 39, stock: 4 },
      p2: { shopId: 's1', name: 'Croissant box', price: 59, stock: 2 },
      p3: { shopId: 's2', name: 'Cake slice', price: 49, stock: 5 },
    },
    ...overrides,
  });
}

const req = (state, items, extra = {}) =>
  createRequest(state, { orderId: 'o1', customerId: 'c1', shopId: 's1', items, now: 0, ...extra });

test('request reserves stock and prices from the product record', () => {
  const r = req(base(), [{ productId: 'p1', qty: 2 }], { clientTotal: 1 });
  assert.equal(r.ok, true);
  assert.equal(r.state.products.p1.reserved, 2);
  assert.equal(available(r.state, 'p1'), 2);
  assert.equal(r.order.total, 78, 'client total must be ignored');
  assert.equal(r.order.clientTotal, 1);
  assert.equal(r.order.status, STATUS.REQUESTED);
});

test('request after shop cutoff is refused without reserving stock', () => {
  const state = base();
  const r = createRequest(state, {
    orderId: 'late-request',
    customerId: 'c1',
    shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }],
    now: 20 * 60 * MIN,
  });
  assert.equal(r.ok, false);
  assert.equal(r.error, ERR.PICKUP_PASSED);
  assert.equal(r.state.products.p1.reserved ?? 0, 0);
});

test('request fails atomically when any line is short', () => {
  const r = req(base(), [
    { productId: 'p1', qty: 2 },
    { productId: 'p2', qty: 3 }, // only 2 in stock
  ]);
  assert.equal(r.ok, false);
  assert.equal(r.error, ERR.OUT_OF_STOCK);
  assert.equal(r.state.products.p1.reserved ?? 0, 0, 'nothing may be reserved');
});

test('request rejects mixed shops, closed shops, empty cart and bad qty', () => {
  assert.equal(
    req(base(), [{ productId: 'p1', qty: 1 }, { productId: 'p3', qty: 1 }]).error,
    ERR.MULTI_SHOP,
  );
  assert.equal(
    req(base(), [{ productId: 'p3', qty: 1 }], { shopId: 's2' }).error,
    ERR.SHOP_CLOSED,
  );
  assert.equal(req(base(), []).error, ERR.EMPTY_CART);
  assert.equal(req(base(), [{ productId: 'p1', qty: 0 }]).error, ERR.BAD_QUANTITY);
  assert.equal(req(base(), [{ productId: 'p1', qty: 1.5 }]).error, ERR.BAD_QUANTITY);
});

test('per-customer active request cap is enforced', () => {
  let s = base({ maxActivePerCustomer: 1 });
  s = req(s, [{ productId: 'p1', qty: 1 }]).state;
  const r = req(s, [{ productId: 'p2', qty: 1 }], { orderId: 'o2' });
  assert.equal(r.error, ERR.TOO_MANY_ACTIVE);
});

test('cancel on the first order frees the cap', () => {
  let s = req(base({ maxActivePerCustomer: 1 }), [{ productId: 'p1', qty: 2 }]).state;
  s = customerCancel(s, 'o1', { now: 1000 }).state;
  assert.equal(available(s, 'p1'), 4);
  const r = req(s, [{ productId: 'p2', qty: 1 }], { orderId: 'o2' });
  assert.equal(r.ok, true);
});

test('hold sets a deadline bounded by the pickup window, repeat hold is a noop', () => {
  let s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  const h = shopHold(s, 'o1', { now: 5 * MIN });
  assert.equal(h.ok, true);
  assert.equal(h.order.status, STATUS.HELD);
  assert.equal(h.order.holdExpiresAt, 35 * MIN);
  const again = shopHold(h.state, 'o1', { now: 6 * MIN });
  assert.equal(again.ok, true);
  assert.equal(again.noop, true);
  assert.equal(again.order.holdExpiresAt, 35 * MIN, 'retry must not extend the hold');
});

test('hold re-checks physical stock and reports OUT_OF_STOCK without transitioning', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s.products.p1.stock = 1; // sold at the counter in the meantime
  const h = shopHold(s, 'o1', { now: MIN });
  assert.equal(h.ok, false);
  assert.equal(h.error, ERR.OUT_OF_STOCK);
  assert.equal(h.order.status, STATUS.REQUESTED);
});

test('hold fails after the shop pickup window closes', () => {
  const s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  const h = shopHold(s, 'o1', { now: 20 * 60 * MIN });
  assert.equal(h.error, ERR.PICKUP_PASSED);
});

test('shop reject releases stock, no charge is implied', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  const r = shopReject(s, 'o1', { reason: 'out_of_stock', now: MIN });
  assert.equal(r.ok, true);
  assert.equal(r.order.status, STATUS.REJECTED);
  assert.equal(available(r.state, 'p1'), 4);
  assert.equal(r.order.total, 78, 'total is the price, never a charge');
});

test('expireHolds releases only past-deadline holds', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  assert.equal(expireHolds(s, { now: 29 * MIN }).expired.length, 0);
  const e = expireHolds(s, { now: 30 * MIN });
  assert.equal(e.expired.length, 1);
  assert.equal(e.state.orders.o1.status, STATUS.EXPIRED);
  assert.equal(available(e.state, 'p1'), 4);
  assert.equal(e.expired[0].history.at(-1).by, 'system');
});

test('arrive after the deadline fails and closes the order as expired', () => {
  let s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const a = customerArrive(s, 'o1', { now: 30 * MIN });
  assert.equal(a.error, ERR.HOLD_EXPIRED);
  assert.equal(a.state.orders.o1.status, STATUS.EXPIRED);
  assert.equal(available(a.state, 'p1'), 4);
});

test('full happy path: requested -> held -> arrived -> paid converts reserved to sold', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: MIN }).state;
  s = customerArrive(s, 'o1', { now: 10 * MIN }).state;
  assert.equal(s.orders.o1.status, STATUS.ARRIVED);
  const p = payAtShop(s, 'o1', { method: 'cash', now: 12 * MIN });
  assert.equal(p.ok, true);
  assert.equal(p.order.status, STATUS.PAID);
  assert.equal(p.state.products.p1.stock, 2);
  assert.equal(p.state.products.p1.reserved ?? 0, 0);
  assert.equal(p.order.method, 'cash');
  const twice = payAtShop(p.state, 'o1', { now: 13 * MIN });
  assert.equal(twice.error, ERR.INVALID_TRANSITION, 'double pay must be refused');
  assert.equal(twice.state.products.p1.stock, 2, 'and must not move stock again');
});

test('illegal transitions are refused and leave state untouched', () => {
  const s0 = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  for (const [fn, label] of [
    [(st) => payAtShop(st, 'o1', { now: 0 }), 'pay before arrival'],
    [(st) => markNoShow(st, 'o1', { now: 0 }), 'no-show before hold'],
    [(st) => customerArrive(st, 'o1', { now: 0 }), 'arrive before hold'],
  ]) {
    const r = fn(s0);
    assert.equal(r.error, ERR.INVALID_TRANSITION, label);
    assert.deepEqual(r.state, s0, `${label}: state must not change`);
  }
});

test('cancel is allowed while held but not after arrival', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const c = customerCancel(s, 'o1', { now: 5 * MIN });
  assert.equal(c.ok, true);
  assert.equal(available(c.state, 'p1'), 4);

  let s2 = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  s2 = shopHold(s2, 'o1', { now: 0 }).state;
  s2 = customerArrive(s2, 'o1', { now: 1 * MIN }).state;
  assert.equal(customerCancel(s2, 'o1', { now: 2 * MIN }).error, ERR.INVALID_TRANSITION);
});

test('no-show from the shop side releases the reservation', () => {
  let s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const r = markNoShow(s, 'o1', { now: 31 * MIN });
  assert.equal(r.ok, true);
  assert.equal(r.order.status, STATUS.NO_SHOW);
  assert.equal(available(r.state, 'p1'), 4);
});

test('reserved never goes negative even if stock changes underneath', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s.products.p1.stock = 0;
  const r = shopReject(s, 'o1', { reason: 'written_off', now: MIN });
  assert.equal(r.ok, true);
  assert.ok(r.state.products.p1.reserved >= 0);
});

test('every open order can be traced via its history log', () => {
  let s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: MIN }).state;
  s = customerArrive(s, 'o1', { now: 2 * MIN }).state;
  const log = s.orders.o1.history;
  assert.deepEqual(log.map((h) => h.status), ['requested', 'held', 'arrived']);
  assert.deepEqual(log.map((h) => h.by), ['customer', 'shop', 'shop']);
});

// --- regression: QA-01 duplicate product lines ---------------------------------

test('QA-01: duplicate lines are aggregated before stock validation', () => {
  const r = req(base(), [
    { productId: 'p2', qty: 2 },
    { productId: 'p2', qty: 2 },
  ]);
  assert.equal(r.error, ERR.OUT_OF_STOCK, 'stock 2, asking 2+2 via two lines');
  assert.equal(r.state.products.p2.reserved ?? 0, 0, 'no partial reservation');
});

test('QA-01: duplicate lines within stock reserve the summed quantity once', () => {
  const r = req(base(), [
    { productId: 'p1', qty: 1 },
    { productId: 'p2', qty: 1 },
    { productId: 'p1', qty: 2 },
  ]);
  assert.equal(r.ok, true);
  assert.equal(r.order.items.length, 2, 'lines merged per product');
  assert.deepEqual(
    r.order.items.map((l) => [l.productId, l.qty]),
    [['p1', 3], ['p2', 1]],
  );
  assert.equal(r.state.products.p1.reserved, 3);
  assert.equal(r.state.products.p2.reserved, 1);
  assert.equal(r.order.total, 39 * 3 + 59, 'priced from the merged quantity');
  assert.equal(r.order.sourceLineCount, 3, 'original cart line count kept for audit');
});

test('QA-01: duplicate-line order can still be held when stock is real', () => {
  const r = req(base(), [
    { productId: 'p1', qty: 1 },
    { productId: 'p1', qty: 1 },
  ]);
  assert.equal(r.ok, true);
  const h = shopHold(r.state, 'o1', { now: MIN });
  assert.equal(h.ok, true, 'reservation must match physical stock');
  assert.equal(h.order.status, STATUS.HELD);
});

test('QA-01: duplicate lines that sum to a bad quantity are refused', () => {
  const r = req(base(), [
    { productId: 'p1', qty: 1 },
    { productId: 'p1', qty: 0.5 },
  ]);
  assert.equal(r.error, ERR.BAD_QUANTITY);
  assert.equal(r.state.products.p1.reserved ?? 0, 0);
});

test('QA-01: duplicate lines across shops still fail on the first foreign product', () => {
  const r = req(base(), [
    { productId: 'p1', qty: 1 },
    { productId: 'p3', qty: 1 },
    { productId: 'p1', qty: 1 },
  ]);
  assert.equal(r.error, ERR.MULTI_SHOP);
  assert.equal(r.state.products.p1.reserved ?? 0, 0);
});

// --- regression: product decisions (work/product/slice1-order-flow-decisions.md) ---

test('default active-order cap is 1 per customer', () => {
  const s0 = createState({
    shops: { s1: { name: 'Shop', open: true, closesAt: 20 * 60 * MIN } },
    products: { p1: { shopId: 's1', name: 'Bread', price: 39, stock: 10 } },
  });
  assert.equal(s0.maxActivePerCustomer, 1);

  const first = createRequest(s0, {
    orderId: 'a', customerId: 'c1', shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }], now: 0,
  });
  assert.equal(first.ok, true);
  const second = createRequest(first.state, {
    orderId: 'b', customerId: 'c1', shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }], now: 1000,
  });
  assert.equal(second.error, ERR.TOO_MANY_ACTIVE, 'cap 1 must block a second active order');
  assert.equal(second.state.products.p1.reserved, 1, 'refused request reserves nothing');
});

test('no-show is refused before the hold deadline and leaves state untouched', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const early = markNoShow(s, 'o1', { now: 29 * MIN });
  assert.equal(early.ok, false);
  assert.equal(early.error, ERR.HOLD_ACTIVE);
  assert.deepEqual(early.state, s);
  assert.equal(early.state.products.p1.reserved, 2, 'reservation stays while the hold is live');
});

test('no-show is allowed exactly at the deadline and releases once', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const r = markNoShow(s, 'o1', { now: 30 * MIN });
  assert.equal(r.ok, true);
  assert.equal(r.order.status, STATUS.NO_SHOW);
  assert.equal(r.order.closeReason, 'no_show');
  assert.equal(r.state.products.p1.reserved, 0);
  assert.equal(available(r.state, 'p1'), 4);
  const again = markNoShow(r.state, 'o1', { now: 31 * MIN });
  assert.equal(again.error, ERR.INVALID_TRANSITION, 'already closed, no double release');
  assert.equal(again.state.products.p1.reserved, 0);
});

test('an order auto-expired by the tick is not relabelled as no-show', () => {
  let s = req(base(), [{ productId: 'p1', qty: 2 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  s = expireHolds(s, { now: 30 * MIN }).state;
  assert.equal(s.orders.o1.status, STATUS.EXPIRED);
  const r = markNoShow(s, 'o1', { now: 31 * MIN });
  assert.equal(r.error, ERR.INVALID_TRANSITION);
  assert.equal(r.state.orders.o1.status, STATUS.EXPIRED);
  assert.equal(r.state.products.p1.reserved, 0);
});

test('expired hold never yields a no-show history entry', () => {
  let s = req(base(), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  s = expireHolds(s, { now: 30 * MIN }).state;
  markNoShow(s, 'o1', { now: 40 * MIN });
  assert.deepEqual(
    s.orders.o1.history.map((h) => `${h.status}/${h.by}`),
    ['requested/customer', 'held/shop', 'expired/system'],
  );
});

test('late pickup sets a 30-minute cooldown and blocks new requests', () => {
  let s = req(base({ cooldownMinutes: 30 }), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const late = customerArrive(s, 'o1', { now: 30 * MIN + 1 });
  assert.equal(late.error, ERR.HOLD_EXPIRED);
  assert.equal(late.state.orders.o1.status, STATUS.EXPIRED);
  assert.equal(late.state.customerCooldowns.c1, 60 * MIN);
  assert.equal(available(late.state, 'p1'), 4);

  const blocked = createRequest(late.state, {
    orderId: 'o2', customerId: 'c1', shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }], now: 45 * MIN,
  });
  assert.equal(blocked.error, ERR.BUYER_COOLDOWN);
  assert.equal(blocked.retryAt, 60 * MIN);
  assert.equal(blocked.state.products.p1.reserved ?? 0, 0);

  const allowed = createRequest(late.state, {
    orderId: 'o3', customerId: 'c1', shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }], now: 60 * MIN,
  });
  assert.equal(allowed.ok, true, 'buyer may request again exactly when cooldown ends');
});

test('automatic expiry applies the same cooldown without penalizing other buyers', () => {
  let s = req(base({ cooldownMinutes: 30 }), [{ productId: 'p1', qty: 1 }]).state;
  s = shopHold(s, 'o1', { now: 0 }).state;
  const expired = expireHolds(s, { now: 30 * MIN });
  assert.equal(expired.state.customerCooldowns.c1, 60 * MIN);
  const other = createRequest(expired.state, {
    orderId: 'other', customerId: 'c2', shopId: 's1',
    items: [{ productId: 'p1', qty: 1 }], now: 31 * MIN,
  });
  assert.equal(other.ok, true);
});
