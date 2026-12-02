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
  assert.equal((appSrc.match(/id="view-title"/g) ?? []).length, 5, 'every screen owns a focusable heading');
});

test('IR-WALK-03: navigation moves focus to the new screen heading', () => {
  assert.match(appSrc, /const route = `\$\{s\.view\}:\$\{s\.orderId \?\? ''\}`/);
  assert.match(appSrc, /if \(routeChanged\)/);
  assert.match(appSrc, /getElementById\('view-title'\)\?\.focus/);
  assert.match(appSrc, /lastRoute = route;/);
});

test('IR-WALK-04: an action that removes the focused control lands on the heading, not <body>', () => {
  assert.match(appSrc, /function restoreFocus\(key\) \{\s*if \(!key\) return false;/);
  assert.match(appSrc, /return true;/);
  assert.match(appSrc, /else if \(focusKey && !restoreFocus\(focusKey\)\)/);
  assert.equal((appSrc.match(/getElementById\('view-title'\)\?\.focus/g) ?? []).length, 2,
    'both route changes and removed-control actions must move focus to the heading');
});

test('IR-WALK-05: the first render must not steal focus', () => {
  assert.match(appSrc, /const isFirstRender = lastRoute === null;/);
  assert.match(appSrc, /const routeChanged = !isFirstRender && route !== lastRoute;/);
  assert.match(appSrc, /focusKey && !restoreFocus\(focusKey\)/, 'fallback must be gated on an existing focus key');
});
