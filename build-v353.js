// build-v353.js — main v3.52 -> v3.53 "Novel Interfaces".
// Main script only; the learn hook is untouched (stays
// v1.2). LOCAL BUILD: this script only rewrites the file
// in this directory. Publishing is a separate step.
//
// Robert's ruling, Dec 30, 2026 (board item 29): "ship
// anyway, build" — build the novel message-interface
// from the Dec 26 seed / Dec 27 design sketch despite
// the still-open R1–R6 line-item rulings and the
// pending v3.52 seat test. The sketch's RECOMMENDED
// defaults stand in for R1–R6:
//   R1 view-only verbs (hide/arrange, never server
//      deletion) — accepted as the only honest basis.
//   R2 build order phases 1–4 here; the Phase 5 WebGL
//      stage stays separately ruled and is NOT built.
//   R3 Bobbi's initiative list as sketched (the
//      control channel applies queued actions, all
//      logged, marked, one-click undoable).
//   R4 batch commands are Bobbi-processed; the script
//      only displays/targets (result cards) — NO
//      script-side parsing of typed chat commands.
//   R5 fade is manual by default; decay mode is built
//      but OFF until Robert turns it on.
//   R6 the 2.5D stage is Phase 5 — not in this build.
//
// What lands, as ONE appended module (the v3.52 body is
// otherwise untouched apart from version identity):
//   Phase 1 — POP (overlay card, pop back restores the
//     recorded scrollTop to the pixel), FADE (per-message
//     steps 100/60/30, hover restores, fade-all-above,
//     decay built but OFF), HIDE (click + swipe; local
//     view state, undo placeholder, hidden tray with
//     restore-one/restore-all), RESET VIEW.
//   Phase 2 — COMBINE (drag-handle onto a message's
//     middle band, or select-mode; count-badged card,
//     expandable, uncombine restores) and REORDER
//     (same handle, edge bands; CSS order on the flex
//     wrapper, so DOM order — and therefore the
//     fnv+index message keys — never move), PIN
//     (swipe-other-way + click; resists fade).
//   Phase 3 — JUMP-TO-N-BEHIND (+ from-the-end): drives
//     the app's lazy-load in rounds like the dwell
//     module's proven load hunt, lands exactly on the
//     Nth message behind the reading anchor and holds;
//     fewer-than-N loads everything, lands on the
//     oldest, and says so honestly.
//   Phase 4 — the control channel CLIENT: polls a
//     configurable bridge endpoint (URL + token in the
//     Novel panel, GM-stored), applies queued view
//     actions (hide/unhide/fade/pin/unpin/combine/
//     uncombine/moveBefore/moveAfter/result/reset),
//     logs every application in a panel-visible log,
//     marks Bobbi's work in the UI, and keeps a
//     one-click undo for her last action. Result cards
//     (the script side of batch commands) render over
//     their processed range.
//
// INTERFACE LAW (the acceptance test, from the seed):
// focus never leaves the composer (genuine text fields
// excepted — the bridge URL/token and jump-N inputs
// are genuine fields); native scroll / PgUp / PgDn /
// wheel / typing are never intercepted (drag starts
// only from a dedicated handle, swipe only on a clear
// horizontal intent, neither ever preventDefaults a
// scroll gesture); NO autojump ever (the only scroll
// writes are the user-commanded jump, its load hunt —
// the dwell hunt's proven mechanism — and the
// place-preservation delta the toolbox's own jumps
// use); reading place is preserved across every verb;
// the layer is additive — switched off, the stream is
// exactly v3.52.
const fs = require('fs');
const crypto = require('crypto');
const DIR = '/home/hatch/workspace/userscript-v3/';
const FILE = DIR + 'muse-no-scroll-jump.user.js';
const read = p => fs.readFileSync(p, 'utf8');
const fail = m => { throw new Error('build-v353: ' + m); };
const replaceOnce = (src, oldText, newText, label) => {
  const n = src.split(oldText).length - 1;
  if (n !== 1) fail(label + ': anchor found ' + n + ' times (want 1)');
  console.log('  ok  ' + label);
  return src.split(oldText).join(newText);
};

let src = read(FILE);
const inSha = crypto.createHash('sha256').update(src).digest('hex');
if (!src.includes('// @version      3.52'))
  fail('input is not v3.52 — refusing to build');
if (inSha !== 'd9202122c11121d3d6f148e8179d0b293cc5250e09b6c4c1930dbac02543980b')
  fail('input sha256 is not the published v3.52 — refusing to build');
console.log('build-v353: input v3.52, ' + src.length + ' B, sha256 ' + inSha);

// ---- H1/H2: version + description ------------------------------
src = replaceOnce(src,
  '// @version      3.52',
  '// @version      3.53',
  'H1 version');
src = replaceOnce(src,
  'and a token sent while unarmed gets a named verdict ' +
  'instead of silence.',
  'and a token sent while unarmed gets a named verdict ' +
  'instead of silence. (v3.53) The Novel Interfaces layer ' +
  '(Robert\u2019s Dec 26 verbs, built Dec 30 on his ' +
  '\u201cship anyway, build\u201d): every message becomes a ' +
  'view-object \u2014 POP it into a focused card and pop it ' +
  'back to the exact pixel, FADE it in steps (manual; ' +
  'decay built but off), HIDE it locally with an undo ' +
  'placeholder and a restore tray (hide is a view, never ' +
  'a deletion), COMBINE messages into a count-badged ' +
  'stack by drag-handle or select mode, REORDER the ' +
  'column by the same handle (CSS order \u2014 the record ' +
  'never changes), PIN against fade, JUMP exactly N ' +
  'messages behind (loading history as needed, and ' +
  'saying so when fewer exist), and a control channel ' +
  'through which Bobbi herself queues view actions ' +
  '(hide, combine, reorder, fade, batch result cards ' +
  'over their ranges) \u2014 every one logged, marked ' +
  '\u201cby Bobbi\u201d, and one-click undoable. All of it ' +
  'is local view state keyed by the same message ' +
  'identity as the dwell store, all of it restorable ' +
  'with one Reset View, and the layer is fully ' +
  'additive: off, the stream is exactly v3.52. The ' +
  'WebGL stage (Phase 5) is not in this build.',
  'H2 description');

// ---- H3: build-identity strings --------------------------------
src = replaceOnce(src,
  "'[muse-diag] scroll decision log — v3.52 — '",
  "'[muse-diag] scroll decision log — v3.53 — '",
  'H3a diag dump header');
src = replaceOnce(src,
  "'muse scroll diag — v3.52'",
  "'muse scroll diag — v3.53'",
  'H3b diag panel title');
src = replaceOnce(src,
  "dlog('init', 'v3.52 capture live — Alt+L dumps the log');",
  "dlog('init', 'v3.53 capture live — Alt+L dumps the log');",
  'H3c init dlog');
src = replaceOnce(src,
  "console.info('[muse] module scroll control (v3.52) ready');",
  "console.info('[muse] module scroll control (v3.53) ready');",
  'H3d scroll ready line');
src = replaceOnce(src,
  "    version: '3.52',",
  "    version: '3.53',",
  'H3e choice handle version');
src = replaceOnce(src,
  "clog('choice-click trace live (v3.52): diagnostic only — ' +",
  "clog('choice-click trace live (v3.53): diagnostic only — ' +",
  'H3f choice live line');
src = replaceOnce(src,
  "console.info('[muse] module choice-click trace (v3.52) ready');",
  "console.info('[muse] module choice-click trace (v3.53) ready');",
  'H3g choice ready line');
src = replaceOnce(src,
  "console.error('[muse] module choice-click trace (v3.52) init failed:', e);",
  "console.error('[muse] module choice-click trace (v3.53) init failed:', e);",
  'H3h choice fail line');

// ---- H4: the catchup handle under its own version name ---------
src = replaceOnce(src,
  '  window.__museCatchup352 = window.__museCatchup347;\n',
  '  window.__museCatchup352 = window.__museCatchup347;\n' +
  '\n' +
  '  // v3.53: the same handle under its own version name.\n' +
  '  window.__museCatchup353 = window.__museCatchup347;\n',
  'H4 v3.53 handle alias');


// ---- N1: the Novel Interfaces module ---------------------------
// Inserted as one more inner IIFE just before the outer
// IIFE closes, at the same level as every other module.
// The module text avoids backticks and dollar-brace
// sequences so it can ride in this template literal.
const NI_MODULE = `
// ======================================================================
// v3.53 — Novel Interfaces: the message-object layer.
// Robert's Dec 26, 2026 verbs (pop / combine / swipe /
// fade), the Dec 27 design sketch's Phases 1–4, built
// Dec 30, 2026 on his ruling "ship anyway, build" with
// the sketch's recommended defaults standing in for
// R1–R6. Phase 5 (the WebGL stage) is NOT in this build.
//
// THE MODEL: the chat stream stays exactly as it is.
// On top of it this module keeps a VIEW layer: every
// message is an object that can be popped, faded,
// hidden, pinned, stacked, and reordered — locally,
// reversibly, and keyed by the SAME message identity
// the toolbox uses (fnv1a of the normalized text, first
// 1200 chars, plus the index among messages; a stamped
// dataset.museKey wins when present, and lookups fall
// back to the hash half exactly like the dwell store's
// findByKeyWithHash). Nothing here deletes, edits, or
// reorders anything on the server or in anyone else's
// view: hide is a view, combine is a view, reorder is
// CSS order on the flex wrapper (DOM order — and so
// the index half of every key — never moves).
//
// INTERFACE LAW (acceptance test, not guideline):
// focus never leaves the composer — every control in
// this module press-guards its mousedown like the
// v3.49 discipline (and lives under [data-muse-ui],
// so that module's net covers it too); the only
// focusable fields are the bridge URL/token and the
// jump-N input, which are genuine text fields. Native
// scroll, PgUp/PgDn, wheel and typing are never
// intercepted: drags start ONLY from a dedicated grip
// handle (long-press on touch), swipes engage only on
// a clear horizontal intent, and no handler in this
// module preventDefaults a scroll gesture. No
// autojump, ever: the only scroll writes are the
// user-commanded jump (and its load hunt, the dwell
// module's proven mechanism) and the anchor-delta
// place preservation the toolbox's own jumps use.
// Every verb preserves the reading place. The layer
// is additive: off, nothing is attached or applied.
// Delete this block (and set @version back to 3.52)
// to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const NI_V = '3.53';
  const NI_STORE_KEY = 'museNovel353';
  const NI_HAS_GM = typeof GM_setValue === 'function' &&
                    typeof GM_getValue === 'function';

  // ---- store -------------------------------------------------
  // One JSON object in GM storage (localStorage fallback),
  // mirroring the toolbox store's discipline: a store that
  // exists but cannot be parsed blocks writes rather than
  // being overwritten by fresh defaults.
  const niEmpty = () => ({ v: 1, convs: {}, bobbiLog: [],
    bridge: { url: '', token: '' }, decayOn: false,
    seenActions: [], layerOff: false });
  let niWritable = true;
  let ni = niEmpty();
  try {
    let raw = null;
    if (NI_HAS_GM) raw = GM_getValue(NI_STORE_KEY, null);
    if (raw == null) {
      try { raw = localStorage.getItem(NI_STORE_KEY); }
      catch (e) { /* no fallback copy */ }
    }
    if (raw != null && raw !== '') {
      const obj = typeof raw === 'object' ? raw : JSON.parse(raw);
      if (obj && typeof obj === 'object')
        ni = Object.assign(niEmpty(), obj);
      else niWritable = false;
    }
  } catch (e) { niWritable = false; }
  if (!ni.convs || typeof ni.convs !== 'object') ni.convs = {};
  if (!Array.isArray(ni.bobbiLog)) ni.bobbiLog = [];
  if (!Array.isArray(ni.seenActions)) ni.seenActions = [];
  if (!ni.bridge || typeof ni.bridge !== 'object')
    ni.bridge = { url: '', token: '' };
  const niSave = () => {
    if (!niWritable) return;
    try {
      const s = JSON.stringify(ni);
      if (NI_HAS_GM) GM_setValue(NI_STORE_KEY, s);
      else localStorage.setItem(NI_STORE_KEY, s);
    } catch (e) { /* blocked storage: state stays in memory */ }
  };

  // ---- message identity (the toolbox's own model) ------------
  const NI_UUID_RE =
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const niConvKey = () => {
    const m = location.pathname.match(NI_UUID_RE);
    return m ? 'chat:' + m[0].toLowerCase()
             : 'path:' + location.pathname;
  };
  const niCleanText = el => {
    const walker = document.createTreeWalker(el,
      NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.parentElement &&
          n.parentElement.closest('[data-muse-ui]')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      });
    let out = '';
    while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
    return out.replace(/\\s+/g, ' ').trim();
  };
  const niFnv = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };
  const niMsgKey = (el, idx) =>
    niFnv(niCleanText(el).slice(0, 1200)) + ':' + idx;
  const niKeyOf = (el, idx) => {
    if (el.dataset.museKey) return el.dataset.museKey;
    const k = niMsgKey(el, idx);
    try { el.dataset.museKey = k; } catch (e) { /* read-only */ }
    return k;
  };
  // Exact key, else the hash half — the dwell store's
  // own fallback, so view state reattaches the same way
  // marks and dwell do when indices shift under a load.
  const niFindByKey = (keyed, key) => {
    if (!key) return null;
    const exact = keyed.find(m => m.key === key);
    if (exact) return exact;
    const hash = String(key).split(':')[0];
    if (!hash) return null;
    let found = null;
    for (const m of keyed) {
      if (m.key.split(':')[0] === hash) {
        if (found) return null; // ambiguous: refuse, like dwell
        found = m;
      }
    }
    return found;
  };

  // ---- the conversation scroller + messages ------------------
  let niScrollerCache = null;
  const niMessagesIn = s => {
    let els = s.querySelectorAll(
      '[data-message-id], [data-testid*="message" i],' +
      ' [data-role="message"]');
    if (!els.length) {
      let node = s;
      while (node.children.length === 1 && node.firstElementChild &&
             !node.firstElementChild.closest('[data-muse-ui]'))
        node = node.firstElementChild;
      els = [...node.children].filter(el =>
        !el.hasAttribute('data-muse-ui') &&
        el.textContent.trim().length > 0);
    }
    return [...els];
  };
  const niScroller = () => {
    if (niScrollerCache && niScrollerCache.isConnected)
      return niScrollerCache;
    const cands = [...document.querySelectorAll('div, main, section')]
      .filter(el => {
        if (el.closest('[data-muse-ui]')) return false;
        let oy = '';
        try { oy = getComputedStyle(el).overflowY || ''; }
        catch (e) { return false; }
        if (!/(auto|scroll)/.test(oy)) return false;
        if (!(el.scrollHeight > el.clientHeight + 50)) return false;
        // the chat list is a big scroller too; it is full
        // of chat links and never holds the composer column
        if (el.querySelectorAll('a[href*="/chat/"]').length >= 3)
          return false;
        return true;
      });
    let best = null, bestN = -1;
    cands.forEach(el => {
      const n = niMessagesIn(el).length;
      if (n > bestN) { bestN = n; best = el; }
    });
    niScrollerCache = best;
    return best;
  };
  const niKeyed = () => {
    const s = niScroller();
    if (!s) return [];
    return niMessagesIn(s).map((el, i) =>
      ({ el, key: niKeyOf(el, i), i }));
  };

  // ---- landing + place preservation --------------------------
  // Land through the scroll module when it is alive (its
  // land() is the rule-1/rule-3 move); direct assignment
  // is the fallback, exactly like the toolbox's landScroll.
  const niLand = (s, top) => {
    const api = window.__museScroll337;
    if (api && typeof api.land === 'function') {
      api.land(s, top);
      return;
    }
    s.scrollTop = top;
  };
  const niFarTop = s => {
    const api = window.__museScroll337;
    if (api && typeof api.farTop === 'function')
      return api.farTop(s);
    return 0;
  };
  const niJumpToEl = el => {
    const s = niScroller();
    if (s && el) {
      const delta = el.getBoundingClientRect().top -
                    s.getBoundingClientRect().top;
      niLand(s, s.scrollTop + delta - 8);
    }
    if (el) {
      el.classList.add('muse-ni-flash');
      setTimeout(() => el.classList.remove('muse-ni-flash'), 1600);
    }
  };
  // The reading anchor: first message whose bottom edge is
  // below the scroller's top edge, plus its offset.
  const niAnchor = () => {
    const s = niScroller();
    if (!s) return null;
    const sr = s.getBoundingClientRect();
    const km = niKeyed();
    for (const m of km) {
      const r = m.el.getBoundingClientRect();
      if (r.bottom > sr.top)
        return { key: m.key, el: m.el, off: r.top - sr.top, s };
    }
    return null;
  };
  // Run fn, then put the anchor back at its exact offset
  // if the mutation moved it (the toolbox jumpToEl delta,
  // applied defensively; a hidden anchor simply means no
  // write — never a guess).
  const niWithPlace = fn => {
    const a = niAnchor();
    fn();
    if (!a) return;
    const km = niKeyed();
    const t = km.find(m => m.el === a.el) ||
              niFindByKey(km, a.key);
    if (!t) return;
    const d = t.el.getBoundingClientRect().top -
              a.s.getBoundingClientRect().top;
    const delta = d - a.off;
    if (delta) niLand(a.s, a.s.scrollTop + delta);
  };
  const niSleep = ms => new Promise(r => setTimeout(r, ms));

  // ---- per-conversation view state ---------------------------
  const niConv = () => {
    const ck = niConvKey();
    if (!ni.convs[ck])
      ni.convs[ck] = { hidden: {}, fades: {}, decayed: {},
        pins: {}, bundles: {}, order: null };
    const cs = ni.convs[ck];
    if (!cs.hidden) cs.hidden = {};
    if (!cs.fades) cs.fades = {};
    if (!cs.decayed) cs.decayed = {};
    if (!cs.pins) cs.pins = {};
    if (!cs.bundles) cs.bundles = {};
    if (!('order' in cs)) cs.order = null;
    return cs;
  };
  const niBundleOf = (cs, key) => {
    for (const id of Object.keys(cs.bundles)) {
      const b = cs.bundles[id];
      if (b && b.keys && b.keys.indexOf(key) !== -1)
        return { id, b };
    }
    return null;
  };
  const niFadeLevel = (cs, key) =>
    cs.pins[key] ? 0 : (cs.fades[key] || 0);

  // ---- toast + progress note ---------------------------------
  let niToastEl = null, niToastTimer = 0;
  const niToast = msg => {
    if (!niToastEl || !niToastEl.isConnected) {
      niToastEl = document.createElement('div');
      niToastEl.setAttribute('data-muse-ui', 'ni-toast');
      niToastEl.className = 'muse-ni-toast';
      document.body.appendChild(niToastEl);
    }
    niToastEl.textContent = msg;
    niToastEl.style.display = 'block';
    clearTimeout(niToastTimer);
    niToastTimer = setTimeout(() => {
      niToastEl.style.display = 'none';
    }, 3400);
  };
  let niProgEl = null;
  const niProgress = msg => {
    if (!msg) {
      if (niProgEl) niProgEl.style.display = 'none';
      return;
    }
    if (!niProgEl || !niProgEl.isConnected) {
      niProgEl = document.createElement('div');
      niProgEl.setAttribute('data-muse-ui', 'ni-progress');
      niProgEl.className = 'muse-ni-progress';
      document.body.appendChild(niProgEl);
    }
    niProgEl.textContent = msg;
    niProgEl.style.display = 'block';
  };

  // ---- styles --------------------------------------------------
  const niStyle = document.createElement('style');
  niStyle.textContent =
    '.muse-ni-toast{position:fixed;left:50%;bottom:84px;' +
      'transform:translateX(-50%);z-index:99999;max-width:70vw;' +
      'padding:8px 14px;border-radius:10px;font:13px system-ui;' +
      'background:rgba(20,20,24,.92);color:#f2f2f2;display:none;' +
      'box-shadow:0 4px 18px rgba(0,0,0,.35)}' +
    '.muse-ni-progress{position:fixed;left:50%;top:64px;' +
      'transform:translateX(-50%);z-index:99999;padding:6px 12px;' +
      'border-radius:999px;font:12px system-ui;display:none;' +
      'background:rgba(20,20,24,.88);color:#f2f2f2}' +
    '.muse-ni-launcher{position:fixed;right:14px;bottom:150px;' +
      'z-index:99998;width:34px;height:34px;border-radius:50%;' +
      'border:1px solid rgba(127,127,127,.5);cursor:pointer;' +
      'background:rgba(127,127,127,.18);color:inherit;' +
      'font-size:16px;line-height:1}' +
    '.muse-ni-panel{position:fixed;right:14px;bottom:192px;' +
      'z-index:99998;width:320px;max-width:92vw;max-height:70vh;' +
      'overflow-y:auto;padding:12px 14px;border-radius:12px;' +
      'font:13px system-ui;display:none;' +
      'background:rgba(24,24,30,.97);color:#eee;' +
      'border:1px solid rgba(127,127,127,.4);' +
      'box-shadow:0 8px 28px rgba(0,0,0,.4)}' +
    '.muse-ni-panel h4{margin:10px 0 6px;font-size:12px;' +
      'text-transform:uppercase;letter-spacing:.06em;opacity:.75}' +
    '.muse-ni-panel h4:first-child{margin-top:0}' +
    '.muse-ni-panel button{cursor:pointer;border-radius:7px;' +
      'border:1px solid rgba(127,127,127,.45);padding:4px 9px;' +
      'background:rgba(127,127,127,.16);color:inherit;font:12px system-ui}' +
    '.muse-ni-panel input[type="text"],' +
    '.muse-ni-panel input[type="number"]{width:100%;' +
      'box-sizing:border-box;margin:3px 0;padding:5px 8px;' +
      'border-radius:7px;border:1px solid rgba(127,127,127,.45);' +
      'background:rgba(255,255,255,.08);color:inherit;font:12px system-ui}' +
    '.muse-ni-panel input[type="number"]{width:76px}' +
    '.muse-ni-row{display:flex;gap:6px;flex-wrap:wrap;' +
      'align-items:center;margin:4px 0}' +
    '.muse-ni-note{font-size:11px;opacity:.75;margin:4px 0}' +
    '.muse-ni-trayrow,.muse-ni-logrow{display:flex;gap:6px;' +
      'align-items:baseline;justify-content:space-between;' +
      'padding:3px 0;border-bottom:1px solid rgba(127,127,127,.18)}' +
    '.muse-ni-trayrow span,.muse-ni-logrow span{overflow:hidden;' +
      'text-overflow:ellipsis;white-space:nowrap;flex:1}' +
    '.muse-ni-msg{position:relative}' +
    '.muse-ni-strip{position:absolute;top:26px;right:4px;' +
      'display:flex;gap:2px;opacity:0;transition:opacity .15s;z-index:5}' +
    '.muse-msg:hover .muse-ni-strip,.muse-ni-msg:hover .muse-ni-strip,' +
    '.muse-ni-strip:focus-within{opacity:1}' +
    '.muse-ni-sbtn{width:20px;height:20px;padding:0;cursor:pointer;' +
      'border:1px solid rgba(127,127,127,.45);border-radius:6px;' +
      'background:rgba(127,127,127,.16);color:inherit;font-size:11px;' +
      'line-height:1}' +
    '.muse-ni-grip{width:16px;height:20px;cursor:grab;' +
      'text-align:center;font-size:11px;line-height:20px;opacity:.7;' +
      'touch-action:none;user-select:none}' +
    '.muse-ni-faded-1{opacity:.6}' +
    '.muse-ni-faded-2{opacity:.3}' +
    '.muse-ni-faded-1:hover,.muse-ni-faded-2:hover{opacity:1}' +
    '.muse-ni-pinned{box-shadow:inset 3px 0 0 rgba(255,180,0,.85)}' +
    '.muse-ni-selected{outline:2px solid rgba(90,160,255,.8);' +
      'outline-offset:-2px}' +
    '.muse-ni-dragging{opacity:.65}' +
    '.muse-ni-droptarget{outline:2px dashed rgba(90,160,255,.9);' +
      'outline-offset:-2px}' +
    '.muse-ni-ph{margin:4px 0;padding:6px 10px;border-radius:8px;' +
      'font:12px system-ui;background:rgba(127,127,127,.14);' +
      'border:1px dashed rgba(127,127,127,.4);display:flex;' +
      'gap:8px;align-items:center;justify-content:space-between}' +
    '.muse-ni-ph-slim{padding:1px 10px;font-size:10px;opacity:.65}' +
    '.muse-ni-ph button,.muse-ni-card button{cursor:pointer;' +
      'border-radius:6px;border:1px solid rgba(127,127,127,.45);' +
      'padding:2px 8px;background:rgba(127,127,127,.16);' +
      'color:inherit;font:11px system-ui}' +
    '.muse-ni-card{margin:6px 0;padding:8px 10px;border-radius:10px;' +
      'font:13px system-ui;background:rgba(127,127,127,.12);' +
      'border:1px solid rgba(127,127,127,.45)}' +
    '.muse-ni-cardhead{display:flex;gap:8px;align-items:center;' +
      'justify-content:space-between}' +
    '.muse-ni-cardtitle{font-weight:600}' +
    '.muse-ni-bytag{font-size:10px;padding:1px 6px;border-radius:999px;' +
      'background:rgba(90,160,255,.25);border:1px solid rgba(90,160,255,.6)}' +
    '.muse-ni-cardbody{margin-top:6px;white-space:pre-wrap;' +
      'font-size:12px;opacity:.92}' +
    '.muse-ni-popwrap{position:fixed;inset:0;z-index:99997;' +
      'background:rgba(0,0,0,.55);display:flex;align-items:center;' +
      'justify-content:center}' +
    '.muse-ni-popcard{max-width:min(860px,92vw);max-height:86vh;' +
      'overflow-y:auto;padding:18px 20px;border-radius:14px;' +
      'background:#1d1d22;color:#eee;font:14px system-ui;' +
      'box-shadow:0 12px 40px rgba(0,0,0,.5)}' +
    '.muse-ni-popcard .muse-ni-strip{display:none}' +
    '.muse-ni-flash{animation:museNiFlash 1.6s ease-out}' +
    '@keyframes museNiFlash{0%{background:rgba(255,200,60,.45)}' +
      '100%{background:transparent}}';
  document.head.appendChild(niStyle);
`;

const NI_MODULE2 = `
  // ---- transient (never persisted) ---------------------------
  const niExpanded = new Set();   // bundle ids shown open
  const niSelected = new Set();   // keys in select mode
  let niSelMode = false;
  let niPopState = null;          // {key, scrollTop}
  let niSeq = 0;
  const niNewId = p => p + Date.now().toString(36) +
    (niSeq++).toString(36);

  // ---- the verbs (each persists, then re-applies) ------------
  const niHide = (key, by) => {
    const cs = niConv();
    cs.hidden[key] = { at: Date.now(), by: by || 'me' };
    niSave();
    niWithPlace(() => niApply());
  };
  const niUnhide = key => {
    const cs = niConv();
    if (!cs.hidden[key]) return;
    delete cs.hidden[key];
    niSave();
    niWithPlace(() => niApply());
  };
  const niSetFade = (key, level) => {
    const cs = niConv();
    if (level > 0) cs.fades[key] = level;
    else delete cs.fades[key];
    delete cs.decayed[key];
    niSave();
    niApply();
  };
  const niFadeCycle = key => {
    const cs = niConv();
    if (cs.pins[key]) {
      niToast('that message is pinned — pinned messages resist fade');
      return;
    }
    const next = ((cs.fades[key] || 0) + 1) % 3;
    niSetFade(key, next);
    niToast(next === 0 ? 'fade cleared'
      : 'faded to ' + (next === 1 ? '60%' : '30%') +
        ' — hover restores it fully');
  };
  const niFadeAbove = () => {
    const a = niAnchor();
    const km = niKeyed();
    if (!a || !km.length) { niToast('no reading position found'); return; }
    const cs = niConv();
    let n = 0;
    for (const m of km) {
      if (m.el === a.el) break;
      if (!cs.pins[m.key] && !cs.hidden[m.key] &&
          !niBundleOf(cs, m.key)) {
        if (cs.fades[m.key] !== 1) { cs.fades[m.key] = 1; n++; }
      }
    }
    niSave();
    niApply();
    niToast(n ? 'faded ' + n + ' message(s) above to 60%'
              : 'nothing above left to fade');
  };
  const niSetPin = (key, on) => {
    const cs = niConv();
    if (on) cs.pins[key] = true;
    else delete cs.pins[key];
    niSave();
    niApply();
  };
  const niCombine = (keys, opts) => {
    opts = opts || {};
    const cs = niConv();
    const km = niKeyed();
    const ordered = km.filter(m => keys.indexOf(m.key) !== -1)
      .map(m => m.key);
    const rest = keys.filter(k => ordered.indexOf(k) === -1);
    const all = ordered.concat(rest);
    if (all.length < 2) {
      niToast('combine needs at least two messages');
      return null;
    }
    // a message lives in one bundle: pull members out of
    // any bundle they already belong to (an emptied
    // bundle dissolves)
    all.forEach(k => {
      const cur = niBundleOf(cs, k);
      if (cur) {
        cur.b.keys = cur.b.keys.filter(x => x !== k);
        if (cur.b.keys.length < 2) delete cs.bundles[cur.id];
      }
    });
    const id = niNewId('b');
    cs.bundles[id] = { keys: all, kind: 'stack',
      by: opts.by || 'me', at: Date.now(),
      label: opts.label || '' };
    niSave();
    niWithPlace(() => niApply());
    return id;
  };
  const niUncombine = id => {
    const cs = niConv();
    if (!cs.bundles[id]) return;
    delete cs.bundles[id];
    niExpanded.delete(id);
    niSave();
    niWithPlace(() => niApply());
  };
  const niResultCard = (keys, title, text, by) => {
    const cs = niConv();
    const km = niKeyed();
    const ordered = km.filter(m => keys.indexOf(m.key) !== -1)
      .map(m => m.key);
    const all = ordered.concat(
      keys.filter(k => ordered.indexOf(k) === -1));
    if (!all.length) return null;
    all.forEach(k => {
      const cur = niBundleOf(cs, k);
      if (cur) {
        cur.b.keys = cur.b.keys.filter(x => x !== k);
        if (cur.b.keys.length < 2) delete cs.bundles[cur.id];
      }
    });
    const id = niNewId('r');
    cs.bundles[id] = { keys: all, kind: 'result',
      by: by || 'bobbi', at: Date.now(),
      title: title || 'Batch result', text: text || '' };
    niSave();
    niWithPlace(() => niApply());
    return id;
  };
  // Order is a list of keys in display order; messages not
  // listed keep their relative order after the listed ones.
  const niMove = (key, targetKey, before) => {
    const cs = niConv();
    const km = niKeyed();
    const base = cs.order ? cs.order.slice()
      : km.map(m => m.key);
    const from = base.indexOf(key);
    if (from === -1) base.push(key);
    else base.splice(from, 1);
    let at = base.indexOf(targetKey);
    if (at === -1) at = before ? 0 : base.length;
    else if (!before) at += 1;
    base.splice(at, 0, key);
    cs.order = base;
    niSave();
    niApply();
  };
  const niResetView = () => {
    const ck = niConvKey();
    delete ni.convs[ck];
    niExpanded.clear();
    niSelected.clear();
    niClosePop(true);
    niSave();
    niApply();
    niToast('view reset — the stream is exactly as the app made it');
  };

  // ---- POP -----------------------------------------------------
  let niPopEl = null;
  const niClosePop = silent => {
    if (niPopEl) { niPopEl.remove(); niPopEl = null; }
    if (niPopState) {
      const st = niPopState;
      niPopState = null;
      // pop back restores the recorded place to the pixel —
      // but only if something actually moved it while the
      // card was up; an untouched stream is never written.
      const s = niScroller();
      if (s && s.scrollTop !== st.scrollTop)
        niLand(s, st.scrollTop);
    }
    if (!silent) niApply();
  };
  const niPop = key => {
    const km = niKeyed();
    const t = niFindByKey(km, key);
    if (!t) { niToast('that message is not loaded right now'); return; }
    niClosePop(true);
    const s = niScroller();
    niPopState = { key: t.key,
      scrollTop: s ? s.scrollTop : 0 };
    const wrap = document.createElement('div');
    wrap.className = 'muse-ni-popwrap';
    wrap.setAttribute('data-muse-ui', 'ni-pop');
    const card = document.createElement('div');
    card.className = 'muse-ni-popcard';
    const clone = t.el.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[data-muse-ui]').forEach(n => n.remove());
    clone.style.display = '';
    clone.style.opacity = '';
    clone.classList.remove('muse-ni-faded-1', 'muse-ni-faded-2');
    card.appendChild(clone);
    const back = document.createElement('button');
    back.type = 'button';
    back.id = 'niPopBack';
    back.textContent = 'Pop back';
    back.style.marginTop = '12px';
    back.addEventListener('mousedown', e => e.preventDefault());
    back.addEventListener('click', () => niClosePop());
    card.appendChild(back);
    wrap.appendChild(card);
    // clicking the dimmed backdrop pops back; clicking the
    // card itself does not (and neither moves focus — the
    // composer keeps it throughout)
    wrap.addEventListener('mousedown', e => {
      if (e.target === wrap) niClosePop();
    });
    document.body.appendChild(wrap);
    niPopEl = wrap;
  };

  // ---- per-message strips --------------------------------------
  const niMkBtn = (act, key, glyph, title) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'muse-ni-sbtn';
    b.setAttribute('data-ni-act', act);
    b.setAttribute('data-ni-key', key);
    b.textContent = glyph;
    b.title = title;
    // the v3.49 press guard, applied at the source: the
    // press is stopped before focus can move; the click
    // still lands.
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      if (act === 'pop') niPop(key);
      else if (act === 'fade') niFadeCycle(key);
      else if (act === 'hide') {
        niHide(key, 'me');
        niToast('message hidden — undo from its placeholder or the tray');
      } else if (act === 'pin') {
        const cs = niConv();
        niSetPin(key, !cs.pins[key]);
      } else if (act === 'sel') {
        if (niSelected.has(key)) niSelected.delete(key);
        else niSelected.add(key);
        niApply();
        niRenderPanel();
      }
    });
    return b;
  };
  const niAttachStrip = (el, key) => {
    for (const ch of el.children)
      if (ch.classList && ch.classList.contains('muse-ni-strip'))
        return;
    const strip = document.createElement('span');
    strip.className = 'muse-ni-strip';
    strip.setAttribute('data-muse-ui', 'ni-strip');
    const grip = document.createElement('span');
    grip.className = 'muse-ni-grip';
    grip.setAttribute('data-ni-grip', '1');
    grip.setAttribute('data-ni-key', key);
    grip.textContent = '\\u283f';
    grip.title = 'Drag: onto a message to combine, past a ' +
      'message to reorder (touch: long-press first)';
    strip.appendChild(grip);
    strip.appendChild(niMkBtn('pop', key, '\\u2922',
      'Pop into a focused card'));
    strip.appendChild(niMkBtn('fade', key, '\\u25d0',
      'Fade a step (100 \\u2192 60 \\u2192 30 \\u2192 100)'));
    strip.appendChild(niMkBtn('hide', key, '\\u2715',
      'Hide (a local view — never a deletion)'));
    strip.appendChild(niMkBtn('pin', key, '\\u{1F4CC}',
      'Pin — resists fade'));
    strip.appendChild(niMkBtn('sel', key, '\\u25a3',
      'Select for combining'));
    el.appendChild(strip);
    el.classList.add('muse-ni-msg');
  };

  // ---- apply: reconcile the DOM with the state ---------------
  const niSnippet = (el, key) => {
    const t = niCleanText(el).slice(0, 64);
    return t || ('message ' + String(key).split(':')[0]);
  };
  const niApply = () => {
    if (ni.layerOff) return; // off means off: nothing applied
    const km = niKeyed();
    const cs = niConv();
    const s = niScroller();
    // placeholders + cards from a previous apply
    const stalePh = new Map();
    const staleCard = new Map();
    if (s) {
      s.querySelectorAll('[data-ni-ph]').forEach(n =>
        stalePh.set(n.getAttribute('data-ni-ph'), n));
      s.querySelectorAll('[data-ni-card]').forEach(n =>
        staleCard.set(n.getAttribute('data-ni-card'), n));
    }
    const usedPh = new Set(), usedCard = new Set();
    for (const m of km) {
      const bundled = niBundleOf(cs, m.key);
      const inCollapsed = bundled && !niExpanded.has(bundled.id);
      const wantHide = !!cs.hidden[m.key] || !!inCollapsed;
      const isHidden = m.el.style.display === 'none';
      if (wantHide && !isHidden) m.el.style.display = 'none';
      if (!wantHide && isHidden &&
          m.el.getAttribute('data-ni-washidden') === '1')
        m.el.style.display = '';
      if (wantHide) m.el.setAttribute('data-ni-washidden', '1');
      else m.el.removeAttribute('data-ni-washidden');
      // fade (pinned resists) + pin + selection paint
      const lv = niFadeLevel(cs, m.key);
      m.el.classList.toggle('muse-ni-faded-1', lv === 1);
      m.el.classList.toggle('muse-ni-faded-2', lv === 2);
      m.el.classList.toggle('muse-ni-pinned', !!cs.pins[m.key]);
      m.el.classList.toggle('muse-ni-selected',
        niSelected.has(m.key));
      // the hide placeholder (bundle members get the card
      // instead — the card IS their placeholder)
      if (cs.hidden[m.key] && !bundled) {
        let ph = stalePh.get(m.key);
        if (!ph) {
          ph = document.createElement('div');
          ph.className = 'muse-ni-ph';
          ph.setAttribute('data-muse-ui', 'ni-ph');
          ph.setAttribute('data-ni-ph', m.key);
          const label = document.createElement('span');
          label.textContent = 'message hidden' +
            (cs.hidden[m.key].by === 'bobbi' ? ' by Bobbi' : '') +
            ' — ' + niSnippet(m.el, m.key);
          const undo = document.createElement('button');
          undo.type = 'button';
          undo.textContent = 'Undo';
          undo.setAttribute('data-ni-undo', m.key);
          undo.addEventListener('mousedown',
            e => e.preventDefault());
          undo.addEventListener('click', () => niUnhide(m.key));
          ph.appendChild(label);
          ph.appendChild(undo);
          setTimeout(() => ph.classList.add('muse-ni-ph-slim'),
            6000);
        }
        usedPh.add(m.key);
        if (ph.parentElement !== m.el.parentElement ||
            ph.previousElementSibling !== m.el)
          m.el.after(ph);
      }
      // order: CSS order only — DOM order (and so every
      // key's index half) never moves
      if (cs.order) {
        const pos = cs.order.indexOf(m.key);
        m.el.style.order = pos === -1
          ? String(100000 + m.i) : String(pos);
      } else if (m.el.style.order)
        m.el.style.order = '';
      if (!ni.layerOff) niAttachStrip(m.el, m.key);
    }
    // bundle cards, one per bundle, before its first member
    for (const id of Object.keys(cs.bundles)) {
      const b = cs.bundles[id];
      if (!b || !b.keys || !b.keys.length) continue;
      const first = km.find(m => m.key === b.keys[0]) ||
        niFindByKey(km, b.keys[0]);
      if (!first) continue;
      let card = staleCard.get(id);
      if (!card) {
        card = document.createElement('div');
        card.className = 'muse-ni-card';
        card.setAttribute('data-muse-ui', 'ni-card');
        card.setAttribute('data-ni-card', id);
      }
      usedCard.add(id);
      // rebuild the card's contents (cheap, and always true)
      card.textContent = '';
      const head = document.createElement('div');
      head.className = 'muse-ni-cardhead';
      const title = document.createElement('span');
      title.className = 'muse-ni-cardtitle';
      title.textContent = b.kind === 'result'
        ? (b.title || 'Batch result')
        : '\\u25b8 ' + b.keys.length + ' messages';
      head.appendChild(title);
      if (b.by === 'bobbi') {
        const tag = document.createElement('span');
        tag.className = 'muse-ni-bytag';
        tag.textContent = b.kind === 'result'
          ? 'result card by Bobbi' : 'combined by Bobbi';
        head.appendChild(tag);
      }
      const btns = document.createElement('span');
      const exp = document.createElement('button');
      exp.type = 'button';
      exp.textContent = niExpanded.has(id) ? 'Collapse' : 'Expand';
      exp.setAttribute('data-ni-expand', id);
      exp.addEventListener('mousedown', e => e.preventDefault());
      exp.addEventListener('click', () => {
        if (niExpanded.has(id)) niExpanded.delete(id);
        else niExpanded.add(id);
        niApply();
      });
      const unb = document.createElement('button');
      unb.type = 'button';
      unb.textContent = b.kind === 'result'
        ? 'Remove card' : 'Uncombine';
      unb.setAttribute('data-ni-uncombine', id);
      unb.addEventListener('mousedown', e => e.preventDefault());
      unb.addEventListener('click', () => niUncombine(id));
      btns.appendChild(exp);
      btns.appendChild(unb);
      head.appendChild(btns);
      card.appendChild(head);
      if (b.kind === 'result' && b.text) {
        const body = document.createElement('div');
        body.className = 'muse-ni-cardbody';
        body.textContent = b.text;
        card.appendChild(body);
      }
      if (card.parentElement !== first.el.parentElement ||
          card.nextElementSibling !== first.el)
        first.el.before(card);
    }
    stalePh.forEach((n, k) => { if (!usedPh.has(k)) n.remove(); });
    staleCard.forEach((n, k) => { if (!usedCard.has(k)) n.remove(); });
    niRenderTray(km, cs);
  };
`;

const NI_MODULE3 = `
  // ---- the panel (launcher + Novel panel) ---------------------
  let niPanel = null, niTrayEl = null, niLogEl = null,
      niPollEl = null, niCombineBtn = null, niLayerBtn = null,
      niSelBtn = null, niDecayBtn = null;
  const niGuard = b =>
    b.addEventListener('mousedown', e => e.preventDefault());
  const niBtn = (parent, id, text, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (id) b.id = id;
    b.textContent = text;
    niGuard(b);
    b.addEventListener('click', onClick);
    parent.appendChild(b);
    return b;
  };
  const niRenderTray = (km, cs) => {
    if (!niTrayEl) return;
    km = km || niKeyed();
    cs = cs || niConv();
    niTrayEl.textContent = '';
    const keys = Object.keys(cs.hidden);
    if (!keys.length) {
      const d = document.createElement('div');
      d.className = 'muse-ni-note';
      d.textContent = 'nothing hidden in this conversation';
      niTrayEl.appendChild(d);
      return;
    }
    keys.forEach(key => {
      const row = document.createElement('div');
      row.className = 'muse-ni-trayrow';
      const t = niFindByKey(km, key);
      const label = document.createElement('span');
      label.textContent = (cs.hidden[key].by === 'bobbi'
        ? '[Bobbi] ' : '') +
        (t ? niSnippet(t.el, key) : 'message ' + key.split(':')[0]);
      const r = document.createElement('button');
      r.type = 'button';
      r.textContent = 'Restore';
      r.setAttribute('data-ni-restore', key);
      niGuard(r);
      r.addEventListener('click', () => niUnhide(key));
      row.appendChild(label);
      row.appendChild(r);
      niTrayEl.appendChild(row);
    });
  };
  const niRenderLog = () => {
    if (!niLogEl) return;
    niLogEl.textContent = '';
    const rows = ni.bobbiLog.slice(-8).reverse();
    if (!rows.length) {
      const d = document.createElement('div');
      d.className = 'muse-ni-note';
      d.textContent = 'no Bobbi actions applied yet';
      niLogEl.appendChild(d);
      return;
    }
    rows.forEach(en => {
      const row = document.createElement('div');
      row.className = 'muse-ni-logrow';
      const label = document.createElement('span');
      label.textContent = new Date(en.at).toLocaleTimeString() +
        ' — ' + en.summary + (en.undone ? ' (undone)' : '');
      row.appendChild(label);
      niLogEl.appendChild(row);
    });
  };
  const niRenderPanel = () => {
    if (niLayerBtn)
      niLayerBtn.textContent = 'Layer: ' + (ni.layerOff ? 'OFF' : 'ON');
    if (niSelBtn)
      niSelBtn.textContent = 'Select mode: ' + (niSelMode ? 'ON' : 'OFF');
    if (niCombineBtn)
      niCombineBtn.textContent =
        'Combine selected (' + niSelected.size + ')';
    if (niDecayBtn)
      niDecayBtn.textContent =
        'Decay fade: ' + (ni.decayOn ? 'ON' : 'OFF') +
        ' (default off)';
    niRenderTray();
    niRenderLog();
  };
  const niBuildPanel = () => {
    if (niPanel && niPanel.isConnected) return niPanel;
    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'muse-ni-launcher';
    launcher.setAttribute('data-muse-ui', 'ni-launcher');
    launcher.id = 'niLauncher';
    launcher.textContent = '\\u2726';
    launcher.title = 'Novel interfaces (v' + NI_V + ')';
    niGuard(launcher);
    launcher.addEventListener('click', () => {
      niBuildPanel();
      niPanel.style.display =
        niPanel.style.display === 'block' ? 'none' : 'block';
      niRenderPanel();
    });
    document.body.appendChild(launcher);
    const p = document.createElement('div');
    p.className = 'muse-ni-panel';
    p.setAttribute('data-muse-ui', 'ni-panel');
    p.id = 'niPanel';
    const h = document.createElement('h4');
    h.textContent = 'Novel interfaces — view layer';
    p.appendChild(h);
    const row1 = document.createElement('div');
    row1.className = 'muse-ni-row';
    niLayerBtn = niBtn(row1, 'niLayerBtn', 'Layer: ON', () => {
      ni.layerOff = !ni.layerOff;
      niSave();
      if (ni.layerOff) niUnapply();
      else niApply();
      niRenderPanel();
      niToast(ni.layerOff
        ? 'novel layer off — the stream is exactly as the app made it'
        : 'novel layer on');
    });
    niBtn(row1, 'niResetBtn', 'Reset view', () => niResetView());
    p.appendChild(row1);
    const note1 = document.createElement('div');
    note1.className = 'muse-ni-note';
    note1.textContent = 'Everything here is local view state. ' +
      'Hide never deletes; Reset view restores the pristine stream.';
    p.appendChild(note1);
    const hj = document.createElement('h4');
    hj.textContent = 'Jump to N behind';
    p.appendChild(hj);
    const rowJ = document.createElement('div');
    rowJ.className = 'muse-ni-row';
    const nIn = document.createElement('input');
    nIn.type = 'number';
    nIn.id = 'niJumpN';
    nIn.min = '1';
    nIn.value = '50';
    rowJ.appendChild(nIn);
    niBtn(rowJ, 'niJumpBehindBtn', 'Jump behind', () => {
      const n = parseInt(nIn.value, 10);
      if (n > 0) niJumpBehind(n, false);
      else niToast('enter how many messages behind first');
    });
    niBtn(rowJ, 'niJumpEndBtn', 'N from the end', () => {
      const n = parseInt(nIn.value, 10);
      if (n > 0) niJumpBehind(n, true);
      else niToast('enter a number first');
    });
    p.appendChild(rowJ);
    const rowF = document.createElement('div');
    rowF.className = 'muse-ni-row';
    niBtn(rowF, 'niFadeAboveBtn', 'Fade all above', () => niFadeAbove());
    niSelBtn = niBtn(rowF, 'niSelBtn', 'Select mode: OFF', () => {
      niSelMode = !niSelMode;
      if (!niSelMode) niSelected.clear();
      niApply();
      niRenderPanel();
    });
    niCombineBtn = niBtn(rowF, 'niCombineSelBtn',
      'Combine selected (0)', () => {
        if (niSelected.size < 2) {
          niToast('select at least two messages first');
          return;
        }
        const id = niCombine([...niSelected], { by: 'me' });
        if (id) {
          niSelected.clear();
          niApply();
          niRenderPanel();
          niToast('combined — expand the card to see the originals');
        }
      });
    p.appendChild(rowF);
    const rowD = document.createElement('div');
    rowD.className = 'muse-ni-row';
    niDecayBtn = niBtn(rowD, 'niDecayBtn', 'Decay fade: OFF', () => {
      ni.decayOn = !ni.decayOn;
      if (!ni.decayOn) {
        // decay gives back exactly what decay took
        const cs = niConv();
        Object.keys(cs.decayed).forEach(k => {
          if (cs.fades[k] === 1) delete cs.fades[k];
          delete cs.decayed[k];
        });
      }
      niSave();
      niApply();
      niRenderPanel();
    });
    p.appendChild(rowD);
    const ht = document.createElement('h4');
    ht.textContent = 'Hidden tray';
    p.appendChild(ht);
    niTrayEl = document.createElement('div');
    niTrayEl.id = 'niTray';
    p.appendChild(niTrayEl);
    const rowT = document.createElement('div');
    rowT.className = 'muse-ni-row';
    niBtn(rowT, 'niRestoreAllBtn', 'Restore all', () => {
      const cs = niConv();
      Object.keys(cs.hidden).forEach(k => delete cs.hidden[k]);
      niSave();
      niWithPlace(() => niApply());
      niToast('all hidden messages restored');
    });
    p.appendChild(rowT);
    const hb = document.createElement('h4');
    hb.textContent = "Bobbi's hands — control channel";
    p.appendChild(hb);
    const noteB = document.createElement('div');
    noteB.className = 'muse-ni-note';
    noteB.textContent = 'Bobbi queues view actions at a local ' +
      'bridge; this script polls it, applies them here, logs ' +
      'them, marks them, and can undo them. The script never ' +
      'parses typed chat commands — Bobbi is the processor.';
    p.appendChild(noteB);
    const urlIn = document.createElement('input');
    urlIn.type = 'text';
    urlIn.id = 'niBridgeUrl';
    urlIn.placeholder = 'bridge URL (e.g. http://127.0.0.1:8765/actions)';
    urlIn.value = ni.bridge.url || '';
    p.appendChild(urlIn);
    const tokIn = document.createElement('input');
    tokIn.type = 'text';
    tokIn.id = 'niBridgeToken';
    tokIn.placeholder = 'bridge token';
    tokIn.value = ni.bridge.token || '';
    p.appendChild(tokIn);
    const rowB = document.createElement('div');
    rowB.className = 'muse-ni-row';
    niBtn(rowB, 'niBridgeSave', 'Save + poll now', () => {
      ni.bridge.url = urlIn.value.trim();
      ni.bridge.token = tokIn.value;
      niSave();
      niToast(ni.bridge.url ? 'bridge saved — polling'
        : 'bridge cleared — polling off');
      niPoll();
    });
    niBtn(rowB, 'niUndoBobbiBtn', "Undo Bobbi's last action",
      () => niUndoBobbi());
    p.appendChild(rowB);
    niPollEl = document.createElement('div');
    niPollEl.id = 'niPollStatus';
    niPollEl.className = 'muse-ni-note';
    niPollEl.textContent = ni.bridge.url
      ? 'bridge: configured' : 'bridge: not configured';
    p.appendChild(niPollEl);
    niLogEl = document.createElement('div');
    niLogEl.id = 'niLog';
    p.appendChild(niLogEl);
    document.body.appendChild(p);
    niPanel = p;
    return p;
  };
  // Unapply: strip every DOM effect of the layer (state is
  // kept in the store; turning the layer back on restores it).
  const niUnapply = () => {
    const km = niKeyed();
    km.forEach(m => {
      if (m.el.getAttribute('data-ni-washidden') === '1')
        m.el.style.display = '';
      m.el.removeAttribute('data-ni-washidden');
      m.el.classList.remove('muse-ni-faded-1', 'muse-ni-faded-2',
        'muse-ni-pinned', 'muse-ni-selected');
      m.el.style.order = '';
      const strip = m.el.querySelector('.muse-ni-strip');
      if (strip) strip.remove();
    });
    const s = niScroller();
    if (s) s.querySelectorAll('[data-ni-ph], [data-ni-card]')
      .forEach(n => n.remove());
    niClosePop(true);
  };

  // ---- drag (handle only) + swipe ------------------------------
  // Drag starts ONLY from the grip. Mouse: after an 8px
  // intent threshold. Touch: after a 250ms long-press, so
  // scroll gestures (which move early) never become drags.
  // Nothing here ever preventDefaults: a drag is tracked,
  // the message is painted, the drop applies on release.
  let niDrag = null;
  const niDragStart = (key, x, y, touch, gripEl, pid) => {
    niDrag = { key, x0: x, y0: y, active: false,
      touch: !!touch, hoverKey: null, zone: null, el: null,
      pid: pid != null ? pid : null };
    if (touch) {
      niDrag.armTimer = setTimeout(() => {
        if (niDrag) niDrag.armed = true;
      }, 250);
    } else niDrag.armed = true;
    try {
      if (gripEl && gripEl.setPointerCapture && niDrag.pid != null)
        gripEl.setPointerCapture(niDrag.pid);
    } catch (e) { /* capture is a nicety */ }
  };
  const niDragMove = (x, y) => {
    if (!niDrag) return;
    const dx = x - niDrag.x0, dy = y - niDrag.y0;
    if (!niDrag.active) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (!niDrag.armed) { niDragCancel(); return; }
      niDrag.active = true;
      const km = niKeyed();
      const me = niFindByKey(km, niDrag.key);
      niDrag.el = me ? me.el : null;
      if (niDrag.el) niDrag.el.classList.add('muse-ni-dragging');
    }
    const km = niKeyed();
    let hover = null, zone = null;
    for (const m of km) {
      if (m.key === niDrag.key) continue;
      const r = m.el.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) {
        hover = m.key;
        const ratio = r.height > 0 ? (y - r.top) / r.height : 0.5;
        zone = ratio < 0.25 ? 'before'
          : ratio > 0.75 ? 'after' : 'onto';
        break;
      }
    }
    if (niDrag.hoverEl && niDrag.hoverEl !==
        (hover ? niFindByKey(km, hover).el : null))
      niDrag.hoverEl.classList.remove('muse-ni-droptarget');
    niDrag.hoverKey = hover;
    niDrag.zone = zone;
    niDrag.hoverEl = hover ? niFindByKey(km, hover).el : null;
    if (niDrag.hoverEl)
      niDrag.hoverEl.classList.add('muse-ni-droptarget');
  };
  const niDragEnd = () => {
    if (!niDrag) return;
    const d = niDrag;
    niDrag = null;
    if (d.armTimer) clearTimeout(d.armTimer);
    if (d.el) d.el.classList.remove('muse-ni-dragging');
    if (d.hoverEl) d.hoverEl.classList.remove('muse-ni-droptarget');
    if (!d.active || !d.hoverKey || d.hoverKey === d.key) return;
    if (d.zone === 'onto') {
      const id = niCombine([d.key, d.hoverKey], { by: 'me' });
      if (id) niToast('combined — the card holds both originals');
    } else {
      niMove(d.key, d.hoverKey, d.zone === 'before');
      niToast('moved — Reset view or drag back to undo');
    }
  };
  const niDragCancel = () => {
    if (!niDrag) return;
    if (niDrag.armTimer) clearTimeout(niDrag.armTimer);
    if (niDrag.el) niDrag.el.classList.remove('muse-ni-dragging');
    if (niDrag.hoverEl)
      niDrag.hoverEl.classList.remove('muse-ni-droptarget');
    niDrag = null;
  };
  // Swipe: a gesture front-end on the message body — clear
  // horizontal intent only (|dx| > 28 and > 2.2x |dy|),
  // past 90px on release: left hides, right pins. Every
  // swipe has a click twin on the strip.
  let niSwipe = null;
  const niWireMessage = el => {
    if (el.getAttribute('data-ni-wired') === '1') return;
    el.setAttribute('data-ni-wired', '1');
    el.addEventListener('pointerdown', e => {
      const grip = e.target.closest &&
        e.target.closest('[data-ni-grip]');
      if (grip) {
        niDragStart(grip.getAttribute('data-ni-key'),
          e.clientX, e.clientY,
          e.pointerType === 'touch', grip, e.pointerId);
        return;
      }
      if (e.target.closest &&
          e.target.closest('[data-muse-ui], a, button, input,' +
            ' textarea, [contenteditable]')) return;
      const key = el.dataset.museKey;
      if (!key) return;
      niSwipe = { key, x0: e.clientX, y0: e.clientY, on: false };
    });
    el.addEventListener('pointermove', e => {
      if (niDrag) { niDragMove(e.clientX, e.clientY); return; }
      if (!niSwipe) return;
      const dx = e.clientX - niSwipe.x0;
      const dy = e.clientY - niSwipe.y0;
      if (!niSwipe.on) {
        if (Math.abs(dx) > 28 && Math.abs(dx) > 2.2 * Math.abs(dy))
          niSwipe.on = true;
        else if (Math.abs(dy) > 28) { niSwipe = null; return; }
        else return;
      }
      el.style.transform = 'translateX(' + dx + 'px)';
    });
    const finish = e => {
      if (niDrag) { niDragEnd(); return; }
      if (!niSwipe) return;
      const sw = niSwipe;
      niSwipe = null;
      el.style.transform = '';
      if (!sw.on) return;
      const dx = e.clientX - sw.x0;
      if (dx < -90) {
        niHide(sw.key, 'me');
        niToast('hidden by swipe — undo from the placeholder');
      } else if (dx > 90) {
        const cs = niConv();
        niSetPin(sw.key, !cs.pins[sw.key]);
        niToast(cs.pins[sw.key] ? 'pinned — resists fade' : 'unpinned');
      }
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', () => {
      niDragCancel();
      if (niSwipe) { niSwipe = null; el.style.transform = ''; }
    });
  };
`;

const NI_MODULE4 = `
  // ---- Phase 3: jump to N behind ------------------------------
  // The dwell module's proven load hunt, pointed at a
  // count: park at the far end, nudge the app's scroll
  // listener, wait, recount — until N messages sit behind
  // the reading anchor or the beginning of the chat is
  // proven (same signature, three stale rounds). The
  // progress note never takes focus. Honest endings: if
  // fewer than N exist, everything loads, the jump lands
  // on the oldest message, and the note says exactly how
  // many behind exist. Clicking the jump button again
  // mid-hunt cancels and restores the starting scrollTop.
  let niJumpState = null;
  const niJumpBehind = async (n, fromEnd) => {
    n = Math.floor(Number(n) || 0);
    if (n < 1) { niToast('enter how many messages first'); return; }
    if (niJumpState) { niJumpState.cancelled = true; return; }
    const s = niScroller();
    if (!s) { niToast('message list not found on this page'); return; }
    const ck = niConvKey();
    const hunt = { cancelled: false };
    niJumpState = hunt;
    const startTop = s.scrollTop;
    const finish = msg => {
      niJumpState = null;
      niProgress('');
      if (msg) niToast(msg);
    };
    const topEl = () => {
      const km = niKeyed();
      const sr = s.getBoundingClientRect();
      for (const m of km)
        if (m.el.getBoundingClientRect().bottom > sr.top) return m.el;
      return km.length ? km[km.length - 1].el : null;
    };
    const anchor = topEl();
    const behindOf = () => {
      const km = niKeyed();
      if (!anchor) return km.length;
      const i = km.findIndex(m => m.el === anchor);
      return i === -1 ? km.length : i;
    };
    const sig = () => {
      const km = niKeyed();
      return s.scrollHeight + '|' + km.length + '|' +
        (km.length ? km[0].key : '');
    };
    const loadRound = async () => {
      niLand(s, niFarTop(s));
      try { s.dispatchEvent(new Event('scroll', { bubbles: true })); }
      catch (e) { /* the landing itself is the nudge */ }
      await niSleep(650);
    };
    if (!fromEnd) {
      let stale = 0, last = '';
      for (let round = 0; round < 120; round++) {
        if (hunt.cancelled) {
          niLand(s, startTop);
          return finish('jump cancelled — back where you were');
        }
        if (niConvKey() !== ck) return finish('');
        const b = behindOf();
        if (b >= n) {
          const km = niKeyed();
          niJumpToEl(km[b - n].el);
          return finish('jumped ' + n + ' behind');
        }
        niProgress('loading history\\u2026 ' + b + ' of ' + n +
          ' behind — click Jump again to stop');
        const sg0 = sig();
        await loadRound();
        const sg = sig();
        if (sg === sg0 && sg === last) {
          if (++stale >= 3) break;
        } else stale = 0;
        last = sg;
      }
      const b = behindOf();
      const km = niKeyed();
      if (b >= n && km[b - n]) {
        niJumpToEl(km[b - n].el);
        return finish('jumped ' + n + ' behind');
      }
      if (km.length) niJumpToEl(km[0].el);
      return finish('only ' + Math.max(0, b) +
        ' behind exist — landed on the oldest');
    }
    // from the end: the total is only known once history
    // is fully loaded, so hunt to the proven beginning
    let staleE = 0, lastE = '';
    for (let round = 0; round < 120; round++) {
      if (hunt.cancelled) {
        niLand(s, startTop);
        return finish('jump cancelled — back where you were');
      }
      if (niConvKey() !== ck) return finish('');
      niProgress('loading history\\u2026 ' + niKeyed().length +
        ' messages so far — click again to stop');
      const sg0 = sig();
      await loadRound();
      const sg = sig();
      if (sg === sg0 && sg === lastE) {
        if (++staleE >= 3) break;
      } else staleE = 0;
      lastE = sg;
    }
    const km = niKeyed();
    if (!km.length) return finish('no messages found');
    const back = km.length - 1;
    if (back < n) {
      niJumpToEl(km[0].el);
      return finish('only ' + back +
        ' behind the end exist — landed on the oldest');
    }
    niJumpToEl(km[km.length - 1 - n].el);
    return finish('jumped ' + n + ' from the end');
  };

  // ---- Phase 4: the control channel (client side) -------------
  // Bobbi queues view actions at a bridge endpoint; this
  // client polls it every few seconds and applies them.
  // Actions address messages by key (exact, else the
  // hash half — the dwell store's fallback). Every
  // application is logged with its undo record; undo
  // applies the inverse and marks the entry undone.
  const niResolve = a => {
    const km = niKeyed();
    const one = k => niFindByKey(km, k);
    return { km, one };
  };
  const niApplyRemote = a => {
    if (!a || !a.type) return false;
    const cs = niConv();
    const { one } = niResolve(a);
    const keyOf = raw => {
      const t = raw ? one(raw) : null;
      return t ? t.key : null;
    };
    let summary = '', undo = null;
    if (a.type === 'hide' || a.type === 'unhide') {
      const k = keyOf(a.key);
      if (!k) return false;
      if (a.type === 'hide') {
        if (cs.hidden[k]) return false;
        niHide(k, 'bobbi');
        undo = { t: 'unhide', key: k };
        summary = 'hid a message';
      } else {
        if (!cs.hidden[k]) return false;
        niUnhide(k);
        undo = { t: 'hide', key: k };
        summary = 'unhid a message';
      }
    } else if (a.type === 'fade') {
      const k = keyOf(a.key);
      if (!k) return false;
      const prev = cs.fades[k] || 0;
      niSetFade(k, Math.max(0, Math.min(2, a.level | 0)));
      undo = { t: 'fade', key: k, level: prev };
      summary = 'set fade to ' + (a.level | 0) + ' on a message';
    } else if (a.type === 'pin' || a.type === 'unpin') {
      const k = keyOf(a.key);
      if (!k) return false;
      niSetPin(k, a.type === 'pin');
      undo = { t: a.type === 'pin' ? 'unpin' : 'pin', key: k };
      summary = (a.type === 'pin' ? 'pinned' : 'unpinned') +
        ' a message';
    } else if (a.type === 'combine') {
      const keys = (a.keys || []).map(keyOf).filter(Boolean);
      if (keys.length < 2) return false;
      const id = niCombine(keys, { by: 'bobbi', label: a.label });
      if (!id) return false;
      undo = { t: 'uncombine', id };
      summary = 'combined ' + keys.length + ' messages';
    } else if (a.type === 'uncombine') {
      const k = keyOf(a.key);
      const cur = k ? niBundleOf(cs, k) : null;
      if (!cur) return false;
      const def = JSON.parse(JSON.stringify(cur.b));
      niUncombine(cur.id);
      undo = { t: 'restoreBundle', id: cur.id, bundle: def };
      summary = 'uncombined a stack';
    } else if (a.type === 'moveBefore' || a.type === 'moveAfter') {
      const k = keyOf(a.key);
      const tk = keyOf(a.beforeKey || a.afterKey || a.targetKey);
      if (!k || !tk) return false;
      const prevOrder = cs.order ? cs.order.slice() : null;
      niMove(k, tk, a.type === 'moveBefore');
      undo = { t: 'order', order: prevOrder };
      summary = 'reordered a message';
    } else if (a.type === 'result') {
      const keys = (a.keys || []).map(keyOf).filter(Boolean);
      if (!keys.length) return false;
      const id = niResultCard(keys, a.title, a.text, 'bobbi');
      if (!id) return false;
      undo = { t: 'uncombine', id };
      summary = 'inserted a result card over ' + keys.length +
        ' message(s)';
    } else if (a.type === 'reset') {
      niResetView();
      summary = 'reset the view';
      undo = null; // a reset is a floor, not an undoable step
    } else {
      return false; // unknown action: never guess
    }
    ni.bobbiLog.push({ id: a.id || niNewId('a'),
      at: Date.now(), type: a.type, summary, undo,
      undone: false });
    if (ni.bobbiLog.length > 50) ni.bobbiLog.splice(0,
      ni.bobbiLog.length - 50);
    niSave();
    niRenderLog();
    return true;
  };
  const niApplyUndo = u => {
    if (!u) return;
    const cs = niConv();
    if (u.t === 'unhide') {
      delete cs.hidden[u.key];
      niSave();
      niWithPlace(() => niApply());
    } else if (u.t === 'hide') niHide(u.key, 'bobbi');
    else if (u.t === 'fade') niSetFade(u.key, u.level);
    else if (u.t === 'pin') niSetPin(u.key, true);
    else if (u.t === 'unpin') niSetPin(u.key, false);
    else if (u.t === 'uncombine') niUncombine(u.id);
    else if (u.t === 'restoreBundle') {
      cs.bundles[u.id] = u.bundle;
      niSave();
      niWithPlace(() => niApply());
    } else if (u.t === 'order') {
      cs.order = u.order;
      niSave();
      niApply();
    }
  };
  const niUndoBobbi = () => {
    for (let i = ni.bobbiLog.length - 1; i >= 0; i--) {
      const en = ni.bobbiLog[i];
      if (en.undone || !en.undo) continue;
      niApplyUndo(en.undo);
      en.undone = true;
      niSave();
      niRenderLog();
      niToast('undid Bobbi\\'s action: ' + en.summary);
      return true;
    }
    niToast('nothing of Bobbi\\'s left to undo');
    return false;
  };
  const niPollStatus = txt => {
    if (niPollEl) niPollEl.textContent = txt;
  };
  const niPoll = async () => {
    const url = ni.bridge.url;
    if (!url) { niPollStatus('bridge: not configured'); return; }
    try {
      const res = await window.fetch(url, {
        headers: { 'X-Muse-Bridge-Token': ni.bridge.token || '' }
      });
      if (!res || !res.ok) {
        niPollStatus('bridge: HTTP ' + (res ? res.status : '?'));
        return;
      }
      const data = await res.json();
      const actions = (data && data.actions) || [];
      let applied = 0;
      for (const a of actions) {
        if (!a || !a.id) continue;
        if (ni.seenActions.indexOf(a.id) !== -1) continue;
        ni.seenActions.push(a.id);
        if (niApplyRemote(a)) applied++;
      }
      if (ni.seenActions.length > 200)
        ni.seenActions = ni.seenActions.slice(-200);
      niSave();
      niPollStatus('bridge ok — ' +
        new Date().toLocaleTimeString() +
        (applied ? ' — applied ' + applied : ' — nothing new'));
    } catch (e) {
      niPollStatus('bridge unreachable (will retry)');
    }
  };

  // ---- decay (built, OFF by default — R5) ----------------------
  // When Robert turns it on: messages the dwell store
  // counts as read (the toolbox GM store, read-only here)
  // and that sit above the reading top fade one step.
  // The dwell entry is a millisecond count; the toolbox's
  // read threshold is length-scaled, so this uses a
  // conservative flat proxy (4s of dwell) and only ever
  // steps to 60%, never 30%. Decay tracks its own fades
  // (cs.decayed) so turning it off gives them all back.
  const niDecayTick = () => {
    if (!ni.decayOn || ni.layerOff) return;
    let dw = null;
    try {
      let raw = NI_HAS_GM ? GM_getValue('museToolboxV1', null)
        : null;
      if (raw == null) raw = localStorage.getItem('museToolboxV1');
      const o = typeof raw === 'object' && raw !== null
        ? raw : JSON.parse(raw || 'null');
      dw = o && o.dwell ? o.dwell[niConvKey()] : null;
    } catch (e) { dw = null; }
    if (!dw) return;
    const a = niAnchor();
    if (!a) return;
    const cs = niConv();
    const km = niKeyed();
    let changed = false;
    for (const m of km) {
      if (m.el === a.el) break;
      if (cs.pins[m.key] || cs.hidden[m.key] ||
          niBundleOf(cs, m.key)) continue;
      if (cs.fades[m.key]) continue;
      const ms = dw[m.key];
      if (typeof ms === 'number' && ms >= 4000) {
        cs.fades[m.key] = 1;
        cs.decayed[m.key] = true;
        changed = true;
      }
    }
    if (changed) { niSave(); niApply(); }
  };

  // ---- scan: attach, wire, reconcile ---------------------------
  let niLastConv = '';
  const niScan = () => {
    try {
      niBuildPanel();
      if (ni.layerOff) return;
      const ck = niConvKey();
      if (ck !== niLastConv) {
        niLastConv = ck;
        niClosePop(true);
        niExpanded.clear();
        niSelected.clear();
      }
      niKeyed().forEach(m => niWireMessage(m.el));
      niApply();
      niDecayTick();
    } catch (e) { /* a scan must never take the page down */ }
  };
  niBuildPanel();
  niScan();
  setInterval(niScan, 2000);
  setInterval(() => { niPoll(); }, 4000);
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Novel interfaces — toggle panel',
      () => {
        niBuildPanel();
        niPanel.style.display =
          niPanel.style.display === 'block' ? 'none' : 'block';
        niRenderPanel();
      });
    GM_registerMenuCommand('Novel interfaces — reset view',
      () => niResetView());
  }

  // ---- the console/test handle ---------------------------------
  window.__museNovel353 = {
    version: NI_V,
    convKey: niConvKey,
    keys: () => niKeyed().map(m => m.key),
    state: () => JSON.parse(JSON.stringify(ni)),
    conv: () => JSON.parse(JSON.stringify(niConv())),
    pop: niPop, closePop: () => niClosePop(),
    hide: k => niHide(k, 'me'), unhide: niUnhide,
    fadeCycle: niFadeCycle, setFade: niSetFade,
    fadeAbove: niFadeAbove,
    pin: k => niSetPin(k, true), unpin: k => niSetPin(k, false),
    combine: (keys, by) => niCombine(keys, { by: by || 'me' }),
    uncombine: niUncombine,
    resultCard: (keys, title, text) =>
      niResultCard(keys, title, text, 'bobbi'),
    move: niMove, reset: niResetView,
    jumpBehind: niJumpBehind,
    applyRemote: niApplyRemote, undoBobbi: niUndoBobbi,
    poll: niPoll,
    setLayer: off => {
      ni.layerOff = !!off;
      niSave();
      if (ni.layerOff) niUnapply();
      else niApply();
    },
    panel: () => niPanel,
    renderPanel: niRenderPanel
  };
  console.info('[muse] module novel interfaces (v3.53) ready');
  } catch (e) {
    console.error('[muse] module novel interfaces (v3.53) init failed:', e);
  }
})();
`;

// ---- insertion + write-out --------------------------------------
const tailAt = src.lastIndexOf('})();');
if (tailAt === -1) fail('N1: outer IIFE close not found');
src = src.slice(0, tailAt) + NI_MODULE + NI_MODULE2 + NI_MODULE3 +
  NI_MODULE4 + '\n' + src.slice(tailAt);
console.log('  ok  N1 novel interfaces module appended ' +
  '(Phases 1-4; Phase 5 deliberately absent)');

fs.writeFileSync(FILE, src);
const outSha = crypto.createHash('sha256').update(src).digest('hex');
console.log('build-v353: wrote v3.53, ' +
  Buffer.byteLength(src, 'utf8') + ' B, sha256 ' + outSha);
