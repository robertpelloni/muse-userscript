// ==UserScript==
// @name         Muse — no scroll jump on send
// @version      3.5
// @description  Keeps your reading position when you send, plus: mark messages complete and jump back to the last one, text presets, a side-chat sessions checklist with broadcast, per-chat draft autosave, collapse-above-last-completed, labeled bookmarks, an unread divider, in-conversation search, per-chat scroll-position memory, choice-selector clicks that hold your place, an auto-approve module (toolbox toggle, on by default) that clicks Allow on Muse approval cards — preferring the "Always allow" variant when one is offered — and save-point visualization: the pinned message is highlighted and a tick on a scrollbar rail marks it (click the tick to jump back).
// @match        https://muse.ai/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
(() => {
  // v3.2: the script now declares GM_* grants, so Tampermonkey runs it in
  // a sandbox whose Element prototype is NOT the page's. The prototype
  // overrides below must patch the PAGE realm's Element or the page's own
  // scroll calls would slip past them — use unsafeWindow when present.
  const PageElement =
    (typeof unsafeWindow !== 'undefined' && unsafeWindow.Element) || Element;
  let pin = null; // {el, top, until, hardUntil, anchor, raf, prevAnchor}
  let suppressUntil = 0; // v3.1: yield window after a jump-to-bottom click
  let enabled = localStorage.getItem('museScrollPin') !== 'off';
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
    if (pin.raf) cancelAnimationFrame(pin.raf);
    if (pin.el && pin.el.isConnected)
      pin.el.style.overflowAnchor = pin.prevAnchor || '';
    // v3.5: every release path funnels through here — deliberate scroll
    // gesture, jump-to-bottom, Alt+P toggle, expiry — so the save-point
    // visuals clear here too.
    clearPinHighlight();
    removePinRail();
    pin = null;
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

  const restorePin = () => {
    if (!pin || !pin.el.isConnected) return;
    if (pin.anchor && pin.anchor.el.isConnected) {
      const sr = pin.el.getBoundingClientRect();
      const r = pin.anchor.el.getBoundingClientRect();
      const delta = r.top - sr.top - pin.anchor.offset;
      if (delta !== 0) {
        pin.el.scrollTop += delta;
        pin.top = pin.el.scrollTop; // keep the fallback roughly current
      }
    } else if (pin.el.scrollTop !== pin.top) {
      pin.el.scrollTop = pin.top;
    }
  };

  const pinDisplaced = () => {
    if (!pin || !pin.el.isConnected) return false;
    if (pin.anchor && pin.anchor.el.isConnected) {
      const sr = pin.el.getBoundingClientRect();
      const r = pin.anchor.el.getBoundingClientRect();
      return Math.abs(r.top - sr.top - pin.anchor.offset) > 1;
    }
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
        syncPinHighlight(); // v3.5: no anchor, no highlight
        pin.prevAnchor = el.style.overflowAnchor;
        el.style.overflowAnchor = 'none';
      }
    }
    if (pin.el.isConnected) restorePin();
    updatePinRail(); // v3.5: per-frame, so the tick tracks everything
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
              hardUntil: now + PIN_MAX_MS, raf: 0,
              anchor: captureAnchor(el),
              prevAnchor: el.style.overflowAnchor };
      // Neutralize the browser's own scroll anchoring on the chat scroller
      // while pinned, so it can't shift the position as content streams in.
      el.style.overflowAnchor = 'none';
      pin.raf = requestAnimationFrame(holdFrame);
    } else {
      pin.top = el.scrollTop;
      pin.anchor = captureAnchor(el);
      if (now + PIN_BASE_MS > pin.until) pin.until = now + PIN_BASE_MS;
    }
    // v3.5: (re)point the highlight + rail at the — possibly new —
    // anchor. On a refresh this is what makes the highlight follow a
    // re-anchor.
    syncPinHighlight();
    updatePinRail();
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
    // Blue outline + tint: distinct from the green ✔ bar (an inset
    // box-shadow) and the amber bookmark bar, and outline/background
    // don't fight those box-shadows when a message is both.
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
    let target = pin.top;
    if (pin.anchor && pin.anchor.el.isConnected) {
      const sr = el.getBoundingClientRect();
      const r = pin.anchor.el.getBoundingClientRect();
      target = el.scrollTop + (r.top - sr.top - pin.anchor.offset);
    }
    document.dispatchEvent(new WheelEvent('wheel'));
    unpin(); // no-op if the wheel listener already released it
    el.scrollTop = target;
  };

  document.addEventListener('keydown', e => {
    if (e.altKey && e.key.toLowerCase() === 'p') {
      enabled = !enabled;
      localStorage.setItem('museScrollPin', enabled ? 'on' : 'off');
      if (!enabled) unpin();
      toast('scroll-pin: ' + (enabled ? 'ON' : 'OFF'));
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey &&
        e.target.closest('[contenteditable], textarea')) armPin();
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
    const el = scroller();
    return !!el && el.contains(btn);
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
      return;
    }
    // v3.3: send detection BEFORE the geometric bottom fallback. An
    // absolutely-positioned send button in a composer overlaying the
    // scroller's bottom band could otherwise be misread as the
    // jump-to-bottom control — which unpins AND suppresses the pin for
    // 2.5 s, i.e. clicking send actively caused the jump.
    if (isSendControl(e.target)) { armPin(); return; }
    // v3.4: a click on a choice-selector option submits it as a message
    // — arm the pin like a send. Real user clicks only (isTrusted): the
    // v3.4 auto-approve module clicks approval buttons programmatically
    // inside the scroller, and those clicks must not arm the pin as a
    // side effect. Placed before the geometric bottom fallback for the
    // same reason send detection is (v3.3): an option button near the
    // scroller's bottom band must not be misread as jump-to-bottom.
    if (e.isTrusted && isChoiceControl(e.target)) { armPin(); return; }
    if (isBottomControl(e.target)) {
      unpin();
      suppressUntil = Date.now() + 2500;
      return;
    }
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

  // Any deliberate user scroll gesture releases the pin at once.
  ['wheel', 'touchmove'].forEach(ev =>
    document.addEventListener(ev, () => { unpin(); }, { capture: true, passive: true }));
  document.addEventListener('mousedown', e => {
    if (pin && e.target === pin.el) unpin(); // scrollbar drag
  }, true);

  // Backstop: keep the v2.0 DOM-mutation restore as well. v3.3: DOM
  // changes inside the scroller are post-send activity (the exchange
  // rendering, the reply streaming) and extend the hold — this is what
  // keeps the pin alive until the app's delayed scroll-to-bottom lands.
  new MutationObserver(muts => {
    if (!pin) return;
    if (Date.now() >= pin.until) { unpin(); return; }
    // v3.5: if the app re-rendered and replaced the anchor element,
    // re-find its equivalent by text hash + index and move the
    // highlight (and the anchor) to it; if it can't be re-found, drop
    // the highlight — the pin keeps holding by scrollTop alone.
    if (pin.anchor && !pin.anchor.el.isConnected) {
      const found = findAnchorByKey(pin.anchor);
      pin.anchor = found
        ? { el: found, offset: pin.anchor.offset,
            hash: pin.anchor.hash, index: pin.anchor.index }
        : null;
      syncPinHighlight();
    }
    if (pin.el.isConnected &&
        muts.some(m => pin.el.contains(m.target))) noteActivity();
    restorePin();
  }).observe(document.body, { childList: true, subtree: true });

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
  const saveChats = chats =>
    localStorage.setItem(LS_CHATS, JSON.stringify(chats));
  const loadTpl = () => {
    try { return JSON.parse(localStorage.getItem(LS_TPL) || 'null'); }
    catch (e) { return null; }
  };
  const saveTpl = tpl =>
    localStorage.setItem(LS_TPL, JSON.stringify(tpl));

  // ---- request capture (learn mode) ----------------------------------
  let learning = null; // {token, done}
  const currentChatId = () => {
    const m = location.pathname.match(UUID_RE) ||
              location.href.match(UUID_RE);
    return m ? m[0] : null;
  };

  const considerCapture = (method, url, headers, body) => {
    if (!learning || learning.done) return;
    if (!/^(POST|PUT|PATCH)$/i.test(method || '')) return;
    if (typeof body !== 'string' || !body.includes(learning.token)) return;
    // Find the chat id: prefer the one in the current URL; else any UUID
    // string in the body that differs from token-embedded values.
    let chatId = currentChatId();
    if (!chatId || !body.includes(chatId)) {
      const m = body.match(new RegExp(UUID_RE.source, 'i'));
      chatId = m ? m[0] : chatId;
    }
    let tplBody = body.split(learning.token).join('{{TEXT}}');
    let idInBody = !!(chatId && body.includes(chatId));
    let idInUrl = !!(chatId && url.includes(chatId));
    if (chatId) tplBody = tplBody.split(chatId).join('{{CHAT_ID}}');
    const tplUrl = chatId ? url.split(chatId).join('{{CHAT_ID}}') : url;
    saveTpl({ url: tplUrl, method: method.toUpperCase(), headers,
              body: tplBody, idInBody, idInUrl, learnedAt: Date.now() });
    learning.done = true;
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
  const origFetch = pageWindow.fetch;
  pageWindow.fetch = function (input, init) {
    try {
      if (learning && !learning.done) {
        const method = (init && init.method) ||
          (input && input.method) || 'GET';
        const url = typeof input === 'string' ? input :
          (input && input.url) || '';
        const body = init && typeof init.body === 'string' ? init.body : null;
        let headers = {};
        try {
          const h = (init && init.headers) ||
            (input && input.headers);
          if (h) new Headers(h).forEach((v, k) => { headers[k] = v; });
        } catch (e) { /* headers optional */ }
        if (body) considerCapture(method, url, headers, body);
      }
    } catch (e) { /* capture must never break the page */ }
    return origFetch.apply(this, arguments);
  };

  const origXhrSend = pageWindow.XMLHttpRequest.prototype.send;
  pageWindow.XMLHttpRequest.prototype.send = function (body) {
    try {
      if (learning && !learning.done && typeof body === 'string') {
        considerCapture(this.__bcMethod || 'POST', this.__bcUrl || '',
                        {}, body);
      }
    } catch (e) { /* ignore */ }
    return origXhrSend.apply(this, arguments);
  };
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
    btn.textContent = '📣 Broadcast';
    btn.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:99998;' +
      'background:#222;color:#fff;padding:8px 14px;border-radius:8px;' +
      'font:13px sans-serif;border:1px solid #555;cursor:pointer;opacity:.94';
    document.body.appendChild(btn);

    const panel = document.createElement('div');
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
      if (learning && !learning.done) {
        ui.statusEl.textContent = 'Learning: send this exact message in the ' +
          'open chat now →  ' + learning.token;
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
      learning = { token, done: false };
      renderStatus();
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

  if (document.body) build();
  else document.addEventListener('DOMContentLoaded', build);
})();

// ======================================================================
// v3.2 — Toolbox: mark complete, bookmarks, presets, sessions checklist
// + broadcast, draft autosave, collapse, unread divider, search,
// scroll memory, export/import.
//
// MESSAGE IDENTITY: the v3.1 code never identified message elements (it
// only finds the scroller), and the app exposes no stable per-message id
// this script can rely on. So a message's key is
//   fnv1a(normalized text, first 1200 chars) + ':' + index among messages
// and marks/bookmarks are stored under conversation key -> message key.
// Tradeoff (accepted, per brief): if the app re-renders the same text at
// a different index, or edits a message's text, a mark can detach. The
// first line of each message is stored alongside bookmarks as a sanity
// snippet.
//
// STORAGE: one object in Tampermonkey storage (GM_setValue/GM_getValue,
// key 'museToolboxV1') so Tampermonkey's own sync carries everything;
// localStorage under the same key is the fallback when GM_* is absent.
// ======================================================================
(() => {
  const STORE_KEY = 'museToolboxV1';
  const hasGM = typeof GM_setValue === 'function' &&
                typeof GM_getValue === 'function';
  const storeLoad = () => {
    try {
      const raw = hasGM ? GM_getValue(STORE_KEY, null)
                        : localStorage.getItem(STORE_KEY);
      const obj = raw ? JSON.parse(raw) : null;
      if (obj && typeof obj === 'object') return Object.assign({
        marks: {}, presets: {}, bookmarks: {}, sessions: {},
        drafts: {}, lastSeen: {}, scrollPos: {}, showArchived: false,
        autoApprove: true, aaTotal: 0, aaLog: []
      }, obj);
    } catch (e) { /* fall through to empty store */ }
    return { marks: {}, presets: {}, bookmarks: {}, sessions: {},
             drafts: {}, lastSeen: {}, scrollPos: {}, showArchived: false,
             autoApprove: true, aaTotal: 0, aaLog: [] };
  };
  let store = storeLoad();
  let saveTimer = 0;
  const storeSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        const raw = JSON.stringify(store);
        if (hasGM) GM_setValue(STORE_KEY, raw);
        else localStorage.setItem(STORE_KEY, raw);
      } catch (e) { /* storage full/blocked: features degrade, page fine */ }
    }, 250);
  };

  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const convKey = () => {
    const m = location.pathname.match(UUID_RE);
    return m ? 'chat:' + m[0].toLowerCase() : 'path:' + location.pathname;
  };

  // Same "largest scrollable element" heuristic the pin block uses (that
  // copy is closure-private, so the toolbox keeps its own).
  const scrollerEl = () => {
    let best = null, area = 0;
    document.querySelectorAll('div, main, section').forEach(el => {
      if (el.closest('[data-muse-ui]')) return;
      const s = getComputedStyle(el);
      if ((s.overflowY === 'auto' || s.overflowY === 'scroll') &&
          el.scrollHeight > el.clientHeight + 50) {
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      }
    });
    return best;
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
    '.muse-msg-tools{position:absolute;top:4px;right:6px;z-index:50;' +
      'display:flex;gap:4px;opacity:0;transition:opacity .15s}' +
    '.muse-msg:hover .muse-msg-tools{opacity:1}' +
    '.muse-msg-tools button{background:#222;color:#fff;border:1px solid #555;' +
      'border-radius:6px;width:24px;height:24px;font-size:13px;line-height:1;' +
      'cursor:pointer;padding:0}' +
    '.muse-msg-tools button.on{background:#3d5a2a;border-color:#9ece6a}' +
    '.muse-msg-tools button.on-star{background:#5a4a2a;border-color:#e0af68}' +
    '.muse-done{opacity:.55;box-shadow:inset 3px 0 0 #9ece6a}' +
    '.muse-starred{box-shadow:inset -3px 0 0 #e0af68}' +
    '.muse-done.muse-starred{box-shadow:inset 3px 0 0 #9ece6a,' +
      'inset -3px 0 0 #e0af68}' +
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
    document.dispatchEvent(new WheelEvent('wheel'));
    const s = scrollerEl();
    if (s) {
      const delta = el.getBoundingClientRect().top -
                    s.getBoundingClientRect().top;
      s.scrollTop += delta - 8;
    } else if (el.scrollIntoView) {
      el.scrollIntoView({ block: 'start' });
    }
    el.classList.add('muse-flash');
    setTimeout(() => el.classList.remove('muse-flash'), 1600);
  };

  // ---- marks + bookmarks ---------------------------------------------
  const marksFor = () => (store.marks[convKey()] =
    store.marks[convKey()] || {});
  const starsFor = () => (store.bookmarks[convKey()] =
    store.bookmarks[convKey()] || {});

  const attachTools = el => {
    if (el.querySelector(':scope > [data-muse-ui="tools"]')) return;
    el.classList.add('muse-msg');
    const bar = document.createElement('div');
    bar.className = 'muse-msg-tools';
    bar.setAttribute('data-muse-ui', 'tools');
    const doneBtn = document.createElement('button');
    doneBtn.textContent = '✔';
    doneBtn.title = 'Mark complete (click again to unmark)';
    doneBtn.setAttribute('data-muse-ui', 'done-btn');
    doneBtn.addEventListener('click', e => {
      e.stopPropagation();
      const k = keyOf(el);
      if (!k) return;
      const marks = marksFor();
      if (marks[k]) delete marks[k]; else marks[k] = 1;
      storeSave();
      applyState(el);
      updateCollapseBtn();
    });
    const starBtn = document.createElement('button');
    starBtn.textContent = '★';
    starBtn.title = 'Bookmark this message';
    starBtn.setAttribute('data-muse-ui', 'star-btn');
    starBtn.addEventListener('click', e => {
      e.stopPropagation();
      const k = keyOf(el);
      if (!k) return;
      const stars = starsFor();
      if (stars[k]) {
        delete stars[k];
      } else {
        const label = window.prompt(
          'Bookmark label (optional — blank uses the first words):', '');
        if (label === null) return; // cancelled: do not star
        stars[k] = {
          label: (label || '').trim(),
          snippet: cleanText(el).slice(0, 80)
        };
      }
      storeSave();
      applyState(el);
      renderBookmarks();
    });
    bar.appendChild(doneBtn);
    bar.appendChild(starBtn);
    el.appendChild(bar);
  };

  const applyState = el => {
    const k = keyOf(el);
    if (!k) return;
    const done = !!marksFor()[k];
    const starred = !!starsFor()[k];
    el.classList.toggle('muse-done', done);
    el.classList.toggle('muse-starred', starred);
    const db = el.querySelector(':scope > [data-muse-ui="tools"] ' +
                                '[data-muse-ui="done-btn"]');
    if (db) db.classList.toggle('on', done);
    const sb = el.querySelector(':scope > [data-muse-ui="tools"] ' +
                                '[data-muse-ui="star-btn"]');
    if (sb) sb.classList.toggle('on-star', starred);
  };

  const lastMarkedEl = () => {
    const marks = marksFor();
    const msgs = findMessages();
    let found = null;
    msgs.forEach(el => { if (marks[keyOf(el) || '']) found = el; });
    return found;
  };
  const jumpToLastMarked = () => {
    const el = lastMarkedEl();
    if (!el) { toast('no completed message in this chat yet'); return; }
    jumpToEl(el);
  };

  // ---- collapse everything above the last completed message ---------
  let collapseBtn = null;
  const updateCollapseBtn = () => {
    if (collapseBtn) collapseBtn.disabled = !lastMarkedEl();
  };
  const collapseAbove = () => {
    const target = lastMarkedEl();
    if (!target) { toast('mark a message complete first'); return; }
    expandAbove(); // clear any previous collapse before re-collapsing
    const msgs = findMessages();
    const idx = msgs.indexOf(target);
    if (idx <= 0) { toast('nothing above the last completed message'); return; }
    let n = 0;
    for (let i = 0; i < idx; i++) {
      msgs[i].dataset.museDisplay = msgs[i].style.display || '';
      msgs[i].style.display = 'none';
      msgs[i].dataset.museHidden = '1';
      n++;
    }
    const bar = document.createElement('div');
    bar.setAttribute('data-muse-ui', 'collapse-bar');
    bar.textContent = '▸ ' + n + ' messages above your last ✔ — expand';
    bar.style.cssText = 'padding:8px 12px;margin:6px 0;cursor:pointer;' +
      'background:#2a2a2e;color:#eee;border:1px solid #555;' +
      'border-radius:8px;font:13px sans-serif;text-align:center';
    bar.addEventListener('click', expandAbove);
    target.parentElement.insertBefore(bar, target);
  };
  const expandAbove = () => {
    document.querySelectorAll('[data-muse-hidden="1"]').forEach(el => {
      el.style.display = el.dataset.museDisplay || '';
      delete el.dataset.museHidden;
      delete el.dataset.museDisplay;
    });
    document.querySelectorAll('[data-muse-ui="collapse-bar"]')
      .forEach(el => el.remove());
  };

  // ---- unread divider --------------------------------------------------
  // "Seen" definition (honest scope): a message counts as seen when its
  // element actually intersects the chat scroller's viewport while the
  // browser tab is visible. If the app virtualizes the list, messages
  // that were never rendered cannot be judged seen or unseen.
  let seenObserver = null;
  let dividerPlacedFor = null;
  const noteSeen = el => {
    const k = keyOf(el);
    if (!k) return;
    const msgs = findMessages();
    const idx = msgs.indexOf(el);
    if (idx < 0) return;
    const cur = store.lastSeen[convKey()];
    const curIdx = cur ? msgs.findIndex(m => keyOf(m) === cur) : -1;
    if (idx >= curIdx) { store.lastSeen[convKey()] = k; storeSave(); }
  };
  const watchSeen = msgs => {
    const s = scrollerEl();
    if (!s) return;
    if (seenObserver) seenObserver.disconnect();
    seenObserver = new IntersectionObserver(entries => {
      if (document.visibilityState !== 'visible') return;
      entries.forEach(en => { if (en.isIntersecting) noteSeen(en.target); });
    }, { root: s, threshold: 0.4 });
    msgs.forEach(el => seenObserver.observe(el));
  };
  const placeDivider = () => {
    const ck = convKey();
    if (dividerPlacedFor === ck) return;
    const last = store.lastSeen[ck];
    if (!last) { dividerPlacedFor = ck; return; } // first visit: no divider
    const msgs = findMessages();
    const idx = msgs.findIndex(m => keyOf(m) === last);
    if (idx < 0) return; // anchor not rendered (virtualized): retry later
    dividerPlacedFor = ck;
    if (idx >= msgs.length - 1) return; // nothing unseen after it
    if (document.querySelector('[data-muse-ui="divider"]')) return;
    const div = document.createElement('div');
    div.setAttribute('data-muse-ui', 'divider');
    div.textContent = '— new since you last looked —';
    div.style.cssText = 'padding:6px 12px;margin:8px 0;color:#e0af68;' +
      'border-top:1px dashed #e0af68;font:12px sans-serif;text-align:center';
    const first = msgs[idx + 1];
    first.parentElement.insertBefore(div, first);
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
    if (!composerText(ed).trim()) setComposerText(ed, draft);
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

  // ---- scroll-position memory (per conversation) -----------------------
  let userScrolled = false;
  ['wheel', 'touchmove'].forEach(ev =>
    document.addEventListener(ev, () => { userScrolled = true; },
      { capture: true, passive: true }));
  let scrollSaveTimer = 0;
  document.addEventListener('scroll', e => {
    const s = scrollerEl();
    if (!s || e.target !== s) return;
    clearTimeout(scrollSaveTimer);
    scrollSaveTimer = setTimeout(() => {
      const msgs = findMessages();
      const sr = s.getBoundingClientRect();
      for (const el of msgs) {
        const r = el.getBoundingClientRect();
        if (r.bottom > sr.top + 4) {
          const k = keyOf(el);
          if (k) {
            store.scrollPos[convKey()] = { key: k, offset: r.top - sr.top };
            storeSave();
          }
          break;
        }
      }
    }, 500);
  }, true);
  // Restore once per conversation visit, and only if the user has not
  // already scrolled on their own since arriving.
  let scrollRestoredFor = null;
  const maybeRestoreScroll = () => {
    const ck = convKey();
    if (scrollRestoredFor === ck || userScrolled) return;
    const saved = store.scrollPos[ck];
    if (!saved) { scrollRestoredFor = ck; return; }
    const s = scrollerEl();
    if (!s) return;
    const msgs = findMessages();
    const el = msgs.find(m => keyOf(m) === saved.key);
    if (!el) return; // anchor not rendered yet: init loop retries
    scrollRestoredFor = ck;
    const delta = el.getBoundingClientRect().top -
                  s.getBoundingClientRect().top;
    s.scrollTop += delta - (saved.offset || 0);
  };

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
    storeSave();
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
    app: 'muse-userscript', version: 1,
    marks: store.marks, presets: store.presets,
    bookmarks: store.bookmarks, sessions: store.sessions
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
      'Paste a muse-userscript export JSON (marks, presets, bookmarks ' +
      'and session checks merge in):', '');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      const mergeNested = (dst, src) => {
        if (!src) return;
        Object.keys(src).forEach(k => {
          dst[k] = Object.assign({}, dst[k], src[k]);
        });
      };
      mergeNested(store.marks, data.marks);
      mergeNested(store.bookmarks, data.bookmarks);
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
      storeSave();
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
  const renderBookmarks = () => {
    if (!ui.bmList) return;
    const stars = starsFor();
    const msgs = findMessages();
    ui.bmList.innerHTML = '';
    const keys = Object.keys(stars);
    if (!keys.length) {
      ui.bmList.innerHTML =
        '<div style="opacity:.65">No bookmarks in this chat yet — ' +
        'hover a message and click ★.</div>';
      return;
    }
    keys.forEach(k => {
      const row = document.createElement('div');
      row.style.cssText = 'padding:2px 0;cursor:pointer';
      row.textContent = '★ ' + (stars[k].label || stars[k].snippet || k);
      row.addEventListener('click', () => {
        const el = msgs.find(m => keyOf(m) === k);
        if (el) jumpToEl(el);
        else toast('that message is not loaded right now');
      });
      ui.bmList.appendChild(row);
    });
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
        '<button data-muse-ui="jump">Jump to last ✔</button>' +
        '<button data-muse-ui="collapse">Collapse above last ✔</button>' +
      '</div>' +
      '<div style="margin:8px 0"><b>Search this chat</b> ' +
        '<span style="opacity:.6">(loaded messages only)</span><br>' +
        '<input data-muse-ui="search" type="text" placeholder="Find text…" ' +
          'style="width:62%;box-sizing:border-box;background:#111;' +
          'color:#eee;border:1px solid #555;border-radius:6px;' +
          'padding:5px;margin-top:4px">' +
        ' <button data-muse-ui="prev">↑ Prev</button>' +
        ' <button data-muse-ui="next">↓ Next</button>' +
        ' <span data-muse-ui="search-count"></span></div>' +
      '<div style="margin:8px 0"><b>Bookmarks</b>' +
        '<div data-muse-ui="bm-list"></div></div>' +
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
      '<div style="margin:8px 0;display:flex;gap:6px">' +
        '<button data-muse-ui="export">Export</button>' +
        '<button data-muse-ui="import">Import</button></div>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.presetSel = panel.querySelector('[data-muse-ui="preset-sel"]');
    ui.bmList = panel.querySelector('[data-muse-ui="bm-list"]');
    ui.sessList = panel.querySelector('[data-muse-ui="sess-list"]');
    collapseBtn = panel.querySelector('[data-muse-ui="collapse"]');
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
        const tgl = panel.querySelector('[data-muse-ui="show-arch"]');
        if (tgl) tgl.checked = !!store.showArchived;
      }
    });
    panel.querySelector('[data-muse-ui="close"]')
      .addEventListener('click', () => { panel.style.display = 'none'; });
    panel.querySelector('[data-muse-ui="jump"]')
      .addEventListener('click', jumpToLastMarked);
    collapseBtn.addEventListener('click', collapseAbove);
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
    panel.querySelector('[data-muse-ui="export"]')
      .addEventListener('click', doExport);
    panel.querySelector('[data-muse-ui="import"]')
      .addEventListener('click', doImport);
  };

  // ---- auto-approve (v3.4) ---------------------------------------------
  // Watches for Muse's permission/approval cards and clicks Allow for
  // Robert — the "Always allow / Always approve" variant when the card
  // offers one, else the plain Allow/Approve button (his words:
  // "'always approve' if available"). Behaviour modelled on the vendored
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

  let aaSession = 0; // approvals this page session (the panel counter)
  const aaClickedBtns = new WeakSet(); // a button is never clicked twice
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
  const aaButtons = scope => {
    let always = null, once = null;
    scope.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (!aaClickable(b) || b.closest('[data-muse-ui]')) return;
      const role = aaClassify(b);
      if (role === 'always' && !always) always = b;
      else if (role === 'once' && !once) once = b;
    });
    return always || once ? { always, once } : null;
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

  const aaScan = () => {
    if (store.autoApprove === false || !document.body) return;
    for (const card of aaCards()) {
      if (Date.now() < (aaCardCool.get(card) || 0)) continue;
      if (AA_PURCHASE_RE.test(aaLabelOf(card))) continue;
      const pick = aaButtons(card);
      if (!pick) continue;
      const target = pick.always || pick.once; // "always" if available
      if (!target || aaClickedBtns.has(target)) continue;
      aaCardCool.set(card, Date.now() + AA_SETTLE_MS + AA_COOLDOWN_MS);
      const label = aaLabelOf(target);
      setTimeout(() => aaClick(target, label), AA_SETTLE_MS);
    }
  };

  let aaTimer = 0;
  const aaSchedule = () => {
    clearTimeout(aaTimer);
    aaTimer = setTimeout(aaScan, 350);
  };
  if (document.body) {
    new MutationObserver(muts => {
      // Ignore mutations caused by our own injected UI.
      if (muts.every(m => m.target.closest &&
                          m.target.closest('[data-muse-ui]'))) return;
      aaSchedule();
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(aaScan, 2000);
    aaSchedule();
  }

  // ---- refresh + conversation tracking -----------------------------------
  const refresh = () => {
    const msgs = findMessages();
    msgs.forEach((el, i) => {
      if (!el.dataset.museKey) el.dataset.museKey = msgKey(el, i);
      attachTools(el);
      applyState(el);
    });
    watchSeen(msgs);
    renderBookmarks();
    updateCollapseBtn();
  };

  let currentConv = convKey();
  const onConvMaybeChanged = () => {
    const ck = convKey();
    if (ck !== currentConv) {
      currentConv = ck;
      dividerPlacedFor = null;
      draftRestoredFor = null;
      scrollRestoredFor = null;
      userScrolled = false;
      document.querySelectorAll('[data-muse-ui="divider"]')
        .forEach(el => el.remove());
      expandAbove();
    }
    refresh();
    placeDivider();
    maybeRestoreDraft();
    maybeRestoreScroll();
  };

  let refreshTimer = 0;
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(onConvMaybeChanged, 400);
  };
  new MutationObserver(muts => {
    // Ignore mutations caused by our own injected UI.
    if (muts.every(m => m.target.closest &&
                        m.target.closest('[data-muse-ui]'))) return;
    scheduleRefresh();
  }).observe(document.body, { childList: true, subtree: true });
  setInterval(onConvMaybeChanged, 1500);

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('✔ Jump to last completed', jumpToLastMarked);
    GM_registerMenuCommand('💾 Save preset from composer', savePreset);
    GM_registerMenuCommand('📤 Export marks/presets/bookmarks', doExport);
    GM_registerMenuCommand('📥 Import marks/presets/bookmarks', doImport);
    GM_registerMenuCommand('🤖 Toggle auto-approve', () => {
      store.autoApprove = store.autoApprove === false;
      storeSave();
      renderAa();
      toast('auto-approve: ' + (store.autoApprove ? 'ON' : 'OFF'));
    });
  }

  if (document.body) buildPanel();
  else document.addEventListener('DOMContentLoaded', buildPanel);
  onConvMaybeChanged();
})();
