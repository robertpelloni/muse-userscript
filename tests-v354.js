// tests-v354.js — main v3.54 "instant landings".
//
// Robert's seat report, Dec 31, 2026: "userscript jump
// to bottom button does not work" (on v3.53).
//
// ROOT CAUSE under test: every script landing writes
// el.scrollTop and reads it back synchronously to
// re-base the defensive hold (applyMove). On a scroller
// whose computed scroll-behavior is smooth, the
// assignment ANIMATES: the read-back returns the
// pre-animation position, the hold re-bases at the
// jump's START, and the animation's later steps arrive
// after the 900 ms attribution window (USER_GRACE_MS)
// as unattributed downward moves, which rule 2's
// RESTORE branch writes back to the start — the
// landing is cancelled. The old harness modeled every
// assignment as instant, so it could never see this.
//
// THE MODEL (the new part): the fake scroller's
// scrollTop is a property with a real animation model.
//   - effective behavior = the element's INLINE
//     style.scrollBehavior when set, else the tab's
//     configured stylesheet behavior ('smooth' here).
//   - a raw assignment under 'smooth' does NOT move
//     the position: it records an in-flight target;
//     the getter keeps returning the in-flight
//     position. The test steps a virtual clock
//     (model.step()): each step closes a third of the
//     remaining distance and fires a scroll event on
//     the scroller, exactly as a browser does during
//     an animated scroll.
//   - an assignment while the inline behavior is
//     'auto' lands instantly and clears any target.
// That is the whole browser contract the fix relies
// on, stated as a fake: v3.54's setTopInstant forces
// 'auto' inline for the instant of each write.
//
// SECTIONS:
//   statics — version, ready line, helper, hook.
//   landing x2 geometries (smooth sheet) — the dwell
//     bottom jump lands on the bottom SYNCHRONOUSLY,
//     in exactly one write, with no animation started;
//     the hold re-bases AT the bottom; scroll events
//     during and after the grace window change
//     nothing; no RESTORE entry is logged.
//   control x2 geometries — the model CAN express the
//     old failure: a raw (v3.53-style) assignment of
//     the bottom under the smooth model, given an
//     attribution window (api.authorize, standing in
//     for the old land()'s noteUser grace), animates;
//     its steps are first adopted as attributed
//     re-bases, then — past the window — rule 2's
//     RESTORE cancels the landing and the view ends
//     at the defended position, not the bottom.
//   landing (auto sheet) — with an already-instant
//     stylesheet the same jump lands exactly as
//     before: the fix changes nothing there.
//   law — wheel at a boundary passes through with NO
//     preventDefault when no move is possible (both
//     geometries, both ends); one wheel step moves
//     exactly one step; PgDn/PgUp at a boundary with
//     physics OFF are not eaten; tapping the real
//     strip's bottom button lands at the bottom and
//     focus stays in the composer; simulated content
//     growth while scrolled up produces ZERO scroll
//     writes and leaves the view unmoved.
//
// The harness is tests-v353's (jsdom tabs, per-tab GM,
// resolving fetch before eval, staged rects), with the
// scroller's scrollTop replaced by the model above.
const fs = require('fs');
const { JSDOM } = require('/home/hatch/workspace/veilid-fix-check/node_modules/jsdom');
const DIR = '/home/hatch/workspace/userscript-v3/';
const SHIPPED = fs.readFileSync(DIR + 'muse-no-scroll-jump.user.js', 'utf8');
const HOOK = fs.readFileSync(DIR + 'muse-learn-hook.user.js', 'utf8');

function variant(src) {
  const lines = src.split('\n');
  let n = 0;
  const focusStart = lines.findIndex(l =>
    l.includes('v3.39 — Composer focus'));
  for (let i = 13; i < lines.length; i++) {
    if (i < 1600 || (focusStart >= 0 && i >= focusStart)) {
      if (lines[i].includes('!e.isTrusted')) {
        lines[i] = lines[i].split('!e.isTrusted').join('false');
        n++;
      }
    }
  }
  return { src: lines.join('\n'), n };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
let pass = 0, failCount = 0;
const ok = (cond, name) => {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { failCount++; console.log('  FAIL ' + name); }
};

const UA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const MH = 100, VH = 500;
const msgsHtml = n => {
  let out = '';
  for (let i = 0; i < n; i++)
    out += '<div class="msg">message ' + i + ' unique-' + i + '</div>';
  return out;
};
function htmlFor(n, geometry) {
  const flex = geometry === 'reversed'
    ? 'flex-direction:column-reverse' : 'flex-direction:column';
  return '<!DOCTYPE html><html><head></head><body>' +
  '<div id="column">' +
    '<div id="scroller" style="overflow-y:auto;line-height:20px' +
      ';display:flex;' + flex + '">' +
      '<div id="wrap">' + msgsHtml(n) + '</div>' +
    '</div>' +
    '<div id="composerbar">' +
      '<div id="composer" contenteditable="true"></div>' +
      '<button id="mic" aria-label="Microphone"></button>' +
      '<button id="send" aria-label="Send"></button>' +
    '</div>' +
  '</div>' +
  '</body></html>';
}

// The animated-assignment scroller model. See the
// header: effective behavior is the inline
// style.scrollBehavior when set, else the tab's
// stylesheet behavior.
function installModel(w, scroller, geometry, sheet) {
  let pos = 0, target = null, writes = 0;
  const clamp = x => {
    const span = Math.max(0,
      scroller.scrollHeight - scroller.clientHeight);
    return geometry === 'reversed'
      ? Math.min(0, Math.max(-span, x))
      : Math.min(span, Math.max(0, x));
  };
  Object.defineProperty(scroller, 'scrollTop', {
    configurable: true,
    get: () => pos,
    set: x => {
      writes++;
      const t = clamp(x);
      const eff = scroller.style.scrollBehavior || sheet;
      if (eff === 'smooth' && t !== pos) target = t;
      else { pos = t; target = null; }
    }
  });
  return {
    get writes() { return writes; },
    inFlight: () => target !== null,
    setPos: x => { pos = clamp(x); target = null; },
    step: () => {
      if (target === null) return false;
      const rem = target - pos;
      const d = Math.abs(rem) <= 30 ? rem
        : Math.sign(rem) * Math.ceil(Math.abs(rem) / 3);
      pos += d;
      if (pos === target) target = null;
      scroller.dispatchEvent(new w.Event('scroll', { bubbles: true }));
      return true;
    }
  };
}

function buildTab(src, opts) {
  opts = opts || {};
  const geometry = opts.geometry || 'reversed';
  const sheet = opts.sheet || 'smooth';
  const dom = new JSDOM(htmlFor(30, geometry), {
    url: 'https://muse.ai/chat/' + UA,
    runScripts: 'dangerously', pretendToBeVisual: true
  });
  const w = dom.window, d = w.document;
  const gm = new Map();
  w.GM_registerMenuCommand = () => {};
  w.GM_setValue = (k, v) => gm.set(k, v);
  w.GM_getValue = (k, dv) => gm.has(k) ? gm.get(k) : dv;
  w.GM_setClipboard = () => {};
  w.fetch = () => Promise.resolve({ ok: true, status: 200 });
  w.Element.prototype.scrollTo = function (arg) {
    if (arg && typeof arg.top === 'number') this.scrollTop = arg.top;
  };
  w.Element.prototype.scrollBy = function () {};
  w.Element.prototype.scrollIntoView = function () {};
  w.IntersectionObserver = class {
    observe() {} unobserve() {} disconnect() {}
  };
  const rects = new Map();
  const rectOf = el => rects.get(el) ||
    { top: 0, left: 0, right: 100, bottom: 40, width: 100, height: 40, x: 0, y: 0 };
  w.Element.prototype.getBoundingClientRect = function () { return rectOf(this); };
  w.Element.prototype.getClientRects = function () { return [rectOf(this)]; };
  const geom = (el, o) => {
    if (!el) return;
    for (const k of ['scrollHeight', 'clientHeight', 'clientWidth'])
      if (o[k] != null)
        Object.defineProperty(el, k, { value: o[k], configurable: true });
    if (o.rect) rects.set(el, o.rect);
  };
  const R = (left, top, width, height) =>
    ({ left, top, width, height, right: left + width,
       bottom: top + height, x: left, y: top });
  geom(d.body, { rect: R(0, 0, 1400, 1000) });
  geom(d.documentElement, { rect: R(0, 0, 1400, 1000) });
  geom(d.getElementById('column'), { rect: R(300, 0, 700, 1000) });
  geom(d.getElementById('composerbar'), { rect: R(300, 900, 700, 60) });
  geom(d.getElementById('composer'), { rect: R(300, 900, 600, 50) });
  const scroller = d.getElementById('scroller');
  geom(scroller, { scrollHeight: 30 * MH, clientHeight: VH, clientWidth: 600,
    rect: R(300, 0, 600, VH) });
  const model = installModel(w, scroller, geometry, sheet);
  if (opts.beforeEval) opts.beforeEval(w, d);
  w.eval(src);
  return { w, d, gm, model,
    composer: d.getElementById('composer'), scroller };
}

const api = P => P.w.__museScroll337;
const diag = P => P.w.__museScrollDiag;
const SPAN = 30 * MH - VH; // 2500
const GEO = {
  reversed: { start: -2000, bottom: 0, far: -SPAN },
  standard: { start: 500, bottom: SPAN, far: 0 }
};
const scrollEv = P =>
  P.scroller.dispatchEvent(new P.w.Event('scroll', { bubbles: true }));
const waitFor = async (fn, ms) => {
  const t0 = Date.now();
  for (;;) {
    const r = fn();
    if (r) return r;
    if (Date.now() - t0 > (ms || 3000)) return null;
    await sleep(80);
  }
};

// The v3.54 landing, run in one geometry.
async function landingRun(V, geometry, sheet) {
  const G = GEO[geometry];
  const P = buildTab(V.src, { geometry, sheet });
  await sleep(300);
  api(P).land(P.scroller, G.start);
  ok(P.scroller.scrollTop === G.start,
     geometry + '/' + sheet + ': the setup land is instant ' +
     '(pos ' + P.scroller.scrollTop + ', want ' + G.start + ')');
  ok(api(P).state().holdTop === G.start,
     geometry + '/' + sheet + ': the hold is based at the start');
  diag(P).clear();
  const w0 = P.model.writes;
  P.w.__museDwell331.bottom();
  ok(P.scroller.scrollTop === G.bottom,
     geometry + '/' + sheet + ': jump-to-bottom lands on the ' +
     'bottom SYNCHRONOUSLY (pos ' + P.scroller.scrollTop + ')');
  ok(P.model.inFlight() === false,
     geometry + '/' + sheet + ': the landing started no animation');
  ok(P.model.writes - w0 === 1,
     geometry + '/' + sheet + ': the landing was exactly one ' +
     'scroll write (got ' + (P.model.writes - w0) + ')');
  const st = api(P).state();
  ok(st.holdAtBottom === true && st.holdTop === G.bottom,
     geometry + '/' + sheet + ': the hold re-based AT the bottom');
  ok(P.scroller.style.scrollBehavior === '',
     geometry + '/' + sheet + ': the inline scroll-behavior ' +
     'was handed back after the write');
  scrollEv(P); // the browser's own notification of the jump
  for (let i = 0; i < 5; i++) { P.model.step(); await sleep(30); }
  await sleep(1000); // past USER_GRACE_MS (900 ms)
  scrollEv(P);
  ok(P.scroller.scrollTop === G.bottom,
     geometry + '/' + sheet + ': still on the bottom after ' +
     'the attribution window closed');
  ok(!diag(P).entries().some(e => e.indexOf('RESTORE') !== -1),
     geometry + '/' + sheet + ': no rule-2 RESTORE fired ' +
     'against the landing');
  P.w.close();
}

// The control: the same model, the v3.53 write. The
// landing must NOT survive — this is what proves the
// model can express the seat failure at all.
async function controlRun(V, geometry) {
  const G = GEO[geometry];
  const P = buildTab(V.src, { geometry, sheet: 'smooth' });
  await sleep(300);
  api(P).land(P.scroller, G.start);
  diag(P).clear();
  // An attribution window standing in for the old
  // land()'s noteUser() grace (DEST_MS machinery: the
  // same userAttributed() term, a shorter fuse).
  api(P).authorize(600);
  // The v3.53 write itself: a raw assignment of the
  // bottom, no scroll-behavior forcing — exactly what
  // v3.53's applyMove did on a smooth scroller.
  P.scroller.scrollTop = G.bottom;
  ok(P.scroller.scrollTop === G.start,
     geometry + ' control: the raw write did not move the ' +
     'view — the read-back is still the start (the ' +
     'defect\u2019s first half)');
  ok(P.model.inFlight() === true,
     geometry + ' control: an animation is in flight');
  let steps = 0;
  while (P.model.inFlight() && steps < 40) {
    P.model.step();
    steps++;
    await sleep(120);
  }
  ok(P.scroller.scrollTop !== G.bottom,
     geometry + ' control: the animated landing did NOT ' +
     'survive (ended at ' + P.scroller.scrollTop + ' after ' +
     steps + ' steps, bottom is ' + G.bottom + ')');
  ok(diag(P).entries().some(e => e.indexOf('RESTORE') !== -1),
     geometry + ' control: rule 2\u2019s RESTORE is what ' +
     'cancelled it');
  ok(P.scroller.scrollTop === api(P).state().holdTop,
     geometry + ' control: the view rests at the defended ' +
     'position the restore wrote back');
  P.w.close();
}

(async () => {
  const V = variant(SHIPPED);
  console.log('== static ==');
  ok(SHIPPED.indexOf('// @version      3.54') !== -1,
     'shipped file is v3.54');
  ok(SHIPPED.indexOf('module scroll control (v3.54) ready') !== -1,
     'scroll module ready line is v3.54');
  ok(SHIPPED.indexOf('const setTopInstant = (el, v) => {') !== -1,
     'setTopInstant helper present');
  ok(SHIPPED.indexOf('setTopInstant(el, clampTop(el, top));') !== -1 &&
     SHIPPED.indexOf('setTopInstant(el, clampTop(el, pos));') !== -1 &&
     SHIPPED.indexOf('setTopInstant(el, holdTop);') !== -1,
     'applyMove / physWrite / restore route through it');
  ok(HOOK.indexOf("var HOOK_V = '1.2';") !== -1,
     'the learn hook is untouched (stays v1.2)');
  ok(V.n >= 5, 'variant: trust terms neutralized (got ' + V.n + ')');

  console.log('== landing on a SMOOTH scroller: reversed ==');
  await landingRun(V, 'reversed', 'smooth');
  console.log('== landing on a SMOOTH scroller: standard ==');
  await landingRun(V, 'standard', 'smooth');

  console.log('== control: the v3.53 write, same model ==');
  await controlRun(V, 'reversed');
  await controlRun(V, 'standard');

  console.log('== landing on an AUTO scroller (unchanged world) ==');
  await landingRun(V, 'reversed', 'auto');
  await landingRun(V, 'standard', 'auto');

  console.log('== law: wheel at a boundary is never eaten ==');
  for (const geometry of ['reversed', 'standard']) {
    const G = GEO[geometry];
    const P = buildTab(V.src, { geometry, sheet: 'smooth' });
    await sleep(300);
    api(P).land(P.scroller, G.bottom);
    const msg = P.d.querySelector('.msg');
    const evB = new P.w.WheelEvent('wheel',
      { bubbles: true, cancelable: true, deltaY: 120, deltaMode: 0 });
    msg.dispatchEvent(evB);
    ok(evB.defaultPrevented === false &&
       P.scroller.scrollTop === G.bottom,
       geometry + ': wheel toward the bottom AT the bottom ' +
       'passes through untouched');
    api(P).land(P.scroller, G.far);
    const evF = new P.w.WheelEvent('wheel',
      { bubbles: true, cancelable: true, deltaY: -120, deltaMode: 0 });
    msg.dispatchEvent(evF);
    ok(evF.defaultPrevented === false &&
       P.scroller.scrollTop === G.far,
       geometry + ': wheel toward the far end AT the far end ' +
       'passes through untouched');
    P.w.close();
  }

  console.log('== law: one wheel step is exactly one step ==');
  for (const geometry of ['reversed', 'standard']) {
    const G = GEO[geometry];
    const P = buildTab(V.src, { geometry, sheet: 'smooth' });
    await sleep(300);
    api(P).land(P.scroller, G.start);
    const ev = new P.w.WheelEvent('wheel',
      { bubbles: true, cancelable: true, deltaY: 120, deltaMode: 0 });
    P.d.querySelector('.msg').dispatchEvent(ev);
    ok(ev.defaultPrevented === true,
       geometry + ': a movable wheel step is captured');
    ok(P.scroller.scrollTop === G.start + 120,
       geometry + ': the view moved exactly the one step ' +
       '(' + G.start + ' -> ' + P.scroller.scrollTop + ')');
    P.w.close();
  }

  console.log('== law: page keys at a boundary (physics off) ==');
  for (const geometry of ['reversed', 'standard']) {
    const G = GEO[geometry];
    const P = buildTab(V.src, { geometry, sheet: 'smooth' });
    await sleep(300);
    api(P).phys.setMode('off');
    api(P).land(P.scroller, G.bottom);
    const dn = new P.w.KeyboardEvent('keydown',
      { key: 'PageDown', bubbles: true, cancelable: true });
    P.d.body.dispatchEvent(dn);
    ok(dn.defaultPrevented === false &&
       P.scroller.scrollTop === G.bottom,
       geometry + ': PageDown at the bottom is NOT eaten');
    api(P).land(P.scroller, G.far);
    const up = new P.w.KeyboardEvent('keydown',
      { key: 'PageUp', bubbles: true, cancelable: true });
    P.d.body.dispatchEvent(up);
    ok(up.defaultPrevented === false &&
       P.scroller.scrollTop === G.far,
       geometry + ': PageUp at the far end is NOT eaten');
    P.w.close();
  }

  console.log('== law: the real strip button, focus stays put ==');
  {
    const P = buildTab(V.src, { geometry: 'reversed', sheet: 'smooth' });
    await sleep(300);
    const btn = await waitFor(() =>
      P.d.getElementById('muse-v339-bottom'), 3000);
    ok(!!btn, 'the mic strip\u2019s bottom button is seated');
    api(P).land(P.scroller, GEO.reversed.start);
    P.composer.focus();
    btn.click();
    ok(P.scroller.scrollTop === GEO.reversed.bottom,
       'tapping \u2b07 lands on the bottom (pos ' +
       P.scroller.scrollTop + ')');
    ok(P.d.activeElement === P.composer,
       'focus stayed in the composer across the tap');
    P.w.close();
  }

  console.log('== law: growth while scrolled up writes nothing ==');
  for (const geometry of ['reversed', 'standard']) {
    const G = GEO[geometry];
    const P = buildTab(V.src, { geometry, sheet: 'smooth' });
    await sleep(300);
    api(P).land(P.scroller, G.start);
    const w0 = P.model.writes;
    Object.defineProperty(P.scroller, 'scrollHeight',
      { value: 40 * MH, configurable: true });
    await sleep(700);
    ok(P.model.writes === w0,
       geometry + ': content growth produced ZERO scroll ' +
       'writes (got ' + (P.model.writes - w0) + ')');
    ok(P.scroller.scrollTop === G.start,
       geometry + ': the reading position did not move');
    P.w.close();
  }

  console.log('');
  console.log('tests-v354: ' + pass + ' passed, ' + failCount + ' failed');
  process.exit(failCount ? 1 : 0);
})().catch(e => {
  console.error('tests-v354 harness error:', e);
  process.exit(2);
});
