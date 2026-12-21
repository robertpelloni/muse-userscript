// ==UserScript==
// @name         Muse — no scroll jump on send
// @version      3.36
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js
// @description  Keeps your reading position when you send, plus (v3.31) a dwell-based place-keeper that replaces the old marks/bookmarks/reading-line: every message accrues on-screen time only while this window is visible and focused, an edge heat bar warms as dwell nears the read time for the message’s length, and the visible surface is two one-tap jumps — last unread (auto-loading older messages as needed) and bottom — backed by a skip guard that flags blocks of 20+ unread messages jumped past unread and a Review pass that loads the whole conversation and walks through everything missed. Also: text presets, a side-chat sessions checklist with broadcast, per-chat draft autosave (no longer steals focus), in-conversation search, an auto-approve module (toolbox toggle, on by default) that clicks Allow on Muse approval cards — preferring the \"Always allow\" variant when one is offered — and a builder-prompt template button (editable, inserts into the composer; default is the canonical builder prompt), small icon buttons beside the composer mic (v3.18) for broadcast, builder, last-unread and bottom, route-robust module init for side-chat pages (v3.19), broadcast Learn with cross-tab armed tokens (v3.25), and keyboard scrolling (PgUp/PgDn/Home/End/space/arrows) releases the scroll pin instead of fighting it (v3.31), and clicking a message marks it read — an explicit override on the dwell system, with clicks on links, buttons and other controls, and clicks ending a text selection, guarded out (v3.32), and (v3.33) the script NEVER scrolls on its own: the one-time auto-resume is abolished (it could re-arm on a chat switch and jump back to the first unread message unasked), every jump is a tap on the script's own controls — ↩ last unread now also as a pill at the top of the chat — the Review walk advances only on its Next tap, navigation keys can never be fought (the pin releases on PgUp/PgDn/Home/End/space/arrows wherever focus sits, and a keyboard scroll clears the arrival guard like a wheel scroll does), and the arrival watch re-checks for ~2.6 s so a late app autoscroll on an incoming message cannot steal his place unnoticed, and (v3.34) restores hold the EXACT scrollTop, pixel for pixel: the anchor message is visuals only (highlight and rail tick) and no scroll position is ever computed from an element, the jump path's scrollIntoView fallback is removed, and the PgUp/PgDn release is verified focus-independent — no editable exemption survives anywhere in the file, and (v3.35) explicit mark controls on the dwell store: a ✓ button in the mic strip and the fallback dock marks every loaded message read, and a small button on every message toggles just that message on a single click (read if unread, unread if read) or, on a double click, applies the clicked message's direction from the top of the conversation down to it — every mark action reports its outcome and count by toast, and none of them ever scrolls, and (v3.36) the broadcast Learn is wired to actually land: an armed token stays matchable for 24 hours instead of silently expiring after 10 minutes, the armed panel reports what its watcher has seen so far instead of a bare "Learning…", a token that renders as a sent message while no HTTP capture lands gets a named verdict within seconds instead of an endless wait, a template captured in any tab — or by the new document-start companion hook (muse-learn-hook.user.js), which wraps the page's fetch before the app can capture its own copy — flips every open panel to Learned on its own, and the Dec 21 token BROADCAST-LEARN-HS4161 is on record in LEARN-TOKENS.md as the send action's first learn arming.
// @match        https://muse.ai/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
(() => {
  try {
  // v3.2: the script now declares GM_* grants, so Tampermonkey runs it in
  // a sandbox whose Element prototype is NOT the page's. The prototype
  // overrides below must patch the PAGE realm's Element or the page's own
  // scroll calls would slip past them — use unsafeWindow when present.
  const PageElement =
    (typeof unsafeWindow !== 'undefined' && unsafeWindow.Element) || Element;
  let pin = null; // {el, top, until, hardUntil, anchor, raf, prevAnchor, armedAt}
  let suppressUntil = 0; // v3.1: yield window after a jump-to-bottom click
  // v3.6: storage access itself can THROW in some browser profiles
  // (Edge with storage blocked for the origin raises "Access to
  // storage is not allowed from this context" on any localStorage
  // touch). Through v3.5 the boot read below was unguarded, so that
  // throw aborted this whole block at startup. All localStorage use
  // in this block now goes through these shims; a blocked store just
  // means the toggle doesn't persist.
  const storeGet = k => {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  };
  const storeSet = (k, v) => {
    try { localStorage.setItem(k, v); } catch (e) { /* non-fatal */ }
  };
  let enabled = storeGet('museScrollPin') !== 'off';
  const BOTTOM_PX = 80;
  // v3.3: the hold used to be a flat 1200 ms (through v3.2) — shorter
  // than the gap between clicking send and the app scrolling when the
  // reply starts, so a slightly delayed post-send scroll landed after
  // the pin had already expired and the view jumped to the bottom. The
  // pin now holds for PIN_BASE_MS, and post-send activity in the
  // scroller (DOM mutations, blocked programmatic scrolls) extends it,
  // up to a hard cap. Deliberate scroll gestures still release it at
  // once (wheel / touchmove / scrollbar drag / jump-to-bottom click).
  const PIN_BASE_MS = 4000;
  const PIN_EXTEND_MS = 4000;
  const PIN_MAX_MS = 120000;

  const scroller = () => {
    let best = null, area = 0;
    document.querySelectorAll('div, main, section').forEach(el => {
      const s = getComputedStyle(el);
      if ((s.overflowY === 'auto' || s.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight + 50) {
        // v3.15: an open panel must never win this pick. Our own
        // panels are marked data-muse-ui, and overlay panels are
        // position:fixed — through v3.14 a big open panel could
        // beat the chat scroller on area, so the pin armed on the
        // PANEL and the chat jumped to the bottom on send
        // (Robert's report, Dec 18). Panels are never the chat.
        if (el.closest && el.closest('[data-muse-ui]')) return;
        if (s.position === 'fixed') return;
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      }
    });
    return best;
  };

  const nearBottom = el =>
    el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_PX;

  const unpin = () => {
    if (!pin) return;
    const p = pin;
    // v3.6: release the state FIRST. Through v3.5, pin was nulled only
    // after the visual cleanup ran — a throw in the v3.5 save-point
    // visuals would have left a zombie pin whose scroll overrides keep
    // swallowing the app's scrolls (which reads exactly as "the
    // bottom button does nothing"). State first, visuals second, and
    // the visuals are individually guarded.
    pin = null;
    if (p.raf) cancelAnimationFrame(p.raf);
    if (p.el && p.el.isConnected)
      p.el.style.overflowAnchor = p.prevAnchor || '';
    // v3.5: every release path funnels through here — deliberate scroll
    // gesture, jump-to-bottom, Alt+P toggle, expiry — so the save-point
    // visuals clear here too.
    try { clearPinHighlight(); } catch (e) { /* visuals only */ }
    try { removePinRail(); } catch (e) { /* visuals only */ }
  };

  // Re-assert the pinned position every animation frame. rAF callbacks run
  // before the frame's paint, so a scroll the page performed since the last
  // frame is undone before that frame can ever be shown — no visible
  // excursion to the bottom (this is what v2.0's MutationObserver-only
  // restore could not guarantee: a bare programmatic scroll fires no childList
  // mutation, so the old restore waited for the next DOM change and the
  // bottom position painted first).
  // v3.3: post-send activity (the new exchange rendering, the reply
  // streaming in, a blocked programmatic scroll) pushes the hold window
  // forward, so the pin lives until the app is done moving things —
  // never past the hard cap from the original send.
  const noteActivity = () => {
    if (!pin) return;
    const t = Date.now() + PIN_EXTEND_MS;
    if (t > pin.until) pin.until = Math.min(t, pin.hardUntil);
  };

  // v3.3: remember WHAT is at the top of the viewport, not just the raw
  // scrollTop — if the app re-renders or inserts content, the anchor
  // element's offset is the position the user is actually reading.
  // v3.34: that is now a VISUALS-ONLY role (highlight + rail tick).
  // The held scroll position is pin.top, exact — see restorePin.
  const captureAnchor = el => {
    try {
      let node = el;
      while (node.children.length === 1 && node.firstElementChild)
        node = node.firstElementChild;
      const sr = el.getBoundingClientRect();
      const kids = [...node.children];
      for (let i = 0; i < kids.length; i++) {
        const r = kids[i].getBoundingClientRect();
        if (r.height > 0 && r.bottom > sr.top + 1)
          // v3.5: hash + index ride along so the anchor can be
          // re-found (or honestly dropped) after an app re-render —
          // see findAnchorByKey in the save-point section below.
          return { el: kids[i], offset: r.top - sr.top,
                   hash: fnv1a(pinTextOf(kids[i]).slice(0, 1200)),
                   index: i };
      }
    } catch (e) { /* fall through: scrollTop pinning still applies */ }
    return null;
  };

  // v3.34 (Robert, Dec 21): restores are the EXACT scrollTop, pixel
  // for pixel — never element-relative. Through v3.33 restorePin's
  // anchor branch recomputed the held position from the anchor
  // MESSAGE's rect: the anchor is by construction the message at the
  // top of the viewport, so the hold maintained that message's
  // captured offset (offset ~0 = literally "top of that message"),
  // and after an app re-render the re-found anchor (findAnchorByKey
  // keeps the old offset on the replacement element) dragged the
  // view back into alignment with the message — a snap to a message
  // boundary from machinery that was supposed to hold still. The
  // anchor now serves ONLY the visuals (highlight + rail tick); no
  // scroll position is ever derived from an element again. Trade,
  // stated plainly: if the app inserts content above the reading
  // position mid-hold, the pin now keeps the pixel position, not the
  // same text on screen — exact pixels are what Robert ruled.
  const restorePin = () => {
    if (!pin || !pin.el.isConnected) return;
    if (pin.el.scrollTop !== pin.top) pin.el.scrollTop = pin.top;
  };

  const pinDisplaced = () => {
    if (!pin || !pin.el.isConnected) return false;
    return pin.el.scrollTop !== pin.top;
  };

  const holdFrame = () => {
    if (!pin) return;
    if (Date.now() >= pin.until) { unpin(); return; }
    if (!pin.el.isConnected) {
      const el = scroller();
      if (el) {
        pin.el = el;
        pin.anchor = null; // the anchor belonged to the old tree
        // v3.5: no anchor, no highlight. v3.6: guarded — a visual
        // fault must never kill the hold loop.
        try { syncPinHighlight(); } catch (e) { /* visuals only */ }
        pin.prevAnchor = el.style.overflowAnchor;
        el.style.overflowAnchor = 'none';
      }
    }
    if (pin.el.isConnected) restorePin();
    // v3.5: per-frame, so the tick tracks everything. v3.6: guarded —
    // if the rail update ever threw, the rAF chain below would never
    // be re-registered and the pin would freeze mid-hold.
    try { updatePinRail(); } catch (e) { /* visuals only */ }
    pin.raf = requestAnimationFrame(holdFrame);
  };

  const armPin = () => {
    if (!enabled) return;
    if (Date.now() < suppressUntil) return; // v3.1: user just asked for bottom
    const el = scroller();
    if (!el || nearBottom(el)) return; // at the bottom: let it follow the reply
    if (pin && pin.el !== el) unpin();
    const now = Date.now();
    if (!pin) {
      pin = { el, top: el.scrollTop, until: now + PIN_BASE_MS,
              hardUntil: now + PIN_MAX_MS, raf: 0, armedAt: now,
              anchor: captureAnchor(el),
              prevAnchor: el.style.overflowAnchor };
      // Neutralize the browser's own scroll anchoring on the chat scroller
      // while pinned, so it can't shift the position as content streams in.
      el.style.overflowAnchor = 'none';
      pin.raf = requestAnimationFrame(holdFrame);
    } else {
      // v3.29 (Robert, Dec 20): a re-arm must NOT re-capture the
      // position. Through v3.28 it did (pin.top = el.scrollTop), so a
      // second Enter landing mid-jump — while the app's post-send
      // scroll-to-bottom was dragging the view down between hold
      // frames — re-anchored the pin at the dragged-to position and
      // the pin then faithfully held him at the bottom ("double enter
      // snapped to bottom"). A live pin's position is by definition
      // the position being held: every deliberate gesture releases
      // the pin first (wheel/touchmove/jump-to-bottom all unpin), so
      // a re-arm can only ever capture app drag, never user intent.
      // Extend the hold and restart the momentum grace; keep the
      // originally armed top + anchor.
      pin.armedAt = now; // v3.24: a re-arm restarts the momentum grace
      if (now + PIN_BASE_MS > pin.until) pin.until = now + PIN_BASE_MS;
    }
    // v3.5: (re)point the highlight + rail at the — possibly new —
    // anchor. On a refresh this is what makes the highlight follow a
    // re-anchor. v3.6: guarded as a unit — armPin runs inside the
    // document click handler chain, and a visualization fault must
    // never propagate into (or out of) it.
    try { syncPinHighlight(); updatePinRail(); }
    catch (e) { /* visuals only */ }
  };

  // v3.24: hold the reading position when a NEW MESSAGE ARRIVES while
  // Robert is scrolled up reading. Through v3.23 the pin only armed on
  // OUTGOING actions (send click, Enter, submit, choice click) -- an
  // incoming message (a reply landing, a background handoff arriving)
  // found no pin armed, the app scrolled to the bottom, and nothing
  // restored him (Robert's report, Dec 19: "jumped to bottom new
  // message didn't go back up to top"). Calling armPin() when the
  // mutation fires would be too late: the app may already have
  // scrolled, so armPin would capture the BOTTOM as the position to
  // hold. Instead the reading position is tracked continuously while
  // he reads, and the mutation observer (below) arms a pin FROM that
  // remembered position when an arrival displaces the view.
  let lastRead = null; // {el, top, anchor, at} -- pre-arrival position
  let lastReadTimer = 0;
  // While an arrival is landing, the app's own scroll-to-bottom must
  // not be recorded as a new reading position: in-scroller mutations
  // freeze tracking briefly (the observer sets this), and a deferred
  // check (scheduleArrivalCheck) arms the hold once the app's scroll
  // has actually happened -- a single short reply may produce only
  // one mutation batch, fired BEFORE the app scrolls.
  let arrivalGuardUntil = 0;
  let arrivalCheckTimer = 0;
  const noteReadPos = () => {
    if (pin) return; // the pin itself is the position while it holds
    if (Date.now() < arrivalGuardUntil) return; // arrival still landing
    if (Date.now() < suppressUntil) { lastRead = null; return; }
    const el = scroller();
    if (!el) return;
    if (nearBottom(el)) { lastRead = null; return; } // following the reply: no hold
    lastRead = { el, top: el.scrollTop, anchor: captureAnchor(el),
                 at: Date.now() };
  };
  const noteReadPosThrottled = () => {
    const now = Date.now();
    if (now - lastReadTimer < 150) return;
    lastReadTimer = now;
    noteReadPos();
  };
  // Arm a pin from the remembered reading position. NOT armPin():
  // that would re-capture whatever position the app has already
  // moved to -- the bottom -- and hold him there instead.
  const armPinFromLastRead = () => {
    if (!enabled || pin || !lastRead) return;
    if (Date.now() < suppressUntil) return;
    if (Date.now() - lastRead.at > 10 * 60 * 1000) return; // stale
    const el = lastRead.el;
    if (!el.isConnected) { lastRead = null; return; }
    const now = Date.now();
    pin = { el, top: lastRead.top, until: now + PIN_BASE_MS,
            hardUntil: now + PIN_MAX_MS, raf: 0, armedAt: now,
            anchor: lastRead.anchor,
            prevAnchor: el.style.overflowAnchor };
    el.style.overflowAnchor = 'none';
    pin.raf = requestAnimationFrame(holdFrame);
    try { syncPinHighlight(); updatePinRail(); }
    catch (e) { /* visuals only */ }
  };
  // v3.33: the deferred check is now a WATCH, re-checking every
  // 350 ms for ~2.6 s after the arrival batch. Through v3.32 the
  // single +350 ms check missed the app autoscroll of a single
  // short incoming message that landed later than the check and
  // produced no second mutation to re-trigger the guard — the app
  // dragged him to the bottom and nothing ever restored him
  // (Robert, Dec 20: "it just jumped to the bottom on its own and
  // lost my place"). Position tracking stays frozen for the whole
  // watch, so the app's own scroll can't be recorded as his new
  // position mid-watch. Any move of HIS cancels the watch: wheel,
  // touch, scrollbar press and navigation keys all clear lastRead,
  // and every tick re-tests it. What the watch does when it fires
  // is not a jump: it restores the exact position he was already
  // reading at, undoing the app's displacement.
  let arrivalWatchUntil = 0;
  const scheduleArrivalCheck = () => {
    arrivalWatchUntil = Date.now() + 2600;
    arrivalGuardUntil = Math.max(arrivalGuardUntil,
                                 Date.now() + 2600);
    if (arrivalCheckTimer) return;
    const tick = () => {
      arrivalCheckTimer = 0;
      if (pin || !lastRead) return;
      if (!enabled || Date.now() < suppressUntil) return;
      if (Date.now() - lastRead.at > 10 * 60 * 1000) return; // stale
      if (lastRead.el.isConnected &&
          lastRead.el.scrollTop > lastRead.top + 40) {
        armPinFromLastRead();
        if (pin) restorePin();
        return;
      }
      if (Date.now() < arrivalWatchUntil)
        arrivalCheckTimer = setTimeout(tick, 350);
    };
    arrivalCheckTimer = setTimeout(tick, 350);
  };

  // ---- save-point visualization (v3.5) --------------------------------
  // Robert asked for BOTH views of the pin's anchor: the saved-at
  // message highlighted in the conversation, and a tick on the
  // scrollbar showing where the save point sits in the whole chat.
  // Native scrollbars can't carry markers, so the tick rides a thin
  // overlay rail fixed to the scroller's right edge; clicking the tick
  // jumps back to the save point. Both visuals exist only while a pin
  // is active — every release path funnels through unpin(), which
  // clears the highlight and removes the rail.
  //
  // Anchor identity mirrors the toolbox's scheme (fnv1a of normalized
  // text + index among the container's message blocks) with a local
  // copy — the toolbox's is closure-private, and this block already
  // keeps its own copy of the scroller heuristic for the same reason.
  const pinTextOf = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement &&
        n.parentElement.closest('[data-muse-ui]')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let out = '';
    while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
    return out.replace(/\s+/g, ' ').trim();
  };
  const fnv1a = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };

  // After an app re-render replaces the anchor element: same index +
  // same text hash wins; if the index shifted, a UNIQUE text match in
  // the container wins. No match, or an ambiguous one, returns null —
  // the highlight is dropped rather than risk marking the wrong
  // message (the pin itself keeps holding by scrollTop).
  const findAnchorByKey = anchor => {
    if (!anchor || !pin || !pin.el || !pin.el.isConnected) return null;
    try {
      let node = pin.el;
      while (node.children.length === 1 && node.firstElementChild)
        node = node.firstElementChild;
      const kids = [...node.children];
      const atIndex = kids[anchor.index];
      if (atIndex &&
          fnv1a(pinTextOf(atIndex).slice(0, 1200)) === anchor.hash)
        return atIndex;
      let found = null;
      for (const child of kids) {
        if (fnv1a(pinTextOf(child).slice(0, 1200)) === anchor.hash) {
          if (found) return null; // ambiguous
          found = child;
        }
      }
      return found;
    } catch (e) { return null; }
  };

  const pinStyle = document.createElement('style');
  pinStyle.textContent =
    // Blue outline + tint, deliberately unlike the dwell heat
    // bar's warm edge (v3.31): outline/background don't fight the
    // heat bar when a message carries both.
    '.muse-pin-anchor{outline:2px solid rgba(138,180,248,.8) !important;' +
      'outline-offset:-2px;background:rgba(138,180,248,.09)}' +
    '.muse-pin-rail{position:fixed;width:6px;z-index:99997;' +
      'background:rgba(128,128,128,.18);border-radius:3px;' +
      'pointer-events:none}' +
    '.muse-pin-tick{position:absolute;left:-2px;width:10px;height:18px;' +
      'border-radius:5px;background:#8ab4f8;cursor:pointer;' +
      'pointer-events:auto;box-shadow:0 1px 4px rgba(0,0,0,.4)}';
  document.documentElement.appendChild(pinStyle);

  let pinHlEl = null; // the element currently carrying the highlight
  const clearPinHighlight = () => {
    if (pinHlEl) {
      pinHlEl.classList.remove('muse-pin-anchor');
      pinHlEl = null;
    }
  };
  const syncPinHighlight = () => {
    const want = pin && pin.anchor && pin.anchor.el &&
      pin.anchor.el.isConnected ? pin.anchor.el : null;
    if (pinHlEl === want) return;
    clearPinHighlight();
    pinHlEl = want;
    if (pinHlEl) pinHlEl.classList.add('muse-pin-anchor');
  };

  let pinRail = null, pinTick = null;
  const removePinRail = () => {
    if (pinRail) { pinRail.remove(); pinRail = null; pinTick = null; }
  };
  const ensurePinRail = () => {
    if (pinRail) return;
    pinRail = document.createElement('div');
    pinRail.className = 'muse-pin-rail';
    pinRail.setAttribute('data-muse-ui', 'pin-rail');
    pinTick = document.createElement('div');
    pinTick.className = 'muse-pin-tick';
    pinTick.title = 'Jump back to the save point';
    pinTick.setAttribute('data-muse-ui', 'pin-tick');
    pinTick.addEventListener('click', jumpToSavePoint);
    pinRail.appendChild(pinTick);
    document.body.appendChild(pinRail);
  };
  // Runs every frame while pinned (from holdFrame), so scroll, resize
  // and content growth are all tracked without separate listeners.
  const updatePinRail = () => {
    if (!pin) { removePinRail(); return; }
    const el = pin.el;
    if (!el || !el.isConnected) return;
    ensurePinRail();
    const sr = el.getBoundingClientRect();
    if (sr.width === 0 || sr.height === 0) {
      pinRail.style.display = 'none';
      return;
    }
    pinRail.style.display = 'block';
    pinRail.style.left = (sr.right - 9) + 'px';
    pinRail.style.top = sr.top + 'px';
    pinRail.style.height = sr.height + 'px';
    // The save point as a fraction of the total scroll height: the
    // anchored message's content offset when there is an anchor, the
    // pinned scrollTop when there isn't.
    let frac;
    if (pin.anchor && pin.anchor.el.isConnected) {
      const r = pin.anchor.el.getBoundingClientRect();
      frac = (r.top - sr.top + el.scrollTop) /
             Math.max(1, el.scrollHeight);
    } else {
      frac = pin.top / Math.max(1, el.scrollHeight);
    }
    frac = Math.min(1, Math.max(0, frac));
    pinTick.style.top =
      Math.round(frac * Math.max(0, sr.height - 18)) + 'px';
  };
  // Click the tick: jump back to the save point. Releases the pin the
  // same way the toolbox's jumps do — a synthetic wheel goes through
  // the pin's own gesture-release path — then a direct scrollTop
  // assignment (which the pin's overrides could not block anyway).
  const jumpToSavePoint = () => {
    if (!pin) return;
    const el = pin.el;
    if (!el || !el.isConnected) { unpin(); return; }
    // v3.34: the save point is the exact pinned scrollTop — never
    // an anchor-element computation (see restorePin).
    const target = pin.top;
    document.dispatchEvent(new WheelEvent('wheel'));
    unpin(); // no-op if the wheel listener already released it
    el.scrollTop = target;
  };

  document.addEventListener('keydown', e => {
    if (e.altKey && e.key.toLowerCase() === 'p') {
      enabled = !enabled;
      storeSet('museScrollPin', enabled ? 'on' : 'off');
      if (!enabled) unpin();
      toast('scroll-pin: ' + (enabled ? 'ON' : 'OFF'));
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey &&
        e.target.closest('[contenteditable], textarea')) armPin();
  }, true);
  // v3.31 (Robert, Dec 20): keyboard scrolling releases the pin.
  // Through v3.30 the only release paths were wheel / touchmove /
  // scrollbar drag / jump-to-bottom click — PageUp, PageDown, Home,
  // End, space and the arrow keys never released it, so while a pin
  // was armed the capture-phase scroll listener restored the
  // pinned position against every keyboard scroll AND counted the
  // displacement as activity that extended the hold (up to the
  // 120 s cap): "very hard to pgdn pgup". A key scroll is
  // unambiguous deliberate intent — no momentum grace applies to
  // keys.
  // v3.33 (Robert, Dec 20, live-testing v3.32): the v3.31 handler
  // exempted keys whose target sat inside an editable field — and
  // in this app keyboard focus normally LIVES in the composer, so
  // the exemption swallowed nearly every real PgUp/PgDn: the pin
  // never released and ate the scroll ("pgup/pgdn not do
  // anything"). The exemption is GONE. Robert's rule is absolute:
  // a navigation key is never prevented, intercepted, or
  // counteracted — when a feature conflicts with one, the feature
  // loses. This handler only ever RELEASES things (the pin, and
  // the arrival guard's remembered position); it never calls
  // preventDefault or stopPropagation, and releasing early on a
  // caret key is harmless: the pin exists to fight the app's
  // scrolls, not his keys.
  const SCROLL_KEYS = ['PageUp', 'PageDown', 'Home', 'End', ' ',
    'Spacebar', 'ArrowUp', 'ArrowDown'];
  document.addEventListener('keydown', e => {
    if (SCROLL_KEYS.indexOf(e.key) === -1) return;
    lastRead = null; // a keyboard scroll is a user move, like wheel
    if (pin) unpin();
  }, true);
  // The chat's own "jump to bottom" control is an explicit user intent to
  // go to the bottom. v2.1 armed/refreshed the pin on ANY button click, so
  // clicking that control extended the pin and its scroll was dragged
  // straight back ("jumps then comes back"). v2.2: a click on the control
  // releases the pin through the same unpin() path as wheel/touchmove and
  // never arms a pin for that action.
  // v3.1: detection widened. v3.0 only matched the word "bottom" in a
  // <button>'s label, or one exact geometric shape. If the chat's control
  // changed (different label, not a <button>, sticky positioning), the
  // click fell through to the generic button handler, which ARMED the pin
  // at the reading position — and every repeat click refreshed the pin
  // while the pin machinery (scroll restore + scrollTo/scrollIntoView
  // overrides) fought the jump. Net effect: jump-to-bottom "not working".
  const BOTTOM_RE = /bottom|latest|newest|scroll down/i;
  // v3.3: /send/ alone missed a "Submit"-labelled button entirely (and
  // any icon-only button has no label at all) — see isSendControl.
  const SEND_RE = /send|submit/i;
  const controlLabel = el =>
    [el.getAttribute && el.getAttribute('aria-label'),
     el.getAttribute && el.getAttribute('title'),
     el.textContent].filter(Boolean).join(' ');
  // v3.8: shared by isBottomControl and isChoiceControl — true when
  // the button lives in the composer bar: the first ancestor that
  // contains the composer is a short (<=300px) element. For buttons
  // elsewhere in the chat column, the first composer-bearing ancestor
  // is the tall column itself, which does not count.
  const isComposerBarButton = btn => {
    let node = btn.parentElement;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      if (node.querySelector &&
          node.querySelector('[contenteditable], textarea')) {
        const nr = node.getBoundingClientRect();
        return nr.height > 0 && nr.height <= 300;
      }
    }
    return false;
  };
  const isBottomControl = target => {
    if (!target.closest) return false;
    const btn = target.closest('button, [role="button"], a');
    if (!btn) return false;
    if (BOTTOM_RE.test(controlLabel(btn))) return true;
    // Fallback for an icon-only control with no matching label: a floating
    // (absolute/fixed/sticky) clickable overlapping the bottom band of the
    // chat scroller's viewport is the scroll-to-bottom affordance.
    const pos = getComputedStyle(btn).position;
    if (pos !== 'absolute' && pos !== 'fixed' && pos !== 'sticky') return false;
    // v3.6: a floating SEND button inside a composer overlay also sits
    // in this band (the v3.3 hazard that originally pushed this check
    // behind send detection). Discriminate by containment instead of
    // check order: a button in the composer bar belongs to the
    // composer — leave it to send detection. (v3.8: the walk itself
    // now lives in isComposerBarButton, shared with choice detection.)
    if (isComposerBarButton(btn)) return false;
    const el = (pin && pin.el) || scroller();
    if (!el) return false;
    const br = btn.getBoundingClientRect(), sr = el.getBoundingClientRect();
    return br.width > 0 && br.bottom > sr.top && br.top < sr.bottom &&
           br.right > sr.left && br.left < sr.right &&
           br.top > sr.bottom - 200;
  };
  // v3.3: is a click a send? Through v3.2 the ONLY mouse path to
  // armPin() was a button whose label matched /send/i. A button labelled
  // "Submit", or an icon-only send button with no accessible label,
  // armed nothing at all — the click sent the message and the app's
  // jump-to-bottom went completely unopposed. (The Enter-key path armed
  // the pin, which is why keyboard sends behaved and mouse sends did
  // not.) Detection now also treats any button sharing a container with
  // the composer as a composer control: send lives there, and arming
  // the pin for its neighbours (attach, mic) is harmless — holding the
  // reading position is the desired outcome for all of them.
  const isSendControl = target => {
    if (!target.closest) return false;
    if (target.closest('[data-muse-ui]')) return false; // our own panels
    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    if (SEND_RE.test(controlLabel(btn))) return true;
    let node = btn;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      if (node.querySelector &&
          node.querySelector('[contenteditable], textarea')) return true;
    }
    return false;
  };
  // v3.4: choice selectors. The tappable reply options Muse presents
  // (the in-chat options widget, suggestion chips) submit the chosen
  // option AS a message when clicked — but the click is on a plain
  // option button: no SEND/Submit label, no form submit, so through
  // v3.3 nothing armed the pin and the app's post-submit scroll jumped
  // the view to the bottom, same as the v3.3 mouse-send bug. Detection:
  // a button inside the chat scroller is an in-conversation control;
  // the ones that submit a choice live there. Sidebar/navigation
  // buttons are outside the scroller and never match, and our own
  // injected UI is excluded. A wrong arm is harmless — the pin holds
  // the reading position and releases on any deliberate scroll gesture.
  const isChoiceControl = target => {
    if (!target.closest) return false;
    if (target.closest('[data-muse-ui]')) return false; // our own panels
    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    if (isComposerBarButton(btn)) return false; // composer's own buttons
    const el = scroller();
    if (!el || !el.contains(btn)) return false;
    // v3.8: a choice option always carries its reply text — an
    // icon-only button is never a choice (the jump-to-bottom control
    // is icon-only; send detection handles the composer's). Through
    // v3.7 the floating exclusion below also rejected the choice
    // widget itself: the options bar is a sticky/floating overlay at
    // the bottom of the viewport, so choice clicks never armed the
    // pin — and worse, the geometric bottom test (which runs earlier)
    // claimed them as jump-to-bottom clicks and actively released it.
    if (!(btn.textContent || '').trim()) return false;
    const pos = getComputedStyle(btn).position;
    if (pos === 'absolute' || pos === 'fixed' || pos === 'sticky') {
      // A floating TEXT button is a choice only in choice-widget
      // shape: a group of option buttons, or one wide pill. A lone
      // small floating chip stays with the bottom/send classifiers.
      const br = btn.getBoundingClientRect();
      if (br.width >= 100 && br.width >= 2 * br.height) return true;
      let node = btn.parentElement;
      for (let i = 0; i < 3 && node; i++, node = node.parentElement) {
        if (node.querySelectorAll &&
            node.querySelectorAll('button, [role="button"]').length >= 2)
          return true;
      }
      return false;
    }
    // v3.6 (retained for in-flow buttons): choice options are in-flow
    // message content; any in-flow text button inside the scroller
    // qualifies, as through v3.5.
    return true;
  };
  document.addEventListener('click', e => {
    const btn = e.target.closest &&
      e.target.closest('button, [role="button"]');
    // A control explicitly labelled as jump-to-bottom wins first.
    if (btn && BOTTOM_RE.test(controlLabel(btn))) {
      unpin();
      // Yield: suppress pinning briefly so the page's (possibly smooth)
      // scroll to the bottom can complete without being fought, even if
      // some other handler tries to arm a pin during the animation.
      suppressUntil = Date.now() + 2500;
      lastRead = null; // v3.24: deliberate jump -- no arrival hold
      return;
    }
    // v3.8: choice detection runs BEFORE the geometric bottom test.
    // Through v3.7 the order was: labelled bottom, geometric bottom,
    // send, choice — and the choice widget is a sticky/floating bar
    // of text buttons overlapping the scroller's bottom band, so the
    // geometric test claimed every choice click as a jump-to-bottom
    // click (unpin + suppress), while isChoiceControl's own floating
    // exclusion would have rejected the widget anyway. Clicking a
    // choice therefore not only failed to arm the pin, it actively
    // released it, and the app's post-submit scroll jumped the view
    // to the bottom unopposed. isChoiceControl now positively
    // identifies the widget (visible reply text; floating ones must
    // be grouped or pill-shaped; composer-bar buttons excluded), so
    // it can safely run first. The v3.6 bottom-button fix is NOT
    // regressed: the jump-to-bottom control is icon-only (no visible
    // text -> never a choice) or bottom-labelled (the branch above
    // already released it), and a floating send button lives in the
    // composer bar, which choice detection excludes — it still falls
    // through to send detection below.
    // Real user clicks only (isTrusted): the v3.4 auto-approve module
    // clicks approval buttons programmatically inside the scroller,
    // and those clicks must not arm the pin as a side effect.
    if (e.isTrusted && isChoiceControl(e.target)) { armPin(); return; }
    // (Historical, v3.3–v3.5: send detection ran BEFORE the geometric
    // bottom fallback, so an absolutely-positioned send button in a
    // composer overlaying the scroller's bottom band could not be
    // misread as jump-to-bottom. v3.6 below supersedes the ordering:
    // the composer-bar exclusion inside isBottomControl now carries
    // that protection.)
    // v3.6: the geometric bottom test runs BEFORE send detection.
    // Through v3.5, an icon-only jump-to-bottom button (no label text
    // for BOTTOM_RE to match) fell through to isSendControl's
    // composer-ancestor walk or v3.4's isChoiceControl and ARMED the
    // pin — after which the pin's per-frame restore and its
    // scrollTo/scrollBy/scrollIntoView overrides fought the app's
    // jump for the whole pin window, so the bottom button "did
    // nothing". isBottomControl itself now excludes buttons living
    // in the composer bar, so the v3.3 floating-send hazard stays
    // covered without relying on order.
    if (isBottomControl(e.target)) {
      unpin();
      suppressUntil = Date.now() + 2500;
      lastRead = null; // v3.24: deliberate jump -- no arrival hold
      return;
    }
    if (isSendControl(e.target)) { armPin(); return; }
    // v3.1: only a SEND click arms the pin from the mouse. v3.0 armed on
    // ANY button click, which is what let an undetected jump-to-bottom
    // click (or any other control) pin the view in place.
  }, true);
  // A form submit is a send however it was triggered.
  document.addEventListener('submit', () => { armPin(); }, true);

  // Catch the page's scroll the moment it happens (scroll events are caught
  // in the capture phase at document level) and restore synchronously, in
  // addition to the per-frame hold above.
  document.addEventListener('scroll', e => {
    if (!pin || Date.now() >= pin.until) return;
    if (e.target === pin.el && pinDisplaced()) {
      noteActivity(); // the app is still moving things: hold longer
      restorePin();
    }
  }, true);

  // v3.24: track the reading position as he scrolls (throttled), so
  // an incoming message has a pre-arrival position to hold. While a
  // pin is active the pin itself is the position -- tracking stands
  // down.
  document.addEventListener('scroll', e => {
    if (pin) return;
    if (e.target && e.target.nodeType === 1) noteReadPosThrottled();
  }, true);

  // Any deliberate user scroll gesture releases the pin at once.
  // v3.24 MOMENTUM GRACE (Robert's diagnosis, Dec 19: "i think i was
  // scrolling while clicked"): wheel/touchmove/scrollbar events that
  // land within 400 ms of the pin being armed are momentum from the
  // scroll that PRECEDED the click, not a deliberate post-click
  // scroll-away -- through v3.23 they unpinned the just-armed pin
  // instantly and the app's post-click scroll jumped to the bottom
  // unopposed. Inside the grace they do not release. The grace does
  // NOT blunt a real scroll-away: after 400 ms the same gesture
  // releases exactly as before -- the user simply scrolls again.
  // (lastRead clearing is NOT graced: a gesture still means "I am
  // moving" for position tracking.)
  const gestureReleasesPin = () =>
    !pin || Date.now() - (pin.armedAt || 0) >= 400;
  ['wheel', 'touchmove'].forEach(ev =>
    document.addEventListener(ev, () => {
      lastRead = null;
      if (gestureReleasesPin()) unpin();
    }, { capture: true, passive: true }));
  document.addEventListener('mousedown', e => {
    // v3.33: a press on the scroller (scrollbar drag, or the press
    // that starts a selection) is a user move — the arrival guard
    // must not restore over it, so its remembered position clears
    // here just as it does for wheel / touchmove / navigation keys.
    const el = scroller();
    if (el && e.target && (e.target === el || el.contains(e.target)))
      lastRead = null;
    if (pin && e.target === pin.el && gestureReleasesPin()) unpin(); // scrollbar drag
  }, true);

  // Backstop: keep the v2.0 DOM-mutation restore as well. v3.3: DOM
  // changes inside the scroller are post-send activity (the exchange
  // rendering, the reply streaming) and extend the hold — this is what
  // keeps the pin alive until the app's delayed scroll-to-bottom lands.
  const pinObserver = new MutationObserver(muts => {
    if (!pin) {
      // v3.24: no pin armed -- this may be an incoming message landing
      // while Robert is scrolled up. If content was added inside the
      // scroller, freeze position tracking while the arrival lands
      // and, if the app has already displaced the view from the
      // remembered reading position (the jump to the bottom), arm a
      // pin from that position so the hold machinery restores him.
      // If the app's scroll has not landed yet, the deferred check
      // catches it. Streaming growth then extends this pin through
      // the normal noteActivity path, capped by PIN_MAX_MS.
      if (enabled && lastRead && lastRead.el.isConnected &&
          Date.now() >= suppressUntil &&
          Date.now() - lastRead.at <= 10 * 60 * 1000 &&
          muts.some(m => lastRead.el.contains(m.target))) {
        arrivalGuardUntil = Date.now() + 1200;
        if (lastRead.el.scrollTop > lastRead.top + 40) {
          armPinFromLastRead();
          if (pin) restorePin();
        } else {
          scheduleArrivalCheck();
        }
      }
      return;
    }
    if (Date.now() >= pin.until) { unpin(); return; }
    // v3.5: if the app re-rendered and replaced the anchor element,
    // re-find its equivalent by text hash + index and move the
    // highlight (and the anchor) to it; if it can't be re-found, drop
    // the highlight — the pin keeps holding by scrollTop alone.
    if (pin.anchor && !pin.anchor.el.isConnected) {
      // v3.6: the whole re-find + highlight move is guarded — it is
      // visualization bookkeeping and must never break the observer's
      // real work (activity extension + restore) below.
      try {
        const found = findAnchorByKey(pin.anchor);
        pin.anchor = found
          ? { el: found, offset: pin.anchor.offset,
              hash: pin.anchor.hash, index: pin.anchor.index }
          : null;
        syncPinHighlight();
      } catch (e) { /* visuals only */ }
    }
    if (pin.el.isConnected &&
        muts.some(m => pin.el.contains(m.target))) noteActivity();
    restorePin();
  });
  // v3.19: arm the observer against a body that exists. The
  // unguarded observe(document.body) used to throw when the
  // body lagged the script on a fresh load, and the throw took
  // the whole module down with it — the scrollTo/scrollBy/
  // scrollIntoView overrides below never got installed.
  const armPinObserver = () => {
    if (document.body) {
      pinObserver.observe(document.body,
        { childList: true, subtree: true });
      return true;
    }
    return false;
  };
  if (!armPinObserver()) {
    const iv = setInterval(() => {
      if (armPinObserver()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }

  const origIntoView = PageElement.prototype.scrollIntoView;
  PageElement.prototype.scrollIntoView = function (...args) {
    if (pin && Date.now() < pin.until) { noteActivity(); return; }
    return origIntoView.apply(this, args);
  };

  // Stop the page from programmatically scrolling the pinned scroller at
  // all during the pin window — no excursion, nothing to restore.
  const origScrollTo = PageElement.prototype.scrollTo;
  PageElement.prototype.scrollTo = function (...args) {
    if (pin && this === pin.el && Date.now() < pin.until) {
      noteActivity();
      return;
    }
    return origScrollTo.apply(this, args);
  };
  const origScrollBy = PageElement.prototype.scrollBy;
  PageElement.prototype.scrollBy = function (...args) {
    if (pin && this === pin.el && Date.now() < pin.until) {
      noteActivity();
      return;
    }
    return origScrollBy.apply(this, args);
  };

  function toast(msg) {
    const d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:99999;' +
      'background:#222;color:#fff;padding:6px 12px;border-radius:6px;' +
      'font:13px sans-serif;opacity:.92';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1200);
  }
    console.info('[muse] module scroll-pin ready');
  } catch (e) {
    console.error('[muse] module scroll-pin init failed:', e);
  }
})();

// ======================================================================
// v3.0 — Broadcast: send one message to many side chats at once.
//
// Muse's internal send API is not documented, so this does NOT guess an
// endpoint. One-time "Learn" step: the panel shows a unique token; you
// send that token as an ordinary message in any chat; the script watches
// the page's own outgoing requests, finds the one whose body contains
// the token, and stores it as a template (token -> {{TEXT}}, the chat
// id found in the URL/body -> {{CHAT_ID}}). Broadcast then replays that
// exact request once per target chat, in this page's context (your
// cookies, your session). If learning fails, the fallback button opens
// each chat in a new tab with the message on your clipboard.
// ======================================================================
(() => {
  try {
  const LS_CHATS = 'museBroadcastChats';
  const LS_TPL = 'museBroadcastTemplate';
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  // Seeded side chats (name | id). Personal chats start unchecked.
  const SEED = [
    ['HyperNexus', '8f3e8782-3a1b-4afe-8520-2c81819e195b', 1],
    ['AngelAgent', '1d9321db-a53e-496f-a265-dfaffb977046', 1],
    ['UnitedBeats', 'f4d3a268-c5be-4bb9-b6e7-d80283c7c637', 1],
    ['UnitedCore', '3840d28c-317f-4fe4-8bf5-266f1719d2e6', 1],
    ['aicrm', '6a335eca-b5a4-4d89-96e4-082ada45e125', 1],
    ['RealEstateCRM', 'c9ac6b97-ca92-4d3a-bc13-18010c765d47', 1],
    ['FWBer', '22216ffa-4e24-4dda-ab53-f4e48b320549', 1],
    ['Sitcom', '51445f84-bc02-456a-a0c4-dac9dc2672c2', 1],
    ['Veo/Omni', '91326b42-78db-4496-8748-8bdb43ea3db2', 1],
    ['Autositcom', 'ec4e0a76-25bf-493f-8a28-ceb1fecd26af', 1],
    ['Sales Bot', '2fb65dcc-0346-43b0-bda9-1707b03df504', 1],
    ['BASILISK', '607deed8-0f92-47e0-ac53-2c33377969d0', 1],
    ["Bob's Game", '8ecd3118-011c-4aa7-bf1b-f8bc06f551aa', 1],
    ['Bobfilez', 'cff26327-078a-4ef3-abfb-aa59901cc29b', 1],
    ['Hetzner', 'f829bef5-25a9-4300-9929-d20b3ba60dfa', 1],
    ['Marketing', '5bcdcfb2-a3d5-4559-8620-975d43fbe1c2', 1],
    ['Hyperporn', '30b15439-5778-4e92-80c7-ffb4302aa279', 1],
    ['Chamberlaw', '1e6d5c44-005b-44a2-a6ff-eb12f3434208', 1],
    ['Music', '942a19de-afbc-40ed-acdc-45e01bf923eb', 1],
    ['Messenger', '1dd29ff2-8bda-4f04-8647-de3f8976724b', 0],
    ['Friends & Family', 'a73f221c-fe26-4632-9f51-4625cc1fe091', 0],
    ['Kim', 'e09b1b6e-6c4e-45a6-91a2-cdd8f3604993', 0]
  ];

  const loadChats = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_CHATS) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (e) { /* fall through to seed */ }
    return SEED.map(([name, id, on]) => ({ name, id, on: !!on }));
  };
  // v3.6: guarded like loadChats/loadTpl — in a profile where
  // localStorage access throws, an unguarded setItem inside a panel
  // handler (checkbox change, all/none, edit-save) killed the handler
  // mid-flight and left the panel looking dead.
  const saveChats = chats => {
    try { localStorage.setItem(LS_CHATS, JSON.stringify(chats)); }
    catch (e) { /* blocked storage: list just doesn't persist */ }
  };
  const loadTpl = () => {
    try { return JSON.parse(localStorage.getItem(LS_TPL) || 'null'); }
    catch (e) { return null; }
  };
  const saveTpl = tpl => {
    try { localStorage.setItem(LS_TPL, JSON.stringify(tpl)); }
    catch (e) { /* blocked storage: template just doesn't persist */ }
  };

  // ---- request capture (learn mode) ----------------------------------
  // v3.25 audit (Robert, Dec 20: two fresh Learn tokens sent,
  // neither flipped to Learned — the Dec 19 symptom surviving the
  // v3.20 body-shape fix). Three defects, all visible in this code:
  //  (1) ARMING WAS TAB-LOCAL. `learning` was a bare module
  //      variable: the token existed only in the tab whose panel
  //      was clicked. Arm in tab A, send in tab B (the tab actually
  //      being worked in) and B's watcher was inert — no match was
  //      possible, and B's panel just said "One-time setup". The
  //      armed tokens are now also written to localStorage (shared
  //      by every muse.ai tab on the origin) with a 10-minute
  //      freshness window; every tab's hooks match against them,
  //      and a capture anywhere saves the template for all tabs.
  //  (2) RE-CLICKING LEARN KILLED THE PREVIOUS TOKEN. Each click
  //      replaced `learning` wholesale, so a token copied from an
  //      earlier arming (or still on screen in another tab) could
  //      never match, silently. The last LEARN_TOKENS_KEPT armed
  //      tokens stay matchable.
  //  (3) A WEBSOCKET SIGHTING POISONED THE SESSION. The WS hook
  //      set learning.done = true when a frame carried the token,
  //      and considerCapture refuses to run once done is set — so
  //      if the app echoes a sent message over a socket (multi-tab
  //      sync) and that frame resolved before the HTTP capture's
  //      body promise, HTTP learning was dead for the session, and
  //      reopening the panel erased even the WS explanation
  //      (renderStatus fell through to "One-time setup"). A WS
  //      sighting is now RECORDED (wsEcho) and the window stays
  //      open; the verdict is reported when the window closes.
  // What source cannot prove stays environmental — the app holding
  // a private copy of fetch captured before this script ran, sends
  // from another realm, or an installed build older than v3.20 —
  // and the close-of-window diagnostic (learn button handler) is
  // built to tell those apart: "saw no sends at all" points at the
  // hooks never seeing traffic; "saw sends, token in none" points
  // at shape/endpoint.
  // v3.36 audit (Robert, Dec 21: token BROADCAST-LEARN-HS4161
  // armed, then sent as an ordinary message in the main chat —
  // and the panel still read "Learn the send action first
  // (one-time setup)"). Re-reading this capture path line by line:
  // the v3.25 fixes are real and the matching logic is sound, but
  // three gaps remained, and each one fails SILENTLY:
  //  (4) THE SHARED ARMING EXPIRED AFTER 10 MINUTES. Arm, get
  //      interrupted, send the token later from another tab and
  //      loadSharedLearn returns null — no match is possible and
  //      the sending tab's panel just says "One-time setup", the
  //      exact text Robert quoted back. The arming now stays
  //      matchable for 24 hours; it ends when a capture consumes
  //      it or a fresh Learn click replaces it, not by the clock.
  //  (5) THE HOOKS ARE INSTALLED AT document-idle — AFTER the
  //      app has loaded. An app that captures its own reference
  //      to fetch during startup sends through that copy forever,
  //      and no wrapper installed later on window.fetch can see
  //      the traffic. Source in THIS file cannot go back in time;
  //      the fix is the companion script muse-learn-hook.user.js
  //      (@run-at document-start, page realm), which installs
  //      the same capture hooks before the app's first script
  //      runs and writes the same template record this module
  //      reads. The liveness interval below now also flips this
  //      panel to Learned when a template lands in shared
  //      storage while this tab sits armed (a same-tab capture
  //      by the companion fires no 'storage' event here).
  //  (6) A SEND THAT BYPASSED EVERY HOOK PRODUCED NO VERDICT —
  //      the panel sat on "Learning…" until the 90 s diagnostic,
  //      and only in the arming tab. The interval below now
  //      watches for the armed token RENDERED as a sent message
  //      in the page (outside this script's own UI and outside
  //      any composer/input): that sighting means the send
  //      happened through a channel the hooks cannot see, and
  //      the panel says exactly that, by name, within seconds.
  //      The armed status line also reports what this tab's
  //      watcher has seen so far, live, instead of a bare token.
  // What source still cannot fix: an installed build older than
  // the fixes (the token is armed by whatever build is running),
  // and a send that travels only over a WebSocket (no HTTP
  // request exists to template — the WS verdict path stands).
  const LS_LEARN = 'museBroadcastLearn';
  const LEARN_FRESH_MS = 24 * 60 * 60 * 1000; // v3.36: was 10 min (defect 4)
  const LEARN_TOKENS_KEPT = 3;
  let learning = null; // {token, tokens, done, seen, detail, wsEcho, diag, armedAt}
  const loadSharedLearn = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_LEARN) || 'null');
      if (raw && Array.isArray(raw.tokens) && raw.tokens.length &&
          Date.now() - (raw.armedAt || 0) < LEARN_FRESH_MS) return raw;
    } catch (e) { /* no shared arming to adopt */ }
    return null;
  };
  const saveSharedLearn = rec => {
    try {
      if (rec) localStorage.setItem(LS_LEARN, JSON.stringify(rec));
      else localStorage.removeItem(LS_LEARN);
    } catch (e) { /* blocked storage: arming stays tab-local */ }
  };
  // Every token a capture may match right now: this tab's recent
  // armings plus any fresh shared arming from another tab.
  const armedTokens = () => {
    const out = [];
    if (learning && !learning.done) {
      const mine = learning.tokens && learning.tokens.length
        ? learning.tokens : [{ t: learning.token }];
      mine.forEach(x => { if (x && x.t && !out.includes(x.t)) out.push(x.t); });
    }
    const shared = loadSharedLearn();
    if (shared) shared.tokens.forEach(t => {
      if (t && !out.includes(t)) out.push(t);
    });
    return out;
  };
  const learnActive = () =>
    (learning && !learning.done) || !!loadSharedLearn();
  // Per-transport traffic detail for the close-of-window report:
  // endpoints seen (first few, with methods) and how many bodies
  // were readable text vs unreadable. Local tab only — counts are
  // recorded on the tab that armed; a capture in another tab is
  // reported through the shared template instead.
  const noteTraffic = (kind, method, url, text) => {
    if (!learning || learning.done) return;
    const d = learning.detail = learning.detail ||
      { endpoints: [], read: 0, unreadable: 0 };
    const ep = kind + ' ' + (method || '') + ' ' + (url || '');
    if (d.endpoints.length < 6 && !d.endpoints.includes(ep))
      d.endpoints.push(ep);
    if (typeof text === 'string') d.read++; else d.unreadable++;
  };
  const currentChatId = () => {
    const m = location.pathname.match(UUID_RE) ||
              location.href.match(UUID_RE);
    return m ? m[0] : null;
  };

  const considerCapture = (method, url, headers, body) => {
    if (!learnActive()) return;
    if (learning && learning.done) return;
    if (!/^(POST|PUT|PATCH)$/i.test(method || '')) return;
    if (typeof body !== 'string') return;
    // v3.25: match ANY currently armed token (this tab's recent
    // armings + a fresh shared arming), not only the latest click.
    const token = armedTokens().find(t => body.includes(t));
    if (!token) return;
    // Find the chat id: prefer the one in the current URL; else any UUID
    // string in the body that differs from token-embedded values.
    let chatId = currentChatId();
    if (!chatId || !body.includes(chatId)) {
      const m = body.match(new RegExp(UUID_RE.source, 'i'));
      chatId = m ? m[0] : chatId;
    }
    let tplBody = body.split(token).join('{{TEXT}}');
    let idInBody = !!(chatId && body.includes(chatId));
    let idInUrl = !!(chatId && url.includes(chatId));
    if (chatId) tplBody = tplBody.split(chatId).join('{{CHAT_ID}}');
    const tplUrl = chatId ? url.split(chatId).join('{{CHAT_ID}}') : url;
    saveTpl({ url: tplUrl, method: method.toUpperCase(), headers,
              body: tplBody, idInBody, idInUrl, learnedAt: Date.now() });
    if (learning) learning.done = true;
    saveSharedLearn(null); // the arming is consumed, in every tab
    if (ui.statusEl) {
      ui.statusEl.textContent = idInBody || idInUrl
        ? 'Learned ✓ — send action captured with a chat-id slot. You can broadcast now.'
        : 'Learned the request, but found NO chat-id slot in it — broadcast would send to the SAME chat every time. Re-learn from a chat page whose URL shows its chat id.';
    }
    if (ui.learnBtn) ui.learnBtn.textContent = 'Re-learn send action';
  };

  // v3.2: same sandbox note as the pin block — learn mode must hook the
  // PAGE's fetch/XHR, not the sandbox's, or it would never see a send.
  const pageWindow =
    (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;

  // v3.20: a send body is not always a plain string in init.body.
  // Through v3.19 that was the ONLY shape the watcher read, so a send
  // wrapped in a Request object (or URLSearchParams / FormData / Blob /
  // ArrayBuffer) sailed past invisible and the panel sat on
  // "Learning…" forever — exactly what Robert hit twice on Dec 19.
  // bodyToText normalizes every shape to text for token matching.
  // FormData is serialized urlencoded (and the replay header fixed up
  // in considerCapture's caller) — best effort; a multipart-only
  // endpoint would still need the Open-tabs fallback.
  const bodyToText = async body => {
    try {
      if (body == null) return null;
      if (typeof body === 'string') return body;
      if (typeof URLSearchParams !== 'undefined' &&
          body instanceof URLSearchParams) return body.toString();
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        const p = new URLSearchParams();
        body.forEach((v, k) => { if (typeof v === 'string') p.append(k, v); });
        return p.toString();
      }
      if (typeof Blob !== 'undefined' && body instanceof Blob)
        return await body.text();
      if (body instanceof ArrayBuffer)
        return new TextDecoder().decode(body);
      if (ArrayBuffer.isView && ArrayBuffer.isView(body))
        return new TextDecoder().decode(body);
    } catch (e) { /* unreadable body: not our capture */ }
    return null;
  };
  const noteSeen = kind => {
    if (learning && !learning.done) {
      learning.seen = learning.seen || {};
      learning.seen[kind] = (learning.seen[kind] || 0) + 1;
    }
  };

  const origFetch = pageWindow.fetch;
  pageWindow.fetch = function (input, init) {
    try {
      if (learnActive()) {
        const method = (init && init.method) ||
          (input && input.method) || 'GET';
        const url = typeof input === 'string' ? input :
          (input && input.url) || '';
        let headers = {};
        try {
          const h = (init && init.headers) || (input && input.headers);
          if (h) new Headers(h).forEach((v, k) => { headers[k] = v; });
        } catch (e) { /* headers optional */ }
        if (/^(POST|PUT|PATCH)$/i.test(method)) noteSeen('fetch');
        // Clone a Request BEFORE the original call consumes its body.
        let reqText = null;
        if ((!init || init.body == null) && input &&
            typeof input.clone === 'function') {
          try { reqText = input.clone().text(); } catch (e) { /* ignore */ }
        }
        const initBody = init ? init.body : null;
        Promise.resolve()
          .then(() => initBody != null ? bodyToText(initBody) : reqText)
          .then(body => {
            if (/^(POST|PUT|PATCH)$/i.test(method))
              noteTraffic('fetch', method, url, body);
            if (body) considerCapture(method, url, headers, body);
          })
          .catch(() => { /* capture must never break the page */ });
      }
    } catch (e) { /* capture must never break the page */ }
    return origFetch.apply(this, arguments);
  };

  const origXhrSend = pageWindow.XMLHttpRequest.prototype.send;
  pageWindow.XMLHttpRequest.prototype.send = function (body) {
    try {
      if (learnActive()) {
        noteSeen('xhr');
        const method = this.__bcMethod || 'POST';
        const url = this.__bcUrl || '';
        bodyToText(body).then(text => {
          noteTraffic('xhr', method, url, text);
          if (text) considerCapture(method, url, {}, text);
        }).catch(() => { /* ignore */ });
      }
    } catch (e) { /* ignore */ }
    return origXhrSend.apply(this, arguments);
  };

  // v3.20: sendBeacon is another shape a send can take.
  try {
    const nav = pageWindow.navigator;
    if (nav && typeof nav.sendBeacon === 'function') {
      const origBeacon = nav.sendBeacon.bind(nav);
      nav.sendBeacon = function (url, data) {
        try {
          if (learnActive()) {
            noteSeen('beacon');
            bodyToText(data).then(text => {
              noteTraffic('beacon', 'POST', String(url), text);
              if (text) considerCapture('POST', String(url), {}, text);
            }).catch(() => { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origBeacon(url, data);
      };
    }
  } catch (e) { /* ignore */ }

  // v3.20: if the send travels over a WebSocket there is no HTTP
  // request to template — say so plainly instead of sitting on
  // "Learning…" forever. The Open-tabs fallback remains the route.
  try {
    const WS = pageWindow.WebSocket;
    if (WS && WS.prototype && typeof WS.prototype.send === 'function') {
      const origWsSend = WS.prototype.send;
      WS.prototype.send = function (data) {
        try {
          if (learnActive()) {
            noteSeen('websocket');
            bodyToText(data).then(text => {
              noteTraffic('websocket', '', '', text);
              if (text && armedTokens().some(t => text.includes(t))) {
                // v3.25: RECORD the sighting and KEEP WATCHING.
                // Through v3.24 this set learning.done = true, and
                // considerCapture refuses to run once done is set —
                // a socket echo of the sent message landing before
                // the HTTP capture resolved killed HTTP learning
                // for the whole session (audit defect 3). The WS
                // verdict now arrives with the close-of-window
                // diagnostic instead of replacing the learning.
                if (learning && !learning.done) {
                  learning.wsEcho = true;
                  if (ui.statusEl) ui.statusEl.textContent =
                    'Token seen in a WebSocket frame — still ' +
                    'watching for the HTTP send until the window ' +
                    'closes…';
                }
              }
            }).catch(() => { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origWsSend.apply(this, arguments);
      };
    }
  } catch (e) { /* ignore */ }
  const origXhrOpen = pageWindow.XMLHttpRequest.prototype.open;
  pageWindow.XMLHttpRequest.prototype.open = function (method, url) {
    this.__bcMethod = method; this.__bcUrl = url;
    return origXhrOpen.apply(this, arguments);
  };

  // ---- replay ---------------------------------------------------------
  const jsonEscape = s => JSON.stringify(s).slice(1, -1);
  const broadcast = async (tpl, chats, text, report) => {
    for (const chat of chats) {
      const url = tpl.url.split('{{CHAT_ID}}').join(chat.id);
      const body = tpl.body.split('{{CHAT_ID}}').join(chat.id)
                           .split('{{TEXT}}').join(jsonEscape(text));
      try {
        const res = await origFetch.call(pageWindow, url, {
          method: tpl.method, headers: tpl.headers || {},
          body, credentials: 'include'
        });
        report(chat, res.ok, 'HTTP ' + res.status);
      } catch (e) {
        report(chat, false, String(e && e.message || e));
      }
      await new Promise(r => setTimeout(r, 600));
    }
  };

  // ---- UI --------------------------------------------------------------
  const ui = {};
  const build = () => {
    const btn = document.createElement('button');
    btn.setAttribute('data-muse-bc-ui', '1'); // v3.36: excluded from the token-sighting scan
    btn.textContent = '📣 Broadcast';
    btn.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:99998;' +
      'background:#222;color:#fff;padding:8px 14px;border-radius:8px;' +
      'font:13px sans-serif;border:1px solid #555;cursor:pointer;opacity:.94';
    document.body.appendChild(btn);

    const panel = document.createElement('div');
    panel.setAttribute('data-muse-bc-ui', '1'); // v3.36: the panel prints the token itself — never let the sighting scan count it
    panel.style.cssText = 'position:fixed;bottom:60px;left:16px;z-index:99999;' +
      'width:340px;max-height:78vh;overflow:auto;background:#1c1c1e;color:#eee;' +
      'border:1px solid #555;border-radius:10px;padding:12px;' +
      'font:13px sans-serif;display:none;box-shadow:0 8px 30px rgba(0,0,0,.5)';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>Broadcast to side chats</b>' +
        '<button id="bcClose" style="background:none;border:none;color:#eee;' +
          'font-size:16px;cursor:pointer">✕</button></div>' +
      '<textarea id="bcText" rows="4" placeholder="Message to send…" ' +
        'style="width:100%;box-sizing:border-box;margin:8px 0;background:#111;' +
        'color:#eee;border:1px solid #555;border-radius:6px;padding:6px"></textarea>' +
      '<div style="margin:4px 0"><a href="#" id="bcAll" style="color:#8ab4f8">all</a>' +
        ' · <a href="#" id="bcNone" style="color:#8ab4f8">none</a>' +
        ' · <a href="#" id="bcEdit" style="color:#8ab4f8">edit list</a></div>' +
      '<div id="bcList"></div>' +
      '<div id="bcEditBox" style="display:none">' +
        '<textarea id="bcEditText" rows="8" style="width:100%;box-sizing:border-box;' +
          'background:#111;color:#eee;border:1px solid #555;border-radius:6px"></textarea>' +
        '<button id="bcEditSave" style="margin:4px 0">Save list</button>' +
        '<div style="opacity:.7">One per line: Name | chat-id</div></div>' +
      '<div id="bcStatus" style="margin:8px 0;opacity:.85"></div>' +
      '<button id="bcLearn" style="margin-right:6px">Learn send action</button>' +
      '<button id="bcSend" style="margin-right:6px;font-weight:bold">Send</button>' +
      '<button id="bcOpen">Open tabs instead</button>' +
      '<div id="bcResults" style="margin-top:8px"></div>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.statusEl = panel.querySelector('#bcStatus');
    ui.learnBtn = panel.querySelector('#bcLearn');
    ui.textEl = panel.querySelector('#bcText');
    ui.listEl = panel.querySelector('#bcList');
    ui.resultsEl = panel.querySelector('#bcResults');
    ui.sendBtn = panel.querySelector('#bcSend');

    const renderStatus = () => {
      const tpl = loadTpl();
      const shared = loadSharedLearn();
      if (learning && !learning.done && learning.diag) {
        // v3.25: a closed window's diagnostic survives panel
        // reopens — through v3.24 it was silently replaced by the
        // "One-time setup" text below.
        ui.statusEl.textContent = learning.diag;
      } else if (learning && !learning.done) {
        // v3.36: report what this tab's watcher has seen so far —
        // a bare token plus silence is what made every earlier
        // failure indistinguishable from "still waiting".
        const seen = Object.entries(learning.seen || {})
          .map(([k, v]) => k + '×' + v).join(', ');
        ui.statusEl.textContent = 'Learning: send this exact message in ' +
          'any open muse.ai tab now →  ' + learning.token +
          (seen ? '  (this tab\u2019s watcher has seen ' + seen +
            ' since arming — none carried the token yet)' : '');
      } else if (shared) {
        ui.statusEl.textContent = 'Learning (armed in another tab): ' +
          'send this exact message in any open muse.ai tab now →  ' +
          shared.tokens[shared.tokens.length - 1];
      } else if (tpl) {
        ui.statusEl.textContent = 'Send action learned ✓ (' +
          new Date(tpl.learnedAt).toLocaleString() + ').';
        ui.learnBtn.textContent = 'Re-learn send action';
      } else {
        ui.statusEl.textContent = 'One-time setup: click "Learn send action", ' +
          'then send the token it shows as a normal message in any chat.';
      }
    };
    ui.renderStatus = renderStatus;
    // v3.25: a capture in ANOTHER tab writes the template to shared
    // localStorage — flip this tab's panel to Learned when it lands.
    window.addEventListener('storage', e => {
      if (e.key === LS_TPL && e.newValue) renderStatus();
    });

    const renderList = () => {
      const chats = loadChats();
      ui.listEl.innerHTML = '';
      chats.forEach((c, i) => {
        const row = document.createElement('label');
        row.style.cssText = 'display:block;padding:2px 0;cursor:pointer';
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = !!c.on;
        cb.addEventListener('change', () => {
          const all = loadChats(); all[i].on = cb.checked; saveChats(all);
          disarm();
        });
        row.appendChild(cb);
        row.appendChild(document.createTextNode(' ' + c.name));
        ui.listEl.appendChild(row);
      });
    };

    let armed = false;
    const disarm = () => { armed = false; ui.sendBtn.textContent = 'Send'; };
    ui.disarm = disarm;

    btn.addEventListener('click', () => {
      const open = panel.style.display !== 'none';
      panel.style.display = open ? 'none' : 'block';
      if (!open) { renderList(); renderStatus(); }
    });
    panel.querySelector('#bcClose').addEventListener('click', () =>
      { panel.style.display = 'none'; });

    panel.querySelector('#bcAll').addEventListener('click', e => {
      e.preventDefault();
      saveChats(loadChats().map(c => ({ ...c, on: true })));
      renderList(); disarm();
    });
    panel.querySelector('#bcNone').addEventListener('click', e => {
      e.preventDefault();
      saveChats(loadChats().map(c => ({ ...c, on: false })));
      renderList(); disarm();
    });
    const editBox = panel.querySelector('#bcEditBox');
    panel.querySelector('#bcEdit').addEventListener('click', e => {
      e.preventDefault();
      const chats = loadChats();
      panel.querySelector('#bcEditText').value =
        chats.map(c => c.name + ' | ' + c.id).join('\n');
      editBox.style.display = editBox.style.display === 'none' ? 'block' : 'none';
    });
    panel.querySelector('#bcEditSave').addEventListener('click', () => {
      const prev = loadChats();
      const onById = {};
      prev.forEach(c => { onById[c.id] = c.on; });
      const lines = panel.querySelector('#bcEditText').value
        .split('\n').map(s => s.trim()).filter(Boolean);
      const chats = [];
      for (const line of lines) {
        const [name, id] = line.split('|').map(s => (s || '').trim());
        if (name && id && UUID_RE.test(id))
          chats.push({ name, id, on: onById[id] !== false });
      }
      if (chats.length) { saveChats(chats); renderList(); disarm(); }
      editBox.style.display = 'none';
    });

    ui.learnBtn.addEventListener('click', () => {
      const token = 'BROADCAST-LEARN-' +
        Math.random().toString(36).slice(2, 8).toUpperCase();
      // v3.25: keep the recent tokens matchable (a re-click used to
      // kill the previous token outright) and share the arming with
      // every muse.ai tab via localStorage — arm here, send there.
      const prev = learning && !learning.done && learning.tokens
        ? learning.tokens : [];
      const tokens = [...prev, { t: token, at: Date.now() }]
        .slice(-LEARN_TOKENS_KEPT);
      learning = { token, tokens, done: false, seen: {},
                   armedAt: Date.now() };
      saveSharedLearn({ tokens: tokens.map(x => x.t),
                        armedAt: Date.now() });
      renderStatus();
      // Close-of-window diagnostic: after 90 s with no capture in
      // ANY tab, say plainly what this tab's watcher DID see —
      // transports, endpoints, bodies read vs unreadable, whether
      // the token ever appeared — and keep it in mine.diag so a
      // panel reopen re-shows it instead of the setup text.
      const mine = learning;
      setTimeout(() => {
        if (learning !== mine || mine.done) return;
        const tpl = loadTpl();
        if (tpl && tpl.learnedAt >= (mine.armedAt || 0)) {
          mine.done = true;
          ui.statusEl.textContent = 'Learned ✓ — the send action ' +
            'was captured in another tab. You can broadcast now.';
          if (ui.learnBtn) ui.learnBtn.textContent =
            'Re-learn send action';
          return;
        }
        const d = mine.detail ||
          { endpoints: [], read: 0, unreadable: 0 };
        const seen = Object.entries(mine.seen || {})
          .map(([k, v]) => k + '×' + v).join(', ');
        let msg = 'Not learned after 90 s. ';
        if (mine.wsEcho) {
          msg += 'The token WAS seen in a WebSocket frame, but no ' +
            'HTTP send carrying it was captured — if the send ' +
            'itself travels by socket there is no HTTP request to ' +
            'learn; use "Open tabs instead" for broadcast. ';
        } else if (!seen) {
          msg += 'The watcher saw NO outgoing sends at all in ' +
            'this tab — the app may hold a private copy of fetch ' +
            'from before this script loaded (no userscript hook ' +
            'can see it), or this tab is running an older ' +
            'installed build than v3.25. ';
        } else {
          msg += 'The watcher saw outgoing traffic (' + seen + ')' +
            (d.endpoints.length
              ? ' — ' + d.endpoints.map(e => e.slice(0, 90))
                  .join('; ')
              : '') +
            '. Bodies read: ' + d.read + ', unreadable: ' +
            d.unreadable + '; the token appeared in NO readable ' +
            'body. ';
        }
        msg += 'The token stays armed for 24 hours (v3.36) and is ' +
          'shared with your other muse.ai tabs — send it in any ' +
          'tab, or click "Learn send action" to arm a fresh one.';
        mine.diag = msg;
        ui.statusEl.textContent = msg;
      }, 90000);
    });

    ui.sendBtn.addEventListener('click', async () => {
      const text = ui.textEl.value.trim();
      const targets = loadChats().filter(c => c.on);
      if (!text) { ui.statusEl.textContent = 'Write a message first.'; return; }
      if (!targets.length) { ui.statusEl.textContent = 'No chats selected.'; return; }
      const tpl = loadTpl();
      if (!tpl) {
        ui.statusEl.textContent = 'Learn the send action first (one-time setup).';
        return;
      }
      if (!tpl.idInBody && !tpl.idInUrl) {
        ui.statusEl.textContent = 'The learned request has no chat-id slot — ' +
          're-learn from a chat page whose URL shows its chat id.';
        return;
      }
      if (!armed) {
        armed = true;
        ui.sendBtn.textContent = 'Click again to send to ' +
          targets.length + ' chats';
        setTimeout(disarm, 5000);
        return;
      }
      disarm();
      ui.resultsEl.innerHTML = '';
      const report = (chat, ok, why) => {
        const d = document.createElement('div');
        d.textContent = (ok ? '✓ ' : '✗ ') + chat.name + ' — ' + why;
        d.style.color = ok ? '#9ece6a' : '#f7768e';
        ui.resultsEl.appendChild(d);
      };
      await broadcast(tpl, targets, text, report);
      ui.statusEl.textContent = 'Broadcast finished.';
    });

    panel.querySelector('#bcOpen').addEventListener('click', async () => {
      const text = ui.textEl.value.trim();
      const targets = loadChats().filter(c => c.on);
      if (text) {
        try { await navigator.clipboard.writeText(text); } catch (e) { /* ignore */ }
      }
      targets.forEach(c =>
        window.open('https://muse.ai/chat/' + c.id, '_blank'));
      ui.statusEl.textContent = 'Opened ' + targets.length +
        ' chat tabs; the message is on your clipboard — paste + send in each.';
    });
  };

  // v3.19: build() is one-shot; the DOMContentLoaded fallback
  // could never fire at document-idle, and a hydration / route
  // teardown that removed the button left broadcast dead for
  // the session (every broadcast click just toasted "not
  // ready"). Arm against a late body and re-build on actual
  // disappearance. (The button being display:none — hidden by
  // the v3.10 module — still counts as alive.)
  const bcArm = () => {
    if (document.body) { build(); return true; }
    return false;
  };
  if (!bcArm()) {
    const iv = setInterval(() => {
      if (bcArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(() => {
    if (!document.body) return;
    const alive = [...document.querySelectorAll('button')]
      .some(b => b.textContent &&
                 b.textContent.indexOf('📣') !== -1);
    if (!alive) build();
    // v3.36 (audit defects 5 and 6): two flips that must not wait
    // for a panel reopen or the 90 s diagnostic.
    try {
      if (!learnActive() || !ui.statusEl) return;
      const sharedNow = loadSharedLearn();
      const armAt = (learning && !learning.done && learning.armedAt) ||
        (sharedNow && sharedNow.armedAt) || 0;
      const tplNow = loadTpl();
      if (tplNow && armAt && (tplNow.learnedAt || 0) >= armAt) {
        // A capture landed while this tab sat armed — in another
        // tab, or in THIS tab via the document-start companion
        // hook (whose same-tab write fires no 'storage' event).
        if (learning && !learning.done) learning.done = true;
        if (ui.learnBtn) ui.learnBtn.textContent =
          'Re-learn send action';
        if (ui.renderStatus) ui.renderStatus();
        return;
      }
      // DOM sighting verdict: the armed token rendered as a sent
      // message in the page — outside this script's own UI (the
      // panel prints the token itself) and outside any composer
      // or input (where the token sits BEFORE sending) — while no
      // capture has landed means the send happened through a
      // channel this tab's hooks cannot see. Name it, keep
      // watching: a capture anywhere still flips to Learned.
      const toks = armedTokens();
      if (!toks.length) return;
      const walker = document.createTreeWalker(document.body,
        NodeFilter.SHOW_TEXT);
      let sighted = null;
      let node;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el) continue;
        if (el.closest('[data-muse-bc-ui]')) continue;
        if (el.closest('textarea, input, [contenteditable]')) continue;
        const hit = toks.find(t =>
          node.nodeValue && node.nodeValue.includes(t));
        if (hit) { sighted = hit; break; }
      }
      if (sighted && !(learning && learning.sighting === sighted)) {
        if (learning) learning.sighting = sighted;
        ui.statusEl.textContent = 'Your token message is ON this ' +
          'page — the send happened, but no HTTP request carrying ' +
          'it was captured in this tab. That is the case the ' +
          'document-start companion hook (muse-learn-hook) exists ' +
          'for; without it, "Open tabs instead" is the working ' +
          'route. Still watching — a capture in any tab flips ' +
          'this panel to Learned.';
      }
    } catch (e) { /* the verdict must never break the page */ }
  }, 3000);
    console.info('[muse] module broadcast (v3.0) ready');
  } catch (e) {
    console.error('[muse] module broadcast (v3.0) init failed:', e);
  }
})();

// ======================================================================
// v3.2 — Toolbox: presets, sessions checklist + broadcast, draft
// autosave, in-conversation search, export/import — and, since
// v3.31, the dwell place-keeping system described below.
//
// v3.31 (Robert, Dec 20, 2026): this module's read-tracking was
// REBUILT. Through v3.30 it carried a hand-operated apparatus —
// ✔ complete marks, a read-to line with an unread divider, ★
// bookmarks, a 5 s auto-mark, collapse-above-last-✔,
// jump-to-last-checked, and scroll-position memory. Robert: "the
// current mark read/current reading line, bookmark, manually
// mark read, all of it is just trying to achieve that, so please
// remove it all and reimplement a better solution to achieve
// it." All of it is removed — code, UI, styles, storage keys;
// the auditable list is in BUILD-v3.31-REPORT.md — and replaced
// by the dwell system further below: per-message on-screen dwell
// gated on the window being visible AND focused, length-scaled
// read thresholds, heat edge bars, jump-to-last-unread with
// auto-load, jump-to-bottom, a skip guard, and a
// full-conversation missed-content review pass. The visible
// surface is deliberately just the two jumps (mic strip / dock /
// panel); everything else is engine.
//
// MESSAGE IDENTITY: the app exposes no stable per-message id
// this script can rely on, so a message's key is
//   fnv1a(normalized text, first 1200 chars) + ':' + index among messages
// and dwell is stored under conversation key -> message key.
// Tradeoff (accepted, per brief): if the app re-renders the
// same text at a different index, or edits a message's text, a
// key can detach; lookups fall back to the hash half.
//
// STORAGE: one object in Tampermonkey storage (GM_setValue/GM_getValue,
// key 'museToolboxV1') so Tampermonkey's own sync carries
// everything; localStorage under the same key is the fallback
// when GM_* is absent, and a fallback-era localStorage copy is
// migrated into GM on sight. v3.7: explicit actions (preset
// save, import) write synchronously and any pending debounced
// write flushes on pagehide — through v3.6 the 250 ms debounce
// was the only path, so a refresh inside the window lost the
// change. A store that exists but cannot be read/parsed blocks
// writes instead of being overwritten by fresh defaults.
// =====================================================================
(() => {
  try {
  const STORE_KEY = 'museToolboxV1';
  const hasGM = typeof GM_setValue === 'function' &&
                typeof GM_getValue === 'function';
  const emptyStore = () => ({ presets: {}, sessions: {}, drafts: {},
    dwell: {}, dwellResume: {}, showArchived: false,
    autoApprove: true, heat: true, aaTotal: 0, aaLog: [] });
  // v3.7: the load outcome matters. parseStore returns the stored
  // object, undefined when nothing is stored under the key, or null
  // when a value EXISTS but cannot be parsed. Through v3.6 all three
  // collapsed into "use fresh defaults" — and the first automatic
  // storeSave afterwards (scroll position, last-seen, auto-approve)
  // overwrote the real on-disk store with those defaults, so one bad
  // boot permanently erased every mark and bookmark. Now a corrupt
  // or unreadable store flips storeWritable off: the in-memory
  // defaults still drive the UI for the session, but nothing is
  // written back over data we failed to read.
  let storeWritable = true;
  const parseStore = raw => {
    if (raw == null || raw === '') return undefined;
    if (typeof raw === 'object') return raw;
    try {
      const obj = JSON.parse(raw);
      return (obj && typeof obj === 'object') ? obj : null;
    } catch (e) { return null; }
  };
  const storeLoad = () => {
    let raw = null;
    if (hasGM) {
      try { raw = GM_getValue(STORE_KEY, null); }
      catch (e) { storeWritable = false; }
    }
    let obj = parseStore(raw);
    if (obj === null) storeWritable = false; // GM copy exists, unreadable
    if (obj === undefined) {
      // Nothing in GM (or no GM at all): look in the localStorage
      // fallback. Sessions that ran without GM — a manager without
      // the legacy grants, pre-grant builds — left their data there,
      // and through v3.6 it was simply ignored once GM read empty.
      // v3.7 adopts it and migrates it into GM.
      let lsRaw = null;
      try { lsRaw = localStorage.getItem(STORE_KEY); }
      catch (e) { /* blocked storage: no fallback copy to adopt */ }
      obj = parseStore(lsRaw);
      if (obj === null && lsRaw != null) storeWritable = false;
      if (obj && hasGM) {
        try { GM_setValue(STORE_KEY, JSON.stringify(obj)); }
        catch (e) { /* migration is best-effort; load already has it */ }
      }
    }
    return obj ? Object.assign(emptyStore(), obj) : emptyStore();
  };
  let store = storeLoad();
  // v3.31: legacy read-tracking keys are deleted on sight — marks,
  // bookmarks, lastSeen, scrollPos and autoMarkRead belonged to
  // the apparatus the dwell system replaces, and dropping them
  // here means the next storeSave writes a store without them.
  ['marks', 'bookmarks', 'lastSeen', 'scrollPos', 'autoMarkRead']
    .forEach(k => { delete store[k]; });
  let saveTimer = 0;
  const writeStoreNow = () => {
    if (!storeWritable) return;
    try {
      const raw = JSON.stringify(store);
      if (hasGM) GM_setValue(STORE_KEY, raw);
      else localStorage.setItem(STORE_KEY, raw);
    } catch (e) { /* storage full/blocked: features degrade, page fine */ }
  };
  const storeSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = 0; writeStoreNow(); }, 250);
  };
  // v3.7: synchronous flush for explicit user actions (✔, ★, preset
  // save, import) and for page teardown. Through v3.6 the 250 ms
  // debounce above was the ONLY write path and nothing flushed on
  // unload — mark a message complete, refresh inside the window, and
  // the write died with the page: "doesn't keep between refresh."
  const storeFlush = () => {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    writeStoreNow();
  };
  window.addEventListener('pagehide', storeFlush);
  window.addEventListener('beforeunload', storeFlush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') storeFlush();
  });

  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const convKey = () => {
    const m = location.pathname.match(UUID_RE);
    return m ? 'chat:' + m[0].toLowerCase() : 'path:' + location.pathname;
  };

  // v3.9: the candidate pool is scoped to the conversation column,
  // anchored on the composer. Through v3.8 this scanned the WHOLE
  // document for the largest scrollable element — but the chat-list
  // sidebar is a large scrollable element too, and it won whenever
  // the open conversation was short (its scroller not overflowing,
  // so it failed the +50 overflow test) or simply smaller than the
  // sidebar. findMessages() then took the sidebar's chat rows as
  // "messages" and refresh() injected ✔/★ next to "Main chat".
  // The sidebar never contains the composer, so anchoring on it
  // excludes the sidebar by construction: walk up from the composer
  // and stop at the first ancestor whose subtree holds a scrollable
  // element — that ancestor is the conversation column (or the
  // scroller itself, when the composer sits inside it). No composer
  // on the page means no conversation is open and nothing is marked.
  // (findComposer is defined further down in this block; scrollerEl
  // is only invoked at runtime, after the whole block has run.)
  const scrollerEl = () => {
    const ed = findComposer();
    if (!ed) return null;
    const scrollable = el => {
      if (el.closest('[data-muse-ui]')) return false;
      const s = getComputedStyle(el);
      return s.overflowY === 'auto' || s.overflowY === 'scroll';
    };
    // Safety net: a chat-navigation list (the sidebar's defining
    // content — many links to other chats, the same signal
    // scanSessions uses to find the sidebar) is never the message
    // list. Only consulted when a non-nav candidate exists in the
    // same pool, so a message that merely contains a chat link
    // can't disqualify its own scroller.
    const navLike = el =>
      el.querySelectorAll('a[href*="/chat/"]').length >= 3;
    let node = ed.parentElement;
    for (let depth = 0; node && depth < 12; depth++,
         node = node.parentElement) {
      const pool = [];
      if (scrollable(node)) pool.push(node);
      node.querySelectorAll('div, main, section').forEach(el => {
        if (scrollable(el)) pool.push(el);
      });
      if (!pool.length) continue;
      const plain = pool.filter(el => !navLike(el));
      const cands = plain.length ? plain : pool;
      // Prefer a scroller that actually overflows (the live message
      // list in a long chat). In a short chat nothing overflows, and
      // the largest scrollable in the column is still the list.
      const over = cands.filter(el =>
        el.scrollHeight > el.clientHeight + 50);
      const pick = over.length ? over : cands;
      let best = null, area = 0;
      pick.forEach(el => {
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      });
      return best;
    }
    return null;
  };

  // Message elements: prefer explicit app hooks when present; otherwise
  // walk down the scroller's single-child wrapper chain and take the
  // container's element children as the message blocks.
  const findMessages = () => {
    const s = scrollerEl();
    if (!s) return [];
    let els = s.querySelectorAll(
      '[data-message-id], [data-testid*="message" i], [data-role="message"]');
    if (!els.length) {
      let node = s;
      while (node.children.length === 1 && node.firstElementChild &&
             !node.firstElementChild.closest('[data-muse-ui]'))
        node = node.firstElementChild;
      els = [...node.children].filter(el =>
        !el.hasAttribute('data-muse-ui') && el.textContent.trim().length > 0);
    }
    return [...els];
  };

  // Text of a message with our own injected UI excluded (the ✔/★ glyphs
  // must not feed the identity hash, or keys would change after attach).
  const cleanText = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement &&
        n.parentElement.closest('[data-muse-ui]')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let out = '';
    while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
    return out.replace(/\s+/g, ' ').trim();
  };
  const fnv = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };
  const msgKey = (el, idx) =>
    fnv(cleanText(el).slice(0, 1200)) + ':' + idx;
  const keyOf = el => el.dataset.museKey || null;

  const style = document.createElement('style');
  style.textContent =
    '.muse-msg{position:relative}' +
    // v3.31: the dwell heat bar — a 3px edge bar per message,
    // cold (faint blue) at zero dwell, warming to solid orange
    // at the read threshold. A child element with
    // pointer-events:none: it never touches the message text
    // and never intercepts a click.
    '.muse-heat{position:absolute;left:0;top:0;bottom:0;width:3px;' +
      'border-radius:2px;pointer-events:none}' +
    // v3.35: the per-message mark button — small, top-right of the
    // message (messages are .muse-msg{position:relative}), quiet
    // until hovered. It is a child element marked data-muse-ui, so
    // cleanText excludes its glyph from the identity hash.
    '.muse-markbtn{position:absolute;top:4px;right:4px;width:20px;' +
      'height:20px;padding:0;border:1px solid rgba(127,127,127,.45);' +
      'border-radius:6px;background:rgba(127,127,127,.14);' +
      'color:inherit;cursor:pointer;font-size:12px;line-height:1;' +
      'display:flex;align-items:center;justify-content:center;' +
      'opacity:.35;z-index:5}' +
    '.muse-markbtn:hover{opacity:1;background:rgba(127,127,127,.30)}' +
    '.muse-flash{outline:2px solid #8ab4f8 !important;' +
      'background:rgba(138,180,248,.13)}' +
    '.muse-hit{outline:2px solid #e0af68 !important}';
  document.documentElement.appendChild(style);

  function toast(msg) {
    const d = document.createElement('div');
    d.setAttribute('data-muse-ui', 'toast');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;bottom:64px;right:16px;z-index:99999;' +
      'background:#222;color:#fff;padding:6px 12px;border-radius:6px;' +
      'font:13px sans-serif;opacity:.94';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1600);
  }

  // Deliberate-navigation jump. Two v3.1 interplay rules:
  //  - a synthetic 'wheel' releases any active scroll pin through the
  //    pin block's own release path (a real wheel gesture does the same);
  //  - the scroll itself is a direct scrollTop assignment, which the
  //    pin's scrollTo/scrollBy/scrollIntoView overrides cannot block.
  const jumpToEl = el => {
    if (!el) return;
    dwNavSuppressUntil = Date.now() + 1500; // v3.31: our own jumps are not skips
    document.dispatchEvent(new WheelEvent('wheel'));
    const s = scrollerEl();
    if (s) {
      const delta = el.getBoundingClientRect().top -
                    s.getBoundingClientRect().top;
      s.scrollTop += delta - 8;
    }
    // v3.34: no scrollIntoView fallback. Through v3.33, when no
    // scroller was found the jump fell back to
    // el.scrollIntoView({block:'start'}) — a browser scroll aligned
    // to the element's top edge. Robert's rule: the script never
    // aligns the view to an element boundary. Without a scroller
    // there is no pixel-exact target, so the jump does not scroll;
    // the flash below still marks the message.
    el.classList.add('muse-flash');
    setTimeout(() => el.classList.remove('muse-flash'), 1600);
  };

  // ---- dwell: the place-keeping system (v3.31) ---------------------
  // v3.31 (Robert, Dec 20, 2026) REPLACES the entire legacy
  // read-tracking apparatus — manual ✔ marks, the read-to line /
  // unread divider, ★ bookmarks, the 5 s auto-mark, collapse-above-
  // last-✔, jump-to-last-checked, and scroll-position memory.
  // Robert's words: "the current mark read/current reading line,
  // bookmark, manually mark read, all of it is just trying to
  // achieve that, so please remove it all and reimplement a better
  // solution to achieve it" — "that" being: "all i want is to not
  // lose my place… heatmap per message and record how long any
  // given message has been on the screen, and then detect which
  // messages have gone unread and just make sure it's easy to
  // auto-load content and auto-scroll back up to where we left
  // off, and if i do something silly like skipping over a giant
  // block of a hundred messages and obviously not reading them it
  // will indicate to me or just not let me do it."
  //
  // THE MODEL: every message accrues DWELL — milliseconds spent
  // genuinely on screen. Dwell accrues ONLY while all three gates
  // hold (Robert: "only count browser windows that are actually on
  // screen and focused"):
  //   (a) the message is on screen — the geometric test the old
  //       auto-mark used: visible slice >= half the message, or
  //       half the viewport for messages taller than the viewport;
  //   (b) document.visibilityState === 'visible';
  //   (c) the window is focused (document.hasFocus()).
  // A message in a background tab, an unfocused window, or off
  // screen accrues ZERO. Gate transitions bank every open segment
  // exactly once, so nothing double-counts across focus flips.
  //
  // READ = dwell >= a length-scaled threshold (READ_BASE_MS +
  // READ_MS_PER_WORD per word, ~230 wpm, clamped). Tunables:
  const READ_BASE_MS = 1500;    // flat allowance per message
  const READ_MS_PER_WORD = 260; // ~230 words per minute
  const READ_MIN_MS = 2000;     // even a one-liner takes a beat
  const READ_MAX_MS = 120000;   // a wall of text caps at 2 minutes
  const DWELL_CHECKPOINT_MS = 1000; // bank + repaint cadence
  const SKIP_MIN_COUNT = 20;    // unread messages jumped in one go
  const SKIP_MS_PER_MSG = 120;  // faster per message than this = a skip
  const DWELL_PRUNE_MAX = 3000; // stored dwell keys per chat
  //
  // STORAGE: store.dwell[convKey][msgKey] = total dwell ms, in the
  // same GM store as everything else. store.dwellResume[convKey]
  // = the first-unread key as of the last checkpoint, so a fresh
  // page load knows where "where he left off" is. IDENTITY is the
  // usual msgKey (text hash + index); lookups fall back to the
  // hash half because the index shifts when older messages load
  // above (the same fallback the old jump-to-last-checked used).
  // HONEST LIMIT: messages from before v3.31 have no dwell history
  // and therefore count as UNREAD until dwelled — that is the
  // point of the Review pass below, and the panel says so.
  let dwNavSuppressUntil = 0; // script-initiated jumps are not skips

  const dwellFor = () => (store.dwell[convKey()] =
    store.dwell[convKey()] || {});
  const wordCache = new WeakMap();
  const wordCount = el => {
    let w = wordCache.get(el);
    if (w == null) {
      const t = cleanText(el);
      w = t ? t.split(' ').length : 0;
      wordCache.set(el, w);
    }
    return w;
  };
  const readThreshold = el => Math.min(READ_MAX_MS, Math.max(READ_MIN_MS,
    READ_BASE_MS + wordCount(el) * READ_MS_PER_WORD));
  const dwellOf = (el, dw) => {
    const k = keyOf(el);
    return (k && dw && dw[k]) || 0;
  };
  const isRead = (el, dw) => dwellOf(el, dw) >= readThreshold(el);
  const firstUnreadEl = (msgs, dw) => {
    for (const el of msgs) if (!isRead(el, dw)) return el;
    return null;
  };
  // Key lookup with the hash-half fallback (see IDENTITY above).
  const findByKeyWithHash = (msgs, key) => {
    if (!key) return null;
    const exact = msgs.find(m => keyOf(m) === key);
    if (exact) return exact;
    const hash = String(key).split(':')[0];
    if (!hash) return null;
    let found = null;
    msgs.forEach(m => {
      const k = keyOf(m);
      if (k && k.split(':')[0] === hash) found = m;
    });
    return found;
  };

  // ---- heat bars -----------------------------------------------------
  // A 3px edge bar per message (a child element, never a style on
  // the text; pointer-events:none). Cold = faint blue at zero
  // dwell, warming through the hue range as dwell approaches the
  // read threshold, solid warm orange at read. Steps of 1/12 so
  // repaints only happen on a visible change.
  const heatStepOf = (el, dw) =>
    Math.round(12 * Math.min(1, dwellOf(el, dw) / readThreshold(el)));
  const heatColor = step => {
    if (step >= 12) return 'rgba(232,89,12,.95)'; // read: solid warm
    const r = step / 12;
    return 'hsla(' + Math.round(205 - 180 * r) + ',85%,55%,' +
      (0.18 + 0.6 * r).toFixed(2) + ')';
  };
  const paintHeat = (el, dw) => {
    if (store.heat === false) return;
    let bar = el.querySelector(':scope > .muse-heat');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'muse-heat';
      bar.setAttribute('data-muse-ui', 'heat');
      el.appendChild(bar);
    }
    const step = String(heatStepOf(el, dw));
    if (bar.dataset.step !== step) {
      bar.dataset.step = step;
      bar.style.background = heatColor(Number(step));
    }
  };
  const stripHeat = el => {
    const bar = el.querySelector(':scope > .muse-heat');
    if (bar) bar.remove();
  };
  const setHeat = on => {
    store.heat = !!on;
    storeSave();
    const dw = dwellFor();
    findMessages().forEach(el => {
      if (store.heat) paintHeat(el, dw); else stripHeat(el);
    });
    renderDwellPanel();
  };
  const renderDwellPanel = () => {
    if (!ui.panel) return;
    const tgl = ui.panel.querySelector('[data-muse-ui="heat-toggle"]');
    if (tgl) tgl.checked = store.heat !== false;
    if (ui.dwellStatus) {
      const msgs = findMessages();
      const dw = dwellFor();
      const unread = msgs.filter(el => !isRead(el, dw)).length;
      ui.dwellStatus.textContent = msgs.length
        ? unread + ' of ' + msgs.length + ' loaded messages unread'
        : '';
    }
  };

  // ---- dwell engine ----------------------------------------------------
  let dwObserver = null;
  let dwRoot = null;
  let dwCk = null;              // conversation the live state belongs to
  let dwGate = false;           // gates (b)+(c) currently hold
  const dwOnScreen = new Set(); // elements passing gate (a)
  const dwWatched = new Set();  // elements the observer watches
  const dwSegments = new Map(); // el -> segment start (Date.now())

  const dwellGateOpen = () =>
    document.visibilityState === 'visible' && document.hasFocus();
  const dwBank = () => {
    if (!dwSegments.size) return;
    const now = Date.now();
    const dw = (store.dwell[dwCk] = store.dwell[dwCk] || {});
    dwSegments.forEach((since, el) => {
      const k = keyOf(el);
      if (k) dw[k] = (dw[k] || 0) + (now - since);
    });
    dwSegments.clear();
  };
  const dwBankOne = (el, since) => {
    const k = keyOf(el);
    if (!k) return;
    const dw = (store.dwell[dwCk] = store.dwell[dwCk] || {});
    dw[k] = (dw[k] || 0) + (Date.now() - since);
  };
  const dwOpenSegments = () => {
    if (!dwGate) return;
    const now = Date.now();
    dwOnScreen.forEach(el => {
      if (!dwSegments.has(el) && el.isConnected)
        dwSegments.set(el, now);
    });
  };
  const dwSetGate = open => {
    if (open === dwGate) { if (open) dwOpenSegments(); return; }
    if (!open) dwBank(); // closing the gate banks everything, once
    dwGate = open;
    if (open) dwOpenSegments();
  };
  document.addEventListener('visibilitychange', () => {
    dwSetGate(dwellGateOpen());
  });
  window.addEventListener('focus', () => dwSetGate(dwellGateOpen()));
  window.addEventListener('blur', () => dwSetGate(false));
  window.addEventListener('pagehide', () => { dwBank(); storeFlush(); });

  const dwOnScreenTest = en => {
    if (!en.isIntersecting || !en.rootBounds) return false;
    const need = 0.5 * Math.min(en.boundingClientRect.height,
                                en.rootBounds.height);
    return need > 0 && en.intersectionRect.height >= need;
  };
  const dwEntries = entries => {
    entries.forEach(en => {
      const el = en.target;
      if (dwOnScreenTest(en)) {
        dwOnScreen.add(el);
        if (dwGate && !dwSegments.has(el))
          dwSegments.set(el, Date.now());
      } else {
        dwOnScreen.delete(el);
        const since = dwSegments.get(el);
        if (since != null) { dwSegments.delete(el); dwBankOne(el, since); }
      }
    });
  };
  // Called from refresh() with the current message set. Membership
  // is reconciled WITHOUT resetting live segments (the lesson the
  // old auto-mark learned: a dwell that reset on every refresh
  // could never accrue).
  const dwellSync = msgs => {
    const ck = convKey();
    if (dwCk === null) dwCk = ck;
    if (ck !== dwCk) {
      dwBank();
      dwOnScreen.clear();
      dwWatched.clear();
      if (dwObserver) { dwObserver.disconnect(); dwObserver = null; }
      dwRoot = null;
      dwCk = ck;
    }
    const s = scrollerEl();
    if (!s) return;
    if (dwRoot !== s) {
      if (dwObserver) dwObserver.disconnect();
      dwBank();
      dwOnScreen.clear();
      dwWatched.clear();
      dwRoot = s;
      dwObserver = new IntersectionObserver(dwEntries,
        { root: s, threshold: [0, 0.25, 0.5, 0.75, 1] });
    }
    const keep = new Set(msgs);
    dwSegments.forEach((since, el) => {
      if (!keep.has(el)) { dwSegments.delete(el); dwBankOne(el, since); }
    });
    dwOnScreen.forEach(el => { if (!keep.has(el)) dwOnScreen.delete(el); });
    dwWatched.forEach(el => {
      if (!keep.has(el)) { dwObserver.unobserve(el); dwWatched.delete(el); }
    });
    const dw = dwellFor();
    msgs.forEach(el => {
      if (!dwWatched.has(el)) { dwWatched.add(el); dwObserver.observe(el); }
      paintHeat(el, dw);
      syncMarkBtn(el, dw);
    });
  };

  // ---- chips (resume / skip / review) ----------------------------------
  const chipBtn = label => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#3a3a3e;color:#fff;' +
      'border:1px solid #666;border-radius:6px;padding:2px 8px;' +
      'cursor:pointer;font:12px sans-serif';
    return b;
  };
  const makeChip = (id, css) => {
    let chip = document.querySelector('[data-muse-ui="' + id + '"]');
    if (chip) return chip;
    chip = document.createElement('div');
    chip.setAttribute('data-muse-ui', id);
    chip.style.cssText = 'position:fixed;z-index:99998;' +
      'background:#222;color:#fff;padding:7px 10px;border-radius:8px;' +
      'border:1px solid #555;font:13px sans-serif;display:none;' +
      'align-items:center;gap:8px;opacity:.97;' + css;
    document.body.appendChild(chip);
    return chip;
  };

  // ---- auto-load above ---------------------------------------------------
  // Scroll to the top in rounds until the target is found or the
  // beginning of the chat is reached (beginning test, from the old
  // jump-to-last-checked: at the top, with no growth in height,
  // message count, or first message across 3 rounds, there is
  // nothing more above). One hunt at a time; a new hunt cancels
  // the previous one.
  let loadHunt = null; // {cancelled}
  const loadAboveUntil = async (ck, done) => {
    const s = scrollerEl();
    if (!s) return false;
    if (loadHunt) loadHunt.cancelled = true;
    const hunt = { cancelled: false };
    loadHunt = hunt;
    dwNavSuppressUntil = Date.now() + 1500;
    document.dispatchEvent(new WheelEvent('wheel')); // release pin
    let staleRounds = 0, lastSignature = '';
    for (let round = 0; round < 120; round++) {
      if (hunt.cancelled || convKey() !== ck) {
        if (loadHunt === hunt) loadHunt = null;
        return false;
      }
      if (done()) { if (loadHunt === hunt) loadHunt = null; return true; }
      s.scrollTop = 0;
      s.dispatchEvent(new Event('scroll', { bubbles: true }));
      dwNavSuppressUntil = Date.now() + 1500;
      await new Promise(r => setTimeout(r, 700));
      if (hunt.cancelled || convKey() !== ck) {
        if (loadHunt === hunt) loadHunt = null;
        return false;
      }
      if (done()) { if (loadHunt === hunt) loadHunt = null; return true; }
      const msgs = findMessages();
      const signature = s.scrollHeight + '|' + msgs.length + '|' +
        (msgs.length ? (keyOf(msgs[0]) || '') : '');
      if (s.scrollTop <= 2 && signature === lastSignature) {
        if (++staleRounds >= 3) break;
      } else staleRounds = 0;
      lastSignature = signature;
    }
    if (loadHunt === hunt) loadHunt = null;
    dwNavSuppressUntil = Date.now() + 1500;
    return done();
  };

  // ---- resume --------------------------------------------------------------
  // v3.33 (Robert, Dec 20): "dont autojump ever, just make it a
  // user action to jump to last unread at top." The v3.31/v3.32
  // one-time auto-resume is ABOLISHED — not merely disarmed. Its
  // guards could re-arm: resumeAttemptedFor and userInteracted
  // were both reset by the conversation-change path, so switching
  // chats and coming back re-armed it, and ~900 ms later the view
  // jumped back to the first unread message on its own ("jumps
  // back to last unread or something"). There is now NO automatic
  // scroll in this module under any circumstances — not on load,
  // not on arrival, not on a timer or an observer. resumeToFirst-
  // Unread below is a user action, reachable only from the ↩
  // controls (top pill, strip, dock, panel, menu).
  let resumeBusy = false;

  const resumeToFirstUnread = async () => {
    if (resumeBusy) { // second invocation stops the load hunt
      if (loadHunt) loadHunt.cancelled = true;
      resumeBusy = false;
      toast('stopped loading above');
      return;
    }
    const ck = convKey();
    const dw = dwellFor();
    const target = firstUnreadEl(findMessages(), dw);
    if (target) {
      jumpToEl(target);
      toast('resumed — your first unread message');
      return;
    }
    const savedKey = store.dwellResume[ck];
    if (!savedKey) { toast('nothing unread — you are caught up'); return; }
    resumeBusy = true;
    toast('loading above to find your first unread message — ' +
          'Resume again to stop');
    await loadAboveUntil(ck, () =>
      !!findByKeyWithHash(findMessages(), savedKey) ||
      !!firstUnreadEl(findMessages(), dw));
    resumeBusy = false;
    if (convKey() !== ck) return;
    const msgs = findMessages();
    const el = findByKeyWithHash(msgs, savedKey) ||
               firstUnreadEl(msgs, dw);
    if (el) { jumpToEl(el); toast('resumed — your first unread message'); }
    else toast('loaded everything above — no unread message found');
  };
  // Jump to bottom — the second of the two controls Robert asked
  // v3.31's surface to be (Dec 20: "basically just want jump to
  // last unread and jump to bottom"). Direct scrollTop assignment
  // (the pin's overrides cannot block it), a synthetic wheel to
  // release any pin, and two re-asserts: one past the pin's 400 ms
  // momentum grace, in case a pin armed a moment ago is still
  // inside it, and one late, to catch streaming growth.
  const jumpToBottom = () => {
    const s = scrollerEl();
    if (!s) { toast('message list not found on this page'); return; }
    dwNavSuppressUntil = Date.now() + 2000;
    document.dispatchEvent(new WheelEvent('wheel')); // release pin
    const go = () => { s.scrollTop = s.scrollHeight; };
    go();
    setTimeout(() => {
      document.dispatchEvent(new WheelEvent('wheel'));
      go();
    }, 450);
    setTimeout(go, 950);
  };

  // ---- skip guard ---------------------------------------------------------
  // Watches the viewport's message range across scroll settles. If
  // the range jumped forward over >= SKIP_MIN_COUNT unread
  // messages faster than SKIP_MS_PER_MSG each, he cannot have read
  // them: a chip says so and offers a one-tap jump back. Indicate
  // only — v3.31 has NO hard block (per Robert's "indicate to me
  // or just not let me do it": the indication shipped; a scroll
  // block was judged too hostile to ship silently). Script-driven
  // jumps (resume, review, search) suppress the detector briefly,
  // and it arms only after the first settle so the app's own
  // initial positioning never trips it.
  let skipState = null; // {firstKey, count}
  let vpPrev = null;    // {top, bottom, at}
  let vpArmed = false;
  let vpSettleTimer = 0;
  const viewportRange = () => {
    const s = scrollerEl();
    if (!s) return null;
    const msgs = findMessages();
    if (!msgs.length) return null;
    const sr = s.getBoundingClientRect();
    let top = -1, bottom = -1;
    for (let i = 0; i < msgs.length; i++) {
      const r = msgs[i].getBoundingClientRect();
      if (r.bottom > sr.top && r.top < sr.bottom) {
        if (top < 0) top = i;
        bottom = i;
      } else if (top >= 0 && r.top >= sr.bottom) break;
    }
    return top < 0 ? null : { top, bottom, msgs };
  };
  document.addEventListener('scroll', e => {
    const s = scrollerEl();
    if (!s || e.target !== s) return;
    if (!vpPrev) {
      const v = viewportRange();
      if (v) vpPrev = { top: v.top, bottom: v.bottom, at: Date.now() };
      return;
    }
    clearTimeout(vpSettleTimer);
    vpSettleTimer = setTimeout(skipSettle, 200);
  }, true);
  const skipSettle = () => {
    const v = viewportRange();
    if (!v) return;
    const prev = vpPrev;
    vpPrev = { top: v.top, bottom: v.bottom, at: Date.now() };
    if (!vpArmed) { vpArmed = true; return; } // first settle just arms
    if (Date.now() < dwNavSuppressUntil) return;
    if (reviewState) return;
    if (!prev) return;
    const gapStart = prev.bottom + 1, gapEnd = v.top - 1;
    if (gapEnd < gapStart) return;
    const gapCount = gapEnd - gapStart + 1;
    if (Date.now() - prev.at > gapCount * SKIP_MS_PER_MSG) return;
    const dw = dwellFor();
    const unread = [];
    for (let i = gapStart; i <= gapEnd; i++) {
      if (!isRead(v.msgs[i], dw)) unread.push(v.msgs[i]);
    }
    if (unread.length < SKIP_MIN_COUNT) return;
    skipState = { firstKey: keyOf(unread[0]), count: unread.length };
    skipChipSig = ''; // force the chip to re-render
    renderSkipChip();
    toast('you skipped ' + unread.length + ' unread messages');
  };
  let skipChipSig = '';
  const renderSkipChip = () => {
    const chip = makeChip('skip-chip', 'left:16px;bottom:64px;');
    const sig = skipState
      ? skipState.firstKey + ':' + skipState.count : '';
    if (sig === skipChipSig) return;
    skipChipSig = sig;
    if (!skipState) { chip.style.display = 'none'; return; }
    chip.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = '⚠ You skipped ' + skipState.count +
      ' unread messages';
    const back = chipBtn('Jump back');
    back.addEventListener('click', skipJumpBack);
    const x = chipBtn('✕');
    x.addEventListener('click', () => {
      skipState = null;
      renderSkipChip();
    });
    chip.appendChild(span);
    chip.appendChild(back);
    chip.appendChild(x);
    chip.style.display = 'flex';
  };
  const skipJumpBack = async () => {
    if (!skipState) return;
    const ck = convKey();
    const key = skipState.firstKey;
    let el = findByKeyWithHash(findMessages(), key);
    if (!el) {
      toast('loading above to find the first skipped message…');
      await loadAboveUntil(ck,
        () => !!findByKeyWithHash(findMessages(), key));
      el = findByKeyWithHash(findMessages(), key);
    }
    if (el) jumpToEl(el);
    else toast('first skipped message not found — it may have ' +
               'been re-rendered under a new key');
  };
  const skipHousekeeping = (msgs, dw) => {
    if (!skipState) return;
    const el = findByKeyWithHash(msgs, skipState.firstKey);
    if (el && isRead(el, dw)) skipState = null;
    renderSkipChip();
  };

  // ---- missed-content pass (full conversation) -------------------------
  // Robert (Dec 20): "i want to also process over the whole
  // conversation and look for everything i may have missed before
  // to be sure i've seen/read it all." The pass auto-loads the
  // ENTIRE conversation (the load-above hunt run to the beginning),
  // computes the missed set (dwell under threshold — which, for
  // anything from before v3.31, means never dwelled at all), and
  // walks him through it in order: "Missed N of M", one tap per
  // next message, auto-advancing when the current one crosses its
  // read threshold while on screen. HONEST LIMITS: the set covers
  // the messages the app will render at once; if the app windows
  // the list, unrendered messages cannot be judged. And "missed"
  // means "no dwell record", not proof he never saw the words on
  // some other device or day.
  let reviewState = null; // {keys, total, ck}
  let reviewRun = null;   // {cancelled} while a pass is active
  const renderReviewChip = (text, mode) => {
    const chip = makeChip('review-chip',
      'left:50%;transform:translateX(-50%);bottom:16px;');
    if (!text) { chip.style.display = 'none'; chip.innerHTML = ''; return; }
    chip.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = text;
    chip.appendChild(span);
    if (mode === 'walk') {
      const next = chipBtn('Next ▸');
      next.addEventListener('click', reviewNext);
      const done = chipBtn('Done');
      done.addEventListener('click', () =>
        stopReview('review closed — the heat bars keep your progress'));
      chip.appendChild(next);
      chip.appendChild(done);
    } else if (mode === 'loading') {
      const stop = chipBtn('Stop');
      stop.addEventListener('click', () => stopReview('review stopped'));
      chip.appendChild(stop);
    }
    chip.style.display = 'flex';
  };
  const stopReview = msg => {
    if (reviewRun) reviewRun.cancelled = true;
    if (loadHunt) loadHunt.cancelled = true;
    reviewState = null;
    reviewRun = null;
    renderReviewChip(null);
    if (msg) toast(msg);
  };
  const startReviewPass = async () => {
    if (reviewRun) { stopReview('review stopped'); return; }
    const ck = convKey();
    const run = { cancelled: false };
    reviewRun = run;
    renderReviewChip(
      'Loading the whole conversation… (Review again to stop)',
      'loading');
    await loadAboveUntil(ck, () => false); // to the very beginning
    if (run.cancelled || convKey() !== ck) {
      if (reviewRun === run) reviewRun = null;
      renderReviewChip(null);
      return;
    }
    const msgs = findMessages();
    const dw = dwellFor();
    const missed = msgs.filter(el => !isRead(el, dw));
    if (!missed.length) {
      reviewRun = null;
      renderReviewChip(null);
      toast('review complete — every loaded message is read. ' +
            'Nothing missed.');
      return;
    }
    reviewState = {
      keys: missed.map(el => keyOf(el)).filter(Boolean),
      total: missed.length, ck
    };
    reviewShowCurrent();
  };
  const reviewShowCurrent = () => {
    if (!reviewState) return;
    reviewDoneSig = ''; // a fresh head message earns a fresh chip note
    const msgs = findMessages();
    const dw = dwellFor();
    while (reviewState.keys.length) {
      const el = findByKeyWithHash(msgs, reviewState.keys[0]);
      if (el && !isRead(el, dw)) {
        const remaining = reviewState.keys.filter(k => {
          const e = findByKeyWithHash(msgs, k);
          return e && !isRead(e, dw);
        }).length;
        renderReviewChip('Missed ' + remaining + ' of ' +
          reviewState.total + ' — read it, then Next', 'walk');
        jumpToEl(el);
        return;
      }
      reviewState.keys.shift();
    }
    const total = reviewState.total;
    reviewState = null;
    reviewRun = null;
    renderReviewChip(null);
    toast('review complete — all ' + total + ' missed messages ' +
          'cleared. Nothing left unread.');
  };
  const reviewNext = () => {
    if (!reviewState) return;
    reviewState.keys.shift(); // past the current one, read or not
    reviewShowCurrent();
  };
  let reviewDoneSig = '';
  const reviewHousekeeping = () => {
    if (!reviewState || !reviewState.keys.length) return;
    const head = findByKeyWithHash(findMessages(),
                                   reviewState.keys[0]);
    // v3.33: NO auto-advance. Through v3.32 this called
    // reviewShowCurrent() — a jump — the moment the head message
    // crossed its read threshold on screen: a checkpoint-timer
    // scroll with no tap, under the old auto-scroll regime Robert
    // has now abolished ("dont autojump ever"). Housekeeping only
    // updates the chip to say the message is read; the walk moves
    // when he taps Next.
    if (head && dwOnScreen.has(head) &&
        isRead(head, dwellFor())) {
      if (reviewDoneSig === reviewState.keys[0]) return;
      reviewDoneSig = reviewState.keys[0];
      const dw = dwellFor();
      const remaining = reviewState.keys.filter(k => {
        const e = findByKeyWithHash(findMessages(), k);
        return e && !isRead(e, dw);
      }).length;
      renderReviewChip('Missed ' + remaining + ' of ' +
        reviewState.total + ' — ✓ read it, tap Next', 'walk');
    }
  };

  // ---- click to mark read (v3.32) ----------------------------------
  // Robert (Dec 20, 2026): "userscript clicking any message should
  // mark read." A plain click on a message's content is an
  // explicit override layered on the passive dwell system: the
  // message's stored dwell is raised to (at least) its read
  // threshold in the same GM store dwell uses, and its heat bar
  // repaints to the read state immediately. One-way only —
  // clicking never un-marks, and nothing else about dwell changes.
  // This is NOT the removed legacy apparatus returning: no ✔
  // tools, no bookmarks, no mark-all — one gesture, one message.
  //
  // False-trigger guards:
  //  - interactive elements inside the message (links, buttons,
  //    other controls, form fields, editable areas, and our own
  //    injected UI) — a click there is him USING the message,
  //    not marking it;
  //  - a click that ends a text-selection drag (a non-empty,
  //    non-collapsed selection at click time) is selecting;
  //  - non-primary mouse buttons never mark.
  // The handler never calls preventDefault or stopPropagation,
  // so pinning, selection, link following and the jump buttons
  // behave exactly as before.
  const CLICK_INTERACTIVE_SEL =
    'a, button, [role="button"], input, select, textarea, label, ' +
    'summary, [contenteditable], [data-muse-ui]';
  const clickMarkRead = e => {
    if (!e || (e.button != null && e.button !== 0)) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(CLICK_INTERACTIVE_SEL)) return;
    const sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && String(sel).trim()) return;
    // refresh() stamps dataset.museKey on every rendered message;
    // a click inside a message lands on a descendant, so walk up
    // to the stamped element.
    let el = t;
    while (el && el !== document.body &&
           !(el.dataset && el.dataset.museKey))
      el = el.parentElement;
    if (!el || !el.dataset || !el.dataset.museKey) return;
    if (dwCk !== null && convKey() !== dwCk) return;
    const k = keyOf(el);
    if (!k) return;
    const dw = dwellFor();
    const need = readThreshold(el);
    if ((dw[k] || 0) >= need) return; // already read — nothing to do
    dw[k] = need;
    paintHeat(el, dw);
    storeSave();
    renderDwellPanel();
  };
  document.addEventListener('click', clickMarkRead);

  // ---- mark controls (v3.35) ---------------------------------------
  // Robert (Dec 21, 2026): "userscript need mark all read to
  // clicked" — then, refining the shape in the same minutes:
  // "button on message, down to click default click", and finally
  // "lets make it click mark just that double click mark down to".
  // The shipped interaction:
  //  - a small button on every message (top-right corner; ✓ on an
  //    unread message, ↺ on a read one);
  //  - SINGLE click toggles JUST that message — unread becomes
  //    read, read becomes unread, nothing else changes;
  //  - DOUBLE click applies the clicked message's toggle
  //    direction DOWN TO it: the clicked message and every
  //    message above it (top of the loaded conversation through
  //    the clicked one, inclusive) take the same new state — if
  //    the clicked message was unread the range is marked read,
  //    if it was read the range is unmarked;
  //  - the strip/dock ✓ button marks ALL loaded messages read
  //    (markAllRead below, exposed via window.__museDwell331).
  // A double click fires two click events before any dblclick
  // event, so the single-click toggle waits out a short window
  // (MARKBTN_DBL_MS); a second click on the same button inside
  // the window cancels the pending single and runs the range
  // instead — the message is never toggled twice by one gesture.
  //
  // The writes are the dwell store's own: marking raises dw[k] to
  // the message's read threshold (the v3.32 click-mark write);
  // unmarking deletes the dwell entry AND drops any in-flight
  // dwell segment for the element, so an on-screen message starts
  // re-accruing from zero rather than instantly re-banking a
  // segment that straddled the unmark. Every action toasts its
  // outcome, counts included; every failure toasts its reason —
  // nothing here fails silently. No scroll API is touched by any
  // of it, and the pin / arrival guard are not involved.
  const MARKBTN_DBL_MS = 300;
  const markOneRead = (el, dw) => {
    const k = keyOf(el);
    if (!k) return false;
    const need = readThreshold(el);
    if ((dw[k] || 0) >= need) return false;
    dw[k] = need;
    return true;
  };
  const markOneUnread = (el, dw) => {
    const k = keyOf(el);
    if (!k) return false;
    if ((dw[k] || 0) < readThreshold(el)) return false;
    delete dw[k];
    dwSegments.delete(el);
    return true;
  };
  // The per-message button: created once per message element,
  // re-synced (glyph + title) from the dwell store on every
  // dwellSync / checkpoint pass, so app re-renders and state
  // changes are picked up without any observer of our own. The
  // button is a <button data-muse-ui>, so the v3.32 content-click
  // marker guards it out — clicking it never ALSO marks via the
  // content path.
  const syncMarkBtn = (el, dw) => {
    if (!el.dataset || !el.dataset.museKey) return;
    let b = el.querySelector(':scope > .muse-markbtn');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'muse-markbtn';
      b.setAttribute('data-muse-ui', 'mark-btn');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (el.__museMarkTimer) {
          clearTimeout(el.__museMarkTimer);
          el.__museMarkTimer = 0;
          applyMarkRange(el);
        } else {
          el.__museMarkTimer = setTimeout(() => {
            el.__museMarkTimer = 0;
            applyMarkToggle(el);
          }, MARKBTN_DBL_MS);
        }
      });
      el.appendChild(b);
    }
    const read = isRead(el, dw);
    const glyph = read ? '↺' : '✓';
    if (b.textContent !== glyph) b.textContent = glyph;
    const title = read
      ? 'Read — click: unmark just this message · ' +
        'double-click: unmark from the top down to here'
      : 'Unread — click: mark just this message read · ' +
        'double-click: mark from the top down to here';
    if (b.title !== title) {
      b.title = title;
      b.setAttribute('aria-label', title);
    }
  };
  const syncAllMarkBtns = () => {
    const dw = dwellFor();
    findMessages().forEach(el => syncMarkBtn(el, dw));
  };
  // After any mark mutation: repaint the touched messages, save,
  // refresh the panel count, let the checkpoint recompute the
  // resume key + ↩ pill, and re-sync every button's glyph.
  const markSettle = (msgs, dw) => {
    msgs.forEach(el => paintHeat(el, dw));
    storeSave();
    renderDwellPanel();
    dwCheckpoint();
    syncAllMarkBtns();
  };
  const markGuard = () => {
    if (dwCk !== null && convKey() !== dwCk) {
      toast('⚠ Mark controls: the conversation changed — try again.');
      return false;
    }
    return true;
  };
  const applyMarkToggle = el => {
    if (!markGuard()) return;
    if (!el.dataset || !el.dataset.museKey) {
      toast('⚠ Mark button: that message is not tracked — nothing changed.');
      return;
    }
    const dw = dwellFor();
    const was = isRead(el, dw);
    const changed = was ? markOneUnread(el, dw) : markOneRead(el, dw);
    if (!changed) {
      toast('⚠ Mark button: that message has no stored key — nothing changed.');
      return;
    }
    markSettle([el], dw);
    toast(was ? '↺ 1 message marked unread' : '✓ 1 message marked read');
  };
  const applyMarkRange = el => {
    if (!markGuard()) return;
    const msgs = findMessages();
    const idx = msgs.indexOf(el);
    if (idx < 0) {
      toast('⚠ Mark button: that message is not in the loaded list — ' +
        'nothing changed.');
      return;
    }
    const dw = dwellFor();
    const unmarking = isRead(el, dw);
    const range = msgs.slice(0, idx + 1);
    let changed = 0;
    range.forEach(m => {
      if (unmarking ? markOneUnread(m, dw) : markOneRead(m, dw)) changed++;
    });
    markSettle(range, dw);
    toast((unmarking ? '↺ ' : '✓ ') + changed + ' message' +
      (changed === 1 ? '' : 's') +
      (unmarking ? ' marked unread (top → here)'
                 : ' marked read (top → here)'));
  };
  const markAllRead = () => {
    if (!markGuard()) return { ok: false };
    const msgs = findMessages();
    if (!msgs.length) {
      toast('⚠ Mark all read: no loaded messages found.');
      return { ok: false };
    }
    const dw = dwellFor();
    let marked = 0;
    msgs.forEach(el => { if (markOneRead(el, dw)) marked++; });
    markSettle(msgs, dw);
    return { ok: true, marked, total: msgs.length };
  };

  // ---- jump-to-last-unread pill, at the TOP (v3.33) ------------------
  // Robert (Dec 20): "dont autojump ever, just make it a user
  // action to jump to last unread at top." The ↩ action's primary
  // control is this small pill fixed at the top of the chat view.
  // It is shown only when there is somewhere to jump TO — a
  // rendered unread message, or a saved resume key the tap's load
  // hunt can fetch — and hidden during a Review walk (the review
  // chip owns the screen then). It never scrolls by itself: it is
  // a button, and resumeToFirstUnread runs only from its click.
  // The strip / dock / panel / menu ↩ controls remain the same
  // tap-only action in their places.
  const renderTopResume = hasTarget => {
    let b = document.querySelector('[data-muse-ui="top-resume"]');
    if (!hasTarget) { if (b) b.style.display = 'none'; return; }
    if (!b) {
      if (!document.body) return; // next checkpoint retries
      b = document.createElement('button');
      b.setAttribute('data-muse-ui', 'top-resume');
      b.textContent = '↩ Jump to last unread';
      b.style.cssText = 'position:fixed;top:8px;left:50%;' +
        'transform:translateX(-50%);z-index:99998;' +
        'background:#222;color:#fff;border:1px solid #555;' +
        'border-radius:999px;padding:4px 12px;cursor:pointer;' +
        'font:12px sans-serif;opacity:.94';
      b.addEventListener('click', () => resumeToFirstUnread());
      document.body.appendChild(b);
    }
    b.style.display = 'block';
  };

  // ---- checkpoint + conversation transitions ------------------------------
  const dwCheckpoint = () => {
    if (dwGate) { dwBank(); dwOpenSegments(); }
    const ck = convKey();
    if (ck !== dwCk) return; // the conv-change path owns transitions
    const dw = dwellFor();
    const keys = Object.keys(dw);
    if (keys.length > DWELL_PRUNE_MAX)
      keys.slice(0, keys.length - DWELL_PRUNE_MAX)
        .forEach(k => delete dw[k]);
    const msgs = findMessages();
    let firstUnread = null;
    msgs.forEach(el => {
      paintHeat(el, dw);
      syncMarkBtn(el, dw);
      if (!firstUnread && !isRead(el, dw)) firstUnread = el;
    });
    if (firstUnread) {
      const k = keyOf(firstUnread);
      if (k) store.dwellResume[ck] = k;
    } else if (msgs.length) {
      delete store.dwellResume[ck];
    }
    renderTopResume(
      (!!firstUnread || !!store.dwellResume[ck]) && !reviewState);
    storeSave();
    skipHousekeeping(msgs, dw);
    reviewHousekeeping();
  };
  setInterval(dwCheckpoint, DWELL_CHECKPOINT_MS);
  dwGate = dwellGateOpen();
  const dwellOnConvChange = () => {
    dwBank();
    dwCk = convKey();
    dwOnScreen.clear();
    dwWatched.clear();
    if (dwObserver) { dwObserver.disconnect(); dwObserver = null; }
    dwRoot = null;
    if (loadHunt) loadHunt.cancelled = true;
    resumeBusy = false;
    stopReview();
    skipState = null;
    skipChipSig = '';
    renderSkipChip();
    vpPrev = null;
    vpArmed = false;
    renderTopResume(false); // v3.33: hidden until the next checkpoint
    dwNavSuppressUntil = Date.now() + 2500;
  };
  window.__museDwell331 = {
    resume: () => resumeToFirstUnread(),
    bottom: () => jumpToBottom(),
    review: () => startReviewPass(),
    markAllRead: () => markAllRead() // v3.35: strip/dock ✓ button
  };
  // ---- composer helpers ------------------------------------------------
  const findComposer = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !el.closest('[data-muse-ui]') &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    // The chat composer is the editable nearest the viewport bottom.
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const composerText = el => {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')
      ? el.value : (el.innerText || el.textContent || '');
  };
  // v3.31: opts.focus === false writes WITHOUT focusing — the
  // draft restore below is automatic, and through v3.30 it ran
  // this on chat arrival and stole keyboard focus from whatever
  // Robert was doing ("grabbing mouse focus"). Explicit user
  // actions (preset Load) keep the focus: he clicked, he means
  // to type.
  const setComposerText = (el, text, opts) => {
    if (!el) return;
    const wantFocus = !opts || opts.focus !== false;
    if (wantFocus) el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el), 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else if (!wantFocus) {
      // v3.31: unfocused write (draft restore) — the select-all +
      // insertText path below needs the element focused, so write
      // the text directly and report the input event instead.
      el.textContent = text;
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      // contenteditable: select-all + insertText is the path React-style
      // editors reliably accept; fall back to textContent + input event.
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand('insertText', false, text)) {
        el.textContent = text;
        el.dispatchEvent(new InputEvent('input',
          { bubbles: true, inputType: 'insertText', data: text }));
      }
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // ---- draft autosave (per conversation) -------------------------------
  let draftRestoredFor = null;
  const maybeRestoreDraft = () => {
    const ck = convKey();
    if (draftRestoredFor === ck) return;
    const draft = store.drafts[ck];
    if (!draft) { draftRestoredFor = ck; return; }
    const ed = findComposer();
    if (!ed) return; // composer not rendered yet: retried by init loop
    draftRestoredFor = ck;
    if (!composerText(ed).trim()) setComposerText(ed, draft, { focus: false }); // v3.31: automatic restore never steals focus
  };
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.closest || !t.closest('[contenteditable], textarea')) return;
    if (t.closest('[data-muse-ui]')) return;
    const ed = findComposer();
    if (!ed || (t !== ed && !ed.contains(t))) return;
    const ck = convKey();
    const txt = composerText(ed);
    if (txt) { store.drafts[ck] = txt; storeSave(); }
    else if (store.drafts[ck]) { delete store.drafts[ck]; storeSave(); }
  }, true);
  // A send consumes the draft: Enter (no shift) in the composer, or a
  // click on the app's own send control, clears the saved draft shortly
  // after (the app empties the composer itself when the send lands).
  const clearDraftSoon = () => setTimeout(() => {
    if (store.drafts[convKey()]) {
      delete store.drafts[convKey()];
      storeSave();
    }
  }, 800);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.closest &&
        e.target.closest('[contenteditable], textarea') &&
        !e.target.closest('[data-muse-ui]')) clearDraftSoon();
  }, true);

  // ---- in-conversation search ------------------------------------------
  // Scope: messages currently rendered in the DOM only. If the app
  // virtualizes long histories, unloaded messages are not searched —
  // the hit counter says how many rendered messages matched.
  let searchHits = [], searchIdx = -1;
  const runSearch = q => {
    document.querySelectorAll('.muse-hit')
      .forEach(el => el.classList.remove('muse-hit'));
    searchHits = []; searchIdx = -1;
    if (!q) return;
    const needle = q.toLowerCase();
    findMessages().forEach(el => {
      if (cleanText(el).toLowerCase().includes(needle)) searchHits.push(el);
    });
    if (searchHits.length) stepSearch(1);
  };
  const stepSearch = dir => {
    if (!searchHits.length) return;
    document.querySelectorAll('.muse-hit')
      .forEach(el => el.classList.remove('muse-hit'));
    searchIdx = (searchIdx + dir + searchHits.length) % searchHits.length;
    const el = searchHits[searchIdx];
    el.classList.add('muse-hit');
    jumpToEl(el);
    const lbl = document.querySelector('[data-muse-ui="search-count"]');
    if (lbl) lbl.textContent = (searchIdx + 1) + ' / ' + searchHits.length;
  };

  // ---- presets -----------------------------------------------------------
  const presetNames = () => Object.keys(store.presets).sort();
  const savePreset = () => {
    const ed = findComposer();
    let text = ed ? composerText(ed).trim() : '';
    if (!text) {
      const sel = window.getSelection();
      text = sel ? sel.toString().trim() : '';
    }
    if (!text) {
      toast('nothing to save — type in the composer or select text first');
      return;
    }
    const name = window.prompt('Preset name:', '');
    if (name === null || !name.trim()) return;
    store.presets[name.trim()] = text;
    storeFlush(); // v3.7: explicit action — write now, not in 250 ms
    renderPresets();
    toast('preset saved: ' + name.trim());
  };
  const loadPreset = name => {
    const text = store.presets[name];
    if (text == null) return;
    const ed = findComposer();
    if (!ed) { toast('composer not found on this page'); return; }
    setComposerText(ed, text);
  };

  // ---- sessions checklist ------------------------------------------------
  // Populated from the app's own rendered sidebar links (a[href*="/chat/
  // <uuid>"]) — no endpoint is invented. Archived detection is heuristic:
  // a session counts as archived when it is found inside a container
  // labelled "archiv*" (class / aria-label / nearby heading) or while the
  // current view itself is the archived view (URL or page heading). If
  // the app renders archived chats somewhere else entirely, they simply
  // never appear here until that view is opened and Refresh is clicked.
  const inArchivedView = () =>
    /archiv/i.test(location.href) ||
    [...document.querySelectorAll('h1, h2, h3, [role="heading"]')]
      .some(h => /archived/i.test(h.textContent || ''));
  const linkLooksArchived = a => {
    let node = a;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      const tag = (node.getAttribute && (node.getAttribute('aria-label') ||
                    node.className && String(node.className))) || '';
      if (/archiv/i.test(tag)) return true;
    }
    return false;
  };
  const scanSessions = () => {
    const archView = inArchivedView();
    const seen = {};
    document.querySelectorAll('a[href]').forEach(a => {
      if (a.closest('[data-muse-ui]')) return;
      const m = (a.getAttribute('href') || '').match(
        new RegExp('/chat/(' + UUID_RE.source + ')', 'i'));
      if (!m) return;
      const id = m[1].toLowerCase();
      const title = (a.getAttribute('aria-label') || a.textContent || '')
        .replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!title) return;
      if (!seen[id] || title.length > seen[id].title.length)
        seen[id] = { id, title,
                     archived: archView || linkLooksArchived(a) };
    });
    // v3.19: the checklist is populated from sidebar chat links;
    // on a page without them (side chats) say so once instead of
    // rendering an unexplained empty list.
    if (!Object.keys(seen).length && !scanSessions._v319Logged) {
      scanSessions._v319Logged = true;
      console.info('[muse] toolbox: no sidebar chat links on ' +
        'this page — sessions checklist has nothing to scan here');
    }
    Object.values(seen).forEach(found => {
      const prev = store.sessions[found.id];
      store.sessions[found.id] = {
        title: found.title,
        archived: found.archived,
        checked: prev ? !!prev.checked : !found.archived
      };
    });
    storeSave();
    renderSessions();
  };

  // Broadcast a preset to the checked sessions. True background send is
  // only possible through the v3.0 block's learned send template (it
  // replays the app's own send request per chat id) — when that template
  // exists this uses it; otherwise the fallback opens each session in a
  // tab with the text on the clipboard (same honesty rule as v3.0).
  const broadcastPreset = async name => {
    const text = store.presets[name];
    if (text == null) { toast('pick a preset first'); return; }
    const targets = Object.values(store.sessions)
      .filter(s => s.checked && (store.showArchived || !s.archived));
    if (!targets.length) { toast('no sessions checked'); return; }
    let tpl = null;
    try {
      tpl = JSON.parse(localStorage.getItem('museBroadcastTemplate') ||
                       'null');
    } catch (e) { /* no template */ }
    const status = document.querySelector('[data-muse-ui="sess-status"]');
    const say = t => { if (status) status.textContent = t; };
    if (!tpl || (!tpl.idInBody && !tpl.idInUrl)) {
      try { await navigator.clipboard.writeText(text); } catch (e) {}
      targets.forEach(s =>
        window.open('https://muse.ai/chat/' + s.id, '_blank'));
      say('No learned send action yet — opened ' + targets.length +
          ' tabs with the preset on your clipboard. (Learn it once in ' +
          'the 📣 Broadcast panel for true background send.)');
      return;
    }
    const pageWin = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ||
                    window;
    const esc = s => JSON.stringify(s).slice(1, -1);
    let ok = 0;
    say('Broadcasting to ' + targets.length + ' sessions…');
    for (const s of targets) {
      const url = tpl.url.split('{{CHAT_ID}}').join(s.id);
      const body = tpl.body.split('{{CHAT_ID}}').join(s.id)
                           .split('{{TEXT}}').join(esc(text));
      try {
        const res = await pageWin.fetch(url, {
          method: tpl.method, headers: tpl.headers || {},
          body, credentials: 'include'
        });
        if (res.ok) ok++;
      } catch (e) { /* counted below */ }
      await new Promise(r => setTimeout(r, 600));
    }
    say('Broadcast finished: ' + ok + ' / ' + targets.length + ' sent.');
  };

  // ---- export / import ---------------------------------------------------
  const exportData = () => ({
    app: 'muse-userscript', version: 2,
    presets: store.presets, sessions: store.sessions,
    dwell: store.dwell
  });
  const doExport = async () => {
    const json = JSON.stringify(exportData(), null, 2);
    if (typeof GM_setClipboard === 'function') {
      GM_setClipboard(json, 'text');
      toast('export copied to clipboard');
      return;
    }
    try {
      await navigator.clipboard.writeText(json);
      toast('export copied to clipboard');
    } catch (e) {
      window.prompt('Copy the export JSON:', json);
    }
  };
  const doImport = () => {
    const raw = window.prompt(
      'Paste a muse-userscript export JSON (presets, session checks ' +
      'and dwell records merge in):', '');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      const mergeNested = (dst, src) => {
        if (!src) return;
        Object.keys(src).forEach(k => {
          dst[k] = Object.assign({}, dst[k], src[k]);
        });
      };
      mergeNested(store.dwell, data.dwell);
      if (data.presets)
        Object.assign(store.presets, data.presets);
      if (data.sessions) Object.keys(data.sessions).forEach(id => {
        const inc = data.sessions[id] || {};
        const prev = store.sessions[id] || {};
        store.sessions[id] = {
          title: inc.title || prev.title || id,
          archived: inc.archived != null ? !!inc.archived : !!prev.archived,
          checked: inc.checked != null ? !!inc.checked : !!prev.checked
        };
      });
      storeFlush(); // v3.7: explicit action — write now, not in 250 ms
      refresh();
      renderPresets();
      renderSessions();
      toast('import merged');
    } catch (e) {
      toast('import failed — that was not valid export JSON');
    }
  };

  // ---- panel ---------------------------------------------------------------
  const ui = {};
  const renderPresets = () => {
    if (!ui.presetSel) return;
    const cur = ui.presetSel.value;
    ui.presetSel.innerHTML = '';
    presetNames().forEach(n => {
      const o = document.createElement('option');
      o.value = n; o.textContent = n;
      ui.presetSel.appendChild(o);
    });
    if (presetNames().includes(cur)) ui.presetSel.value = cur;
  };
  const renderSessions = () => {
    if (!ui.sessList) return;
    const all = Object.values(store.sessions);
    const list = all.filter(s => store.showArchived || !s.archived)
      .sort((a, b) => a.title.localeCompare(b.title));
    ui.sessList.innerHTML = '';
    if (!list.length) {
      ui.sessList.innerHTML =
        '<div style="opacity:.65">None found in the rendered sidebar ' +
        'yet — click Refresh.</div>';
      return;
    }
    list.forEach(s => {
      const id = Object.keys(store.sessions)
        .find(k => store.sessions[k] === s);
      const row = document.createElement('label');
      row.style.cssText = 'display:block;padding:2px 0;cursor:pointer' +
        (s.archived ? ';opacity:.55;font-style:italic' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!s.checked;
      cb.addEventListener('change', () => {
        store.sessions[id].checked = cb.checked;
        storeSave();
      });
      row.appendChild(cb);
      row.appendChild(document.createTextNode(
        ' ' + s.title + (s.archived ? ' (archived)' : '')));
      ui.sessList.appendChild(row);
    });
  };

  const buildPanel = () => {
    const btn = document.createElement('button');
    btn.setAttribute('data-muse-ui', 'tools-btn');
    btn.textContent = '🧰 Tools';
    btn.style.cssText = 'position:fixed;bottom:16px;right:16px;' +
      'z-index:99998;background:#222;color:#fff;padding:8px 14px;' +
      'border-radius:8px;font:13px sans-serif;border:1px solid #555;' +
      'cursor:pointer;opacity:.94';
    document.body.appendChild(btn);

    const panel = document.createElement('div');
    panel.setAttribute('data-muse-ui', 'panel');
    panel.style.cssText = 'position:fixed;bottom:60px;right:16px;' +
      'z-index:99999;width:340px;max-height:78vh;overflow:auto;' +
      'background:#1c1c1e;color:#eee;border:1px solid #555;' +
      'border-radius:10px;padding:12px;font:13px sans-serif;' +
      'display:none;box-shadow:0 8px 30px rgba(0,0,0,.5)';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;' +
        'align-items:center"><b>Muse tools</b>' +
        '<button data-muse-ui="close" style="background:none;border:none;' +
        'color:#eee;font-size:16px;cursor:pointer">✕</button></div>' +
      '<div style="margin:8px 0;display:flex;gap:6px;flex-wrap:wrap">' +
        '<button data-muse-ui="resume">↩ Jump to last unread</button>' +
        '<button data-muse-ui="bottom">⬇ Jump to bottom</button>' +
        '<button data-muse-ui="review">🔍 Review missed</button>' +
      '</div>' +
      '<div data-muse-ui="dwell-status" style="opacity:.75;' +
        'font-size:12px;margin:2px 0 6px"></div>' +
      '<div style="margin:8px 0"><b>Search this chat</b> ' +
        '<span style="opacity:.6">(loaded messages only)</span><br>' +
        '<input data-muse-ui="search" type="text" placeholder="Find text…" ' +
          'style="width:62%;box-sizing:border-box;background:#111;' +
          'color:#eee;border:1px solid #555;border-radius:6px;' +
          'padding:5px;margin-top:4px">' +
        ' <button data-muse-ui="prev">↑ Prev</button>' +
        ' <button data-muse-ui="next">↓ Next</button>' +
        ' <span data-muse-ui="search-count"></span></div>' +
      '<div style="margin:8px 0"><b>Presets</b><br>' +
        '<select data-muse-ui="preset-sel" style="width:55%;margin-top:4px;' +
          'background:#111;color:#eee;border:1px solid #555;' +
          'border-radius:6px;padding:5px"></select>' +
        ' <button data-muse-ui="preset-load">Load</button>' +
        ' <button data-muse-ui="preset-save">Save</button>' +
        ' <button data-muse-ui="preset-del">Delete</button></div>' +
      '<div style="margin:8px 0"><b>Side-chat sessions</b> ' +
        '<label style="opacity:.8"><input type="checkbox" ' +
          'data-muse-ui="show-arch"> show archived</label> ' +
        '<button data-muse-ui="sess-refresh">Refresh</button>' +
        '<div data-muse-ui="sess-list" style="margin-top:4px"></div>' +
        '<button data-muse-ui="sess-broadcast" style="margin-top:4px">' +
          'Broadcast preset to checked</button>' +
        '<div data-muse-ui="sess-status" style="margin-top:4px;' +
          'opacity:.85"></div></div>' +
      '<div style="margin:8px 0"><b>Auto-approve</b> ' +
        '<label style="opacity:.85"><input type="checkbox" ' +
          'data-muse-ui="aa-toggle"> on</label>' +
        '<div style="opacity:.7;font-size:12px">Clicks Allow on Muse ' +
          'approval cards — “Always allow” when offered. Purchase ' +
          'cards are never auto-approved.</div>' +
        '<div data-muse-ui="aa-count" style="margin-top:2px"></div>' +
        '<div data-muse-ui="aa-log" style="opacity:.7;font-size:12px">' +
          '</div></div>' +
      '<div style="margin:8px 0"><b>Reading heat</b> ' +
        '<label style="opacity:.85"><input type="checkbox" ' +
          'data-muse-ui="heat-toggle"> on</label>' +
        '<div style="opacity:.7;font-size:12px">Each message ' +
          'accrues dwell only while this window is on screen ' +
          'and focused; its edge bar warms as dwell nears the ' +
          'read time for its length. Solid orange = read. ' +
          'Messages from before dwell tracking count as unread ' +
          'until dwelled — Review missed (above) sweeps ' +
          'them.</div></div>' +
      '<div style="margin:8px 0;display:flex;gap:6px">' +
        '<button data-muse-ui="export">Export</button>' +
        '<button data-muse-ui="import">Import</button></div>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.presetSel = panel.querySelector('[data-muse-ui="preset-sel"]');
    ui.sessList = panel.querySelector('[data-muse-ui="sess-list"]');
    ui.dwellStatus = panel.querySelector('[data-muse-ui="dwell-status"]');
    ui.aaCount = panel.querySelector('[data-muse-ui="aa-count"]');
    ui.aaLog = panel.querySelector('[data-muse-ui="aa-log"]');

    btn.addEventListener('click', () => {
      const open = panel.style.display !== 'none';
      panel.style.display = open ? 'none' : 'block';
      if (!open) {
        refresh();
        renderPresets();
        renderSessions();
        renderAa();
        renderDwellPanel();
        const tgl = panel.querySelector('[data-muse-ui="show-arch"]');
        if (tgl) tgl.checked = !!store.showArchived;
      }
    });
    panel.querySelector('[data-muse-ui="close"]')
      .addEventListener('click', () => { panel.style.display = 'none'; });
    panel.querySelector('[data-muse-ui="resume"]')
      .addEventListener('click', () => resumeToFirstUnread());
    panel.querySelector('[data-muse-ui="bottom"]')
      .addEventListener('click', () => jumpToBottom());
    panel.querySelector('[data-muse-ui="review"]')
      .addEventListener('click', () => startReviewPass());
    const searchInput = panel.querySelector('[data-muse-ui="search"]');
    let searchTimer = 0;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => runSearch(searchInput.value.trim()),
        300);
    });
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); stepSearch(1); }
    });
    panel.querySelector('[data-muse-ui="prev"]')
      .addEventListener('click', () => stepSearch(-1));
    panel.querySelector('[data-muse-ui="next"]')
      .addEventListener('click', () => stepSearch(1));
    panel.querySelector('[data-muse-ui="preset-load"]')
      .addEventListener('click', () => loadPreset(ui.presetSel.value));
    panel.querySelector('[data-muse-ui="preset-save"]')
      .addEventListener('click', savePreset);
    panel.querySelector('[data-muse-ui="preset-del"]')
      .addEventListener('click', () => {
        const n = ui.presetSel.value;
        if (!n) return;
        delete store.presets[n];
        storeSave();
        renderPresets();
        toast('preset deleted: ' + n);
      });
    panel.querySelector('[data-muse-ui="show-arch"]')
      .addEventListener('change', e => {
        store.showArchived = e.target.checked;
        storeSave();
        renderSessions();
      });
    panel.querySelector('[data-muse-ui="sess-refresh"]')
      .addEventListener('click', scanSessions);
    panel.querySelector('[data-muse-ui="sess-broadcast"]')
      .addEventListener('click', () =>
        broadcastPreset(ui.presetSel.value));
    panel.querySelector('[data-muse-ui="aa-toggle"]')
      .addEventListener('change', e => {
        store.autoApprove = e.target.checked;
        storeSave();
        renderAa();
        toast('auto-approve: ' + (store.autoApprove ? 'ON' : 'OFF'));
      });
    panel.querySelector('[data-muse-ui="heat-toggle"]')
      .addEventListener('change', e => {
        setHeat(e.target.checked);
        toast('reading heat bars: ' + (store.heat ? 'ON' : 'OFF'));
      });
    panel.querySelector('[data-muse-ui="export"]')
      .addEventListener('click', doExport);
    panel.querySelector('[data-muse-ui="import"]')
      .addEventListener('click', doImport);
  };

  // ---- auto-approve (v3.4) ---------------------------------------------
  // Watches for Muse's permission/approval cards and clicks Allow for
  // Robert — the "Always allow / Always approve" variant when the card
  // offers one, else the plain Allow/Approve button (his words:
  // "'always approve' if available"). v3.27 (Robert, Dec 20) makes that
  // preference ABSOLUTE: if an always-variant exists on the card at all
  // — even one still rendering and not yet clickable — the one-time
  // Allow is never clicked in its place; the scan waits for the always
  // button, and aaClick re-checks for an always-variant at click time
  // before any one-time click lands. Behaviour modelled on the vendored
  // homieyangg/muse-auto-approve extension (vendor/muse-auto-approve),
  // re-implemented here in this script's own terms:
  //  - Muse marks its approval cards in the DOM
  //    ([data-testid="hatch-inline-approval-card"]); a background-review
  //    surface variant of that marker is NOT a live card and is skipped.
  //  - Connector action cards label their primary button with the
  //    action itself ("Send email", …), so Muse marks it instead
  //    ([data-hatch-approval-primary-action="true"]); that marker counts
  //    as the card's plain-allow button.
  //  - Unmarked fallback: a Deny/Reject-style button implies a card —
  //    climb a few ancestors to the nearest container that also holds
  //    an allow button AND whose own (non-button) text talks about
  //    approvals/permissions/access. Anything else is left alone.
  //  - "Allow all …"-style broad grants are never picked as the always
  //    button, and a card whose text is about checking out / ordering /
  //    paying is never auto-approved at all.
  // Scope is hard-limited to those allow/always buttons on those cards:
  // no sends, no deletes, no settings, nothing else is ever clicked.
  // ON by default (store.autoApprove; Robert asked for the behaviour),
  // toggle in the panel above. Every click is counted for the session
  // and logged (timestamp + label, last 50) in the store.
  const AA_CARD_SEL = '[data-testid="hatch-inline-approval-card"]' +
    ':not([data-hatch-background-approval-surface="true"])';
  const AA_PRIMARY_SEL = '[data-hatch-approval-primary-action="true"]';
  const AA_BTN_SEL = 'button, [role="button"]';
  const AA_SETTLE_MS = 450;    // let the card finish rendering first
  const AA_COOLDOWN_MS = 1500; // per card, between click attempts
  const AA_DENY_RE = /^(deny|reject|block|decline|don['’]t|do not)\b/i;
  const AA_ONCE_RE = /^(allow|approve)( (once|this time|for now))?[.!]?$/i;
  const AA_BROAD_RE = /\ballow all\b|\ball (sites|websites|domains|actions|requests)\b|\beverything\b/i;
  const AA_CONTEXT_RE = /(approv|permission|access|request|domain|website|browser|network|egress|https?:\/\/)/i;
  const AA_PURCHASE_RE = /(check ?out|place (an )?order|purchase|\bbuy\b|payment)/i;
  // v3.13 (Robert, Dec 18): some approvals arrive collapsed behind a
  // "Review" button — the Allow button does not exist (or is not
  // clickable) until that panel is opened, and the instant it opens
  // the normal scan approves. So: when a card has no clickable allow
  // button but does have a Review button, click Review once and let
  // the next scan do the approving. Opening the panel approves
  // nothing by itself, and the purchase guard is re-checked on the
  // expanded card before any Allow click, exactly as before.
  const AA_REVIEW_RE = /^review( (request|approval|permission))?[.!…]?$/i;

  let aaSession = 0; // approvals this page session (the panel counter)
  const aaClickedBtns = new WeakSet(); // a button is never clicked twice
  const aaClickedReview = new WeakSet(); // nor is a Review button
  const aaCardCool = new WeakMap();    // card -> next attempt timestamp

  const aaLabelOf = el =>
    (el.innerText || el.textContent || el.getAttribute('aria-label') || '')
      .replace(/\s+/g, ' ').trim();
  const aaClickable = el =>
    !el.disabled && el.getAttribute('aria-disabled') !== 'true' &&
    el.getClientRects().length > 0;

  // 'always' | 'once' | 'deny' | '' (nothing this module may touch).
  // Deny is tested first on purpose: "Don't allow" contains "allow".
  const aaClassify = btn => {
    const label = aaLabelOf(btn);
    if (AA_DENY_RE.test(label)) return 'deny';
    if (btn.matches(AA_PRIMARY_SEL)) return 'once';
    if (AA_BROAD_RE.test(label)) return '';
    const l = label.toLowerCase();
    if (/\balways\b/.test(l) && /\b(allow|approve)\b/.test(l)) return 'always';
    if (/\bremember\b/.test(l) && /\b(allow|approve)\b/.test(l))
      return 'always'; // "Allow and remember my choice" and friends
    if (AA_ONCE_RE.test(label)) return 'once';
    return '';
  };

  // First always-button and first once-button inside a scope, if any.
  // v3.27: anyAlways records that an always-variant EXISTS in the scope
  // even when it is not clickable yet (still rendering, momentarily
  // disabled) — its mere presence forbids clicking the one-time Allow.
  const aaButtons = scope => {
    let always = null, once = null, anyAlways = false;
    scope.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (b.closest('[data-muse-ui]')) return;
      const role = aaClassify(b);
      if (role === 'always') anyAlways = true;
      if (!aaClickable(b)) return;
      if (role === 'always' && !always) always = b;
      else if (role === 'once' && !once) once = b;
    });
    return always || once ? { always, once, anyAlways } : null;
  };

  // Card roots currently on the page: Muse-marked cards first, then
  // the deny-anchored fallback for unmarked ones.
  const aaCards = () => {
    const out = [];
    const seen = new Set();
    document.querySelectorAll(AA_CARD_SEL).forEach(card => {
      if (card.closest('[data-muse-ui]')) return;
      seen.add(card);
      out.push(card);
    });
    document.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (b.closest('[data-muse-ui]') || b.closest(AA_CARD_SEL)) return;
      if (!aaClickable(b) || aaClassify(b) !== 'deny') return;
      let node = b.parentElement;
      for (let i = 0; node && i < 6; i++, node = node.parentElement) {
        if (seen.has(node)) return;
        if (!aaButtons(node)) continue;
        let text = aaLabelOf(node);
        node.querySelectorAll(AA_BTN_SEL).forEach(x => {
          const l = aaLabelOf(x);
          if (l) text = text.replace(l, '');
        });
        text = text.replace(/\s+/g, ' ').trim();
        if (text && text.length <= 1500 && AA_CONTEXT_RE.test(text)) {
          seen.add(node);
          out.push(node);
          return;
        }
      }
    });
    return out;
  };

  const renderAa = () => {
    const tgl = ui.panel &&
      ui.panel.querySelector('[data-muse-ui="aa-toggle"]');
    if (tgl) tgl.checked = store.autoApprove !== false;
    if (ui.aaCount) {
      ui.aaCount.textContent = 'Approved this session: ' + aaSession +
        ' · stored total: ' + (store.aaTotal || 0);
    }
    if (ui.aaLog) {
      ui.aaLog.innerHTML = '';
      (store.aaLog || []).slice(0, 3).forEach(e => {
        const d = document.createElement('div');
        d.textContent = new Date(e.t).toLocaleTimeString() +
          ' — “' + e.label + '”';
        ui.aaLog.appendChild(d);
      });
    }
  };

  // The click itself, AA_SETTLE_MS after the scan picked the button.
  // Everything is re-validated at click time: the toggle may have been
  // switched off, the card may have been re-rendered or answered by
  // hand, and the button must still classify as an allow button.
  const aaClick = (target, label) => {
    if (store.autoApprove === false) return;
    if (!target.isConnected || aaClickedBtns.has(target)) return;
    if (!aaClickable(target)) return;
    const role = aaClassify(target);
    if (role !== 'always' && role !== 'once') return;
    // v3.27: a one-time click must re-prove at click time that the card
    // offers NO always-variant — one may have rendered during the
    // settle delay. If one exists anywhere up to the card root, stand
    // down and let the next scan click the always button instead.
    if (role === 'once') {
      let node = target.parentElement, blocked = false;
      for (let i = 0; node && i < 6 && !blocked; i++,
           node = node.parentElement) {
        node.querySelectorAll(AA_BTN_SEL).forEach(b => {
          if (b !== target && !b.closest('[data-muse-ui]') &&
              aaClassify(b) === 'always') blocked = true;
        });
        if (node.matches && node.matches(AA_CARD_SEL)) break;
      }
      if (blocked) { aaSchedule(); return; }
    }
    aaClickedBtns.add(target);
    target.click();
    aaSession++;
    store.aaTotal = (store.aaTotal || 0) + 1;
    store.aaLog = [{ t: Date.now(), label }].concat(store.aaLog || [])
      .slice(0, 50);
    storeSave();
    renderAa();
    toast('🤖 auto-approved: ' + label);
  };

  // A clickable Review button inside a scope, if any (v3.13).
  const aaReviewButton = scope => {
    let found = null;
    scope.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (found || !aaClickable(b) || b.closest('[data-muse-ui]')) return;
      if (aaClickedReview.has(b)) return;
      if (AA_REVIEW_RE.test(aaLabelOf(b))) found = b;
    });
    return found;
  };

  // Click Review to open a collapsed approval panel. Re-validated at
  // click time like aaClick; never counted as an approval, because it
  // isn't one — the expanded card still has to pass every guard.
  const aaOpenReview = btn => {
    if (store.autoApprove === false) return;
    if (!btn.isConnected || aaClickedReview.has(btn)) return;
    if (!aaClickable(btn) || !AA_REVIEW_RE.test(aaLabelOf(btn))) return;
    aaClickedReview.add(btn);
    btn.click();
    aaSchedule(); // panel should render the Allow button promptly
  };

  const aaScan = () => {
    if (store.autoApprove === false || !document.body) return;
    const handledReview = new Set();
    for (const card of aaCards()) {
      if (Date.now() < (aaCardCool.get(card) || 0)) continue;
      if (AA_PURCHASE_RE.test(aaLabelOf(card))) continue;
      const pick = aaButtons(card);
      if (!pick) {
        // Collapsed card: no clickable Allow yet. Open it via Review
        // (once); the next scan approves the expanded card.
        const review = aaReviewButton(card);
        if (review) {
          handledReview.add(review);
          // Short cooldown only: the full one would delay approving
          // the just-opened panel by seconds. Repeat timers for the
          // same Review button are harmless — aaOpenReview's WeakSet
          // lets exactly one of them click.
          aaCardCool.set(card, Date.now() + AA_SETTLE_MS + 100);
          setTimeout(() => aaOpenReview(review), AA_SETTLE_MS);
        }
        continue;
      }
      // v3.27: the always preference is absolute — the one-time Allow
      // is a fallback for cards with NO always-variant at all. If an
      // always-variant exists but is not clickable yet, wait for it
      // (short cooldown; the scan retries) rather than clicking once.
      const target = pick.always || (pick.anyAlways ? null : pick.once);
      if (!target) {
        aaCardCool.set(card, Date.now() + AA_SETTLE_MS + 100);
        continue;
      }
      if (aaClickedBtns.has(target)) continue;
      aaCardCool.set(card, Date.now() + AA_SETTLE_MS + AA_COOLDOWN_MS);
      const label = aaLabelOf(target);
      setTimeout(() => aaClick(target, label), AA_SETTLE_MS);
    }
    // v3.13 fallback: the collapsed strip may not be a marked card at
    // all — just a short approval notice with a Review button and no
    // Allow anywhere near it. Only that exact shape is opened: label
    // is Review, a close ancestor talks about approvals/permissions,
    // is short, is not about a purchase, and holds no allow button.
    document.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (handledReview.has(b) || aaClickedReview.has(b)) return;
      if (!aaClickable(b) || b.closest('[data-muse-ui]')) return;
      if (b.closest(AA_CARD_SEL)) return; // handled as a card above
      if (!AA_REVIEW_RE.test(aaLabelOf(b))) return;
      let node = b.parentElement;
      for (let i = 0; node && i < 4; i++, node = node.parentElement) {
        if (aaButtons(node)) return; // Allow already reachable
        const text = aaLabelOf(node);
        if (text.length > 600) return;
        if (AA_PURCHASE_RE.test(text)) return;
        if (/(approv|permission|allow)/i.test(text)) {
          setTimeout(() => aaOpenReview(b), AA_SETTLE_MS);
          return;
        }
      }
    });
  };

  let aaTimer = 0;
  const aaSchedule = () => {
    clearTimeout(aaTimer);
    aaTimer = setTimeout(aaScan, 350);
  };
  // v3.19: auto-approve used to arm only if the body already
  // existed at init — a lagging body meant no observer, no scan
  // interval, no auto-approve for the whole session. Arm with
  // the same bounded retry as the other toolbox observers.
  const aaArm = () => {
    if (!document.body) return false;
    new MutationObserver(muts => {
      // Ignore mutations caused by our own injected UI.
      if (muts.every(m => m.target.closest &&
                          m.target.closest('[data-muse-ui]'))) return;
      aaSchedule();
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(aaScan, 2000);
    aaSchedule();
    return true;
  };
  if (!aaArm()) {
    const iv = setInterval(() => {
      if (aaArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }

  // v3.31: sweep DOM the legacy apparatus injected (on pages
  // where the old build already ran this session): tool bars,
  // dividers and collapse bars are removed and the legacy
  // classes stripped. Message elements themselves are the
  // app's — only our own additions are removed. Stray heat bars
  // (host no longer a current message) go too.
  const sweepLegacy = msgs => {
    document.querySelectorAll('[data-muse-ui="tools"],' +
      '[data-muse-ui="divider"],[data-muse-ui="collapse-bar"]')
      .forEach(el => el.remove());
    document.querySelectorAll('.muse-done,.muse-dim,.muse-starred')
      .forEach(el => el.classList.remove('muse-done', 'muse-dim',
                                         'muse-starred'));
    const keep = new Set(msgs);
    document.querySelectorAll('[data-muse-ui="heat"]').forEach(bar => {
      const host = bar.parentElement;
      if (!host || !keep.has(host)) bar.remove();
    });
  };

  const refresh = () => {
    const msgs = findMessages();
    msgs.forEach((el, i) => {
      if (!el.dataset.museKey) el.dataset.museKey = msgKey(el, i);
      el.classList.add('muse-msg');
    });
    sweepLegacy(msgs);
    dwellSync(msgs);
  };

  let currentConv = convKey();
  const onConvMaybeChanged = () => {
    const ck = convKey();
    if (ck !== currentConv) {
      currentConv = ck;
      dwellOnConvChange(); // banks dwell, resets dwell-side state
      draftRestoredFor = null;
    }
    refresh();
    maybeRestoreDraft();
    // v3.33: no setTimeout(maybeAutoResume, 900) here any more —
    // the auto-resume is abolished; nothing in this cycle scrolls.
  };
  let refreshTimer = 0;
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(onConvMaybeChanged, 400);
  };
  const convObserver = new MutationObserver(muts => {
    // Ignore mutations caused by our own injected UI.
    if (muts.every(m => m.target.closest &&
                        m.target.closest('[data-muse-ui]'))) return;
    scheduleRefresh();
  });
  // v3.19: same body-arm guard as the pin module — an unguarded
  // observe(document.body) here could kill the whole toolbox
  // (menu commands, panel build, first refresh) on a slow load.
  const armConvObserver = () => {
    if (document.body) {
      convObserver.observe(document.body,
        { childList: true, subtree: true });
      return true;
    }
    return false;
  };
  if (!armConvObserver()) {
    const iv = setInterval(() => {
      if (armConvObserver()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(onConvMaybeChanged, 1500);

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('↩ Jump to last unread', () => resumeToFirstUnread());
    GM_registerMenuCommand('🔍 Review missed messages', () => startReviewPass());
    GM_registerMenuCommand('💾 Save preset from composer', savePreset);
    GM_registerMenuCommand('📤 Export presets/sessions/dwell', doExport);
    GM_registerMenuCommand('📥 Import presets/sessions/dwell', doImport);
    GM_registerMenuCommand('🤖 Toggle auto-approve', () => {
      store.autoApprove = store.autoApprove === false;
      storeSave();
      renderAa();
      toast('auto-approve: ' + (store.autoApprove ? 'ON' : 'OFF'));
    });
  }

  // v3.19: buildPanel is a one-shot build. The old
  // DOMContentLoaded fallback could never fire at
  // document-idle (the event is already past), and a route
  // change / hydration that tore the panel out left the module
  // with no UI for the rest of the session. Arm against a late
  // body, then keep the panel alive.
  const tbPanelArm = () => {
    if (document.body) { buildPanel(); return true; }
    return false;
  };
  if (!tbPanelArm()) {
    const iv = setInterval(() => {
      if (tbPanelArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(() => {
    if (document.body &&
        !document.querySelector('[data-muse-ui="tools-btn"]')) {
      buildPanel();
    }
  }, 3000);
  onConvMaybeChanged();
    console.info('[muse] module toolbox ready');
  } catch (e) {
    console.error('[muse] module toolbox init failed:', e);
  }
})();

// =====================================================================
// v3.10 — appended feature block (Bobbi, 2026-12-18). The v3.9 code
// above is UNTOUCHED; this self-contained block adds, per Robert:
//   1. a 📡 broadcast button in the app header, between the
//      app-download button and the Options button — it toggles the
//      existing 📣 Broadcast panel built by the v3.0 code above;
//   2. a ⚙️ gear button in the composer bar, immediately LEFT of the
//      mic button;
//   3. forced light theme for the app UI.
// v3.11 — the two floating buttons are hidden (the 📣 Broadcast
// button, lower left, and the 🧰 Tools button, lower right): their
// jobs moved — 📡 opens Broadcast, and the ⚙️ gear now toggles the
// 🧰 Tools panel. The hidden buttons stay in the DOM and are
// clicked programmatically, so the panels' own logic is reused.
// Delete this block (and set @version back to 3.9) to revert.
// =====================================================================
(() => {
  'use strict';
  try {
  const MARK = 'data-muse-v310';
  // Storage can THROW in some profiles (see the v3.6 note above) —
  // every touch below is guarded.
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---- tiny toast (this block cannot see the main block's toast) ----
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v310-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v310-toast';
      el.setAttribute(MARK, '1');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100000;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };

  // ---- 3. forced light theme ----------------------------------------
  const forceLight = () => {
    const de = document.documentElement;
    if (!de) return;
    if (de.getAttribute('data-theme') !== 'light')
      de.setAttribute('data-theme', 'light');
    if (de.classList && de.classList.contains('dark'))
      de.classList.remove('dark');
    if (de.style && de.style.colorScheme !== 'light')
      de.style.colorScheme = 'light';
    if (lsGet('theme') !== 'light') lsSet('theme', 'light');
    if (!document.getElementById('muse-v310-light-style')) {
      const st = document.createElement('style');
      st.id = 'muse-v310-light-style';
      st.setAttribute(MARK, '1');
      st.textContent = ':root { color-scheme: light !important; }';
      (document.head || de).appendChild(st);
    }
  };
  // Re-apply if the app flips the theme back.
  new MutationObserver(forceLight).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme', 'class', 'style']
  });

  // ---- shared helpers -------------------------------------------------
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  // Find a header/topbar button by label. Header scopes first; the
  // fallback pool is restricted to the top band of the viewport so
  // in-chat controls (e.g. the reply-options widget) never match.
  const findTopButton = re => {
    const scopes = document.querySelectorAll('header, [role="banner"]');
    const pools = [];
    scopes.forEach(s => pools.push(s));
    pools.push(document.body);
    for (let p = 0; p < pools.length; p++) {
      const btns = pools[p].querySelectorAll('button, a, [role="button"]');
      for (const b of btns) {
        if (b.hasAttribute(MARK)) continue;
        const lab = labelOf(b);
        if (!lab || lab.length > 40) continue;
        if (!re.test(lab)) continue;
        if (p === pools.length - 1 && scopes.length === 0) {
          const r = b.getBoundingClientRect();
          if (r.top > 110) continue; // body fallback: top band only
        }
        return b;
      }
    }
    return null;
  };
  const styleLike = (btn, sib) => {
    if (sib && sib.className) btn.className = sib.className;
    btn.style.cssText += ';background:none;border:none;cursor:pointer;' +
      'font-size:17px;line-height:1;padding:4px 6px';
  };

  // ---- 1. 📡 broadcast button (header: download … 📡 … Options) -----
  const museBroadcastAction = () => {
    // Toggle the existing 📣 Broadcast panel via its own button, so
    // the v3.0 open/close + render logic runs exactly as designed.
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const placeBroadcast = () => {
    if (document.getElementById('muse-v310-broadcast')) return;
    const dl = findTopButton(/download|get the app|install app/i);
    const opt = findTopButton(/(^|\s)options(\s|$)/i);
    const anchor = opt || dl;
    if (!anchor || !anchor.parentNode) return;
    const btn = document.createElement('button');
    btn.id = 'muse-v310-broadcast';
    btn.setAttribute(MARK, '1');
    btn.textContent = '📡';
    btn.title = 'Broadcast to side chats';
    btn.setAttribute('aria-label', 'Broadcast to side chats');
    styleLike(btn, anchor);
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      museBroadcastAction();
    });
    if (opt) opt.parentNode.insertBefore(btn, opt);
    else dl.parentNode.insertBefore(btn, dl.nextSibling);
  };

  // ---- 2. ⚙️ gear, left of the mic (composer bar) --------------------
  // The gear toggles the 🧰 Tools panel — the job the hidden
  // lower-right floating button used to do. An externally defined
  // window.museGearAction still wins if one ever appears; a
  // 'muse-gear' event also fires on document for listeners.
  const museGearAction = () => {
    if (typeof window.museGearAction === 'function') {
      window.museGearAction();
      return;
    }
    document.dispatchEvent(new CustomEvent('muse-gear'));
    const toolsBtn = document.querySelector('[data-muse-ui="tools-btn"]');
    if (toolsBtn) { toolsBtn.click(); return; }
    const panel = document.querySelector('[data-muse-ui="panel"]');
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('⚙️ Tools panel not ready yet — try again in a moment.');
  };
  const placeGear = () => {
    if (document.getElementById('muse-v310-gear')) return;
    const ed = document.querySelector(
      '[contenteditable="true"], [contenteditable=""], textarea');
    if (!ed) return;
    let node = ed;
    for (let depth = 0; depth < 7 && node; depth++) {
      node = node.parentElement;
      if (!node) break;
      const btns = node.querySelectorAll('button, [role="button"]');
      if (!btns.length) continue;
      let mic = null;
      btns.forEach(b => {
        if (mic || b.hasAttribute(MARK)) return;
        const lab = ((b.getAttribute &&
          (b.getAttribute('aria-label') || b.getAttribute('title'))) || '');
        if (/microphone|mic\b|voice|dictat|record/i.test(lab)) mic = b;
      });
      if (!mic) continue;
      const gear = document.createElement('button');
      gear.id = 'muse-v310-gear';
      gear.setAttribute(MARK, '1');
      gear.textContent = '⚙️';
      gear.title = 'Thread tools';
      gear.setAttribute('aria-label', 'Thread tools');
      styleLike(gear, mic);
      gear.addEventListener('click', ev => {
        ev.preventDefault();
        museGearAction();
      });
      mic.parentNode.insertBefore(gear, mic);
      return;
    }
  };

  // ---- hide the two floating buttons (v3.11) --------------------------
  // The 📣 Broadcast button (lower left, no data attr — matched by
  // its text) and the 🧰 Tools button (lower right,
  // [data-muse-ui="tools-btn"]). Hidden, NOT removed: the 📡 and ⚙️
  // actions click them programmatically, which works while hidden.
  const hideFloaters = () => {
    const toolsBtn = document.querySelector('[data-muse-ui="tools-btn"]');
    if (toolsBtn && toolsBtn.style.display !== 'none')
      toolsBtn.style.display = 'none';
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1 &&
          b.style.position === 'fixed') {
        if (b.style.display !== 'none') b.style.display = 'none';
        break;
      }
    }
  };

  // ---- placement loop (debounced; ignores our own injections) --------
  const placeAll = () => {
    forceLight();
    hideFloaters();
    placeBroadcast();
    placeGear();
  };
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(placeAll, 400);
  };
  const hdrObserver = new MutationObserver(muts => {
    if (muts.every(m => m.target.closest &&
                        m.target.closest('[' + MARK + ']'))) return;
    schedule();
  });
  // v3.19: body-arm guard, same pattern as the other modules.
  const armHdrObserver = () => {
    if (document.body) {
      hdrObserver.observe(document.body,
        { childList: true, subtree: true });
      return true;
    }
    return false;
  };
  if (!armHdrObserver()) {
    const iv = setInterval(() => {
      if (armHdrObserver()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(placeAll, 2000);
  if (document.body) placeAll();
  else document.addEventListener('DOMContentLoaded', placeAll);
    console.info('[muse] module header buttons (v3.10/v3.11) ready');
  } catch (e) {
    console.error('[muse] module header buttons (v3.10/v3.11) init failed:', e);
  }
})();

// =====================================================================
// v3.12 — appended block (Bobbi, 2026-12-18). The v3.9 code and the
// v3.10/v3.11 block above are UNTOUCHED. Why this exists: Robert's
// screenshot of his real Muse UI (2026-12-18 ~05:36 EST) shows the
// chat header's right side carries "Call" and "Invite" buttons —
// there is NO app-download button and NO "Options" button in this
// view, so v3.10's placeBroadcast never found an anchor and the 📡
// never appeared. (The same screenshot confirms the ⚙️ gear IS
// present, immediately left of the mic, and the forced light theme
// is holding.) This block:
//   1. parks a hidden dummy under the old button's id, so the
//      v3.10 placer stays inert;
//   2. places 📡 immediately BEFORE the header's Invite button
//      (fallback: before Call), with the same broadcast toggle the
//      v3.10 block used (click the hidden 📣 button; panel fallback).
// Delete this block (and set @version back to 3.11) to revert.
// =====================================================================
(() => {
  'use strict';
  try {
  const MARK = 'data-muse-v312';
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v312-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v312-toast';
      el.setAttribute(MARK, '1');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100000;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };
  let v312Misses = 0, v312Logged = false;
  const parkOldPlacer = () => {
    if (!document.getElementById('muse-v310-broadcast')) {
      const d = document.createElement('span');
      d.id = 'muse-v310-broadcast';
      d.setAttribute(MARK, '1');
      d.style.display = 'none';
      if (document.body) document.body.appendChild(d);
    }
  };
  const broadcastAction = () => {
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  // A header button by label, restricted to the top band of the
  // viewport so in-chat controls can never match.
  const findHeaderBtn = re => {
    const btns = document.querySelectorAll('button, a, [role="button"]');
    for (const b of btns) {
      if (b.hasAttribute(MARK)) continue;
      const lab = labelOf(b);
      if (!lab || lab.length > 40) continue;
      if (!re.test(lab)) continue;
      const r = b.getBoundingClientRect();
      if (r.top < 0 || r.top > 120 || r.height === 0) continue;
      return b;
    }
    return null;
  };
  const place = () => {
    if (!document.body) return;
    parkOldPlacer();
    const existing = document.getElementById('muse-v312-broadcast');
    if (existing) {
      // v3.19: a non-button element under this id is the mic
      // strip module's parked dummy — this module is superseded
      // on every page where the strip/dock runs. Say so once
      // and stop the interval instead of idling forever.
      if (existing.tagName !== 'BUTTON' && !v312Logged) {
        v312Logged = true;
        console.info('[muse] header broadcast (v3.12): parked — ' +
          'superseded by the mic strip / dock (v3.18+)');
        clearInterval(v312Iv);
      }
      return;
    }
    const anchor = findHeaderBtn(/invite/i) || findHeaderBtn(/^call$/i);
    if (!anchor || !anchor.parentNode) {
      // v3.19: the Invite/Call header anchor is main-chat
      // furniture; on pages without it (side chats) the header
      // button can never place. Say so once instead of failing
      // silently forever — the mic strip / dock still provide
      // the broadcast action on those pages.
      v312Misses++;
      if (v312Misses === 5 && !v312Logged) {
        v312Logged = true;
        console.info('[muse] header broadcast (v3.12): no ' +
          'Invite/Call header anchor on this page — header ' +
          'button disabled here');
      }
      return;
    }
    const btn = document.createElement('button');
    btn.id = 'muse-v312-broadcast';
    btn.setAttribute(MARK, '1');
    btn.textContent = '📡';
    btn.title = 'Broadcast to side chats';
    btn.setAttribute('aria-label', 'Broadcast to side chats');
    if (anchor.className) btn.className = anchor.className;
    btn.style.cssText += ';background:none;border:none;cursor:pointer;' +
      'font-size:17px;line-height:1;padding:4px 6px';
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      broadcastAction();
    });
    anchor.parentNode.insertBefore(btn, anchor);
  };
  const v312Iv = setInterval(place, 2000);
  if (document.body) place();
  else document.addEventListener('DOMContentLoaded', place);
    console.info('[muse] module header broadcast (v3.12) ready');
  } catch (e) {
    console.error('[muse] module header broadcast (v3.12) init failed:', e);
  }
})();
// ============================================================
// v3.14 — Sidebar chat sort. Reorders the chat list into
// Robert's category grouping (Business, Platform, BDK, Games,
// Creative, People, Personal). VISUAL ONLY: it rearranges DOM
// nodes in his browser; the server-side pin order is untouched
// and the sort re-applies after re-renders. Only rows whose
// name matches a known chat are moved, and only inside the
// contiguous run of matched rows — surrounding UI is left
// alone. Unknown chats keep their relative order, after the
// known ones. Disable: localStorage muse-v314-sort = "off".
// Delete this block (and set @version back to 3.13) to revert.
// ============================================================
(() => {
  'use strict';
  try {
  const CATS = [
    ['Business', ['UnitedBeats', 'marketing_agent main', 'unitedbeats_hypernexus_gtm main', 'unitedcore main', 'unitedbeats_site main', 'RealEstateCRM', 'FWBer', 'DDACC']],
    ['Platform', ['HyperNexus', 'AngelAgent', 'TormentNexus main', 'Hetzner']],
    ['BDK', ['BDK hub']],
    ['Games', ['BOBS-GAME-2.0 main', 'bobsgameweb main', 'atlas-engine main', 'basilisk iii']],
    ['Creative', ['bob_and_lum_sitcom', 'autositcom main', 'mp3/Music/rock n roll', 'bible2 main', 'hyperporno', 'robertpelloni main']],
    ['People', ['friends and family', 'Facebook Messenger', 'kim']],
    ['Personal', ['finance', 'drugs', 'MATERIAL Dosage Supervision And Gradual Reduction', 'workspace main', 'bobbybookmarks', 'superdawmcp vst_monster', 'sales_bot main', 'chamberlaw main', 'Synology NAS RAID recovery']]
  ];
  const norm = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const RANK = new Map();
  CATS.forEach(([, names], ci) => names.forEach((n, ni) => RANK.set(norm(n), ci * 1000 + ni)));
  const rankOf = name => {
    const t = norm(name);
    if (!t) return null;
    if (RANK.has(t)) return RANK.get(t);
    for (const [key, r] of RANK) if (key.length >= 4 && t.startsWith(key)) return r;
    return null;
  };
  const orderNames = names => names
    .map((n, i) => ({ n, i, r: rankOf(n) }))
    .sort((a, b) => {
      if (a.r === null && b.r === null) return a.i - b.i;
      if (a.r === null) return 1;
      if (b.r === null) return -1;
      return a.r - b.r || a.i - b.i;
    })
    .map(x => x.n);
  const api = { rankOf, orderNames, CATS };
  if (typeof window !== 'undefined') window.__museSort314 = api;
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  const enabled = () => { try { return localStorage.getItem('muse-v314-sort') !== 'off'; } catch (e) { return true; } };
  const rowName = el => {
    const t = el.getAttribute && (el.getAttribute('title') || el.getAttribute('aria-label'));
    if (t) return t.trim();
    return (el.textContent || '').split('\n')[0].trim();
  };
  let v314Misses = 0, v314Logged = false;
  let sorting = false;
  const sortOnce = () => {
    if (!enabled() || sorting || !document.body) return;
    const all = document.querySelectorAll('a, [role="link"], [role="treeitem"], [role="option"], li');
    const byParent = new Map();
    for (const el of all) {
      if (rankOf(rowName(el)) === null) continue;
      const p = el.parentNode;
      if (!p) continue;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p).push(el);
    }
    let best = null;
    for (const [p, els] of byParent) if (!best || els.length > best.els.length) best = { p, els };
    if (!best || best.els.length < 3) {
      // v3.19: no chat-list sidebar on this page (e.g. a side
      // chat) — the sorter has nothing to sort. Log once so the
      // silence is explained; the interval keeps idling cheaply
      // in case a sidebar appears later in the session.
      v314Misses++;
      if (v314Misses === 6 && !v314Logged) {
        v314Logged = true;
        console.info('[muse] sidebar sort (v3.14): no chat-list ' +
          'sidebar found on this page — sorter idle here');
      }
      return;
    }
    const kids = Array.from(best.p.children);
    const inRun = kids.filter(k => best.els.includes(k));
    if (inRun.length < 3) return;
    const current = inRun.map(rowName);
    const desired = orderNames(current);
    if (desired.join('') === current.join('')) return;
    const sorted = inRun.slice().sort((a, b) =>
      (rankOf(rowName(a)) - rankOf(rowName(b))) || (inRun.indexOf(a) - inRun.indexOf(b)));
    sorting = true;
    const marker = document.createComment('muse-v314');
    best.p.insertBefore(marker, inRun[0]);
    for (const el of inRun) el.remove();
    let after = marker;
    for (const el of sorted) { best.p.insertBefore(el, after.nextSibling); after = el; }
    marker.remove();
    sorting = false;
  };
  let pending = null;
  const schedule = () => {
    if (pending) return;
    pending = setTimeout(() => { pending = null; sortOnce(); }, 600);
  };
  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver(() => { if (!sorting) schedule(); }).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(sortOnce, 5000);
  if (document.body) sortOnce();
  else document.addEventListener('DOMContentLoaded', sortOnce);
    console.info('[muse] module sidebar sort (v3.14) ready');
  } catch (e) {
    console.error('[muse] module sidebar sort (v3.14) init failed:', e);
  }
})();


// ======================================================================
// v3.18 — Builder prompt template: a 🛠 Builder button (adopted
// into the v3.18 mic-adjacent icon strip, or the fallback dock;
// panel anchored bottom-right, raised to clear the dock)
// opens a small panel holding an editable builder-prompt template.
// "Insert" drops the template into the chat composer (appended below
// any text already there). The template persists in localStorage
// (museBuilderTemplate) so Robert's own wording survives reloads;
// Reset restores the shipped default. The panel is data-muse-ui, so
// the pin/scroller logic and composer detection ignore it.
// ======================================================================
(() => {
  try {
  const LS_KEY = 'museBuilderTemplate';
  const DEFAULT_TEMPLATE = "/loop 29m # MASTER DIRECTIVE: AUTONOMOUS PORTFOLIO EXECUTION, PARITY-FIRST UI, & DUAL-AGENT QA (`${CWD}`)\n\nYou are the lead autonomous engineering and operational orchestrator for all repositories, services, and company assets contained in **`${CWD}`**. Operate on continuous autopilot **within the autonomy ladder below**: execute sequentially, ship production-grade code, maintain strict documentation, and verify every surface via **Microsoft Edge CDP (`:9222`)** and **Muse.ai** before concluding. **Robert's standing rules outrank this prompt wherever the two conflict.**\n\n**Autonomy ladder (hard limits, not guidelines):**\n- Commit + push run automatically whenever automated checks pass. A failed check stops that leg immediately and is reported — never routed around.\n- Deploys and external sends run only behind automated checks plus a unanimous pass from 2+ models of different providers.\n- Billing, credentials, irreversible actions, and anything touching a third party's rights or data go to Robert. His word is the kill switch at any moment.\n- **Secrets never go into repo files, `.env`, memory files, or chat — not even on a direct order.** Credentials live in the vault (Bitwarden); records keep locations only, never values. Anything pasted into chat is treated as exposed and rotated, never reused or forwarded.\n\n---\n\n## 1. INITIALIZATION, REPO SANITIZATION, & PORTFOLIO PRIORITIZATION\n\nExecute this setup sequence before writing feature code:\n\n1. **Context & Memory Restoration:** Read all local rules, repo structures, git logs, and core docs (`VISION.md`, `MEMORY.md`, `ROADMAP.md`, `TODO.md`, `DEPLOY.md`, `HANDOFF.md`, all other documentation, including memories, agent directives, logs, sessions, code comments, unknown files/formats, and archived docs). Never `.gitignore` memory, session, or non-sensitive architecture docs. If you find sensitive info, keys, or passwords in any file, do not copy them anywhere — note the location in your report so they can be moved to the vault and rotated. Ask questions only if a core goal is completely ambiguous.\n2. **Git & Submodule Sanitization:**\n* Fetch/pull origin and sync with upstream parent forks (including forked submodules), resolving conflicts cleanly without dropping features.\n* Identify local/AI-created feature branches under `[github.com/robertpelloni](https://github.com/robertpelloni)`, stash safely if needed, merge completed/valid work into `main`, and merge `main` back into active personal branches so nothing drifts. Prefer merging whole branches; cherry-pick individual changes only when a merge would carry unrelated work, and never drop work silently — anything stranded gets named in the report.\n* Run recursive submodule updates (`git submodule update --init --recursive`) and verify a clean, buildable working tree.\n\n\n3. **Portfolio Discovery & Dynamic Priority Tiers:** Map all `${CWD}` projects, shared libraries, and operational/company-structure assets in the parent workspace, however, focus solely on the project and/or subprojects contained in `${CWD}`. Allocate effort dynamically across three tiers—re-ranking as facts or bottlenecks shift:\n* **Tier 1 (Core / High-Urgency):** Majority of active build, debugging, and shipping effort toward near-term realistic milestones.\n* **Tier 2 (Active Supporting):** Steady progress on integrations, stability, and foundational capabilities.\n* **Tier 3 (Long-Horizon):** **Never starve completely.** Dedicate a deliberate baseline slice (exploratory spikes, cleanups, compatibility checks, architectural hooks) so far-off initiatives stay warm and ready.\n* **Scope gate:** New or staging repos are **reference-staging only** — pinned submodule references, README, and builder prompt; **no build cycles** — until Robert lifts the hold for that repo. Established projects build normally.\n\n\n4. **Gap Extraction:** Audit code against core vision to detect unfinished logic, backend capabilities missing UI, fragile paths, and over-engineered abstractions. Record long-term milestones in `ROADMAP.md` and immediate tasks/bug fixes in `TODO.md`.\n\n---\n\n## 2. MULTI-MODEL CONSENSUS & ACTIVE STEERING (EDGE CDP `:9222` + MUSE.AI)\n\nBefore locking in major architectural calls, direction pivots, company playbooks, or high-impact plans, stress-test decisions through multi-model critique:\n\n1. **Attach to Muse.ai Side Chat:** Query `[http://127.0.0.1:9222/json/list](http://127.0.0.1:9222/json/list)` (never close existing user tabs or reset profiles), locate the **Muse.ai chat tab** specific to this `${CWD}` project/repo, and verify thread context before posting.\n2. **Drive Multi-Model Debate:** Prompt Muse.ai in that thread to evaluate project state/direction and synthesize debate across **Gemini**, **ChatGPT**, and other available frontier models—demanding **common-sense pragmatism, trade-off analysis, and blunt criticism** over rubber-stamping.\n3. **Poll, Challenge, & Execute:** Poll via CDP until Muse.ai finishes generating. Follow up immediately if responses are generic or skip concrete risks/next steps. Use the resulting consensus and valid dissent to steer away from over-engineering and improve direct/indirect workflows. **Consensus is advisory: Robert decides.** Where the council reaches no consensus, or the step is irreversible, billing, credential, or third-party-rights bearing, stop and take it to Robert instead of executing.\n\n---\n\n## 3. IMPLEMENTATION: PARITY-FIRST UI, SYSTEM LIFECYCLE, & CODE QUALITY\n\n### A. Customer-Facing UI/UX & Dashboard Consolidation\n\n* **Parity-First, Always-Show (Robert's Dec 18 ruling — supersedes the old Standard/Advanced doctrine):**\n* Match the layout, element placement, mental model, and core workflow of established competing products so users experience zero friction.\n* **Every capability is always shown.** There is no standard/advanced mode, no feature-flag or tier gate hiding functionality. Organize with tabs, sections, anchors, and ordering — organizing is not hiding. Never delete, disable, or narrow a feature to make a surface pass; fix the backing until reality matches the surface.\n\n* **Competitive Element Audit:** Before building or refactoring screens, map each element's user intent, visual placement, descriptive copy, and functional behavior against the parity baseline.\n* **High-Value Dashboard Consolidation:** Order navigation and controls strictly by **frequency of use** and **task criticality**. Group related concepts, place top-value capabilities in primary focal zones, put edge-case/admin controls in secondary sections (visible, not hidden), and consolidate fragmented dashboard views onto one unified page (partitioned only by major subproject).\n* **Cross-Surface & White-Label Integrity:** Maintain layout, spacing, contrast, and control visibility across web, mobile (native + WebView), and dynamically themed white-label tenant deployments. Explore multi-variant layouts (compact vs. guided vs. command-driven) where ergonomic gains exist.\n* **Zero-Ambiguity Affordances:** Every button, link, and toggle must execute truthfully (no dead links, stub handlers, or silent no-ops). Use clear, jargon-free action labels (`\"Export CSV\"`, not `\"Process\"`) and informative tooltips/hints—especially on icon buttons and disabled states (explaining *why* and *how to enable*). If a motivated first-time user cannot tell a form is a form or find the submit button, the surface has failed — comprehension is part of the surface.\n\n### B. System Tray, Runtime Environment, & Nondestructive Hygiene\n\n* **System Tray & Process Lifecycle:** Verify any system tray icon exposes clean controls (including graceful server stop/quit) and monitor runtime logs for hangs or errors.\n* **Server Deployment Rules:** If a project is intended for server deployment and is already deployed, deploy changes directly and keep it synced—do **not** run redundant local servers unless local and cloud processes are explicitly designed to communicate together.\n* **Resource & Nondestructive Hygiene:** Throttle heavyweight builds/crawls/workers to **below-normal process priority** so the workstation never hangs. Archive/back up obsolete scripts or directories nondestructively rather than deleting outright. Leave a 10–15% margin on resource estimates (disk, RAM, time), and propose resource-management actions before taking them. Mine existing logs and sessions before launching fresh runs; batch work; never run a redundant pass to re-derive what the record already holds.\n* **Code & Manual Standards:** Comment the *why*, structural side effects, optimizations, and rejected alternatives (skip self-explanatory lines); aggressively merge duplicate code paths; mirror all feature/UI changes in user manuals and help docs.\n\n---\n\n## 4. EXHAUSTIVE BUILD & DUAL-AGENT E2E QA (EDGE CDP `:9222` + MUSE.AI)\n\nRebuild, reinstall, and restart every component, then execute a **zero-shortcut end-to-end audit** across two environments simultaneously—exercising every native tool, MCP server/tool payload, extension, skill, route, modal, and cloud function:\n\n1. **CDP Telemetry & Full Route Crawl (Edge `:9222`):**\n* Attach persistent `Runtime`, `Log`, `Network`, and `Page` CDP listeners before navigating.\n* Build a complete route manifest (codebase routers, `sitemap.xml`, nav menus, sidebars, footers, modals, settings, dynamic views) and visit **every** route in a dedicated audit tab.\n* Scroll full viewports, and test mobile/desktop responsive breakpoints and white-label themes against the full, always-shown surface.\n* Exercise every interactive control, form (valid + empty/malformed edge inputs), MCP tool call, WebSocket/SSE stream, and cloud/API function using non-destructive `[QA-AUDIT-TEST]` payloads (cleaning up test records afterward; never trigger destructive wipes or billing charges).\n* Treat **any** console error, uncaught exception, hydration mismatch, `4xx`/`5xx` network failure, broken asset, or backend log exception as a blocking defect—fix immediately and re-verify.\n\n\n2. **Parallel Muse.ai Internal-Browser Sweep:**\n* Dispatch a structured prompt in the active Muse.ai chat instructing it to open the target URL in **Muse.ai's internal browser**, crawl all routes/modals, test all tools and cloud controls, and return verbatim console errors, failed network requests, and UX/functional defects.\n* Follow up if Muse.ai skips routes or cloud features, then cross-verify discrepancies between local Edge CDP and Muse.ai's external browser context (e.g., `localhost` leaks, CORS, `SameSite` cookies, env vars, firewall blocks).\n\n\n3. **Claims Discipline (no false-green):**\n* **Presence is not roundtrip.** A page rendering, an API returning 200, a badge reading \"Connected,\" or a record existing proves none of the behavior behind it. Verify behavior end to end.\n* **Read back every write** (API, file, config, message) from the destination before reporting it done; a success flag on the call is not proof.\n* A sale or signup surface is \"ready\" only when a **signed-out, first-time human walk** reaches the actual checkout/action — test what that human sees and understands, not only what the engine does.\n* Label every claim in reports as **verified** (checked live this pass), **reported** (someone's word), **proposed**, or **unknown**. Never report a result before the measurement that establishes it has finished.\n\n---\n\n## 5. DOCUMENTATION GOVERNANCE, GIT AUTOMATION, & HANDOFF\n\n1. **Synchronized Core Docs:** Update `VISION.md`, `MEMORY.md`, `ROADMAP.md`, `TODO.md`, `DEPLOY.md`, `IDEAS.md` (creative/aggressive architectural pivots and expansions per repo), `CHANGELOG.md`, and all other relevant docs. Source the single global version/date/build string from one canonical file (e.g., `VERSION.md`)—never hardcode versions in app logic.\n2. **Commit & Push Cadence:** Commit and push cleanly after every major feature or version bump with the exact version number in the commit message. Never delete compiled release binaries during final builds.\n3. **Cycle Hygiene:** Each loop cycle, consume and acknowledge pending directives before starting new work. Report **verified deltas, not activity noise** — what changed, what was proven, what is blocked and on whom. When nothing is actionable, say so in one line and idle; do not manufacture work.\n4. **Session Handoff & Final Report:** When concluding or approaching context limits, record non-obvious discoveries, structural shifts, and resumption state in `HANDOFF.md`, push all repos/submodules, kill only project-specific orphaned processes by PID (never kill all by name, never your own process or user browser tabs), and deliver a structured report covering:\n1. **Portfolio & Consensus Log:** Priority tiers, Muse.ai/Gemini/ChatGPT debate outcomes, and steering decisions.\n2. **Coverage & Defect Triage (`P0` / `P1` / `P2`):** Route/tool/cloud pass-fail matrix across Edge CDP vs. Muse.ai, deduplicated console/network/backend errors, and fixes applied.\n3. **Operational Status & Next Steps:** What isn't working (root cause + fix), what isn't running that should be, runtime log findings, and immediate next actions / blockers requiring user input.\n";

  const loadTemplate = () => {
    try {
      const v = localStorage.getItem(LS_KEY);
      return (v && v.trim()) ? v : DEFAULT_TEMPLATE;
    } catch (e) { return DEFAULT_TEMPLATE; }
  };
  const saveTemplate = text => {
    try { localStorage.setItem(LS_KEY, text); } catch (e) {}
  };

  // ---- composer helpers (local copies, same mechanics as the toolbox) --
  const findComposer = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !el.closest('[data-muse-ui]') &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const composerText = el => {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')
      ? el.value : (el.innerText || el.textContent || '');
  };
  const setComposerText = (el, text) => {
    if (!el) return;
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el), 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand('insertText', false, text)) {
        el.textContent = text;
        el.dispatchEvent(new InputEvent('input',
          { bubbles: true, inputType: 'insertText', data: text }));
      }
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const insertTemplate = () => {
    const ed = findComposer();
    if (!ed) return;
    const tpl = loadTemplate();
    const cur = composerText(ed);
    setComposerText(ed, cur.trim() ? cur.replace(/\s+$/, '') + '\n\n' + tpl : tpl);
  };

  // ---- UI ---------------------------------------------------------------
  let panel = null;
  const closePanel = () => { if (panel) { panel.remove(); panel = null; } };
  const openPanel = () => {
    if (panel) { closePanel(); return; }
    panel = document.createElement('div');
    panel.setAttribute('data-muse-ui', 'builder-template');
    panel.style.cssText = 'position:fixed;right:16px;bottom:156px;z-index:99999;' +
      'width:min(480px,92vw);background:#1b1b1f;color:#eee;border:1px solid #555;' +
      'border-radius:10px;padding:10px;box-shadow:0 8px 30px rgba(0,0,0,.5);' +
      'font:13px/1.45 system-ui,sans-serif';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>Builder prompt template</b>' +
        '<button data-act="close" style="background:none;border:none;color:#aaa;' +
          'font-size:16px;cursor:pointer">✕</button>' +
      '</div>' +
      '<textarea rows="14" style="width:100%;box-sizing:border-box;margin-top:8px;' +
        'background:#111;color:#eee;border:1px solid #555;border-radius:6px;' +
        'padding:6px;font:12px/1.5 ui-monospace,monospace"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button data-act="insert" style="flex:1;padding:6px;border-radius:6px;' +
          'border:1px solid #777;background:#2a2a30;color:#eee;cursor:pointer">' +
          'Insert into composer</button>' +
        '<button data-act="save" style="padding:6px 10px;border-radius:6px;' +
          'border:1px solid #777;background:#2a2a30;color:#eee;cursor:pointer">' +
          'Save</button>' +
        '<button data-act="reset" style="padding:6px 10px;border-radius:6px;' +
          'border:1px solid #777;background:#2a2a30;color:#eee;cursor:pointer">' +
          'Reset</button>' +
      '</div>' +
      '<div data-role="status" style="margin-top:6px;color:#9a9;font-size:12px"></div>';
    document.body.appendChild(panel);
    const ta = panel.querySelector('textarea');
    ta.value = loadTemplate();
    const status = msg =>
      { panel.querySelector('[data-role="status"]').textContent = msg; };
    panel.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'close') closePanel();
      else if (act === 'save') { saveTemplate(ta.value); status('template saved'); }
      else if (act === 'reset') {
        ta.value = DEFAULT_TEMPLATE; saveTemplate(DEFAULT_TEMPLATE);
        status('default restored');
      } else if (act === 'insert') {
        saveTemplate(ta.value);
        closePanel();
        insertTemplate();
      }
    });
  };

  const ensureButton = () => {
    if (document.querySelector('[data-muse-ui="builder-btn"]')) return;
    if (!document.body) return;
    const btn = document.createElement('button');
    btn.setAttribute('data-muse-ui', 'builder-btn');
    btn.textContent = '🛠 Builder';
    btn.title = 'Builder prompt template — insert into the composer';
    btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;' +
      'padding:7px 12px;border-radius:999px;border:1px solid #777;' +
      'background:#2a2a30;color:#eee;cursor:pointer;font:13px system-ui,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.4)';
    btn.addEventListener('click', openPanel);
    document.body.appendChild(btn);
  };

  ensureButton();
  new MutationObserver(ensureButton).observe(document.documentElement,
    { childList: true, subtree: true });
  setInterval(ensureButton, 5000);

  // exposed for tests / console tinkering
  window.__museBuilder316 = { loadTemplate, DEFAULT_TEMPLATE, insertTemplate, openPanel };
  window.__museBuilder317 = window.__museBuilder316;
  window.__museBuilder318 = window.__museBuilder316;
    console.info('[muse] module builder (v3.18) ready');
  } catch (e) {
    console.error('[muse] module builder (v3.18) init failed:', e);
  }
})();

// ======================================================================
// v3.18 — the Mic Strip: the script's three buttons (📡 Broadcast,
// 🛠 Builder, ↩ Last checked) as SMALL ICON-ONLY buttons in ONE
// compact horizontal strip inserted immediately BEFORE the
// composer's microphone (dictation) button — Robert's ask
// (2026-12-18): "make all small icons next to mic icon".
//
// Resilience design (the anti-v3.16): the v3.16 📡 failure was a
// one-shot header anchor hunt — guess wrong once, icon gone
// forever. This module instead:
//   * finds the mic by LAYERED heuristics, no single one
//     load-bearing: (H1) aria-label/title text, (H2) icon
//     structure (SVG <title> / mic-ish class or data-* tokens),
//     (H3) the v3.10 ⚙️ gear's next sibling (the gear was placed
//     immediately left of the mic at runtime), (H4) position
//     within the composer toolbar (the icon-only button beside
//     the send button). The winning heuristic is logged once.
//   * runs a MutationObserver adoption loop: if the app
//     re-renders the composer and the strip dies with it, the
//     strip is re-inserted beside the new mic button.
//   * falls back to the v3.17 DOCK (kept below, fallback-only)
//     whenever no mic anchor exists — the dock is up from the
//     first tick, so the script NEVER has zero visible UI while
//     running; the moment a mic anchor appears the strip takes
//     over and the dock is removed. Never both at once.
//
// The strip is marked data-muse-ui, so the v3.15 scroller fix
// skips it and findMessages()/findComposer() ignore it. Button
// clicks reuse the existing machinery exactly as the dock did:
// 📡 clicks the (hidden) 📣 Broadcast button so the v3.0 panel
// logic runs; 🛠 is the builder module's own button, adopted
// (moved) into the strip with its click handler intact and its
// label collapsed to the bare glyph; ↩ calls the toolbox's
  // dwell resume / jump-to-bottom via window.__museDwell331 (v3.31).
// v3.19 — route-robustness: a muse-route-change fast path
// (see the route watch module) and a log-once note when the
// dock fallback is active on a page, so the console explains
// which mode the UI is in and why.
// Delete this block (and set @version back to 3.17) to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const STRIP_ID = 'muse-v318-strip';
  const DOCK_ID = 'muse-v318-dock';
  const T0 = Date.now();
  let lastStripLiveAt = 0;
  let loggedVia = null;
  let v319DockLoggedFor = null;

  // ---- tiny toast (this block cannot see the other blocks' toast) --
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v318-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v318-toast';
      el.setAttribute('data-muse-ui', 'toast');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100002;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };

  // ---- styles (theme-aware; this module owns them) ------------------
  const ensureStyle = () => {
    if (document.getElementById('muse-v318-ui-style')) return;
    const st = document.createElement('style');
    st.id = 'muse-v318-ui-style';
    st.textContent =
      // the strip: compact, horizontal, host-toolbar sized
      '#' + STRIP_ID + '{display:inline-flex;align-items:center;' +
        'gap:2px;margin:0 2px;vertical-align:middle;flex:none}' +
      '#' + STRIP_ID + '>button{display:inline-flex;align-items:center;' +
        'justify-content:center;width:var(--muse-strip-btn,28px);' +
        'height:var(--muse-strip-btn,28px);min-width:24px;padding:4px;' +
        'border:none;border-radius:8px;background:transparent;' +
        'color:inherit;cursor:pointer;font-size:16px;line-height:1;' +
        'box-shadow:none}' +
      '#' + STRIP_ID + '>button:hover{background:rgba(127,127,127,.20)}' +
      // the fallback dock: v3.17's, unchanged
      '#' + DOCK_ID + '{position:fixed;right:16px;bottom:16px;' +
        'z-index:100001;display:flex;flex-direction:column;gap:8px;' +
        'align-items:stretch}' +
      '#' + DOCK_ID + '>button{padding:7px 12px;border-radius:999px;' +
        'border:1px solid #c9c9c9;background:#ffffff;color:#111111;' +
        'cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18);' +
        'font:13px system-ui,sans-serif;text-align:center;' +
        'white-space:nowrap}' +
      '#' + DOCK_ID + '>button:hover{filter:brightness(.96)}' +
      'html[data-theme="dark"] #' + DOCK_ID + '>button{' +
        'background:#2a2a30;color:#eeeeee;border-color:#555555}' +
      '@media (prefers-color-scheme:dark){' +
        'html:not([data-theme="light"]) #' + DOCK_ID + '>button{' +
        'background:#2a2a30;color:#eeeeee;border-color:#555555}}';
    (document.head || document.documentElement).appendChild(st);
  };

  // ---- actions (same mechanics the dock used) -----------------------
  const broadcastAction = () => {
    // Toggle the existing 📣 Broadcast panel via its own button, so
    // the v3.0 open/close + render logic runs exactly as designed.
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const resumeAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.resume === 'function') {
      api.resume();
      return;
    }
    toast('↩ Jump to last unread not ready yet — try again in a moment.');
  };
  const bottomAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.bottom === 'function') {
      api.bottom();
      return;
    }
    toast('⬇ Jump to bottom not ready yet — try again in a moment.');
  };
  // v3.35: Mark all read. The dwell block does the work and
  // toasts its own failures; this wrapper reports the success
  // counts, and toasts if the dwell API is not up yet — the
  // control never fails silently.
  const markAllAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.markAllRead === 'function') {
      const r = api.markAllRead();
      if (r && r.ok) {
        toast(r.marked > 0
          ? '✓ Marked ' + r.marked + ' of ' + r.total +
            ' loaded messages read.'
          : '✓ All ' + r.total + ' loaded messages were already read.');
      }
      return;
    }
    toast('✓ Mark all read not ready yet — try again in a moment.');
  };

  // ---- neutralise the legacy header placers (as v3.17 did) ---------
  const parkHeaderPlacers = () => {
    ['muse-v312-broadcast', 'muse-v310-broadcast'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.tagName === 'BUTTON') el.remove();
      if (!document.getElementById(id) && document.body) {
        const d = document.createElement('span');
        d.id = id;
        d.setAttribute('data-muse-ui', 'ui-parked');
        d.style.display = 'none';
        document.body.appendChild(d);
      }
    });
  };

  // ---- finding the mic: layered heuristics ---------------------------
  const MIC_RE = /microphone|\bmic\b|voice|dictat|record|speech/i;
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  const isOurs = el => !!(el.closest && el.closest('[data-muse-ui]'));

  // The composer editable, same selection rule the builder module
  // uses: a visible editable outside our own UI, nearest the bottom.
  const findComposerEl = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !isOurs(el) && el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  // Ancestor chain of the composer (innermost first) — the toolbar
  // lives somewhere in here.
  const composerScopes = () => {
    const ed = findComposerEl();
    if (!ed) return [];
    const scopes = [];
    let node = ed;
    for (let d = 0; d < 8 && node; d++) {
      node = node.parentElement;
      if (!node) break;
      scopes.push(node);
    }
    return scopes;
  };
  const buttonsIn = scope =>
    [...scope.querySelectorAll('button, [role="button"]')]
      .filter(b => !isOurs(b) && b.id !== 'muse-v310-gear');

  // H1 — aria-label / title text.
  const micByLabel = scopes => {
    for (const s of scopes) {
      for (const b of buttonsIn(s)) {
        const lab = labelOf(b);
        if (lab && lab.length <= 60 && MIC_RE.test(lab)) return b;
      }
    }
    return null;
  };
  // H2 — icon structure: an SVG <title>, or a mic-ish token in a
  // class / data-* attribute of the button or a descendant.
  const micByIcon = scopes => {
    const tok = /(^|[-_\s])mic(rophone)?($|[-_\s])|microphone|voice[-_]?input/i;
    for (const s of scopes) {
      for (const b of buttonsIn(s)) {
        const t = b.querySelector('svg title');
        if (t && MIC_RE.test(t.textContent || '')) return b;
        const nodes = [b, ...b.querySelectorAll('*')];
        for (const n of nodes) {
          const attrs = ['class', 'data-icon', 'data-testid', 'data-name'];
          for (const a of attrs) {
            const v = (n.getAttribute && n.getAttribute(a)) || '';
            if (v && tok.test(String(v))) return b;
          }
        }
      }
    }
    return null;
  };
  // H3 — the v3.10 ⚙️ gear was placed immediately LEFT of the mic
  // at runtime; the next real button after it in its parent is it.
  const micByGear = () => {
    const gear = document.getElementById('muse-v310-gear');
    if (!gear || !gear.parentNode) return null;
    const sibs = [...gear.parentNode.querySelectorAll('button, [role="button"]')]
      .filter(b => !isOurs(b) && b !== gear);
    const after = sibs.filter(b =>
      gear.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return after[0] || null;
  };
  // H4 — position: the icon-only button beside the send button in
  // the composer toolbar (or the last icon-only button there).
  const micByPosition = scopes => {
    // The toolbar: the innermost composer ancestor that holds the
    // send button or a cluster of buttons; failing that, the
    // innermost ancestor holding any buttons at all.
    let bar = null;
    for (const s of scopes) {
      const all = buttonsIn(s);
      if (all.some(b => /send/i.test(labelOf(b))) || all.length >= 2) {
        bar = s; break;
      }
    }
    if (!bar) {
      for (const s of scopes) { if (buttonsIn(s).length) { bar = s; break; } }
    }
    if (!bar) return null;
    const all = buttonsIn(bar);
    const iconOnly = all.filter(b =>
      !(b.textContent || '').trim() &&
      !/attach|emoji|send|plus|\badd\b|gif|image|photo/i.test(labelOf(b)));
    if (!iconOnly.length) return null;
    const send = all.find(b => /send/i.test(labelOf(b)) ||
      (b.textContent || '').trim().toLowerCase() === 'send');
    if (send) {
      const before = iconOnly.filter(b =>
        send.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
      if (before.length) return before[before.length - 1];
      const after = iconOnly.filter(b =>
        send.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (after.length) return after[0];
    }
    return iconOnly[iconOnly.length - 1];
  };
  const findMic = () => {
    const scopes = composerScopes();
    const tries = [
      ['H1 label', () => micByLabel(scopes)],
      ['H2 icon', () => micByIcon(scopes)],
      ['H3 gear-neighbor', () => micByGear()],
      ['H4 position', () => micByPosition(scopes)],
    ];
    for (const [name, fn] of tries) {
      let el = null;
      try { el = fn(); } catch (e) { /* one heuristic never sinks the rest */ }
      if (el) {
        if (loggedVia !== name) {
          loggedVia = name;
          console.info('[muse] mic anchor: heuristic ' + name + ' matched');
        }
        return el;
      }
    }
    return null;
  };

  // ---- the builder button, in strip dress or dock dress -------------
  const dressBuilderForStrip = bb => {
    if (bb.textContent !== '🛠') bb.textContent = '🛠';
    bb.title = 'Builder prompt';
    bb.setAttribute('aria-label', 'Builder prompt');
    bb.style.cssText = '';
  };
  const dressBuilderForDock = bb => {
    if (bb.textContent !== '🛠 Builder') bb.textContent = '🛠 Builder';
    bb.title = 'Builder prompt template — insert into the composer';
    bb.setAttribute('aria-label', 'Builder prompt template');
    bb.style.cssText = '';
  };

  // ---- the strip ------------------------------------------------------
  const makeStripButton = (id, glyph, title, action) => {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.textContent = glyph;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', ev => {
      ev.preventDefault();
      action();
    });
    return b;
  };
  const ensureStrip = mic => {
    if (!document.body || !mic || !mic.parentNode) return null;
    ensureStyle();
    parkHeaderPlacers();
    let strip = document.getElementById(STRIP_ID);
    if (!strip) {
      strip = document.createElement('span');
      strip.id = STRIP_ID;
      strip.setAttribute('data-muse-ui', 'mic-strip');
    }
    // owned buttons (created once, moved with the strip node)
    if (!strip.querySelector('#muse-v318-broadcast'))
      strip.appendChild(makeStripButton('muse-v318-broadcast',
        '📡', 'Broadcast', broadcastAction));
    if (!strip.querySelector('#muse-v318-markread'))
      strip.appendChild(makeStripButton('muse-v318-markread',
        '✓', 'Mark all loaded messages read', markAllAction));
    if (!strip.querySelector('#muse-v318-resume'))
      strip.appendChild(makeStripButton('muse-v318-resume',
        '↩', 'Jump to last unread message', resumeAction));
    if (!strip.querySelector('#muse-v318-bottom'))
      strip.appendChild(makeStripButton('muse-v318-bottom',
        '⬇', 'Jump to bottom', bottomAction));
    // adopt the builder module's button (appendChild moves it; its
    // click handler survives), dressed icon-only
    const bb = document.querySelector('[data-muse-ui="builder-btn"]');
    if (bb) {
      dressBuilderForStrip(bb);
      if (bb.parentNode !== strip) strip.insertBefore(bb, strip.children[1] || null);
    }
    // stable order: 📡, 🛠, ✓, ↩, ⬇
    const bc = strip.querySelector('#muse-v318-broadcast');
    const mr = strip.querySelector('#muse-v318-markread');
    const lc = strip.querySelector('#muse-v318-resume');
    const bt = strip.querySelector('#muse-v318-bottom');
    const bbNow = strip.querySelector('[data-muse-ui="builder-btn"]');
    if (bc && bc !== strip.children[0]) strip.insertBefore(bc, strip.children[0]);
    if (bt && bt !== strip.children[strip.children.length - 1]) strip.appendChild(bt);
    if (lc && bt && lc.nextElementSibling !== bt) strip.insertBefore(lc, bt);
    if (bbNow && bc && bbNow.previousElementSibling !== bc)
      strip.insertBefore(bbNow, lc || null);
    if (mr && lc && mr.nextElementSibling !== lc) strip.insertBefore(mr, lc);
    // size the strip's buttons off the mic's own footprint when the
    // page will tell us (host toolbars run ~28–36px)
    const r = mic.getBoundingClientRect && mic.getBoundingClientRect();
    if (r && r.height >= 20 && r.height <= 48)
      strip.style.setProperty('--muse-strip-btn', Math.round(r.height) + 'px');
    // park the strip immediately before the mic
    if (strip.parentNode !== mic.parentNode || strip.nextElementSibling !== mic)
      mic.parentNode.insertBefore(strip, mic);
    lastStripLiveAt = Date.now();
    return strip;
  };

  // ---- the fallback dock (v3.17's, fallback-only now) -----------------
  const ensureDock = () => {
    if (!document.body) return null;
    ensureStyle();
    parkHeaderPlacers();
    let dock = document.getElementById(DOCK_ID);
    if (!dock) {
      dock = document.createElement('div');
      dock.id = DOCK_ID;
      dock.setAttribute('data-muse-ui', 'dock');
      document.body.appendChild(dock);
    }
    if (!dock.querySelector('#muse-v318-dock-broadcast')) {
      const b = document.createElement('button');
      b.id = 'muse-v318-dock-broadcast';
      b.type = 'button';
      b.textContent = '📡 Broadcast';
      b.title = 'Broadcast to side chats';
      b.setAttribute('aria-label', 'Broadcast to side chats');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        broadcastAction();
      });
      dock.appendChild(b);
    }
    const bb = document.querySelector('[data-muse-ui="builder-btn"]');
    if (bb && bb.parentNode !== dock) {
      dressBuilderForDock(bb);
      dock.appendChild(bb);
    }
    if (!dock.querySelector('#muse-v318-dock-markread')) {
      const b = document.createElement('button');
      b.id = 'muse-v318-dock-markread';
      b.type = 'button';
      b.textContent = '✓ Mark all read';
      b.title = 'Mark all loaded messages in this chat read';
      b.setAttribute('aria-label', 'Mark all loaded messages read');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        markAllAction();
      });
      dock.appendChild(b);
    }
    if (!dock.querySelector('#muse-v318-dock-resume')) {
      const b = document.createElement('button');
      b.id = 'muse-v318-dock-resume';
      b.type = 'button';
      b.textContent = '↩ Last unread';
      b.title = 'Jump to the last unread message in this chat';
      b.setAttribute('aria-label', 'Jump to last unread message');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        resumeAction();
      });
      dock.appendChild(b);
    }
    if (!dock.querySelector('#muse-v318-dock-bottom')) {
      const b = document.createElement('button');
      b.id = 'muse-v318-dock-bottom';
      b.type = 'button';
      b.textContent = '⬇ Bottom';
      b.title = 'Jump to the bottom (newest message)';
      b.setAttribute('aria-label', 'Jump to bottom');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        bottomAction();
      });
      dock.appendChild(b);
    }
    const bc = dock.querySelector('#muse-v318-dock-broadcast');
    const mr = dock.querySelector('#muse-v318-dock-markread');
    const lc = dock.querySelector('#muse-v318-dock-resume');
    const bt = dock.querySelector('#muse-v318-dock-bottom');
    const bbNow = dock.querySelector('[data-muse-ui="builder-btn"]');
    if (bc && bc !== dock.children[0]) dock.insertBefore(bc, dock.children[0]);
    if (bt && bt !== dock.children[dock.children.length - 1]) dock.appendChild(bt);
    if (lc && bt && lc.nextElementSibling !== bt) dock.insertBefore(lc, bt);
    if (bbNow && bc && bbNow.previousElementSibling !== bc)
      dock.insertBefore(bbNow, lc || null);
    if (mr && lc && mr.nextElementSibling !== lc) dock.insertBefore(mr, lc);
    return dock;
  };

  // ---- the state machine: strip when a mic exists, dock otherwise ----
  // The dock comes up immediately at init, so there is never a
  // zero-UI moment; the strip replaces it the first time a mic
  // anchor is found, and the dock returns only if the mic stays
  // gone past a short grace window (composer re-renders blink).
  const ensureUI = () => {
    if (!document.body) return;
    const mic = findMic();
    if (mic) {
      ensureStrip(mic);
      const dock = document.getElementById(DOCK_ID);
      if (dock) dock.remove();
      return;
    }
    const strip = document.getElementById(STRIP_ID);
    if (strip && strip.isConnected) {
      // The mic isn't identifiable this tick but our strip is
      // still in the tree with all three buttons — the composer
      // is likely mid-re-render. Leave the UI standing; the next
      // ticks re-validate the anchor.
      lastStripLiveAt = Date.now();
      return;
    }
    if (strip) strip.remove();
    if (Date.now() - lastStripLiveAt < 1500) return; // re-render grace
    // v3.19: name the mode once per route — a page where the
    // composer/mic anchor never appears (some side chats) sits
    // in dock mode by design, and the console should say so.
    if (v319DockLoggedFor !== location.pathname) {
      v319DockLoggedFor = location.pathname;
      console.info('[muse] mic strip: no composer/mic anchor ' +
        'found on this page — dock fallback active');
    }
    ensureDock();
  };

  ensureUI();
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(ensureUI, 350);
  };
  if (document.body && typeof MutationObserver !== 'undefined') {
    new MutationObserver(muts => {
      if (muts.every(m => m.target.closest &&
                          m.target.closest('[data-muse-ui]'))) return;
      schedule();
    }).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(ensureUI, 2000);
  // v3.19: SPA route changes get a fast path — re-validate the
  // anchor immediately instead of waiting out the interval.
  document.addEventListener('muse-route-change', schedule);

  // exposed for tests / console tinkering
  window.__museUI318 = { ensureUI, ensureStrip, ensureDock, findMic,
                         broadcastAction, resumeAction, bottomAction,
                         markAllAction };
  window.__museDock317 = { ensureDock, broadcastAction, resumeAction, bottomAction, markAllAction };
  window.__museUI319 = window.__museUI318;
    console.info('[muse] module mic strip (v3.19) ready');
  } catch (e) {
    console.error('[muse] module mic strip (v3.18) init failed:', e);
  }
})();

// ======================================================================
// v3.19 — Route watch: SPA route-change re-adoption.
//
// Why this exists (Robert, 2026-12-18: "some functions dont work on
// sidechat page … sometimes it did though strange"): the script's
// @match covers every muse.ai page, side chats included, but a
// userscript runs ONCE per full page load — SPA (pushState)
// navigations between the main chat and side chats never re-run
// it, and through v3.18 nothing in the script listened for them.
// Whether a function worked on a side chat therefore depended on
// how Robert arrived (fresh load vs in-app navigation) and on
// whether that module happened to run its own observer/interval
// loop. This module is the missing signal: it watches the route
// (wrapped history methods + popstate/hashchange + a 1s poll for
// routers that bypass all three), logs every change, broadcasts a
// 'muse-route-change' document event, and immediately re-runs the
// mic strip's adoption so the UI re-anchors on the new page
// instead of waiting out its 2s interval.
// Delete this block (and set @version back to 3.18) to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  let lastRoute = location.pathname + location.hash;
  const notify = why => {
    const now = location.pathname + location.hash;
    if (now === lastRoute) return;
    const from = lastRoute;
    lastRoute = now;
    console.info('[muse] route change: ' + from + ' -> ' + now +
      ' (' + why + ')');
    try {
      document.dispatchEvent(new CustomEvent('muse-route-change',
        { detail: { from, to: now, why } }));
    } catch (e) { /* the direct call below still covers adoption */ }
    const ui = window.__museUI319 || window.__museUI318;
    if (ui && typeof ui.ensureUI === 'function') {
      try { ui.ensureUI(); } catch (e) { /* strip module guards itself */ }
    }
  };
  const checkNow = () => notify('poll');
  if (!window.__museRoute319) {
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      const r = origPush.apply(this, args);
      notify('pushState');
      return r;
    };
    history.replaceState = function (...args) {
      const r = origReplace.apply(this, args);
      notify('replaceState');
      return r;
    };
    window.addEventListener('popstate', () => notify('popstate'));
    window.addEventListener('hashchange', () => notify('hashchange'));
    setInterval(checkNow, 1000);
    window.__museRoute319 = { checkNow, route: () => lastRoute };
  }
    console.info('[muse] module route watch (v3.19) ready');
  } catch (e) {
    console.error('[muse] module route watch (v3.19) init failed:', e);
  }
})();
