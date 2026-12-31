# muse-userscript

A Tampermonkey userscript family for the Muse web app ([muse.ai](https://muse.ai)) that fixes scroll behavior and adds a working toolbox for long, multi-chat days: mark messages complete and jump back to them, text presets, a side-chat sessions checklist with broadcast, per-chat draft autosave, labeled bookmarks, an unread divider, in-conversation search, and per-chat scroll-position memory.

**Current published version: 3.54** — [`muse-no-scroll-jump.user.js`](muse-no-scroll-jump.user.js), published Dec 31, 2026 (499,647 bytes, sha256 `ab86490249974417b472540255ef801ef324b134c31d8cdba5b2c6d72cd43ad7`). Fixes the jump-to-bottom button's seat failure: every scroll landing is now an instant assignment, so a smooth-scroll scroller can no longer animate a landing and have the defensive hold cancel it (details in `BUILD-v3.54-REPORT.md`). Previous version 3.53 was published Dec 30, 2026 (GitHub `main` @ `ae6f3582`, 496,502 bytes, sha256 `3c852e7e87d864b5d849f20a31de38fac40e76b16f0b3c380dc658b0f89b796d`) and added the Novel Interfaces (below).

> **⚠ Local-clone warning:** a checked-out copy of this repo may be stale —
> v3.52 was published by a connector push directly to GitHub `main`, not
> through a local clone, and at least one local clone still carries v3.3.
> The source of truth is GitHub `main` (check `@version` in the file
> header) and the build workspace `~/workspace/userscript-v3/` — never a
> local clone's working tree.

## The family (5 scripts)

| Script | Version | Job |
|---|---|---|
| `muse-no-scroll-jump.user.js` | **3.54** | The main toolbox (below). |
| `muse-learn-hook.user.js` | 1.2 | Companion hook that captures the app's own send request (incl. WebSocket sends) so Broadcast Learn can replay it. Check-in based: the main script's panel names whether the hook is running, and in which tab. |
| `muse-reader.user.js` | 1.2 | Reader view for long conversations. |
| `auto-fit-zoom.user.js` | 1.0 | Auto-fit zoom for the chat surface. |
| `nvidia-spiral-logo.user.js` | — | Cosmetic: the NVIDIA spiral logo treatment. |

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser (Edge/Chrome/Firefox all work).
2. Open the raw script and Tampermonkey will offer to install it:
   **https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js**
   (Or: Tampermonkey dashboard → **Utilities → Install from URL**, paste that link.) Install the Learn hook the same way if you use Broadcast.
3. Visit [muse.ai](https://muse.ai) — the script activates automatically. A **🧰 Tools** button appears at the bottom right of the chat, and a **📣 Broadcast** button at the bottom left.
4. To update later, re-open the raw link and reinstall over the top; your stored data (marks, presets, bookmarks, drafts) is kept.

**Verification status (honest):** v3.54 is published on GitHub and its
full harness suite passes (71/71 new tests, incl. an animated-assignment
scroller model under which the old landing path is reproduced being
cancelled and the new one lands; every regression suite at its v3.53
level, incl. the one known G5 geometry spot-check failure in
tests-v345). Live behavior at Robert's seat is **not** claimed: the
closing verdict is his Tampermonkey update + seat test (update → scroll
up in a long conversation → tap ⬇ in the mic strip → the view lands on
the newest message and stays; for v3.53: exercise Pop / Fade / Hide /
Combine on a real conversation). Those tests were still pending as of
Dec 31, 2026.

### Novel Interfaces (new in v3.53)

The message column gains a view-only object layer (design:
`DESIGN-SKETCH-novel-interfaces-2026-12-27.md` in the build workspace;
built on Robert's Dec 30, 2026 ruling). Every message can be:

- **Popped** into a focused overlay card (and popped back to its exact
  place), **faded** in steps so the live conversation stays front
  (manual by default; automatic decay is built but OFF), **hidden**
  (click or swipe; undo placeholder + a hidden tray — hide is a local
  view state, never a deletion), **combined** with others into one
  count-badged card (drag by the grip handle, or select-mode;
  uncombine restores exactly), **reordered** locally via the same grip,
  and **pinned** so it resists fading.
- **Jump-to-N-behind** drives the app's lazy-loading and lands exactly
  on the Nth message back, reporting honestly when fewer exist.
- **Bobbi's hands:** the script polls a token-guarded local bridge
  (`bridge/bobbi-bridge.py` in the build workspace) and applies queued
  view actions from Bobbi — each logged, marked "by Bobbi", and
  one-click undoable. Batch results land as cards over the range they
  processed. The script never parses typed chat commands; Bobbi is the
  processor.
- **Reset View** restores the pristine stream in one click. With the
  layer unused, the stream behaves exactly as in v3.52. The WebGL 3D
  stage from the sketch is NOT in this build (separately ruled).

## What it does

### Scroll pin + jump-to-bottom (the original fix)
- When you send a message while scrolled up reading, the view **stays where you were** instead of jumping to the bottom — enforced every animation frame for ~1.2s, with the page's own programmatic scrolls to the pinned scroller blocked during the window.
- Clicking the chat's own jump-to-bottom control **releases** the pin and opens a short yield window so the jump actually lands (earlier versions fought it).
- Any deliberate scroll gesture (wheel, touch, scrollbar drag) releases the pin instantly. **Alt+P** toggles the pin on/off.

### The scroll/focus law (hard rules, all builds)
- Native controls are never broken: PgUp/PgDn, mouse wheel, and typing focus behave exactly as the app intends — the script adds no autojump, ever.
- Clicking any of the script's own controls never steals focus from the message composer (genuine text fields excepted).

### Mark complete + jump to last completed
- Hover any message → a small **✔** button marks it complete (click again to unmark). Completed messages are dimmed with a green left bar.
- **Jump to last ✔** (Tools panel or Tampermonkey menu) scrolls to the most recently marked message in document order and flashes it. This jump never arms the scroll pin — it releases any active pin through the same path a mouse wheel uses, then scrolls by direct position assignment.

### Presets
- **Save** the current composer text (or selected text) as a named preset; **Load** inserts a preset into the composer and fires the input events the app needs so its send button enables; **Delete** removes one. Managed from the Tools panel's Presets section and the Tampermonkey menu.

### Side-chat sessions checklist + broadcast
- The Tools panel lists the side-chat sessions found in the app's **rendered sidebar**, one checkbox each. **Archived sessions are excluded by default**; a *show archived* toggle includes them (shown dimmed/italic).
- **Broadcast preset to checked** delivers a saved preset to every checked session. True background send uses the 📣 Broadcast panel's one-time **Learn** step (it captures the app's own send request and replays it per chat). Without a learned template, the fallback opens each session in a tab with the preset on your clipboard — there is no other honest way for a userscript to send in the background.

### Broadcast Learn (rebuilt in v3.52)
Learn broke four times live (Dec 19, 20, 21 ×2, 24) before the Dec 24 audit
(`LEARN-AUDIT-2026-12-24.md` in the build workspace) and the v3.52 rebuild:

- **One shared, persisted arming/outcome record** across all tabs (v2
  record at `museBroadcastLearn`): arming in any tab **merges**, never
  overwrites, so tokens armed in other tabs survive with their own
  arming time/tab/chat metadata.
- **The verdict is persisted**, not held in the arming tab's memory: a
  90-second diagnostic outcome is written by the arming tab, with a
  105-second backstop pass by any tab if the arming tab closed or was
  throttled. Every tab's panel renders the persisted verdict.
- **A learn token never rides a composer draft:** token-shaped text
  (`BROADCAST-LEARN-…`) is excluded from draft autosave, stripped at
  draft restore, and bare-token drafts are purged once. An unarmed token
  rendered as a message gets a named panel verdict ("not armed — it may
  be an old one…") instead of silence.
- **Consumption is per-token and shared:** a capture consumes its token
  everywhere, and a guard refuses any capture whose token was armed at
  or before the stored template's learn time — so an app sync/echo of
  the token message can never overwrite a landed template.
- **Fail at arm time:** the armed panel states the companion hook's
  status from its own check-in ("running in this tab (v1.2)…" /
  "…checked in for another tab…" / "NOT running in any tab — a WebSocket
  send cannot be captured"). Missing machinery is named the moment Learn
  is clicked, not in a 90-second post-mortem.
- Token minting guarantees a six-character suffix.

### Draft autosave per chat
- Whatever you type in a composer is saved per conversation as you type. Come back to that chat with an empty composer and the draft is restored. Sending clears the draft. (Learn tokens are the one exclusion — see above.)

### Collapse above last completed
- One click folds every message above your last ✔ into a single line — *"N messages above your last ✔ — expand"* — and clicking that line restores them. With nothing marked, the button is disabled.

### Bookmarks with labels
- Hover a message → **★** stars it and prompts for an optional label. The Tools panel lists this chat's bookmarks (label, or the message's first words); clicking one scrolls to it and flashes it.

### Unread divider
- The script remembers which messages you have actually seen (a message counts as seen when it is rendered in the viewport while the tab is visible). On your next visit, a **"— new since you last looked —"** divider marks the first unseen message.

### In-conversation search
- A search box in the Tools panel finds text across the conversation's messages, with **Prev/Next** stepping, a hit counter, highlighting, and scroll-to-hit.

### Scroll-position memory per chat
- The script remembers your scroll anchor (top message + offset) per conversation and restores it when you return — but only if you haven't already scrolled yourself since arriving.

## Sync story

Everything the toolbox stores — completion marks, presets, bookmarks, session check states, drafts, read positions, scroll anchors — lives in **one object in Tampermonkey's per-script storage** (`GM_setValue`/`GM_getValue`). That means:

- It **survives restarts** and page reloads.
- If you enable **Tampermonkey's own cloud sync** (dashboard → Settings → Cloud), the storage rides along to your other machines/browsers automatically.
- **Export/Import** (Tools panel buttons or Tampermonkey menu) copies a JSON bundle — marks, presets, bookmarks, and session checks — to the clipboard for manual transfer or backup, and merges a pasted bundle back in. Drafts are intentionally not exported.

If `GM_*` storage is unavailable, the script falls back to `localStorage` for the same data (per-browser, no sync).

## Honest limits

- **Message identity is heuristic.** The app exposes no stable per-message ID the script can rely on, so a message is keyed by a hash of its text plus its index among the conversation's messages. If the app re-renders the same text at a different index, or a message's text is edited, a mark/bookmark can detach.
- **Sessions come from the rendered sidebar only.** If the app virtualizes or paginates the sidebar, only what's rendered is listed. Archived detection is heuristic (a container labelled "archiv*", or the archived view itself); archived chats that live in a view you never open won't appear until you open it and hit Refresh.
- **Search covers rendered messages.** In a virtualized history, messages the app hasn't loaded aren't searched — the hit counter reflects rendered messages only.
- **"Seen" means rendered in the viewport while the tab was visible.** Messages scrolled past off-screen or in a background tab aren't counted either way.
- **Background broadcast needs the one-time Learn step** (see above); it's the app's own request being replayed in your session, not a documented API.
- **Known open items (Dec 29, 2026):** the novel-interfaces design sketch
  (pop/combine/swipe/fade message interactions, 3D WebGL message column,
  batch commands, jump-to-X-messages-behind — `DESIGN-SKETCH-novel-interfaces-2026-12-27.md`
  in the build workspace) awaits Robert's rulings R1–R6 before any of it
  is built; audit items F6/F7/F8/F11 were deliberately left for a second
  pass in v3.52.

## Build & test

Builds are produced in `~/workspace/userscript-v3/` by the folder's
established pattern (`build-vNNN.js` generates the script, `tests-vNNN.js`
is its suite, `BUILD-vNNN-REPORT.md` is the build report; input guarded by
version AND sha256). Superseded build artifacts are archived under
`~/workspace/archive/2026-12-29-cleanup/userscript-v3-history/`. Publishing
is a connector push to GitHub `main` with byte-level read-back — the local
clone warning at the top of this README exists because a clone once
silently sat three versions behind the published file.

## License

Personal project — use at your own risk; the Muse web app can change its DOM at any time, and heuristic features may need adjusting when it does.
