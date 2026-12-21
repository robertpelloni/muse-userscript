// ==UserScript==
// @name         Muse — learn hook (document-start companion)
// @version      1.1
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @description  Companion to "Muse — no scroll jump on send" (needs v3.38+). While a broadcast Learn is armed (the main script stores the armed token in localStorage when you click "Learn send action"), this hook watches the page's own outgoing requests from document-start — before the app's first script — and, when a POST/PUT/PATCH body carries the armed token, stores that request as the broadcast send template (localStorage museBroadcastTemplate) and consumes the arming. v1.1 closes the gaps v1.0 provably had (Dec 21, 2026: Robert armed, installed, reloaded — still no capture): (a) v1.0 had NO ReadableStream body handling, so a send posted as a stream read back as null and passed invisible — v1.1 captures stream bodies safely (Request.clone() where the send is a Request; a tee() substitution, armed sends only, where the stream sits in init.body — the caller's own stream is never read or disturbed); (b) v1.0 had NO WebSocket coverage at all — v1.1 wraps WebSocket sends while armed and records a sighting (localStorage museBroadcastWsSighting) so the panel can give the socket verdict instead of "no HTTP request captured"; (c) v1.0 could fail SILENTLY if it never executed in a tab at all (installed in Tampermonkey is not proof of running: page-realm user scripts can be blocked per-browser) — v1.1 checks in at load (sessionStorage + localStorage museLearnHookSeen) and keeps per-transport counters while armed (localStorage museLearnHookDiag), so the main script's panel can now distinguish "hook not running in this tab" from "hook running, send unseen" from "hook running, body unreadable". Every hook calls straight through to the original; every capture path is try/caught; unarmed traffic is never touched.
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
  var LS_SEEN = 'museLearnHookSeen';     // v1.1: execution check-in
  var LS_DIAG = 'museLearnHookDiag';     // v1.1: armed-traffic counters
  var LS_WS = 'museBroadcastWsSighting'; // v1.1: socket sighting record
  var HOOK_V = '1.1';
  var FRESH_MS = 24 * 60 * 60 * 1000;    // mirror the main script's window
  var UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  // v1.1 check-in: proof this hook EXECUTED, per tab (sessionStorage)
  // and per origin (localStorage). The main script's panel reads the
  // session copy to tell "not running in this tab" apart from every
  // other failure — v1.0 could not make that distinction at all.
  try {
    var seenRec = JSON.stringify({ v: HOOK_V, at: Date.now(),
                                   href: location.href });
    try { sessionStorage.setItem(LS_SEEN, seenRec); } catch (e) {}
    try { localStorage.setItem(LS_SEEN, seenRec); } catch (e) {}
  } catch (e) { /* check-in must never break the page */ }

  function armedRecord() {
    try {
      var raw = JSON.parse(localStorage.getItem(LS_LEARN) || 'null');
      if (raw && Array.isArray(raw.tokens) && raw.tokens.length &&
          Date.now() - (raw.armedAt || 0) < FRESH_MS) return raw;
    } catch (e) { /* no arming to serve */ }
    return null;
  }
  function armedTokens() {
    var rec = armedRecord();
    return rec ? rec.tokens : null;
  }

  // v1.1 counters: what this hook saw while armed, keyed to the
  // arming it served (a new arming resets the record). This is the
  // evidence the panel quotes when a send still isn't captured.
  function bumpDiag(kind, readable) {
    try {
      var rec = armedRecord();
      var d = null;
      try { d = JSON.parse(localStorage.getItem(LS_DIAG) || 'null'); }
      catch (e) { /* start fresh */ }
      if (!d || d.armedAt !== (rec && rec.armedAt)) {
        d = { armedAt: rec ? rec.armedAt : 0, fetch: 0, xhr: 0,
              beacon: 0, ws: 0, read: 0, unreadable: 0, shapes: [] };
      }
      if (kind && d[kind] != null) d[kind]++;
      if (readable === true) d.read++;
      if (readable === false) {
        d.unreadable++;
        if (kind && d.shapes.indexOf(kind) === -1 && d.shapes.length < 6)
          d.shapes.push(kind);
      }
      d.at = Date.now();
      localStorage.setItem(LS_DIAG, JSON.stringify(d));
    } catch (e) { /* diagnostics must never break the page */ }
  }

  function blobToText(blob) {
    if (typeof blob.text === 'function') return blob.text();
    // Older engines: FileReader is the only way to read a Blob.
    return new Promise(function (resolve, reject) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { reject(fr.error); };
        fr.readAsText(blob);
      } catch (e) { reject(e); }
    });
  }
  function streamToText(stream) {
    // Only ever called on streams THIS hook owns (a Request clone's
    // body or our own tee branch) — never on a caller's live stream.
    try {
      if (typeof Response !== 'undefined')
        return new Response(stream).text();
    } catch (e) { /* fall through to the manual reader */ }
    return (async function () {
      var reader = stream.getReader();
      var dec = new TextDecoder();
      var out = '';
      for (;;) {
        var step = await reader.read();
        if (step.done) break;
        out += dec.decode(step.value, { stream: true });
      }
      return out + dec.decode();
    })();
  }
  var isStream = function (b) {
    return !!b && typeof ReadableStream !== 'undefined' &&
           b instanceof ReadableStream;
  };

  // Same body shapes the main script normalizes (its v3.20 fix),
  // plus v1.1's owned-stream reading:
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
        return blobToText(body);
      if (body instanceof ArrayBuffer)
        return Promise.resolve(new TextDecoder().decode(body));
      if (typeof ArrayBuffer !== 'undefined' && ArrayBuffer.isView &&
          ArrayBuffer.isView(body))
        return Promise.resolve(new TextDecoder().decode(body));
      if (isStream(body)) return streamToText(body);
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
      var callInit = init;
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
          var isWrite = /^(POST|PUT|PATCH)$/i.test(method);
          if (isWrite) bumpDiag('fetch', null);
          var reqText = null;
          if ((!init || init.body == null) && input &&
              typeof input.clone === 'function') {
            // A Request clone tees internally: reading the clone
            // never disturbs the original send (streams included).
            try { reqText = input.clone().text(); } catch (e) { /* ignore */ }
          }
          var initBody = init ? init.body : null;
          if (initBody != null && isStream(initBody) && isWrite &&
              typeof initBody.tee === 'function') {
            // v1.1: a stream sitting in init.body cannot be read
            // in place — reading it would consume the caller's own
            // stream. tee() it: the fetch goes out on one branch
            // (byte-identical), capture reads the other. Armed
            // sends only; unarmed traffic keeps v1.0's pure
            // pass-through.
            try {
              var branches = initBody.tee();
              callInit = Object.assign({}, init, { body: branches[1] });
              reqText = streamToText(branches[0]);
              initBody = null;
            } catch (e) { /* tee failed: pass through untouched */ }
          }
          Promise.resolve()
            .then(function () {
              return initBody != null ? bodyToText(initBody) : reqText;
            })
            .then(function (body) {
              if (isWrite) bumpDiag(null, typeof body === 'string');
              if (body) considerCapture(method, url, headers, body);
            })
            .catch(function () { /* capture must never break the page */ });
        }
      } catch (e) { /* capture must never break the page */ }
      return origFetch.call(this, input, callInit);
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
          if (/^(POST|PUT|PATCH)$/i.test(method)) bumpDiag('xhr', null);
          bodyToText(body).then(function (text) {
            bumpDiag(null, typeof text === 'string');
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
            bumpDiag('beacon', null);
            bodyToText(data).then(function (text) {
              bumpDiag(null, typeof text === 'string');
              if (text) considerCapture('POST', String(url), {}, text);
            }).catch(function () { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origBeacon(url, data);
      };
    }
  } catch (e) { /* ignore */ }

  // WebSocket — v1.1: v1.0 wrapped nothing here, so a socket send
  // was indistinguishable from "no send at all". A socket frame
  // cannot be templated as an HTTP request, but while armed the
  // hook now counts frames and records a named sighting when one
  // carries an armed token; the main script's panel turns that
  // record into the socket verdict. Frames are never altered.
  try {
    var WS = window.WebSocket;
    if (WS && WS.prototype && typeof WS.prototype.send === 'function') {
      var origWsSend = WS.prototype.send;
      WS.prototype.send = function (data) {
        try {
          if (armedTokens()) {
            bumpDiag('ws', null);
            bodyToText(data).then(function (text) {
              if (!text) return;
              var toks = armedTokens();
              if (!toks) return;
              for (var i = 0; i < toks.length; i++) {
                if (toks[i] && text.indexOf(toks[i]) !== -1) {
                  try {
                    localStorage.setItem(LS_WS, JSON.stringify(
                      { at: Date.now(), token: toks[i] }));
                  } catch (e) { /* ignore */ }
                  break;
                }
              }
            }).catch(function () { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origWsSend.apply(this, arguments);
      };
    }
  } catch (e) { /* ignore */ }
})();
