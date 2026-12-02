/**
 * Customer-side store for the slice-2 UI. Thin layer over the core order
 * machine: owns the cart, the current order id, the language and the view.
 * No persistence, no network. Status: draft (internal UI only).
 */
import {
  createState, createRequest, shopHold, customerArrive, payAtShop,
  customerCancel, expireHolds, available, STATUS, ERR,
} from '../core/order-machine.js';
import { MOCK_CATALOG, MOCK_SHOPS, catalogById } from './catalog.js';

export const ERR_CART_SHOP_CONFLICT = 'CART_SHOP_CONFLICT';
export const ERR_CART_EMPTY_LOCAL = 'CART_EMPTY_LOCAL';

const MESSAGES = {
  [ERR.OUT_OF_STOCK]: { th: 'สินค้าไม่พอแล้ว มีคนอื่นจองไปก่อน', en: 'Not enough left — someone else reserved first' },
  [ERR.SHOP_CLOSED]: { th: 'ร้านปิดอยู่ตอนนี้', en: 'This shop is closed right now' },
  [ERR.PICKUP_PASSED]: { th: 'เลยเวลารับของของร้านแล้ว', en: 'Past the shop pickup time' },
  [ERR.TOO_MANY_ACTIVE]: { th: 'คุณมีออเดอร์ที่ยังไม่จบอยู่ 1 ใบ — จบใบเดิมก่อนจึงจะขอใหม่ได้', en: 'You already have 1 open order — finish it before requesting again' },
  [ERR.MULTI_SHOP]: { th: 'หนึ่งคำขอสั่งได้จากร้านเดียว', en: 'One request can only include one shop' },
  [ERR.BAD_QUANTITY]: { th: 'จำนวนต้องเป็นเลขจำนวนเต็มมากกว่าศูนย์', en: 'Quantity must be a whole number above zero' },
  [ERR.EMPTY_CART]: { th: 'ยังไม่มีสินค้าในตะกร้า', en: 'Your cart is empty' },
  [ERR.HOLD_EXPIRED]: { th: 'เลยเวลารับแล้ว ร้านคืนของให้คนอื่น', en: 'Hold expired — the shop released the items' },
  [ERR.HOLD_ACTIVE]: { th: 'ยังไม่ถึงเวลาที่ถือว่าไม่มารับ', en: 'The hold deadline has not passed yet' },
  [ERR.INVALID_TRANSITION]: { th: 'ขั้นตอนนี้ทำตอนนี้ไม่ได้', en: 'That step is not allowed right now' },
  [ERR.NOT_FOUND]: { th: 'ไม่พบรายการนี้', en: 'Not found' },
  [ERR_CART_SHOP_CONFLICT]: { th: 'ตะกร้ามีของจากอีกร้านอยู่ — เริ่มตะกร้าใหม่ก่อน', en: 'Your cart has items from another shop — start a new cart' },
  [ERR_CART_EMPTY_LOCAL]: { th: 'ยังไม่มีสินค้าในตะกร้า', en: 'Your cart is empty' },
};

export function messageFor(code, lang = 'th') {
  const m = MESSAGES[code];
  return m ? m[lang] ?? m.th : (lang === 'th' ? 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง' : 'Something went wrong, please try again');
}

export function createStore({ now = 0, lang = 'th', catalog = MOCK_CATALOG, shops = MOCK_SHOPS } = {}) {
  const products = Object.fromEntries(
    catalog.map((p) => [p.id, { shopId: p.shopId, name: p.name, price: p.price, stock: p.stock }]),
  );
  return {
    world: createState({ now, holdMinutes: 30, maxActivePerCustomer: 1, shops, products }),
    cart: { shopId: null, qty: {} },       // productId -> qty, not yet reserved
    orderId: null,
    view: 'home',                          // home | product | cart | order
    focusProductId: null,
    lang,
    lastError: null,
    seq: 1000,
  };
}

export function productView(store, productId) {
  const p = catalogById[productId];
  if (!p) return null;
  const left = available(store.world, productId);
  return {
    ...p,
    available: left,
    soldOut: left <= 0,
    inCart: store.cart.qty[productId] ?? 0,
  };
}

export function listProducts(store) {
  return MOCK_CATALOG.map((p) => productView(store, p.id));
}

export function cartSummary(store) {
  const entries = Object.entries(store.cart.qty).filter(([, q]) => q > 0);
  const lines = entries.map(([id, qty]) => {
    const p = catalogById[id];
    return { product: p, qty, lineTotal: p.price * qty, lineFull: p.fullPrice * qty };
  });
  return {
    shopId: store.cart.shopId,
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    total: lines.reduce((n, l) => n + l.lineTotal, 0),
    fullTotal: lines.reduce((n, l) => n + l.lineFull, 0),
  };
}

export function addToCart(store, productId, delta = 1) {
  const p = catalogById[productId];
  if (!p) return { ok: false, error: ERR.NOT_FOUND };
  if (store.cart.shopId && store.cart.shopId !== p.shopId) {
    return { ok: false, error: ERR_CART_SHOP_CONFLICT };
  }
  const current = store.cart.qty[productId] ?? 0;
  const next = Math.min(available(store.world, productId), Math.max(0, current + delta));
  if (next === current) {
    return { ok: false, error: next === 0 ? ERR.OUT_OF_STOCK : null, qty: next };
  }
  if (next === 0) delete store.cart.qty[productId];
  else store.cart.qty[productId] = next;
  store.cart.shopId = Object.keys(store.cart.qty).length ? p.shopId : null;
  return { ok: true, qty: next };
}

export function clearCart(store) {
  store.cart = { shopId: null, qty: {} };
}

export function cartCount(store) {
  return cartSummary(store).count;
}

/** Build the request on top of the core machine; reserves stock on success. */
export function placeRequest(store, now) {
  const cart = cartSummary(store);
  if (cart.count === 0) return { ok: false, error: ERR_CART_EMPTY_LOCAL };
  const orderId = `TK-${++store.seq}`;
  const r = createRequest(store.world, {
    orderId,
    customerId: 'demo-customer',
    shopId: cart.shopId,
    items: cart.lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
    now,
  });
  if (!r.ok) return { ok: false, error: r.error };
  store.world = r.state;
  store.orderId = orderId;
  clearCart(store);
  store.view = 'order';
  return { ok: true, order: r.order };
}

export function currentOrder(store) {
  return store.orderId ? store.world.orders[store.orderId] ?? null : null;
}

function apply(store, result) {
  if (result.ok || result.state) store.world = result.state;
  return result;
}

// --- simulated merchant actions (clearly labelled in the UI) -----------------

export function simulateHold(store, now) {
  const o = currentOrder(store);
  if (!o) return { ok: false, error: ERR.NOT_FOUND };
  return apply(store, shopHold(store.world, o.id, { now }));
}

export function simulateArrive(store, now) {
  const o = currentOrder(store);
  if (!o) return { ok: false, error: ERR.NOT_FOUND };
  return apply(store, customerArrive(store.world, o.id, { now }));
}

export function simulatePay(store, now, method = 'cash') {
  const o = currentOrder(store);
  if (!o) return { ok: false, error: ERR.NOT_FOUND };
  return apply(store, payAtShop(store.world, o.id, { method, now }));
}

export function cancelOrder(store, now) {
  const o = currentOrder(store);
  if (!o) return { ok: false, error: ERR.NOT_FOUND };
  const r = apply(store, customerCancel(store.world, o.id, { now }));
  if (r.ok) { store.orderId = null; store.view = 'home'; }
  return r;
}

/** Run the expiry tick; returns the orders that just expired. */
export function refresh(store, now) {
  const before = currentOrder(store);
  const r = apply(store, expireHolds(store.world, { now }));
  const expiredNow = r.expired.some((o) => o.id === store.orderId);
  return { expired: r.expired, currentExpired: expiredNow, statusBefore: before?.status ?? null };
}

/** Start over after a terminal order so the demo can continue. */
export function acknowledgeOrder(store) {
  const o = currentOrder(store);
  if (o && !isActive(o.status)) store.orderId = null;
  store.view = 'home';
}

export function isActive(status) {
  return status === STATUS.REQUESTED || status === STATUS.HELD || status === STATUS.ARRIVED;
}

export { STATUS, ERR };
