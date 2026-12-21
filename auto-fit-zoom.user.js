// ==UserScript==
// @name         Auto-Fit Zoom — fit pages that don't fit themselves
// @version      1.0
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/auto-fit-zoom.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/auto-fit-zoom.user.js
// @description  Personal tool: when a page's content is wider than the window, zoom out just enough to fit it with no horizontal scrollbar; when a page is one fixed narrow layout stranded in a wide window, zoom in (conservatively, capped) to fill the width. Pages that already fit themselves are never touched. A small pill shows the applied percentage while a fit is active; click it to turn fitting off for that page for the rest of the session.
// @match        *://*/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  // Top frame only — zooming subframes is never the right fit.
  if (window.top !== window.self) return;

  const MIN_ZOOM = 0.5;          // never zoom out below 50%
  const MAX_ZOOM = 2.0;          // never zoom in above 200%
  const FILL = 0.98;             // zoom-in target: fill 98% of the width
  const NARROW_MAX_FRACTION = 0.55; // zoom-in only if the layout is <= 55% of the viewport wide
  const MIN_ZOOM_IN = 1.15;      // don't bother zooming in by less than 15%
  const STORE_PREFIX = 'autoFitZoom.disabled:';

  // Storage can throw in blocked-storage profiles; a blocked store just
  // means the disable choice doesn't persist across reloads.
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
  };
  const pageKey = location.origin + location.pathname;
  let disabled = store.get(STORE_PREFIX + pageKey) === '1';

  const root = document.documentElement;
  let appliedZoom = null;  // the zoom WE set (number), or null when we haven't
  let lastSig = null;      // signature of the last full measurement
  let observer = null;
  let debounceTimer = 0;
  let pill = null;
  let pillPct = null;

  function viewportWidth() {
    return root.clientWidth || window.innerWidth || 0;
  }

  function getZoom() {
    return root.style.getPropertyValue('zoom') || '';
  }

  // Measure at natural size: remove our zoom synchronously (nothing paints
  // mid-task, so there is no flicker), run fn, then put our zoom back.
  function withZoomRemoved(fn) {
    if (appliedZoom === null) return fn();
    const prev = getZoom();
    root.style.removeProperty('zoom');
    try { return fn(); } finally { root.style.setProperty('zoom', prev); }
  }

  function contentWidth() {
    const bodyW = (document.body && document.body.scrollWidth) || 0;
    return Math.max(root.scrollWidth || 0, bodyW);
  }

  // The zoom-in case, kept deliberately hard to trigger: the page must be
  // ONE fixed layout — an element capped by a pixel max-width, sitting AT
  // that cap, roughly centered, holding at least 80% of the page's elements
  // and at least half its height. An article column inside a wider page
  // fails the dominance test on purpose: pages that use their width
  // reasonably are left alone.
  function findNarrowWrapper(vw) {
    if (!document.body) return null;
    const all = document.body.querySelectorAll('*');
    const total = all.length;
    if (!total) return null;
    const docH = root.scrollHeight || 0;
    let best = null;
    const limit = Math.min(total, 600);
    for (let i = 0; i < limit; i++) {
      const el = all[i];
      const w = el.offsetWidth || 0;
      if (w < 320 || w > vw * NARROW_MAX_FRACTION) continue;
      const cs = window.getComputedStyle(el);
      if (!cs || cs.display === 'none' || cs.visibility === 'hidden') continue;
      const mw = cs.maxWidth || '';
      if (!/^\d+(\.\d+)?px$/.test(mw)) continue;        // capped in px…
      if (Math.abs(parseFloat(mw) - w) > 1) continue;   // …and sitting at the cap
      const rect = el.getBoundingClientRect();
      if (!rect || rect.width < 320) continue;
      if (Math.abs(rect.left - (vw - rect.right)) > vw * 0.12) continue; // roughly centered
      if (el.querySelectorAll('*').length < total * 0.8) continue;       // page-dominant
      if (docH && rect.height < docH * 0.5) continue;                    // and page-tall
      if (!best || w > best.width) best = { width: w };
    }
    return best;
  }

  function computeFit(vw) {
    const cw = contentWidth();
    if (cw > vw + 1) {
      // Overflow: zoom out just enough that the full width fits.
      const z = Math.floor((vw / cw) * 1000) / 1000;
      return Math.min(Math.max(z, MIN_ZOOM), 1);
    }
    const wrap = findNarrowWrapper(vw);
    if (wrap) {
      const z = Math.floor(((vw / wrap.width) * FILL) * 1000) / 1000;
      const capped = Math.min(Math.max(z, 1), MAX_ZOOM);
      if (capped >= MIN_ZOOM_IN) return capped;
    }
    return null; // the page fits itself — do nothing
  }

  function showIndicator(z) {
    const pct = Math.round(z * 100) + '%';
    if (!pill) {
      pill = document.createElement('div');
      pill.id = 'auto-fit-zoom-pill';
      pill.setAttribute('style',
        'position:fixed;right:12px;bottom:12px;z-index:2147483647;' +
        'background:rgba(20,20,20,.88);color:#fff;font:12px/1.4 system-ui,sans-serif;' +
        'padding:6px 10px;border-radius:999px;cursor:pointer;' +
        'box-shadow:0 2px 8px rgba(0,0,0,.35);');
      pill.title = 'Auto-Fit Zoom is fitting this page. Click to turn it off for this page (this session).';
      pill.addEventListener('click', disable);
      (document.body || root).appendChild(pill);
    }
    if (pillPct !== pct) {
      pill.textContent = '🔍 Auto-fit ' + pct + ' — click to turn off';
      pillPct = pct;
    }
    if (pill.style.display !== 'block') pill.style.display = 'block';
  }

  function hideIndicator() {
    if (pill && pill.style.display !== 'none') pill.style.display = 'none';
  }

  function applyFit(z) {
    const sx = window.scrollX, sy = window.scrollY;
    if (z === null || Math.abs(z - 1) < 0.005) {
      if (appliedZoom !== null) {
        root.style.removeProperty('zoom');
        appliedZoom = null;
      }
      hideIndicator();
    } else {
      if (appliedZoom !== z) {
        root.style.setProperty('zoom', String(z));
        appliedZoom = z;
      }
      showIndicator(z);
    }
    // Never move the scroll position ourselves; undo any shift the
    // browser made as a side effect of the zoom change.
    if (window.scrollX !== sx || window.scrollY !== sy) {
      try { window.scrollTo(sx, sy); } catch (e) { /* ignore */ }
    }
  }

  function measure() {
    if (disabled) return;
    const cur = getZoom();
    // If a root zoom exists that isn't ours, the page manages its own
    // fit — back off and never fight it.
    if (cur && appliedZoom === null) return;
    if (cur && appliedZoom !== null && parseFloat(cur) !== appliedZoom) return;
    const vw = viewportWidth();
    if (!vw) return;
    // Cheap change gate: with our zoom held constant, unchanged viewport
    // and content widths mean the fit cannot have changed either.
    const sig = vw + '|' + root.scrollWidth + '|' + appliedZoom;
    if (sig === lastSig) return;
    lastSig = sig;
    applyFit(withZoomRemoved(() => computeFit(vw)));
  }

  function schedule() {
    if (disabled) return;
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(measure, 400);
  }

  function disable() {
    disabled = true;
    store.set(STORE_PREFIX + pageKey, '1');
    if (appliedZoom !== null) {
      root.style.removeProperty('zoom');
      appliedZoom = null;
    }
    hideIndicator();
    teardown();
  }

  function teardown() {
    window.removeEventListener('resize', schedule);
    if (observer) { observer.disconnect(); observer = null; }
    clearTimeout(debounceTimer);
  }

  function start() {
    if (disabled) return;
    measure();
    window.addEventListener('resize', schedule, { passive: true });
    if (document.readyState !== 'complete') {
      window.addEventListener('load', schedule);
    }
    if (window.MutationObserver && document.body) {
      observer = new MutationObserver(schedule);
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }

  // Small handle for tests and for Robert's own poking in the console.
  window.__autoFitZoom = {
    version: '1.0',
    measure,
    disable,
    applied: () => appliedZoom,
  };

  start();
})();
