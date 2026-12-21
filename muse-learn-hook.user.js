// ==UserScript==
// @name         Muse — learn hook (document-start companion)
// @version      1.0
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @description  Companion to "Muse — no scroll jump on send" (needs v3.36+). Does exactly one thing: while a broadcast Learn is armed (the main script stores the armed token in localStorage when you click "Learn send action"), this hook watches the page's own outgoing requests and, when a POST/PUT/PATCH body carries the armed token, stores that request as the broadcast send template (localStorage museBroadcastTemplate) and consumes the arming. It exists because the main script runs at document-idle — after the app has loaded — so an app that captured its own copy of fetch during startup sends through a reference the main script's hooks can never see; that is the Dec 20/21 failure where Learn tokens were sent but never flipped to Learned. This hook runs at document-start, in the page realm (@grant none), before the app's first script, so there is no earlier copy of fetch than the one it wraps. It never blocks, alters, or delays a request: every hook calls straight through to the original, and every capture path is try/caught.
// @match        https://muse.ai/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  // One install per page realm, however often Tampermonkey fires.
  if (window.__museLearnHook) return;
  window.__museLearnHook = true;

  var LS_LEARN = 'museBroadcastLearn';   // same keys the main script reads
  var LS_TPL = 'museBroadcastTemplate';
  var FRESH_MS = 24 * 60 * 60 * 1000;    // mirror the main script's v3.36 window
  var UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  function armedTokens() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_LEARN) || 'null');
      if (raw && Array.isArray(raw.tokens) && raw.tokens.length &&
          Date.now() - (raw.armedAt || 0) < FRESH_MS) return raw.tokens;
    } catch (e) { /* no arming to serve */ }
    return null;
  }

  // Same body shapes the main script normalizes (its v3.20 fix):
  // a send is not always a plain string in init.body.
  function bodyToText(body) {
    try {
      if (body == null) return Promise.resolve(null);
      if (typeof body === 'string') return Promise.resolve(body);
      if (typeof URLSearchParams !== 'undefined' &&
          body instanceof URLSearchParams)
        return Promise.resolve(body.toString());
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        var p = new URLSearchParams();
        body.forEach(function (v, k) {
          if (typeof v === 'string') p.append(k, v);
        });
        return Promise.resolve(p.toString());
      }
      if (typeof Blob !== 'undefined' && body instanceof Blob)
        return body.text();
      if (body instanceof ArrayBuffer)
        return Promise.resolve(new TextDecoder().decode(body));
      if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView &&
          ArrayBuffer.isView(body))
        return Promise.resolve(new TextDecoder().decode(body));
    } catch (e) { /* unreadable body: not our capture */ }
    return Promise.resolve(null);
  }

  // Same template shape the main script's considerCapture writes:
  // token -> {{TEXT}}, chat id (current URL first, else the body's
  // first UUID) -> {{CHAT_ID}} in body and URL.
  function considerCapture(method, url, headers, body) {
    try {
      if (!/^(POST|PUT|PATCH)$/i.test(method || '')) return;
      if (typeof body !== 'string') return;
      var toks = armedTokens();
      if (!toks) return;
      var token = null;
      for (var i = 0; i < toks.length; i++) {
        if (toks[i] && body.indexOf(toks[i]) !== -1) { token = toks[i]; break; }
      }
      if (!token) return;
      var m = location.pathname.match(UUID_RE) ||
              location.href.match(UUID_RE);
      var chatId = m ? m[0] : null;
      if (!chatId || body.indexOf(chatId) === -1) {
        var bm = body.match(new RegExp(UUID_RE.source, 'i'));
        chatId = bm ? bm[0] : chatId;
      }
      var tplBody = body.split(token).join('{{TEXT}}');
      var idInBody = !!(chatId && body.indexOf(chatId) !== -1);
      var idInUrl = !!(chatId && url.indexOf(chatId) !== -1);
      if (chatId) tplBody = tplBody.split(chatId).join('{{CHAT_ID}}');
      var tplUrl = chatId ? url.split(chatId).join('{{CHAT_ID}}') : url;
      localStorage.setItem(LS_TPL, JSON.stringify({
        url: tplUrl, method: String(method).toUpperCase(), headers: headers,
        body: tplBody, idInBody: idInBody, idInUrl: idInUrl,
        learnedAt: Date.now(), via: 'learn-hook'
      }));
      localStorage.removeItem(LS_LEARN); // the arming is consumed, in every tab
    } catch (e) { /* capture must never break the page */ }
  }

  // fetch — installed before the app loads, so the app's own
  // startup capture (if any) captures THIS wrapper, and the main
  // script's document-idle wrapper composes outside it.
  var origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (input, init) {
      try {
        if (armedTokens()) {
          var method = (init && init.method) ||
            (input && input.method) || 'GET';
          var url = typeof input === 'string' ? input :
            (input && input.url) || '';
          var headers = {};
          try {
            var h = (init && init.headers) || (input && input.headers);
            if (h) new Headers(h).forEach(function (v, k) {
              headers[k] = v;
            });
          } catch (e) { /* headers optional */ }
          var reqText = null;
          if ((!init || init.body == null) && input &&
              typeof input.clone === 'function') {
            try { reqText = input.clone().text(); } catch (e) { /* ignore */ }
          }
          var initBody = init ? init.body : null;
          Promise.resolve()
            .then(function () {
              return initBody != null ? bodyToText(initBody) : reqText;
            })
            .then(function (body) {
              if (body) considerCapture(method, url, headers, body);
            })
            .catch(function () { /* capture must never break the page */ });
        }
      } catch (e) { /* capture must never break the page */ }
      return origFetch.apply(this, arguments);
    };
  }

  // XHR — same treatment; open() records method+URL for send().
  var XP = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (XP && typeof XP.send === 'function' &&
      typeof XP.open === 'function') {
    var origOpen = XP.open;
    XP.open = function (method, url) {
      try { this.__museHookMethod = method; this.__museHookUrl = url; }
      catch (e) { /* ignore */ }
      return origOpen.apply(this, arguments);
    };
    var origSend = XP.send;
    XP.send = function (body) {
      try {
        if (armedTokens()) {
          var method = this.__museHookMethod || 'POST';
          var url = this.__museHookUrl || '';
          bodyToText(body).then(function (text) {
            if (text) considerCapture(method, url, {}, text);
          }).catch(function () { /* ignore */ });
        }
      } catch (e) { /* ignore */ }
      return origSend.apply(this, arguments);
    };
  }

  // sendBeacon — another shape a send can take.
  try {
    var nav = window.navigator;
    if (nav && typeof nav.sendBeacon === 'function') {
      var origBeacon = nav.sendBeacon.bind(nav);
      nav.sendBeacon = function (url, data) {
        try {
          if (armedTokens()) {
            bodyToText(data).then(function (text) {
              if (text) considerCapture('POST', String(url), {}, text);
            }).catch(function () { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origBeacon(url, data);
      };
    }
  } catch (e) { /* ignore */ }
})();
