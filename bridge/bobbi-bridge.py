#!/usr/bin/env python3
"""Bobbi Bridge — the userscript control channel (Novel Interfaces Phase 4).

A tiny token-guarded queue service. Bobbi (or any tool she drives) appends
view actions; the muse userscript polls and applies them locally in
Robert's browser. View-only by design: the action vocabulary can hide,
combine, reorder, fade, pin, and insert result cards — it cannot delete,
edit, or send anything.

Protocol:
  GET  /actions?since=<int>   header: X-Bridge-Token: <token>
       -> {"actions": [{"id": 1, "ts": ..., "type": "hide", ...}], "head": N}
  POST /actions               header: X-Bridge-Token: <token>
       body: one JSON action object (without id/ts; server assigns both)
       -> {"id": N}
  GET  /health                -> {"ok": true}   (no token; liveness only)

Action types — the vocabulary the v3.53 client actually applies (it
validates again; unknown types are ignored by the client and logged).
Keys are message keys (exact dataset.museKey, else its hash half):
  {"type":"hide","key":"<key>"}        {"type":"unhide","key":"<key>"}
  {"type":"fade","key":"<key>","level":0|1|2}
  {"type":"pin","key":"<key>"}         {"type":"unpin","key":"<key>"}
  {"type":"combine","keys":["<key>",...],"label":"optional card label"}
  {"type":"uncombine","key":"<anchor key of the bundle>"}
  {"type":"moveBefore","key":"<key>","target":"<key>"}
  {"type":"moveAfter","key":"<key>","target":"<key>"}
  {"type":"result","keys":["<key>",...],"title":"...","body":"..."}
  {"type":"reset"}

Config: bridge-config.json beside this file:
  {"host": "127.0.0.1", "port": 8797, "token": "<long random string>"}
Bind ONLY to a tailnet or LAN address in production — never 0.0.0.0 on a
public interface. Queue persists in bridge-queue.jsonl beside this file.
Stdlib only. Python 3.10+.
"""
import json, os, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

HERE = os.path.dirname(os.path.abspath(__file__))
CFG = json.load(open(os.path.join(HERE, "bridge-config.json")))
QUEUE = os.path.join(HERE, "bridge-queue.jsonl")
LOCK = threading.Lock()

def read_actions():
    if not os.path.exists(QUEUE):
        return []
    with open(QUEUE) as f:
        return [json.loads(line) for line in f if line.strip()]

class H(BaseHTTPRequestHandler):
    def _auth(self):
        return self.headers.get("X-Bridge-Token") == CFG["token"]
    def _send(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "X-Bridge-Token, Content-Type")
        self.end_headers()
        self.wfile.write(body)
    def do_OPTIONS(self):
        self._send(204, {})
    def do_GET(self):
        u = urlparse(self.path)
        if u.path == "/health":
            return self._send(200, {"ok": True})
        if u.path != "/actions" or not self._auth():
            return self._send(403, {"error": "forbidden"})
        since = int(parse_qs(u.query).get("since", ["0"])[0])
        acts = [a for a in read_actions() if a["id"] > since]
        head = max([a["id"] for a in read_actions()] or [0])
        self._send(200, {"actions": acts, "head": head})
    def do_POST(self):
        u = urlparse(self.path)
        if u.path != "/actions" or not self._auth():
            return self._send(403, {"error": "forbidden"})
        try:
            act = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            assert isinstance(act, dict) and "type" in act
        except Exception:
            return self._send(400, {"error": "bad action"})
        with LOCK:
            acts = read_actions()
            act["id"] = (acts[-1]["id"] + 1) if acts else 1
            from time import time
            act["ts"] = int(time())
            with open(QUEUE, "a") as f:
                f.write(json.dumps(act) + "\n")
        self._send(200, {"id": act["id"]})
    def log_message(self, *a):
        pass

if __name__ == "__main__":
    ThreadingHTTPServer((CFG["host"], CFG["port"]), H).serve_forever()
