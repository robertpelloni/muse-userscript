// tests-v352.js — main v3.52 (Broadcast Learn rebuild).
//
// Robert, Dec 24, 2026 ~23:07 EST: "i think the learn
// token function thing isn't working right and it's
// broken can you try to fix it" — the fourth live
// failure of Broadcast Learn. The audit
// (LEARN-AUDIT-2026-12-24.md) found the capture
// mechanisms sound and the SEAMS broken — and noted
// no suite ever exercised the seams. This suite does:
//
// T1 (F1): arming in tab B MERGES with tab A's arming
//     in the shared record instead of overwriting it
//     wholesale; both tokens stay armed, with meta.
// T2 (F4/F5): a watcher tab C that merely ADOPTED the
//     arming flips its panel to Learned on its own
//     when a capture lands in tab B — no reopen, no
//     arming-tab interval to save it.
// T3 (F3): an echo request carrying the consumed
//     token, sent from the arming tab in the window
//     before its interval notices, does NOT overwrite
//     the landed template.
// T4 (F2): a tab that captured once can capture a
//     later CROSS-TAB re-arm — the stale tab-local
//     done flag no longer refuses it.
// T5 (F9): an arming that ages past the window with
//     no capture gets a PERSISTED verdict written by a
//     tab that never armed, and the verdict shows in
//     that tab's panel.
// T6 (F14): learn tokens never ride a draft — not
//     autosaved, stripped at restore (a pure-token
//     draft is dropped), and pure-token drafts are
//     purged once while real drafts survive.
// T7 (F14): a token rendered as a sent message while
//     NOTHING is armed gets the named verdict
//     ("is not armed") instead of silence.
// T8 (F10/F12): the armed status states whether the
//     companion hook is running in this tab, at arm
//     time — absent hook named, present hook confirmed.
//
// The two-tab harness: two (or three) jsdom windows
// with ONE Map-backed localStorage injected into all
// of them before eval — the seam every earlier suite
// missed. sessionStorage stays per-tab (as in a real
// browser), GM storage stays per-tab, and each tab
// gets a resolving fetch stub before eval so the
// script's own wrapper has an original to wrap.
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
const UC = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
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

// One localStorage, many tabs — the two-tab seam.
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
  // A resolving fetch BEFORE eval: the broadcast module
  // wraps window.fetch at module init and needs an
  // original that exists.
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

const statusOf = P => {
  const el = P.d.querySelector('#bcStatus');
  return el ? el.textContent : '';
};
const clickLearn = P => P.d.querySelector('#bcLearn').click();
const recOf = shared =>
  JSON.parse(shared.getItem('museBroadcastLearn') || 'null');
const tplOf = shared =>
  JSON.parse(shared.getItem('museBroadcastTemplate') || 'null');
const storeOf = P =>
  JSON.parse(P.gm.get('museToolboxV1') || '{}');
// A send through the tab's own (wrapped) fetch.
const sendBody = async (P, body) => {
  try {
    await P.w.fetch('https://muse.ai/api/send',
      { method: 'POST',
        headers: { 'content-type': 'application/json' }, body });
  } catch (e) { /* the capture promise is what matters */ }
  await sleep(80);
};
const typeInComposer = async (P, txt) => {
  P.composer.textContent = txt;
  P.composer.dispatchEvent(
    new P.w.InputEvent('input', { bubbles: true }));
  await sleep(450); // autosave debounce is 250 ms
};

(async () => {
  const V = variant(SHIPPED);
  console.log('== static ==');
  ok(SHIPPED.indexOf('// @version      3.52') !== -1,
     'shipped file is v3.52');
  ok(SHIPPED.indexOf('__museCatchup352') !== -1, 'v3.52 handle present');
  ok(SHIPPED.indexOf('loadSharedRecord') !== -1 &&
     SHIPPED.indexOf('saveSharedRecord') !== -1,
     'shared record v2 accessors present');
  ok(SHIPPED.indexOf('hookArmNote') !== -1, 'arm-time hook note present');
  ok(SHIPPED.indexOf('isConsumed') !== -1 &&
     SHIPPED.indexOf('tokenArmedAt') !== -1,
     'consumption + template-age guards present');
  ok(!/^\s+saveSharedLearn\(null\);/m.test(SHIPPED),
     'the wholesale consumption delete is gone (no call site)');
  ok(SHIPPED.indexOf('draftTokenPurgeV352') !== -1 &&
     SHIPPED.indexOf('LEARN_TOKEN_RE') !== -1,
     'draft token exclusion present');
  ok(HOOK.indexOf("var HOOK_V = '1.2';") !== -1,
     'the learn hook is untouched (stays v1.2)');
  ok(V.n >= 5, 'variant: trust terms neutralized (got ' + V.n + ')');

  console.log('== T1 (F1): arming in tab B merges with tab A ==');
  {
    const shared = makeSharedLS();
    const A = buildTab(V.src, { shared, uuid: UA });
    const B = buildTab(V.src, { shared, uuid: UB });
    await sleep(400);
    clickLearn(A);
    const rec1 = recOf(shared);
    ok(rec1 && rec1.tokens.length === 1, 'tab A armed one token');
    const tA = rec1.tokens[0];
    ok(/^BROADCAST-LEARN-[A-Z0-9]{6}$/.test(tA),
       'token A has a guaranteed six-char suffix (' + tA + ')');
    clickLearn(B);
    const rec2 = recOf(shared);
    const tB = rec2.tokens[rec2.tokens.length - 1];
    ok(rec2.tokens.includes(tA),
       'tab B\u2019s arming KEPT tab A\u2019s token (no orphaning)');
    ok(tB !== tA && rec2.tokens.length === 2,
       'both tokens are armed in the one record');
    ok(rec2.tokenMeta && rec2.tokenMeta[tA] && rec2.tokenMeta[tB],
       'tokenMeta records both tokens\u2019 origins');
    ok(rec2.status === 'armed', 'record status is armed');
    A.w.close(); B.w.close();
  }

  console.log('== T2/T3 (F4/F5/F3): capture flips strangers; echo cannot overwrite ==');
  {
    const shared = makeSharedLS();
    const A = buildTab(V.src, { shared, uuid: UA });
    const B = buildTab(V.src, { shared, uuid: UB });
    const C = buildTab(V.src, { shared, uuid: UC });
    await sleep(400);
    clickLearn(A);
    const tA = recOf(shared).tokens[0];
    // C merely ADOPTS the arming: open its panel.
    C.w.__museBroadcast30.toggle();
    ok(statusOf(C).indexOf('armed in another tab') !== -1,
       'watcher tab C shows the shared arming');
    // B (never armed locally) sends the token.
    await sendBody(B, JSON.stringify(
      { chat_id: UB, text: 'here is ' + tA }));
    const tpl = tplOf(shared);
    ok(!!tpl && tpl.idInBody === true,
       'the capture landed from tab B, with a chat-id slot');
    const rec = recOf(shared);
    ok(rec && rec.status === 'captured' && rec.tokens.length === 0 &&
       rec.consumed.includes(tA),
       'the consumption is persisted in the shared record');
    // T3: A still holds tA in tab-local memory and its
    // interval has not ticked yet — an echo carrying the
    // token must not overwrite the template.
    await sendBody(A, JSON.stringify(
      { sync_id: '99999999-9999-4999-8999-999999999999',
        chat_id: UA, text: 'echo of ' + tA }));
    const tpl2 = tplOf(shared);
    ok(tpl2.learnedAt === tpl.learnedAt && tpl2.body === tpl.body,
       'the echo did not overwrite the landed template (F3)');
    // T2: wait one interval cycle; C must flip on its own.
    await sleep(3400);
    ok(statusOf(C).indexOf('action learned') !== -1,
       'watcher tab C flipped to Learned with no reopen (F4)');
    ok(statusOf(A).indexOf('action learned') !== -1,
       'arming tab A also shows Learned');
    A.w.close(); B.w.close(); C.w.close();
  }

  console.log('== T4 (F2): a done tab captures a later cross-tab re-arm ==');
  {
    const shared = makeSharedLS();
    const A = buildTab(V.src, { shared, uuid: UA });
    const B = buildTab(V.src, { shared, uuid: UB });
    await sleep(400);
    clickLearn(B);
    const tB = recOf(shared).tokens[0];
    await sendBody(B, JSON.stringify(
      { chat_id: UB, text: 'first ' + tB }));
    const tpl1 = tplOf(shared);
    ok(!!tpl1, 'first capture landed in tab B (B is now done)');
    clickLearn(A); // the re-arm comes from ANOTHER tab
    const recA = recOf(shared);
    const tA2 = recA.tokens[recA.tokens.length - 1];
    ok(recA.status === 'armed' && tA2 !== tB,
       'tab A armed a fresh token');
    await sendBody(B, JSON.stringify(
      { chat_id: UB, text: 'second ' + tA2 }));
    const tpl2 = tplOf(shared);
    ok(tpl2 && tpl2.learnedAt > tpl1.learnedAt,
       'tab B captured the cross-tab re-arm despite its stale done (F2)');
    A.w.close(); B.w.close();
  }

  console.log('== T5 (F9): the verdict is persisted, by any tab ==');
  {
    const shared = makeSharedLS();
    shared.setItem('museBroadcastLearn', JSON.stringify({
      v: 2, tokens: ['BROADCAST-LEARN-OLD105'], tokenMeta: {},
      armedAt: Date.now() - 120000, status: 'armed',
      verdict: null, verdictAt: 0, consumed: [], learnedAt: 0
    }));
    const D = buildTab(V.src, { shared, uuid: UA });
    await sleep(3600); // one interval cycle
    const rec = recOf(shared);
    ok(rec && rec.status === 'failed' &&
       typeof rec.verdict === 'string' &&
       rec.verdict.indexOf('Not learned') !== -1,
       'a non-arming tab persisted the 90 s verdict');
    D.w.__museBroadcast30.toggle();
    ok(statusOf(D).indexOf('Not learned') !== -1,
       'the persisted verdict shows in that tab\u2019s panel');
    D.w.close();
  }

  console.log('== T6 (F14): tokens never ride a draft ==');
  {
    const ck = 'chat:' + UA;
    const P = buildTab(V.src, { uuid: UA });
    await sleep(600);
    await typeInComposer(P, 'BROADCAST-LEARN-ABC123');
    ok(!storeOf(P).drafts || !storeOf(P).drafts[ck],
       'token-bearing text was not autosaved');
    await typeInComposer(P, 'a normal draft');
    ok(storeOf(P).drafts && storeOf(P).drafts[ck] === 'a normal draft',
       'normal text autosaves as before');
    await typeInComposer(P, 'BROADCAST-LEARN-ABC123');
    ok(!storeOf(P).drafts || !storeOf(P).drafts[ck],
       'typing a token cleared the stored draft');
    P.w.close();

    const P2 = buildTab(V.src, { uuid: UA, store: {
      drafts: { [ck]: 'BROADCAST-LEARN-OLD99' }, autoApprove: true } });
    await sleep(700);
    ok(P2.composer.textContent.indexOf('BROADCAST-LEARN') === -1,
       'a pure-token draft was not restored into the composer');
    ok(!storeOf(P2).drafts || !storeOf(P2).drafts[ck],
       'the pure-token draft was dropped from the store');
    P2.w.close();

    const P3 = buildTab(V.src, { uuid: UA, store: {
      drafts: { [ck]: 'BROADCAST-LEARN-OLD99how can i approve it' },
      autoApprove: true } });
    await sleep(700);
    ok(P3.composer.textContent.indexOf('how can i approve it') !== -1 &&
       P3.composer.textContent.indexOf('BROADCAST-LEARN') === -1,
       'a glued token is stripped at restore; the real text is kept');
    P3.w.close();

    const OTHER = 'chat:22222222-2222-4222-8222-222222222222';
    const P4 = buildTab(V.src, { uuid: UA, store: {
      drafts: { [ck]: 'BROADCAST-LEARN-PURE1',
                [OTHER]: 'a real draft' }, autoApprove: true } });
    await sleep(500);
    const st = storeOf(P4);
    ok(!st.drafts[ck] && st.drafts[OTHER] === 'a real draft' &&
       st.draftTokenPurgeV352 === true,
       'the one-time purge removed the pure-token draft, kept the real one');
    P4.w.close();
  }

  console.log('== T7 (F14): an unarmed token gets a named verdict ==');
  {
    const P = buildTab(V.src, { uuid: UA });
    await sleep(400);
    const msg = P.d.createElement('div');
    msg.className = 'msg';
    msg.textContent = 'BROADCAST-LEARN-OLD99';
    P.d.getElementById('wrap').appendChild(msg);
    await sleep(3400); // one interval cycle
    ok(statusOf(P).indexOf('is not armed') !== -1,
       'the sighting produced the not-armed verdict, not silence');
    P.w.close();
  }

  console.log('== T8 (F10/F12): arm-time hook honesty ==');
  {
    const H1 = buildTab(V.src, { uuid: UA });
    await sleep(400);
    clickLearn(H1);
    ok(statusOf(H1).indexOf('Companion hook: NOT running in any tab') !== -1,
       'with no hook anywhere, arming says so at arm time');
    H1.w.close();

    const H2 = buildTab(V.src, { uuid: UA, beforeEval: w => {
      w.sessionStorage.setItem('museLearnHookSeen', JSON.stringify(
        { v: '1.2', at: Date.now(), href: 'https://muse.ai/chat/' + UA }));
    } });
    await sleep(400);
    clickLearn(H2);
    ok(statusOf(H2).indexOf('Companion hook: running in this tab') !== -1,
       'with the hook checked in, arming confirms it');
    H2.w.close();
  }

  console.log('\ntests-v352: ' + pass + ' passed, ' + failCount + ' failed');
  process.exit(failCount ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
