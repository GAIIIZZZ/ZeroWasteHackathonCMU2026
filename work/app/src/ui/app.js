/**
 * Buyer/seller UI — internal local demo only, mock listings and no backend.
 * Shop confirmations and payment are simulated in the browser.
 */
import {
  createStore, listProducts, productView, addToCart, cartSummary, cartCount,
  placeRequest, currentOrder, cancelOrder, refresh, acknowledgeOrder, messageFor, isActive,
  demoLogin, demoLogout, sellerOrders, sellerConfirmOrder, sellerRejectOrder,
  sellerMarkArrived, buyerMarkArrived, sellerCompletePickup, updateShopStock, buyerCooldownUntil, demoSkipCooldown,
  loadDemoState, saveDemoState, DEMO_STORAGE_KEY,
  STATUS, ERR,
} from '../app/store.js';
import { A11Y, PAID_COPY } from './copy.js';
import { MOCK_CATALOG, MOCK_SHOPS } from '../app/catalog.js';

const storage = (() => { try { return window.localStorage; } catch { return null; } })();
const s = createStore({ now: 0, storage });
const now = () => Date.now() - s.clockStartedAt + s.demoElapsedOffsetMs;
refresh(s, now());
document.documentElement.lang = s.lang;

const T = {
  th: {
    brand: 'TanKin ทันกิ๋น',
    sub: 'นิมมานเหมินท์ · ข้อมูลตัวอย่าง',
    mock: 'ข้อมูลตัวอย่าง (mock) — ไม่ใช่อาหารจริง ใช้ทดสอบ UI ภายในเท่านั้น',
    heroTitle: 'ของอร่อยใกล้หมดอายุ ราคาดี',
    heroBody: 'กดขอ ร้านกันของไว้ให้ แล้วไปรับและจ่ายที่ร้าน — ไม่ต้องจ่ายล่วงหน้า',
    searchPh: 'ค้นหาขนมปัง เค้ก ข้าวกล่อง…',
    all: 'รายการทั้งหมด',
    left: (n) => `เหลือ ${n} ที่`,
    out: 'หมดแล้ว',
    add: 'เพิ่ม',
    back: '‹ กลับ',
    addToCart: 'ใส่ตะกร้า',
    goCart: 'ไปที่ตะกร้า',
    cart: 'ตะกร้า',
    cartEmpty: 'ยังไม่มีสินค้าในตะกร้า',
    browse: 'ดูรายการสินค้า',
    subtotal: 'ยอดรวม',
    savings: 'ประหยัด',
    requestBtn: 'ส่งคำขอให้ร้านกันของ',
    requestNote: 'ไม่มีการเรียกเก็บเงินจริง — การรับของและชำระในระบบนี้เป็นการจำลอง ร้านอาจปฏิเสธได้ถ้าของไม่พอ',
    buyerPaymentNote: 'การรับสินค้าและยอดชำระในเดโมเป็นการจำลอง ไม่มีการเรียกเก็บเงินจริง',
    safety: 'ข้อมูลความปลอดภัย (ข้อมูลตัวอย่าง)',
    packed: 'เวลาทำ/แพ็ก',
    consumeBy: 'ควรบริโภคภายใน',
    storage: 'วิธีเก็บรักษา',
    allergens: 'สารก่อภูมิแพ้',
    unknown: 'ไม่ทราบ',
    safetyNote: 'ช่องเหล่านี้เป็นตัวอย่างเพื่อออกแบบหน้าจอ ยังไม่ผ่านการตรวจทานโดยผู้รับผิดชอบด้านอาหาร',
    steps: ['ขอ', 'ร้านกันของ', 'ถึงร้าน', 'จ่ายที่ร้าน'],
    stRequested: 'ส่งคำขอแล้ว รอร้านยืนยัน',
    stRequestedBody: 'ร้านจะกันของไว้ให้ — ระหว่างนี้ยกเลิกได้',
    stHeld: 'ร้านกันของไว้ให้แล้ว',
    stHeldBody: 'ไปที่ร้านแล้วแสดงรหัสนี้',
    stArrived: 'ถึงร้านแล้ว',
    stArrivedBody: 'จ่ายที่ร้าน แล้วรับสินค้าได้เลย',
    stPaid: 'รับของเรียบร้อย',
    stPaidBody: PAID_COPY.th.body,
    stCancelled: 'ยกเลิกคำขอแล้ว',
    stCancelledBody: 'ของถูกคืนให้ร้านแล้ว ไม่มีค่าใช้จ่าย',
    stExpired: 'เลยเวลารับ — ของถูกคืนร้าน',
    stExpiredBody: 'ไม่มีค่าใช้จ่าย แต่พักการสั่งซื้อ 30 นาทีหลังเลยเวลารับ',
    stRejected: 'ร้านแจ้งว่าของไม่พอ',
    stRejectedBody: 'ไม่มีค่าใช้จ่าย คุณเริ่มใหม่ได้',
    stNoShow: 'ไม่ได้ไปรับตามเวลา',
    stNoShowBody: 'ของถูกคืนร้านแล้ว ไม่มีค่าใช้จ่าย แต่พักการสั่งซื้อ 30 นาที',
    holdLeft: 'เหลือเวลาไปรับ',
    expiredNow: 'หมดเวลาแล้ว',
    yourCode: 'รหัสรับของ',
    items: 'รายการ',
    total: 'ยอดชำระจำลองที่ร้าน',
    cancel: 'ยกเลิกคำขอ',
    restart: 'เริ่มรายการใหม่',
    sim: 'แผงจำลองร้าน (demo)',
    simBody: 'ปุ่มนี้แทนการกระทำของร้าน ไม่ใช่ระบบจริง',
    simHold: 'ร้านกดยืนยันกันของ',
    simArrive: 'ลูกค้าถึงร้าน (สแกน)',
    simPay: 'จ่ายเงินที่ร้าน',
    simSkip: '+10 นาที (เร่งเวลา)',
    added: 'ใส่ตะกร้าแล้ว',
    requested: 'ส่งคำขอแล้ว',
    cartCleared: 'ล้างตะกร้าแล้ว',
    clear: 'ล้างตะกร้า',
    conflict: 'มีของจากร้านอื่นในตะกร้า',
    newCart: 'เริ่มตะกร้าใหม่',
    shop: 'ร้าน',
    noResults: 'ไม่พบสินค้าที่ค้นหา',
    noResultsBody: 'ลองคำอื่น หรือดูรายการทั้งหมด',
    orderKept: 'ออเดอร์ปัจจุบัน',
    goOrder: 'ดูออเดอร์ที่เปิดอยู่',
    loginTitle: 'เริ่มทดลอง TanKin',
    loginBody: 'เลือกบทบาทเพื่อทดลอง flow ผู้ซื้อและร้านค้า ข้อมูลทั้งหมดเป็น demo ใน browser นี้',
    buyerRole: 'ผู้ซื้อ',
    buyerDemo: 'เลือกสินค้า ส่งคำขอ และติดตามการยืนยันจากร้าน',
    sellerRole: 'ผู้ขาย',
    sellerDemo: 'ดูคำขอ ยืนยัน/ปฏิเสธ และปิดการรับสินค้า',
    loginBuyer: 'เข้าใช้ในฐานะผู้ซื้อ',
    loginSeller: 'เข้าใช้ร้านนี้',
    demoOnly: 'บัญชีทดลองในเครื่อง — ไม่ใช่ระบบยืนยันตัวตนจริง',
    currentRoleBuyer: 'ผู้ซื้อทดลอง',
    currentRoleSeller: 'ร้านค้า',
    switchRole: 'เปลี่ยนบทบาท',
    logout: 'ออกจากระบบทดลอง',
    sellerTitle: 'คำสั่งซื้อของร้าน',
    sellerOrders: 'คำขอและออเดอร์',
    sellerInventory: 'สต็อกสินค้า',
    pickupDeadline: 'รับก่อน',
    arrivedBody: 'ลูกค้ายืนยันว่ามาถึงแล้ว ตรวจสินค้าและส่งมอบก่อนยืนยันรับเงิน',
    sellerNote: 'การยืนยันและรับเงินในแอปนี้เป็นการจำลอง',
    incoming: 'รอยืนยัน',
    confirmed: 'ยืนยันแล้ว',
    awaitingBuyer: 'รอลูกค้ามารับ',
    buyerArrived: 'ลูกค้ามาถึงแล้ว',
    confirm: 'ยืนยันและกันของ',
    reject: 'ปฏิเสธคำขอ',
    markArrived: 'ยืนยันลูกค้ามาถึง',
    completePickup: 'ยืนยันส่งมอบและรับเงินสด (demo)',
    awaitingShop: 'คำขอส่งถึงร้านแล้ว — รอร้านยืนยันก่อนออกไปรับ',
    pickupReady: 'ร้านยืนยันแล้ว ค่อยเดินทางไปรับสินค้า',
    buyerArrive: 'ฉันมาถึงร้านแล้ว',
    buyerCooldown: 'คุณมารับไม่ทันเวลา จึงพักการสั่งซื้อ 30 นาที',
    cooldownLeft: (m) => `เหลือเวลาพักการสั่งซื้อ ${m} นาที`,
    skipCooldown: 'ข้ามเวลาพัก (เดโม)',
    cooldownSkipped: 'ข้ามเวลาพักสำหรับเดโมแล้ว',
    sellerEmpty: 'ยังไม่มีคำขอจากลูกค้า',
    sellerShop: 'ร้านที่เข้าสู่ระบบ',
    stockLabel: 'คงเหลือ',
    adjustStock: 'ปรับสต็อก',
    demoReset: 'ล้างข้อมูลทดลองและเริ่มใหม่',
  },
  en: {
    brand: 'TanKin',
    sub: 'Nimmanhaemin · sample data',
    mock: 'Sample data (mock) — not real food. Internal UI test only.',
    heroTitle: 'Good food, close to its date, better price',
    heroBody: 'Request it, the shop holds it, then pick up and pay at the shop — nothing charged in advance.',
    searchPh: 'Search bread, cake, lunch box…',
    all: 'All listings',
    left: (n) => `${n} left`,
    out: 'Sold out',
    add: 'Add',
    back: '‹ Back',
    addToCart: 'Add to cart',
    goCart: 'Go to cart',
    cart: 'Cart',
    cartEmpty: 'Your cart is empty',
    browse: 'Browse listings',
    subtotal: 'Subtotal',
    savings: 'You save',
    requestBtn: 'Send request to hold',
    requestNote: 'No real payment is collected — pickup and payment in this app are simulated. The shop may decline if items ran out.',
    buyerPaymentNote: 'Pickup and payment are simulated; no real charge is collected.',
    safety: 'Safety info (sample data)',
    packed: 'Prepared / packed',
    consumeBy: 'Consume by',
    storage: 'Storage',
    allergens: 'Allergens',
    unknown: 'Unknown',
    safetyNote: 'These fields exist to design the screen; they have not been reviewed by a responsible food-safety person.',
    steps: ['Request', 'Held', 'At shop', 'Paid'],
    stRequested: 'Request sent — waiting for the shop',
    stRequestedBody: 'The shop will hold the items. You can still cancel.',
    stHeld: 'The shop is holding your items',
    stHeldBody: 'Go to the shop and show this code.',
    stArrived: 'You are at the shop',
    stArrivedBody: 'Pay at the shop, then take your items.',
    stPaid: 'Picked up — all done',
    stPaidBody: PAID_COPY.en.body,
    stCancelled: 'Request cancelled',
    stCancelledBody: 'The items went back to the shop. Nothing was charged.',
    stExpired: 'Pickup time passed — items released',
    stExpiredBody: 'Nothing is charged, but ordering is paused for 30 minutes after the pickup deadline.',
    stRejected: 'The shop could not fulfil it',
    stRejectedBody: 'Nothing was charged. You can start again.',
    stNoShow: 'Not picked up in time',
    stNoShowBody: 'The items went back to the shop. Nothing was charged; ordering pauses for 30 minutes.',
    holdLeft: 'Time left to pick up',
    expiredNow: 'Expired',
    yourCode: 'Pickup code',
    items: 'Items',
    total: 'Simulated amount at shop',
    cancel: 'Cancel request',
    restart: 'Start again',
    sim: 'Simulated shop panel (demo)',
    simBody: 'These buttons stand in for the shop. This is not a real system.',
    simHold: 'Shop confirms the hold',
    simArrive: 'Customer arrives (scan)',
    simPay: 'Pay at the shop',
    simSkip: '+10 minutes (fast-forward)',
    added: 'Added to cart',
    requested: 'Request sent',
    cartCleared: 'Cart cleared',
    clear: 'Clear cart',
    conflict: 'Your cart has items from another shop',
    newCart: 'Start a new cart',
    shop: 'Shop',
    noResults: 'Nothing matches that search',
    noResultsBody: 'Try another word or see all listings.',
    orderKept: 'Open order',
    goOrder: 'View open order',
    loginTitle: 'Start TanKin demo',
    loginBody: 'Choose a role to try the buyer and seller flow. Demo data stays in this browser.',
    buyerRole: 'Buyer',
    buyerDemo: 'Browse deals, request a hold, and track shop confirmation.',
    sellerRole: 'Seller',
    sellerDemo: 'Review requests, confirm/reject, and complete pickups.',
    loginBuyer: 'Continue as buyer',
    loginSeller: 'Open this shop',
    demoOnly: 'Local demo account — not real authentication',
    currentRoleBuyer: 'Demo buyer',
    currentRoleSeller: 'Shop account',
    switchRole: 'Switch role',
    logout: 'Exit demo session',
    sellerTitle: 'Shop orders',
    sellerOrders: 'Requests & orders',
    sellerInventory: 'Inventory',
    pickupDeadline: 'Pick up by',
    arrivedBody: 'The customer marked arrival. Check the items and hand them over before confirming payment.',
    sellerNote: 'Shop confirmation and payment in this demo are simulated.',
    incoming: 'Needs confirmation',
    confirmed: 'Confirmed',
    awaitingBuyer: 'Waiting for customer pickup',
    buyerArrived: 'Customer arrived',
    confirm: 'Confirm and hold',
    reject: 'Reject request',
    markArrived: 'Confirm customer arrival',
    completePickup: 'Confirm handoff & cash payment (demo)',
    awaitingShop: 'Request sent — wait for the shop to confirm before travelling',
    pickupReady: 'The shop confirmed. You can now go pick up the items.',
    buyerArrive: 'I am at the shop',
    buyerCooldown: 'You missed pickup time. Ordering is paused for 30 minutes.',
    cooldownLeft: (m) => `${m} minutes left in your ordering pause`,
    skipCooldown: 'Skip cooldown (demo)',
    cooldownSkipped: 'Demo cooldown skipped',
    sellerEmpty: 'No customer requests yet',
    sellerShop: 'Signed-in shop',
    stockLabel: 'Available',
    adjustStock: 'Adjust stock',
    demoReset: 'Clear demo data and start over',
  },
};

const t = (k) => T[s.lang][k];
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const baht = (n) => `฿${n}`;
const nm = (name) => (typeof name === 'object' ? name[s.lang] ?? name.th : name);

let search = '';
let toastMsg = null;
let toastTimer = null;

function toast(msg) {
  toastMsg = msg;
  render();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = null; render(); }, 2200);
}

function header(title, sub) {
  const count = cartCount(s);
  const open = currentOrder(s);
  const buyer = s.session?.role === 'buyer';
  const roleName = buyer ? t('currentRoleBuyer') : `${t('currentRoleSeller')} · ${nm(MOCK_SHOPS[s.session?.shopId]?.name ?? '')}`;
  return `
  <div class="mockbar" role="note">${esc(t('mock'))}</div>
  <header class="top">
    <div style="flex:1">
      <h1>${esc(title)}<span class="sub">${esc(sub)}</span></h1>
    </div>
    ${buyer && open && isActive(open.status) && s.view !== 'order' ? `<button class="iconbtn" data-act="viewOrder">${esc(t('goOrder'))}</button>` : ''}
    <span class="role-pill">${esc(roleName)}</span>
    <button class="iconbtn" data-act="logout">${esc(t('switchRole'))}</button>
    <button class="iconbtn" data-act="lang" aria-label="${esc(A11Y[s.lang].lang)}">${s.lang === 'th' ? 'EN' : 'TH'}</button>
    ${buyer ? `<button class="iconbtn cartbtn" data-act="cart" aria-label="${esc(t('cart'))}">🧺 <span aria-hidden="true">${count || ''}</span>${count ? `<span class="badge">${count}</span>` : ''}</button>` : ''}
  </header>`;
}

function loginView() {
  return `<div class="login-page">
    <div class="login-brand"><span aria-hidden="true">🥬</span><div><h1 id="view-title" tabindex="-1">TanKin ทันกิ๋น</h1><p>${esc(t('loginTitle'))}</p></div></div>
    <section class="hero login-hero"><h2>${esc(t('heroTitle'))}</h2><p>${esc(t('loginBody'))}</p></section>
    <h2 class="login-heading">${esc(t('loginBuyer'))} / ${esc(t('loginSeller'))}</h2>
    <div class="role-grid">
      <article class="role-card buyer-card"><span class="role-icon">🧺</span><h3>${esc(t('buyerRole'))}</h3><p>${esc(t('buyerDemo'))}</p><button class="btn" data-act="loginBuyer">${esc(t('loginBuyer'))}</button></article>
      ${Object.entries(MOCK_SHOPS).map(([id,shop]) => `<article class="role-card"><span class="role-icon">🏪</span><h3>${esc(t('sellerRole'))}</h3><p>${esc(nm(shop.name))}</p><button class="btn ghost" data-act="loginSeller" data-v="${esc(id)}">${esc(t('loginSeller'))}</button></article>`).join('')}
    </div>
    <p class="demo-disclaimer">${esc(t('demoOnly'))}</p>
    <button class="back" data-act="resetDemo">${esc(t('demoReset'))}</button>
  </div>`;
}

function stockChip(p) {
  if (p.soldOut) return `<span class="stock out">${esc(t('out'))}</span>`;
  const cls = p.available <= 2 ? 'stock low' : 'stock';
  return `<span class="${cls}">${esc(t('left')(p.available))}</span>`;
}

function cooldownNotice() {
  const until = buyerCooldownUntil(s, s.customerId);
  const minutes = Math.ceil((until - now()) / 60_000);
  return minutes > 0 ? `<div class="alert cooldown-alert" role="status"><span>${esc(t('buyerCooldown'))} · ${esc(t('cooldownLeft')(minutes))}</span><div class="cooldown-actions"><button class="btn ghost sm" data-act="skip">${esc(t('simSkip'))}</button><button class="btn ghost sm" data-act="skipCooldown">${esc(t('skipCooldown'))}</button></div></div>` : '';
}

function home() {
  const all = listProducts(s);
  const q = search.trim().toLowerCase();
  const items = q
    ? all.filter((p) => nm(p.name).toLowerCase().includes(q) || nm(p.note).toLowerCase().includes(q))
    : all;
  return `${header(t('brand'), t('sub'))}
  ${cooldownNotice()}
  <section class="hero">
    <h2 id="view-title" tabindex="-1">${esc(t('heroTitle'))}</h2>
    <p>${esc(t('heroBody'))}</p>
  </section>
  <label class="search">
    <span aria-hidden="true">🔍</span>
    <input id="q" type="search" value="${esc(search)}" placeholder="${esc(t('searchPh'))}" aria-label="${esc(t('searchPh'))}">
  </label>
  <h3 class="sec">${esc(t('all'))}</h3>
  ${items.length === 0 ? `<div class="empty"><span class="big" aria-hidden="true">🥲</span><b>${esc(t('noResults'))}</b><p>${esc(t('noResultsBody'))}</p>
      <p><button class="btn ghost sm" style="margin-top:10px" data-act="clearSearch">${esc(t('browse'))}</button></p></div>` : `
  <div class="grid">
    ${items.map((p) => `
      <div class="card ${p.soldOut ? 'soldout' : ''}">
        <button class="prod" data-act="open" data-v="${p.id}" ${p.soldOut ? 'disabled' : ''} aria-label="${esc(nm(p.name))}">
          <span class="emoji" aria-hidden="true">${p.emoji}</span>
          <span>
            <span class="name">${esc(nm(p.name))}</span>
            <span class="note">${esc(nm(p.note))}</span>
            <span class="small">${stockChip(p)}</span>
          </span>
          <span style="text-align:right">
            <span class="price">${baht(p.price)}</span>
            <span class="full">${baht(p.fullPrice)}</span>
          </span>
        </button>
      </div>`).join('')}
  </div>`}`;
}

function product() {
  const p = productView(s, s.focusProductId);
  if (!p) return home();
  const inCart = p.inCart;
  const atMax = inCart >= p.available;
  return `${header(t('brand'), t('sub'))}
  <div class="detail">
    <button class="back" data-act="home">${esc(t('back'))}</button>
    <div class="detail-emoji" aria-hidden="true">${p.emoji}</div>
    <h2 id="view-title" tabindex="-1">${esc(nm(p.name))}</h2>
    <p class="note">${esc(nm(p.note))}</p>
    <div class="price-row"><span class="now">${baht(p.price)}</span><span class="was">${baht(p.fullPrice)}</span>${stockChip(p)}</div>
    <div class="safety">
      <h4>${esc(t('safety'))}</h4>
      <dl>
        <dt>${esc(t('packed'))}</dt><dd>${esc(nm(p.safety.packed))}</dd>
        <dt>${esc(t('consumeBy'))}</dt><dd>${esc(nm(p.safety.consumeBy))}</dd>
        <dt>${esc(t('storage'))}</dt><dd>${esc(nm(p.safety.storage))}</dd>
        <dt>${esc(t('allergens'))}</dt>
        <dd class="${p.safety.allergens === 'unknown' ? 'unknown' : ''}">${p.safety.allergens === 'unknown' ? esc(t('unknown')) : esc(nm(p.safety.allergens))}</dd>
      </dl>
      <p class="disclaimer">${esc(t('safetyNote'))}</p>
    </div>
    <div class="row between" style="margin:16px 0">
      <div class="qty" role="group" tabindex="-1" aria-label="${esc(A11Y[s.lang].qtyGroup)}">
        <button data-act="qty" data-v="${p.id}:-1" aria-label="${esc(A11Y[s.lang].dec)}" ${inCart <= 0 ? 'disabled' : ''}>−</button>
        <output>${inCart}</output>
        <button data-act="qty" data-v="${p.id}:1" aria-label="${esc(A11Y[s.lang].inc)}" ${atMax ? 'disabled' : ''}>+</button>
      </div>
      <span class="muted small">${inCart ? baht(inCart * p.price) : ''}</span>
    </div>
    ${inCart
      ? `<button class="btn" data-act="cart">${esc(t('goCart'))} · ${baht(inCart * p.price)}</button>`
      : `<button class="btn" data-act="qty" data-v="${p.id}:1" ${p.soldOut ? 'disabled' : ''}>${esc(p.soldOut ? t('out') : t('addToCart'))}</button>`}
  </div>`;
}

function cartView() {
  const c = cartSummary(s);
  const onCooldown = now() < buyerCooldownUntil(s, s.customerId);
  return `${header(t('brand'), t('sub'))}
  ${cooldownNotice()}
  <button class="back" data-act="home">${esc(t('back'))}</button>
  <h2 id="view-title" tabindex="-1" style="margin:4px 0 12px">${esc(t('cart'))}</h2>
  ${c.count === 0 ? `<div class="empty"><span class="big" aria-hidden="true">🧺</span><b>${esc(t('cartEmpty'))}</b>
      <p><button class="btn ghost sm" style="margin-top:12px" data-act="home">${esc(t('browse'))}</button></p></div>` : `
  <div class="card">
    ${c.lines.map((l) => `
      <div class="line">
        <span class="emoji" aria-hidden="true">${l.product.emoji}</span>
        <div>
          <p class="nm">${esc(nm(l.product.name))}</p>
          <p class="pr">${baht(l.product.price)} × ${l.qty} = ${baht(l.lineTotal)}</p>
        </div>
        <div class="qty">
          <button data-act="qty" data-v="${l.product.id}:-1" aria-label="${esc(A11Y[s.lang].dec)}">−</button>
          <output>${l.qty}</output>
          <button data-act="qty" data-v="${l.product.id}:1" aria-label="${esc(A11Y[s.lang].inc)}">+</button>
        </div>
      </div>`).join('')}
  </div>
  <div class="card" style="margin-top:12px">
    <div class="summary"><span>${esc(t('subtotal'))}</span><span>${baht(c.fullTotal)}</span></div>
    <div class="summary"><span>${esc(t('savings'))}</span><span>−${baht(c.fullTotal - c.total)}</span></div>
    <div class="summary total"><span>${esc(t('total'))}</span><span>${baht(c.total)}</span></div>
  </div>
  <div class="note-box">${esc(t('requestNote'))}</div>
  <button class="btn" data-act="request" ${onCooldown ? 'disabled' : ''}>${esc(onCooldown ? t('buyerCooldown') : t('requestBtn'))} · ${baht(c.total)}</button>
  <p style="text-align:center;margin-top:10px"><button class="back" data-act="clearCart">${esc(t('clear'))}</button></p>`}`;
}

function sellerOrderCard(order) {
  const statusText = {
    [STATUS.REQUESTED]: t('incoming'),
    [STATUS.HELD]: t('awaitingBuyer'),
    [STATUS.ARRIVED]: t('buyerArrived'),
    [STATUS.PAID]: t('stPaid'),
    [STATUS.CANCELLED]: t('stCancelled'),
    [STATUS.REJECTED]: t('stRejected'),
    [STATUS.EXPIRED]: t('stExpired'),
    [STATUS.NO_SHOW]: t('stNoShow'),
  }[order.status] ?? order.status;
  const items = order.items.map((line) => `${nm(line.name)} ×${line.qty}`).join(' · ');
  let actions = '';
  if (order.status === STATUS.REQUESTED) {
    actions = `<div class="row seller-actions"><button class="btn" data-act="sellerConfirm" data-v="${esc(order.id)}">${esc(t('confirm'))}</button><button class="btn danger" data-act="sellerReject" data-v="${esc(order.id)}">${esc(t('reject'))}</button></div>`;
  } else if (order.status === STATUS.HELD) {
    actions = `${countdownHtml(order)}<p class="muted small">${esc(t('awaitingBuyer'))}</p><button class="btn ghost" data-act="sellerArrived" data-v="${esc(order.id)}">${esc(t('markArrived'))}</button><button class="btn ghost sm" data-act="skip">${esc(t('simSkip'))}</button>`;
  } else if (order.status === STATUS.ARRIVED) {
    actions = `<div class="note-box">${esc(t('arrivedBody'))}</div><button class="btn" data-act="sellerComplete" data-v="${esc(order.id)}">${esc(t('completePickup'))}</button>`;
  }
  return `<article class="card seller-order">
    <div class="seller-order-head"><strong>#${esc(order.id)}</strong><span class="status-pill status-${esc(order.status)}">${esc(statusText)}</span></div>
    <p class="seller-items">${esc(items)}</p>
    <div class="kv"><span>${esc(t('total'))}</span><strong>${baht(order.total)}</strong></div>
    ${order.holdExpiresAt && order.status === STATUS.HELD ? `<p class="small muted">${esc(t('pickupDeadline'))}: ${new Date(order.holdExpiresAt).toLocaleTimeString(s.lang === 'th' ? 'th-TH' : 'en-US', { hour: '2-digit', minute: '2-digit' })}</p>` : ''}
    ${actions}
  </article>`;
}

function sellerView() {
  const shopId = s.session?.shopId;
  const shop = MOCK_SHOPS[shopId];
  if (!shop) return loginView();
  const orders = sellerOrders(s, shopId);
  const listings = MOCK_CATALOG.filter((product) => product.shopId === shopId);
  const pending = orders.filter((order) => order.status === STATUS.REQUESTED).length;
  return `${header(t('sellerTitle'), `${t('sellerShop')}: ${nm(shop.name)}`)}
    <section class="seller-welcome"><div><p class="eyebrow">${esc(t('sellerRole'))}</p><h2 id="view-title" tabindex="-1">${esc(nm(shop.name))}</h2><p>${esc(t('sellerDemo'))}</p></div><div class="seller-count"><strong>${pending}</strong><span>${esc(t('incoming'))}</span></div></section>
    <h3 class="sec">${esc(t('sellerOrders'))}</h3>
    ${orders.length ? `<div class="grid">${orders.map(sellerOrderCard).join('')}</div>` : `<div class="empty"><span class="big" aria-hidden="true">📥</span><b>${esc(t('sellerEmpty'))}</b></div>`}
    <h3 class="sec">${esc(t('sellerInventory'))}</h3>
    <div class="grid">${listings.map((listing) => {
      const p = productView(s, listing.id);
      const totalStock = s.world.products[listing.id]?.stock ?? 0;
      return `<article class="card inventory-card"><div><strong>${esc(nm(p.name))}</strong><p class="small muted">${esc(t('stockLabel'))}: ${p.available} · ${baht(p.price)}</p></div><div class="qty" role="group" aria-label="${esc(A11Y[s.lang].qtyGroup)}"><button data-act="sellerStock" data-v="${listing.id}:-1" aria-label="${esc(A11Y[s.lang].dec)}" ${totalStock <= (s.world.products[listing.id]?.reserved ?? 0) ? 'disabled' : ''}>−</button><output>${totalStock}</output><button data-act="sellerStock" data-v="${listing.id}:1" aria-label="${esc(A11Y[s.lang].inc)}">+</button></div></article>`;
    }).join('')}</div>
    <p class="demo-disclaimer">${esc(t('demoOnly'))} · ${esc(t('sellerNote'))}</p>`;
}

function countdownHtml(o) {
  if (o.status !== STATUS.HELD) return '';
  const msLeft = Math.max(0, (o.holdExpiresAt ?? 0) - now());
  const mm = String(Math.floor(msLeft / 60000)).padStart(2, '0');
  const ss = String(Math.floor((msLeft % 60000) / 1000)).padStart(2, '0');
  return `<div class="countdown" id="countdown" data-until="${o.holdExpiresAt}">${mm}:${ss}</div>
          <div class="small muted">${esc(t('holdLeft'))}</div>`;
}

const TERMINAL = {
  [STATUS.CANCELLED]: ['stCancelled', 'stCancelledBody', '🧺'],
  [STATUS.EXPIRED]: ['stExpired', 'stExpiredBody', '⌛'],
  [STATUS.REJECTED]: ['stRejected', 'stRejectedBody', '🚫'],
  [STATUS.NO_SHOW]: ['stNoShow', 'stNoShowBody', '⌛'],
};

function orderView() {
  const o = currentOrder(s);
  if (!o) return home();
  const stepIndex = { [STATUS.REQUESTED]: 0, [STATUS.HELD]: 1, [STATUS.ARRIVED]: 2, [STATUS.PAID]: 3 }[o.status] ?? 0;
  const term = TERMINAL[o.status];
  const itemsTxt = o.items.map((l) => `${nm(l.name)} ×${l.qty}`).join(', ');

  const head = `
    ${stepIndex >= 0 && !term ? `<div class="steps">${t('steps').map((x, k) => `<div class="${k < stepIndex ? 'done' : k === stepIndex ? 'cur' : ''}"><i>${k < stepIndex ? '✓' : k + 1}</i>${esc(x)}</div>`).join('')}</div>` : ''}
    <div class="card status-card" aria-live="polite">
      ${term
        ? `<span class="big" aria-hidden="true">${term[2]}</span><h2 id="view-title" tabindex="-1">${esc(t(term[0]))}</h2><p>${esc(t(term[1]))}</p>`
        : `<span class="big" aria-hidden="true">${o.status === STATUS.REQUESTED ? '⏳' : o.status === STATUS.HELD ? '✅' : o.status === STATUS.ARRIVED ? '🏪' : '🎉'}</span>
           <h2 id="view-title" tabindex="-1">${esc(t({ [STATUS.REQUESTED]: 'stRequested', [STATUS.HELD]: 'stHeld', [STATUS.ARRIVED]: 'stArrived', [STATUS.PAID]: 'stPaid' }[o.status]))}</h2>
           <p>${esc(t({ [STATUS.REQUESTED]: 'stRequestedBody', [STATUS.HELD]: 'stHeldBody', [STATUS.ARRIVED]: 'stArrivedBody', [STATUS.PAID]: 'stPaidBody' }[o.status]))}</p>
           ${countdownHtml(o)}`}
    </div>`;

  const body = `
    <div class="card" style="margin-top:12px">
      ${o.status === STATUS.HELD || o.status === STATUS.ARRIVED ? `<div class="small muted" style="text-align:center">${esc(t('yourCode'))}</div><div class="code" aria-label="${esc(t('yourCode'))}">${esc(o.code)}</div>` : ''}
      <div class="kv"><span>${esc(t('items'))}</span><span style="text-align:right;max-width:60%">${esc(itemsTxt)}</span></div>
      <div class="kv"><span>#${esc(o.id)}</span><span><b>${baht(o.total)}</b> · ${esc(t('total'))}</span></div>
    </div>
    <div class="note-box">${esc(t('buyerPaymentNote'))}</div>`;

  const canCancel = o.status === STATUS.REQUESTED || o.status === STATUS.HELD;
  const buyerAction = o.status === STATUS.HELD
    ? `<button class="btn" data-act="buyerArrive">${esc(t('buyerArrive'))}</button><div class="demo-time-control"><span>${esc(t('demoOnly'))}</span><button class="back" data-act="skip">${esc(t('simSkip'))}</button></div>`
    : o.status === STATUS.ARRIVED
      ? `<div class="note-box">${esc(t('awaitingShop'))}</div>`
      : '';
  return `${header(t('brand'), t('sub'))}
  <button class="back" data-act="home">${esc(t('back'))}</button>
  ${head}
  ${[STATUS.EXPIRED, STATUS.NO_SHOW].includes(o.status) ? cooldownNotice() : ''}
  ${body}
  ${canCancel ? `<button class="btn danger" data-act="cancel" style="margin-top:12px">${esc(t('cancel'))}</button>` : ''}
  ${buyerAction}
  ${!isActive(o.status) ? `<button class="btn" data-act="ack" style="margin-top:14px">${esc(t('restart'))}</button>` : ''}`;
}

/** Remember which control had focus so a re-render does not dump the user on <body>. */
function focusKeyOf(el) {
  if (!el || el === document.body || el === document.documentElement) return null;
  if (el.id) return { id: el.id };
  if (el.dataset?.act) return { act: el.dataset.act, v: el.dataset.v ?? '' };
  return null;
}

function restoreFocus(key) {
  if (!key) return false;
  let el = null;
  if (key.id) {
    el = document.getElementById(key.id);
  } else if (key.act) {
    const v = key.v.replace(/["\\]/g, '\\$&');
    el = document.querySelector(`[data-act="${key.act}"][data-v="${v}"]`);
  }
  if (el && !el.disabled) {
    el.focus({ preventScroll: true });
    if (el.tagName === 'INPUT') {
      const n = el.value.length;
      try { el.setSelectionRange(n, n); } catch { /* not a text input */ }
    }
    return true;
  }
  if (el) {
    // Control became disabled at a limit — keep the user in the same group.
    const group = el.closest('.qty');
    if (group) {
      group.focus({ preventScroll: true });
      return true;
    }
  }
  return false;
}

let lastRoute = null;

function render({ persist = true } = {}) {
  const focusKey = focusKeyOf(document.activeElement);
  const route = `${s.session?.role ?? 'login'}:${s.session?.shopId ?? ''}:${s.view}:${s.orderId ?? ''}`;
  const isFirstRender = lastRoute === null;
  const routeChanged = !isFirstRender && route !== lastRoute;
  const view = !s.session
    ? loginView()
    : s.session.role === 'seller'
      ? sellerView()
      : s.view === 'product' ? product() : s.view === 'cart' ? cartView() : s.view === 'order' ? orderView() : home();
  document.getElementById('app').innerHTML = `
    ${view}
    <div id="alerts" aria-live="assertive">${s.lastError ? `<div class="alert">${esc(messageFor(s.lastError, s.lang))}</div>` : ''}</div>
    ${toastMsg ? `<div class="toast" role="status">${esc(toastMsg)}</div>` : ''}`;
  lastRoute = route;
  if (persist) saveDemoState(s, storage);
  if (routeChanged) {
    document.getElementById('view-title')?.focus({ preventScroll: true });
  } else if (focusKey && !restoreFocus(focusKey)) {
    document.getElementById('view-title')?.focus({ preventScroll: true });
  }
}

function act(fn) {
  const r = fn();
  if (r && r.ok === false && r.error) s.lastError = r.error;
  else if (r && r.ok) s.lastError = null;
  render();
  return r;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const actName = el.dataset.act;
  const v = el.dataset.v ?? '';
  s.lastError = null;

  switch (actName) {
    case 'loginBuyer':
      demoLogin(s, 'buyer');
      search = '';
      document.documentElement.lang = s.lang;
      render();
      break;
    case 'loginSeller':
      demoLogin(s, 'seller', v);
      search = '';
      document.documentElement.lang = s.lang;
      render();
      break;
    case 'logout':
      demoLogout(s);
      render();
      break;
    case 'resetDemo':
      if (window.confirm(s.lang === 'th' ? 'ล้างออเดอร์และสต็อกทดลองทั้งหมดหรือไม่?' : 'Clear all demo orders and stock?')) {
        storage?.removeItem(DEMO_STORAGE_KEY);
        Object.assign(s, createStore({ now: 0 }));
        search = '';
        render();
      }
      break;
    case 'lang':
      s.lang = s.lang === 'th' ? 'en' : 'th';
      document.documentElement.lang = s.lang;
      render();
      break;
    case 'home':
      s.view = 'home';
      s.focusProductId = null;
      render();
      break;
    case 'clearSearch':
      search = '';
      render();
      break;
    case 'open':
      s.focusProductId = v;
      s.view = 'product';
      render();
      break;
    case 'qty': {
      const [id, d] = v.split(':');
      const r = addToCart(s, id, Number(d));
      if (r.ok) s.lastError = null;
      else if (r.error) s.lastError = r.error;
      render();
      break;
    }
    case 'cart':
      if (s.session?.role === 'buyer') { s.view = 'cart'; render(); }
      break;
    case 'clearCart':
      s.cart = { shopId: null, qty: {} };
      render();
      break;
    case 'request': {
      const r = act(() => placeRequest(s, now()));
      if (r.ok) toast(t('requested'));
      break;
    }
    case 'viewOrder':
      if (s.session?.role === 'buyer') { s.view = 'order'; render(); }
      break;
    case 'skipCooldown': {
      const r = act(() => demoSkipCooldown(s, now()));
      if (r.ok) toast(t('cooldownSkipped'));
      break;
    }
    case 'buyerArrive': act(() => buyerMarkArrived(s, now())); break;
    case 'sellerConfirm': act(() => sellerConfirmOrder(s, s.session?.shopId, v, now())); break;
    case 'sellerReject': act(() => sellerRejectOrder(s, s.session?.shopId, v, 'shop_rejected', now())); break;
    case 'sellerArrived': act(() => sellerMarkArrived(s, s.session?.shopId, v, now())); break;
    case 'sellerComplete': act(() => sellerCompletePickup(s, s.session?.shopId, v, now(), 'cash')); break;
    case 'sellerStock': {
      const [productId, delta] = v.split(':');
      const current = s.world.products[productId]?.stock ?? 0;
      const r = updateShopStock(s, s.session?.shopId, productId, Math.max(0, current + Number(delta)));
      if (!r.ok) s.lastError = r.error;
      render();
      break;
    }
    case 'skip': {
      s.demoElapsedOffsetMs += 10 * 60 * 1000;
      const r = refresh(s, now());
      if (r.currentExpired) s.lastError = ERR.HOLD_EXPIRED;
      render();
      break;
    }
    case 'cancel':
      act(() => cancelOrder(s, now()));
      break;
    case 'ack':
      acknowledgeOrder(s);
      render();
      break;
    default:
      break;
  }
});

// demo clock: elapsed offset is persisted so accelerated time survives reloads.

document.addEventListener('input', (e) => {
  if (e.target.id === 'q') {
    search = e.target.value;
    render();
  }
});

window.addEventListener('storage', (event) => {
  if (event.key !== DEMO_STORAGE_KEY) return;
  const saved = loadDemoState(storage);
  if (!saved) return;
  s.world = saved.world;
  s.clockStartedAt = saved.clockStartedAt ?? (Date.now() - (saved.world.now ?? 0));
  s.demoElapsedOffsetMs = saved.demoElapsedOffsetMs ?? 0;
  s.cart = saved.cart ?? { shopId: null, qty: {} };
  s.orderId = saved.orderId ?? null;
  s.seq = saved.seq ?? 1000;
  s.lang = saved.lang ?? 'th';
  s.session = saved.session ?? null;
  s.customerId = saved.customerId ?? 'demo-buyer';
  s.view = s.session?.role === 'seller' ? 'seller' : (s.orderId ? 'order' : 'home');
  document.documentElement.lang = s.lang;
  render({ persist: false });
});

let lastCooldownMinute = null;
setInterval(() => {
  const o = currentOrder(s);
  if (o?.status === STATUS.HELD) {
    const msLeft = Math.max(0, (o.holdExpiresAt ?? 0) - now());
    const el = document.getElementById('countdown');
    if (el) {
      const mm = String(Math.floor(msLeft / 60000)).padStart(2, '0');
      const ss = String(Math.floor((msLeft % 60000) / 1000)).padStart(2, '0');
      el.textContent = `${mm}:${ss}`;
    }
    if (msLeft <= 0) {
      refresh(s, now());
      s.lastError = ERR.HOLD_EXPIRED;
      render();
    }
  }
  if (s.session?.role === 'buyer' && ['home', 'cart'].includes(s.view)) {
    const minutes = Math.max(0, Math.ceil((buyerCooldownUntil(s, s.customerId) - now()) / 60000));
    if (minutes !== lastCooldownMinute) {
      lastCooldownMinute = minutes;
      render();
    }
  }
}, 1000);

render();
