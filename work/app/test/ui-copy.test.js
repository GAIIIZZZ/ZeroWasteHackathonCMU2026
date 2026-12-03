import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { A11Y, PAID_COPY } from '../src/ui/copy.js';

const appSrc = await readFile(new URL('../src/ui/app.js', import.meta.url), 'utf8');

test('QA-UI-01: paid copy makes no unverified waste-reduction claim', () => {
  const claim = /ขยะ|waste|carbon|co2|ลดการปล่อย|saved the planet/i;
  for (const lang of ['th', 'en']) {
    assert.doesNotMatch(PAID_COPY[lang].body, claim, `${lang} paid body must stay neutral`);
    assert.doesNotMatch(PAID_COPY[lang].title, claim, `${lang} paid title must stay neutral`);
  }
  assert.equal(PAID_COPY.th.body, 'ขอบคุณที่มารับสินค้า');
  assert.equal(PAID_COPY.en.body, 'Thanks for picking up your order.');
  assert.doesNotMatch(appSrc, /ลดขยะอาหาร|cutting food waste/);
});

test('QA-UI-03: every accessible name exists in both languages', () => {
  const keys = Object.keys(A11Y.th);
  assert.deepEqual(keys.sort(), Object.keys(A11Y.en).sort());
  for (const k of keys) {
    assert.ok(A11Y.th[k].trim().length > 0, `th.${k} must not be empty`);
    assert.ok(A11Y.en[k].trim().length > 0, `en.${k} must not be empty`);
  }
  assert.equal(A11Y.th.qtyGroup, 'จำนวน');
  assert.equal(A11Y.th.dec, 'ลดจำนวน');
  assert.equal(A11Y.th.inc, 'เพิ่มจำนวน');
  assert.notEqual(A11Y.th.inc, A11Y.en.inc, 'Thai mode must not fall back to English');
});

test('QA-UI-03: the UI reads labels from the copy module', () => {
  assert.match(appSrc, /A11Y\[s\.lang\]\.qtyGroup/);
  assert.match(appSrc, /A11Y\[s\.lang\]\.dec/);
  assert.match(appSrc, /A11Y\[s\.lang\]\.inc/);
  assert.match(appSrc, /A11Y\[s\.lang\]\.lang/);
  assert.doesNotMatch(appSrc, /aria-label="(quantity|decrease|increase)"/);
});

test('QA-UI-02: focus is captured and restored around every re-render', () => {
  assert.match(appSrc, /focusKeyOf\(document\.activeElement\)/);
  assert.match(appSrc, /restoreFocus\(focusKey\)/);
});

// --- internal walkthrough follow-up (IR-WALK-01–03) --------------------------

test('IR-WALK-02: the no-results state offers an explicit way back to all listings', () => {
  assert.match(appSrc, /data-act="clearSearch"/);
  assert.match(appSrc, /case 'clearSearch':/);
  assert.equal((appSrc.match(/id="view-title"/g) ?? []).length, 7, 'login, buyer, seller, order, and terminal views need focusable headings');
});

test('IR-WALK-03: navigation moves focus to the new screen heading', () => {
  assert.ok(appSrc.includes("s.session?.role ?? 'login'"), 'route key should include active role');
  assert.ok(appSrc.includes('if (routeChanged)'), 'view changes should be detected');
  assert.ok(appSrc.includes("getElementById('view-title')?.focus"), 'new view heading should receive focus');
  assert.ok(appSrc.includes('lastRoute = route;'), 'current route should be tracked');
});

test('IR-WALK-04: an action that removes the focused control lands on the heading, not <body>', () => {
  assert.match(appSrc, /function restoreFocus\(key\) \{\s*if \(!key\) return false;/);
  assert.match(appSrc, /return true;/);
  assert.match(appSrc, /else if \(focusKey && !restoreFocus\(focusKey\)\)/);
  assert.equal((appSrc.match(/getElementById\('view-title'\)\?\.focus/g) ?? []).length, 2,
    'both route changes and removed-control actions must move focus to the heading');
});

test('IR-WALK-05: the first render must not steal focus', () => {
  assert.match(appSrc, /if \(routeChanged\)/);
  assert.match(appSrc, /if \(routeChanged\)\s*\{[\s\S]*?getElementById\('view-title'\)\?\.focus/);
  assert.match(appSrc, /if \(focusKey && !restoreFocus\(focusKey\)\)/);
});

test('buyer order screen clearly marks payment and pickup as simulated', () => {
  assert.ok(appSrc.includes("buyerPaymentNote: 'การรับสินค้าและยอดชำระในเดโมเป็นการจำลอง ไม่มีการเรียกเก็บเงินจริง'"));
  assert.ok(appSrc.includes("buyerPaymentNote: 'Pickup and payment are simulated; no real charge is collected.'"));
  assert.ok(appSrc.includes("esc(t('buyerPaymentNote'))"), 'order screen must display the simulation note');
});

test('cooldown notice keeps fast-forward and demo-only skip actions in both languages', () => {
  assert.ok(appSrc.includes("skipCooldown: 'ข้ามเวลาพัก (เดโม)'"));
  assert.ok(appSrc.includes("skipCooldown: 'Skip cooldown (demo)'"));
  const cooldownBlock = appSrc.slice(appSrc.indexOf('function cooldownNotice'), appSrc.indexOf('function home'));
  assert.ok(cooldownBlock.includes('data-act="skip"'), 'cooldown notice should keep the +10-minute fast-forward control');
  assert.ok(appSrc.includes('data-act="skipCooldown"'), 'cooldown bypass button is missing');
  assert.ok(appSrc.includes("case 'skipCooldown':"), 'cooldown bypass handler is missing');
});

test('role-based demo has a buyer gate and a separate seller order desk', () => {
  assert.ok(appSrc.includes('function loginView('), 'buyer/seller role gate is missing');
  assert.ok(appSrc.includes('data-act="loginBuyer"'), 'buyer entry is missing');
  assert.ok(appSrc.includes('data-act="loginSeller"'), 'seller entry is missing');
  assert.ok(appSrc.includes('function sellerView('), 'seller dashboard is missing');
  assert.ok(appSrc.includes('data-act="sellerConfirm"'), 'seller confirmation action is missing');
  assert.ok(appSrc.includes('data-act="sellerReject"'), 'seller rejection action is missing');
  assert.ok(appSrc.includes('data-act="sellerComplete"'), 'seller handoff action is missing');
  assert.ok(appSrc.includes('buyerMarkArrived, sellerCompletePickup'), 'buyer arrival action must be imported');
  assert.ok(appSrc.includes("demoLogin(s, 'buyer'"), 'buyer login handler is missing');
  assert.ok(appSrc.includes("demoLogin(s, 'seller'"), 'seller login handler is missing');
});
