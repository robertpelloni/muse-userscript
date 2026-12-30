# BUILD v3.53 — Report

**"Novel Interfaces"** — Robert's Dec 26, 2026 verbs (the
seed) and the Dec 27 design sketch's Phases 1–4, built as ONE
version on Dec 30, 2026 under his board-item-29 ruling
**"ship anyway, build"**: the sketch's RECOMMENDED defaults
stand in for the still-open line-item rulings R1–R6, and the
build ships despite the pending v3.52 Tampermonkey seat test.

Built by the workspace-main lane's subagent; **NOT published**
— no GitHub push, no connector calls. Main publishes after
review. `~/workspace/muse-userscript-repo/` untouched.

## The built file

- `muse-no-scroll-jump.user.js` — **@version 3.53**,
  496,502 bytes, sha256
  `3c852e7e87d864b5d849f20a31de38fac40e76b16f0b3c380dc658b0f89b796d`
- Input guarded by version AND hash, as v3.52's build did:
  v3.52, 433,831 bytes, sha256
  `d9202122c11121d3d6f148e8179d0b293cc5250e09b6c4c1930dbac02543980b`
  — preserved byte-identical as
  `muse-no-scroll-jump.user.js.bak-v3.52` before building.
- Build script: `build-v353.js` (guards, `replaceOnce`
  anchors, N1 insertion). `node --check` clean.
- The companion hook `muse-learn-hook.user.js` stays
  **v1.2, unchanged**.
- Structurally, v3.53 is v3.52 plus: the @version and
  @description lines, the build-identity strings (diag
  header/title, init line, choice-trace lines — the H-series
  bumps, same anchors as the v3.52 build), one new alias
  (`window.__museCatchup353 = window.__museCatchup347`), and
  ONE appended module — Novel Interfaces — inserted as a new
  inner IIFE just before the outer IIFE closes, in the file's
  established module pattern. Nothing else in the v3.52 body
  was touched.

## What changed, per phase

### Phase 1 — the calm verbs

- **POP** — a strip control (⤢) opens the message as a large
  card over the dimmed stream. Pop back (the card's button or
  a backdrop click) closes it; the scrollTop recorded at pop
  time is restored to the pixel **only if something actually
  moved it while the card was up** — an untouched stream is
  never written. The clone strips all script UI, so the card
  is the message and nothing else.
- **FADE** — per-message control (◐) cycles 100% → 60% →
  30% → 100% (CSS classes; hovering a faded message restores
  it fully, instantly). **Fade all above** (panel) fades
  everything above the reading anchor to 60%. Decay mode is
  BUILT but OFF (R5's recommended default): when Robert
  turns it on, messages the dwell store counts as read —
  read here as a conservative flat proxy, ≥4 s of dwell in
  the toolbox's own GM store, read-only — that sit above the
  reading top fade one step, never two; decay tracks its own
  fades (`cs.decayed`) so turning it off gives exactly those
  back.
- **HIDE** (the sketch's REMOVE) — strip control (✕) or a
  left swipe. Local view state only, never a server action:
  the message leaves the stream, a slim placeholder stands
  in its place ("message hidden — Undo"; Bobbi's hides read
  "message hidden by Bobbi"), collapsing to a thin line
  after 6 s. The panel's **hidden tray** lists every hidden
  message in the conversation with restore-one and
  restore-all.
- **RESET VIEW** — one click (panel, Tampermonkey menu, or
  the console handle) deletes the conversation's whole view
  state: hidden restored, fades cleared, bundles dissolved,
  order cleared, pop closed. The stream is exactly as the
  app made it.

### Phase 2 — structure

- **COMBINE** — two routes, per the sketch: drag a message's
  grip handle (⠿) onto another message's **middle band**, or
  select mode (▣ on each message, then "Combine selected" in
  the panel). The stack renders as one card with a count
  badge ("▸ 7 messages"); Expand shows the originals in
  place, each still individually poppable/fadable/hidable;
  Uncombine dissolves the stack and restores the members
  exactly. A message lives in one bundle: combining a member
  of an existing stack pulls it out first (an emptied stack
  dissolves).
- **REORDER** — the same grip, dropped on a target's **top or
  bottom edge band**, moves the message before/after it.
  Implemented as CSS `order` on the flex wrapper: DOM order
  never changes, so the index half of every message key —
  and therefore dwell, marks, bookmarks, and this layer's
  own state — stays valid. "Restore original order" is
  Reset View (or clearing the order via undo of a remote
  move).
- **PIN** — strip control (📌) or a right swipe. A pinned
  message carries an amber edge and **resists fade**: its
  effective fade level is 0 while pinned, whatever is
  stored; unpinning lets a stored fade show again.
- **Drag discipline** — a drag can start ONLY from the grip
  (never the bubble body, so text selection is untouched),
  after an 8 px intent threshold for the mouse and a 250 ms
  long-press on touch, so a scroll gesture — which moves
  early — never becomes a drag. No handler in the module
  ever `preventDefault`s a scroll gesture; a swipe engages
  only on clear horizontal intent (|dx| > 28 and > 2.2×|dy|)
  and fires past 90 px on release.

### Phase 3 — reach

- **JUMP-TO-N-BEHIND** — panel: a number, "Jump behind", and
  "N from the end". The jump drives the app's lazy-load with
  the dwell module's proven hunt (park at the far end, nudge
  the scroll listener, wait, recount; the beginning of the
  chat is proven by the same signature — scrollHeight |
  count | first key — unchanged for three stale rounds),
  tracking the reading anchor **by element**, so prepended
  history cannot move the target. It lands on exactly the
  Nth message behind the anchor (toolbox-style delta
  landing, flash highlight) and holds. If fewer than N
  exist, everything loads, the jump lands on the oldest, and
  the toast says so honestly ("only 20 behind exist —
  landed on the oldest"). The from-the-end variant loads
  fully, then lands N from the end, with the same honest
  ending. A progress note ("loading history… X of N
  behind") rides at the top of the screen; it never takes
  focus. Clicking Jump again mid-hunt cancels and restores
  the starting scrollTop exactly.
- One honest deviation from the sketch's letter: the sketch
  says the reading place must not move *until the jump
  fires*, but driving the app's lazy-load requires parking
  the scroller at the far end during the hunt — the same
  tradeoff the shipped dwell resume hunt already makes.
  What is guaranteed: a cancelled hunt restores the starting
  place to the pixel, and a completed hunt lands only on
  the commanded target.

### Phase 4 — Bobbi's hands (client side only)

- **Control channel client** — the Novel panel carries a
  bridge URL and token (genuine text fields; stored in the
  layer's own GM store, `museNovel353`). While a URL is set,
  the script polls it every 4 s with an
  `X-Muse-Bridge-Token` header and applies the returned
  queue: `{actions: [{id, type, …}]}` with types `hide`,
  `unhide`, `fade` (level), `pin`, `unpin`, `combine`
  (keys), `uncombine` (by member key), `moveBefore` /
  `moveAfter`, `result` (keys + title + text), and `reset`.
  Actions address messages by key — exact match, else the
  hash half, the dwell store's own fallback; unresolvable or
  unknown actions are refused, never guessed. Applied action
  ids are remembered (cap 200), so a re-polled queue applies
  nothing twice.
- **Batch result cards** are the `result` action: a card
  titled and bodied with Bobbi's result text, standing over
  the processed range (members collapsed under it,
  expandable, removable) — the script side of the sketch's
  §4 batch commands. Per R4 there is **no script-side
  parsing of typed chat commands**: Bobbi is the processor;
  the script only displays and targets.
- **Logged, marked, undoable** — every applied action is
  appended to a persisted action log (cap 50) rendered in
  the panel, with a summary and an undo record. Her work is
  marked in the UI: "combined by Bobbi" / "result card by
  Bobbi" tags on cards, "by Bobbi" on hide placeholders.
  **Undo Bobbi's last action** (panel button) applies the
  inverse of her most recent not-yet-undone action —
  including restoring a dissolved bundle's definition and a
  pre-move order snapshot — and marks the entry undone.
  Undoing all of them returns the view to pristine (proven
  in the suite). A remote `reset` is logged but carries no
  undo: a reset is a floor, not a step.

### The message-object layer (shared by all phases)

- **Identity is the toolbox's identity.** Keys are
  `fnv1a(cleanText(el).slice(0,1200)) + ':' + idx`, with
  `cleanText` excluding `[data-muse-ui]` subtrees — copied
  exactly — and a stamped `dataset.museKey` always wins, so
  this layer's state, the dwell store, marks, and bookmarks
  all name the same messages. State lookups fall back to the
  hash half exactly like the dwell store's
  `findByKeyWithHash` (ambiguous hash = refused). The suite
  asserts every layer key equals the element's stamped
  `dataset.museKey`.
- **State** lives in one GM object (`museNovel353`,
  localStorage fallback, toolbox-style corrupt-store write
  block), keyed per conversation by the toolbox's
  `convKey()`. Per conversation: hidden (with who/when),
  fades, decayed, pins, bundles, and the order list.
- **Place preservation** — every mutating verb runs inside
  an anchor-delta guard (the toolbox jumpToEl technique):
  record the topmost visible message and its offset, mutate,
  and if it moved, land the delta. In the harness a
  synchronous burst of every verb writes scrollTop **zero**
  times.
- **The layer switch** — panel toggle: off un-applies
  everything (displays, classes, order, strips, cards,
  placeholders) while keeping the stored state; on
  re-applies it. Off, the stream is exactly v3.52.
- **Surface** — a ✦ launcher (bottom-right, clear of the
  broadcast button) opens the Novel panel: layer + reset,
  jump controls, fade-all-above, select/combine, decay
  toggle, hidden tray, and the Bobbi bridge section (URL,
  token, save+poll, poll status, action log, undo). Two
  Tampermonkey menu commands mirror toggle/reset. All
  injected UI is `[data-muse-ui]`, so it never feeds message
  text hashes and the v3.49 focus net covers it; every
  control additionally press-guards its own mousedown, the
  v3.49 pattern. The handle `window.__museNovel353` exposes
  the verbs, state, jump, poll, and undo for the console and
  the tests.

### Design decisions worth naming

- **Reorder via CSS `order`, not DOM moves** — the only
  mechanism that reorders the view without invalidating the
  fnv+index identity every other system in the file keys
  on.
- **The strip is six small controls + the grip**, following
  the file's existing per-message mark-button idiom, visible
  on hover. "Fade all above *this one*" is implemented as
  fade-all-above-the-reading-anchor (panel), not a seventh
  per-message control.
- **The bridge contract is defined here** (queue JSON,
  action types, token header) because no bridge endpoint
  exists yet — building one is server work outside this
  task's scope. The client is complete against the contract
  and proven against a stubbed fetch; pointing it at a real
  bridge is a URL + token typed into the panel.
- **Unmodified PgUp/PgDn over the conversation remain the
  base scroll layer's**, exactly as shipped since v3.37 —
  the novel layer adds no keyboard or wheel interception of
  its own (asserted where the distinction is testable: over
  the novel panel, and for modified keys).
- **Decay's read test is a proxy** (≥4 s dwell from the
  toolbox store) rather than the toolbox's length-scaled
  threshold, which is not exported. Decay is OFF by default
  and one-step-only, so the proxy's blast radius is a
  60% fade Robert can clear with one click.

## Tests

### New: `tests-v353.js` — 103 passed, 0 failed

jsdom harness in the tests-v352 style (same buildTab,
geometry stubs, per-tab GM, pre-eval fetch stub; message
rects staged per scenario). Covers:

- **Statics** — @version 3.53, the novel + catchup-353
  handles, the module present, the hook still v1.2.
- **Identity** — 30/30 keys equal the elements' stamped
  `dataset.museKey`; strips on every message; panel +
  launcher attached.
- **Verbs** — hide → state/placeholder/GM persistence →
  placeholder undo; tray listing + restore-all; fade cycle
  1 → 2 → off with classes; pin suppressing a stored fade
  and unpin restoring it; fade-all-above stops exactly at
  the anchor.
- **Structure** — combine/expand/collapse/uncombine
  round-trip with **byte-identical key list before and
  after**; select-mode combine through the panel; reorder
  state + CSS order with **DOM order proven unchanged**;
  reset restoring original order.
- **Drag & swipe** — grip drag onto a middle band combines;
  grip drag to an edge band reorders; a press starting on
  the bubble **body** does nothing; swipe left hides, swipe
  right pins, a vertical gesture is ignored.
- **Pop** — overlay carries the message, focus stays in the
  composer, pop back restores a disturbed scrollTop to the
  recorded pixel.
- **Law** — a synchronous burst of hide/unhide/fade/pin/
  unpin/combine/uncombine/move/reset writes scrollTop
  **0 times**; wheel never default-prevented; PgDn over the
  panel and modified PgDn never default-prevented; focus
  remains in the composer across a control click.
- **Reset + layer** — reset clears every verb's state and
  DOM trace; layer off restores the app's own stream while
  keeping stored state; layer on re-applies it.
- **Persistence + isolation** — a fresh tab on the same
  chat (GM carried over) re-applies hidden state and its
  placeholder; a different chat is untouched.
- **Jump** — with a stubbed lazy loader (two 10-message
  batches prepended on scroll): jump 25 behind lands
  flashing on exactly the 25th message behind the anchor
  element; with no loader, jump 50 behind reports "only 20
  behind exist" and lands on the oldest; from-the-end lands
  5 from the end; a second click cancels and the scrollTop
  equals the starting value exactly.
- **Channel** — stubbed bridge fetch: hide/fade/combine/
  result/moveAfter/pin all applied, marked, and logged
  (6 entries, each with summary + undo); the result card
  carries its title and text; an unknown action type is
  refused; re-polling the same queue applies nothing twice;
  six undos return the view to pristine and a seventh says
  so honestly.
- **Decay** — OFF: a seeded dwell store fades nothing
  across a full scan tick. ON: read messages above the
  anchor fade to step 1, unread/below untouched. OFF again:
  decay's fades are given back. (The seed is refreshed
  through the wait because the toolbox re-saves its own
  store on its own ticks — on the real page that store is
  populated by the toolbox itself.)

### Regressions — all at their v3.52 levels

Adapted copies per the v3.52 method (each suite's
own-version assertions adjusted to 3.53; v349 @version-only;
v350's '-diag' strings mapped to the plain 3.53 forms;
v345's historical `.bak-v3.44` comparison input read from
the Dec 29 cleanup archive, where it now lives):

| suite | v3.52 level | v3.53 run |
|---|---|---|
| tests-v352 | 36 / 0 | **36 / 0** |
| tests-v351 | 59 / 0 | **59 / 0** |
| tests-v350 | 33 / 0 | **33 / 0** |
| tests-v349 | 113 / 0 | **113 / 0** |
| tests-v348 | 49 / 0 | **49 / 0** |
| tests-v347 | 32 / 0 | **32 / 0** |
| tests-v346 | 33 / 0 | **33 / 0** |
| tests-v345 | 29 / 1 (G5) | **29 / 1 (G5 only)** |
| tests-hook-v12 | 34 / 0 | **34 / 0** |

The single v345 failure is the known G5 geometry
spot-check ("PgUp from composer climbs one page"), inside
the suite's G5 section, identical at v3.50/v3.51/v3.52 —
not a new failure and not in code this build touched.

## Deliberately left out

- **Phase 5 (WebGL 3D stage / Bobbi puppetry)** — out of
  scope by the tasking ruling; separately ruled. Its
  absence is also stated in the shipped @description.
- **A bridge endpoint implementation** — Phase 4 here is
  the client, per the task. The queue contract is defined
  in the module header and this report; a bridge is a small
  server that accepts Bobbi's queued actions and serves
  them at the configured URL.
- **Bobbi's initiative automations** (R3's list: auto-
  combining her lane-report batches, auto-hiding her
  superseded drafts) — those are behaviors of the bridge/
  Bobbi side using the `combine`/`hide` actions; the client
  applies them, but nothing in the script originates them.
- **Touch-gesture polish** (drag ghost, swipe rubber-
  banding) — the gestures are functional and disciplined;
  the cosmetics wait for the seat test's verdict on the
  mechanics.
- **AngelAgent productization** of any phase — the sketch's
  §7 has it trailing the userscript by one seat-test pass
  per phase; nothing here pre-builds it.

## NOT claimed

- **Live seat behavior is NOT proven by any of this.** The
  harness is jsdom with staged geometry: rects do not move
  when the view scrolls, the app does not re-render,
  prepend, or fight back, and synthetic pointer events are
  not a ThinkPad trackpad. Whether pop/fade/hide/combine/
  reorder *feel* right — and whether the app's real lazy-
  load answers the hunt the way the stub does — is exactly
  what Robert's seat test decides, and the v3.52 seat test
  was still pending when this build was ordered. The
  sketch's own warning stands: of all the verbs, HIDE is
  the most likely to fail the seat test on scroll stability
  (its placeholder changes layout height); if it does, the
  diagnostic-first rule applies before any fix.
- **Focus behavior in a real browser** is asserted only to
  harness depth: jsdom does not move focus on synthetic
  mousedown the way a browser does, so "focus stayed in the
  composer" proves the module never *calls* anything that
  moves it and that its press guards are wired — the seat
  test is the proof that matters.
- **The bridge contract is untested against a real
  bridge**, because none exists yet; it is proven against
  the stubbed fetch in tests-v353 only.
- Nothing was published, pushed, or deployed; the repo at
  `~/workspace/muse-userscript-repo/` was not touched.
