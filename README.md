# muse-userscript

A Tampermonkey userscript for the Muse web app ([muse.ai](https://muse.ai)) that fixes scroll behavior and adds a working toolbox for long, multi-chat days: mark messages complete and jump back to them, text presets, a side-chat sessions checklist with broadcast, per-chat draft autosave, labeled bookmarks, an unread divider, in-conversation search, and per-chat scroll-position memory.

**Current version: 3.3** — [`muse-no-scroll-jump.user.js`](muse-no-scroll-jump.user.js)

## Install

1. Install [Tampermonkey](https://www.tampermonkey.net/) in your browser (Edge/Chrome/Firefox all work).
2. Open the raw script and Tampermonkey will offer to install it:
   **https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js**
   (Or: Tampermonkey dashboard → **Utilities → Install from URL**, paste that link.)
3. Visit [muse.ai](https://muse.ai) — the script activates automatically. A **🧰 Tools** button appears at the bottom right of the chat, and a **📣 Broadcast** button at the bottom left.
4. To update later, re-open the raw link and reinstall over the top; your stored data (marks, presets, bookmarks, drafts) is kept.

## What it does

### Scroll pin + jump-to-bottom (the original fix, v3.1)
- When you send a message while scrolled up reading, the view **stays where you were** instead of jumping to the bottom — enforced every animation frame, with the page's own programmatic scrolls to the pinned scroller blocked during the hold. The pin anchors to the topmost visible message (raw scroll position as fallback).
- **v3.3 fix — manual send no longer jumps to the bottom.** Two defects: send detection from the mouse depended on the button's label matching "send" (a "Submit"-labelled or icon-only button armed nothing, and an overlaying composer's send button could be misread as the jump-to-bottom control), and the hold was a flat ~1.2s — shorter than the gap between clicking send and the app scrolling when the reply starts. Detection now covers composer-container buttons and form submits, and the hold starts at 4s and extends while post-send activity (new content, blocked scrolls) continues, up to 2 minutes. Deliberate scroll gestures still release it instantly.
- Clicking the chat's own jump-to-bottom control **releases** the pin and opens a short yield window so the jump actually lands (earlier versions fought it).
- Any deliberate scroll gesture (wheel, touch, scrollbar drag) releases the pin instantly. **Alt+P** toggles the pin on/off.

### Mark complete + jump to last completed (v3.2)
- Hover any message → a small **✔** button marks it complete (click again to unmark). Completed messages are dimmed with a green left bar.
- **Jump to last ✔** (Tools panel or Tampermonkey menu) scrolls to the most recently marked message in document order and flashes it. This jump never arms the scroll pin — it releases any active pin through the same path a mouse wheel uses, then scrolls by direct position assignment.

### Presets
- **Save** the current composer text (or selected text) as a named preset; **Load** inserts a preset into the composer and fires the input events the app needs so its send button enables; **Delete** removes one. Managed from the Tools panel's Presets section and the Tampermonkey menu.

### Side-chat sessions checklist + broadcast
- The Tools panel lists the side-chat sessions found in the app's **rendered sidebar**, one checkbox each. **Archived sessions are excluded by default**; a *show archived* toggle includes them (shown dimmed/italic).
- **Broadcast preset to checked** delivers a saved preset to every checked session. True background send uses the 📣 Broadcast panel's one-time **Learn** step (it captures the app's own send request and replays it per chat). Without a learned template, the fallback opens each session in a tab with the preset on your clipboard — there is no other honest way for a userscript to send in the background.

### Draft autosave per chat
- Whatever you type in a composer is saved per conversation as you type. Come back to that chat with an empty composer and the draft is restored. Sending clears the draft.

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

## Vendored submodule: muse-auto-approve

`vendor/muse-auto-approve` is a git submodule pointing at [homieyangg/muse-auto-approve](https://github.com/homieyangg/muse-auto-approve) — a third-party Chrome extension (not by this repo's author) that clicks "Allow" on muse.ai approval cards, vendored here purely for convenience so it travels with the userscript. It is **not** part of the userscript and nothing in it runs as part of this project; consult its own README and license before installing it.

**Keeping it synced:** `sync/sync-submodules.sh` compares the pinned gitlink against upstream HEAD (dry run by default; `--apply` creates the bump commit through the GitHub API and verifies it by read-back). A daily scheduled check runs the same script and bumps the pointer when upstream moves.

## License

Personal project — use at your own risk; the Muse web app can change its DOM at any time, and heuristic features may need adjusting when it does.
