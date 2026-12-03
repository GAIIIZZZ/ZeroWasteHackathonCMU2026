import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createStore, addToCart, cartSummary, placeRequest, currentOrder, simulateHold,
  simulateArrive, simulatePay, cancelOrder, refresh, acknowledgeOrder, listProducts,
  messageFor, ERR_CART_SHOP_CONFLICT, STATUS, ERR,
} from '../src/app/store.js';
import * as storeApi from '../src/app/store.js';

const MIN = 60_000;

test('mock catalog is labelled synthetic and includes an unknown-allergen state', async () => {
  const { MOCK_CATALOG } = await import('../src/app/catalog.js');
  assert.ok(MOCK_CATALOG.length > 0);
  for (const p of MOCK_CATALOG) {
    assert.equal(p.safety !== undefined, true, `${p.id} needs safety placeholders`);
  }
  assert.ok(MOCK_CATALOG.some((p) => p.safety.allergens === 'unknown'));
});

test('addToCart clamps to available stock and merges repeated adds', () => {
  const s = createStore();
  assert.equal(addToCart(s, 'p3', 1).qty, 1);
  const again = addToCart(s, 'p3', 5); // only 1 in stock
  assert.equal(again.qty, 1);
  assert.equal(cartSummary(s).count, 1);
  assert.equal(cartSummary(s).total, 45);
});

test('cart refuses mixing shops and keeps the original cart intact', () => {
  const s = createStore();
  addToCart(s, 'p1', 2);
  const r = addToCart(s, 'p4', 1);
  assert.equal(r.error, ERR_CART_SHOP_CONFLICT);
  assert.equal(cartSummary(s).count, 2);
  assert.equal(s.cart.shopId, 's1');
  assert.equal(messageFor(ERR_CART_SHOP_CONFLICT, 'en').includes('another shop'), true);
});

test('sold-out product cannot be added', () => {
  const s = createStore();
  s.world.products.p3.stock = 0;
  assert.equal(addToCart(s, 'p3', 1).error, ERR.OUT_OF_STOCK);
  assert.equal(listProducts(s).find((p) => p.id === 'p3').soldOut, true);
});

test('placing a request reserves stock, clears the cart and opens the order view', () => {
  const s = createStore();
  addToCart(s, 'p2', 2);
  const r = placeRequest(s, 0);
  assert.equal(r.ok, true);
  assert.equal(r.order.total, 118);
  assert.equal(s.world.products.p2.reserved, 2);
  assert.equal(r.order.items[0].qty, 2);
  assert.equal(cartSummary(s).count, 0);
  assert.equal(s.view, 'order');
  assert.equal(currentOrder(s).status, STATUS.REQUESTED);
});

test('empty cart cannot be requested and shows a translatable message', () => {
  const s = createStore();
  const r = placeRequest(s, 0);
  assert.equal(r.ok, false);
  assert.equal(messageFor(r.error, 'th').length > 0, true);
  assert.equal(messageFor(r.error, 'en').length > 0, true);
});

test('a second active request is blocked by the cap of 1', () => {
  const s = createStore();
  addToCart(s, 'p1', 1);
  assert.equal(placeRequest(s, 0).ok, true);
  addToCart(s, 'p2', 1);
  const second = placeRequest(s, 0);
  assert.equal(second.ok, false);
  assert.equal(second.error, ERR.TOO_MANY_ACTIVE);
  assert.equal(cartSummary(s).count, 1, 'failed request keeps the cart for retry');
});

test('full simulated journey: hold, arrive, pay', () => {
  const s = createStore();
  addToCart(s, 'p1', 2);
  placeRequest(s, 0);

  const h = simulateHold(s, 5 * MIN);
  assert.equal(h.ok, true);
  assert.equal(currentOrder(s).status, STATUS.HELD);
  assert.equal(currentOrder(s).holdExpiresAt, 35 * MIN);

  assert.equal(simulateArrive(s, 10 * MIN).ok, true);
  assert.equal(simulatePay(s, 12 * MIN, 'cash').ok, true);
  assert.equal(currentOrder(s).status, STATUS.PAID);
  assert.equal(s.world.products.p1.stock, 2);
  assert.equal(s.world.products.p1.reserved, 0);
});

test('cancel before arrival releases stock and clears the current order', () => {
  const s = createStore();
  addToCart(s, 'p1', 2);
  placeRequest(s, 0);
  simulateHold(s, MIN);
  assert.equal(cancelOrder(s, 2 * MIN).ok, true);
  assert.equal(s.orderId, null);
  assert.equal(s.world.products.p1.reserved, 0);
  assert.equal(addToCart(s, 'p1', 2).ok, true);
});

test('refresh expires a stale hold and the UI can acknowledge it', () => {
  const s = createStore();
  addToCart(s, 'p1', 1);
  placeRequest(s, 0);
  simulateHold(s, 0);
  const r = refresh(s, 30 * MIN);
  assert.equal(r.currentExpired, true);
  assert.equal(currentOrder(s).status, STATUS.EXPIRED);
  assert.equal(s.world.products.p1.reserved, 0);
  acknowledgeOrder(s);
  assert.equal(s.orderId, null);
  assert.equal(s.view, 'home');
  assert.equal(listProducts(s).find((p) => p.id === 'p1').available, 4);
});

test('arrival after the deadline is refused and reported as expired', () => {
  const s = createStore();
  addToCart(s, 'p1', 1);
  placeRequest(s, 0);
  simulateHold(s, 0);
  const a = simulateArrive(s, 31 * MIN);
  assert.equal(a.ok, false);
  assert.equal(a.error, ERR.HOLD_EXPIRED);
  assert.equal(currentOrder(s).status, STATUS.EXPIRED);
  assert.equal(s.world.products.p1.reserved, 0);
});

test('countdown helper inputs are present: status + holdExpiresAt', () => {
  const s = createStore();
  addToCart(s, 'p1', 1);
  placeRequest(s, 0);
  simulateHold(s, 3 * MIN);
  const o = currentOrder(s);
  assert.equal(o.status, STATUS.HELD);
  assert.equal(o.holdExpiresAt - 5 * MIN, 28 * MIN);
});

test('order carries a stable 4-digit pickup code for the shop', () => {
  const s = createStore();
  addToCart(s, 'p1', 1);
  const r = placeRequest(s, 0);
  assert.match(r.order.code, /^\d{4}$/);
  assert.equal(r.order.code, s.world.orders[r.order.id].code);
});

test('buyer request waits for seller confirmation before pickup is allowed', () => {
  const s = createStore();
  assert.equal(storeApi.demoLogin(s, 'buyer').ok, true);
  addToCart(s, 'p1', 1);
  const request = placeRequest(s, 0);
  assert.equal(request.order.status, STATUS.REQUESTED);

  storeApi.demoLogin(s, 'seller', 's1');
  assert.equal(storeApi.sellerOrders(s, 's1')[0].status, STATUS.REQUESTED);
  storeApi.demoLogin(s, 'buyer');
  const tooEarly = storeApi.buyerMarkArrived(s, MIN);
  assert.equal(tooEarly.error, ERR.INVALID_TRANSITION, 'pickup cannot happen before seller hold');

  storeApi.demoLogin(s, 'seller', 's1');
  assert.equal(storeApi.sellerConfirmOrder(s, 's1', request.order.id, MIN).ok, true);
  assert.equal(s.world.orders[request.order.id].status, STATUS.HELD);
  assert.equal(s.world.orders[request.order.id].holdExpiresAt, 31 * MIN);
  storeApi.demoLogin(s, 'buyer');
  assert.equal(storeApi.buyerMarkArrived(s, 2 * MIN).ok, true);
  assert.equal(s.world.orders[request.order.id].history.at(-1).by, 'customer');
  storeApi.demoLogin(s, 'seller', 's1');
  assert.equal(storeApi.sellerCompletePickup(s, 's1', request.order.id, 3 * MIN).ok, true);
  assert.equal(s.world.orders[request.order.id].status, STATUS.PAID);
});

test('demo buyer can skip their cooldown for a presentation and request again', () => {
  const s = createStore();
  storeApi.demoLogin(s, 'buyer');
  s.world.customerCooldowns['demo-buyer'] = 10 * MIN;
  s.world.customerCooldowns['another-buyer'] = 10 * MIN;

  const skipped = storeApi.demoSkipCooldown(s, 5 * MIN);
  assert.equal(skipped.ok, true);
  assert.equal(storeApi.buyerCooldownUntil(s, 'demo-buyer'), 5 * MIN);
  assert.equal(storeApi.buyerCooldownUntil(s, 'another-buyer'), 10 * MIN);
  addToCart(s, 'p1', 1);
  assert.equal(placeRequest(s, 5 * MIN).ok, true);
});

test('seller role cannot clear a buyer cooldown', () => {
  const s = createStore();
  storeApi.demoLogin(s, 'seller', 's1');
  s.world.customerCooldowns['demo-buyer'] = 10 * MIN;

  const skipped = storeApi.demoSkipCooldown(s, 5 * MIN);
  assert.equal(skipped.ok, false);
  assert.equal(skipped.error, storeApi.ERR_ROLE_FORBIDDEN);
  assert.equal(storeApi.buyerCooldownUntil(s, 'demo-buyer'), 10 * MIN);
});

test('seller rejection releases the request reservation', () => {
  const s = createStore();
  storeApi.demoLogin(s, 'buyer');
  addToCart(s, 'p1', 1);
  const request = placeRequest(s, 0);
  storeApi.demoLogin(s, 'seller', 's1');

  const rejected = storeApi.sellerRejectOrder(s, 's1', request.order.id, 'shop_rejected', MIN);
  assert.equal(rejected.ok, true);
  assert.equal(s.world.orders[request.order.id].status, STATUS.REJECTED);
  assert.equal(s.world.products.p1.reserved, 0);
  assert.equal(s.world.products.p1.stock, 4);
});

test('seller stock edits respect store ownership and cannot undercut reserved units', () => {
  const s = createStore();
  storeApi.demoLogin(s, 'buyer');
  addToCart(s, 'p1', 2);
  placeRequest(s, 0);
  storeApi.demoLogin(s, 'seller', 's1');

  const tooLow = storeApi.updateShopStock(s, 's1', 'p1', 1);
  assert.equal(tooLow.ok, false);
  assert.equal(tooLow.error, ERR.BAD_QUANTITY);
  assert.equal(s.world.products.p1.stock, 4);

  assert.equal(storeApi.updateShopStock(s, 's1', 'p1', 5).ok, true);
  assert.equal(s.world.products.p1.stock, 5);
  assert.equal(s.world.products.p1.reserved, 2);
  assert.equal(storeApi.updateShopStock(s, 's2', 'p1', 6).error, ERR.NOT_FOUND);
  assert.equal(s.world.products.p1.stock, 5);
});

test('seller cannot operate on another shop order', () => {
  const s = createStore();
  storeApi.demoLogin(s, 'buyer');
  addToCart(s, 'p1', 1);
  const request = placeRequest(s, 0);
  storeApi.demoLogin(s, 'seller', 's2');
  const result = storeApi.sellerConfirmOrder(s, 's2', request.order.id, MIN);
  assert.equal(result.error, ERR.NOT_FOUND);
  assert.equal(s.world.orders[request.order.id].status, STATUS.REQUESTED);
});

test('demo session, cart and orders persist across reload in the same browser', () => {
  const values = new Map();
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
  const first = createStore({ storage });
  storeApi.demoLogin(first, 'buyer');
  addToCart(first, 'p1', 2);
  first.demoElapsedOffsetMs = 30 * MIN;
  storeApi.saveDemoState(first, storage);

  const reloaded = createStore({ storage });
  assert.equal(reloaded.session.role, 'buyer');
  assert.equal(reloaded.cart.qty.p1, 2);
  assert.equal(reloaded.customerId, first.customerId);
  assert.equal(reloaded.demoElapsedOffsetMs, 30 * MIN);

  storeApi.demoLogin(reloaded, 'seller', 's1');
  storeApi.saveDemoState(reloaded, storage);
  const sellerReloaded = createStore({ storage });
  assert.equal(sellerReloaded.session.role, 'seller');
  assert.equal(sellerReloaded.session.shopId, 's1');
  assert.equal(sellerReloaded.cart.qty.p1, 2);
  assert.equal(sellerReloaded.clockStartedAt, first.clockStartedAt);
  assert.equal(sellerReloaded.demoElapsedOffsetMs, first.demoElapsedOffsetMs);
});
