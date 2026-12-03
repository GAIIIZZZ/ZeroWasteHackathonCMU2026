/**
 * TanKin core order flow — pure state transitions.
 *
 * Status: draft (pending Product & Evidence AC sign-off, QA & Risk review).
 *
 * Flow: requested -> held -> arrived -> paid
 * Side exits: cancelled (customer), rejected (shop), expired (hold timeout),
 *             no_show (customer never came).
 *
 * Design rules encoded here (see handoff stage-2-slice1):
 *  - Stock is reserved at request time, released on cancel/reject/expire.
 *  - Shop re-checks stock when holding, because the request may be stale.
 *  - Prices/totals come from the server-side product record, never the client.
 *  - Every mutation is atomic: all items or none.
 *  - All functions are pure: (state, ...) -> { ok, state, order?, error? }.
 *    State is deep-cloned on the way in, so callers keep their snapshot.
 */

export const STATUS = Object.freeze({
  REQUESTED: 'requested',
  HELD: 'held',
  ARRIVED: 'arrived',
  PAID: 'paid',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
  NO_SHOW: 'no_show',
});

export const ERR = Object.freeze({
  NOT_FOUND: 'NOT_FOUND',
  INVALID_TRANSITION: 'INVALID_TRANSITION',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  SHOP_CLOSED: 'SHOP_CLOSED',
  PICKUP_PASSED: 'PICKUP_PASSED',
  HOLD_EXPIRED: 'HOLD_EXPIRED',
  HOLD_ACTIVE: 'HOLD_ACTIVE',
  TOO_MANY_ACTIVE: 'TOO_MANY_ACTIVE',
  BUYER_COOLDOWN: 'BUYER_COOLDOWN',
  EMPTY_CART: 'EMPTY_CART',
  BAD_QUANTITY: 'BAD_QUANTITY',
  MULTI_SHOP: 'MULTI_SHOP',
});

const ACTIVE = new Set([STATUS.REQUESTED, STATUS.HELD, STATUS.ARRIVED]);

export function createState(config = {}) {
  return {
    now: config.now ?? 0,
    holdMinutes: config.holdMinutes ?? 30,
    cooldownMinutes: config.cooldownMinutes ?? 30,
    maxActivePerCustomer: config.maxActivePerCustomer ?? 1,
    customerCooldowns: clone(config.customerCooldowns ?? {}),
    shops: clone(config.shops ?? {}),     // { [id]: { name, open, closesAt } }
    products: clone(config.products ?? {}), // { [id]: { shopId, name, price, stock } }
    orders: {},
  };
}

export function available(state, productId) {
  const p = state.products[productId];
  if (!p) return 0;
  return Math.max(0, p.stock - (p.reserved ?? 0));
}

function clone(v) {
  return structuredClone ? structuredClone(v) : JSON.parse(JSON.stringify(v));
}

function ok(state, extra = {}) {
  return { ok: true, state, ...extra };
}

function fail(state, code, detail = {}) {
  return { ok: false, state, error: code, ...detail };
}

function getOrder(state, orderId) {
  return state.orders[orderId] ?? null;
}

/** Stable 4-digit pickup code shown to the shop (demo only, not a secret). */
export function pickupCode(orderId) {
  let h = 0;
  for (const ch of String(orderId)) h = (h * 31 + ch.charCodeAt(0)) % 10000;
  return String(1000 + (h % 9000));
}

/** Release reserved units for every line of an order. */
function release(order, state) {
  for (const line of order.items) {
    const p = state.products[line.productId];
    if (!p) continue;
    p.reserved = Math.max(0, (p.reserved ?? 0) - line.qty);
  }
}

/** Apply the configured purchase cooldown starting at the pickup deadline. */
function applyLatePickupCooldown(order, state) {
  if (!order.customerId || order.holdExpiresAt == null) return;
  const until = order.holdExpiresAt + state.cooldownMinutes * 60_000;
  state.customerCooldowns ??= {};
  state.customerCooldowns[order.customerId] = Math.max(
    state.customerCooldowns[order.customerId] ?? 0,
    until,
  );
}

/**
 * Merge repeated product IDs into one line so a cart cannot reserve the same
 * units twice (QA-01). Keeps first-seen order and sums quantities.
 */
function normaliseItems(items) {
  const byProduct = new Map();
  for (const line of items) {
    const prev = byProduct.get(line.productId);
    if (prev) prev.qty += line.qty;
    else byProduct.set(line.productId, { productId: line.productId, qty: line.qty });
  }
  return [...byProduct.values()];
}


/** Validate a line list against shops + stock without mutating. */
function checkLines(state, shopId, lines) {
  if (!Array.isArray(lines) || lines.length === 0) return ERR.EMPTY_CART;
  const shop = state.shops[shopId];
  if (!shop || shop.open === false) return ERR.SHOP_CLOSED;
  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty <= 0) return ERR.BAD_QUANTITY;
    const p = state.products[line.productId];
    if (!p) return ERR.NOT_FOUND;
    if (p.shopId !== shopId) return ERR.MULTI_SHOP;
    if (available(state, line.productId) < line.qty) return ERR.OUT_OF_STOCK;
  }
  return null;
}

/**
 * Customer requests items. Reserves stock immediately so "held" means held.
 * `clientTotal` is accepted but ignored — priced from the product record.
 */
export function createRequest(state, { orderId, customerId, shopId, items, now, clientTotal }) {
  const s = clone(state);
  const t = now ?? s.now;
  if (!orderId || s.orders[orderId]) return fail(s, ERR.INVALID_TRANSITION);
  if (!customerId) return fail(s, ERR.INVALID_TRANSITION);
  const cooldownUntil = s.customerCooldowns?.[customerId] ?? 0;
  if (t < cooldownUntil) return fail(s, ERR.BUYER_COOLDOWN, { retryAt: cooldownUntil });

  const activeCount = Object.values(s.orders).filter(
    (o) => o.customerId === customerId && ACTIVE.has(o.status),
  ).length;
  if (activeCount >= s.maxActivePerCustomer) return fail(s, ERR.TOO_MANY_ACTIVE);

  if (!Array.isArray(items) || items.length === 0) return fail(s, ERR.EMPTY_CART);
  const merged = normaliseItems(items);
  const bad = checkLines(s, shopId, merged);
  if (bad) return fail(s, bad);
  const pickupUntil = s.shops[shopId].closesAt;
  if (pickupUntil != null && t >= pickupUntil) return fail(s, ERR.PICKUP_PASSED);

  const normalised = merged.map(({ productId, qty }) => {
    const p = s.products[productId];
    p.reserved = (p.reserved ?? 0) + qty;
    return { productId, qty, name: p.name, unitPrice: p.price };
  });

  const total = normalised.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  const order = {
    id: orderId,
    customerId,
    shopId,
    items: normalised,
    sourceLineCount: items.length,   // audit: cart lines before merging
    code: pickupCode(orderId),   // shown to the shop at pickup (demo)
    total,                       // server-computed
    clientTotal: clientTotal ?? null, // kept only for audit
    status: STATUS.REQUESTED,
    createdAt: t,
    holdExpiresAt: null,
    pickupUntil: s.shops[shopId].closesAt ?? null,
    history: [{ status: STATUS.REQUESTED, at: t, by: 'customer' }],
  };
  s.orders[orderId] = order;
  s.now = t;
  return ok(s, { order });
}

/**
 * Shop confirms it has the goods. Re-checks stock: the physical item may have
 * sold or been written off between request and confirmation.
 * A repeat hold on an already-held order is a no-op success (double tap / retry).
 */
export function shopHold(state, orderId, { now, holdMinutes } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (o.status === STATUS.HELD) return ok(s, { order: o, noop: true });
  if (o.status !== STATUS.REQUESTED) return fail(s, ERR.INVALID_TRANSITION, { order: o });

  const t = now ?? s.now;
  const shop = s.shops[o.shopId];
  if (shop?.open === false) return fail(s, ERR.SHOP_CLOSED, { order: o });
  if (o.pickupUntil != null && t >= o.pickupUntil) return fail(s, ERR.PICKUP_PASSED, { order: o });
  for (const line of o.items) {
    // The order's own units are already counted in `reserved`; subtract them
    // so we test what is actually left for this order.
    const p = s.products[line.productId];
    const physicalLeft = p.stock - ((p.reserved ?? 0) - line.qty);
    if (physicalLeft < line.qty) return fail(s, ERR.OUT_OF_STOCK, { order: o });
  }

  const mins = holdMinutes ?? s.holdMinutes;
  let expires = t + mins * 60_000;
  if (o.pickupUntil != null) expires = Math.min(expires, o.pickupUntil);
  o.status = STATUS.HELD;
  o.holdExpiresAt = expires;
  o.history.push({ status: STATUS.HELD, at: t, by: 'shop' });
  s.now = t;
  return ok(s, { order: o });
}

/** Shop rejects (out of stock / closing / quality). Releases the reservation. */
export function shopReject(state, orderId, { reason = 'out_of_stock', now } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (![STATUS.REQUESTED, STATUS.HELD].includes(o.status)) {
    return fail(s, ERR.INVALID_TRANSITION, { order: o });
  }
  release(o, s);
  const t = now ?? s.now;
  o.status = STATUS.REJECTED;
  o.closeReason = reason;
  o.history.push({ status: STATUS.REJECTED, at: t, by: 'shop', reason });
  s.now = t;
  return ok(s, { order: o });
}

/** Customer cancels before arrival. Allowed while requested or held. */
export function customerCancel(state, orderId, { reason = 'changed_mind', now } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (![STATUS.REQUESTED, STATUS.HELD].includes(o.status)) {
    return fail(s, ERR.INVALID_TRANSITION, { order: o });
  }
  release(o, s);
  const t = now ?? s.now;
  o.status = STATUS.CANCELLED;
  o.closeReason = reason;
  o.history.push({ status: STATUS.CANCELLED, at: t, by: 'customer', reason });
  s.now = t;
  return ok(s, { order: o });
}

/**
 * Release holds whose deadline passed. Call on a tick / on any read.
 * Returns the orders that changed so the caller can notify both sides.
 */
export function expireHolds(state, { now }) {
  const s = clone(state);
  const t = now ?? s.now;
  const expired = [];
  for (const o of Object.values(s.orders)) {
    if (o.status === STATUS.HELD && o.holdExpiresAt != null && t >= o.holdExpiresAt) {
      release(o, s);
      applyLatePickupCooldown(o, s);
      o.status = STATUS.EXPIRED;
      o.closeReason = 'hold_timeout';
      o.history.push({ status: STATUS.EXPIRED, at: t, by: 'system', reason: 'hold_timeout' });
      expired.push(o);
    }
  }
  s.now = t;
  return ok(s, { expired });
}

/** Shop scans the customer's code. Only a live, unexpired hold can arrive. */
export function customerArrive(state, orderId, { now, by = 'shop' } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (o.status !== STATUS.HELD) return fail(s, ERR.INVALID_TRANSITION, { order: o });
  const t = now ?? s.now;
  if (o.holdExpiresAt != null && t >= o.holdExpiresAt) {
    release(o, s);
    applyLatePickupCooldown(o, s);
    o.status = STATUS.EXPIRED;
    o.closeReason = 'hold_timeout';
    o.history.push({ status: STATUS.EXPIRED, at: t, by: 'system', reason: 'hold_timeout' });
    return fail(s, ERR.HOLD_EXPIRED, { order: o });
  }
  o.status = STATUS.ARRIVED;
  o.arrivedAt = t;
  o.history.push({ status: STATUS.ARRIVED, at: t, by });
  s.now = t;
  return ok(s, { order: o });
}

/** Payment happens at the shop. Stock converts from reserved to sold. */
export function payAtShop(state, orderId, { method = 'cash', now } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (o.status !== STATUS.ARRIVED) return fail(s, ERR.INVALID_TRANSITION, { order: o });
  for (const line of o.items) {
    const p = s.products[line.productId];
    p.reserved = Math.max(0, (p.reserved ?? 0) - line.qty);
    p.stock = Math.max(0, p.stock - line.qty);
  }
  const t = now ?? s.now;
  o.status = STATUS.PAID;
  o.method = method;
  o.paidAt = t;
  o.history.push({ status: STATUS.PAID, at: t, by: 'shop', method });
  s.now = t;
  return ok(s, { order: o });
}

/**
 * Shop marks a customer who never showed up. Allowed only at/after the hold
 * deadline (product decision): before that the customer is still on time.
 * An order already closed as `expired` stays expired and is not relabelled.
 */
export function markNoShow(state, orderId, { now } = {}) {
  const s = clone(state);
  const o = getOrder(s, orderId);
  if (!o) return fail(s, ERR.NOT_FOUND);
  if (o.status !== STATUS.HELD) return fail(s, ERR.INVALID_TRANSITION, { order: o });
  const t = now ?? s.now;
  if (o.holdExpiresAt != null && t < o.holdExpiresAt) {
    return fail(s, ERR.HOLD_ACTIVE, { order: o });
  }
  release(o, s);
  applyLatePickupCooldown(o, s);
  o.status = STATUS.NO_SHOW;
  o.closeReason = 'no_show';
  o.history.push({ status: STATUS.NO_SHOW, at: t, by: 'shop' });
  s.now = t;
  return ok(s, { order: o });
}
