// build-v354.js — main v3.53 -> v3.54 "instant landings".
// Main script only; the learn hook is untouched (stays
// v1.2). LOCAL BUILD: this script only rewrites the file
// in this directory. Publishing is a separate step.
//
// Robert's seat report, Dec 31, 2026: "userscript jump
// to bottom button does not work" (on v3.53).
//
// ROOT CAUSE (diagnosed from the v3.53 code): every
// script landing writes el.scrollTop and reads it back
// synchronously to re-base the defensive hold (see
// applyMove). On a scroller whose computed
// scroll-behavior is smooth, a scrollTop assignment
// ANIMATES: the read-back returns the pre-animation
// position, so the hold re-bases at the jump's STARTING
// position; the animation's later steps arrive after
// the 900 ms attribution window (USER_GRACE_MS) as
// unattributed downward moves (toward the bottom, no
// content growth), and rule 2's RESTORE branch writes
// holdTop back, cancelling the landing. Jump-to-bottom
// is the longest landing in the script, so it is the
// one that visibly dies at the seat while the harness
// (which models assignments as instant) passes
// everything.
//
// THE FIX: remove the dependency on the scroller's
// scroll-behavior entirely — every scroll write the
// script makes on the conversation scroller becomes an
// INSTANT assignment (inline scroll-behavior forced to
// 'auto' for the instant of the write, then restored):
//   F1 a setTopInstant helper beside clampTop in the
//      scroll module;
//   F2 the scroll module's five scroller writes route
//      through it (applyMove, the physics glide's
//      per-frame physWrite, the relayout-guard write,
//      the bottom-glue snap, the rule-2 restore);
//   F3 land()'s fallback branch uses it too (same
//      module closure);
//   F4 the dwell module's landScroll fallback and the
//      Novel Interfaces module's niLand fallback each
//      get a tiny local instant-set (those modules live
//      outside the scroll closure);
//   F5 jumpToBottom asks the scroll module for the
//      exact bottom position (api.bottomTop) instead of
//      passing scrollHeight and relying on the clamp;
//   F6 version identity: @version 3.54, a (v3.54)
//      passage appended to the @description, and the
//      scroll module's console ready line.
const fs = require('fs');
const crypto = require('crypto');
const DIR = '/home/hatch/workspace/userscript-v3/';
const FILE = DIR + 'muse-no-scroll-jump.user.js';
const read = p => fs.readFileSync(p, 'utf8');
const fail = m => { throw new Error('build-v354: ' + m); };
const replaceOnce = (src, oldText, newText, label) => {
  const n = src.split(oldText).length - 1;
  if (n !== 1) fail(label + ': anchor found ' + n + ' times (want 1)');
  console.log('  ok  ' + label);
  return src.split(oldText).join(newText);
};

let src = read(FILE);
const inSha = crypto.createHash('sha256').update(src).digest('hex');
if (!src.includes('// @version      3.53'))
  fail('input is not v3.53 — refusing to build');
if (inSha !== '3c852e7e87d864b5d849f20a31de38fac40e76b16f0b3c380dc658b0f89b796d')
  fail('input sha256 is not the published v3.53 — refusing to build');
console.log('build-v354: input v3.53, ' + src.length + ' B, sha256 ' + inSha);

// ---- F6a/F6b: version + description ----------------------------
src = replaceOnce(src,
  '// @version      3.53',
  '// @version      3.54',
  'F6a version');
src = replaceOnce(src,
  'The WebGL stage (Phase 5) is not in this build.',
  'The WebGL stage (Phase 5) is not in this build. ' +
  '(v3.54) Every scroll landing is now an instant ' +
  'assignment: each write the scroll layer makes on ' +
  'the conversation scroller forces the scroller\u2019s ' +
  'scroll-behavior off for the instant of the write, ' +
  'so the app\u2019s own smooth scrolling can no longer ' +
  'animate a landing. An animated landing left the ' +
  'defensive hold based at the jump\u2019s starting ' +
  'position \u2014 the read-back after the write returns ' +
  'the pre-animation pixel \u2014 and when the ' +
  'animation\u2019s later steps arrived outside the ' +
  'attribution window as unattributed downward moves, ' +
  'the hold\u2019s restore wrote the start back and ' +
  'cancelled the jump. That was the jump-to-bottom ' +
  'button\u2019s seat failure: the longest landing in ' +
  'the script was the one the restore could always ' +
  'catch. The dwell and Novel Interfaces fallback ' +
  'landings write instantly too, and Jump to bottom ' +
  'now asks the scroll layer for the exact bottom ' +
  'position in the detected geometry instead of ' +
  'relying on the clamp.',
  'F6b description');

// ---- F6c: the scroll module's ready line ------------------------
src = replaceOnce(src,
  "console.info('[muse] module scroll control (v3.53) ready');",
  "console.info('[muse] module scroll control (v3.54) ready');",
  'F6c scroll ready line');

// ---- F1: the setTopInstant helper, beside clampTop --------------
src = replaceOnce(src,
  '  const clampTop = (el, v) =>\n' +
  '    Math.min(hiTop(el), Math.max(loTop(el), v));\n',
  '  const clampTop = (el, v) =>\n' +
  '    Math.min(hiTop(el), Math.max(loTop(el), v));\n' +
  '  // v3.54: EVERY scroll write this layer makes on the\n' +
  '  // conversation scroller goes through here. A raw\n' +
  '  // scrollTop assignment on a scroller whose computed\n' +
  '  // scroll-behavior is smooth ANIMATES: the synchronous\n' +
  '  // read-back in applyMove then returns the pre-animation\n' +
  '  // position, the hold re-bases at the jump\u2019s START, and\n' +
  '  // when the animation\u2019s later steps arrive after the\n' +
  '  // attribution window as unattributed downward moves,\n' +
  '  // rule 2\u2019s restore writes the start back \u2014 the landing\n' +
  '  // is cancelled (the jump-to-bottom seat failure: the\n' +
  '  // longest landing was the one the restore could always\n' +
  '  // catch). Forcing the inline scroll-behavior to\n' +
  '  // \u2019auto\u2019 for the instant of the write makes the\n' +
  '  // assignment land exactly, whatever the stylesheet\n' +
  '  // says; the prior inline value is restored right after.\n' +
  '  const setTopInstant = (el, v) => {\n' +
  '    const prev = el.style.scrollBehavior;\n' +
  '    el.style.scrollBehavior = \'auto\';\n' +
  '    el.scrollTop = v;\n' +
  '    el.style.scrollBehavior = prev || \'\';\n' +
  '  };\n',
  'F1 setTopInstant helper');

// ---- F2: the scroll module's five scroller writes ---------------
src = replaceOnce(src,
  '    el.scrollTop = clampTop(el, top);',
  '    setTopInstant(el, clampTop(el, top));',
  'F2a applyMove write');
src = replaceOnce(src,
  '    el.scrollTop = clampTop(el, pos);',
  '    setTopInstant(el, clampTop(el, pos));',
  'F2b physWrite (glide frame) write');
src = replaceOnce(src,
  '      if (rgFrom !== rgExpected) el.scrollTop = rgExpected;',
  '      if (rgFrom !== rgExpected) setTopInstant(el, rgExpected);',
  'F2c relayout-guard write');
src = replaceOnce(src,
  '      if (glueWrote) el.scrollTop = mt;',
  '      if (glueWrote) setTopInstant(el, mt);',
  'F2d bottom-glue snap write');
src = replaceOnce(src,
  '    if (restoreWrote) el.scrollTop = holdTop;',
  '    if (restoreWrote) setTopInstant(el, holdTop);',
  'F2e rule-2 restore write');

// ---- F3: land()'s fallback branch (same closure) -----------------
src = replaceOnce(src,
  '      else el.scrollTop = top;',
  '      else setTopInstant(el, top);',
  'F3 land() fallback');

// ---- F4a: the dwell module's landScroll fallback -----------------
src = replaceOnce(src,
  '    if (api && typeof api.land === \'function\') {\n' +
  '      api.land(s, top);\n' +
  '      return;\n' +
  '    }\n' +
  '    s.scrollTop = top;\n' +
  '  };\n' +
  '\n' +
  '  // v3.44: the far (oldest-history) end of the scroller.\n',
  '    if (api && typeof api.land === \'function\') {\n' +
  '      api.land(s, top);\n' +
  '      return;\n' +
  '    }\n' +
  '    // v3.54: the fallback write is instant too (see\n' +
  '    // setTopInstant in the scroll module): a scroller\n' +
  '    // with smooth scroll-behavior must not animate\n' +
  '    // this landing either.\n' +
  '    const prevBehavior = s.style.scrollBehavior;\n' +
  '    s.style.scrollBehavior = \'auto\';\n' +
  '    s.scrollTop = top;\n' +
  '    s.style.scrollBehavior = prevBehavior || \'\';\n' +
  '  };\n' +
  '\n' +
  '  // v3.44: the far (oldest-history) end of the scroller.\n',
  'F4a landScroll fallback');

// ---- F4b: the Novel Interfaces module's niLand fallback ----------
src = replaceOnce(src,
  '    if (api && typeof api.land === \'function\') {\n' +
  '      api.land(s, top);\n' +
  '      return;\n' +
  '    }\n' +
  '    s.scrollTop = top;\n' +
  '  };\n' +
  '  const niFarTop = s => {\n',
  '    if (api && typeof api.land === \'function\') {\n' +
  '      api.land(s, top);\n' +
  '      return;\n' +
  '    }\n' +
  '    // v3.54: the fallback write is instant too (see\n' +
  '    // setTopInstant in the scroll module): a scroller\n' +
  '    // with smooth scroll-behavior must not animate\n' +
  '    // this landing either.\n' +
  '    const prevBehavior = s.style.scrollBehavior;\n' +
  '    s.style.scrollBehavior = \'auto\';\n' +
  '    s.scrollTop = top;\n' +
  '    s.style.scrollBehavior = prevBehavior || \'\';\n' +
  '  };\n' +
  '  const niFarTop = s => {\n',
  'F4b niLand fallback');

// ---- F5: jumpToBottom asks for the exact bottom ------------------
src = replaceOnce(src,
  '  const jumpToBottom = () => {\n' +
  '    const s = scrollerEl();\n' +
  '    if (!s) { toast(\'message list not found on this page\'); return; }\n' +
  '    dwNavSuppressUntil = Date.now() + 2000;\n' +
  '    landScroll(s, s.scrollHeight);\n' +
  '  };\n',
  '  const jumpToBottom = () => {\n' +
  '    const s = scrollerEl();\n' +
  '    if (!s) { toast(\'message list not found on this page\'); return; }\n' +
  '    dwNavSuppressUntil = Date.now() + 2000;\n' +
  '    // v3.54: ask the scroll module for the exact bottom\n' +
  '    // position in the detected geometry (the span in\n' +
  '    // standard geometry, 0 in reversed) instead of\n' +
  '    // passing scrollHeight and relying on the clamp to\n' +
  '    // turn it into the bottom; scrollHeight remains the\n' +
  '    // fallback for a dead scroll module (its raw value\n' +
  '    // clamps to the bottom in both geometries).\n' +
  '    const api = window.__museScroll337;\n' +
  '    const top = (api && typeof api.bottomTop === \'function\')\n' +
  '      ? api.bottomTop(s) : s.scrollHeight;\n' +
  '    landScroll(s, top);\n' +
  '  };\n',
  'F5 jumpToBottom bottomTop');

fs.writeFileSync(FILE, src);
const outSha = crypto.createHash('sha256').update(src).digest('hex');
console.log('build-v354: wrote v3.54, ' + src.length + ' B, sha256 ' + outSha);
