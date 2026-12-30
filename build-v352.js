// build-v352.js — main v3.51 -> v3.52. Main script
// only; the learn hook is untouched (stays v1.2 — see
// the note at L6 below). LOCAL BUILD: this script only
// rewrites the file in this directory. Publishing (git
// commit + push with read-back verify) is a separate
// step, as before.
//
// Robert, Dec 24, 2026 ~23:07 EST: "i think the learn
// token function thing isn't working right and it's
// broken can you try to fix it" — after three learn
// tokens (BROADCAST-LEARN-NSBC1H, -KTULI2, -GIWKQK)
// surfaced as sent messages within ~25 minutes with no
// completed learn: the fourth consecutive live failure
// of Broadcast Learn. The read-only audit
// (LEARN-AUDIT-2026-12-24.md) confirmed the capture
// mechanisms are sound; the defects live in the seams
// the harness never exercised. This build fixes, in
// the audit's suggested order:
//
//   F9+F1 — ONE shared, PERSISTED arming/outcome
//     record (v2) replaces the wholesale-overwrite
//     shared record + in-memory-only verdict state.
//     Arming merges the record's tokens (from any tab)
//     instead of orphaning them; the 90 s verdict is
//     persisted and surfaced in ANY tab's panel, and
//     any tab's interval persists one at 105 s if the
//     arming tab is gone.
//   F14 — a learn token never rides a composer draft:
//     token-bearing text is never autosaved, a stored
//     token is stripped at restore (a pure-token draft
//     is dropped), pure-token drafts are purged once,
//     and a token sent while NO arming matches it gets
//     a named verdict ("that token is not armed")
//     instead of silence. The token generator also
//     guarantees a six-character suffix now.
//   F2 — considerCapture no longer early-returns on a
//     stale tab-local learning.done; a newer shared
//     arming resets the tab's consumed state.
//   F3 — a consumed token stops matching everywhere
//     (consumed list in the shared record), and a
//     landed template cannot be overwritten by a later
//     echo/sync request carrying the token string
//     (template-age guard: a capture whose token was
//     armed before the stored template's learnedAt is
//     refused).
//   F4/F5 — the 3 s interval renders persisted learn
//     state BEFORE the learnActive() early return that
//     made the flip unreachable in non-arming tabs, and
//     renderStatus checks a fresh-enough template
//     before every in-progress branch.
//   F10/F12 — arming states whether the companion hook
//     is actually running in this tab (hookArmNote),
//     and the WebSocket-sighting status branches on the
//     same check instead of crediting an absent hook.
//   F13 (trivial, folded in) — tab-local tokens expire
//     on the same 24 h rule as the shared record.
//
// Deliberately NOT in this build (audit's second
// pass): F6 (WS send-gate semantics), F7 (chat-id
// extraction), F8 (diag attribution), F11 (main
// bodyToText stream branch). The hook stays v1.2:
// its captures delete the shared record, and the
// main script covers that path — the interval settle
// persists consumption when the record survives, and
// the template-age guard refuses echo overwrites
// regardless of which tab or hook captured.
const fs = require('fs');
const crypto = require('crypto');
const DIR = '/home/hatch/workspace/userscript-v3/';
const FILE = DIR + 'muse-no-scroll-jump.user.js';
const read = p => fs.readFileSync(p, 'utf8');
const fail = m => { throw new Error('build-v352: ' + m); };
const replaceOnce = (src, oldText, newText, label) => {
  const n = src.split(oldText).length - 1;
  if (n !== 1) fail(label + ': anchor found ' + n + ' times (want 1)');
  console.log('  ok  ' + label);
  return src.split(oldText).join(newText);
};

let src = read(FILE);
const inSha = crypto.createHash('sha256').update(src).digest('hex');
if (!src.includes('// @version      3.51'))
  fail('input is not v3.51 — refusing to build');
if (inSha !== '4a2de4e1c44a06792c44e905b22f079a5ea3d6d9f0c6a2ec40c69646eb434393')
  fail('input sha256 is not the published v3.51 — refusing to build');
console.log('build-v352: input v3.51, ' + src.length + ' B, sha256 ' + inSha);

// ---- H1/H2: version + description ------------------------------
src = replaceOnce(src,
  '// @version      3.51',
  '// @version      3.52',
  'H1 version');
src = replaceOnce(src,
  'a source or target that has gone away is a logged no-op, never a click on a wrong element.',
  'a source or target that has gone away is a logged no-op, never a click on a wrong element. ' +
  '(v3.52) Broadcast Learn is rebuilt around one shared, persisted arming/outcome record: ' +
  'arming in a second tab merges with the first tab\u2019s tokens instead of orphaning them, ' +
  'a consumed token stops matching in every tab, a landed capture flips the panel in every ' +
  'tab (not only the arming one), the 90-second verdict is persisted and shown in any tab, ' +
  'arming states whether the companion hook is actually running in this tab, a learn token ' +
  'can no longer ride a composer draft, and a token sent while unarmed gets a named verdict ' +
  'instead of silence.',
  'H2 description');

// ---- H3: build-identity strings (a pasted log names its build) --
src = replaceOnce(src,
  "'[muse-diag] scroll decision log — v3.51 — '",
  "'[muse-diag] scroll decision log — v3.52 — '",
  'H3a diag dump header');
src = replaceOnce(src,
  "'muse scroll diag — v3.51'",
  "'muse scroll diag — v3.52'",
  'H3b diag panel title');
src = replaceOnce(src,
  "dlog('init', 'v3.51 capture live — Alt+L dumps the log');",
  "dlog('init', 'v3.52 capture live — Alt+L dumps the log');",
  'H3c init dlog');
src = replaceOnce(src,
  "console.info('[muse] module scroll control (v3.51) ready');",
  "console.info('[muse] module scroll control (v3.52) ready');",
  'H3d scroll ready line');
src = replaceOnce(src,
  "    version: '3.51',",
  "    version: '3.52',",
  'H3e choice handle version');
src = replaceOnce(src,
  "clog('choice-click trace live (v3.51): diagnostic only — ' +",
  "clog('choice-click trace live (v3.52): diagnostic only — ' +",
  'H3f choice live line');
src = replaceOnce(src,
  "console.info('[muse] module choice-click trace (v3.51) ready');",
  "console.info('[muse] module choice-click trace (v3.52) ready');",
  'H3g choice ready line');
src = replaceOnce(src,
  "console.error('[muse] module choice-click trace (v3.51) init failed:', e);",
  "console.error('[muse] module choice-click trace (v3.52) init failed:', e);",
  'H3h choice fail line');

// ---- H4: the catchup handle under its own version name ----------
src = replaceOnce(src,
  '  window.__museCatchup351 = window.__museCatchup347;\n',
  '  window.__museCatchup351 = window.__museCatchup347;\n' +
  '\n' +
  '  // v3.52: the same handle under its own version name.\n' +
  '  window.__museCatchup352 = window.__museCatchup347;\n',
  'H4 v3.52 handle alias');

// ---- L0: the v3.52 audit note atop the capture section ----------
src = replaceOnce(src,
  '  // standing route, and no Learned is ever faked.\n' +
  '  const LS_LEARN = \'museBroadcastLearn\';',
  '  // standing route, and no Learned is ever faked.\n' +
  '  //\n' +
  '  // (9) v3.52 (Dec 24, late: three fresh tokens sent in\n' +
  '  // ~25 minutes, no learn, and one of them — NSBC1H —\n' +
  '  // provably the Dec 21 token recycled through a\n' +
  '  // composer draft). The full audit is\n' +
  '  // LEARN-AUDIT-2026-12-24.md. Its verdict: the capture\n' +
  '  // mechanisms were never the problem — the SEAMS were.\n' +
  '  // Arming state was overwritten wholesale between tabs\n' +
  '  // (F1), a stale tab-local done flag blocked later\n' +
  '  // cross-tab re-arms forever (F2), a consumed token\n' +
  '  // stayed matchable in other tabs and could overwrite\n' +
  '  // a good template with an echo request (F3), the\n' +
  '  // panel flip was unreachable in non-arming tabs (F4)\n' +
  '  // and renderStatus re-rendered "Learning…" over a\n' +
  '  // landed template (F5), the only guaranteed verdict\n' +
  '  // lived in the arming tab\u2019s memory and died with it\n' +
  '  // (F9), arming never checked the capture machinery\n' +
  '  // exists (F10/F12), tab-local tokens never expired\n' +
  '  // (F13), and a token could ride a composer draft for\n' +
  '  // days and be sent with no arming anywhere near it\n' +
  '  // (F14). v3.52 answers with ONE shared, persisted\n' +
  '  // arming/outcome record (below): every tab reads it,\n' +
  '  // every outcome is written to it, and every failure\n' +
  '  // mode above now produces a visible verdict in the\n' +
  '  // tab the user is actually looking at.\n' +
  '  const LS_LEARN = \'museBroadcastLearn\';',
  'L0 v3.52 audit comment');

// ---- L1: declarations — tab id, render key, token pattern -------
src = replaceOnce(src,
  '  const LS_LEARN = \'museBroadcastLearn\';\n' +
  '  const LEARN_FRESH_MS = 24 * 60 * 60 * 1000; // v3.36: was 10 min (defect 4)\n' +
  '  const LEARN_TOKENS_KEPT = 3;\n' +
  '  let learning = null; // {token, tokens, done, seen, detail, wsEcho, diag, armedAt}',
  '  const LS_LEARN = \'museBroadcastLearn\';\n' +
  '  const LEARN_FRESH_MS = 24 * 60 * 60 * 1000; // v3.36: was 10 min (defect 4)\n' +
  '  const LEARN_TOKENS_KEPT = 3;\n' +
  '  let learning = null; // {token, tokens, done, seen, detail, wsEcho, diag, armedAt}\n' +
  '  // v3.52: a short per-tab id, recorded in the shared\n' +
  '  // record\u2019s tokenMeta so a panel can say WHICH tab\n' +
  '  // armed a token instead of dropping orphaned tokens\n' +
  '  // silently (F1).\n' +
  '  const BC_TAB = Math.random().toString(36).slice(2, 6);\n' +
  '  // v3.52: the shared-record/template fingerprint the\n' +
  '  // 3 s interval last rendered — a change means some\n' +
  '  // tab\u2019s learn state moved and every panel re-renders\n' +
  '  // from the record (F4/F9).\n' +
  '  let lastLearnKey = \'\';\n' +
  '  // v3.52: the last unarmed token this tab already gave\n' +
  '  // the not-armed verdict for (F14) — once per token per\n' +
  '  // session, so the verdict informs instead of nagging.\n' +
  '  let patternVerdictFor = null;\n' +
  '  // v3.52: the token shape, shared by the unarmed-token\n' +
  '  // sighting scan (F14).\n' +
  '  const LEARN_TOKEN_PATTERN = /BROADCAST-LEARN-[A-Z0-9]{4,}/;\n' +
  '  // v3.52: mint a token with a guaranteed six-character\n' +
  '  // suffix — through v3.51 a single Math.random()\n' +
  '  // base-36 slice could terminate early and yield fewer\n' +
  '  // (audit F14, side note).\n' +
  '  const newLearnToken = () => {\n' +
  '    let s = \'\';\n' +
  '    while (s.length < 6)\n' +
  '      s += Math.random().toString(36).slice(2);\n' +
  '    return \'BROADCAST-LEARN-\' + s.slice(0, 6).toUpperCase();\n' +
  '  };',
  'L1 declarations');

// ---- L2: the shared record — load/save/consume helpers ----------
src = replaceOnce(src,
  '  const loadSharedLearn = () => {\n' +
  '    try {\n' +
  '      const raw = JSON.parse(localStorage.getItem(LS_LEARN) || \'null\');\n' +
  '      if (raw && Array.isArray(raw.tokens) && raw.tokens.length &&\n' +
  '          Date.now() - (raw.armedAt || 0) < LEARN_FRESH_MS) return raw;\n' +
  '    } catch (e) { /* no shared arming to adopt */ }\n' +
  '    return null;\n' +
  '  };\n' +
  '  const saveSharedLearn = rec => {\n' +
  '    try {\n' +
  '      if (rec) localStorage.setItem(LS_LEARN, JSON.stringify(rec));\n' +
  '      else localStorage.removeItem(LS_LEARN);\n' +
  '    } catch (e) { /* blocked storage: arming stays tab-local */ }\n' +
  '  };',
  '  // v3.52 (F1/F9): the shared record is the single\n' +
  '  // source of truth for Broadcast Learn, in every tab.\n' +
  '  // Shape (v2): { v, tokens: [strings — the hook reads\n' +
  '  // exactly this field, unchanged], tokenMeta:\n' +
  '  // {token: {at, tab, chat}}, armedAt, status:\n' +
  '  // \'armed\'|\'captured\'|\'failed\', verdict, verdictAt,\n' +
  '  // consumed: [tokens], learnedAt }. Through v3.51 the\n' +
  '  // record held bare tokens + armedAt only, arming\n' +
  '  // overwrote it wholesale from tab-local state (F1),\n' +
  '  // and the only outcome record — the 90 s diagnostic\n' +
  '  // — lived in the arming tab\u2019s memory (F9). A v1\n' +
  '  // record (written by any older build, or by hook\n' +
  '  // v1.2\u2019s arming check) loads with defaults, so old\n' +
  '  // and new builds share the key safely.\n' +
  '  const loadSharedRecord = () => {\n' +
  '    try {\n' +
  '      const raw = JSON.parse(localStorage.getItem(LS_LEARN) || \'null\');\n' +
  '      if (!raw || typeof raw !== \'object\') return null;\n' +
  '      const strings = a => Array.isArray(a)\n' +
  '        ? a.filter(t => typeof t === \'string\' && t) : [];\n' +
  '      return {\n' +
  '        v: raw.v || 1,\n' +
  '        tokens: strings(raw.tokens),\n' +
  '        tokenMeta: (raw.tokenMeta &&\n' +
  '          typeof raw.tokenMeta === \'object\') ? raw.tokenMeta : {},\n' +
  '        armedAt: raw.armedAt || 0,\n' +
  '        status: raw.status || \'armed\',\n' +
  '        verdict: raw.verdict || null,\n' +
  '        verdictAt: raw.verdictAt || 0,\n' +
  '        consumed: strings(raw.consumed),\n' +
  '        learnedAt: raw.learnedAt || 0\n' +
  '      };\n' +
  '    } catch (e) { /* no shared record to read */ }\n' +
  '    return null;\n' +
  '  };\n' +
  '  // The MATCHABLE view of the record: tokens present,\n' +
  '  // fresh, and not consumed by a capture. (A \'failed\'\n' +
  '  // record keeps its tokens — the 90 s verdict is an\n' +
  '  // outcome-so-far, and the token stays armed for\n' +
  '  // 24 h, exactly as the verdict text promises.)\n' +
  '  const loadSharedLearn = () => {\n' +
  '    const rec = loadSharedRecord();\n' +
  '    if (rec && rec.tokens.length && rec.status !== \'captured\' &&\n' +
  '        Date.now() - (rec.armedAt || 0) < LEARN_FRESH_MS)\n' +
  '      return rec;\n' +
  '    return null;\n' +
  '  };\n' +
  '  const saveSharedRecord = rec => {\n' +
  '    try {\n' +
  '      if (rec) localStorage.setItem(LS_LEARN, JSON.stringify(rec));\n' +
  '      else localStorage.removeItem(LS_LEARN);\n' +
  '    } catch (e) { /* blocked storage: arming stays tab-local */ }\n' +
  '  };\n' +
  '  const saveSharedLearn = saveSharedRecord; // v3.52: one writer\n' +
  '  // v3.52 (F3): a token any tab\u2019s capture consumed.\n' +
  '  const isConsumed = t => {\n' +
  '    const rec = loadSharedRecord();\n' +
  '    return !!(rec && rec.consumed.includes(t));\n' +
  '  };\n' +
  '  // v3.52 (F3): when the arming that minted a token\n' +
  '  // began — this tab\u2019s entries first, then the shared\n' +
  '  // record\u2019s per-token meta, then the record\u2019s own\n' +
  '  // armedAt. 0 when unknown (the template-age guard in\n' +
  '  // considerCapture then does not fire).\n' +
  '  const tokenArmedAt = t => {\n' +
  '    if (learning && learning.tokens) {\n' +
  '      const e = learning.tokens.find(x => x.t === t);\n' +
  '      if (e && e.at) return e.at;\n' +
  '      if (learning.token === t && learning.armedAt)\n' +
  '        return learning.armedAt;\n' +
  '    }\n' +
  '    const rec = loadSharedRecord();\n' +
  '    if (rec) {\n' +
  '      const meta = rec.tokenMeta && rec.tokenMeta[t];\n' +
  '      if (meta && meta.at) return meta.at;\n' +
  '      if (rec.tokens.includes(t)) return rec.armedAt || 0;\n' +
  '    }\n' +
  '    return 0;\n' +
  '  };',
  'L2 shared record v2');

// ---- L3: hookArmNote (F10/F12), before armedTokens --------------
src = replaceOnce(src,
  '  // Every token a capture may match right now: this tab\'s recent\n' +
  '  // armings plus any fresh shared arming from another tab.\n' +
  '  const armedTokens = () => {',
  '  // v3.52 (F10/F12): one plain sentence stating whether\n' +
  '  // the capture machinery exists IN THIS TAB, rendered\n' +
  '  // into the armed status line at arm time — through\n' +
  '  // v3.51 the first warning that the companion hook was\n' +
  '  // absent arrived, at best, inside the 90 s diagnostic,\n' +
  '  // after the user had already spent a send. The main\n' +
  '  // script\u2019s own watcher can still catch an ordinary\n' +
  '  // HTTP send; a WebSocket send can only ever be\n' +
  '  // captured by the hook.\n' +
  '  const hookArmNote = () => {\n' +
  '    const hs = hookState();\n' +
  '    if (hs.tab)\n' +
  '      return \' Companion hook: running in this tab (v\' +\n' +
  '        (hs.tab.v || \'?\') + \') \u2713.\';\n' +
  '    if (hs.any)\n' +
  '      return \' Companion hook: NOT checked in from THIS \' +\n' +
  '        \'tab (it has run in another tab) \u2014 a socket send, \' +\n' +
  '        \'or a send through the app\u2019s own early fetch, \' +\n' +
  '        \'cannot be captured from here. Reload this tab; \' +\n' +
  '        \'if it still has not checked in, the hook is not \' +\n' +
  '        \'executing in this browser.\';\n' +
  '    return \' Companion hook: NOT running in any tab \u2014 \' +\n' +
  '      \'this script\u2019s own watcher can still catch an \' +\n' +
  '      \'ordinary HTTP send, but a WebSocket send cannot \' +\n' +
  '      \'be learned without the hook. Install/enable \' +\n' +
  '      \'muse-learn-hook, reload, and Learn again.\';\n' +
  '  };\n' +
  '  // Every token a capture may match right now: this tab\'s recent\n' +
  '  // armings plus any fresh shared arming from another tab.\n' +
  '  const armedTokens = () => {',
  'L3 hookArmNote');

// ---- L4: armedTokens — F13 freshness + F3 consumed filter -------
src = replaceOnce(src,
  '  const armedTokens = () => {\n' +
  '    const out = [];\n' +
  '    if (learning && !learning.done) {\n' +
  '      const mine = learning.tokens && learning.tokens.length\n' +
  '        ? learning.tokens : [{ t: learning.token }];\n' +
  '      mine.forEach(x => { if (x && x.t && !out.includes(x.t)) out.push(x.t); });\n' +
  '    }\n' +
  '    const shared = loadSharedLearn();\n' +
  '    if (shared) shared.tokens.forEach(t => {\n' +
  '      if (t && !out.includes(t)) out.push(t);\n' +
  '    });\n' +
  '    return out;\n' +
  '  };',
  '  const armedTokens = () => {\n' +
  '    const out = [];\n' +
  '    if (learning && !learning.done) {\n' +
  '      const mine = learning.tokens && learning.tokens.length\n' +
  '        ? learning.tokens : [{ t: learning.token }];\n' +
  '      mine.forEach(x => {\n' +
  '        if (!x || !x.t || out.includes(x.t)) return;\n' +
  '        // v3.52 (F13): tab-local tokens expire on the\n' +
  '        // same 24 h rule as the shared record \u2014 through\n' +
  '        // v3.51 they stayed matchable for the life of\n' +
  '        // the tab, so the same token matched in one tab\n' +
  '        // and not another.\n' +
  '        if (x.at && Date.now() - x.at >= LEARN_FRESH_MS) return;\n' +
  '        out.push(x.t);\n' +
  '      });\n' +
  '    }\n' +
  '    const shared = loadSharedLearn();\n' +
  '    if (shared) shared.tokens.forEach(t => {\n' +
  '      if (t && !out.includes(t)) out.push(t);\n' +
  '    });\n' +
  '    // v3.52 (F3): a consumed token stops matching\n' +
  '    // everywhere \u2014 through v3.51 it survived in every\n' +
  '    // other tab\u2019s in-memory list after a capture, and\n' +
  '    // any later request carrying its string (a sync, an\n' +
  '    // echo, the token quoted in a new message) captured\n' +
  '    // AGAIN and overwrote the good template.\n' +
  '    const rec = loadSharedRecord();\n' +
  '    const consumed = rec ? rec.consumed : [];\n' +
  '    return consumed.length\n' +
  '      ? out.filter(t => !consumed.includes(t)) : out;\n' +
  '  };',
  'L4 armedTokens');

// ---- L5: considerCapture head — F2 + F3 guards ------------------
src = replaceOnce(src,
  '  const considerCapture = (method, url, headers, body) => {\n' +
  '    if (!learnActive()) return;\n' +
  '    if (learning && learning.done) return;\n' +
  '    if (!/^(POST|PUT|PATCH)$/i.test(method || \'\')) return;\n' +
  '    if (typeof body !== \'string\') return;\n' +
  '    // v3.25: match ANY currently armed token (this tab\'s recent\n' +
  '    // armings + a fresh shared arming), not only the latest click.\n' +
  '    const token = armedTokens().find(t => body.includes(t));\n' +
  '    if (!token) return;',
  '  const considerCapture = (method, url, headers, body) => {\n' +
  '    if (!learnActive()) return;\n' +
  '    // v3.52 (F2): NO early return on a stale tab-local\n' +
  '    // learning.done. Through v3.51 that flag \u2014 set by\n' +
  '    // this tab\u2019s own capture and reset only by a Learn\n' +
  '    // click in this same tab \u2014 silently refused every\n' +
  '    // later cross-tab re-arm, while the panel showed an\n' +
  '    // armed state. Consumption is now per-token and\n' +
  '    // shared (the consumed list + the template-age\n' +
  '    // guard below), not a per-tab latch.\n' +
  '    if (!/^(POST|PUT|PATCH)$/i.test(method || \'\')) return;\n' +
  '    if (typeof body !== \'string\') return;\n' +
  '    // v3.25: match ANY currently armed token (this tab\'s recent\n' +
  '    // armings + a fresh shared arming), not only the latest click.\n' +
  '    const token = armedTokens().find(t => body.includes(t));\n' +
  '    if (!token) return;\n' +
  '    // v3.52 (F3): a template already landed for the\n' +
  '    // arming that minted this token \u2014 whatever carries\n' +
  '    // the token string now (the app syncing the token\n' +
  '    // message, an echo, the token quoted later) is not\n' +
  '    // a new send action, and must not overwrite the\n' +
  '    // learned template with itself.\n' +
  '    const tpl0 = loadTpl();\n' +
  '    const tAt = tokenArmedAt(token);\n' +
  '    if (tpl0 && tAt && (tpl0.learnedAt || 0) >= tAt) return;',
  'L5 considerCapture head');

// ---- L6: considerCapture tail — persist the consumption ---------
src = replaceOnce(src,
  '    saveTpl({ url: tplUrl, method: method.toUpperCase(), headers,\n' +
  '              body: tplBody, idInBody, idInUrl, learnedAt: Date.now() });\n' +
  '    if (learning) learning.done = true;\n' +
  '    saveSharedLearn(null); // the arming is consumed, in every tab',
  '    const learnedAt = Date.now();\n' +
  '    saveTpl({ url: tplUrl, method: method.toUpperCase(), headers,\n' +
  '              body: tplBody, idInBody, idInUrl, learnedAt });\n' +
  '    if (learning) learning.done = true;\n' +
  '    // v3.52 (F3/F9): the arming is consumed \u2014 PERSIST\n' +
  '    // that in the shared record instead of deleting it\n' +
  '    // (through v3.51: saveSharedLearn(null)), so every\n' +
  '    // tab stops matching the token and every panel can\n' +
  '    // see the outcome. When the matched token belongs\n' +
  '    // to the record\u2019s arming, the whole arming is\n' +
  '    // consumed, exactly as the deletion used to mean;\n' +
  '    // a token armed only in this tab is added to the\n' +
  '    // consumed list without disturbing another tab\u2019s\n' +
  '    // live arming. (Hook v1.2 deletes the record on ITS\n' +
  '    // captures; that path is covered by the interval\n' +
  '    // settle in the liveness loop and by the\n' +
  '    // template-age guard above.)\n' +
  '    const rec = loadSharedRecord();\n' +
  '    if (rec) {\n' +
  '      const consumed = new Set(rec.consumed || []);\n' +
  '      consumed.add(token);\n' +
  '      if (rec.tokens.includes(token)) {\n' +
  '        rec.tokens.forEach(t => consumed.add(t));\n' +
  '        rec.tokens = [];\n' +
  '        rec.status = \'captured\';\n' +
  '        rec.learnedAt = learnedAt;\n' +
  '        rec.verdict = null;\n' +
  '        rec.verdictAt = 0;\n' +
  '      }\n' +
  '      rec.consumed = [...consumed].slice(-12);\n' +
  '      saveSharedRecord(rec);\n' +
  '    }',
  'L6 considerCapture tail');

// ---- L7: the WS sighting text branches on the hook (F10) --------
src = replaceOnce(src,
  '                if (learning && !learning.done) {\n' +
  '                  learning.wsEcho = true;\n' +
  '                  if (ui.statusEl) ui.statusEl.textContent =\n' +
  '                    \'Token seen in a WebSocket frame \u2014 the hook \' +\n' +
  '                    \'(v1.2) captures socket sends too; still \' +\n' +
  '                    \'watching until the window closes\u2026\';\n' +
  '                }',
  '                if (learning && !learning.done) {\n' +
  '                  learning.wsEcho = true;\n' +
  '                  // v3.52 (F10): name the machinery honestly\n' +
  '                  // \u2014 through v3.51 this text credited the\n' +
  '                  // hook with the capture without checking\n' +
  '                  // the hook is running in this tab. Where\n' +
  '                  // it is not, a socket send can NEVER be\n' +
  '                  // learned from here (the capture exists\n' +
  '                  // only in the hook), and the panel must\n' +
  '                  // say so at sighting time, not post-mortem.\n' +
  '                  if (ui.statusEl) ui.statusEl.textContent =\n' +
  '                    hookState().tab\n' +
  '                      ? \'Token seen in a WebSocket frame \u2014 the \' +\n' +
  '                        \'hook (v1.2) captures socket sends too; \' +\n' +
  '                        \'still watching until the window closes\u2026\'\n' +
  '                      : \'Token seen in a WebSocket frame \u2014 but \' +\n' +
  '                        \'the companion hook is NOT running in \' +\n' +
  '                        \'this tab, and only the hook can \' +\n' +
  '                        \'capture a socket send. This learn \' +\n' +
  '                        \'cannot land from here: enable \' +\n' +
  '                        \'muse-learn-hook, reload, and Learn \' +\n' +
  '                        \'again \u2014 or send the token from a \' +\n' +
  '                        \'tab where the hook runs. Still \' +\n' +
  '                        \'watching\u2026\';\n' +
  '                }',
  'L7 WS sighting honesty');

// ---- L8: renderStatus — template-first precedence (F5/F9) -------
src = replaceOnce(src,
  '    const renderStatus = () => {\n' +
  '      const tpl = loadTpl();\n' +
  '      const shared = loadSharedLearn();\n' +
  '      if (learning && !learning.done && learning.diag) {\n' +
  '        // v3.25: a closed window\'s diagnostic survives panel\n' +
  '        // reopens \u2014 through v3.24 it was silently replaced by the\n' +
  '        // "One-time setup" text below.\n' +
  '        ui.statusEl.textContent = learning.diag;\n' +
  '      } else if (learning && !learning.done) {\n' +
  '        // v3.36: report what this tab\'s watcher has seen so far \u2014\n' +
  '        // a bare token plus silence is what made every earlier\n' +
  '        // failure indistinguishable from "still waiting".\n' +
  '        const seen = Object.entries(learning.seen || {})\n' +
  '          .map(([k, v]) => k + \'\u00d7\' + v).join(\', \');\n' +
  '        ui.statusEl.textContent = \'Learning: send this exact message in \' +\n' +
  '          \'any open muse.ai tab now \u2192  \' + learning.token +\n' +
  '          (seen ? \'  (this tab\\u2019s watcher has seen \' + seen +\n' +
  '            \' since arming \u2014 none carried the token yet)\' : \'\');\n' +
  '      } else if (shared) {\n' +
  '        ui.statusEl.textContent = \'Learning (armed in another tab): \' +\n' +
  '          \'send this exact message in any open muse.ai tab now \u2192  \' +\n' +
  '          shared.tokens[shared.tokens.length - 1];\n' +
  '      } else if (tpl && tpl.transport === \'websocket\') {\n' +
  '        ui.statusEl.textContent = \'Send action learned \u2713 \u2014 \' +\n' +
  '          \'WebSocket send, via the app\\\'s live connection (\' +\n' +
  '          new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '      } else if (tpl) {\n' +
  '        ui.statusEl.textContent = \'Send action learned \u2713 (\' +\n' +
  '          new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '        ui.learnBtn.textContent = \'Re-learn send action\';\n' +
  '      } else {\n' +
  '        ui.statusEl.textContent = \'One-time setup: click "Learn send action", \' +\n' +
  '          \'then send the token it shows as a normal message in any chat.\';\n' +
  '      }\n' +
  '    };',
  '    const renderStatus = () => {\n' +
  '      const tpl = loadTpl();\n' +
  '      const rec = loadSharedRecord();\n' +
  '      const shared = rec && rec.status === \'armed\' ? rec : null;\n' +
  '      // v3.52 (F5): a template at least as new as the\n' +
  '      // current arming outranks EVERY in-progress branch.\n' +
  '      // Through v3.51 the in-progress branches were\n' +
  '      // checked first, so a capture landing in another\n' +
  '      // tab re-rendered "Learning\u2026" here (the storage\n' +
  '      // listener calls renderStatus) and only the arming\n' +
  '      // tab\u2019s interval ever corrected it \u2014 panels in\n' +
  '      // different tabs disagreed about the same storage.\n' +
  '      const armAt = (learning && !learning.done &&\n' +
  '                     learning.armedAt) ||\n' +
  '                    (shared && shared.armedAt) || 0;\n' +
  '      if (tpl && (!armAt || (tpl.learnedAt || 0) >= armAt)) {\n' +
  '        if (tpl.transport === \'websocket\') {\n' +
  '          ui.statusEl.textContent = \'Send action learned \u2713 \u2014 \' +\n' +
  '            \'WebSocket send, via the app\\\'s live connection (\' +\n' +
  '            new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '        } else {\n' +
  '          ui.statusEl.textContent = \'Send action learned \u2713 (\' +\n' +
  '            new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '          ui.learnBtn.textContent = \'Re-learn send action\';\n' +
  '        }\n' +
  '      } else if (learning && !learning.done && learning.diag) {\n' +
  '        // v3.25: a closed window\'s diagnostic survives panel\n' +
  '        // reopens \u2014 through v3.24 it was silently replaced by the\n' +
  '        // "One-time setup" text below.\n' +
  '        ui.statusEl.textContent = learning.diag;\n' +
  '      } else if (learning && !learning.done) {\n' +
  '        // v3.36: report what this tab\'s watcher has seen so far \u2014\n' +
  '        // a bare token plus silence is what made every earlier\n' +
  '        // failure indistinguishable from "still waiting".\n' +
  '        // v3.52 (F12): the armed line also states whether\n' +
  '        // the capture machinery exists in this tab.\n' +
  '        const seen = Object.entries(learning.seen || {})\n' +
  '          .map(([k, v]) => k + \'\u00d7\' + v).join(\', \');\n' +
  '        ui.statusEl.textContent = \'Learning: send this exact message in \' +\n' +
  '          \'any open muse.ai tab now \u2192  \' + learning.token +\n' +
  '          (seen ? \'  (this tab\\u2019s watcher has seen \' + seen +\n' +
  '            \' since arming \u2014 none carried the token yet)\' : \'\') +\n' +
  '          hookArmNote();\n' +
  '      } else if (shared) {\n' +
  '        ui.statusEl.textContent = \'Learning (armed in another tab): \' +\n' +
  '          \'send this exact message in any open muse.ai tab now \u2192  \' +\n' +
  '          shared.tokens[shared.tokens.length - 1] + hookArmNote();\n' +
  '      } else if (rec && rec.status === \'failed\' && rec.verdict) {\n' +
  '        // v3.52 (F9): the persisted verdict \u2014 written by\n' +
  '        // whichever tab\u2019s diagnostic ran \u2014 outlives the\n' +
  '        // arming tab and shows in every tab\u2019s panel,\n' +
  '        // instead of the failure existing only in one\n' +
  '        // tab\u2019s memory until it closed.\n' +
  '        ui.statusEl.textContent = rec.verdict;\n' +
  '      } else if (rec && rec.status === \'captured\') {\n' +
  '        ui.statusEl.textContent = \'Learned \u2713 \u2014 the send action \' +\n' +
  '          \'was captured in another tab. You can broadcast now.\';\n' +
  '        ui.learnBtn.textContent = \'Re-learn send action\';\n' +
  '      } else if (tpl && tpl.transport === \'websocket\') {\n' +
  '        ui.statusEl.textContent = \'Send action learned \u2713 \u2014 \' +\n' +
  '          \'WebSocket send, via the app\\\'s live connection (\' +\n' +
  '          new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '      } else if (tpl) {\n' +
  '        ui.statusEl.textContent = \'Send action learned \u2713 (\' +\n' +
  '          new Date(tpl.learnedAt).toLocaleString() + \').\';\n' +
  '        ui.learnBtn.textContent = \'Re-learn send action\';\n' +
  '      } else {\n' +
  '        ui.statusEl.textContent = \'One-time setup: click "Learn send action", \' +\n' +
  '          \'then send the token it shows as a normal message in any chat.\';\n' +
  '      }\n' +
  '    };',
  'L8 renderStatus');

// ---- L9: the storage listener also follows the record -----------
src = replaceOnce(src,
  '    window.addEventListener(\'storage\', e => {\n' +
  '      if (e.key === LS_TPL && e.newValue) renderStatus();\n' +
  '    });',
  '    window.addEventListener(\'storage\', e => {\n' +
  '      if (e.key === LS_TPL && e.newValue) renderStatus();\n' +
  '      // v3.52: an arming or outcome change in another tab\n' +
  '      // re-renders this panel from the shared record too\n' +
  '      // (the 3 s interval is the backstop for same-tab\n' +
  '      // writes, which fire no storage event here).\n' +
  '      if (e.key === LS_LEARN) renderStatus();\n' +
  '    });',
  'L9 storage listener');

// ---- L10: the Learn click — merge, don't overwrite (F1/F9) ------
src = replaceOnce(src,
  '    ui.learnBtn.addEventListener(\'click\', () => {\n' +
  '      const token = \'BROADCAST-LEARN-\' +\n' +
  '        Math.random().toString(36).slice(2, 8).toUpperCase();\n' +
  '      // v3.25: keep the recent tokens matchable (a re-click used to\n' +
  '      // kill the previous token outright) and share the arming with\n' +
  '      // every muse.ai tab via localStorage \u2014 arm here, send there.\n' +
  '      const prev = learning && !learning.done && learning.tokens\n' +
  '        ? learning.tokens : [];\n' +
  '      const tokens = [...prev, { t: token, at: Date.now() }]\n' +
  '        .slice(-LEARN_TOKENS_KEPT);\n' +
  '      learning = { token, tokens, done: false, seen: {},\n' +
  '                   armedAt: Date.now() };\n' +
  '      saveSharedLearn({ tokens: tokens.map(x => x.t),\n' +
  '                        armedAt: Date.now() });\n' +
  '      renderStatus();',
  '    ui.learnBtn.addEventListener(\'click\', () => {\n' +
  '      const token = newLearnToken();\n' +
  '      const armAt = Date.now();\n' +
  '      // v3.25: keep the recent tokens matchable (a re-click used to\n' +
  '      // kill the previous token outright) and share the arming with\n' +
  '      // every muse.ai tab via localStorage \u2014 arm here, send there.\n' +
  '      // v3.52 (F1): the shared record is the source of\n' +
  '      // truth. Through v3.51 this handler built the token\n' +
  '      // list from the TAB-LOCAL learning object only and\n' +
  '      // overwrote the shared record wholesale \u2014 arming\n' +
  '      // in a second tab silently orphaned the first\n' +
  '      // tab\u2019s token, which then could never match\n' +
  '      // anywhere and nothing anywhere said so. Now the\n' +
  '      // record\u2019s existing tokens (armed from ANY tab)\n' +
  '      // merge with this tab\u2019s, each keeping its own\n' +
  '      // arming time and origin in tokenMeta.\n' +
  '      const prevRec = loadSharedRecord();\n' +
  '      const merged = [];\n' +
  '      const pushTok = (t, at, tab, chat) => {\n' +
  '        if (t && !merged.some(x => x.t === t))\n' +
  '          merged.push({ t, at: at || armAt, tab, chat });\n' +
  '      };\n' +
  '      if (prevRec && prevRec.status !== \'captured\')\n' +
  '        (prevRec.tokens || []).forEach(t => {\n' +
  '          const meta = prevRec.tokenMeta &&\n' +
  '            prevRec.tokenMeta[t];\n' +
  '          pushTok(t, meta && meta.at, meta && meta.tab,\n' +
  '                  meta && meta.chat);\n' +
  '        });\n' +
  '      if (learning && !learning.done && learning.tokens)\n' +
  '        learning.tokens.forEach(x => pushTok(x.t, x.at, BC_TAB));\n' +
  '      pushTok(token, armAt, BC_TAB, currentChatId() || undefined);\n' +
  '      const tokens = merged.slice(-LEARN_TOKENS_KEPT);\n' +
  '      learning = { token, tokens, done: false, seen: {},\n' +
  '                   armedAt: armAt };\n' +
  '      const tokenMeta = {};\n' +
  '      tokens.forEach(x => {\n' +
  '        tokenMeta[x.t] = { at: x.at };\n' +
  '        if (x.tab) tokenMeta[x.t].tab = x.tab;\n' +
  '        if (x.chat) tokenMeta[x.t].chat = x.chat;\n' +
  '      });\n' +
  '      saveSharedRecord({ v: 2, tokens: tokens.map(x => x.t),\n' +
  '        tokenMeta, armedAt: armAt, status: \'armed\',\n' +
  '        verdict: null, verdictAt: 0,\n' +
  '        consumed: prevRec ? (prevRec.consumed || []) : [],\n' +
  '        learnedAt: 0 });\n' +
  '      renderStatus();',
  'L10a Learn click merge');

// The 90 s closure: same diagnostic, now also persisted (F9).
src = replaceOnce(src,
  '        msg += hookEvidence((mine.tokens || []).map(x => x.t));\n' +
  '        mine.diag = msg;\n' +
  '        ui.statusEl.textContent = msg;\n' +
  '      }, 90000);',
  '        msg += hookEvidence((mine.tokens || []).map(x => x.t));\n' +
  '        mine.diag = msg;\n' +
  '        ui.statusEl.textContent = msg;\n' +
  '        // v3.52 (F9): persist the verdict to the shared\n' +
  '        // record \u2014 through v3.51 it lived only in this\n' +
  '        // tab\u2019s memory, so closing the arming tab (or\n' +
  '        // watching any other tab) destroyed the only\n' +
  '        // record that a learn was attempted and failed.\n' +
  '        // Guarded to THIS arming: a newer arming from\n' +
  '        // another tab is never overwritten by a stale\n' +
  '        // diagnostic. If this tab is gone by 90 s, any\n' +
  '        // tab\u2019s interval persists a verdict at 105 s.\n' +
  '        const rec = loadSharedRecord();\n' +
  '        if (rec && rec.status === \'armed\' &&\n' +
  '            rec.armedAt === mine.armedAt) {\n' +
  '          rec.status = \'failed\';\n' +
  '          rec.verdict = msg;\n' +
  '          rec.verdictAt = Date.now();\n' +
  '          saveSharedRecord(rec);\n' +
  '        }\n' +
  '      }, 90000);',
  'L10b verdict persisted');

// ---- L11: the interval surfaces persisted state FIRST (F4/F9/F2) -
src = replaceOnce(src,
  '    const alive = [...document.querySelectorAll(\'button\')]\n' +
  '      .some(b => b.textContent &&\n' +
  '                 b.textContent.indexOf(\'\u{1F4E3}\') !== -1);\n' +
  '    if (!alive) build();',
  '    const alive = [...document.querySelectorAll(\'button\')]\n' +
  '      .some(b => b.textContent &&\n' +
  '                 b.textContent.indexOf(\'\u{1F4E3}\') !== -1);\n' +
  '    if (!alive) build();\n' +
  '    // v3.52 (F4/F9/F2): persisted learn state is surfaced\n' +
  '    // BEFORE the learnActive() early return in the try\n' +
  '    // block below. Through v3.51 that return sat first,\n' +
  '    // and a hook capture consumes the arming in the same\n' +
  '    // write sequence that lands the template \u2014 so in a\n' +
  '    // tab that had merely ADOPTED the arming, learnActive()\n' +
  '    // was already false, the template flip below was\n' +
  '    // unreachable, and the panel sat on "Learning\u2026"\n' +
  '    // forever (F4). The shared record + template are now\n' +
  '    // rendered in every tab whenever they change.\n' +
  '    try {\n' +
  '      const recNow = loadSharedRecord();\n' +
  '      const tplNow0 = loadTpl();\n' +
  '      const keyNow = (recNow ? [recNow.status || \'armed\',\n' +
  '        recNow.armedAt || 0, recNow.verdictAt || 0,\n' +
  '        recNow.learnedAt || 0].join(\'|\') : \'none\') + \'#\' +\n' +
  '        (tplNow0 ? (tplNow0.learnedAt || 0) : 0);\n' +
  '      if (keyNow !== lastLearnKey) {\n' +
  '        lastLearnKey = keyNow;\n' +
  '        // F2: a NEWER arming than the one this tab\n' +
  '        // consumed re-arms this tab \u2014 drop the stale\n' +
  '        // done state so a capture can land here again.\n' +
  '        if (learning && learning.done && recNow &&\n' +
  '            recNow.status === \'armed\' &&\n' +
  '            (recNow.armedAt || 0) > (learning.armedAt || 0))\n' +
  '          learning = null;\n' +
  '        // Settle: a template landed for an arming still\n' +
  '        // marked armed (the capture arrived via the\n' +
  '        // hook, whose write this tab only observes) \u2014\n' +
  '        // persist the consumption so the arming\u2019s\n' +
  '        // tokens stop matching everywhere (F3).\n' +
  '        if (recNow && recNow.status === \'armed\' && tplNow0 &&\n' +
  '            (tplNow0.learnedAt || 0) >= (recNow.armedAt || 0)) {\n' +
  '          const consumed = new Set(recNow.consumed || []);\n' +
  '          (recNow.tokens || []).forEach(t => consumed.add(t));\n' +
  '          recNow.consumed = [...consumed].slice(-12);\n' +
  '          recNow.tokens = [];\n' +
  '          recNow.status = \'captured\';\n' +
  '          recNow.learnedAt = tplNow0.learnedAt;\n' +
  '          recNow.verdict = null;\n' +
  '          recNow.verdictAt = 0;\n' +
  '          saveSharedRecord(recNow);\n' +
  '          lastLearnKey = \'\'; // re-render on the settled record\n' +
  '        }\n' +
  '        if (ui.renderStatus) ui.renderStatus();\n' +
  '      }\n' +
  '      // F9: the 90 s diagnostic is no longer only the\n' +
  '      // arming tab\u2019s closure. Any tab that finds an\n' +
  '      // arming 105 s old with no verdict persists one \u2014\n' +
  '      // the arming tab\u2019s own richer verdict lands at\n' +
  '      // 90 s and wins in the normal case; if that tab\n' +
  '      // closed, this is the only verdict there will\n' +
  '      // ever be, which is exactly the point.\n' +
  '      if (recNow && recNow.status === \'armed\' && !recNow.verdict &&\n' +
  '          Date.now() - (recNow.armedAt || 0) >= 105000) {\n' +
  '        const msg = \'Not learned after 90 s. No capture \' +\n' +
  '          \'landed in any tab for the arming from \' +\n' +
  '          new Date(recNow.armedAt).toLocaleTimeString() + \'.\' +\n' +
  '          hookEvidence(recNow.tokens || []) +\n' +
  '          \' The token stays armed for 24 hours (v3.36) \' +\n' +
  '          \'and is shared with your other muse.ai tabs \u2014 \' +\n' +
  '          \'send it in any tab, or click "Learn send \' +\n' +
  '          \'action" to arm a fresh one.\';\n' +
  '        recNow.status = \'failed\';\n' +
  '        recNow.verdict = msg;\n' +
  '        recNow.verdictAt = Date.now();\n' +
  '        saveSharedRecord(recNow);\n' +
  '        lastLearnKey = \'\';\n' +
  '        if (ui.renderStatus) ui.renderStatus();\n' +
  '      }\n' +
  '    } catch (e) { /* the flip must never break the page */ }',
  'L11 interval surfacing');

// ---- L12: the unarmed-token pattern verdict (F14) ---------------
// Placement matters: this block is inserted BEFORE the v3.36
// flips block, whose first act when nothing is armed is to
// return out of the whole interval tick — exactly this block's
// case. (The first build put it after that block and the
// verdict could never fire; tests-v352 T7 caught it.)
src = replaceOnce(src,
  '    // v3.36 (audit defects 5 and 6): two flips that must not wait\n' +
  '    // for a panel reopen or the 90 s diagnostic.\n' +
  '    try {\n' +
  '      if (!learnActive() || !ui.statusEl) return;',
  '    // v3.52 (F14): an UNARMED token sighting gets a named\n' +
  '    // verdict instead of silence. When nothing is armed,\n' +
  '    // a token-shaped string rendered as a sent message is\n' +
  '    // a recycled artifact \u2014 an old token, or one restored\n' +
  '    // from a composer draft (see the draft exclusion in\n' +
  '    // the toolbox module) \u2014 and can never teach\n' +
  '    // anything. Through v3.51 it just sat there looking\n' +
  '    // exactly like a fresh Learn failure. Say so, once\n' +
  '    // per token per session. This block sits BEFORE the\n' +
  '    // v3.36 flips block below on purpose: that block\n' +
  '    // returns out of the whole tick when nothing is\n' +
  '    // armed, which is exactly this block\u2019s case. And a\n' +
  '    // persisted \'failed\' verdict (richer \u2014 it carries\n' +
  '    // the hook evidence) is never overwritten by this\n' +
  '    // plainer one.\n' +
  '    try {\n' +
  '      if (ui.statusEl && !learnActive()) {\n' +
  '        const recP = loadSharedRecord();\n' +
  '        if (!(recP && recP.status === \'failed\' && recP.verdict)) {\n' +
  '          const walker = document.createTreeWalker(document.body,\n' +
  '            NodeFilter.SHOW_TEXT);\n' +
  '          let hit = null;\n' +
  '          let node;\n' +
  '          while ((node = walker.nextNode())) {\n' +
  '            const el = node.parentElement;\n' +
  '            if (!el) continue;\n' +
  '            if (el.closest(\'[data-muse-bc-ui], [data-muse-ui]\')) continue;\n' +
  '            if (el.closest(\'textarea, input, [contenteditable]\')) continue;\n' +
  '            const m = node.nodeValue &&\n' +
  '              node.nodeValue.match(LEARN_TOKEN_PATTERN);\n' +
  '            if (m) { hit = m[0]; break; }\n' +
  '          }\n' +
  '          if (hit && hit !== patternVerdictFor && !isConsumed(hit)) {\n' +
  '            patternVerdictFor = hit;\n' +
  '            ui.statusEl.textContent = \'That token (\' + hit + \') \' +\n' +
  '              \'is not armed \u2014 it may be an old one, left \' +\n' +
  '              \'over from an earlier Learn or restored from \' +\n' +
  '              \'a draft. It cannot teach the send action. \' +\n' +
  '              \'Click "Learn send action" for a fresh token.\';\n' +
  '          }\n' +
  '        }\n' +
  '      }\n' +
  '    } catch (e) { /* the verdict must never break the page */ }\n' +
  '    // v3.36 (audit defects 5 and 6): two flips that must not wait\n' +
  '    // for a panel reopen or the 90 s diagnostic.\n' +
  '    try {\n' +
  '      if (!learnActive() || !ui.statusEl) return;',
  'L12 pattern verdict');

// ---- D1: the token pattern, defined before the purge blocks -----
src = replaceOnce(src,
  '  // v3.45: one-time purge of the search-box residue.',
  '  // v3.52 (F14): Broadcast Learn tokens (minted by the\n' +
  '  // broadcast module) must never ride a composer draft\n' +
  '  // \u2014 see the purge below, maybeRestoreDraft, and the\n' +
  '  // autosave handler.\n' +
  '  const LEARN_TOKEN_RE = /BROADCAST-LEARN-[A-Z0-9]{4,}/;\n' +
  '\n' +
  '  // v3.45: one-time purge of the search-box residue.',
  'D1 LEARN_TOKEN_RE');

// ---- D2: one-time purge of pure-token drafts (F14) --------------
src = replaceOnce(src,
  '    if (purged)\n' +
  '      console.info(\'[muse] v3.45: purged \' + purged +\n' +
  '        \' stored draft(s) that were a bare email address\' +\n' +
  '        \' (search-box residue); real drafts untouched\');\n' +
  '    storeSave();\n' +
  '  }',
  '    if (purged)\n' +
  '      console.info(\'[muse] v3.45: purged \' + purged +\n' +
  '        \' stored draft(s) that were a bare email address\' +\n' +
  '        \' (search-box residue); real drafts untouched\');\n' +
  '    storeSave();\n' +
  '  }\n' +
  '\n' +
  '  // v3.52: one-time purge of recycled-token drafts\n' +
  '  // (audit F14). A stored draft whose ENTIRE content is\n' +
  '  // a Broadcast Learn token is the Dec 21 residue: a\n' +
  '  // token left sitting in a composer, autosaved, and \u2014\n' +
  '  // three days later \u2014 restored in front of a live\n' +
  '  // question and sent glued to it, with no arming\n' +
  '  // anywhere near it. Drafts merely CONTAINING a token\n' +
  '  // are handled at restore time (the token is stripped,\n' +
  '  // the rest kept); only the pure-token drafts are\n' +
  '  // deleted here. Flagged in the store so it runs\n' +
  '  // exactly once; the values are never logged, only\n' +
  '  // the count.\n' +
  '  if (!store.draftTokenPurgeV352) {\n' +
  '    store.draftTokenPurgeV352 = true;\n' +
  '    let purged = 0;\n' +
  '    if (store.drafts && typeof store.drafts === \'object\') {\n' +
  '      Object.keys(store.drafts).forEach(k => {\n' +
  '        const v = store.drafts[k];\n' +
  '        if (typeof v === \'string\' &&\n' +
  '            /^BROADCAST-LEARN-[A-Z0-9]{4,}$/.test(v.trim())) {\n' +
  '          delete store.drafts[k];\n' +
  '          purged++;\n' +
  '        }\n' +
  '      });\n' +
  '    }\n' +
  '    if (purged)\n' +
  '      console.info(\'[muse] v3.52: purged \' + purged +\n' +
  '        \' stored draft(s) that were a bare Broadcast Learn\' +\n' +
  '        \' token (recycled-token residue); real drafts untouched\');\n' +
  '    storeSave();\n' +
  '  }',
  'D2 token draft purge');

// ---- D3: restore strips the token (F14) --------------------------
src = replaceOnce(src,
  '  const maybeRestoreDraft = () => {\n' +
  '    const ck = convKey();\n' +
  '    if (draftRestoredFor === ck) return;\n' +
  '    const draft = store.drafts[ck];\n' +
  '    if (!draft) { draftRestoredFor = ck; return; }\n' +
  '    const ed = findComposer();',
  '  const maybeRestoreDraft = () => {\n' +
  '    const ck = convKey();\n' +
  '    if (draftRestoredFor === ck) return;\n' +
  '    let draft = store.drafts[ck];\n' +
  '    if (!draft) { draftRestoredFor = ck; return; }\n' +
  '    // v3.52 (F14): a stored draft carrying a Broadcast\n' +
  '    // Learn token is residue, not a message \u2014 the token\n' +
  '    // sat in a composer unsent (Dec 21), was autosaved,\n' +
  '    // and restoring it days later glues a dead token\n' +
  '    // onto whatever Robert types next; the send that\n' +
  '    // follows can never match any arming and reads as a\n' +
  '    // fresh Learn failure. Strip the token; if nothing\n' +
  '    // else remains, the draft was the token alone \u2014\n' +
  '    // drop it entirely. (Drafts saved by v3.52+ never\n' +
  '    // contain a token at all \u2014 see the autosave\n' +
  '    // handler \u2014 so this is for pre-v3.52 residue.)\n' +
  '    if (LEARN_TOKEN_RE.test(draft)) {\n' +
  '      const stripped = draft\n' +
  '        .replace(/BROADCAST-LEARN-[A-Z0-9]{4,}/g, \'\').trim();\n' +
  '      if (!stripped) {\n' +
  '        delete store.drafts[ck]; storeSave();\n' +
  '        draftRestoredFor = ck; return;\n' +
  '      }\n' +
  '      draft = stripped;\n' +
  '      store.drafts[ck] = stripped; storeSave();\n' +
  '    }\n' +
  '    const ed = findComposer();',
  'D3 restore strips token');

// ---- D4: autosave never saves token-bearing text (F14) ----------
src = replaceOnce(src,
  '    const ck = convKey();\n' +
  '    const txt = composerText(ed);\n' +
  '    if (txt) { store.drafts[ck] = txt; storeSave(); }\n' +
  '    else if (store.drafts[ck]) { delete store.drafts[ck]; storeSave(); }',
  '    const ck = convKey();\n' +
  '    const txt = composerText(ed);\n' +
  '    // v3.52 (F14): token-bearing text is never\n' +
  '    // autosaved. A learn token sitting in the composer\n' +
  '    // is mid-flight by design (it is about to be sent,\n' +
  '    // or was pasted and abandoned); saving it is what\n' +
  '    // let one ride a draft for three days and resurface\n' +
  '    // glued to a live message. The save is skipped and\n' +
  '    // any stored draft for this conversation is cleared,\n' +
  '    // exactly as for an emptied composer.\n' +
  '    if (txt && !LEARN_TOKEN_RE.test(txt)) {\n' +
  '      store.drafts[ck] = txt; storeSave();\n' +
  '    }\n' +
  '    else if (store.drafts[ck]) { delete store.drafts[ck]; storeSave(); }',
  'D4 autosave exclusion');

// ---- write out ----------------------------------------------------
fs.writeFileSync(FILE, src);
const sha = crypto.createHash('sha256').update(src).digest('hex');
console.log('build-v352: wrote ' + src.length + ' B sha256 ' + sha);
