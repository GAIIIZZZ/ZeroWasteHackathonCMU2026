/**
 * Local buyer/seller demo store. Thin layer over the core order machine:
 * owns the cart, role session, current order id, language and view.
 * Browser demo store: localStorage persistence only; no backend or network.
 * Status: internal prototype with local buyer/seller role switching.
 */
import {
  createState, createRequest, shopHold, shopReject, customerArrive, payAtShop,
  customerCancel, expireHolds, available, STATUS, ERR,
} from '../core/order-machine.js';
import { MOCK_CATALOG, MOCK_SHOPS, catalogById } from './catalog.js';

export const ERR_CART_SHOP_CONFLICT = 'CART_SHOP_CONFLICT';
export const ERR_CART_EMPTY_LOCAL = 'CART_EMPTY_LOCAL';
export const ERR_ROLE_FORBIDDEN = 'ROLE_FORBIDDEN';
export const DEMO_STORAGE_KEY = 'tankin-demo-system-v2';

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
  [ERR.BUYER_COOLDOWN]: { th: 'รับของช้าเกินเวลา พักการสั่งซื้อ 30 นาที', en: 'Late pickup: ordering is paused for 30 minutes' },
  [ERR_ROLE_FORBIDDEN]: { th: 'บัญชีนี้ไม่มีสิทธิ์ทำรายการนี้', en: 'This demo role cannot perform that action' },
  [ERR.INVALID_TRANSITION]: { th: 'ขั้นตอนนี้ทำตอนนี้ไม่ได้', en: 'That step is not allowed right now' },
  [ERR.NOT_FOUND]: { th: 'ไม่พบรายการนี้', en: 'Not found' },
  [ERR_CART_SHOP_CONFLICT]: { th: 'ตะกร้ามีของจากอีกร้านอยู่ — เริ่มตะกร้าใหม่ก่อน', en: 'Your cart has items from another shop — start a new cart' },
  [ERR_CART_EMPTY_LOCAL]: { th: 'ยังไม่มีสินค้าในตะกร้า', en: 'Your cart is empty' },
};

export function messageFor(code, lang = 'th') {
  const m = MESSAGES[code];
  return m ? m[lang] ?? m.th : (lang === 'th' ? 'เกิดข้อผิดพลาด ลองใหม่อีกครั้ง' : 'Something went wrong, please try again');
}

export function createStore({ now = 0, lang = 'th', catalog = MOCK_CATALOG, shops = MOCK_SHOPS, storage = null } = {}) {
  const products = Object.fromEntries(
    catalog.map((p) => [p.id, { shopId: p.shopId, name: p.name, price: p.price, stock: p.stock }]),
  );
  const store = {
    world: createState({ now, holdMinutes: 30, cooldownMinutes: 30, maxActivePerCustomer: 1, shops, products }),
    clockStartedAt: Date.now() - now,
    demoElapsedOffsetMs: 0,
    cart: { shopId: null, qty: {} },
    orderId: null,
    view: 'home',
    focusProductId: null,
    lang,
    lastError: null,
    seq: 1000,
    session: null,
    customerId: 'demo-buyer',
  };
  const saved = loadDemoState(storage);
  if (saved) {
    store.world = saved.world;
    store.world.holdMinutes ??= 30;
    store.world.cooldownMinutes ??= 30;
    store.world.maxActivePerCustomer ??= 1;
    store.world.customerCooldowns ??= {};
    store.clockStartedAt = saved.clockStartedAt ?? (Date.now() - (store.world.now ?? 0));
    store.demoElapsedOffsetMs = saved.demoElapsedOffsetMs ?? 0;
    store.cart = saved.cart ?? store.cart;
    store.orderId = saved.orderId ?? null;
    store.seq = saved.seq ?? store.seq;
    store.lang = saved.lang ?? lang;
    store.session = saved.session ?? null;
    store.customerId = saved.customerId ?? store.session?.customerId ?? 'demo-buyer';
    store.view = store.session?.role === 'seller' ? 'seller' : (store.orderId ? 'order' : 'home');
  }
  return store;
}

export function loadDemoState(storage) {
  if (!storage?.getItem) return null;
  try {
    const raw = storage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (saved?.version !== 1 || !saved.world?.products || !saved.world?.orders) return null;
    return saved;
  } catch {
    return null;
  }
}

export function saveDemoState(store, storage) {
  if (!storage?.setItem) return false;
  try {
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify({
      version: 1,
      world: store.world,
      clockStartedAt: store.clockStartedAt,
      demoElapsedOffsetMs: store.demoElapsedOffsetMs,
      cart: store.cart,
      orderId: store.orderId,
      seq: store.seq,
      lang: store.lang,
      session: store.session,
      customerId: store.customerId,
    }));
    return true;
  } catch {
    return false;
  }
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
  if (store.session && store.session.role !== 'buyer') return { ok: false, error: ERR_ROLE_FORBIDDEN };
  const cart = cartSummary(store);
  if (cart.count === 0) return { ok: false, error: ERR_CART_EMPTY_LOCAL };
  const orderId = `TK-${++store.seq}`;
  const r = createRequest(store.world, {
    orderId,
    customerId: store.session?.customerId ?? store.customerId ?? 'demo-buyer',
    shopId: cart.shopId,
    items: cart.lines.map((l) => ({ productId: l.product.id, qty: l.qty })),
    now,
  });
  if (!r.ok) return { ok: false, error: r.error, retryAt: r.retryAt };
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

export function demoLogin(store, role, shopId = 's1') {
  if (role === 'buyer') {
    store.session = { role: 'buyer', customerId: 'demo-buyer', displayName: 'ผู้ซื้อทดลอง' };
    store.customerId = 'demo-buyer';
    store.view = currentOrder(store) ? 'order' : 'home';
    return { ok: true, session: store.session };
  }
  if (role === 'seller' && store.world.shops[shopId]) {
    store.session = { role: 'seller', shopId, displayName: store.world.shops[shopId].name };
    store.view = 'seller';
    return { ok: true, session: store.session };
  }
  return { ok: false, error: ERR_ROLE_FORBIDDEN };
}

export function demoLogout(store) {
  store.session = null;
  store.view = 'login';
  store.focusProductId = null;
  return { ok: true };
}

export function buyerCooldownUntil(store, customerId = store.customerId) {
  return store.world.customerCooldowns?.[customerId] ?? 0;
}

/** Demo-only shortcut for presentation; only the local buyer role may clear its pause. */
export function demoSkipCooldown(store, now) {
  if (store.session?.role !== 'buyer') return { ok: false, error: ERR_ROLE_FORBIDDEN };
  const customerId = store.session.customerId ?? store.customerId;
  if (!customerId) return { ok: false, error: ERR_ROLE_FORBIDDEN };
  const t = now ?? store.world.now ?? 0;
  store.world.customerCooldowns ??= {};
  store.world.customerCooldowns[customerId] = t;
  store.world.now = Math.max(store.world.now ?? 0, t);
  return { ok: true, cooldownUntil: t };
}

export function sellerOrders(store, shopId = store.session?.shopId) {
  if (store.session?.role !== 'seller' || store.session.shopId !== shopId) return [];
  return Object.values(store.world.orders)
    .filter((order) => order.shopId === shopId)
    .sort((a, b) => b.createdAt - a.createdAt);
}

function authorizeSellerOrder(store, shopId, orderId) {
  if (store.session?.role !== 'seller' || store.session.shopId !== shopId) {
    return { ok: false, error: ERR.NOT_FOUND };
  }
  const order = store.world.orders[orderId];
  if (!order || order.shopId !== shopId) return { ok: false, error: ERR.NOT_FOUND };
  return { ok: true, order };
}

function applySellerTransition(store, result) {
  if (result.state) store.world = result.state;
  return result;
}

export function sellerConfirmOrder(store, shopId, orderId, now) {
  const access = authorizeSellerOrder(store, shopId, orderId);
  if (!access.ok) return access;
  return applySellerTransition(store, shopHold(store.world, orderId, { now }));
}

export function sellerRejectOrder(store, shopId, orderId, reason = 'shop_rejected', now) {
  const access = authorizeSellerOrder(store, shopId, orderId);
  if (!access.ok) return access;
  return applySellerTransition(store, shopReject(store.world, orderId, { reason, now }));
}

export function buyerMarkArrived(store, now) {
  if (store.session?.role !== 'buyer') return { ok: false, error: ERR_ROLE_FORBIDDEN };
  const order = currentOrder(store);
  if (!order) return { ok: false, error: ERR.NOT_FOUND };
  const result = customerArrive(store.world, order.id, { now, by: 'customer' });
  return applySellerTransition(store, result);
}

export function sellerMarkArrived(store, shopId, orderId, now) {
  const access = authorizeSellerOrder(store, shopId, orderId);
  if (!access.ok) return access;
  return applySellerTransition(store, customerArrive(store.world, orderId, { now, by: 'shop' }));
}

export function sellerCompletePickup(store, shopId, orderId, now, method = 'cash') {
  const access = authorizeSellerOrder(store, shopId, orderId);
  if (!access.ok) return access;
  return applySellerTransition(store, payAtShop(store.world, orderId, { now, method }));
}

export function updateShopStock(store, shopId, productId, stock) {
  if (store.session?.role !== 'seller' || store.session.shopId !== shopId) {
    return { ok: false, error: ERR.NOT_FOUND };
  }
  const product = store.world.products[productId];
  if (!product || product.shopId !== shopId) return { ok: false, error: ERR.NOT_FOUND };
  if (!Number.isInteger(stock) || stock < (product.reserved ?? 0)) {
    return { ok: false, error: ERR.BAD_QUANTITY };
  }
  product.stock = stock;
  return { ok: true, product };
}

export { STATUS, ERR };
