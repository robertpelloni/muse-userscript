// ==UserScript==
// @name         Muse — learn hook (document-start companion)
// @version      1.2
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-learn-hook.user.js
// @description  Companion to "Muse — no scroll jump on send" (needs v3.38+). While a broadcast Learn is armed (the main script stores the armed token in localStorage when you click "Learn send action"), this hook watches the page's own outgoing requests from document-start — before the app's first script — and, when a POST/PUT/PATCH body carries the armed token, stores that request as the broadcast send template (localStorage museBroadcastTemplate) and consumes the arming. v1.1 closes the gaps v1.0 provably had (Dec 21, 2026: Robert armed, installed, reloaded — still no capture): (a) v1.0 had NO ReadableStream body handling, so a send posted as a stream read back as null and passed invisible — v1.1 captures stream bodies safely (Request.clone() where the send is a Request; a tee() substitution, armed sends only, where the stream sits in init.body — the caller's own stream is never read or disturbed); (b) v1.0 had NO WebSocket coverage at all — v1.1 wraps WebSocket sends while armed and records a sighting (localStorage museBroadcastWsSighting) so the panel can give the socket verdict instead of "no HTTP request captured"; (c) v1.0 could fail SILENTLY if it never executed in a tab at all (installed in Tampermonkey is not proof of running: page-realm user scripts can be blocked per-browser) — v1.1 checks in at load (sessionStorage + localStorage museLearnHookSeen) and keeps per-transport counters while armed (localStorage museLearnHookDiag), so the main script's panel can now distinguish "hook not running in this tab" from "hook running, send unseen" from "hook running, body unreadable". Every hook calls straight through to the original; every capture path is try/caught; unarmed traffic is never touched. v1.2 (Dec 21, 2026, later): the socket is no longer just sighted — outgoing WebSocket payloads carrying an armed token are CAPTURED as the send action (localStorage museBroadcastTemplate with transport "websocket" and the frame's JSON shape recorded), and the hook retains the app's live socket (window.__museBroadcastLiveSocket) so the main script (v3.40+) can broadcast through the app's own connection. Frames are still never altered, and a capture still requires the token actually observed in an outgoing payload.
// @match        https://muse.ai/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  // One install per page realm, however often Tampermonkey fires.
  if (window.__museLearnHook) return;
  // Frame coverage: NO @noframes is set, deliberately — a
  // userscript runs in EVERY frame its @match covers, so a
  // same-origin subframe gets its own hook instance and its
  // captures land in the same origin localStorage the main
  // script reads. (A socket retained in another frame's
  // realm is not callable from this one; the live-socket
  // facade below is per-realm by nature.)
  window.__museLearnHook = true;

  var LS_LEARN = 'museBroadcastLearn';   // same keys the main script reads
  var LS_TPL = 'museBroadcastTemplate';
  var LS_SEEN = 'museLearnHookSeen';     // v1.1: execution check-in
  var LS_DIAG = 'museLearnHookDiag';     // v1.1: armed-traffic counters
  var LS_WS = 'museBroadcastWsSighting'; // v1.1: socket sighting record
  var HOOK_V = '1.2';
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

  // WebSocket — v1.2: v1.1 wrapped sends from document-start
  // and recorded a sighting, but a sighting is not a send
  // action. The live evidence (Dec 21 ~08:07 EST, token
  // BROADCAST-LEARN-NSBC1H, hook v1.1 running in the tab):
  // while armed the hook read both fetch bodies — the token
  // was in NEITHER — while NINE socket events fired. The send
  // travels by socket. So v1.2 does for the socket what the
  // HTTP paths do for fetch:
  //   * CAPTURE: an outgoing payload carrying an armed token
  //     is stored as the broadcast template (transport
  //     "websocket": the frame string with token -> {{TEXT}}
  //     and chat id -> {{CHAT_ID}}, the socket URL, and the
  //     frame's JSON shape — top-level keys plus the key whose
  //     string value carried the token). The arming is
  //     consumed, exactly as an HTTP capture consumes it.
  //     A capture still requires the token OBSERVED in an
  //     outgoing payload — never inferred from a sighting.
  //   * RETENTION: every socket the app opens is registered
  //     (construction is wrapped as well as send, so instances
  //     are known before their first frame), and the most
  //     recent OPEN one is published as
  //     window.__museBroadcastLiveSocket — a small facade
  //     (url / readyState / isOpen / send) the main script
  //     (v3.40+) broadcasts through, over the app's own live
  //     connection. The facade is per-realm: a socket retained
  //     by a subframe's hook instance is not callable from
  //     this frame (frame coverage note at the top of this
  //     file).
  // Frames are never altered; every path is try/caught;
  // unarmed traffic is counted only while armed, as before.
  var socketReg = []; // {ws, url, at} — most recent last
  function registerSocket(ws, url) {
    try {
      if (!ws) return;
      for (var i = 0; i < socketReg.length; i++) {
        if (socketReg[i].ws === ws) {
          socketReg[i].at = Date.now();
          return;
        }
      }
      socketReg.push({ ws: ws, url: url || ws.url || '',
                       at: Date.now() });
      if (socketReg.length > 8)
        socketReg.splice(0, socketReg.length - 8);
      try {
        ws.addEventListener('close', function () { pruneSockets(); });
      } catch (e) { /* bookkeeping only */ }
    } catch (e) { /* retention must never break the page */ }
  }
  function pruneSockets() {
    for (var i = socketReg.length - 1; i >= 0; i--) {
      try {
        if (socketReg[i].ws.readyState === 3)
          socketReg.splice(i, 1); // CLOSED is final
      } catch (e) { /* keep the entry */ }
    }
  }
  function bestSocket() {
    pruneSockets();
    var open = null, any = null;
    for (var i = 0; i < socketReg.length; i++) {
      any = socketReg[i];
      if (socketReg[i].ws.readyState === 1) open = socketReg[i];
    }
    return open || any; // most recent OPEN, else most recent
  }
  try {
    window.__museBroadcastLiveSocket = {
      v: HOOK_V,
      url: function () {
        var s = bestSocket();
        return s ? (s.ws.url || s.url || null) : null;
      },
      readyState: function () {
        var s = bestSocket();
        return s ? s.ws.readyState : 3;
      },
      isOpen: function () {
        var s = bestSocket();
        return !!s && s.ws.readyState === 1;
      },
      send: function (data) {
        var s = bestSocket();
        if (!s || s.ws.readyState !== 1) return false;
        s.ws.send(data);
        return true;
      }
    };
  } catch (e) { /* the facade is an offer, not a requirement */ }

  // The socket twin of considerCapture: same template
  // discipline (token -> {{TEXT}}, chat id -> {{CHAT_ID}} in
  // body and URL), plus the frame structure — whether the
  // payload parsed as a JSON object, its top-level keys, and
  // the key (one level down at most) whose string value held
  // the token — so the main script can compose a broadcast
  // frame of exactly the captured shape and the panel can say
  // what was learned.
  function considerWsCapture(socket, text) {
    try {
      if (typeof text !== 'string' || !text) return;
      var toks = armedTokens();
      if (!toks) return;
      var token = null;
      for (var i = 0; i < toks.length; i++) {
        if (toks[i] && text.indexOf(toks[i]) !== -1) {
          token = toks[i]; break;
        }
      }
      if (!token) return;
      // The v1.1 sighting record is still written first: if
      // the capture write below were to fail, the panel keeps
      // its socket verdict instead of silence.
      try {
        localStorage.setItem(LS_WS, JSON.stringify(
          { at: Date.now(), token: token }));
      } catch (e) { /* ignore */ }
      var sockUrl = '';
      try { sockUrl = (socket && socket.url) || ''; }
      catch (e) { /* ignore */ }
      var m = location.pathname.match(UUID_RE) ||
              location.href.match(UUID_RE);
      var chatId = m ? m[0] : null;
      if (!chatId || (text.indexOf(chatId) === -1 &&
                      sockUrl.indexOf(chatId) === -1)) {
        var bm = text.match(new RegExp(UUID_RE.source, 'i'));
        chatId = bm ? bm[0] : chatId;
      }
      var frameJson = false, frameKeys = null, textKey = null;
      try {
        var parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' &&
            !Array.isArray(parsed)) {
          frameJson = true;
          frameKeys = Object.keys(parsed).slice(0, 12);
          for (var k = 0; k < frameKeys.length && !textKey; k++) {
            var v = parsed[frameKeys[k]];
            if (typeof v === 'string' &&
                v.indexOf(token) !== -1) {
              textKey = frameKeys[k];
            } else if (v && typeof v === 'object' &&
                       !Array.isArray(v)) {
              var sub = Object.keys(v);
              for (var j = 0; j < sub.length; j++) {
                if (typeof v[sub[j]] === 'string' &&
                    v[sub[j]].indexOf(token) !== -1) {
                  textKey = frameKeys[k] + '.' + sub[j];
                  break;
                }
              }
            }
          }
        }
      } catch (e) { /* not JSON: a raw-string frame */ }
      var tplBody = text.split(token).join('{{TEXT}}');
      var idInBody = !!(chatId && text.indexOf(chatId) !== -1);
      var idInUrl = !!(chatId &&
                       sockUrl.indexOf(chatId) !== -1);
      if (chatId) tplBody = tplBody.split(chatId)
                                   .join('{{CHAT_ID}}');
      var tplUrl = chatId ? sockUrl.split(chatId)
                                   .join('{{CHAT_ID}}') : sockUrl;
      localStorage.setItem(LS_TPL, JSON.stringify({
        transport: 'websocket', url: tplUrl, body: tplBody,
        idInBody: idInBody, idInUrl: idInUrl,
        frameJson: frameJson, frameKeys: frameKeys,
        textKey: textKey,
        learnedAt: Date.now(), via: 'learn-hook-ws'
      }));
      localStorage.removeItem(LS_LEARN); // arming consumed
    } catch (e) { /* capture must never break the page */ }
  }

  try {
    var WS = window.WebSocket;
    if (WS && WS.prototype &&
        typeof WS.prototype.send === 'function') {
      var origWsSend = WS.prototype.send;
      WS.prototype.send = function (data) {
        try {
          registerSocket(this, this.url || '');
          if (armedTokens()) {
            bumpDiag('ws', null);
            var self = this;
            bodyToText(data).then(function (text) {
              bumpDiag(null, typeof text === 'string');
              if (text) considerWsCapture(self, text);
            }).catch(function () { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origWsSend.apply(this, arguments);
      };
      // Construction: the app must receive a real socket —
      // the wrapper returns the genuine instance (so
      // instanceof and the prototype chain are the app's
      // own) and merely registers it on the way past.
      var MuseWS = function (url, protocols) {
        var ws = protocols !== undefined
          ? new WS(url, protocols) : new WS(url);
        registerSocket(ws, String(url || ''));
        return ws;
      };
      MuseWS.prototype = WS.prototype;
      try {
        MuseWS.CONNECTING = WS.CONNECTING;
        MuseWS.OPEN = WS.OPEN;
        MuseWS.CLOSING = WS.CLOSING;
        MuseWS.CLOSED = WS.CLOSED;
      } catch (e) { /* constants are a courtesy */ }
      window.WebSocket = MuseWS;
    }
  } catch (e) { /* ignore */ }

})();
