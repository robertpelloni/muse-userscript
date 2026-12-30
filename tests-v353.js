// tests-v353.js — main v3.53 "Novel Interfaces".
//
// Robert's ruling, Dec 30, 2026: "ship anyway, build" —
// the Dec 27 sketch's Phases 1–4 in one version, with
// the sketch's recommended defaults standing in for
// R1–R6. This suite exercises the message-object layer
// the way the v3.52 suite exercised the Learn seams:
//
//   statics — version, handles, hook untouched.
//   identity — the layer's keys ARE the toolbox keys
//     (same elements, same dataset stamps).
//   verbs — hide/fade/pin state transitions, the undo
//     placeholder, the tray, persistence across a
//     reload (GM carried into a fresh tab), per-chat
//     isolation, reset view, layer off/on.
//   structure — combine/uncombine round-trip identity,
//     select-mode combine, reorder round-trip, drag
//     combine (middle band) and drag reorder (edge
//     band) through the grip handle only, swipe hide /
//     swipe pin.
//   pop — overlay card, pop back, scroll restore.
//   jump — N-behind against a stubbed lazy loader,
//     the fewer-than-N honest path, from-the-end, and
//     cancel-restores-place.
//   channel — stubbed bridge fetch: apply/log/undo for
//     every action type, dedupe by action id, unknown
//     actions refused.
//   decay — OFF by default even with a seeded dwell
//     store; ON fades read-and-above only; OFF gives
//     them back.
//   law — a synchronous burst of verbs writes scrollTop
//     zero times; wheel / PgDn are never defaultPrevented;
//     focus stays in the composer across control clicks.
//
// The harness is tests-v352's: jsdom tabs, shared
// localStorage where relevant, per-tab GM, a resolving
// fetch installed before eval. Message rects are set
// per scenario (the stub geometry does not move with
// scroll, so the reading anchor is staged by rect).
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
const UB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const MH = 100, VH = 500;
const msgsHtml = n => {
  let out = '';
  for (let i = 0; i < n; i++)
    out += '<div class="msg">message ' + i + ' unique-' + i + '</div>';
  return out;
};
function htmlFor(n) {
  return '<!DOCTYPE html><html><head></head><body>' +
  '<div id="column">' +
    '<div id="scroller" style="overflow-y:auto;line-height:20px' +
      ';display:flex;flex-direction:column-reverse">' +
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
function makeSharedLS() {
  const m = new Map();
  return {
    getItem: k => (m.has(String(k)) ? m.get(String(k)) : null),
    setItem: (k, v) => { m.set(String(k), String(v)); },
    removeItem: k => { m.delete(String(k)); },
    clear: () => m.clear(),
    key: i => [...m.keys()][i] || null,
    get length() { return m.size; },
    _map: m
  };
}
function buildTab(src, opts) {
  opts = opts || {};
  const uuid = opts.uuid || UA;
  const dom = new JSDOM(htmlFor(30), {
    url: 'https://muse.ai/chat/' + uuid,
    runScripts: 'dangerously', pretendToBeVisual: true
  });
  const w = dom.window, d = w.document;
  if (opts.shared)
    Object.defineProperty(w, 'localStorage',
      { value: opts.shared, configurable: true, writable: true });
  const gm = new Map();
  w.GM_registerMenuCommand = () => {};
  w.GM_setValue = (k, v) => gm.set(k, v);
  w.GM_getValue = (k, dv) => gm.has(k) ? gm.get(k) : dv;
  w.GM_setClipboard = () => {};
  if (opts.store)
    gm.set('museToolboxV1', JSON.stringify(opts.store));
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
  let v = 0;
  Object.defineProperty(scroller, 'scrollTop', {
    configurable: true,
    get: () => v,
    set: x => {
      const span = Math.max(0,
        scroller.scrollHeight - scroller.clientHeight);
      v = Math.min(0, Math.max(-span, x));
    }
  });
  if (opts.beforeEval) opts.beforeEval(w, d);
  w.eval(src);
  return { w, d, gm, uuid,
    composer: d.getElementById('composer'), scroller };
}

// ---- scenario helpers -------------------------------------------
const msgsOf = P => [...P.d.querySelectorAll('#wrap > .msg')];
const NI = P => P.w.__museNovel353;
const setRect = (P, el, top, height) => {
  const r = { top, left: 300, right: 900, width: 600,
    bottom: top + height, height, x: 300, y: top };
  Object.defineProperty(el, 'getBoundingClientRect',
    { value: () => r, configurable: true });
};
// Stage the reading anchor: message `topIdx` sits at the
// scroller's top edge, each message MH tall.
const stageAnchor = (P, topIdx) => {
  msgsOf(P).forEach((el, i) =>
    setRect(P, el, (i - topIdx) * MH, MH));
};
const toastText = P => {
  const t = P.d.querySelector('[data-muse-ui="ni-toast"]');
  return t ? t.textContent : '';
};
const stripBtn = (P, el, act) =>
  el.querySelector('[data-ni-act="' + act + '"]');
const gripOf = el => el.querySelector('[data-ni-grip]');
const pe = (P, type, x, y) => new P.w.MouseEvent(type,
  { bubbles: true, clientX: x, clientY: y });

(async () => {
  const V = variant(SHIPPED);
  console.log('== static ==');
  ok(SHIPPED.indexOf('// @version      3.53') !== -1,
     'shipped file is v3.53');
  ok(SHIPPED.indexOf('__museNovel353') !== -1, 'novel handle present');
  ok(SHIPPED.indexOf('__museCatchup353') !== -1, 'v3.53 catchup alias present');
  ok(SHIPPED.indexOf('module novel interfaces (v3.53) ready') !== -1,
     'novel module present');
  ok(HOOK.indexOf("var HOOK_V = '1.2';") !== -1,
     'the learn hook is untouched (stays v1.2)');
  ok(V.n >= 5, 'variant: trust terms neutralized (got ' + V.n + ')');

  console.log('== identity: the layer keys ARE the toolbox keys ==');
  const P = buildTab(V.src, { uuid: UA });
  await sleep(300);
  {
    const keys = NI(P).keys();
    ok(keys.length === 30, 'layer sees all 30 messages (got ' + keys.length + ')');
    const els = msgsOf(P);
    ok(els.every((el, i) => el.dataset.museKey === keys[i]),
       'every key equals the element\u2019s stamped dataset.museKey');
    ok(new Set(keys).size === 30, 'keys are unique');
    ok(!!P.d.querySelector('#niLauncher'), 'launcher attached');
    ok(!!P.d.querySelector('#niPanel'), 'panel attached');
    ok(els.every(el => el.querySelector('.muse-ni-strip')),
       'every message carries a control strip');
  }

  console.log('== verbs: hide / placeholder / tray / restore ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    stripBtn(P, els[4], 'hide').click();
    let cs = NI(P).conv();
    ok(!!cs.hidden[keys[4]], 'hide records view state');
    ok(cs.hidden[keys[4]].by === 'me', 'hide is marked as mine');
    ok(els[4].style.display === 'none', 'message leaves the stream');
    const ph = P.d.querySelector('[data-ni-ph="' + keys[4] + '"]');
    ok(!!ph, 'an undo placeholder stands in its place');
    ok(ph && /message hidden/.test(ph.textContent),
       'placeholder says what happened');
    ok(JSON.parse(P.gm.get('museNovel353')).convs['chat:' + UA]
         .hidden[keys[4]],
       'hide persisted to GM storage');
    ph.querySelector('[data-ni-undo]').click();
    cs = NI(P).conv();
    ok(!cs.hidden[keys[4]], 'placeholder undo clears the state');
    ok(els[4].style.display === '', 'message is back in the stream');
    ok(!P.d.querySelector('[data-ni-ph="' + keys[4] + '"]'),
       'placeholder is gone');
    // tray path
    NI(P).hide(keys[6]);
    NI(P).hide(keys[7]);
    NI(P).renderPanel();
    const trayRows = P.d.querySelectorAll('#niTray [data-ni-restore]');
    ok(trayRows.length === 2, 'tray lists both hidden messages');
    P.d.querySelector('#niRestoreAllBtn').click();
    cs = NI(P).conv();
    ok(Object.keys(cs.hidden).length === 0, 'restore-all empties the tray');
    ok(els[6].style.display === '' && els[7].style.display === '',
       'both messages visible again');
  }

  console.log('== verbs: fade cycle, pin resists fade ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    stripBtn(P, els[2], 'fade').click();
    ok(NI(P).conv().fades[keys[2]] === 1 &&
       els[2].classList.contains('muse-ni-faded-1'), 'fade step 1 = 60%');
    stripBtn(P, els[2], 'fade').click();
    ok(NI(P).conv().fades[keys[2]] === 2 &&
       els[2].classList.contains('muse-ni-faded-2'), 'fade step 2 = 30%');
    stripBtn(P, els[2], 'fade').click();
    ok(!NI(P).conv().fades[keys[2]] &&
       !els[2].classList.contains('muse-ni-faded-2'),
       'third click restores full opacity');
    NI(P).setFade(keys[3], 2);
    NI(P).pin(keys[3]);
    ok(els[3].classList.contains('muse-ni-pinned') &&
       !els[3].classList.contains('muse-ni-faded-2'),
       'pinned message shows full opacity despite a stored fade');
    NI(P).unpin(keys[3]);
    ok(els[3].classList.contains('muse-ni-faded-2'),
       'unpinning lets the stored fade show again');
    NI(P).setFade(keys[3], 0);
  }

  console.log('== fade all above the reading top ==');
  {
    stageAnchor(P, 20);
    NI(P).fadeAbove();
    const cs = NI(P).conv();
    const keys = NI(P).keys();
    ok(keys.slice(0, 20).every(k => cs.fades[k] === 1),
       'all 20 above the anchor faded to step 1');
    ok(keys.slice(20).every(k => !cs.fades[k]),
       'the anchor and everything below untouched');
    NI(P).reset();
  }

  console.log('== structure: combine / expand / uncombine round-trip ==');
  {
    const els = msgsOf(P);
    const keysBefore = NI(P).keys();
    const id = NI(P).combine([keysBefore[2], keysBefore[3], keysBefore[4]]);
    ok(!!id, 'combine returns a bundle id');
    let cs = NI(P).conv();
    ok(Object.keys(cs.bundles).length === 1 &&
       cs.bundles[id].keys.length === 3, 'bundle holds the 3 keys');
    const card = P.d.querySelector('[data-ni-card="' + id + '"]');
    ok(!!card && /3 messages/.test(card.textContent),
       'count-badged card stands in the stream');
    ok([2, 3, 4].every(i => els[i].style.display === 'none'),
       'members are collapsed under the card');
    card.querySelector('[data-ni-expand]').click();
    ok([2, 3, 4].every(i => els[i].style.display === ''),
       'expand shows the originals again');
    card.querySelector('[data-ni-expand]').click();
    ok([2, 3, 4].every(i => els[i].style.display === 'none'),
       'collapse re-hides them');
    NI(P).uncombine(id);
    cs = NI(P).conv();
    ok(Object.keys(cs.bundles).length === 0, 'uncombine dissolves the bundle');
    ok([2, 3, 4].every(i => els[i].style.display === ''),
       'members restored to the stream');
    ok(!P.d.querySelector('[data-ni-card="' + id + '"]'), 'card removed');
    ok(JSON.stringify(NI(P).keys()) === JSON.stringify(keysBefore),
       'round-trip: message identity is exactly as before');
  }

  console.log('== structure: select-mode combine through the panel ==');
  {
    const els = msgsOf(P);
    stripBtn(P, els[10], 'sel').click();
    stripBtn(P, els[11], 'sel').click();
    NI(P).renderPanel();
    ok(P.d.querySelector('#niCombineSelBtn').textContent
         .indexOf('(2)') !== -1, 'panel counts the selection');
    P.d.querySelector('#niCombineSelBtn').click();
    const cs = NI(P).conv();
    ok(Object.keys(cs.bundles).length === 1,
       'selected pair combined');
    const id = Object.keys(cs.bundles)[0];
    NI(P).uncombine(id);
  }

  console.log('== structure: reorder round-trip (CSS order only) ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    const domBefore = msgsOf(P).map(el => el.textContent);
    NI(P).move(keys[8], keys[5], true);
    let cs = NI(P).conv();
    ok(Array.isArray(cs.order) &&
       cs.order.indexOf(keys[8]) < cs.order.indexOf(keys[5]),
       'order state puts message 8 before message 5');
    ok(els[8].style.order !== '' &&
       Number(els[8].style.order) < Number(els[5].style.order),
       'CSS order carries the move');
    ok(JSON.stringify(msgsOf(P).map(el => el.textContent)) ===
       JSON.stringify(domBefore),
       'DOM order never moved — keys stay valid');
    NI(P).reset();
    cs = NI(P).conv();
    ok(cs.order === null && els[8].style.order === '',
       'reset restores the original order');
  }

  console.log('== drag: grip-only, middle band combines, edge band moves ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    stageAnchor(P, 0); // message i occupies [i*100, i*100+100)
    // drag message 3 onto the middle of message 6
    const g = gripOf(els[3]);
    g.dispatchEvent(pe(P, 'pointerdown', 10, 350));
    els[3].dispatchEvent(pe(P, 'pointermove', 10, 650));
    els[3].dispatchEvent(pe(P, 'pointerup', 10, 650));
    let cs = NI(P).conv();
    ok(Object.keys(cs.bundles).length === 1,
       'grip drag onto a message combines');
    const bid = Object.keys(cs.bundles)[0];
    ok(cs.bundles[bid].keys.indexOf(keys[3]) !== -1 &&
       cs.bundles[bid].keys.indexOf(keys[6]) !== -1,
       'the bundle holds dragged + target');
    NI(P).uncombine(bid);
    // drag message 8 to the top band of message 5 (reorder)
    const g8 = gripOf(els[8]);
    g8.dispatchEvent(pe(P, 'pointerdown', 10, 850));
    els[8].dispatchEvent(pe(P, 'pointermove', 10, 510));
    els[8].dispatchEvent(pe(P, 'pointerup', 10, 510));
    cs = NI(P).conv();
    ok(Array.isArray(cs.order) &&
       cs.order.indexOf(keys[8]) < cs.order.indexOf(keys[5]),
       'grip drag to an edge band reorders');
    NI(P).reset();
    // a press on the bubble BODY never starts a drag
    els[3].dispatchEvent(pe(P, 'pointerdown', 10, 350));
    els[3].dispatchEvent(pe(P, 'pointermove', 10, 650));
    els[3].dispatchEvent(pe(P, 'pointerup', 10, 650));
    cs = NI(P).conv();
    ok(Object.keys(cs.bundles).length === 0 && !cs.order,
       'body drag does nothing — selection and scroll are untouched');
  }

  console.log('== swipe: left hides, right pins ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    els[12].dispatchEvent(pe(P, 'pointerdown', 300, 10));
    els[12].dispatchEvent(pe(P, 'pointermove', 180, 12));
    els[12].dispatchEvent(pe(P, 'pointerup', 180, 12));
    ok(!!NI(P).conv().hidden[keys[12]], 'swipe left hides');
    NI(P).unhide(keys[12]);
    els[13].dispatchEvent(pe(P, 'pointerdown', 100, 10));
    els[13].dispatchEvent(pe(P, 'pointermove', 240, 12));
    els[13].dispatchEvent(pe(P, 'pointerup', 240, 12));
    ok(!!NI(P).conv().pins[keys[13]], 'swipe right pins');
    NI(P).unpin(keys[13]);
    // a mostly-vertical gesture is a scroll, never a swipe
    els[14].dispatchEvent(pe(P, 'pointerdown', 200, 10));
    els[14].dispatchEvent(pe(P, 'pointermove', 190, 120));
    els[14].dispatchEvent(pe(P, 'pointerup', 190, 120));
    ok(!NI(P).conv().hidden[keys[14]] && !NI(P).conv().pins[keys[14]],
       'vertical gesture ignored');
  }

  console.log('== pop: overlay card, pop back, place restored ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    P.composer.focus();
    stripBtn(P, els[9], 'pop').click();
    const ov = P.d.querySelector('[data-muse-ui="ni-pop"]');
    ok(!!ov, 'pop opens the overlay card');
    ok(ov && ov.textContent.indexOf('unique-9') !== -1,
       'the card carries the message');
    ok(P.d.activeElement === P.composer,
       'focus stayed in the composer while popped');
    P.scroller.scrollTop = -300; // something else moves the stream
    P.d.querySelector('#niPopBack').click();
    await sleep(250);
    ok(!P.d.querySelector('[data-muse-ui="ni-pop"]'),
       'pop back closes the card');
    ok(P.scroller.scrollTop === 0,
       'pop back restored the recorded scroll place (got ' +
       P.scroller.scrollTop + ')');
  }

  console.log('== law: verbs never write scroll; gestures unprefixed ==');
  {
    let writes = 0, cur = P.scroller.scrollTop;
    Object.defineProperty(P.scroller, 'scrollTop', {
      configurable: true,
      get: () => cur,
      set: x => {
        writes++;
        const span = Math.max(0,
          P.scroller.scrollHeight - P.scroller.clientHeight);
        cur = Math.min(0, Math.max(-span, x));
      }
    });
    const els = msgsOf(P);
    const keys = NI(P).keys();
    NI(P).hide(keys[1]);
    NI(P).unhide(keys[1]);
    NI(P).setFade(keys[1], 2);
    NI(P).pin(keys[1]);
    NI(P).unpin(keys[1]);
    const bid = NI(P).combine([keys[1], keys[2]]);
    NI(P).uncombine(bid);
    NI(P).move(keys[3], keys[1], true);
    NI(P).reset();
    ok(writes === 0,
       'a burst of verbs wrote scrollTop ' + writes + ' times (want 0)');
    const wheel = new P.w.WheelEvent('wheel', { bubbles: true, cancelable: true });
    P.scroller.dispatchEvent(wheel);
    ok(!wheel.defaultPrevented, 'wheel is never intercepted');
    // The base scroll layer (unchanged from v3.52) routes
    // unmodified PgUp/PgDn aimed at the conversation
    // itself — that is its documented job since v3.37.
    // The novel layer's law is narrower and is what is
    // asserted here: it adds NO interception of its own —
    // keys over its panel keep native behavior, and
    // modified page keys pass through everywhere.
    const pgPanel = new P.w.KeyboardEvent('keydown',
      { key: 'PageDown', bubbles: true, cancelable: true });
    P.d.querySelector('#niPanel').dispatchEvent(pgPanel);
    ok(!pgPanel.defaultPrevented,
       'PgDn over the novel panel is never intercepted');
    const pgMod = new P.w.KeyboardEvent('keydown',
      { key: 'PageDown', ctrlKey: true, bubbles: true, cancelable: true });
    P.d.dispatchEvent(pgMod);
    ok(!pgMod.defaultPrevented,
       'modified PgDn is never intercepted');
    P.composer.focus();
    stripBtn(P, els[5], 'fade').click();
    ok(P.d.activeElement === P.composer,
       'focus stays in the composer across a control click');
    NI(P).setFade(keys[5], 0);
  }

  console.log('== reset view + layer off/on ==');
  {
    const els = msgsOf(P);
    const keys = NI(P).keys();
    NI(P).hide(keys[0]);
    NI(P).setFade(keys[1], 2);
    NI(P).combine([keys[2], keys[3]]);
    NI(P).move(keys[4], keys[0], true);
    NI(P).reset();
    const cs = NI(P).conv();
    ok(Object.keys(cs.hidden).length === 0 &&
       Object.keys(cs.fades).length === 0 &&
       Object.keys(cs.bundles).length === 0 && cs.order === null,
       'reset clears every verb\u2019s state');
    ok(els.every(el => el.style.display === ''),
       'reset restores every message to the stream');
    ok(!P.d.querySelector('[data-ni-ph]') &&
       !P.d.querySelector('[data-ni-card]'),
       'no placeholders or cards remain');
    NI(P).hide(keys[0]);
    NI(P).setLayer(true);
    ok(els[0].style.display === '' &&
       !els[0].querySelector('.muse-ni-strip'),
       'layer off: stream is exactly the app\u2019s own');
    ok(!!NI(P).conv().hidden[keys[0]],
       'layer off keeps the stored view state');
    NI(P).setLayer(false);
    ok(els[0].style.display === 'none',
       'layer back on re-applies the stored view');
    NI(P).reset();
    NI(P).setLayer(false);
  }

  console.log('== persistence + per-chat isolation ==');
  {
    const A = buildTab(V.src, { uuid: UA });
    await sleep(200);
    const kA = NI(A).keys();
    NI(A).hide(kA[5]);
    const saved = A.gm.get('museNovel353');
    ok(!!saved, 'novel store written');
    const B = buildTab(V.src, { uuid: UA,
      beforeEval: (w) => w.GM_setValue('museNovel353', saved) });
    await sleep(200);
    ok(msgsOf(B)[5].style.display === 'none',
       'a fresh tab on the same chat re-applies the hidden state');
    ok(!!B.d.querySelector('[data-ni-ph="' + kA[5] + '"]'),
       'and its placeholder');
    const C = buildTab(V.src, { uuid: UB,
      beforeEval: (w) => w.GM_setValue('museNovel353', saved) });
    await sleep(200);
    ok(msgsOf(C)[5].style.display === '',
       'a different chat is untouched by the first chat\u2019s state');
  }

  console.log('== jump: N behind with a stubbed lazy loader ==');
  {
    const J = buildTab(V.src, { uuid: UA });
    await sleep(200);
    stageAnchor(J, 20); // 20 behind the anchor already
    let older = 0;
    J.scroller.addEventListener('scroll', () => {
      if (older >= 2) return; // two batches of history, then the top
      older++;
      const wrap = J.d.getElementById('wrap');
      for (let i = 0; i < 10; i++) {
        const div = J.d.createElement('div');
        div.className = 'msg';
        div.textContent = 'older batch ' + older + ' item ' + i;
        wrap.insertBefore(div, wrap.firstChild);
      }
      Object.defineProperty(J.scroller, 'scrollHeight',
        { value: J.scroller.scrollHeight + 10 * MH, configurable: true });
    });
    const anchorEl = msgsOf(J).find(el =>
      el.textContent.indexOf('unique-20') !== -1);
    await NI(J).jumpBehind(25, false);
    const all = msgsOf(J);
    const ai = all.indexOf(anchorEl);
    ok(toastText(J).indexOf('jumped 25 behind') !== -1,
       'jump reports itself (toast: "' + toastText(J) + '")');
    ok(all[ai - 25].classList.contains('muse-ni-flash'),
       'landed exactly on the 25th message behind the anchor');
  }

  console.log('== jump: fewer than N — the honest path ==');
  {
    const J = buildTab(V.src, { uuid: UA });
    await sleep(200);
    stageAnchor(J, 20);
    await NI(J).jumpBehind(50, false); // no loader: history is all here
    ok(toastText(J).indexOf('only 20 behind exist') !== -1,
       'says exactly how many behind exist (toast: "' +
       toastText(J) + '")');
    ok(msgsOf(J)[0].classList.contains('muse-ni-flash'),
       'and lands on the oldest');
  }

  console.log('== jump: from the end + cancel restores place ==');
  {
    const J = buildTab(V.src, { uuid: UA });
    await sleep(200);
    await NI(J).jumpBehind(5, true);
    ok(toastText(J).indexOf('jumped 5 from the end') !== -1,
       'from-the-end reports itself');
    ok(msgsOf(J)[24].classList.contains('muse-ni-flash'),
       'landed 5 from the end');
    stageAnchor(J, 20);
    const startTop = J.scroller.scrollTop;
    const p = NI(J).jumpBehind(50, false);
    NI(J).jumpBehind(50, false); // second click = stop
    await p;
    ok(toastText(J).indexOf('jump cancelled') !== -1,
       'cancelling says so');
    ok(J.scroller.scrollTop === startTop,
       'cancel restored the starting place (got ' +
       J.scroller.scrollTop + ', started at ' + startTop + ')');
  }

  console.log('== channel: apply / log / undo over a stubbed bridge ==');
  {
    const B = buildTab(V.src, { uuid: UA });
    await sleep(200);
    const keys = NI(B).keys();
    let queue = { actions: [] };
    B.w.fetch = () => Promise.resolve({ ok: true, status: 200,
      json: () => Promise.resolve(queue) });
    B.d.querySelector('#niBridgeUrl').value = 'http://127.0.0.1:8765/actions';
    B.d.querySelector('#niBridgeToken').value = 'tok';
    B.d.querySelector('#niBridgeSave').click();
    await sleep(150);
    ok(JSON.parse(B.gm.get('museNovel353')).bridge.url
         .indexOf('127.0.0.1') !== -1, 'bridge config persisted');
    queue = { actions: [
      { id: 'a1', type: 'hide', key: keys[1] },
      { id: 'a2', type: 'fade', key: keys[2], level: 2 },
      { id: 'a3', type: 'combine', keys: [keys[3], keys[4]] },
      { id: 'a4', type: 'result', keys: [keys[5], keys[6]],
        title: 'Batch done', text: 'all processed' },
      { id: 'a5', type: 'moveAfter', key: keys[7], afterKey: keys[9] },
      { id: 'a6', type: 'pin', key: keys[10] },
      { id: 'ax', type: 'explode', key: keys[0] }
    ] };
    await NI(B).poll();
    let cs = NI(B).conv();
    let st = NI(B).state();
    ok(cs.hidden[keys[1]] && cs.hidden[keys[1]].by === 'bobbi',
       'remote hide applied and marked as Bobbi\u2019s');
    const ph = B.d.querySelector('[data-ni-ph="' + keys[1] + '"]');
    ok(ph && /by Bobbi/.test(ph.textContent),
       'her hide leaves the same undo placeholder, marked');
    ok(cs.fades[keys[2]] === 2, 'remote fade applied');
    const stacks = Object.values(cs.bundles)
      .filter(b => b.kind === 'stack');
    const results = Object.values(cs.bundles)
      .filter(b => b.kind === 'result');
    ok(stacks.length === 1 && stacks[0].by === 'bobbi',
       'remote combine applied as her stack');
    const stackCard = B.d.querySelector('[data-ni-card]');
    ok(!!stackCard && /combined by Bobbi/.test(stackCard.textContent),
       'the card wears the "by Bobbi" tag');
    ok(results.length === 1 && results[0].title === 'Batch done' &&
       results[0].text === 'all processed',
       'result card inserted over its range');
    ok(cs.order && cs.order.indexOf(keys[7]) ===
       cs.order.indexOf(keys[9]) + 1, 'remote reorder applied');
    ok(!!cs.pins[keys[10]], 'remote pin applied');
    ok(st.bobbiLog.length === 6,
       'six applications logged (got ' + st.bobbiLog.length + ')');
    ok(st.bobbiLog.every(e => e.summary && e.undo),
       'every log entry carries a summary and an undo record');
    NI(B).renderPanel();
    ok(B.d.querySelector('#niLog').textContent
         .indexOf('combined 2 messages') !== -1,
       'the log is visible in the panel');
    await NI(B).poll(); // same queue again: ids are seen
    ok(NI(B).state().bobbiLog.length === 6,
       're-polling the same queue applies nothing twice');
    ok(NI(B).undoBobbi() === true, 'undo steps back');
    ok(!NI(B).conv().pins[keys[10]], 'her pin is undone first');
    NI(B).undoBobbi(); NI(B).undoBobbi(); NI(B).undoBobbi();
    NI(B).undoBobbi(); NI(B).undoBobbi();
    cs = NI(B).conv();
    ok(Object.keys(cs.hidden).length === 0 &&
       Object.keys(cs.fades).length === 0 &&
       Object.keys(cs.bundles).length === 0 && cs.order === null,
       'undoing all six returns the view to pristine');
    ok(NI(B).undoBobbi() === false,
       'with nothing left, undo says so honestly');
  }

  console.log('== decay: built, OFF by default (R5) ==');
  {
    const D = buildTab(V.src, { uuid: UA });
    await sleep(200);
    stageAnchor(D, 20);
    const keys = NI(D).keys();
    const dwell = {};
    keys.slice(0, 10).forEach(k => { dwell[k] = 9000; });
    D.gm.set('museToolboxV1',
      JSON.stringify({ dwell: { ['chat:' + UA]: dwell } }));
    await sleep(2300); // a full scan tick with decay OFF
    ok(Object.keys(NI(D).conv().fades).length === 0,
       'decay off: read messages stay fully opaque');
    D.d.querySelector('#niDecayBtn').click();
    // The toolbox owns its store and re-saves it on its
    // own ticks, racing a one-shot seed; on the real page
    // the dwell store is populated continuously, so the
    // seed is refreshed through the wait.
    for (let i = 0; i < 6; i++) {
      D.gm.set('museToolboxV1',
        JSON.stringify({ dwell: { ['chat:' + UA]: dwell } }));
      await sleep(400);
    }
    const cs = NI(D).conv();
    ok(keys.slice(0, 10).every(k => cs.fades[k] === 1),
       'decay on: read messages above the anchor fade one step');
    ok(keys.slice(10).every(k => !cs.fades[k]),
       'unread and below-anchor messages untouched');
    D.d.querySelector('#niDecayBtn').click();
    ok(keys.slice(0, 10).every(k => !NI(D).conv().fades[k]),
       'decay off gives its fades back');
  }

  console.log('');
  console.log('tests-v353: ' + pass + ' passed, ' + failCount + ' failed');
  process.exit(failCount ? 1 : 0);
})().catch(e => {
  console.error('tests-v353 harness error:', e);
  process.exit(2);
});
