// ==UserScript==
// @name         Muse Reader — cloud TTS page reader
// @version      1.2
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-reader.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-reader.user.js
// @description  Reads the page's main content aloud with a cloud text-to-speech voice (OpenAI or ElevenLabs), highlighting each sentence and keeping it centered as it reads. Click any highlighted sentence to start reading from there. Lives as one small 🔊 icon beside the composer mic — the panel opens only when you click it.
// @match        https://muse.ai/*
// @exclude      https://docs.google.com/*
// @exclude      https://sheets.google.com/*
// @exclude      https://slides.google.com/*
// @exclude      https://drive.google.com/*
// @exclude      https://*.office.com/*
// @exclude      https://*.officeapps.live.com/*
// @exclude      https://*.sharepoint.com/*
// @exclude      https://*.notion.so/*
// @exclude      https://*.notion.site/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      api.openai.com
// @connect      api.elevenlabs.io
// @connect      generativelanguage.googleapis.com
// ==/UserScript==
(() => {
  'use strict';

  // ---------------------------------------------------------------------------
  // Muse Reader v1.2
  //
  // v1.2 (Dec 20, 2026): ICON, NOT A PANEL. v1.1's 312px control panel sat
  // fixed at bottom-right from the moment the page loaded, on top of the
  // app's own bottom-right controls (and the sibling scroll script's 🧰
  // Tools button/panel, which live in the same corner) — Robert's report:
  // "muse reader is covering all controls, please inject as icon next to
  // others." Now the Reader's entire at-rest presence is ONE small 🔊
  // button injected inline into the sibling script's mic strip
  // (#muse-v318-strip, beside 📡 🛠 ↩ ⬇ in the composer toolbar), or —
  // fallbacks, in order — its dock, a strip of its own placed before the
  // mic via the sibling's exposed findMic(), or a lone fixed icon. The
  // panel starts hidden and opens only from the icon; it closes from the
  // icon again, its ✕ button, an outside click, or Esc. A keeper
  // (MutationObserver + 2 s interval + muse-route-change, the sibling's
  // own cadence) re-seats the icon if the SPA re-renders it away.
  //
  // v1.1 (Dec 20, 2026): SCOPED TO muse.ai. v1.0 matched *://*/* — every
  // page in the browser — and its sentence highlighting splits text nodes
  // and wraps them in spans inside the page DOM. On an open document
  // editor (Google Docs, Office web, Notion…) that mutation corrupts the
  // editor's own document model; Robert's report: "userscript
  // highlighting does terrible stuff to open documents." Defenses now:
  // @match is https://muse.ai/* only; @exclude lines name the major
  // document editors as a second wall in case the match is ever
  // re-broadened; a runtime host check below refuses to run anywhere
  // else regardless of metadata; and extraction never wraps text inside
  // a contenteditable subtree (which also keeps the Muse composer
  // itself out of the highlighter's reach).
  //
  // Design notes (v1.0):
  // - SEPARATE script from muse-no-scroll-jump.user.js; they share only the
  //   house conventions (IIFE, guarded storage, controls that always report
  //   their outcome). Nothing here touches the other script's state.
  // - API keys live ONLY in Tampermonkey storage (GM_setValue). They are typed
  //   into this script's own panel by the user, never shipped in the file.
  // - Highlighting is sentence-level. Per-word boundary highlighting is not
  //   attempted: cloud TTS returns a single audio file per sentence, so the
  //   sentence is the finest honest unit. The current sentence gets a
  //   background + outline (neither affects layout); the span inherits the
  //   page's font.
  // - Speed: OpenAI takes a `speed` parameter in the API call. The ElevenLabs
  //   and Gemini request bodies have no portable speed field, so for those
  //   providers the speed slider drives audio.playbackRate instead
  //   (preservesPitch stays on, which is the browser default for <audio>).
  // - Gemini returns raw 16-bit mono PCM (base64), not a container format;
  //   the script wraps it in a WAV header (sample rate parsed from the
  //   response mimeType) before handing it to the <audio> element.
  // ---------------------------------------------------------------------------

  if (window.top !== window.self) return; // top frame only

  // v1.1: hard runtime scope guard. The @match metadata is the first
  // wall; this is the second. Even if the match patterns are ever
  // loosened again, the Reader does nothing at all off muse.ai — its
  // highlighting mutates page DOM (splitText + span wrapping), which
  // must never reach a document editor or any other site.
  if (location.hostname !== 'muse.ai') return;

  const PANEL_ID = 'muse-reader-panel';
  const ICON_ID = 'muse-reader-icon';   // v1.2: the Reader's only at-rest UI
  const RSTRIP_ID = 'muse-reader-strip'; // v1.2: own strip, used only when the sibling's is absent
  if (document.getElementById(PANEL_ID)) return; // already injected

  // --- guarded GM storage (storage access can throw in hardened profiles) ---
  const storeGet = (k, dflt) => {
    try {
      const v = GM_getValue(k, dflt);
      return v === undefined || v === null ? dflt : v;
    } catch (e) { return dflt; }
  };
  const storeSet = (k, v) => {
    try { GM_setValue(k, v); } catch (e) { /* non-fatal: setting won't persist */ }
  };

  // --- provider catalog -------------------------------------------------------
  const OPENAI_VOICES = ['alloy', 'ash', 'ballad', 'coral', 'echo', 'fable',
    'nova', 'onyx', 'sage', 'shimmer', 'verse'];
  const PROVIDERS = {
    openai: {
      label: 'OpenAI',
      models: ['tts-1', 'tts-1-hd', 'gpt-4o-mini-tts'],
      // USD per 1M characters, shown in the panel as a rough estimate only.
      ratePerMillion: { 'tts-1': 15, 'tts-1-hd': 30, 'gpt-4o-mini-tts': 15 },
    },
    elevenlabs: {
      label: 'ElevenLabs',
      models: ['eleven_multilingual_v2', 'eleven_turbo_v2_5', 'eleven_flash_v2_5'],
      ratePerMillion: null, // plan-dependent; panel shows characters only
    },
    gemini: {
      label: 'Google Gemini',
      models: ['gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts'],
      ratePerMillion: null, // token-billed; panel shows characters only
    },
  };
  // Gemini prebuilt voice names offered in the panel's datalist. The field is
  // free-text, so any other prebuilt voice name can be typed directly.
  const GEMINI_VOICES = ['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr', 'Aoede', 'Orus', 'Umbriel'];
  // ElevenLabs premade default voices (public defaults, stable for years).
  // The field is free-text: any voice ID from the user's own library works.
  const ELEVEN_PRESETS = [
    ['Rachel', '21m00Tcm4TlvDq8ikWAM'],
    ['Adam', 'pNInz6obpgDQGcFmaJgB'],
    ['Bella', 'EXAVITQu4vr4xnSDxMaL'],
    ['Antoni', 'ErXwobaYiN019PkySvjV'],
    ['Elli', 'MF3mGyEYCl7XYWbV9V6O'],
    ['Josh', 'TxGEqnHWrfWFTfGW9XjX'],
  ];

  // --- settings (persisted via GM_setValue) -----------------------------------
  const S = {
    provider: storeGet('mr_provider', 'openai'),
    model: {
      openai: storeGet('mr_model_openai', 'tts-1'),
      elevenlabs: storeGet('mr_model_elevenlabs', 'eleven_turbo_v2_5'),
      gemini: storeGet('mr_model_gemini', 'gemini-2.5-flash-preview-tts'),
    },
    voice: {
      openai: storeGet('mr_voice_openai', 'nova'),
      elevenlabs: storeGet('mr_voice_elevenlabs', ELEVEN_PRESETS[0][1]),
      gemini: storeGet('mr_voice_gemini', 'Kore'),
    },
    speed: parseFloat(storeGet('mr_speed', '1')) || 1,
    keys: {
      openai: storeGet('mr_key_openai', ''),
      elevenlabs: storeGet('mr_key_elevenlabs', ''),
      gemini: storeGet('mr_key_gemini', ''),
    },
    follow: storeGet('mr_follow', '1') === '1',
  };
  if (!PROVIDERS[S.provider]) S.provider = 'openai';

  // --- runtime state ------------------------------------------------------------
  const R = {
    sentences: [],        // {text, el, block, isBlock}
    idx: -1,              // current sentence index
    status: 'idle',       // idle | loading | playing | paused
    audio: new Audio(),
    cache: new Map(),     // sentence idx -> Promise<objectURL>
    urls: new Map(),      // sentence idx -> objectURL (for revocation)
    seq: 0,               // play-generation token; stale async work checks it
    extracted: false,
    followSuspended: false, // user scrolled away by hand; auto-scroll pauses
    pendingPause: false,    // pause pressed while a fetch was in flight
  };
  R.audio.preload = 'auto';

  // --- injected styles ----------------------------------------------------------
  const style = document.createElement('style');
  style.textContent = `
    .muse-reader-sentence { background: rgba(255, 213, 79, 0.28); border-radius: 2px; cursor: pointer; }
    .muse-reader-sentence.muse-reader-current { background: rgba(255, 170, 0, 0.62); outline: 1px solid rgba(180, 110, 0, 0.85); }
    .muse-reader-block-current { outline: 2px dashed rgba(255, 170, 0, 0.9) !important; outline-offset: 3px; }
    #${PANEL_ID} { position: fixed; right: 16px; bottom: 16px; width: 312px; z-index: 2147483000;
      display: none;
      background: #14181f; color: #e8eaed; border: 1px solid #2c333f; border-radius: 12px;
      box-shadow: 0 8px 30px rgba(0,0,0,0.45); font: 13px/1.45 system-ui, "Segoe UI", sans-serif; }
    #${PANEL_ID}.mr-open { display: block; }
    #${PANEL_ID} * { box-sizing: border-box; }
    #${PANEL_ID} .mr-head { display: flex; align-items: center; justify-content: space-between;
      padding: 8px 12px; border-bottom: 1px solid #2c333f; user-select: none; }
    #${PANEL_ID} .mr-title { font-weight: 600; }
    #${PANEL_ID} .mr-close { flex: none; line-height: 1; padding: 3px 8px; }
    #${PANEL_ID} .mr-body { padding: 10px 12px 12px; }
    /* v1.2: the icon — the Reader's entire at-rest presence. In the sibling's
       mic strip (or the Reader's own strip) it mirrors the strip-button
       dress; in the sibling's dock the dock's own pill rule dresses it;
       .mr-fixed is the last-resort lone fixed icon. */
    #${RSTRIP_ID} { display: inline-flex; align-items: center; gap: 2px; margin: 0 2px;
      vertical-align: middle; flex: none; }
    #${ICON_ID} { display: inline-flex; align-items: center; justify-content: center;
      width: var(--muse-strip-btn, 32px); height: var(--muse-strip-btn, 32px);
      min-width: 24px; padding: 4px; border: none; border-radius: 8px;
      background: transparent; color: inherit; cursor: pointer; font-size: 16px;
      line-height: 1; box-shadow: none; }
    #${ICON_ID}:hover { background: rgba(127,127,127,0.20); }
    #${ICON_ID}.mr-open { background: rgba(127,127,127,0.30); }
    #${ICON_ID}.mr-fixed { position: fixed; right: 16px; bottom: 16px; z-index: 2147483000;
      width: 40px; height: 40px; border-radius: 999px; background: #232a35;
      border: 1px solid #39414f; box-shadow: 0 4px 16px rgba(0,0,0,0.35); }
    #${PANEL_ID} .mr-row { display: flex; align-items: center; gap: 8px; margin: 6px 0; }
    #${PANEL_ID} .mr-row label { flex: 0 0 92px; color: #aeb6c2; }
    #${PANEL_ID} select, #${PANEL_ID} input[type="text"], #${PANEL_ID} input[type="password"] {
      flex: 1; min-width: 0; background: #0d1015; color: #e8eaed; border: 1px solid #39414f;
      border-radius: 6px; padding: 4px 6px; font: inherit; }
    #${PANEL_ID} input[type="range"] { flex: 1; }
    #${PANEL_ID} button { background: #232a35; color: #e8eaed; border: 1px solid #39414f;
      border-radius: 6px; padding: 4px 9px; font: inherit; cursor: pointer; }
    #${PANEL_ID} button:hover { background: #2d3644; }
    #${PANEL_ID} button:disabled { opacity: 0.5; cursor: default; }
    #${PANEL_ID} .mr-transport { display: flex; gap: 6px; margin: 10px 0 4px; }
    #${PANEL_ID} .mr-transport button { flex: 1; }
    #${PANEL_ID} #mr-play { flex: 2.2; font-weight: 600; }
    #${PANEL_ID} .mr-meta { display: flex; justify-content: space-between; color: #aeb6c2; margin-top: 8px; }
    #${PANEL_ID} .mr-cost { color: #8b94a1; font-size: 12px; margin-top: 2px; }
    #${PANEL_ID} .mr-status { margin-top: 8px; padding: 6px 8px; border-radius: 6px; background: #0d1015;
      border: 1px solid #2c333f; min-height: 30px; word-wrap: break-word; }
    #${PANEL_ID} .mr-status.mr-ok { border-color: #2e7d46; color: #9fd8ae; }
    #${PANEL_ID} .mr-status.mr-error { border-color: #a33; color: #f2a9a9; }
    @media print { #${PANEL_ID}, #${ICON_ID} { display: none; } }
  `;
  document.documentElement.appendChild(style);

  // --- panel --------------------------------------------------------------------
  const panel = document.createElement('div');
  panel.id = PANEL_ID;
  panel.setAttribute('data-muse-ui', 'reader-panel');
  panel.innerHTML = `
    <div class="mr-head"><span class="mr-title">🔊 Muse Reader</span><button class="mr-close" id="mr-close" title="Close panel" aria-label="Close panel">✕</button></div>
    <div class="mr-body">
      <div class="mr-row"><label for="mr-provider">Provider</label>
        <select id="mr-provider">
          <option value="openai">OpenAI</option>
          <option value="elevenlabs">ElevenLabs</option>
          <option value="gemini">Google Gemini</option>
        </select></div>
      <div class="mr-row"><label for="mr-model">Model</label><select id="mr-model"></select></div>
      <div class="mr-row" id="mr-voice-row-select"><label for="mr-voice-select">Voice</label>
        <select id="mr-voice-select"></select></div>
      <div class="mr-row" id="mr-voice-row-input"><label for="mr-voice-input">Voice ID</label>
        <input type="text" id="mr-voice-input" list="mr-voice-list-eleven" spellcheck="false"
          placeholder="voice ID (or pick a preset)">
        <datalist id="mr-voice-list-eleven"></datalist></div>
      <div class="mr-row" id="mr-voice-row-gemini"><label for="mr-voice-input-gemini">Voice</label>
        <input type="text" id="mr-voice-input-gemini" list="mr-voice-list-gemini" spellcheck="false"
          placeholder="voice name (or pick a preset)">
        <datalist id="mr-voice-list-gemini"></datalist></div>
      <div class="mr-row"><label for="mr-speed">Speed <span id="mr-speed-val"></span></label>
        <input type="range" id="mr-speed" min="0.5" max="2" step="0.05"></div>
      <div class="mr-row"><label for="mr-key-openai">OpenAI key</label>
        <input type="password" id="mr-key-openai" placeholder="paste key — stored only in Tampermonkey" autocomplete="off"></div>
      <div class="mr-row"><label for="mr-key-elevenlabs">ElevenLabs key</label>
        <input type="password" id="mr-key-elevenlabs" placeholder="paste key — stored only in Tampermonkey" autocomplete="off"></div>
      <div class="mr-row"><label for="mr-key-gemini">Gemini key</label>
        <input type="password" id="mr-key-gemini" placeholder="paste key — stored only in Tampermonkey" autocomplete="off"></div>
      <div class="mr-transport">
        <button id="mr-prev" title="Previous sentence">⏮</button>
        <button id="mr-play">▶ Read</button>
        <button id="mr-stop" title="Stop">⏹</button>
        <button id="mr-next" title="Next sentence">⏭</button>
      </div>
      <div class="mr-row">
        <button id="mr-test">Test voice</button>
        <button id="mr-follow"></button>
        <button id="mr-rescan" title="Re-extract the page text">↻ Re-scan</button>
      </div>
      <div class="mr-meta"><span id="mr-counter">Sentence 0 / 0</span><span id="mr-chars"></span></div>
      <div class="mr-cost" id="mr-cost"></div>
      <div class="mr-status" id="mr-status">Ready. Open this panel on an article page, paste a key, Test voice, then ▶ Read.</div>
    </div>`;
  document.body.appendChild(panel);

  // --- panel open/close (v1.2) --------------------------------------------------
  // The panel is hidden unless .mr-open is set. It opens only from the
  // icon (or the Tampermonkey menu) and closes from the icon again, the
  // ✕ button, an outside click, or Esc — it never sits over the page.
  const isPanelOpen = () => panel.classList.contains('mr-open');
  function openPanel() {
    panel.classList.add('mr-open');
    if (iconBtn) { iconBtn.classList.add('mr-open'); iconBtn.setAttribute('aria-expanded', 'true'); }
    if (!R.extracted) ensureExtracted();
  }
  function closePanel() {
    panel.classList.remove('mr-open');
    if (iconBtn) { iconBtn.classList.remove('mr-open'); iconBtn.setAttribute('aria-expanded', 'false'); }
  }
  function togglePanel() { if (isPanelOpen()) closePanel(); else openPanel(); }

  // --- the icon (v1.2) ------------------------------------------------------------
  // One small 🔊 button, injected inline next to the other controls: the
  // sibling scroll script's mic strip in the composer toolbar is the home
  // (its own strip CSS dresses the button — same size, same hover). The
  // fallbacks keep it a single icon if the strip isn't there: the sibling's
  // dock, a strip of our own placed before the mic via the sibling's
  // exposed findMic(), or a lone fixed icon. A keeper re-seats it after
  // SPA re-renders, on the sibling's own cadence (MutationObserver + 2 s
  // interval + muse-route-change).
  let iconBtn = null;
  function makeIcon() {
    if (iconBtn) return iconBtn;
    const b = document.createElement('button');
    b.id = ICON_ID;
    b.type = 'button';
    b.textContent = '🔊';
    b.title = 'Muse Reader — read the page aloud';
    b.setAttribute('aria-label', 'Muse Reader — read the page aloud');
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('data-muse-ui', 'reader-icon');
    b.addEventListener('click', ev => { ev.preventDefault(); togglePanel(); });
    iconBtn = b;
    return b;
  }
  function dressIcon(mode) {
    if (!iconBtn) return;
    iconBtn.classList.toggle('mr-fixed', mode === 'fixed');
    const want = mode === 'dock' ? '🔊 Reader' : '🔊';
    if (iconBtn.textContent !== want) iconBtn.textContent = want;
  }
  function ensureIcon() {
    if (!document.body) return;
    const btn = makeIcon();
    const strip = document.getElementById('muse-v318-strip');
    if (strip) {
      if (btn.parentNode !== strip) strip.appendChild(btn);
      const rs0 = document.getElementById(RSTRIP_ID);
      if (rs0 && !rs0.childNodes.length) rs0.remove();
      dressIcon('strip');
      return;
    }
    const dock = document.getElementById('muse-v318-dock');
    if (dock) {
      if (btn.parentNode !== dock) dock.appendChild(btn);
      const rs1 = document.getElementById(RSTRIP_ID);
      if (rs1 && !rs1.childNodes.length) rs1.remove();
      dressIcon('dock');
      return;
    }
    const ui = window.__museUI319 || window.__museUI318;
    let mic = null;
    try { mic = ui && typeof ui.findMic === 'function' ? ui.findMic() : null; }
    catch (e) { mic = null; }
    if (mic && mic.parentNode) {
      let rs = document.getElementById(RSTRIP_ID);
      if (!rs) {
        rs = document.createElement('span');
        rs.id = RSTRIP_ID;
        rs.setAttribute('data-muse-ui', 'reader-strip');
      }
      if (btn.parentNode !== rs) rs.appendChild(btn);
      dressIcon('own');
      const r = mic.getBoundingClientRect && mic.getBoundingClientRect();
      if (r && r.height >= 20 && r.height <= 48)
        rs.style.setProperty('--muse-strip-btn', Math.round(r.height) + 'px');
      if (rs.parentNode !== mic.parentNode || rs.nextElementSibling !== mic)
        mic.parentNode.insertBefore(rs, mic);
      return;
    }
    if (btn.parentNode !== document.body) document.body.appendChild(btn);
    dressIcon('fixed');
  }
  let iconSched = 0;
  function scheduleIcon() {
    if (iconSched) return;
    iconSched = setTimeout(() => { iconSched = 0; try { ensureIcon(); } catch (e) { /* keeper retries */ } }, 60);
  }
  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver(muts => {
      if (muts.every(m => m.target.closest &&
          (m.target.closest('[data-muse-ui]') || m.target.closest('#' + PANEL_ID)))) return;
      scheduleIcon();
    }).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(() => { try { ensureIcon(); } catch (e) { /* keeper retries */ } }, 2000);
  document.addEventListener('muse-route-change', scheduleIcon);
  ensureIcon();

  // Outside click / Esc close the open panel (v1.2). The icon's own click
  // toggles and is excluded here; clicks inside the panel are its business.
  document.addEventListener('click', e => {
    if (!isPanelOpen()) return;
    const t = e.target;
    if (t && t.closest && (t.closest('#' + PANEL_ID) || t.closest('#' + ICON_ID))) return;
    closePanel();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && isPanelOpen()) closePanel();
  });

  const $ = id => panel.querySelector('#' + id);
  const statusEl = $('mr-status');

  // Every control reports its outcome: the status line always ends in a
  // visible success, a visible failure (with the HTTP status where there is
  // one), or a plain statement of what is being waited on. No silent hangs —
  // TTS requests carry a 30 s timeout that lands here as an error.
  function setStatus(msg, kind) {
    statusEl.textContent = msg;
    statusEl.className = 'mr-status' + (kind ? ' mr-' + kind : '');
  }

  function totalChars() {
    return R.sentences.reduce((n, s) => n + s.text.length, 0);
  }

  function refreshMeta() {
    $('mr-counter').textContent =
      'Sentence ' + (R.idx >= 0 ? R.idx + 1 : 0) + ' / ' + R.sentences.length;
    const chars = totalChars();
    $('mr-chars').textContent = R.extracted ? chars.toLocaleString() + ' chars' : '';
    const cost = $('mr-cost');
    if (!R.extracted) { cost.textContent = ''; return; }
    if (S.provider === 'openai') {
      const rate = PROVIDERS.openai.ratePerMillion[S.model.openai] || 15;
      const est = (chars / 1000000) * rate;
      cost.textContent = 'Rough estimate for the whole page: $' + est.toFixed(est < 0.1 ? 3 : 2) +
        ' at $' + rate + '/1M chars (' + S.model.openai + '). Estimate only.';
    } else if (S.provider === 'gemini') {
      cost.textContent = chars.toLocaleString() +
        ' characters for the whole page. Gemini TTS is billed per token on your Google AI plan — check AI Studio pricing; no per-character estimate applies.';
    } else {
      cost.textContent = chars.toLocaleString() +
        ' characters for the whole page. ElevenLabs cost depends on your plan’s character quota.';
    }
  }

  function refreshFollowBtn() {
    $('mr-follow').textContent = 'Follow: ' + (S.follow && !R.followSuspended ? 'on' : 'off');
  }

  function refreshTransport() {
    const btn = $('mr-play');
    if (R.status === 'playing') btn.textContent = '⏸ Pause';
    else if (R.status === 'loading') btn.textContent = R.pendingPause ? '▶ Resume' : '⏸ Pause';
    else if (R.status === 'paused') btn.textContent = '▶ Resume';
    else btn.textContent = '▶ Read';
  }

  function syncProviderUI() {
    $('mr-provider').value = S.provider;
    const modelSel = $('mr-model');
    modelSel.innerHTML = '';
    PROVIDERS[S.provider].models.forEach(m => {
      const o = document.createElement('option');
      o.value = m; o.textContent = m;
      modelSel.appendChild(o);
    });
    modelSel.value = S.model[S.provider];
    $('mr-voice-row-select').style.display = S.provider === 'openai' ? '' : 'none';
    $('mr-voice-row-input').style.display = S.provider === 'elevenlabs' ? '' : 'none';
    $('mr-voice-row-gemini').style.display = S.provider === 'gemini' ? '' : 'none';
    if (S.provider === 'openai') {
      const vs = $('mr-voice-select');
      if (!vs.options.length) {
        OPENAI_VOICES.forEach(v => {
          const o = document.createElement('option');
          o.value = v; o.textContent = v;
          vs.appendChild(o);
        });
      }
      vs.value = S.voice.openai;
    } else if (S.provider === 'elevenlabs') {
      const dl = $('mr-voice-list-eleven');
      if (!dl.options.length) {
        ELEVEN_PRESETS.forEach(([name, id]) => {
          const o = document.createElement('option');
          o.value = id; o.label = name;
          dl.appendChild(o);
        });
      }
      $('mr-voice-input').value = S.voice.elevenlabs;
    } else {
      const dl = $('mr-voice-list-gemini');
      if (!dl.options.length) {
        GEMINI_VOICES.forEach(name => {
          const o = document.createElement('option');
          o.value = name;
          dl.appendChild(o);
        });
      }
      $('mr-voice-input-gemini').value = S.voice.gemini;
    }
    refreshMeta();
  }

  // --- content extraction (inline readability-style; no external code) --------
  // Score candidate containers by paragraph text mass discounted by link
  // density, with class/id nudges. The winner's block elements are read in
  // document order. If nothing scores, fall back to <body>.
  const BLOCK_SEL = 'p, h1, h2, h3, h4, h5, h6, li, blockquote, pre, td, th, figcaption, dd, dt';
  const EXCLUDE_ANCESTOR = 'nav, header, footer, aside, form, button, select, textarea, ' +
    'script, style, noscript, svg, [aria-hidden="true"], [contenteditable], #' + PANEL_ID +
    ', #' + ICON_ID + ', #' + RSTRIP_ID + ', #muse-v318-strip, #muse-v318-dock';

  function isVisible(el) {
    if (!el.getClientRects || !el.getClientRects().length) return false;
    const cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  function findContentRoot() {
    const candidates = document.querySelectorAll('article, main, section, div, td, body');
    let best = null, bestScore = 0;
    candidates.forEach(el => {
      if (!isVisible(el)) return;
      if (el.closest('nav, header, footer, aside, form')) return;
      let pText = 0, linkText = 0;
      el.querySelectorAll('p').forEach(p => { pText += (p.textContent || '').trim().length; });
      if (!pText) return;
      el.querySelectorAll('a').forEach(a => { linkText += (a.textContent || '').trim().length; });
      const allText = (el.textContent || '').trim().length || 1;
      const linkDensity = Math.min(1, linkText / allText);
      let score = pText * (1 - linkDensity);
      const tag = el.tagName;
      if (tag === 'ARTICLE' || tag === 'MAIN') score *= 1.6;
      const cls = ((el.className && el.className.baseVal !== undefined ? '' : el.className) || '') +
        ' ' + (el.id || '');
      if (/article|content|post|entry|story|main|text|body/i.test(cls)) score *= 1.25;
      if (/comment|sidebar|nav|footer|header|menu|promo|advert|related|share|social|popup|modal/i.test(cls)) score *= 0.35;
      if (score > bestScore) { bestScore = score; best = el; }
    });
    return best || document.body;
  }

  function textNodesOf(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        let p = node.parentElement;
        while (p && p !== el.parentElement) {
          if (p.matches('script, style, noscript, textarea')) return NodeFilter.FILTER_REJECT;
          if (p.isContentEditable) return NodeFilter.FILTER_REJECT; // v1.1: never wrap inside an editable surface
          if (p.id === PANEL_ID || p.id === ICON_ID || p.id === RSTRIP_ID) return NodeFilter.FILTER_REJECT;
          if (p === el) break;
          p = p.parentElement;
        }
        // NOTE: text inside an already-wrapped .muse-reader-sentence span is
        // ACCEPTED on purpose. tryWrap re-walks the block for every sentence,
        // and the offsets only stay correct if earlier sentences' text still
        // counts. Sentence ranges are disjoint, so a later sentence's slice
        // never lands inside an earlier span (tryWrap also guards for it).
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const out = [];
    let n;
    while ((n = walker.nextNode())) out.push(n);
    return out;
  }

  // --- sentence segmentation ----------------------------------------------------
  // Boundary = ., !, ?, or … (plus closing quotes/brackets) followed by
  // whitespace and a capital/digit/quote — with guards for decimals (3.14),
  // initials (J. R. R.), and a table of common abbreviations.
  const ABBREVS = new Set(['mr', 'mrs', 'ms', 'dr', 'st', 'sr', 'jr', 'vs', 'etc',
    'approx', 'appt', 'dept', 'est', 'fig', 'no', 'nos', 'vol', 'pp', 'ed', 'al', 'e.g', 'i.e',
    'a.m', 'p.m', 'u.s', 'u.k', 'u.n', 'jan', 'feb', 'mar', 'apr', 'jun', 'jul',
    'aug', 'sep', 'sept', 'oct', 'nov', 'dec']);

  function splitSentenceRanges(text) {
    const ranges = [];
    const n = text.length;
    const isDigit = c => c >= '0' && c <= '9';
    let start = 0;
    for (let i = 0; i < n; i++) {
      const c = text[i];
      if (c !== '.' && c !== '!' && c !== '?' && c !== '…') continue;
      if (c === '.' && i > 0 && i + 1 < n && isDigit(text[i - 1]) && isDigit(text[i + 1])) continue;
      let j = i;
      while (j + 1 < n && '.!?…'.indexOf(text[j + 1]) >= 0) j++;
      if (c === '.' && j === i) {
        let k = i - 1, w = '';
        while (k >= 0 && /[A-Za-z.]/.test(text[k])) { w = text[k] + w; k--; }
        const wl = w.toLowerCase().replace(/\.$/, '');
        if (ABBREVS.has(wl) || /^[A-Z]$/.test(w)) { i = j; continue; }
      }
      let m = j + 1;
      while (m < n && '"\'”’»)]}'.indexOf(text[m]) >= 0) m++;
      if (m >= n) { ranges.push([start, n]); start = n; break; }
      if (!/\s/.test(text[m])) { i = j; continue; }
      let p = m;
      while (p < n && /\s/.test(text[p])) p++;
      if (p >= n) { ranges.push([start, n]); start = n; break; }
      if (/[A-Z0-9"“‘(\[—]/.test(text[p])) { ranges.push([start, m]); start = p; i = p - 1; }
      else i = j;
    }
    if (start < n) ranges.push([start, n]);
    return ranges
      .map(([a, b]) => {
        while (a < b && /\s/.test(text[a])) a++;
        while (b > a && /\s/.test(text[b - 1])) b--;
        return [a, b];
      })
      .filter(([a, b]) => b > a);
  }

  // Very long "sentences" (unpunctuated paragraphs, tables) are split near a
  // word boundary so no single TTS request is huge; ranges still map to the
  // same DOM text, so wrapping/highlighting is unaffected.
  const MAX_SENTENCE_CHARS = 480;
  function splitLongRanges(text, ranges) {
    const out = [];
    for (const [a, b] of ranges) {
      let s = a;
      while (b - s > MAX_SENTENCE_CHARS) {
        const limit = Math.min(b, s + MAX_SENTENCE_CHARS);
        let cut = -1;
        for (let i = limit; i > s + MAX_SENTENCE_CHARS * 0.5; i--) {
          if (text[i] === ' ' || text[i] === '\n' || text[i] === '\t') { cut = i; break; }
        }
        if (cut < 0) cut = limit;
        out.push([s, cut]);
        s = cut;
        while (s < b && /\s/.test(text[s])) s++;
      }
      if (s < b) out.push([s, b]);
    }
    return out;
  }

  // Wrap the [a,b) slice of a block's text in a sentence span — but ONLY when
  // the whole slice sits inside a single text node (a reliable 1:1 mapping).
  // Returns the span, or null when the slice crosses text nodes (inline links,
  // <b>/<i> runs): the caller then highlights the whole block instead.
  function tryWrap(block, a, b, idx) {
    const nodes = textNodesOf(block);
    let acc = 0, target = null, nodeStart = 0;
    for (const nd of nodes) {
      const len = nd.nodeValue.length;
      if (a >= acc && b <= acc + len) { target = nd; nodeStart = acc; break; }
      acc += len;
    }
    if (!target) return null;
    // Never nest a span inside a span (disjoint ranges make this impossible;
    // the guard exists so a surprise DOM shape degrades to block highlight).
    for (let p = target.parentElement; p && p !== block; p = p.parentElement) {
      if (p.classList && p.classList.contains('muse-reader-sentence')) return null;
    }
    try {
      let mid = target;
      const startIn = a - nodeStart, endIn = b - nodeStart;
      if (startIn > 0) mid = target.splitText(startIn);
      if (endIn - startIn < mid.nodeValue.length) mid.splitText(endIn - startIn);
      const span = document.createElement('span');
      span.className = 'muse-reader-sentence';
      span.dataset.mrIndex = String(idx);
      mid.parentNode.replaceChild(span, mid);
      span.appendChild(mid);
      return span;
    } catch (e) {
      return null; // DOM changed under us; block highlight is the safe fallback
    }
  }

  function unwrapAll() {
    document.querySelectorAll('span.muse-reader-sentence').forEach(sp => {
      const parent = sp.parentNode;
      if (!parent) return;
      while (sp.firstChild) parent.insertBefore(sp.firstChild, sp);
      parent.removeChild(sp);
      if (parent.normalize) parent.normalize();
    });
    document.querySelectorAll('.muse-reader-block-current')
      .forEach(el => el.classList.remove('muse-reader-block-current'));
  }

  function extract() {
    stopReading();
    unwrapAll();
    R.sentences = [];
    const root = findContentRoot();
    let blocks = Array.from(root.querySelectorAll(BLOCK_SEL));
    blocks = blocks.filter(el => {
      if (!isVisible(el)) return false;
      if (el.closest(EXCLUDE_ANCESTOR)) return false;
      const t = (el.textContent || '').trim();
      return el.tagName.charAt(0) === 'H' ? t.length >= 3 : t.length >= 12;
    });
    // Prefer the deepest blocks: drop any block that contains another kept
    // block (a blockquote wrapping <p>s reads its <p>s, not itself).
    const blockSet = new Set(blocks);
    blocks = blocks.filter(el => {
      for (const other of blockSet) {
        if (other !== el && el.contains(other)) return false;
      }
      return true;
    });
    blocks.forEach(block => {
      const nodes = textNodesOf(block);
      if (!nodes.length) return;
      const fullText = nodes.map(nd => nd.nodeValue).join('');
      const ranges = splitLongRanges(fullText, splitSentenceRanges(fullText));
      ranges.forEach(([a, b]) => {
        const spoken = fullText.slice(a, b).replace(/\s+/g, ' ').trim();
        if (spoken.length < 2 || !/[A-Za-z0-9]/.test(spoken)) return;
        const idx = R.sentences.length;
        const span = tryWrap(block, a, b, idx);
        R.sentences.push({ text: spoken, el: span || block, block, isBlock: !span });
      });
    });
    R.extracted = true;
    R.idx = -1;
    refreshMeta();
    return R.sentences.length;
  }

  function ensureExtracted() {
    if (R.extracted && R.sentences.length) return true;
    const count = extract();
    if (!count) {
      setStatus('No readable article text found on this page. Try a page with a clear main article.', 'error');
      return false;
    }
    setStatus('Found ' + count + ' sentences (' + totalChars().toLocaleString() +
      ' characters). Press ▶ Read, or click any highlighted sentence to start there.');
    return true;
  }

  // --- cloud TTS requests ---------------------------------------------------------
  function makeHttpError(status, detail) {
    let hint = 'request failed';
    if (status === 401 || status === 403) hint = 'key rejected — check the key for the selected provider';
    else if (status === 429) hint = 'rate limited or out of quota — wait a moment and try again';
    else if (status === 404) hint = 'not found — check the voice ID/name and the model name for the selected provider';
    else if (status === 400 || status === 422) hint = 'the provider rejected the request — check the model and voice settings';
    else if (status >= 500) hint = 'the provider’s server errored — try again shortly';
    let msg = 'HTTP ' + status + ': ' + hint + '.';
    try {
      const j = JSON.parse(detail || '');
      const m = (j.error && (j.error.message || j.error)) ||
        (j.detail && (j.detail.message || j.detail)) || j.message;
      if (m) msg += ' Provider said: ' + String(m).slice(0, 180);
    } catch (e) { /* body wasn't JSON; the hint above is enough */ }
    const err = new Error(msg);
    err.status = status;
    return err;
  }

  // Gemini answers with raw 16-bit mono PCM (base64 in the JSON response),
  // not a container format. Wrap it in a standard 44-byte WAV header so the
  // <audio> element can play it: RIFF chunk (36 + data size), fmt chunk
  // (PCM, mono, byte rate = rate × 2, block align 2, 16 bits), data chunk.
  function pcmToWav(pcmBytes, sampleRate) {
    const dataLen = pcmBytes.length;
    const buf = new ArrayBuffer(44 + dataLen);
    const v = new DataView(buf);
    const writeStr = (off, s) => {
      for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i));
    };
    writeStr(0, 'RIFF');
    v.setUint32(4, 36 + dataLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true);              // audio format: PCM
    v.setUint16(22, 1, true);              // channels: mono
    v.setUint32(24, sampleRate, true);
    v.setUint32(28, sampleRate * 2, true); // byte rate: rate * 1 channel * 16 bits / 8
    v.setUint16(32, 2, true);              // block align: 1 channel * 16 bits / 8
    v.setUint16(34, 16, true);             // bits per sample
    writeStr(36, 'data');
    v.setUint32(40, dataLen, true);
    new Uint8Array(buf, 44).set(pcmBytes);
    return buf;
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  // One sentence -> one audio file. Resolves {buf, type} (MP3 for OpenAI and
  // ElevenLabs; WAV-wrapped PCM for Gemini). Rejects with an Error whose
  // message already contains the HTTP status and a plain hint.
  function requestTTS(text) {
    return new Promise((resolve, reject) => {
      const provider = S.provider;
      const key = S.keys[provider];
      if (!key) {
        const e = new Error('No API key entered for ' + PROVIDERS[provider].label +
          ' — paste it into the panel’s ' + PROVIDERS[provider].label + ' key field first.');
        e.status = 0;
        reject(e);
        return;
      }
      let url, headers, data, responseType = 'arraybuffer';
      if (provider === 'openai') {
        url = 'https://api.openai.com/v1/audio/speech';
        headers = { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key };
        data = JSON.stringify({
          model: S.model.openai, voice: S.voice.openai, input: text,
          speed: S.speed, response_format: 'mp3',
        });
      } else if (provider === 'elevenlabs') {
        const vid = (S.voice.elevenlabs || '').trim();
        if (!vid) {
          const e = new Error('No ElevenLabs voice ID entered — type one or pick a preset in the Voice ID field.');
          e.status = 0;
          reject(e);
          return;
        }
        url = 'https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(vid) +
          '?output_format=mp3_44100_128';
        headers = { 'Content-Type': 'application/json', 'Accept': 'audio/mpeg', 'xi-api-key': key };
        data = JSON.stringify({
          text, model_id: S.model.elevenlabs,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        });
      } else { // gemini
        const voiceName = (S.voice.gemini || '').trim();
        if (!voiceName) {
          const e = new Error('No Gemini voice name entered — type one or pick a preset in the Voice field.');
          e.status = 0;
          reject(e);
          return;
        }
        url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
          encodeURIComponent(S.model.gemini) + ':generateContent';
        headers = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
        data = JSON.stringify({
          contents: [{ parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
          },
        });
        responseType = 'text'; // JSON envelope carrying base64 PCM
      }
      GM_xmlhttpRequest({
        method: 'POST', url, headers, data,
        responseType,
        timeout: 30000,
        onload(res) {
          if (res.status >= 200 && res.status < 300) {
            if (provider === 'gemini') {
              try {
                const j = JSON.parse(res.responseText || '');
                const cand = j.candidates && j.candidates[0];
                const part = cand && cand.content && cand.content.parts && cand.content.parts[0];
                const inline = part && part.inlineData;
                if (!inline || !inline.data) throw new Error('no audio part in the response');
                const rateMatch = /rate=(\d+)/.exec(inline.mimeType || '');
                const rate = rateMatch ? parseInt(rateMatch[1], 10) : 24000;
                resolve({ buf: pcmToWav(base64ToBytes(inline.data), rate), type: 'audio/wav' });
              } catch (e) {
                const err = new Error('Gemini returned a response with no usable audio (' + e.message + ').');
                err.status = res.status;
                reject(err);
              }
              return;
            }
            if (res.response) { resolve({ buf: res.response, type: 'audio/mpeg' }); return; }
          }
          let detail = '';
          try {
            detail = provider === 'gemini'
              ? (res.responseText || '').slice(0, 400)
              : new TextDecoder().decode(res.response || new ArrayBuffer(0)).slice(0, 400);
          } catch (e) { /* ignore */ }
          reject(makeHttpError(res.status, detail));
        },
        onerror() {
          const e = new Error('Network error reaching ' + PROVIDERS[provider].label +
            ' — check your connection and try again.');
          e.status = -1;
          reject(e);
        },
        ontimeout() {
          const e = new Error('Request to ' + PROVIDERS[provider].label + ' timed out after 30 s.');
          e.status = -2;
          reject(e);
        },
      });
    });
  }

  // --- audio cache (one-ahead prefetch) -------------------------------------------
  function fetchAudio(i) {
    if (R.cache.has(i)) return R.cache.get(i);
    const p = requestTTS(R.sentences[i].text).then(({ buf, type }) => {
      const url = URL.createObjectURL(new Blob([buf], { type }));
      R.urls.set(i, url);
      return url;
    });
    R.cache.set(i, p);
    p.catch(() => { if (R.cache.get(i) === p) R.cache.delete(i); });
    return p;
  }

  function prefetch(i) {
    if (i >= 0 && i < R.sentences.length) fetchAudio(i).catch(() => { /* surfaced when reached */ });
  }

  function clearCache() {
    R.cache.clear();
    R.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } });
    R.urls.clear();
  }

  // Settings baked into fetched audio (provider/model/voice, and OpenAI's
  // speed) changed: drop every cached sentence except the one playing now.
  function clearFutureCache() {
    Array.from(R.cache.keys()).forEach(i => {
      if (i === R.idx) return;
      R.cache.delete(i);
      const u = R.urls.get(i);
      if (u) { try { URL.revokeObjectURL(u); } catch (e) { /* ignore */ } R.urls.delete(i); }
    });
  }

  // --- playback engine --------------------------------------------------------------
  function clearHighlight() {
    document.querySelectorAll('.muse-reader-current')
      .forEach(el => el.classList.remove('muse-reader-current'));
    document.querySelectorAll('.muse-reader-block-current')
      .forEach(el => el.classList.remove('muse-reader-block-current'));
  }

  function setCurrent(i) {
    R.idx = i;
    clearHighlight();
    const s = R.sentences[i];
    if (!s) { refreshMeta(); return; }
    if (s.isBlock) s.block.classList.add('muse-reader-block-current');
    else s.el.classList.add('muse-reader-current');
    refreshMeta();
    // Auto-scroll keeps the current sentence centered — unless the user has
    // scrolled away by hand (followSuspended) or Follow is off entirely.
    // Clicking a sentence or toggling Follow back on resumes it.
    if (S.follow && !R.followSuspended) {
      try { s.el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ }
    }
  }

  async function playAt(i) {
    if (i < 0 || i >= R.sentences.length) return;
    const my = ++R.seq;
    R.pendingPause = false;
    setCurrent(i);
    R.status = 'loading';
    refreshTransport();
    setStatus('Fetching audio for sentence ' + (i + 1) + ' of ' + R.sentences.length + '…');
    try {
      const url = await fetchAudio(i);
      if (my !== R.seq) return; // superseded by a newer action
      R.audio.src = url;
      R.audio.playbackRate = S.provider === 'openai' ? 1 : S.speed;
      prefetch(i + 1);
      if (R.pendingPause) {
        R.pendingPause = false;
        R.status = 'paused';
        refreshTransport();
        setStatus('Paused at sentence ' + (i + 1) + '. Press ▶ Resume to continue.');
        return;
      }
      try { await R.audio.play(); } catch (e) { /* an AbortError from a mid-start pause is fine */ }
      if (my !== R.seq) return;
      if (!R.audio.paused) {
        R.status = 'playing';
        refreshTransport();
        setStatus('Reading sentence ' + (i + 1) + ' of ' + R.sentences.length + '.');
      }
    } catch (e) {
      if (my !== R.seq) return;
      failStop(e);
    }
  }

  function failStop(e) {
    R.seq++;
    try { R.audio.pause(); } catch (err) { /* ignore */ }
    R.status = 'idle';
    refreshTransport();
    setStatus('Reading stopped: ' + (e && e.message ? e.message : String(e)), 'error');
  }

  function stopReading() {
    R.seq++;
    R.pendingPause = false;
    try {
      R.audio.pause();
      R.audio.removeAttribute('src');
      R.audio.load();
    } catch (e) { /* ignore */ }
    clearCache();
    clearHighlight();
    R.status = 'idle';
    R.idx = -1;
    refreshTransport();
    refreshMeta();
  }

  function pauseToggle() {
    if (R.status === 'playing') {
      R.audio.pause();
      R.status = 'paused';
      refreshTransport();
      setStatus('Paused at sentence ' + (R.idx + 1) + '. Press ▶ Resume to continue.');
    } else if (R.status === 'paused') {
      if (R.audio.src) {
        R.audio.play().catch(() => { /* surfaced by the error handler if real */ });
        R.status = 'playing';
        refreshTransport();
        setStatus('Reading sentence ' + (R.idx + 1) + ' of ' + R.sentences.length + '.');
      } else {
        playAt(R.idx >= 0 ? R.idx : 0);
      }
    } else if (R.status === 'loading') {
      R.pendingPause = !R.pendingPause;
      refreshTransport();
      setStatus(R.pendingPause
        ? 'Will pause as soon as this sentence’s audio arrives.'
        : 'Pause cancelled — reading starts when the audio arrives.');
    } else { // idle -> start
      if (!ensureExtracted()) return;
      R.followSuspended = false;
      refreshFollowBtn();
      playAt(R.idx >= 0 ? R.idx : 0);
    }
  }

  function step(delta) {
    if (!R.sentences.length) return;
    const from = R.idx < 0 ? 0 : R.idx;
    const t = Math.min(R.sentences.length - 1, Math.max(0, from + delta));
    if (R.status === 'idle') { setCurrent(t); return; }
    playAt(t);
  }

  R.audio.addEventListener('ended', () => {
    if (R.status !== 'playing') return;
    if (R.idx + 1 < R.sentences.length) playAt(R.idx + 1);
    else {
      R.status = 'idle';
      refreshTransport();
      setStatus('Finished — read all ' + R.sentences.length + ' sentences.', 'ok');
    }
  });
  R.audio.addEventListener('error', () => {
    if ((R.status === 'playing' || R.status === 'loading') && R.audio.src) {
      failStop(new Error('The fetched audio failed to play. Reading stopped.'));
    }
  });

  // --- test voice ---------------------------------------------------------------------
  let testBusy = false;
  async function testVoice() {
    if (testBusy) return;
    if (!S.keys[S.provider]) {
      setStatus('No API key entered for ' + PROVIDERS[S.provider].label +
        ' — paste it into the ' + PROVIDERS[S.provider].label + ' key field first, then Test voice.', 'error');
      return;
    }
    if (S.provider === 'elevenlabs' && !(S.voice.elevenlabs || '').trim()) {
      setStatus('No ElevenLabs voice ID entered — type one or pick a preset in the Voice ID field first.', 'error');
      return;
    }
    if (S.provider === 'gemini' && !(S.voice.gemini || '').trim()) {
      setStatus('No Gemini voice name entered — type one or pick a preset in the Voice field first.', 'error');
      return;
    }
    testBusy = true;
    $('mr-test').disabled = true;
    setStatus('Testing the ' + PROVIDERS[S.provider].label + ' voice “' + S.voice[S.provider] +
      '” (' + S.model[S.provider] + ')…');
    try {
      const { buf, type } = await requestTTS('Hello, this is the Muse Reader voice test.');
      const url = URL.createObjectURL(new Blob([buf], { type }));
      const a = new Audio();
      a.src = url;
      a.playbackRate = S.provider === 'openai' ? 1 : S.speed;
      a.addEventListener('ended', () => { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } });
      await a.play();
      setStatus('Test voice OK — key, model, and voice all work. If you heard the test sentence, press ▶ Read.', 'ok');
    } catch (e) {
      setStatus('Test voice FAILED: ' + (e && e.message ? e.message : String(e)), 'error');
    } finally {
      testBusy = false;
      $('mr-test').disabled = false;
    }
  }

  // --- user-scroll detection -----------------------------------------------------------
  // If the user scrolls by hand while reading, auto-scroll stops following
  // instead of fighting them. It resumes when they click a sentence, press
  // ▶ Read from idle, or toggle Follow on.
  function noteUserScroll() {
    if ((R.status === 'playing' || R.status === 'loading') && !R.followSuspended) {
      R.followSuspended = true;
      refreshFollowBtn();
    }
  }
  window.addEventListener('wheel', noteUserScroll, { passive: true });
  window.addEventListener('touchmove', noteUserScroll, { passive: true });
  window.addEventListener('keydown', e => {
    if (['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' '].indexOf(e.key) < 0) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    noteUserScroll();
  });

  // --- click a sentence to read from there ----------------------------------------------
  document.addEventListener('click', e => {
    const span = e.target && e.target.closest ? e.target.closest('span.muse-reader-sentence') : null;
    if (!span || panel.contains(span)) return;
    const idx = parseInt(span.dataset.mrIndex, 10);
    if (isNaN(idx) || !R.sentences[idx]) return;
    R.followSuspended = false;
    refreshFollowBtn();
    playAt(idx);
  });

  // --- panel wiring -----------------------------------------------------------------------
  // v1.2: the head no longer collapses the panel — the ✕ closes it (the
  // icon, an outside click, or Esc do the same). Extraction now runs when
  // the panel is opened (see openPanel).
  $('mr-close').addEventListener('click', e => { e.stopPropagation(); closePanel(); });

  $('mr-provider').addEventListener('change', e => {
    S.provider = e.target.value;
    storeSet('mr_provider', S.provider);
    if (R.status !== 'idle') stopReading();
    clearCache();
    syncProviderUI();
    setStatus('Provider: ' + PROVIDERS[S.provider].label + '. Cached audio cleared; press ▶ Read.');
  });
  $('mr-model').addEventListener('change', e => {
    S.model[S.provider] = e.target.value;
    storeSet('mr_model_' + S.provider, e.target.value);
    clearFutureCache();
    refreshMeta();
  });
  $('mr-voice-select').addEventListener('change', e => {
    S.voice.openai = e.target.value;
    storeSet('mr_voice_openai', e.target.value);
    clearFutureCache();
  });
  $('mr-voice-input').addEventListener('change', e => {
    S.voice.elevenlabs = e.target.value.trim();
    storeSet('mr_voice_elevenlabs', S.voice.elevenlabs);
    clearFutureCache();
  });
  $('mr-voice-input-gemini').addEventListener('change', e => {
    S.voice.gemini = e.target.value.trim();
    storeSet('mr_voice_gemini', S.voice.gemini);
    clearFutureCache();
  });
  $('mr-speed').addEventListener('input', e => {
    S.speed = parseFloat(e.target.value) || 1;
    $('mr-speed-val').textContent = S.speed.toFixed(2) + '×';
    storeSet('mr_speed', String(S.speed));
    if (S.provider !== 'openai' && R.status === 'playing') R.audio.playbackRate = S.speed;
    clearFutureCache();
  });
  $('mr-key-openai').addEventListener('change', e => {
    S.keys.openai = e.target.value.trim();
    storeSet('mr_key_openai', S.keys.openai);
    clearFutureCache();
    setStatus(S.keys.openai ? 'OpenAI key saved (in Tampermonkey storage only).' : 'OpenAI key cleared.');
  });
  $('mr-key-elevenlabs').addEventListener('change', e => {
    S.keys.elevenlabs = e.target.value.trim();
    storeSet('mr_key_elevenlabs', S.keys.elevenlabs);
    clearFutureCache();
    setStatus(S.keys.elevenlabs ? 'ElevenLabs key saved (in Tampermonkey storage only).' : 'ElevenLabs key cleared.');
  });
  $('mr-key-gemini').addEventListener('change', e => {
    S.keys.gemini = e.target.value.trim();
    storeSet('mr_key_gemini', S.keys.gemini);
    clearFutureCache();
    setStatus(S.keys.gemini ? 'Gemini key saved (in Tampermonkey storage only).' : 'Gemini key cleared.');
  });
  $('mr-play').addEventListener('click', pauseToggle);
  $('mr-stop').addEventListener('click', () => { stopReading(); setStatus('Stopped.'); });
  $('mr-prev').addEventListener('click', () => step(-1));
  $('mr-next').addEventListener('click', () => step(1));
  $('mr-test').addEventListener('click', testVoice);
  $('mr-follow').addEventListener('click', () => {
    S.follow = !S.follow;
    if (S.follow) R.followSuspended = false;
    storeSet('mr_follow', S.follow ? '1' : '0');
    refreshFollowBtn();
    if (S.follow && R.idx >= 0 && R.sentences[R.idx]) {
      try { R.sentences[R.idx].el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { /* ignore */ }
    }
    setStatus('Follow (auto-scroll to the sentence being read): ' + (S.follow ? 'on.' : 'off.'));
  });
  $('mr-rescan').addEventListener('click', () => {
    const n = extract();
    if (n) setStatus('Re-scanned: ' + n + ' sentences (' + totalChars().toLocaleString() + ' characters). Press ▶ Read, or click a highlighted sentence.');
    else setStatus('Re-scan found no readable article text on this page.', 'error');
  });

  // --- Tampermonkey menu commands -----------------------------------------------------------
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Muse Reader: Start / Pause reading', () => {
      openPanel();
      pauseToggle();
    });
    GM_registerMenuCommand('Muse Reader: Stop', () => stopReading());
    GM_registerMenuCommand('Muse Reader: Toggle panel', () => togglePanel());
  }

  // --- init -----------------------------------------------------------------------------------
  $('mr-provider').value = S.provider;
  $('mr-key-openai').value = S.keys.openai;
  $('mr-key-elevenlabs').value = S.keys.elevenlabs;
  $('mr-key-gemini').value = S.keys.gemini;
  $('mr-speed').value = String(S.speed);
  $('mr-speed-val').textContent = S.speed.toFixed(2) + '×';
  syncProviderUI();
  refreshFollowBtn();
  refreshTransport();
})();
