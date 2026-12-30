# Bobbi Bridge — userscript control channel (Novel Interfaces Phase 4)

`bobbi-bridge.py` is the queue service the v3.53 userscript polls so Bobbi
can act on Robert's message column herself (hide / combine / reorder /
fade / pin / result cards — view-only, logged, undoable). Protocol is in
the script's docstring.

## State (Dec 30, 2026)
- Server written (stdlib Python, token-guarded) and verified locally on
  this VM: /health answers, unauthenticated reads get 403, POST appends
  with server-assigned id+timestamp, GET ?since= polls correctly.
- `bridge-config.json` (mode 600) holds host/port/token. The token is a
  secret: never commit it, never paste it in chat or memory. Robert sets
  the same token + endpoint URL in the userscript's Tools panel once.
- Currently bound to 127.0.0.1:8797 and running as a plain background
  process on the VM — a PROOF, not the deployment.

## Activation (remaining steps, in order)
1. Join this VM to Robert's tailnet via the Tailscale connector and set
   "host" in bridge-config.json to the VM's tailnet IP. NEVER bind
   0.0.0.0 on a public interface.
2. Run it as a durable service (systemd) so it survives VM replacement;
   a nohup process does not.
3. Robert opens the userscript Tools panel on his seat and enters the
   endpoint (http://<tailnet-ip>:8797) + token once (genuine text fields;
   stored in Tampermonkey GM storage).
4. Seat test: Bobbi queues a harmless action (e.g. fade one old message);
   Robert's column applies it with a "by Bobbi" mark and one-click undo.
