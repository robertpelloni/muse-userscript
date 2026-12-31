// ==UserScript==
// @name         Muse — no scroll jump on send
// @version      3.54
// @downloadURL  https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js
// @updateURL    https://raw.githubusercontent.com/robertpelloni/muse-userscript/main/muse-no-scroll-jump.user.js
// @description  Keeps your reading position when you send, plus (v3.31) a dwell-based place-keeper that replaces the old marks/bookmarks/reading-line: every message accrues on-screen time only while this window is visible and focused, an edge heat bar warms as dwell nears the read time for the message’s length, and the visible surface is two one-tap jumps — last unread (auto-loading older messages as needed) and bottom — backed by a skip guard that flags blocks of 20+ unread messages jumped past unread and a Review pass that loads the whole conversation and walks through everything missed. Also: text presets, a side-chat sessions checklist with broadcast, per-chat draft autosave (no longer steals focus), in-conversation search, an auto-approve module (toolbox toggle, on by default) that clicks Allow on Muse approval cards — preferring the \"Always allow\" variant when one is offered — and a builder-prompt template button (editable, inserts into the composer; default is the canonical builder prompt), small icon buttons beside the composer mic (v3.18) for broadcast, builder, last-unread and bottom, route-robust module init for side-chat pages (v3.19), broadcast Learn with cross-tab armed tokens (v3.25), and keyboard scrolling (PgUp/PgDn/Home/End/space/arrows) releases the scroll pin instead of fighting it (v3.31), and clicking a message marks it read — an explicit override on the dwell system, with clicks on links, buttons and other controls, and clicks ending a text selection, guarded out (v3.32), and (v3.33) the script NEVER scrolls on its own: the one-time auto-resume is abolished (it could re-arm on a chat switch and jump back to the first unread message unasked), every jump is a tap on the script's own controls — ↩ last unread now also as a pill at the top of the chat — the Review walk advances only on its Next tap, navigation keys can never be fought (the pin releases on PgUp/PgDn/Home/End/space/arrows wherever focus sits, and a keyboard scroll clears the arrival guard like a wheel scroll does), and the arrival watch re-checks for ~2.6 s so a late app autoscroll on an incoming message cannot steal his place unnoticed, and (v3.34) restores hold the EXACT scrollTop, pixel for pixel: the anchor message is visuals only (highlight and rail tick) and no scroll position is ever computed from an element, the jump path's scrollIntoView fallback is removed, and the PgUp/PgDn release is verified focus-independent — no editable exemption survives anywhere in the file, and (v3.35) explicit mark controls on the dwell store: a ✓ button in the mic strip and the fallback dock marks every loaded message read, and a small button on every message toggles just that message on a single click (read if unread, unread if read) or, on a double click, applies the clicked message's direction from the top of the conversation down to it — every mark action reports its outcome and count by toast, and none of them ever scrolls, and (v3.36) the broadcast Learn is wired to actually land: an armed token stays matchable for 24 hours instead of silently expiring after 10 minutes, the armed panel reports what its watcher has seen so far instead of a bare "Learning…", a token that renders as a sent message while no HTTP capture lands gets a named verdict within seconds instead of an endless wait, a template captured in any tab — or by the new document-start companion hook (muse-learn-hook.user.js), which wraps the page's fetch before the app can capture its own copy — flips every open panel to Learned on its own, and the Dec 21 token BROADCAST-LEARN-HS4161 is on record in LEARN-TOKENS.md as the send action's first learn arming, and (v3.37) the scroll layer is rebuilt as ONE three-rule model — wheel and PageUp/PageDown are captured only when they target the conversation scroller (the sidebar list, panels, inputs and nested scrollers keep their native scrolling) and the script applies the movement itself from the scroll geometry, one event one move; position-holding is purely defensive, cancelling app-initiated movement against the exact position you left and never initiating or correcting a move of yours; destination jumps land only when you tap them — and every chrome control (broadcast, builder, mark all read, last unread, bottom, review, reader, tools) is folded into ONE 🧰 icon beside the mic whose panel holds them all, and (v3.38) two Dec 21 live failures are fixed: the scroll layer NEVER eats an input it cannot act on — wheel and PageUp/PageDown are captured only when the planned move actually changes the conversation's scroll position, and pass through completely untouched when it cannot (a mis-detected or not-yet-scrollable scroller, or already resting at the boundary in the direction of travel) instead of being preventDefaulted into a dead key — and the broadcast Learn verdicts now read the companion hook's own evidence (muse-learn-hook v1.1: an execution check-in per tab, per-transport counters while armed, ReadableStream capture, WebSocket sighting), so a failed learn names which of those three states it is in instead of one undifferentiated 'no request captured'. (v3.39) The controls leave the toolbox and live in the interface: broadcast, builder, last unread, bottom, mark all read and review are icon buttons in the composer mic strip again (the Reader's icon un-hidden beside them), the last-unread pill is back at the top of the chat, in-chat search is a button in the chat header (before Invite) opening a find bar above the conversation, presets and the sessions checklist live inside the Broadcast panel they operate from, and reading heat, auto-approve, scroll control and export/import form a section at the foot of the sidebar — no floating toolbox icon, no catch-all panel; PageUp/PageDown and the wheel scroll the conversation while the composer is focused (plan-first as always: at the boundary the event passes through untouched, and modified page keys are never intercepted), and a composer focus keeper routes stray typing into the message box and restores its focus after a send, never stealing focus from another genuine input, a dialog, or a shortcut. (v3.40) The wheel/PgUp fight is closed at its three roots: the programmatic-scroll overrides no longer treat the app’s own scrollTo/scrollBy/scrollIntoView as yours during the post-gesture grace (a method call is never how your movement arrives), wheels and navigation keys mark the gesture before routing so passed-through native movement is attributed to you instead of being restored against, the defensive hold re-bases on content-growth compensation (history prepending) instead of restoring a stale absolute pixel, the browser’s own scroll anchoring is no longer disabled on the conversation, and the broadcast Learn can now learn a WebSocket send (companion hook v1.2): the frame shape is captured from the app’s own outgoing socket frame and broadcasts replay through the app’s live connection, with a named fallback when no socket is open. (v3.41) The bottom hold can no longer jump him to the bottom against an upward move: rule 2’s bottom glue checks direction first — an unattributed scroll that moved the view UP from the defended bottom is his escape with a missed attribution (a chained native scroll outliving the grace, a late-dispatched event, small-delta ticks inside the bottom band) and is adopted as the new hold, never snapped back to maxTop; the glue still follows content growth exactly as before. (v3.42) The defensive restore above the bottom band checks direction too: an unattributed scroll that moved the view UP and matches no growth compensation is his own late-arriving climb (a passed-through PgUp landing after the attribution grace, a chained wheel, a late-dispatched event) and is adopted as the new hold instead of being restored against — the second PgUp no longer snaps back to the first one’s landing, and late wheel movement mid-list is no longer undone; downward unattributed moves are still restored, so the defense against the app yanking him down is unchanged. (v3.43-diag) DIAGNOSTIC BUILD — no behavior change from v3.42: the scroll layer records every routing, hold and restore decision, plus position changes it did not cause, into a ring buffer; Alt+L dumps the log to the console and to an on-page panel with a Copy button, so one live session can name the remaining jump-to-bottom mechanism instead of a fourth round of guessing. (v3.44) The log named it: the conversation scroller is a reversed scroller (flex column-reverse) — scrollTop is 0 at the bottom and runs negative toward the top — while every clamp in the scroll layer assumed the standard 0-to-maxTop range, so any captured PgUp or wheel-up planned its landing at 0, the literal bottom, and the bottom test could never fire. The layer now detects the scroller’s geometry when it adopts it (a column-reverse computed style, or the first negative scrollTop it ever observes) and plans, clamps, tests the bottom and reads growth compensation in the detected geometry; standard scrollers behave exactly as before, and the diagnostic log stays (Alt+L), now recording the detected geometry on adoption. (v3.45) Two Dec 22 asks: the composer finders can no longer mistake the sidebar chat-search box for the message composer (nav/aside/search-role subtrees, search-like fields and chat-list regions are rejected in every finder, and stored drafts that are nothing but a bare email address — the residue of the search box being treated as the composer — are purged once), and an approval panel this script itself opened closes itself once no approval cards and no unclicked Review buttons remain. The bottom glue also tells content growth from an upward escape in reversed geometry, so resting near — not exactly on — the bottom no longer kills follow on the first streaming chunk. (v3.46) PageUp/PageDown are physics kicks: each press shoves the message list about a paragraph with momentum that stacks mid-glide, the glide decelerates slippery to a stop and rubber-bands off the top and bottom — spring, expo and jello easings, switchable in the Tampermonkey menu, off restores the v3.45 instant page move — and panels appearing or vanishing can no longer move your reading position (relayout guard), while a panel the auto-approver helped empty closes itself even when the app opened it. (v3.47) The catch-up reading system: while you are scrolled up reading history, a bar counts the unread messages below you — "You skipped N unread messages" — with Jump back, set bookmark (an explicit anchor on the message at the top of your view, ribbon-marked and kept per conversation), and set read down to here (marks the dwell read store from the top through the last message on screen); and when you send from up there, your message and the reply arrive in a layer docked above the composer that scrolls itself and dismisses on a click, so your reading place never moves. (v3.48) The preview layer can also be summoned on demand (a chip while you are scrolled up, or the Tampermonkey menu) and scrolled up through everything the main list has loaded, paging older messages in as clones; and every clone is keyed to its source message’s identity, so a message the app re-renders can never appear in the layer twice. (v3.49) Clicking any of the script’s own controls — Jump back, the preview chip, the mic-strip icons, all of them — never steals focus from the message box: the press is stopped before focus can move, the click still lands, and any control interaction that still leaves focus stranded on a button or the page body hands it straight back to the composer, so typing and PgUp/PgDn always land where they belong; genuine text fields (the app’s or the script’s own find/broadcast/builder boxes) keep their focus and their typing, untouched. (v3.50-diag) DIAGNOSTIC BUILD for the choice-button jump: clicking an options-widget choice button (or any other button in the conversation) records a [choice] trace in the Alt+L log — scroller geometry before, at, and 50/200/500/1000 ms after the click, the script’s own scroll decisions in that window, DOM mutation counts including the app’s sent-message re-render, and the focus throughout — closing with a verdict line that names the mechanism. No behavior changes: the trace only watches. (v3.51) The catch-up preview layer’s cloned controls now work: every interactive element in a clone is tagged with its ordinal among the source message’s own interactive elements, and clicking it forwards the click to the live original at that ordinal — buttons are clicked, typing targets are focused, cloned links open in a new tab — then the layer dismisses and focus returns to the message box; a source or target that has gone away is a logged no-op, never a click on a wrong element. (v3.52) Broadcast Learn is rebuilt around one shared, persisted arming/outcome record: arming in a second tab merges with the first tab’s tokens instead of orphaning them, a consumed token stops matching in every tab, a landed capture flips the panel in every tab (not only the arming one), the 90-second verdict is persisted and shown in any tab, arming states whether the companion hook is actually running in this tab, a learn token can no longer ride a composer draft, and a token sent while unarmed gets a named verdict instead of silence. (v3.53) The Novel Interfaces layer (Robert’s Dec 26 verbs, built Dec 30 on his “ship anyway, build”): every message becomes a view-object — POP it into a focused card and pop it back to the exact pixel, FADE it in steps (manual; decay built but off), HIDE it locally with an undo placeholder and a restore tray (hide is a view, never a deletion), COMBINE messages into a count-badged stack by drag-handle or select mode, REORDER the column by the same handle (CSS order — the record never changes), PIN against fade, JUMP exactly N messages behind (loading history as needed, and saying so when fewer exist), and a control channel through which Bobbi herself queues view actions (hide, combine, reorder, fade, batch result cards over their ranges) — every one logged, marked “by Bobbi”, and one-click undoable. All of it is local view state keyed by the same message identity as the dwell store, all of it restorable with one Reset View, and the layer is fully additive: off, the stream is exactly v3.52. The WebGL stage (Phase 5) is not in this build. (v3.54) Every scroll landing is now an instant assignment: each write the scroll layer makes on the conversation scroller forces the scroller’s scroll-behavior off for the instant of the write, so the app’s own smooth scrolling can no longer animate a landing. An animated landing left the defensive hold based at the jump’s starting position — the read-back after the write returns the pre-animation pixel — and when the animation’s later steps arrived outside the attribution window as unattributed downward moves, the hold’s restore wrote the start back and cancelled the jump. That was the jump-to-bottom button’s seat failure: the longest landing in the script was the one the restore could always catch. The dwell and Novel Interfaces fallback landings write instantly too, and Jump to bottom now asks the scroll layer for the exact bottom position in the detected geometry instead of relying on the clamp.
// @match        https://muse.ai/*
// @run-at       document-idle
// @grant        GM_setValue
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_setClipboard
// ==/UserScript==
(() => {
  try {
  // v3.2: the script declares GM_* grants, so Tampermonkey runs it
  // in a sandbox whose Element prototype is NOT the page's. The
  // prototype overrides below must patch the PAGE realm's Element
  // or the page's own scroll calls would slip past them — use
  // unsafeWindow when present.
  const PageElement =
    (typeof unsafeWindow !== 'undefined' && unsafeWindow.Element) || Element;

  // ==================================================================
  // v3.37 — THE SCROLL LAYER, REBUILT AS ONE MODEL (Robert, Dec 21,
  // 2026, three directives in one sitting):
  //
  //   "userscript still has weird jumping to message behavior when
  //    pgup/dwn, can you override its scrolling/positioning entirely
  //    and make it so it ONLY ever recalcs positions/moves on user
  //    scroll or user pgdn/up and capture pgdn/up globally in page
  //    and apply recalc movement yourself to make it rock solid"
  //   "capture mousewheel globaly and apply calc yourself"
  //   "but mousewheel on sidechat list applies there normally?"
  //   "Keep position-holding — only destination jumps need my tap"
  //
  // THE MODEL (three rules, in force order — rule 1 wins every
  // conflict):
  //
  // RULE 1 — USER INPUT MOVES THE VIEW, THROUGH THIS SCRIPT'S CALC
  // ONLY. Wheel and PageUp/PageDown are captured globally (capture
  // phase, at the window) and the native/app movement is suppressed
  // (preventDefault + stopPropagation); the script computes the
  // movement from the conversation scroller's real geometry and
  // applies it in ONE scrollTop assignment — one event, one move,
  // no animation, no inertia stacking, no second mover. Wheel:
  // deltaY respected as-is in pixel mode, line mode multiplied by
  // the scroller's line height, page mode by its clientHeight.
  // PgUp/PgDn: exactly one clientHeight per press. Scrollbar drags
  // and touch scrolls cannot be captured — they stay native and
  // are NEVER fought; the hold (rule 2) attributes their scroll
  // events to the user and re-bases on them.
  //
  // SCOPING (the sidechat-list rule): the capture engages ONLY
  // when the event's scrollable ancestry resolves to the
  // conversation scroller. Over any other scrollable region — the
  // sidebar chat list above all, but also panels, menus, dialogs,
  // text inputs, any nested scroller (a code block inside a
  // message included) — the event passes through completely
  // untouched: no capture, no preventDefault, no script movement,
  // that region scrolls natively as it always did. Same for keys:
  // PgUp/PgDn apply to the conversation only when focus is not
  // inside another scroller or an input/composer where the keys
  // belong to that control (in the composer they now behave
  // natively, exactly like the sidechat list — that is the Dec 21
  // 03:55 scoping, and it supersedes the v3.33 no-exemption stance,
  // which was about the pin fighting keys, a mechanism that no
  // longer exists).
  //
  // RULE 2 — POSITION-HOLDING IS DEFENSIVE ONLY. The position the
  // user is at (exact pixels, per the v3.34 ruling — never an
  // element, never a message top) is held against the APP: when a
  // scroll of the conversation scroller is attributable to neither
  // the user (rule 1, scrollbar/touch within their grace) nor an
  // authorized destination (rule 3), it is restored synchronously
  // in the capture-phase scroll listener, and the app's
  // programmatic scrollTo / scrollBy / scrollIntoView against the
  // conversation scroller are swallowed by the prototype overrides
  // below. Holding never initiates a destination of its own, and
  // it re-bases the instant the user moves — a held position can
  // never snap him back from anywhere he chose to go. If the held
  // position is the bottom, holding means staying glued to the
  // bottom as content grows (following the reply is the position
  // he chose), never dragging him down from somewhere above it.
  //
  // RULE 3 — DESTINATION JUMPS ARE TAP-GATED. A programmatic jump
  // to a specific destination (the app's jump-to-latest, a
  // jump-to-message or quoted-reply navigation, a "new messages"
  // pill) takes effect only when Robert's own tap/click stands
  // behind it: a trusted click on a bottom/latest/new-messages
  // control, on a choice control, or on any link/button inside the
  // conversation opens a short authorization window (DEST_MS)
  // during which the overrides stand down and the landing re-bases
  // the hold. The script's OWN jump controls (the toolbox's ↩ / ⬇
  // / Review jumps) land through this module's exposed land() —
  // they are taps by construction. An app-initiated destination
  // jump with no tap behind it is app movement under rule 2 and
  // is held off.
  //
  // WHAT WAS REMOVED (the whole v2.0–v3.36 pin apparatus): the
  // send/Enter/submit/choice-armed pin and its rAF hold loop, the
  // activity-extended hold windows and 120 s cap, the anchor
  // capture + text-hash re-find (a scroll position is never
  // computed from an element again — the last anchor-derived path
  // died with it), the save-point highlight + scrollbar rail +
  // jumpToSavePoint, the arrival guard (lastRead tracking, the
  // +350 ms deferred check and the v3.33 2.6 s arrival watch with
  // its timers), the pin MutationObserver that restored on DOM
  // change, the momentum grace, and the SCROLL_KEYS pin-release
  // handler. Every one of those either moved the view on a timer
  // or an observer, or decided a position from something other
  // than the user's own input — the two things tonight's model
  // forbids. There are NO timers, NO observers and NO animation
  // frames anywhere in this module: positions change only inside
  // event handlers (wheel / key / scroll / click / touch / mouse).
  //
  // v3.38 AMENDMENT to rule 1 (Dec 21, live failure: "scrolling
  // doesnt work at all pgdn/up netither anywhere"): capture is
  // now CONDITIONAL on a successful plan. The handlers compute
  // the clamped landing position first (plannedTop); only a plan
  // that actually changes the position earns preventDefault +
  // stopPropagation + applyMove. A plan that clamps to the
  // current position — boundary in the direction of travel, or a
  // degenerate scroller with clientHeight 0 — leaves the event
  // COMPLETELY untouched, so native scrolling (an ancestor
  // region, the document, the focused control) gets its chance
  // instead of the input dying between a suppressed default and
  // a no-op move. The script never eats an input it does not
  // successfully act on.
  //
  // v3.39 AMENDMENT (Dec 21, Robert’s live test of v3.38:
  // "i cannot pgup while focused in text box ... focus should
  // always be there ... should not have to click off box to
  // pgup/down or wheel scroll"): THE COMPOSER IS PART OF THE
  // CONVERSATION for rule 1. PageUp/PageDown pressed while
  // the chat composer holds focus, and wheel events over the
  // composer, route to the conversation scroller through the
  // same plan-first discipline — a real move is captured
  // and applied by the calc; at the boundary the event passes
  // through untouched and the composer keeps its native
  // behavior. Modified page keys (Ctrl/Meta chords, Shift
  // selection in the editable) are never intercepted. This
  // module still never moves FOCUS: the composer-focus
  // module at the end of the file owns focus, and scrolling
  // from the keyboard changes nothing about it — he
  // never has to click off the box, and never has to click
  // into it either.
  //
  // v3.40 AMENDMENT (Dec 21, ~08:10–08:20 EST — three
  // live reports on v3.39 in ten minutes: wheel jitter,
  // "scroll up wheel not work", "pgup bounces back"). One
  // cluster, three roots in this layer's holder machinery:
  // (1) the overrides authorized on the post-gesture grace
  // (an EVENTS concept) — a method call is never how HIS
  // move arrives, so the app's own scrollTo passed as his
  // during every gesture and rule 2 re-based at the app's
  // position; overrides now authorize on destinations only.
  // (2) Passed-through wheels/keys never marked the gesture,
  // so their chained/native movement was restored against;
  // attribution now precedes routing. (3) The hold restored
  // an absolute pixel even when the move was the platform
  // compensating for content inserted above — and adoption
  // had disabled the browser's own anchoring on the
  // scroller. Rule 2 re-bases on the compensation signature
  // now; the anchoring override is gone. Invariant
  // (tests-v340): the holder NEVER fires on his scroll.
  //
  // HONEST LIMITS: (a) a native scroll that lands within
  // USER_GRACE_MS after a genuine user gesture in the chat is
  // attributed to the user — an app scroll that happens to land
  // inside that window is held to the user's new position, not the
  // old one; that is the price of never fighting him, and it is
  // paid deliberately. (b) The destination window is a heuristic:
  // for DEST_MS after a qualifying tap, app movement is treated
  // as the tapped destination landing. (c) Identification of the
  // conversation scroller is the composer-anchored heuristic this
  // script has used since v3.9 (a copy of the toolbox's, kept
  // local for the same reason as before); when no conversation is
  // open the module is inert.
  //
  // v3.41 AMENDMENT (Dec 21, ~23:06 EST — Robert, live
  // after a reload onto v3.40: "laptop still cant scroll
  // up lmao it jumps to bottom"): the bottom glue in rule 2
  // fired on ANY unattributed scroll while holdAtBottom
  // was armed and set scrollTop = maxTop unconditionally —
  // it never checked the movement's direction or whether
  // content had grown, the two things its own comment
  // claims it answers. Growth below never lowers scrollTop,
  // so an unattributed move UP from the defended bottom is
  // his escape with a missed attribution (chained native
  // scroll outliving the grace; a scroll event dispatched
  // late on a loaded machine; small-delta ticks inside the
  // 80 px bottom band). The glue now adopts an upward move
  // as the new hold and only ever answers movement at or
  // below the defended position. It was the only automatic
  // writer of the bottom position in the file: every other
  // bottom landing is a tap. Follow-on-growth is unchanged.
  //
  // v3.42 AMENDMENT (Dec 22, ~00:01 EST — Robert, live on
  // reloaded v3.41: "pgup twice jumps to bottom", minutes
  // later "wheel doesnt scroll"; the wheel scrolls fine on
  // other websites in the same Edge, so the fault is in
  // this tab, not the machine): the direction check v3.41
  // added covered only the bottom glue. Rule 2's restore
  // section — the branch governing every position ABOVE
  // the bottom band — still restored ANY unattributed move
  // that matched no compensation signature, including his
  // own upward movement whose scroll event landed after
  // the 900 ms attribution grace (attribution is stamped
  // at input time; native, chained and animated movement
  // can land later — on a loaded machine, routinely). So
  // the first climb out of the bottom (adopted by the
  // glue) held, and the second climb (governed by the
  // restore) was snapped back to the first landing;
  // passed-through wheel movement mid-list was undone the
  // same way before it could accumulate. The restore now
  // applies the glue's reasoning to direction: an
  // unattributed move UP that is not a growth compensation
  // is his — the app has no such move (its autonomous
  // up-moves are exactly the compensations the signature
  // branches already adopt; its hostile moves are
  // downward) — and is adopted as the new hold. Downward
  // unattributed moves are still restored: the defense
  // this script exists for is intact.
  //
  // v3.43-diag (Dec 22, ~00:37 EST — Robert, live on
  // reloaded v3.42 with NOTHING streaming: "jumps to
  // bottom" — the third consecutive live survival of a
  // mechanism three source audits each proved real):
  // this build changes NO behavior. It instruments the
  // layer — scroller adoption, wheel/key routing with
  // deltas and plans, every rule-2 branch with its inputs
  // (growth, delta, attribution age, destination window,
  // hold before/after), the programmatic-scroll overrides,
  // rule-3 destination arming, the script’s own landings,
  // and, via a last-processed-position tracker, position
  // changes no script branch caused (flagged EXT), so an
  // app pin is distinguishable from a script restore in
  // one reading. Alt+L dumps the ring buffer to the
  // console and an on-page panel. The readout is
  // deliberately NOT a window.* handle: this script runs
  // in Tampermonkey’s sandbox world and its window is not
  // the page’s — the v3.41/v3.42 reports’ prescribed
  // console readout (window.__museScroll337.state())
  // cannot work from the page console, as Robert’s
  // TypeError tonight proved. console.log crosses the
  // boundary; the dump uses it, plus the panel.
  //
  // v3.44 AMENDMENT (Dec 22, ~01:02 EST — the diag
  // log named it): Robert’s Alt+L dump shows the
  // adopted scroller (div#hatch-chat-scroll) living
  // its whole life at NEGATIVE scrollTop: H=16185,
  // clientH=704, every position in [-616, 0], resting
  // at 0. It is a REVERSED scroller (flex
  // column-reverse): scrollTop 0 is the BOTTOM
  // (newest), and scrolling up into history runs
  // negative to -(scrollHeight - clientHeight). This
  // layer assumed standard geometry everywhere:
  // clampTop clamped every plan into [0, maxTop], so
  // a captured PgUp from any negative position
  // planned 0 — the literal bottom — and applyMove
  // slammed him home (“pgup twice jumps to bottom”:
  // press 1 passed through at the boundary and landed
  // natively, press 2 was captured into the slam);
  // captured wheel-up ticks planned 0 the same way,
  // zeroing each native fragment before it could
  // accumulate (“wheel doesnt scroll”); and
  // nearBottom computed scrollHeight - scrollTop -
  // clientHeight, which at the reversed bottom is
  // the whole span, so the bottom glue could never
  // arm (the dump’s state line reads
  // holdAtBottom=false at top=0). The v3.41/v3.42
  // direction checks could not cure any of this: they
  // reason about direction inside the same broken
  // coordinates. The layer now detects the geometry
  // when it adopts a scroller — the computed
  // flex-direction is column-reverse, or the first
  // negative scrollTop it observes on it (definitive:
  // a standard scroller’s scrollTop is never
  // negative) — and the planner, clampTop,
  // nearBottom, the glue target and the compensation
  // signatures all operate in the detected geometry
  // (loTop/hiTop). Movement deltas and step signs
  // were already geometry-invariant (up decreases
  // scrollTop in both worlds); only the range ends
  // and the bottom test were wrong. Standard
  // scrollers take the identical code paths with the
  // identical numbers as v3.42 — the suites encode
  // that. The diag log stays; adoption now records
  // the detected geometry.
  // ==================================================================

  // v3.6: storage access itself can THROW in some browser profiles
  // (Edge with storage blocked for the origin). All localStorage
  // use in this block goes through these shims; a blocked store
  // just means the toggle doesn't persist.
  const storeGet = k => {
    try { return localStorage.getItem(k); } catch (e) { return null; }
  };
  const storeSet = (k, v) => {
    try { localStorage.setItem(k, v); } catch (e) { /* non-fatal */ }
  };
  // The on/off switch keeps the v3.0-era key (and Alt+P) so an
  // existing setting carries over: OFF means the whole layer —
  // capture, hold, overrides — stands down and the page is native.
  let enabled = storeGet('museScrollPin') !== 'off';

  const BOTTOM_PX = 80;       // "at the bottom" band (unchanged)
  const USER_GRACE_MS = 900;  // native-scroll attribution window
  const DEST_MS = 2500;       // tap-authorized destination window
  // ---- v3.43-diag: scroll decision log ---------------------------
  // Ring buffer of one-line entries: '#seq +T.TTs [tag] details'.
  // dlog() must never throw into a handler and never moves the
  // view; it only records. diagLastTop is the last position this
  // layer processed (rule 2) or wrote (applyMove / adoption) on
  // the defended scroller — a scroll event arriving at any other
  // position is flagged EXT: the mover was native input, the
  // browser (anchoring/animation), or the app, and the entries
  // around it (input marks, attribution age, override calls)
  // say which. A move THIS layer makes is always a rule2 /
  // applyMove entry that says it wrote.
  const DIAG_MAX = 400;
  const diagLog = [];
  let diagSeq = 0;
  const diagT0 = Date.now();
  let diagLastTop = null;
  let diagOtherN = 0;
  const dlog = (tag, msg) => {
    try {
      diagSeq++;
      const t = ((Date.now() - diagT0) / 1000).toFixed(2);
      diagLog.push('#' + diagSeq + ' +' + t + 's [' + tag + '] ' + msg);
      if (diagLog.length > DIAG_MAX) diagLog.shift();
    } catch (e) { /* logging must never break the layer */ }
  };
  const descEl = el => {
    if (!el || el.nodeType !== 1) return String(el);
    let d = el.tagName.toLowerCase();
    if (el.id) d += '#' + el.id;
    const cls = ((el.getAttribute && el.getAttribute('class')) || '')
      .trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.');
    if (cls) d += '.' + cls;
    return d;
  };
  const diagArgs = args => {
    try {
      return JSON.stringify(args, (k, v) =>
        typeof v === 'function' ? '[fn]' : v).slice(0, 160);
    } catch (e) { return '[unserializable]'; }
  };
  // Side-effect-free state readout (reads the cache directly;
  // never adopts, never moves anything).
  const diagStateLine = () => {
    const cs = (csCache && csCache.isConnected) ? csCache : null;
    const sinceUser = lastUserAt ? (Date.now() - lastUserAt) : -1;
    const destIn = destUntil - Date.now();
    let st = 'enabled=' + enabled +
      ' holdTop=' + holdTop + ' holdH=' + holdH +
      ' holdAtBottom=' + holdAtBottom +
      ' sinceUserMs=' + (sinceUser < 0 ? 'never' : sinceUser) +
      ' destInMs=' + (destIn > 0 ? destIn : 0) +
      ' drag=' + dragScroll +
      ' geom=' + (csReversed ? 'reversed' : 'standard');
    if (cs) st += ' scroller=' + descEl(cs) +
      ' top=' + cs.scrollTop + ' H=' + cs.scrollHeight +
      ' clientH=' + cs.clientHeight + ' maxTop=' + maxTop(cs);
    else st += ' scroller(cache)=NONE';
    return st;
  };
  const diagText = () =>
    '[muse-diag] scroll decision log — v3.53 — ' +
    diagLog.length + ' entries (cap ' + DIAG_MAX + ')\n' +
    'state at dump: ' + diagStateLine() + '\n' +
    '----\n' + diagLog.join('\n');
  let diagPanel = null, diagPre = null;
  const diagShowPanel = text => {
    try {
      if (!diagPanel) {
        diagPanel = document.createElement('div');
        diagPanel.setAttribute('data-muse-ui', 'scroll-diag');
        diagPanel.style.cssText = 'position:fixed;top:12px;right:12px;' +
          'z-index:2147483000;width:min(880px,94vw);max-height:88vh;' +
          'display:flex;flex-direction:column;background:#111;color:#eee;' +
          'border:1px solid #555;border-radius:8px;padding:10px;' +
          'font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;' +
          'box-shadow:0 8px 32px rgba(0,0,0,.5)';
        const bar = document.createElement('div');
        bar.style.cssText = 'display:flex;gap:8px;align-items:center;' +
          'margin-bottom:8px';
        const title = document.createElement('span');
        title.textContent = 'muse scroll diag — v3.53';
        title.style.cssText = 'font-weight:700;margin-right:auto';
        bar.appendChild(title);
        const mkBtn = (label, fn) => {
          const b = document.createElement('button');
          b.textContent = label;
          b.style.cssText = 'background:#333;color:#eee;' +
            'border:1px solid #666;border-radius:6px;' +
            'padding:4px 10px;cursor:pointer;font:inherit';
          b.addEventListener('click', fn);
          return b;
        };
        bar.appendChild(mkBtn('Copy log', () => {
          const text = diagPre ? diagPre.textContent : '';
          const done = okk => toast(okk
            ? 'diag log copied — paste it into the chat'
            : 'copy failed — select the text in the panel, Ctrl+C');
          if (navigator.clipboard && navigator.clipboard.writeText)
            navigator.clipboard.writeText(text).then(
              () => done(true), () => done(false));
          else done(false);
        }));
        bar.appendChild(mkBtn('Clear', () => {
          diagLog.length = 0;
          dlog('diag', 'log cleared from the panel');
          if (diagPre) diagPre.textContent = diagText();
        }));
        bar.appendChild(mkBtn('Close', () => {
          diagPanel.style.display = 'none';
        }));
        diagPanel.appendChild(bar);
        diagPre = document.createElement('pre');
        diagPre.style.cssText = 'margin:0;overflow:auto;' +
          'white-space:pre-wrap;word-break:break-word;' +
          'user-select:text;-webkit-user-select:text';
        diagPanel.appendChild(diagPre);
        document.body.appendChild(diagPanel);
      }
      diagPre.textContent = text;
      diagPanel.style.display = 'flex';
    } catch (e) { /* the console dump already happened */ }
  };
  const diagDump = () => {
    const text = diagText();
    try { console.log(text); } catch (e) { /* ignore */ }
    diagShowPanel(text);
    dlog('diag', 'dump taken (' + diagLog.length + ' entries)');
    return text;
  };
  window.addEventListener('keydown', e => {
    if (e.altKey && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      diagDump();
    }
  }, true);
  try {
    if (typeof GM_registerMenuCommand === 'function')
      GM_registerMenuCommand('Muse: dump scroll diag log (Alt+L)',
        () => diagDump());
  } catch (e) { /* the menu command is a bonus path only */ }
  // Script-world handle for this script's OWN modules only. It
  // is NOT reachable from the page's DevTools console (sandbox
  // world) — Robert's readout is Alt+L above. (The v3.41/v3.42
  // reports prescribed window.__museScroll337.state() in the
  // page console; that cannot work — flagged in this build's
  // report as a defect in those instructions, not user error.)
  window.__museScrollDiag = {
    dump: diagDump,
    // v3.47: other modules (the catch-up section) log
    // into the same Alt+L ring buffer through here.
    log: (tag, msg) => dlog(tag, msg),
    clear: () => { diagLog.length = 0; dlog('diag', 'log cleared'); },
    state: diagStateLine,
    entries: () => diagLog.slice()
  };
  dlog('init', 'v3.53 capture live — Alt+L dumps the log');


  // ---- the conversation scroller --------------------------------
  // Composer-anchored identification (the v3.9 algorithm, copied
  // from the toolbox block as the pin block copied its own before
  // it): the sidebar never contains the composer, so anchoring on
  // it excludes the sidebar by construction.
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposerEl = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !el.closest('[data-muse-ui],[data-muse-bc-ui]') &&
                    !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const styleScrollable = el => {
    if (el.closest && el.closest('[data-muse-ui],[data-muse-bc-ui]'))
      return false;
    const s = getComputedStyle(el);
    return s.overflowY === 'auto' || s.overflowY === 'scroll';
  };
  const findConvScroller = () => {
    const ed = composerEl();
    if (!ed) return null;
    const navLike = el =>
      el.querySelectorAll('a[href*="/chat/"]').length >= 3;
    let node = ed.parentElement;
    for (let depth = 0; node && depth < 12; depth++,
         node = node.parentElement) {
      const pool = [];
      if (styleScrollable(node)) pool.push(node);
      node.querySelectorAll('div, main, section').forEach(el => {
        if (styleScrollable(el)) pool.push(el);
      });
      if (!pool.length) continue;
      const plain = pool.filter(el => !navLike(el));
      const cands = plain.length ? plain : pool;
      const over = cands.filter(el =>
        el.scrollHeight > el.clientHeight + 50);
      const pick = over.length ? over : cands;
      let best = null, area = 0;
      pick.forEach(el => {
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      });
      return best;
    }
    return null;
  };

  let csCache = null;      // the defended scroller element
  let csPrevAnchor = '';   // its overflow-anchor value before ours
  let holdTop = 0;         // the defended position (exact pixels)
  let holdAtBottom = false;
  let holdH = 0;           // scrollHeight when the hold was set
  // ---- v3.44: the scroller’s geometry -----------------------
  // maxTop is the scrollable SPAN (a length, never a
  // position): scrollHeight - clientHeight. Where the
  // positions LIVE depends on the geometry:
  //   standard — [0, span]: 0 is the top (oldest),
  //     span is the bottom (newest); the distance to
  //     the bottom is span - scrollTop.
  //   reversed (flex column-reverse — the live
  //     muse.ai conversation) — [-span, 0]: 0 is the
  //     BOTTOM (newest), -span is the top (oldest);
  //     the distance to the bottom is 0 - scrollTop.
  // Detection happens at adoption (computed style)
  // and self-corrects on observation (noteGeom): a
  // negative scrollTop is impossible on a standard
  // scroller, so the first one seen settles the
  // question. No probe writes: adoption never moves
  // the view.
  let csReversed = false;  // geometry of the defended scroller
  const styleReversed = el => {
    try {
      return getComputedStyle(el).flexDirection === 'column-reverse';
    } catch (e) { return false; }
  };
  const isReversed = el => {
    if (!el) return false;
    if (el === csCache) return csReversed;
    return styleReversed(el) || el.scrollTop < -0.5;
  };
  const noteGeom = el => {
    if (el && el === csCache && !csReversed && el.scrollTop < -0.5) {
      csReversed = true;
      dlog('adopt', 'geometry upgraded to REVERSED — negative' +
        ' scrollTop observed (top=' + el.scrollTop + ')');
    }
  };
  const maxTop = el => Math.max(0, el.scrollHeight - el.clientHeight);
  const loTop = el => isReversed(el) ? -maxTop(el) : 0;
  const hiTop = el => isReversed(el) ? 0 : maxTop(el);
  const nearBottom = el => hiTop(el) - el.scrollTop <= BOTTOM_PX;
  const clampTop = (el, v) =>
    Math.min(hiTop(el), Math.max(loTop(el), v));
  // v3.54: EVERY scroll write this layer makes on the
  // conversation scroller goes through here. A raw
  // scrollTop assignment on a scroller whose computed
  // scroll-behavior is smooth ANIMATES: the synchronous
  // read-back in applyMove then returns the pre-animation
  // position, the hold re-bases at the jump’s START, and
  // when the animation’s later steps arrive after the
  // attribution window as unattributed downward moves,
  // rule 2’s restore writes the start back — the landing
  // is cancelled (the jump-to-bottom seat failure: the
  // longest landing was the one the restore could always
  // catch). Forcing the inline scroll-behavior to
  // ’auto’ for the instant of the write makes the
  // assignment land exactly, whatever the stylesheet
  // says; the prior inline value is restored right after.
  const setTopInstant = (el, v) => {
    const prev = el.style.scrollBehavior;
    el.style.scrollBehavior = 'auto';
    el.scrollTop = v;
    el.style.scrollBehavior = prev || '';
  };

  // Adopt a scroller: the defended position becomes wherever it
  // already is — adoption NEVER moves the view.
  const adoptScroller = el => {
    if (csCache && csCache !== el && csCache.isConnected)
      csCache.style.overflowAnchor = csPrevAnchor || '';
    csCache = el;
    // v3.44: classify the geometry before anything
    // reads a position from this scroller.
    csReversed = styleReversed(el) || el.scrollTop < -0.5;
    csPrevAnchor = el.style.overflowAnchor || '';
    // v3.40: the browser's scroll anchoring is NO LONGER
    // disabled on the scroller. Through v3.39 adoption set
    // overflow-anchor: 'none' (the v3.34 trade): that
    // disarms the platform's stabilization exactly where
    // history prepends — the up direction — while rule 2
    // (v3.40) re-bases on compensation signatures, so the
    // two need not be enemies. An inline 'none' found
    // here is the old build's own write (the app styles
    // anchoring from CSS): clear it, or an upgraded tab
    // keeps the poisoned value.
    if (csPrevAnchor === 'none') {
      el.style.overflowAnchor = '';
      csPrevAnchor = '';
    }
    holdTop = el.scrollTop;
    holdH = el.scrollHeight;
    holdAtBottom = nearBottom(el);
    diagLastTop = el.scrollTop;
    dlog('adopt', 'scroller=' + descEl(el) + ' top=' + el.scrollTop +
      ' H=' + el.scrollHeight + ' clientH=' + el.clientHeight +
      ' maxTop=' + maxTop(el) + ' atBottom=' + holdAtBottom +
      ' geom=' + (csReversed ? 'reversed' : 'standard'));
  };
  const convScroller = () => {
    // v3.44: every handler resolves the scroller here
    // first, so a geometry the style check missed is
    // upgraded by the first negative position BEFORE
    // the event that revealed it is planned or judged.
    noteGeom(csCache);
    if (csCache && csCache.isConnected && styleScrollable(csCache))
      return csCache;
    const found = findConvScroller();
    if (found) {
      if (found !== csCache) adoptScroller(found);
      return found;
    }
    if (csCache && !csCache.isConnected) csCache = null;
    return csCache && csCache.isConnected ? csCache : null;
  };

  // ---- movement: the single script-owned path --------------------
  // Every script-applied move of the conversation — wheel step,
  // page step, toolbox jump landing — goes through applyMove:
  // one clamped assignment, then the hold re-bases on the landed
  // value (read back, because the browser clamps too).
  const applyMove = (el, top) => {
    const diagFrom = el.scrollTop;
    setTopInstant(el, clampTop(el, top));
    diagLastTop = el.scrollTop;
    dlog('applyMove', 'asked=' + top + ' from=' + diagFrom +
      ' landed=' + el.scrollTop + ' H=' + el.scrollHeight);
    if (csCache !== el) adoptScroller(el);
    holdTop = el.scrollTop;
    holdH = el.scrollHeight;
    holdAtBottom = nearBottom(el);
  };

  // v3.38 (Robert, Dec 21 ~07:27 EST, on v3.37 live: "scrolling
  // doesnt work at all pgdn/up netither anywhere"): the v3.37
  // handlers called preventDefault BEFORE knowing whether the
  // planned move could move anything. When the detected scroller
  // is degenerate (clientHeight 0 — a hidden or mis-picked
  // element) or already resting at the boundary in the direction
  // of travel, applyMove clamped to the position it already had:
  // the native movement was suppressed, the script's move was a
  // no-op, and the key/wheel died in the user's hands — everywhere
  // the capture engaged. The rule now, with no exceptions: an
  // input is captured ONLY when the planned move actually changes
  // the scroll position. plannedTop returns the clamped landing
  // position, or null when no move is possible (degenerate
  // scroller, or target already equals the current position) —
  // and null means the event passes through COMPLETELY untouched:
  // no preventDefault, no stopPropagation, native scrolling gets
  // its chance (an ancestor region, the document, the focused
  // control). A degenerate scroller also drops the cache, so the
  // next event re-runs detection instead of trusting the bad pick.
  const plannedTop = (el, delta) => {
    if (!el || !(el.clientHeight > 0) || !delta) return null;
    const t = clampTop(el, el.scrollTop + delta);
    return t === el.scrollTop ? null : t;
  };
  const dropIfDegenerate = el => {
    if (el && !(el.clientHeight > 0) && csCache === el)
      csCache = null;
  };

  // ---- v3.46: THE PHYSICS LAYER (Robert, Dec 23 ~00:55 EST) --
  // "make it like slippery bouncy and decel to a stop lets
  // try various easing techniques, pgup/down should just
  // really push it about a paragraph's worth of content,
  // and each keypress adds another physics kick to the
  // action" + "bounce off the bottom like a rubberband
  // jello slinky ball".
  //
  // MODEL: PageUp/PageDown no longer plan a landing. A
  // press is an IMPULSE into a velocity; a
  // requestAnimationFrame loop integrates the glide and
  // writes through physWrite (applyMove's bookkeeping
  // twin: clamped assignment, hold re-base, diagLastTop)
  // and stamps noteUser() EVERY FRAME, so rule 2 reads
  // the glide's own scroll events as his gesture
  // unfolding (the ATTRIBUTED branch) and never restores
  // against them — the down-glide's second half included,
  // which an unattributed downward move would otherwise
  // be restored against. The loop stops the moment the
  // glide settles: no idle rAF, no CPU burn at rest.
  //
  // GEOMETRY: impulses are scrollTop deltas — PageDown
  // is +delta, PageUp is -delta, in BOTH geometries (the
  // v3.44 invariant). Range ends come from loTop/hiTop:
  // in the live REVERSED geometry a PageUp kick drives
  // scrollTop negative toward -span (history), the
  // bottom bound is 0, and the top bound is -span. No
  // sign in this layer is assumed; all of them are read
  // off the v3.44 helpers.
  //
  // THE BAND: scrollTop cannot leave [loTop, hiTop] —
  // the browser clamps it. The rubber band is therefore
  // VISUAL: residual velocity at a bound converts into
  // an overshoot value integrated by a spring, rendered
  // as translateY on the scroller element (screen-space
  // mirror of the scroll delta: overshoot toward the
  // bottom shifts the content up). Transforms do not
  // move layout, the hold never sees them, and the
  // element's own pre-existing transform (if any) is
  // preserved and restored. If the app ever puts its
  // own transform on the scroller mid-glide the band
  // simply composes on top of the saved value.
  //
  // MODES (PHYS_MODE default + live switch in the
  // Tampermonkey menu, persisted as museScrollPhysMode):
  //   'spring' — DEFAULT. Friction glide (exponential
  //     decay, slippery, decelerates to a stop) + the
  //     band at both ends, damping zeta ~0.33: two or
  //     three visible oscillations, then rest.
  //   'expo' — easeOutExpo-style: a harder friction
  //     constant, shorter travel per kick, and NO band:
  //     velocity dies at the wall. The calm option.
  //   'jello' — easeOutBack: the glide is a spring
  //     toward a TARGET (each kick pushes the target
  //     another paragraph), so the position itself
  //     overshoots its destination and wobbles in,
  //     mid-list too; at the walls the band runs
  //     wobblier (zeta ~0.19) and the velocity bounces.
  //   'off' — no physics: the key handler runs the
  //     v3.45 instant one-page move byte-for-byte.
  // TUNABLES: one kick from rest travels about
  // PARAGRAPH_LINES lines of content (impulse =
  // paragraph x friction, so travel = impulse/friction
  // = the paragraph, whatever the friction constant).
  // Kicks stack: pressing again mid-glide adds its
  // impulse to the live velocity/target. VMAX clamps
  // the fling.
  const PHYS = {
    PARAGRAPH_LINES: 5,   // one kick ~ this many lines
    FRICTION: 3.4,        // 1/s, spring-mode glide decay
    EXPO_FRICTION: 5.4,   // 1/s, expo-mode decay
    VMAX: 6500,           // px/s, fling clamp
    SPRING_K: 130,        // band stiffness (1/s^2)
    SPRING_C: 7.5,        // band damping, spring mode
    SPRING_C_JELLO: 5.4,  // band damping, jello mode
    JELLO_K: 30,          // jello target-spring stiffness
    JELLO_C: 2.6,         // jello target-spring damping
    MODE_KEY: 'museScrollPhysMode'
  };
  let physMode = storeGet(PHYS.MODE_KEY) || 'spring';
  if (['spring', 'expo', 'jello', 'off'].indexOf(physMode) < 0)
    physMode = 'spring';
  const phys = { on: false, el: null, v: 0, target: null,
    over: 0, overV: 0, raf: 0, lastT: 0, savedTransform: '' };
  const physTransform = over => {
    const el = phys.el;
    if (!el) return;
    const t = over === 0 ? phys.savedTransform
      : (phys.savedTransform ? phys.savedTransform + ' ' : '') +
        'translateY(' + (-over) + 'px)';
    if (el.style.transform !== t) el.style.transform = t;
  };
  const physWrite = (el, pos) => {
    setTopInstant(el, clampTop(el, pos));
    diagLastTop = el.scrollTop;
    if (csCache !== el) adoptScroller(el);
    holdTop = el.scrollTop;
    holdH = el.scrollHeight;
    holdAtBottom = nearBottom(el);
  };
  const physStop = reason => {
    if (phys.raf) cancelAnimationFrame(phys.raf);
    phys.raf = 0;
    if (phys.on && phys.el) {
      phys.over = 0;
      phys.overV = 0;
      physTransform(0); // restore the element's own transform
      dlog('phys', 'stop (' + reason + ') top=' +
        phys.el.scrollTop + ' mode=' + physMode);
    }
    phys.on = false;
    phys.v = 0;
    phys.target = null;
    phys.over = 0;
    phys.overV = 0;
  };
  const physCancel = reason => { if (phys.on) physStop(reason); };
  const physFrame = now => {
    if (!phys.on) return;
    const el = phys.el;
    if (!el || !el.isConnected || !enabled) {
      physStop('gone');
      return;
    }
    let dt = (now - phys.lastT) / 1000;
    phys.lastT = now;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    noteUser(); // the glide is his gesture, still unfolding
    const lo = loTop(el), hi = hiTop(el);
    // The band: an underdamped spring on the overshoot,
    // shared by the spring and jello modes.
    const springOver = () => {
      if (phys.over === 0 && phys.overV === 0) return;
      const c = physMode === 'jello'
        ? PHYS.SPRING_C_JELLO : PHYS.SPRING_C;
      phys.overV +=
        (-PHYS.SPRING_K * phys.over - c * phys.overV) * dt;
      phys.over += phys.overV * dt;
      if (Math.abs(phys.over) < 0.4 && Math.abs(phys.overV) < 9) {
        phys.over = 0;
        phys.overV = 0;
      }
      physTransform(phys.over);
    };
    if (physMode === 'jello' && phys.target !== null) {
      // easeOutBack character: spring toward the target;
      // the position overshoots the destination itself.
      const pos = el.scrollTop;
      phys.v += (PHYS.JELLO_K * (phys.target - pos) -
                 PHYS.JELLO_C * phys.v) * dt;
      let np = pos + phys.v * dt;
      if (np < lo || np > hi) {
        const bound = np < lo ? lo : hi;
        phys.overV = phys.v;      // the band takes the speed
        phys.v = -phys.v * 0.3;   // and the position bounces
        phys.target = bound;
        np = bound;
      }
      physWrite(el, np);
      springOver();
      if (Math.abs(phys.target - el.scrollTop) < 0.6 &&
          Math.abs(phys.v) < 12 &&
          phys.over === 0 && phys.overV === 0) {
        physStop('settled');
        return;
      }
    } else {
      // Friction glide: slippery, decelerates to a stop.
      const fric = physMode === 'expo'
        ? PHYS.EXPO_FRICTION : PHYS.FRICTION;
      let pos = el.scrollTop + phys.v * dt;
      phys.v *= Math.exp(-fric * dt);
      if (pos < lo || pos > hi) {
        const bound = pos < lo ? lo : hi;
        if (physMode === 'spring') phys.overV = phys.v;
        phys.v = 0;
        pos = bound;
      }
      physWrite(el, pos);
      springOver();
      if (Math.abs(phys.v) < 9 &&
          phys.over === 0 && phys.overV === 0) {
        physStop('settled');
        return;
      }
    }
    if (phys.on) phys.raf = requestAnimationFrame(physFrame);
  };
  const physKick = (el, dir) => {
    if (physMode === 'off' || !el || !(el.clientHeight > 0))
      return false;
    const para = PHYS.PARAGRAPH_LINES * linePx(el);
    if (!phys.on || phys.el !== el) {
      phys.el = el;
      phys.v = 0;
      phys.over = 0;
      phys.overV = 0;
      phys.target = el.scrollTop;
      phys.savedTransform = el.style.transform || '';
      phys.on = true;
      phys.lastT = performance.now();
      phys.raf = requestAnimationFrame(physFrame);
      dlog('phys', 'glide start top=' + el.scrollTop +
        ' mode=' + physMode + ' geom=' +
        (isReversed(el) ? 'reversed' : 'standard'));
    }
    // A kick AWAY from a stretched band releases it first.
    if (phys.over !== 0 && (dir > 0) !== (phys.over > 0)) {
      phys.over = 0;
      phys.overV = 0;
      physTransform(0);
    }
    if (physMode === 'jello') {
      const tLo = loTop(el) - 2 * para;
      const tHi = hiTop(el) + 2 * para;
      phys.target = Math.max(tLo, Math.min(tHi,
        (phys.target === null ? el.scrollTop : phys.target) +
          dir * para));
      phys.v += dir * para * 2.2;
    } else {
      const fric = physMode === 'expo'
        ? PHYS.EXPO_FRICTION : PHYS.FRICTION;
      phys.v += dir * para * fric; // travel from rest ~ para
    }
    phys.v = Math.max(-PHYS.VMAX, Math.min(PHYS.VMAX, phys.v));
    noteUser();
    dlog('phys', 'kick dir=' + dir + ' v=' + Math.round(phys.v) +
      ' para=' + Math.round(para) + ' top=' + el.scrollTop);
    return true;
  };
  const physSetMode = m => {
    if (['spring', 'expo', 'jello', 'off'].indexOf(m) < 0)
      return physMode;
    physCancel('mode-change');
    physMode = m;
    storeSet(PHYS.MODE_KEY, m);
    dlog('phys', 'mode set to ' + m);
    toast('scroll physics: ' + m);
    return physMode;
  };
  try {
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand(
        'Muse: scroll physics — rubber-band spring',
        () => physSetMode('spring'));
      GM_registerMenuCommand(
        'Muse: scroll physics — expo decel (no bounce)',
        () => physSetMode('expo'));
      GM_registerMenuCommand(
        'Muse: scroll physics — jello (easeOutBack)',
        () => physSetMode('jello'));
      GM_registerMenuCommand(
        'Muse: scroll physics — OFF (v3.45 instant page)',
        () => physSetMode('off'));
    }
  } catch (e) { /* menu commands are a bonus path only */ }


  let lastUserAt = 0;   // last genuine user-input timestamp
  let destUntil = 0;    // tap-authorized destination window expiry
  // v3.46: relayout guard expiry — while armed, rule 2
  // holds the defended position against panel-reflow
  // fallout in BOTH directions (see the guard branch).
  let relayoutUntil = 0;
  const armRelayoutGuard = ms => {
    relayoutUntil = Date.now() + (ms || 1400);
    dlog('rule2', 'relayout guard ARMED for ' + (ms || 1400) +
      'ms — panel flux');
  };
  let dragScroll = false; // scrollbar drag in progress
  const noteUser = () => { lastUserAt = Date.now(); };
  const userAttributed = () =>
    dragScroll || Date.now() - lastUserAt <= USER_GRACE_MS ||
    Date.now() < destUntil;

  // ---- event scoping (the sidechat-list rule) --------------------
  const PASS = { pass: true }; // sentinel: leave the event alone
  const elScrollable = el => {
    if (!el || el.nodeType !== 1) return false;
    if (el === document.body || el === document.documentElement)
      return false;
    if (el.scrollHeight <= el.clientHeight + 1) return false;
    const s = getComputedStyle(el);
    if (s.overflowY === 'auto' || s.overflowY === 'scroll') return true;
    // Textareas and editables scroll internally even where the
    // computed overflow reports otherwise.
    if (el.tagName === 'TEXTAREA' || el.isContentEditable) return true;
    return false;
  };
  // The composer element, cached (findConvScroller and the
  // scoping walk both need it; revalidated by connectedness).
  let composerCache = null;
  const composerEl = () => {
    if (composerCache && composerCache.isConnected) return composerCache;
    composerCache = findComposerEl();
    return composerCache;
  };
  // Walk the event target's ancestry: the first scrollable element
  // is the region the event belongs to. Our own UI and dialogs pass
  // unconditionally, and so does the sidebar chat-list region — an
  // ancestor holding many chat links that does NOT contain the
  // composer (the conversation column contains the composer, so
  // the walk can never mistake the page body for the sidebar).
  // Returns the owning element, PASS, or null when no scrollable
  // ancestor exists — the non-scrollable page areas that resolve
  // to the conversation.
  const resolveTarget = target => {
    if (!target) return null;
    const el0 = target.nodeType === 3 ? target.parentElement : target;
    if (!el0 || !el0.closest) return null;
    if (el0.closest('[data-muse-ui],[data-muse-bc-ui]')) return PASS;
    if (el0.closest('[role="dialog"],[aria-modal="true"]')) return PASS;
    const ed = composerEl();
    let node = el0;
    while (node && node !== document.documentElement) {
      if (elScrollable(node)) return node;
      if (node.querySelectorAll &&
          !(ed && node.contains(ed)) &&
          node.querySelectorAll('a[href*="/chat/"]').length >= 3)
        return PASS; // the sidebar chat-list region
      node = node.parentElement;
    }
    return null;
  };
  // Keys belong to a control when focus sits in another scroller
  // or in an input/composer outside the conversation (Dec 21
  // 03:55 scoping). An editable INSIDE the conversation that does
  // not itself overflow does not claim the keys.
  const keyContextPasses = target => {
    if (!target || !target.closest) return false;
    if (target.closest('[data-muse-ui],[data-muse-bc-ui]')) return true;
    if (target.closest('[role="dialog"],[aria-modal="true"]'))
      return true;
    const ed = target.closest(
      'input, textarea, select, [contenteditable]');
    if (ed) {
      // v3.39: the chat composer is the exception — its
      // page keys belong to the conversation (see the model
      // amendment). Any OTHER editable keeps its keys.
      const ce = composerEl();
      if (ce && (ed === ce || ce.contains(ed) || ed.contains(ce)))
        return false;
      const cs = convScroller();
      if (!cs || !cs.contains(ed)) return true;
      return elScrollable(ed);
    }
    const t = resolveTarget(target);
    if (t === PASS) return true;
    if (!t) return false;
    const cs = convScroller();
    return t !== cs;
  };

  const linePx = el => {
    try {
      const s = getComputedStyle(el);
      const lh = parseFloat(s.lineHeight);
      if (lh > 0) return lh;
      const fs = parseFloat(s.fontSize);
      if (fs > 0) return fs * 1.2;
    } catch (e) { /* fall through */ }
    return 16;
  };

  // ---- rule 1: wheel ----------------------------------------------
  window.addEventListener('wheel', e => {
    if (!enabled || !e.isTrusted || e.ctrlKey) return;
    if (!e.deltaY) return; // horizontal-only: not ours to move
    // v3.46: the wheel always wins over an in-flight
    // physics glide — cancel it; the wheel's own v3.45
    // move below runs exactly as before.
    physCancel('wheel');
    // v3.40: attribution precedes routing. A wheel over the
    // conversation that this handler will NOT capture —
    // over a nested scroller inside it (a code block), over
    // the ↩ pill — still moves the conversation natively
    // by scroll chaining, and that movement is HIS. Through
    // v3.39 those wheels never reached noteUser, so rule 2
    // restored against the chained scroll: jitter. Wheels
    // inside the conversation mark the gesture here.
    {
      const csA = convScroller();
      if (csA && e.target && e.target.nodeType === 1 &&
          (csA.contains(e.target) ||
           (e.target.closest &&
            e.target.closest('[data-muse-ui="top-resume"]')))) {
        noteUser();
        dlog('wheel-mark', 'wheel over the conversation — gesture marked');
      } else if (csA) {
        dlog('wheel-mark', 'wheel NOT marked (target outside the scroller)');
      }
    }
    // v3.39 (Robert): wheel over the composer scrolls the
    // conversation — he should not have to click off the
    // box to scroll. The composer region resolves to the
    // conversation here; the plan-first rule below still
    // governs, so at the boundary the event passes through
    // untouched and the composer keeps its native wheel.
    const ce = composerEl();
    const t = (ce && e.target && e.target.nodeType === 1 &&
               (e.target === ce || ce.contains(e.target)))
      ? null : resolveTarget(e.target);
    if (t === PASS) {
      dlog('wheel', 'dy=' + e.deltaY + ' PASS (own UI / dialog / sidebar)' +
        ' — untouched');
      return;
    }
    const cs = convScroller();
    if (!cs) {
      dlog('wheel', 'dy=' + e.deltaY + ' NO SCROLLER FOUND — module inert');
      return;
    }
    if (t && t !== cs) {
      dlog('wheel', 'dy=' + e.deltaY + ' target is another scroller (' +
        descEl(t) + ') — native, untouched');
      return; // another scroller: native, untouched
    }
    let d = e.deltaY;
    if (e.deltaMode === 1) d *= linePx(cs);        // lines -> pixels
    else if (e.deltaMode === 2) d *= cs.clientHeight; // pages
    // v3.38: plan first, capture only a move that lands somewhere.
    const target = plannedTop(cs, d);
    if (target === null) {
      dlog('wheel', 'dy=' + e.deltaY + ' scaled=' + d + ' plan=null' +
        ' (boundary in direction of travel, or degenerate scroller)' +
        ' top=' + cs.scrollTop + ' — passed through untouched');
      dropIfDegenerate(cs);
      return;
    }
    dlog('wheel', 'dy=' + e.deltaY + ' scaled=' + d + ' CAPTURED plan=' +
      target + ' from top=' + cs.scrollTop);
    e.preventDefault();
    e.stopPropagation();
    applyMove(cs, target);
    noteUser();
  }, { capture: true, passive: false });

  // ---- rule 1: PageUp / PageDown (+ gesture marking) --------------
  const NAV_KEYS = ['Home', 'End', ' ', 'Spacebar',
                    'ArrowUp', 'ArrowDown'];
  window.addEventListener('keydown', e => {
    if (e.altKey && e.key && e.key.toLowerCase() === 'p') {
      setEnabled(!enabled);
      return;
    }
    if (!enabled || !e.isTrusted) return;
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      // v3.40: attribution precedes handling — a page key
      // the context rule passes through still scrolls the
      // conversation NATIVELY, and that scroll is HIS.
      // Through v3.39 the pass returned before any
      // noteUser, so rule 2 restored against it: bounce.
      noteUser();
      dlog('key', e.key + ' pressed (focus=' + descEl(e.target) +
        ') — gesture marked before routing');
      // v3.39: modified page keys are the user's own chords
      // — Ctrl/Meta (browser chords), Shift (selection
      // in an editable) — and are never intercepted.
      if (e.ctrlKey || e.metaKey || e.shiftKey) {
        dlog('key', e.key + ' modified chord — passed through');
        return;
      }
      if (keyContextPasses(e.target)) {
        dlog('key', e.key + ' context passes (keys belong to another' +
          ' control/scroller) — native scroll, marked');
        return;
      }
      const cs = convScroller();
      if (!cs) {
        dlog('key', e.key + ' NO SCROLLER FOUND — module inert');
        return;
      }
      // v3.46: PHYSICS KICKS (Robert, Dec 23 ~00:55 EST).
      // With physics on, a page key is an impulse, not a
      // landing — see the physics layer above. The
      // plan-first discipline survives in the one place
      // it still means something: a degenerate scroller
      // (no height) cannot glide, so the key is NOT
      // eaten and passes through untouched. At a real
      // boundary the key IS captured: the kick lands in
      // the rubber band and bounces — a real act, not a
      // dead key (in expo mode it simply dies at the
      // wall, silently, like a plan that clamps). With
      // physics OFF the v3.45 path below runs unchanged:
      // one page per press, plan-first, boundary passes.
      if (physMode !== 'off') {
        if (!(cs.clientHeight > 0)) {
          dlog('key', e.key + ' physics: degenerate scroller' +
            ' — key NOT eaten, passes through');
          dropIfDegenerate(cs);
          return;
        }
        dlog('key', e.key + ' CAPTURED (physics kick) from top=' +
          cs.scrollTop);
        e.preventDefault();
        e.stopPropagation();
        physKick(cs, e.key === 'PageDown' ? 1 : -1);
        noteUser();
        return;
      }
      const step = cs.clientHeight; // one page, from the geometry
      // v3.38: same plan-first rule as wheel — at the boundary, or
      // on a degenerate scroller, the key is NOT eaten; it passes
      // through to native scrolling untouched.
      const target = plannedTop(cs,
        e.key === 'PageDown' ? step : -step);
      if (target === null) {
        dlog('key', e.key + ' plan=null (boundary/degenerate) top=' +
          cs.scrollTop + ' — key NOT eaten, passes through');
        dropIfDegenerate(cs);
        return;
      }
      dlog('key', e.key + ' CAPTURED plan=' + target + ' from top=' +
        cs.scrollTop);
      e.preventDefault();
      e.stopPropagation();
      applyMove(cs, target);
      noteUser();
      return;
    }
    // Home/End/space/arrows are never intercepted (their native
    // scroll is the user's); the keydown only marks the gesture so
    // the hold attributes the scroll that follows to him.
    // v3.40: the marking no longer skips pass contexts —
    // that native scroll is his, in any context.
    if (NAV_KEYS.indexOf(e.key) !== -1) {
      physCancel('nav-key'); // v3.46: his input wins
      noteUser();
      dlog('key', e.key + ' (nav key, never intercepted) — gesture marked');
    }
  }, true);

  // ---- rule 1 (native half): scrollbar + touch are never fought --
  window.addEventListener('mousedown', e => {
    if (!enabled || !e.isTrusted) return;
    physCancel('mouse'); // v3.46
    const cs = convScroller();
    if (!cs || !e.target) return;
    if (e.target === cs) {
      dragScroll = true;
      noteUser();
      dlog('mouse', 'mousedown on the scroller itself (scrollbar drag?) — marked');
    }
    else if (e.target.nodeType === 1 && cs.contains(e.target)) {
      noteUser(); // a press inside the chat (selection, drags)
      dlog('mouse', 'mousedown inside the conversation — marked');
    }
  }, true);
  window.addEventListener('mouseup', () => {
    if (dragScroll) { dragScroll = false; noteUser(); }
  }, true);
  ['touchstart', 'touchmove', 'touchend'].forEach(ev =>
    window.addEventListener(ev, e => {
      if (!enabled || !e.isTrusted) return;
      physCancel('touch'); // v3.46
      const cs = convScroller();
      if (cs && e.target && e.target.nodeType === 1 &&
          cs.contains(e.target)) noteUser();
    }, { capture: true, passive: true }));

  // ---- rule 2: the defensive hold ----------------------------------
  // A scroll of the conversation scroller that is neither the
  // user's (rule 1 paths and their grace) nor an authorized
  // destination (rule 3) is the app moving the view on its own:
  // restore the defended position synchronously, in the capture
  // phase, before the frame paints.
  //
  // v3.40: the holder now tells a STABILIZATION from a yank.
  // When content is inserted/removed ABOVE the viewport
  // (history prepending as he reads up), scroll anchoring —
  // the browser's, or the app's own compensation — moves
  // scrollTop by the amount scrollHeight changed, so what
  // he is reading does not move. Through v3.39 the restore
  // fired anyway: the bounce-back. A move matching the
  // compensation signature now RE-BASES the hold instead.
  window.addEventListener('scroll', e => {
    if (!enabled) return;
    const el = e.target;
    if (!el || el.nodeType !== 1) return;
    const cs = convScroller();
    if (!cs || el !== cs) {
      // v3.43-diag telemetry only: a DIFFERENT large element
      // scrolling while this layer defends cs is the
      // mis-pick signature — record it (throttled).
      if (cs && el.scrollHeight > 2000 && el.clientHeight > 200) {
        diagOtherN++;
        if (diagOtherN % 50 === 1)
          dlog('scroll-other', descEl(el) + ' scrolled to ' +
            el.scrollTop + ' (H=' + el.scrollHeight + ') — NOT the' +
            ' defended scroller; count=' + diagOtherN);
      }
      return;
    }
    const dExt = diagLastTop === null || el.scrollTop !== diagLastTop;
    const dFrom = diagLastTop;
    const dSinceUser = lastUserAt ? Date.now() - lastUserAt : -1;
    const dDestIn = destUntil - Date.now();
    if (userAttributed()) {
      const pTop = holdTop, pH = holdH, pBot = holdAtBottom;
      holdTop = el.scrollTop;
      holdH = el.scrollHeight;
      holdAtBottom = nearBottom(el);
      diagLastTop = el.scrollTop;
      dlog('rule2', 'ATTRIBUTED re-base: top ' + dFrom + ' -> ' +
        el.scrollTop + (dExt ? ' EXT' : '') + ' sinceUserMs=' +
        dSinceUser + ' destInMs=' + (dDestIn > 0 ? dDestIn : 0) +
        ' drag=' + dragScroll + ' hold ' + pTop + '/' + pH + '/' +
        pBot + ' -> ' + holdTop + '/' + holdH + '/' + holdAtBottom);
      return;
    }
    if (Date.now() < relayoutUntil) {
      // v3.46 RELAYOUT GUARD (Robert, Dec 23 ~00:56 EST:
      // "never even relayout dom from panel in first
      // place"): a panel just appeared or vanished and
      // the app is reflowing the column around it. The
      // scroll fallout of a reflow is neither his move
      // (attribution ran first, above) nor a destination
      // he tapped — it is layout noise, and it is held
      // off in BOTH directions until the guard lapses:
      // the up-adoption branches below exist for HIS
      // late climbs, and a reflow climbing into them
      // was the panel-era jump. Growth compensation
      // still reads exactly as before, so a streaming
      // chunk landing mid-guard does not freeze his
      // place against the growth signature.
      const rg = el.scrollHeight - holdH;
      const rgc = isReversed(el) ? -rg : rg;
      const rgExpected = (rg !== 0 &&
        Math.abs((el.scrollTop - holdTop) - rgc) <= 2)
        ? el.scrollTop : holdTop;
      const rgFrom = el.scrollTop;
      if (rgFrom !== rgExpected) setTopInstant(el, rgExpected);
      holdTop = el.scrollTop;
      holdH = el.scrollHeight;
      holdAtBottom = nearBottom(el);
      diagLastTop = el.scrollTop;
      dlog('rule2', 'RELAYOUT-GUARD: top ' + rgFrom + ' -> ' +
        el.scrollTop + ' growth=' + rg +
        ' — panel reflow held off');
      return;
    }
    if (holdAtBottom) {
      // v3.41: direction first. An unattributed move that took
      // the view UP from the defended bottom is not content
      // growth — growth below never lowers scrollTop. It is
      // his escape whose attribution was missed: a chained
      // native scroll whose event outlived the grace, a scroll
      // event dispatched late on a loaded machine, small-delta
      // ticks inside the bottom band. Through v3.40 this branch
      // snapped ANY unattributed scroll back to maxTop, so a
      // missed attribution turned wheel-up into a jump to the
      // bottom (Robert, Dec 21 ~23:06 EST, live). Adopt the
      // escape as the new hold, exactly as the compensation
      // branches adopt theirs; the glue below now only ever
      // answers movement at or below the defended position,
      // which is the growth-following it exists for.
      // v3.45 (follow audit): in reversed geometry,
      // content growth below the viewport shifts a
      // content-anchored position by -growth — the
      // same signature COMP-EXACT below reads as
      // stabilization. Resting in the bottom band but
      // not exactly on the bottom (say -40), the first
      // streaming chunk moved the position to
      // -40-growth and this branch adopted it as an
      // "escape": holdAtBottom recomputed false and
      // follow died for the rest of the reply. An
      // up-move matching the growth signature exactly
      // is growth, not escape — fall through to the
      // glue snap. A real escape (no growth, or a
      // delta growth cannot explain) still adopts.
      const glueGrowth = el.scrollHeight - holdH;
      const glueDelta = el.scrollTop - holdTop;
      const glueComp = isReversed(el) ? -glueGrowth : glueGrowth;
      const growthShift = glueGrowth > 0 &&
        Math.abs(glueDelta - glueComp) <= 2;
      if (el.scrollTop < holdTop - 2 && !growthShift) {
        const pTop = holdTop;
        holdTop = el.scrollTop;
        holdH = el.scrollHeight;
        holdAtBottom = nearBottom(el);
        diagLastTop = el.scrollTop;
        dlog('rule2', 'GLUE-ADOPT-UP: top ' + dFrom + ' -> ' +
          el.scrollTop + (dExt ? ' EXT' : '') + ' sinceUserMs=' +
          dSinceUser + ' hold was ' + pTop + ' (bottom glue)' +
          ' — escape adopted');
        return;
      }
      // The defended position IS the bottom: stay glued to it as
      // content grows; never restore upward to a stale pixel.
      // v3.44: the glue target is the bottom POSITION in
      // the detected geometry (hiTop) — the span in
      // standard geometry, 0 in reversed — not the span
      // itself.
      const mt = hiTop(el);
      const glueFrom = el.scrollTop;
      const glueWrote = glueFrom !== mt;
      if (glueWrote) setTopInstant(el, mt);
      holdTop = mt;
      holdH = el.scrollHeight;
      diagLastTop = el.scrollTop;
      dlog('rule2', 'GLUE-SNAP: top ' + glueFrom + ' -> ' + el.scrollTop +
        (dExt ? ' EXT' : '') + ' sinceUserMs=' + dSinceUser +
        ' wrote=' + glueWrote + ' (bottom glue follows growth)');
      return;
    }
    const growth = el.scrollHeight - holdH;
    const delta = el.scrollTop - holdTop;
    // v3.44: the compensation delta in the detected
    // geometry. A prepend (content inserted at the
    // history end) moves scrollTop by +growth in
    // standard geometry and by -growth in reversed —
    // the position runs negative toward the inserted
    // end. comp is the delta a pure stabilization
    // produces here; in standard geometry comp IS
    // growth, exactly as the tests below always read.
    const comp = isReversed(el) ? -growth : growth;
    if (delta === 0) {
      // No movement: silent growth below (appends). Refresh
      // the height bookkeeping for later signatures.
      holdH = el.scrollHeight;
      diagLastTop = el.scrollTop;
      dlog('rule2', 'NO-MOVE: top=' + el.scrollTop + ' growth=' + growth +
        (dExt ? ' EXT' : '') + ' sinceUserMs=' + dSinceUser +
        ' — height bookkeeping refreshed to ' + holdH);
      return;
    }
    if (growth !== 0 && Math.abs(delta - comp) <= 2) {
      // Stabilization, exact: the position compensated by
      // the height change above it. His place did not move.
      holdTop = el.scrollTop;
      holdH = el.scrollHeight;
      holdAtBottom = nearBottom(el);
      diagLastTop = el.scrollTop;
      dlog('rule2', 'COMP-EXACT adopt: top ' + dFrom + ' -> ' +
        el.scrollTop + (dExt ? ' EXT' : '') + ' growth=' + growth +
        ' delta=' + delta + ' sinceUserMs=' + dSinceUser);
      return;
    }
    if (growth > 0 && delta !== 0 && (delta > 0) === (comp > 0) &&
        Math.abs(delta) <= growth + 2 &&
        el.scrollTop > loTop(el) + 4 && el.scrollTop < hiTop(el) - 4) {
      // The same compensation with appends in between: a
      // bounded compensation-direction shift landing
      // mid-list (a yank to either extreme is excluded
      // by the landing checks).
      holdTop = el.scrollTop;
      holdH = el.scrollHeight;
      holdAtBottom = nearBottom(el);
      diagLastTop = el.scrollTop;
      dlog('rule2', 'COMP-BOUNDED adopt: top ' + dFrom + ' -> ' +
        el.scrollTop + (dExt ? ' EXT' : '') + ' growth=' + growth +
        ' delta=' + delta + ' sinceUserMs=' + dSinceUser);
      return;
    }
    if (delta < 0) {
      // v3.42: direction, here too. An unattributed move UP
      // that matched no compensation signature is his own
      // climb arriving late — a passed-through PgUp whose
      // native scroll landed after the grace, a chained
      // wheel, an animated move whose events were
      // dispatched late on a loaded machine. v3.41 adopted
      // exactly this move inside the bottom glue but
      // restored it here, so the first climb out of the
      // bottom held and the second was snapped back to the
      // first landing (Robert, Dec 22 ~00:01 EST, live on
      // reloaded v3.41: "pgup twice jumps to bottom";
      // "wheel doesnt scroll"). The app has no
      // non-compensating autonomous up-move — its up-moves
      // are the growth compensations handled above, and
      // its hostile moves are downward — so adopt the
      // climb as the new hold, exactly as the glue branch
      // does. Downward moves still fall to the restore
      // below: the defense is unchanged.
      holdTop = el.scrollTop;
      holdH = el.scrollHeight;
      holdAtBottom = nearBottom(el);
      diagLastTop = el.scrollTop;
      dlog('rule2', 'ADOPT-UP (v3.42 branch): top ' + dFrom + ' -> ' +
        el.scrollTop + (dExt ? ' EXT' : '') + ' growth=' + growth +
        ' delta=' + delta + ' sinceUserMs=' + dSinceUser);
      return;
    }
    const restoreFrom = el.scrollTop;
    const restoreWrote = restoreFrom !== holdTop;
    if (restoreWrote) setTopInstant(el, holdTop);
    diagLastTop = el.scrollTop;
    dlog('rule2', 'RESTORE: top ' + restoreFrom + ' -> ' + el.scrollTop +
      (dExt ? ' EXT' : '') + ' growth=' + growth + ' delta=' + delta +
      ' sinceUserMs=' + dSinceUser + ' holdTop=' + holdTop +
      ' wrote=' + restoreWrote + ' — THE SCRIPT MOVED THE VIEW BACK');
  }, true);


  // The app's programmatic scrolls against the conversation
  // scroller are swallowed unless authorized (rules 1/3). The
  // script itself never uses these APIs on the scroller (direct
  // scrollTop assignment only), so nothing of ours is blocked.
  // v3.40: the overrides authorize on the DESTINATION window
  // only. Through v3.39 they also stood down for
  // userAttributed() — but a method call is never how HIS
  // movement arrives (events + this layer's assignments
  // only; the script never calls these methods on the
  // scroller), so the grace only ever served the app's own
  // scrollTo (stream-follow, pulling DOWN), which passed
  // as if his during every gesture while rule 2 re-based
  // at the app's position. (Reproduced in tests-v340.)
  // The scroll-EVENT listener keeps the grace.
  const destAuthorized = () => Date.now() < destUntil;
  const origScrollTo = PageElement.prototype.scrollTo;
  PageElement.prototype.scrollTo = function (...args) {
    if (enabled && !destAuthorized() && this === convScroller()) {
      dlog('override', 'scrollTo SWALLOWED args=' + diagArgs(args) +
        ' top=' + this.scrollTop);
      return;
    }
    if (this === csCache)
      dlog('override', 'scrollTo passed on the scroller args=' +
        diagArgs(args) + ' destAuthorized=' + destAuthorized() +
        ' enabled=' + enabled);
    return origScrollTo.apply(this, args);
  };
  const origScrollBy = PageElement.prototype.scrollBy;
  PageElement.prototype.scrollBy = function (...args) {
    if (enabled && !destAuthorized() && this === convScroller()) {
      dlog('override', 'scrollBy SWALLOWED args=' + diagArgs(args) +
        ' top=' + this.scrollTop);
      return;
    }
    if (this === csCache)
      dlog('override', 'scrollBy passed on the scroller args=' +
        diagArgs(args) + ' destAuthorized=' + destAuthorized() +
        ' enabled=' + enabled);
    return origScrollBy.apply(this, args);
  };
  const origIntoView = PageElement.prototype.scrollIntoView;
  PageElement.prototype.scrollIntoView = function (...args) {
    if (enabled && !destAuthorized()) {
      const cs = convScroller();
      // contains() includes the element itself: a scrollIntoView
      // aimed at the scroller or anything inside it would move
      // the conversation — held off unless authorized.
      if (cs && cs.contains(this)) {
        dlog('override', 'scrollIntoView SWALLOWED target=' +
          descEl(this) + ' args=' + diagArgs(args));
        return;
      }
    }
    if (csCache && (this === csCache || csCache.contains(this)))
      dlog('override', 'scrollIntoView passed (target in scroller)' +
        ' target=' + descEl(this) + ' destAuthorized=' +
        destAuthorized() + ' enabled=' + enabled);
    return origIntoView.apply(this, args);
  };


  // ---- rule 3: tap-gated destinations ------------------------------
  // Detection reuses the classifiers the pin era built (ported
  // below): a labelled bottom control, a choice control, or any
  // link/button inside the conversation (jump-to-message links,
  // quoted-reply navigation) — plus "new messages" pills by label
  // wherever they float. The tap opens the window; the app's
  // landing scroll inside it re-bases the hold (rule 2's
  // attribution), and the overrides stand down for it.
  const BOTTOM_RE = /bottom|latest|newest|scroll down/i;
  const controlLabel = el =>
    [el.getAttribute && el.getAttribute('aria-label'),
     el.getAttribute && el.getAttribute('title'),
     el.textContent].filter(Boolean).join(' ');
  const isComposerBarButton = btn => {
    let node = btn.parentElement;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      if (node.querySelector &&
          node.querySelector('[contenteditable], textarea')) {
        const nr = node.getBoundingClientRect();
        return nr.height > 0 && nr.height <= 300;
      }
    }
    return false;
  };
  const isBottomControl = target => {
    if (!target.closest) return false;
    const btn = target.closest('button, [role="button"], a');
    if (!btn) return false;
    if (BOTTOM_RE.test(controlLabel(btn))) return true;
    const pos = getComputedStyle(btn).position;
    if (pos !== 'absolute' && pos !== 'fixed' && pos !== 'sticky')
      return false;
    if (isComposerBarButton(btn)) return false;
    const el = convScroller();
    if (!el) return false;
    const br = btn.getBoundingClientRect(), sr = el.getBoundingClientRect();
    return br.width > 0 && br.bottom > sr.top && br.top < sr.bottom &&
           br.right > sr.left && br.left < sr.right &&
           br.top > sr.bottom - 200;
  };
  const isChoiceControl = target => {
    if (!target.closest) return false;
    if (target.closest('[data-muse-ui],[data-muse-bc-ui]'))
      return false;
    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    if (isComposerBarButton(btn)) return false;
    const el = convScroller();
    if (!el || !el.contains(btn)) return false;
    if (!(btn.textContent || '').trim()) return false;
    const pos = getComputedStyle(btn).position;
    if (pos === 'absolute' || pos === 'fixed' || pos === 'sticky') {
      const br = btn.getBoundingClientRect();
      if (br.width >= 100 && br.width >= 2 * br.height) return true;
      let node = btn.parentElement;
      for (let i = 0; i < 3 && node; i++, node = node.parentElement) {
        if (node.querySelectorAll &&
            node.querySelectorAll('button, [role="button"]').length >= 2)
          return true;
      }
      return false;
    }
    return true;
  };
  window.addEventListener('click', e => {
    if (!enabled || !e.isTrusted) return;
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('[data-muse-ui],[data-muse-bc-ui]')) return;
    const btn = e.target.closest('button, [role="button"], a');
    if (!btn) return;
    const lab = controlLabel(btn);
    if (BOTTOM_RE.test(lab) || /new messages/i.test(lab) ||
        isBottomControl(e.target) || isChoiceControl(e.target)) {
      destUntil = Date.now() + DEST_MS;
      dlog('rule3', 'destination window ARMED by click label="' +
        lab.slice(0, 60) + '" (bottom / choice classifier)');
      return;
    }
    const cs = convScroller();
    if (cs && cs.contains(btn)) {
      destUntil = Date.now() + DEST_MS;
      dlog('rule3', 'destination window ARMED by click inside the' +
        ' conversation label="' + lab.slice(0, 60) + '"');
    }
  }, true);

  // Route changes replace the conversation: drop the cache so the
  // next event adopts the new page's scroller at ITS position.
  document.addEventListener('muse-route-change', () => {
    physCancel('route'); // v3.46
    csCache = null;
    dragScroll = false;
    dlog('route', 'route change — scroller cache dropped');
  });

  function toast(msg) {
    const d = document.createElement('div');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:99999;' +
      'background:#222;color:#fff;padding:6px 12px;border-radius:6px;' +
      'font:13px sans-serif;opacity:.92';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1200);
  }
  const setEnabled = on => {
    enabled = !!on;
    storeSet('museScrollPin', enabled ? 'on' : 'off');
    if (!enabled) {
      physCancel('toggle-off'); // v3.46
      destUntil = 0;
      dragScroll = false;
      if (csCache && csCache.isConnected)
        csCache.style.overflowAnchor = csPrevAnchor || '';
    } else if (csCache && csCache.isConnected) {
      // v3.40: no anchor write on enable; re-base in place.
      holdTop = csCache.scrollTop;
      holdH = csCache.scrollHeight;
      holdAtBottom = nearBottom(csCache);
    }
    toast('scroll control: ' + (enabled ? 'ON' : 'OFF'));
    dlog('toggle', 'scroll control ' + (enabled ? 'ON' : 'OFF'));
  };

  // The toolbox's jumps land through here: a tap on the script's
  // own controls is a rule-1/rule-3 move by construction, so the
  // landing applies once and re-bases the hold at the destination.
  window.__museScroll337 = {
    land: (el, top) => {
      if (!el) return;
      const cs = convScroller();
      dlog('land', 'land() called top=' + top + ' onScroller=' +
        !!(cs && el === cs));
      if (cs && el === cs) { physCancel('land'); applyMove(el, top); noteUser(); }
      else setTopInstant(el, top);
    },
    authorize: ms => { destUntil = Date.now() + (ms || DEST_MS); },
    // v3.46: the AA module arms the relayout guard
    // around panel flux through here; physics state and
    // mode for this script's own modules and tests.
    relayoutGuard: ms => armRelayoutGuard(ms),
    phys: {
      mode: () => physMode,
      setMode: m => physSetMode(m),
      kick: dir => {
        const cs = convScroller();
        return cs ? physKick(cs, dir) : false;
      },
      cancel: () => physCancel('handle'),
      state: () => ({ mode: physMode, on: phys.on,
        v: Math.round(phys.v), over: Math.round(phys.over),
        target: phys.target })
    },
    toggle: () => { setEnabled(!enabled); return enabled; },
    enabled: () => enabled,
    // v3.44: geometry readouts for the other modules —
    // the two ends of the scroller’s range in the
    // detected geometry, so a caller asking for an
    // extreme (the dwell hunt’s load-older landing)
    // gets a position that means the same thing in
    // both geometries.
    farTop: el => (el ? loTop(el) : 0),
    bottomTop: el => (el ? hiTop(el) : 0),
    state: () => ({ enabled, holdTop, holdH, holdAtBottom, destUntil,
                    lastUserAt, dragScroll,
                    geom: csReversed ? 'reversed' : 'standard',
                    scroller: !!(csCache && csCache.isConnected) })
  };
    console.info('[muse] module scroll control (v3.54) ready');
    console.info('[muse] v3.48: the catch-up preview can ' +
      'be summoned on demand, scrolled up through the ' +
      'loaded history, and never shows a message twice ' +
      '(identity-keyed clones); the catch-up bar and ' +
      'send overlay ride on the v3.46 scroll layer — ' +
      'PgUp/PgDn are ' +
      'physics kicks ' +
      '(Tampermonkey menu switches spring / expo / jello / ' +
      'off), panels can no longer relayout your reading ' +
      'position, and emptied approval panels close; ' +
      'composer finders reject the ' +
      'sidebar search box, empty approval panels the script ' +
      'opened close themselves, and the bottom glue tells ' +
      'growth from escape; ' +
      'the scroll decision log stays — press Alt+L to dump it ' +
      '(console + on-page panel with a Copy button).');
  } catch (e) {
    console.error('[muse] module scroll control (v3.44) init failed:', e);
  }
})();

// ======================================================================
// v3.0 — Broadcast: send one message to many side chats at once.
//
// Muse's internal send API is not documented, so this does NOT guess an
// endpoint. One-time "Learn" step: the panel shows a unique token; you
// send that token as an ordinary message in any chat; the script watches
// the page's own outgoing requests, finds the one whose body contains
// the token, and stores it as a template (token -> {{TEXT}}, the chat
// id found in the URL/body -> {{CHAT_ID}}). Broadcast then replays that
// exact request once per target chat, in this page's context (your
// cookies, your session). If learning fails, the fallback button opens
// each chat in a new tab with the message on your clipboard.
// ======================================================================
(() => {
  try {
  const LS_CHATS = 'museBroadcastChats';
  const LS_TPL = 'museBroadcastTemplate';
  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

  // Seeded side chats (name | id). Personal chats start unchecked.
  const SEED = [
    ['HyperNexus', '8f3e8782-3a1b-4afe-8520-2c81819e195b', 1],
    ['AngelAgent', '1d9321db-a53e-496f-a265-dfaffb977046', 1],
    ['UnitedBeats', 'f4d3a268-c5be-4bb9-b6e7-d80283c7c637', 1],
    ['UnitedCore', '3840d28c-317f-4fe4-8bf5-266f1719d2e6', 1],
    ['aicrm', '6a335eca-b5a4-4d89-96e4-082ada45e125', 1],
    ['RealEstateCRM', 'c9ac6b97-ca92-4d3a-bc13-18010c765d47', 1],
    ['FWBer', '22216ffa-4e24-4dda-ab53-f4e48b320549', 1],
    ['Sitcom', '51445f84-bc02-456a-a0c4-dac9dc2672c2', 1],
    ['Veo/Omni', '91326b42-78db-4496-8748-8bdb43ea3db2', 1],
    ['Autositcom', 'ec4e0a76-25bf-493f-8a28-ceb1fecd26af', 1],
    ['Sales Bot', '2fb65dcc-0346-43b0-bda9-1707b03df504', 1],
    ['BASILISK', '607deed8-0f92-47e0-ac53-2c33377969d0', 1],
    ["Bob's Game", '8ecd3118-011c-4aa7-bf1b-f8bc06f551aa', 1],
    ['Bobfilez', 'cff26327-078a-4ef3-abfb-aa59901cc29b', 1],
    ['Hetzner', 'f829bef5-25a9-4300-9929-d20b3ba60dfa', 1],
    ['Marketing', '5bcdcfb2-a3d5-4559-8620-975d43fbe1c2', 1],
    ['Hyperporn', '30b15439-5778-4e92-80c7-ffb4302aa279', 1],
    ['Chamberlaw', '1e6d5c44-005b-44a2-a6ff-eb12f3434208', 1],
    ['Music', '942a19de-afbc-40ed-acdc-45e01bf923eb', 1],
    ['Messenger', '1dd29ff2-8bda-4f04-8647-de3f8976724b', 0],
    ['Friends & Family', 'a73f221c-fe26-4632-9f51-4625cc1fe091', 0],
    ['Kim', 'e09b1b6e-6c4e-45a6-91a2-cdd8f3604993', 0]
  ];

  const loadChats = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(LS_CHATS) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (e) { /* fall through to seed */ }
    return SEED.map(([name, id, on]) => ({ name, id, on: !!on }));
  };
  // v3.6: guarded like loadChats/loadTpl — in a profile where
  // localStorage access throws, an unguarded setItem inside a panel
  // handler (checkbox change, all/none, edit-save) killed the handler
  // mid-flight and left the panel looking dead.
  const saveChats = chats => {
    try { localStorage.setItem(LS_CHATS, JSON.stringify(chats)); }
    catch (e) { /* blocked storage: list just doesn't persist */ }
  };
  const loadTpl = () => {
    try { return JSON.parse(localStorage.getItem(LS_TPL) || 'null'); }
    catch (e) { return null; }
  };
  const saveTpl = tpl => {
    try { localStorage.setItem(LS_TPL, JSON.stringify(tpl)); }
    catch (e) { /* blocked storage: template just doesn't persist */ }
  };

  // ---- request capture (learn mode) ----------------------------------
  // v3.25 audit (Robert, Dec 20: two fresh Learn tokens sent,
  // neither flipped to Learned — the Dec 19 symptom surviving the
  // v3.20 body-shape fix). Three defects, all visible in this code:
  //  (1) ARMING WAS TAB-LOCAL. `learning` was a bare module
  //      variable: the token existed only in the tab whose panel
  //      was clicked. Arm in tab A, send in tab B (the tab actually
  //      being worked in) and B's watcher was inert — no match was
  //      possible, and B's panel just said "One-time setup". The
  //      armed tokens are now also written to localStorage (shared
  //      by every muse.ai tab on the origin) with a 10-minute
  //      freshness window; every tab's hooks match against them,
  //      and a capture anywhere saves the template for all tabs.
  //  (2) RE-CLICKING LEARN KILLED THE PREVIOUS TOKEN. Each click
  //      replaced `learning` wholesale, so a token copied from an
  //      earlier arming (or still on screen in another tab) could
  //      never match, silently. The last LEARN_TOKENS_KEPT armed
  //      tokens stay matchable.
  //  (3) A WEBSOCKET SIGHTING POISONED THE SESSION. The WS hook
  //      set learning.done = true when a frame carried the token,
  //      and considerCapture refuses to run once done is set — so
  //      if the app echoes a sent message over a socket (multi-tab
  //      sync) and that frame resolved before the HTTP capture's
  //      body promise, HTTP learning was dead for the session, and
  //      reopening the panel erased even the WS explanation
  //      (renderStatus fell through to "One-time setup"). A WS
  //      sighting is now RECORDED (wsEcho) and the window stays
  //      open; the verdict is reported when the window closes.
  // What source cannot prove stays environmental — the app holding
  // a private copy of fetch captured before this script ran, sends
  // from another realm, or an installed build older than v3.20 —
  // and the close-of-window diagnostic (learn button handler) is
  // built to tell those apart: "saw no sends at all" points at the
  // hooks never seeing traffic; "saw sends, token in none" points
  // at shape/endpoint.
  // v3.36 audit (Robert, Dec 21: token BROADCAST-LEARN-HS4161
  // armed, then sent as an ordinary message in the main chat —
  // and the panel still read "Learn the send action first
  // (one-time setup)"). Re-reading this capture path line by line:
  // the v3.25 fixes are real and the matching logic is sound, but
  // three gaps remained, and each one fails SILENTLY:
  //  (4) THE SHARED ARMING EXPIRED AFTER 10 MINUTES. Arm, get
  //      interrupted, send the token later from another tab and
  //      loadSharedLearn returns null — no match is possible and
  //      the sending tab's panel just says "One-time setup", the
  //      exact text Robert quoted back. The arming now stays
  //      matchable for 24 hours; it ends when a capture consumes
  //      it or a fresh Learn click replaces it, not by the clock.
  //  (5) THE HOOKS ARE INSTALLED AT document-idle — AFTER the
  //      app has loaded. An app that captures its own reference
  //      to fetch during startup sends through that copy forever,
  //      and no wrapper installed later on window.fetch can see
  //      the traffic. Source in THIS file cannot go back in time;
  //      the fix is the companion script muse-learn-hook.user.js
  //      (@run-at document-start, page realm), which installs
  //      the same capture hooks before the app's first script
  //      runs and writes the same template record this module
  //      reads. The liveness interval below now also flips this
  //      panel to Learned when a template lands in shared
  //      storage while this tab sits armed (a same-tab capture
  //      by the companion fires no 'storage' event here).
  //  (6) A SEND THAT BYPASSED EVERY HOOK PRODUCED NO VERDICT —
  //      the panel sat on "Learning…" until the 90 s diagnostic,
  //      and only in the arming tab. The interval below now
  //      watches for the armed token RENDERED as a sent message
  //      in the page (outside this script's own UI and outside
  //      any composer/input): that sighting means the send
  //      happened through a channel the hooks cannot see, and
  //      the panel says exactly that, by name, within seconds.
  //      The armed status line also reports what this tab's
  //      watcher has seen so far, live, instead of a bare token.
  // v3.38 audit (Robert, Dec 21 ~07:24 EST: hook v1.0 installed,
  // enabled, tab reloaded — five fresh tokens sent across tabs
  // and chats, EVERY one landing as a message while the panel's
  // sighting verdict repeated verbatim): re-probing hook v1.0 in
  // a DOM harness shows its string / Request / URLSearchParams /
  // FormData / Blob / ArrayBuffer / XHR / beacon shapes all
  // capture — and two shapes provably do not:
  //  (7a) A ReadableStream request body: bodyToText had no stream
  //      branch at all, in EITHER file, so a streamed send read
  //      back as null and passed invisible — the Dec 19 Request-
  //      object failure one shape later. Hook v1.1 captures
  //      streams safely (Request.clone(); a tee() substitution
  //      for init.body streams, armed sends only — a caller's
  //      live stream is never read in place).
  //  (7b) A WebSocket send: hook v1.0 wrapped NOTHING on
  //      WebSocket.prototype — only this script did, at document-
  //      idle. Hook v1.1 wraps socket sends from document-start
  //      and records museBroadcastWsSighting; the sighting
  //      verdict below reads that record.
  //  (7c) NO EXECUTION EVIDENCE: nothing in v1.0 could
  //      distinguish "hook running, send unseen" from "hook never
  //      ran in this tab at all" — installed-and-enabled in
  //      Tampermonkey is a registration fact, not an execution
  //      fact, and page-realm (@grant none) user scripts are
  //      exactly the kind a browser can decline to inject. Hook
  //      v1.1 checks in at load (museLearnHookSeen: session copy
  //      = THIS tab, local copy = some tab) and keeps armed-
  //      traffic counters (museLearnHookDiag); the verdicts
  //      below quote both, so the next failure arrives with its
  //      own evidence instead of a fourth identical paste.
  // What source still cannot fix: an installed build older than
  // the fixes (the token is armed by whatever build is running),
  // a send that travels only over a WebSocket (no HTTP request
  // exists to template — the WS verdict path stands), and a send
  // issued from a realm no page hook can reach (a worker, or a
  // frame the hook's @match does not cover) — the diag counters
  // now at least prove that negative instead of implying it.
  //
  // (8) v3.40 (Dec 21, ~08:07 EST, live, main v3.38 + hook
  // v1.1): the panel verdict closed the HTTP question for
  // good — "The companion hook IS running in this tab
  // (v1.1) and saw, while armed: fetch×2, xhr×0,
  // beacon×0, ws×9 — bodies read 2, unreadable 0. The
  // token was in none of the readable ones". Hook execution
  // PROVEN, both armed fetch bodies read and token-free,
  // nine socket events while armed: the send travels over
  // a WebSocket. v1.1 could only sight the socket; hook
  // v1.2 CAPTURES it (the outgoing payload is inspected
  // while armed, the frame shape stored as a template
  // with transport "websocket", the app's live socket
  // retained for replay), and this script replays learned
  // socket sends as composed frames through that socket,
  // with a named refusal — never silence — when no
  // socket is open. The verdict wordings that called a
  // socket send unlearnable are rewritten accordingly.
  // The worker-realm case stays honestly open: if a send
  // is issued from a worker, no page-realm hook can see
  // its payload, and the diag counters remain the proof
  // of that negative — "Open tabs instead" is then the
  // standing route, and no Learned is ever faked.
  //
  // (9) v3.52 (Dec 24, late: three fresh tokens sent in
  // ~25 minutes, no learn, and one of them — NSBC1H —
  // provably the Dec 21 token recycled through a
  // composer draft). The full audit is
  // LEARN-AUDIT-2026-12-24.md. Its verdict: the capture
  // mechanisms were never the problem — the SEAMS were.
  // Arming state was overwritten wholesale between tabs
  // (F1), a stale tab-local done flag blocked later
  // cross-tab re-arms forever (F2), a consumed token
  // stayed matchable in other tabs and could overwrite
  // a good template with an echo request (F3), the
  // panel flip was unreachable in non-arming tabs (F4)
  // and renderStatus re-rendered "Learning…" over a
  // landed template (F5), the only guaranteed verdict
  // lived in the arming tab’s memory and died with it
  // (F9), arming never checked the capture machinery
  // exists (F10/F12), tab-local tokens never expired
  // (F13), and a token could ride a composer draft for
  // days and be sent with no arming anywhere near it
  // (F14). v3.52 answers with ONE shared, persisted
  // arming/outcome record (below): every tab reads it,
  // every outcome is written to it, and every failure
  // mode above now produces a visible verdict in the
  // tab the user is actually looking at.
  const LS_LEARN = 'museBroadcastLearn';
  const LEARN_FRESH_MS = 24 * 60 * 60 * 1000; // v3.36: was 10 min (defect 4)
  const LEARN_TOKENS_KEPT = 3;
  let learning = null; // {token, tokens, done, seen, detail, wsEcho, diag, armedAt}
  // v3.52: a short per-tab id, recorded in the shared
  // record’s tokenMeta so a panel can say WHICH tab
  // armed a token instead of dropping orphaned tokens
  // silently (F1).
  const BC_TAB = Math.random().toString(36).slice(2, 6);
  // v3.52: the shared-record/template fingerprint the
  // 3 s interval last rendered — a change means some
  // tab’s learn state moved and every panel re-renders
  // from the record (F4/F9).
  let lastLearnKey = '';
  // v3.52: the last unarmed token this tab already gave
  // the not-armed verdict for (F14) — once per token per
  // session, so the verdict informs instead of nagging.
  let patternVerdictFor = null;
  // v3.52: the token shape, shared by the unarmed-token
  // sighting scan (F14).
  const LEARN_TOKEN_PATTERN = /BROADCAST-LEARN-[A-Z0-9]{4,}/;
  // v3.52: mint a token with a guaranteed six-character
  // suffix — through v3.51 a single Math.random()
  // base-36 slice could terminate early and yield fewer
  // (audit F14, side note).
  const newLearnToken = () => {
    let s = '';
    while (s.length < 6)
      s += Math.random().toString(36).slice(2);
    return 'BROADCAST-LEARN-' + s.slice(0, 6).toUpperCase();
  };
  // v3.52 (F1/F9): the shared record is the single
  // source of truth for Broadcast Learn, in every tab.
  // Shape (v2): { v, tokens: [strings — the hook reads
  // exactly this field, unchanged], tokenMeta:
  // {token: {at, tab, chat}}, armedAt, status:
  // 'armed'|'captured'|'failed', verdict, verdictAt,
  // consumed: [tokens], learnedAt }. Through v3.51 the
  // record held bare tokens + armedAt only, arming
  // overwrote it wholesale from tab-local state (F1),
  // and the only outcome record — the 90 s diagnostic
  // — lived in the arming tab’s memory (F9). A v1
  // record (written by any older build, or by hook
  // v1.2’s arming check) loads with defaults, so old
  // and new builds share the key safely.
  const loadSharedRecord = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(LS_LEARN) || 'null');
      if (!raw || typeof raw !== 'object') return null;
      const strings = a => Array.isArray(a)
        ? a.filter(t => typeof t === 'string' && t) : [];
      return {
        v: raw.v || 1,
        tokens: strings(raw.tokens),
        tokenMeta: (raw.tokenMeta &&
          typeof raw.tokenMeta === 'object') ? raw.tokenMeta : {},
        armedAt: raw.armedAt || 0,
        status: raw.status || 'armed',
        verdict: raw.verdict || null,
        verdictAt: raw.verdictAt || 0,
        consumed: strings(raw.consumed),
        learnedAt: raw.learnedAt || 0
      };
    } catch (e) { /* no shared record to read */ }
    return null;
  };
  // The MATCHABLE view of the record: tokens present,
  // fresh, and not consumed by a capture. (A 'failed'
  // record keeps its tokens — the 90 s verdict is an
  // outcome-so-far, and the token stays armed for
  // 24 h, exactly as the verdict text promises.)
  const loadSharedLearn = () => {
    const rec = loadSharedRecord();
    if (rec && rec.tokens.length && rec.status !== 'captured' &&
        Date.now() - (rec.armedAt || 0) < LEARN_FRESH_MS)
      return rec;
    return null;
  };
  const saveSharedRecord = rec => {
    try {
      if (rec) localStorage.setItem(LS_LEARN, JSON.stringify(rec));
      else localStorage.removeItem(LS_LEARN);
    } catch (e) { /* blocked storage: arming stays tab-local */ }
  };
  const saveSharedLearn = saveSharedRecord; // v3.52: one writer
  // v3.52 (F3): a token any tab’s capture consumed.
  const isConsumed = t => {
    const rec = loadSharedRecord();
    return !!(rec && rec.consumed.includes(t));
  };
  // v3.52 (F3): when the arming that minted a token
  // began — this tab’s entries first, then the shared
  // record’s per-token meta, then the record’s own
  // armedAt. 0 when unknown (the template-age guard in
  // considerCapture then does not fire).
  const tokenArmedAt = t => {
    if (learning && learning.tokens) {
      const e = learning.tokens.find(x => x.t === t);
      if (e && e.at) return e.at;
      if (learning.token === t && learning.armedAt)
        return learning.armedAt;
    }
    const rec = loadSharedRecord();
    if (rec) {
      const meta = rec.tokenMeta && rec.tokenMeta[t];
      if (meta && meta.at) return meta.at;
      if (rec.tokens.includes(t)) return rec.armedAt || 0;
    }
    return 0;
  };
  // v3.38: the companion hook's own evidence (hook v1.1+). The
  // sessionStorage check-in proves the hook executed in THIS tab
  // (session storage is per-tab); the localStorage one proves it
  // ran in SOME tab on the origin. The diag record counts what
  // the hook saw while armed; the WS record is its socket
  // sighting. All three are read-only here and every read is
  // guarded — an older hook simply yields nulls, and the verdicts
  // fall back to their v3.36 wording for the parts it can't speak
  // to.
  const hookState = () => {
    const out = { tab: null, any: null, diag: null, ws: null };
    try {
      out.tab = JSON.parse(
        sessionStorage.getItem('museLearnHookSeen') || 'null');
    } catch (e) { /* no session store */ }
    try {
      out.any = JSON.parse(
        localStorage.getItem('museLearnHookSeen') || 'null');
      out.diag = JSON.parse(
        localStorage.getItem('museLearnHookDiag') || 'null');
      out.ws = JSON.parse(
        localStorage.getItem('museBroadcastWsSighting') || 'null');
    } catch (e) { /* older hook: no evidence records */ }
    return out;
  };
  // One plain sentence of hook evidence for the verdicts, or ''
  // when there is nothing to add. States, in order: socket
  // sighting for an armed token; hook not running in this tab;
  // hook running but its counters saw nothing / saw traffic with
  // unreadable bodies.
  const hookEvidence = toks => {
    const hs = hookState();
    if (hs.ws && toks && toks.includes(hs.ws.token)) {
      return ' The companion hook SAW the token leave in a ' +
        'WebSocket frame, but no capture was stored — with ' +
        'hook v1.2 a socket send carrying the token IS the ' +
        'capture, so this sighting came from an older hook ' +
        'build, or the capture write failed. Update the hook ' +
        'to v1.2 or newer, reload this tab, and Learn again.';
    }
    if (!hs.tab) {
      return ' The companion hook (muse-learn-hook) has NOT ' +
        'checked in from this tab — installed and enabled in ' +
        'Tampermonkey is not the same as running here (a browser ' +
        'can decline to inject page-realm user scripts). Update ' +
        'it to v1.1+, reload this tab, and check the panel ' +
        'again; if it still has not checked in, the hook is not ' +
        'executing in this browser at all.';
    }
    const d = hs.diag;
    if (d && (d.fetch || d.xhr || d.beacon || d.ws)) {
      const counts = ['fetch×' + (d.fetch || 0),
        'xhr×' + (d.xhr || 0), 'beacon×' + (d.beacon || 0),
        'ws×' + (d.ws || 0)].join(', ');
      return ' The companion hook IS running in this tab (v' +
        (hs.tab.v || '?') + ') and saw, while armed: ' + counts +
        ' — bodies read ' + (d.read || 0) + ', unreadable ' +
        (d.unreadable || 0) + '. The token was in none of the ' +
        'readable ones, so the send left through a channel ' +
        'outside this page realm (a worker or another frame) ' +
        'or in an unreadable body.';
    }
    return ' The companion hook IS running in this tab (v' +
      (hs.tab.v || '?') + ', checked in ' +
      new Date(hs.tab.at || 0).toLocaleTimeString() + ') but ' +
      'its counters saw NO outgoing traffic while armed — the ' +
      'send did not travel through this tab\u2019s fetch, XHR, ' +
      'beacon or WebSocket at all.';
  };
  // v3.52 (F10/F12): one plain sentence stating whether
  // the capture machinery exists IN THIS TAB, rendered
  // into the armed status line at arm time — through
  // v3.51 the first warning that the companion hook was
  // absent arrived, at best, inside the 90 s diagnostic,
  // after the user had already spent a send. The main
  // script’s own watcher can still catch an ordinary
  // HTTP send; a WebSocket send can only ever be
  // captured by the hook.
  const hookArmNote = () => {
    const hs = hookState();
    if (hs.tab)
      return ' Companion hook: running in this tab (v' +
        (hs.tab.v || '?') + ') ✓.';
    if (hs.any)
      return ' Companion hook: NOT checked in from THIS ' +
        'tab (it has run in another tab) — a socket send, ' +
        'or a send through the app’s own early fetch, ' +
        'cannot be captured from here. Reload this tab; ' +
        'if it still has not checked in, the hook is not ' +
        'executing in this browser.';
    return ' Companion hook: NOT running in any tab — ' +
      'this script’s own watcher can still catch an ' +
      'ordinary HTTP send, but a WebSocket send cannot ' +
      'be learned without the hook. Install/enable ' +
      'muse-learn-hook, reload, and Learn again.';
  };
  // Every token a capture may match right now: this tab's recent
  // armings plus any fresh shared arming from another tab.
  const armedTokens = () => {
    const out = [];
    if (learning && !learning.done) {
      const mine = learning.tokens && learning.tokens.length
        ? learning.tokens : [{ t: learning.token }];
      mine.forEach(x => {
        if (!x || !x.t || out.includes(x.t)) return;
        // v3.52 (F13): tab-local tokens expire on the
        // same 24 h rule as the shared record — through
        // v3.51 they stayed matchable for the life of
        // the tab, so the same token matched in one tab
        // and not another.
        if (x.at && Date.now() - x.at >= LEARN_FRESH_MS) return;
        out.push(x.t);
      });
    }
    const shared = loadSharedLearn();
    if (shared) shared.tokens.forEach(t => {
      if (t && !out.includes(t)) out.push(t);
    });
    // v3.52 (F3): a consumed token stops matching
    // everywhere — through v3.51 it survived in every
    // other tab’s in-memory list after a capture, and
    // any later request carrying its string (a sync, an
    // echo, the token quoted in a new message) captured
    // AGAIN and overwrote the good template.
    const rec = loadSharedRecord();
    const consumed = rec ? rec.consumed : [];
    return consumed.length
      ? out.filter(t => !consumed.includes(t)) : out;
  };
  const learnActive = () =>
    (learning && !learning.done) || !!loadSharedLearn();
  // Per-transport traffic detail for the close-of-window report:
  // endpoints seen (first few, with methods) and how many bodies
  // were readable text vs unreadable. Local tab only — counts are
  // recorded on the tab that armed; a capture in another tab is
  // reported through the shared template instead.
  const noteTraffic = (kind, method, url, text) => {
    if (!learning || learning.done) return;
    const d = learning.detail = learning.detail ||
      { endpoints: [], read: 0, unreadable: 0 };
    const ep = kind + ' ' + (method || '') + ' ' + (url || '');
    if (d.endpoints.length < 6 && !d.endpoints.includes(ep))
      d.endpoints.push(ep);
    if (typeof text === 'string') d.read++; else d.unreadable++;
  };
  const currentChatId = () => {
    const m = location.pathname.match(UUID_RE) ||
              location.href.match(UUID_RE);
    return m ? m[0] : null;
  };

  const considerCapture = (method, url, headers, body) => {
    if (!learnActive()) return;
    // v3.52 (F2): NO early return on a stale tab-local
    // learning.done. Through v3.51 that flag — set by
    // this tab’s own capture and reset only by a Learn
    // click in this same tab — silently refused every
    // later cross-tab re-arm, while the panel showed an
    // armed state. Consumption is now per-token and
    // shared (the consumed list + the template-age
    // guard below), not a per-tab latch.
    if (!/^(POST|PUT|PATCH)$/i.test(method || '')) return;
    if (typeof body !== 'string') return;
    // v3.25: match ANY currently armed token (this tab's recent
    // armings + a fresh shared arming), not only the latest click.
    const token = armedTokens().find(t => body.includes(t));
    if (!token) return;
    // v3.52 (F3): a template already landed for the
    // arming that minted this token — whatever carries
    // the token string now (the app syncing the token
    // message, an echo, the token quoted later) is not
    // a new send action, and must not overwrite the
    // learned template with itself.
    const tpl0 = loadTpl();
    const tAt = tokenArmedAt(token);
    if (tpl0 && tAt && (tpl0.learnedAt || 0) >= tAt) return;
    // Find the chat id: prefer the one in the current URL; else any UUID
    // string in the body that differs from token-embedded values.
    let chatId = currentChatId();
    if (!chatId || !body.includes(chatId)) {
      const m = body.match(new RegExp(UUID_RE.source, 'i'));
      chatId = m ? m[0] : chatId;
    }
    let tplBody = body.split(token).join('{{TEXT}}');
    let idInBody = !!(chatId && body.includes(chatId));
    let idInUrl = !!(chatId && url.includes(chatId));
    if (chatId) tplBody = tplBody.split(chatId).join('{{CHAT_ID}}');
    const tplUrl = chatId ? url.split(chatId).join('{{CHAT_ID}}') : url;
    const learnedAt = Date.now();
    saveTpl({ url: tplUrl, method: method.toUpperCase(), headers,
              body: tplBody, idInBody, idInUrl, learnedAt });
    if (learning) learning.done = true;
    // v3.52 (F3/F9): the arming is consumed — PERSIST
    // that in the shared record instead of deleting it
    // (through v3.51: saveSharedLearn(null)), so every
    // tab stops matching the token and every panel can
    // see the outcome. When the matched token belongs
    // to the record’s arming, the whole arming is
    // consumed, exactly as the deletion used to mean;
    // a token armed only in this tab is added to the
    // consumed list without disturbing another tab’s
    // live arming. (Hook v1.2 deletes the record on ITS
    // captures; that path is covered by the interval
    // settle in the liveness loop and by the
    // template-age guard above.)
    const rec = loadSharedRecord();
    if (rec) {
      const consumed = new Set(rec.consumed || []);
      consumed.add(token);
      if (rec.tokens.includes(token)) {
        rec.tokens.forEach(t => consumed.add(t));
        rec.tokens = [];
        rec.status = 'captured';
        rec.learnedAt = learnedAt;
        rec.verdict = null;
        rec.verdictAt = 0;
      }
      rec.consumed = [...consumed].slice(-12);
      saveSharedRecord(rec);
    }
    if (ui.statusEl) {
      ui.statusEl.textContent = idInBody || idInUrl
        ? 'Learned ✓ — send action captured with a chat-id slot. You can broadcast now.'
        : 'Learned the request, but found NO chat-id slot in it — broadcast would send to the SAME chat every time. Re-learn from a chat page whose URL shows its chat id.';
    }
    if (ui.learnBtn) ui.learnBtn.textContent = 'Re-learn send action';
  };

  // v3.2: same sandbox note as the pin block — learn mode must hook the
  // PAGE's fetch/XHR, not the sandbox's, or it would never see a send.
  const pageWindow =
    (typeof unsafeWindow !== 'undefined' && unsafeWindow) || window;

  // v3.20: a send body is not always a plain string in init.body.
  // Through v3.19 that was the ONLY shape the watcher read, so a send
  // wrapped in a Request object (or URLSearchParams / FormData / Blob /
  // ArrayBuffer) sailed past invisible and the panel sat on
  // "Learning…" forever — exactly what Robert hit twice on Dec 19.
  // bodyToText normalizes every shape to text for token matching.
  // FormData is serialized urlencoded (and the replay header fixed up
  // in considerCapture's caller) — best effort; a multipart-only
  // endpoint would still need the Open-tabs fallback.
  const bodyToText = async body => {
    try {
      if (body == null) return null;
      if (typeof body === 'string') return body;
      if (typeof URLSearchParams !== 'undefined' &&
          body instanceof URLSearchParams) return body.toString();
      if (typeof FormData !== 'undefined' && body instanceof FormData) {
        const p = new URLSearchParams();
        body.forEach((v, k) => { if (typeof v === 'string') p.append(k, v); });
        return p.toString();
      }
      if (typeof Blob !== 'undefined' && body instanceof Blob)
        return await body.text();
      if (body instanceof ArrayBuffer)
        return new TextDecoder().decode(body);
      if (ArrayBuffer.isView && ArrayBuffer.isView(body))
        return new TextDecoder().decode(body);
    } catch (e) { /* unreadable body: not our capture */ }
    return null;
  };
  const noteSeen = kind => {
    if (learning && !learning.done) {
      learning.seen = learning.seen || {};
      learning.seen[kind] = (learning.seen[kind] || 0) + 1;
    }
  };

  const origFetch = pageWindow.fetch;
  pageWindow.fetch = function (input, init) {
    try {
      if (learnActive()) {
        const method = (init && init.method) ||
          (input && input.method) || 'GET';
        const url = typeof input === 'string' ? input :
          (input && input.url) || '';
        let headers = {};
        try {
          const h = (init && init.headers) || (input && input.headers);
          if (h) new Headers(h).forEach((v, k) => { headers[k] = v; });
        } catch (e) { /* headers optional */ }
        if (/^(POST|PUT|PATCH)$/i.test(method)) noteSeen('fetch');
        // Clone a Request BEFORE the original call consumes its body.
        let reqText = null;
        if ((!init || init.body == null) && input &&
            typeof input.clone === 'function') {
          try { reqText = input.clone().text(); } catch (e) { /* ignore */ }
        }
        const initBody = init ? init.body : null;
        Promise.resolve()
          .then(() => initBody != null ? bodyToText(initBody) : reqText)
          .then(body => {
            if (/^(POST|PUT|PATCH)$/i.test(method))
              noteTraffic('fetch', method, url, body);
            if (body) considerCapture(method, url, headers, body);
          })
          .catch(() => { /* capture must never break the page */ });
      }
    } catch (e) { /* capture must never break the page */ }
    return origFetch.apply(this, arguments);
  };

  const origXhrSend = pageWindow.XMLHttpRequest.prototype.send;
  pageWindow.XMLHttpRequest.prototype.send = function (body) {
    try {
      if (learnActive()) {
        noteSeen('xhr');
        const method = this.__bcMethod || 'POST';
        const url = this.__bcUrl || '';
        bodyToText(body).then(text => {
          noteTraffic('xhr', method, url, text);
          if (text) considerCapture(method, url, {}, text);
        }).catch(() => { /* ignore */ });
      }
    } catch (e) { /* ignore */ }
    return origXhrSend.apply(this, arguments);
  };

  // v3.20: sendBeacon is another shape a send can take.
  try {
    const nav = pageWindow.navigator;
    if (nav && typeof nav.sendBeacon === 'function') {
      const origBeacon = nav.sendBeacon.bind(nav);
      nav.sendBeacon = function (url, data) {
        try {
          if (learnActive()) {
            noteSeen('beacon');
            bodyToText(data).then(text => {
              noteTraffic('beacon', 'POST', String(url), text);
              if (text) considerCapture('POST', String(url), {}, text);
            }).catch(() => { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origBeacon(url, data);
      };
    }
  } catch (e) { /* ignore */ }

  // v3.20: if the send travels over a WebSocket there is no HTTP
  // request to template — say so plainly instead of sitting on
  // "Learning…" forever. The Open-tabs fallback remains the route.
  try {
    const WS = pageWindow.WebSocket;
    if (WS && WS.prototype && typeof WS.prototype.send === 'function') {
      const origWsSend = WS.prototype.send;
      WS.prototype.send = function (data) {
        try {
          if (learnActive()) {
            noteSeen('websocket');
            bodyToText(data).then(text => {
              noteTraffic('websocket', '', '', text);
              if (text && armedTokens().some(t => text.includes(t))) {
                // v3.25: RECORD the sighting and KEEP WATCHING.
                // Through v3.24 this set learning.done = true, and
                // considerCapture refuses to run once done is set —
                // a socket echo of the sent message landing before
                // the HTTP capture resolved killed HTTP learning
                // for the whole session (audit defect 3). The WS
                // verdict now arrives with the close-of-window
                // diagnostic instead of replacing the learning.
                if (learning && !learning.done) {
                  learning.wsEcho = true;
                  // v3.52 (F10): name the machinery honestly
                  // — through v3.51 this text credited the
                  // hook with the capture without checking
                  // the hook is running in this tab. Where
                  // it is not, a socket send can NEVER be
                  // learned from here (the capture exists
                  // only in the hook), and the panel must
                  // say so at sighting time, not post-mortem.
                  if (ui.statusEl) ui.statusEl.textContent =
                    hookState().tab
                      ? 'Token seen in a WebSocket frame — the ' +
                        'hook (v1.2) captures socket sends too; ' +
                        'still watching until the window closes…'
                      : 'Token seen in a WebSocket frame — but ' +
                        'the companion hook is NOT running in ' +
                        'this tab, and only the hook can ' +
                        'capture a socket send. This learn ' +
                        'cannot land from here: enable ' +
                        'muse-learn-hook, reload, and Learn ' +
                        'again — or send the token from a ' +
                        'tab where the hook runs. Still ' +
                        'watching…';
                }
              }
            }).catch(() => { /* ignore */ });
          }
        } catch (e) { /* ignore */ }
        return origWsSend.apply(this, arguments);
      };
    }
  } catch (e) { /* ignore */ }
  const origXhrOpen = pageWindow.XMLHttpRequest.prototype.open;
  pageWindow.XMLHttpRequest.prototype.open = function (method, url) {
    this.__bcMethod = method; this.__bcUrl = url;
    return origXhrOpen.apply(this, arguments);
  };

  // ---- replay ---------------------------------------------------------
  const jsonEscape = s => JSON.stringify(s).slice(1, -1);
  // v3.40: a template learned from a WebSocket send (hook
  // v1.2) replays as FRAMES over the app's own live socket,
  // retained by the hook in this page realm and published as
  // __museBroadcastLiveSocket. There is no HTTP request to
  // replay; the frame is composed from the captured shape
  // ({{CHAT_ID}} / {{TEXT}} substitution on the captured
  // frame string, so the byte shape is the app's own).
  const liveSocket = () => {
    try { return pageWindow.__museBroadcastLiveSocket || null; }
    catch (e) { return null; }
  };
  const socketOpen = () => {
    const live = liveSocket();
    return !!live && typeof live.isOpen === 'function' &&
           !!live.isOpen();
  };
  const broadcastWs = async (tpl, chats, text, report) => {
    // A JSON frame's text slot takes the escaped form (the
    // captured token sat inside a JSON string); a raw-string
    // frame takes the text as-is.
    const esc = tpl.frameJson === false
      ? (s => s) : jsonEscape;
    for (const chat of chats) {
      const frame = tpl.body.split('{{CHAT_ID}}').join(chat.id)
                            .split('{{TEXT}}').join(esc(text));
      let sent = false, why = '';
      try {
        const live = liveSocket();
        if (live && typeof live.send === 'function')
          sent = !!live.send(frame);
      } catch (e) { why = String(e && e.message || e); }
      report(chat, sent, sent ? 'WebSocket frame sent' :
        (why || 'no live socket open in this tab'));
      await new Promise(r => setTimeout(r, 600));
    }
  };
  const broadcast = async (tpl, chats, text, report) => {
    if (tpl.transport === 'websocket') {
      await broadcastWs(tpl, chats, text, report);
      return;
    }
    for (const chat of chats) {
      const url = tpl.url.split('{{CHAT_ID}}').join(chat.id);
      const body = tpl.body.split('{{CHAT_ID}}').join(chat.id)
                           .split('{{TEXT}}').join(jsonEscape(text));
      try {
        const res = await origFetch.call(pageWindow, url, {
          method: tpl.method, headers: tpl.headers || {},
          body, credentials: 'include'
        });
        report(chat, res.ok, 'HTTP ' + res.status);
      } catch (e) {
        report(chat, false, String(e && e.message || e));
      }
      await new Promise(r => setTimeout(r, 600));
    }
  };

  // ---- UI --------------------------------------------------------------
  const ui = {};
  const build = () => {
    const btn = document.createElement('button');
    btn.setAttribute('data-muse-bc-ui', '1'); // v3.36: excluded from the token-sighting scan
    btn.textContent = '📣 Broadcast';
    btn.style.cssText = 'position:fixed;bottom:16px;left:16px;z-index:99998;' +
      'background:#222;color:#fff;padding:8px 14px;border-radius:8px;' +
      'font:13px sans-serif;border:1px solid #555;cursor:pointer;opacity:.94';
    document.body.appendChild(btn);
    // v3.39: built hidden — the mic strip's 📣 button is
    // the launcher now (window.__museBroadcast30 below, with
    // this button kept as the click fallback other modules use).
    btn.style.display = 'none';

    const panel = document.createElement('div');
    panel.setAttribute('data-muse-bc-ui', '1'); // v3.36: the panel prints the token itself — never let the sighting scan count it
    panel.id = 'muse-bc-panel'; // v3.39: the toolbox's presets/sessions sections anchor here
    panel.style.cssText = 'position:fixed;bottom:60px;left:16px;z-index:99999;' +
      'width:340px;max-height:78vh;overflow:auto;background:#ffffff;color:#111;' +
      'border:1px solid #c9c9c9;border-radius:10px;padding:12px;' +
      'font:13px sans-serif;display:none;box-shadow:0 8px 30px rgba(0,0,0,.5)';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>Broadcast to side chats</b>' +
        '<button id="bcClose" style="background:none;border:none;color:#111;' +
          'font-size:16px;cursor:pointer">✕</button></div>' +
      '<textarea id="bcText" rows="4" placeholder="Message to send…" ' +
        'style="width:100%;box-sizing:border-box;margin:8px 0;background:#fff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:6px;padding:6px"></textarea>' +
      '<div style="margin:4px 0"><a href="#" id="bcAll" style="color:#8ab4f8">all</a>' +
        ' · <a href="#" id="bcNone" style="color:#8ab4f8">none</a>' +
        ' · <a href="#" id="bcEdit" style="color:#8ab4f8">edit list</a></div>' +
      '<div id="bcList"></div>' +
      '<div id="bcEditBox" style="display:none">' +
        '<textarea id="bcEditText" rows="8" style="width:100%;box-sizing:border-box;' +
          'background:#fff;color:#111;border:1px solid #c9c9c9;border-radius:6px"></textarea>' +
        '<button id="bcEditSave" style="margin:4px 0">Save list</button>' +
        '<div style="opacity:.7">One per line: Name | chat-id</div></div>' +
      '<div id="bcStatus" style="margin:8px 0;opacity:.85"></div>' +
      '<button id="bcLearn" style="margin-right:6px">Learn send action</button>' +
      '<button id="bcSend" style="margin-right:6px;font-weight:bold">Send</button>' +
      '<button id="bcOpen">Open tabs instead</button>' +
      '<div id="bcResults" style="margin-top:8px"></div>';
    document.body.appendChild(panel);
    ui.panel = panel;
    ui.statusEl = panel.querySelector('#bcStatus');
    ui.learnBtn = panel.querySelector('#bcLearn');
    ui.textEl = panel.querySelector('#bcText');
    ui.listEl = panel.querySelector('#bcList');
    ui.resultsEl = panel.querySelector('#bcResults');
    ui.sendBtn = panel.querySelector('#bcSend');

    const renderStatus = () => {
      const tpl = loadTpl();
      const rec = loadSharedRecord();
      const shared = rec && rec.status === 'armed' ? rec : null;
      // v3.52 (F5): a template at least as new as the
      // current arming outranks EVERY in-progress branch.
      // Through v3.51 the in-progress branches were
      // checked first, so a capture landing in another
      // tab re-rendered "Learning…" here (the storage
      // listener calls renderStatus) and only the arming
      // tab’s interval ever corrected it — panels in
      // different tabs disagreed about the same storage.
      const armAt = (learning && !learning.done &&
                     learning.armedAt) ||
                    (shared && shared.armedAt) || 0;
      if (tpl && (!armAt || (tpl.learnedAt || 0) >= armAt)) {
        if (tpl.transport === 'websocket') {
          ui.statusEl.textContent = 'Send action learned ✓ — ' +
            'WebSocket send, via the app\'s live connection (' +
            new Date(tpl.learnedAt).toLocaleString() + ').';
        } else {
          ui.statusEl.textContent = 'Send action learned ✓ (' +
            new Date(tpl.learnedAt).toLocaleString() + ').';
          ui.learnBtn.textContent = 'Re-learn send action';
        }
      } else if (learning && !learning.done && learning.diag) {
        // v3.25: a closed window's diagnostic survives panel
        // reopens — through v3.24 it was silently replaced by the
        // "One-time setup" text below.
        ui.statusEl.textContent = learning.diag;
      } else if (learning && !learning.done) {
        // v3.36: report what this tab's watcher has seen so far —
        // a bare token plus silence is what made every earlier
        // failure indistinguishable from "still waiting".
        // v3.52 (F12): the armed line also states whether
        // the capture machinery exists in this tab.
        const seen = Object.entries(learning.seen || {})
          .map(([k, v]) => k + '×' + v).join(', ');
        ui.statusEl.textContent = 'Learning: send this exact message in ' +
          'any open muse.ai tab now →  ' + learning.token +
          (seen ? '  (this tab\u2019s watcher has seen ' + seen +
            ' since arming — none carried the token yet)' : '') +
          hookArmNote();
      } else if (shared) {
        ui.statusEl.textContent = 'Learning (armed in another tab): ' +
          'send this exact message in any open muse.ai tab now →  ' +
          shared.tokens[shared.tokens.length - 1] + hookArmNote();
      } else if (rec && rec.status === 'failed' && rec.verdict) {
        // v3.52 (F9): the persisted verdict — written by
        // whichever tab’s diagnostic ran — outlives the
        // arming tab and shows in every tab’s panel,
        // instead of the failure existing only in one
        // tab’s memory until it closed.
        ui.statusEl.textContent = rec.verdict;
      } else if (rec && rec.status === 'captured') {
        ui.statusEl.textContent = 'Learned ✓ — the send action ' +
          'was captured in another tab. You can broadcast now.';
        ui.learnBtn.textContent = 'Re-learn send action';
      } else if (tpl && tpl.transport === 'websocket') {
        ui.statusEl.textContent = 'Send action learned ✓ — ' +
          'WebSocket send, via the app\'s live connection (' +
          new Date(tpl.learnedAt).toLocaleString() + ').';
      } else if (tpl) {
        ui.statusEl.textContent = 'Send action learned ✓ (' +
          new Date(tpl.learnedAt).toLocaleString() + ').';
        ui.learnBtn.textContent = 'Re-learn send action';
      } else {
        ui.statusEl.textContent = 'One-time setup: click "Learn send action", ' +
          'then send the token it shows as a normal message in any chat.';
      }
    };
    ui.renderStatus = renderStatus;
    // v3.25: a capture in ANOTHER tab writes the template to shared
    // localStorage — flip this tab's panel to Learned when it lands.
    window.addEventListener('storage', e => {
      if (e.key === LS_TPL && e.newValue) renderStatus();
      // v3.52: an arming or outcome change in another tab
      // re-renders this panel from the shared record too
      // (the 3 s interval is the backstop for same-tab
      // writes, which fire no storage event here).
      if (e.key === LS_LEARN) renderStatus();
    });

    const renderList = () => {
      const chats = loadChats();
      ui.listEl.innerHTML = '';
      chats.forEach((c, i) => {
        const row = document.createElement('label');
        row.style.cssText = 'display:block;padding:2px 0;cursor:pointer';
        const cb = document.createElement('input');
        cb.type = 'checkbox'; cb.checked = !!c.on;
        cb.addEventListener('change', () => {
          const all = loadChats(); all[i].on = cb.checked; saveChats(all);
          disarm();
        });
        row.appendChild(cb);
        row.appendChild(document.createTextNode(' ' + c.name));
        ui.listEl.appendChild(row);
      });
    };

    let armed = false;
    const disarm = () => { armed = false; ui.sendBtn.textContent = 'Send'; };
    ui.disarm = disarm;

    // v3.39: the mic strip's 📣 button toggles the panel
    // through this API (the floating button above is built
    // hidden now); the toggle runs the same listener below.
    window.__museBroadcast30 = { toggle: () => btn.click(), panel };
    btn.addEventListener('click', () => {
      const open = panel.style.display !== 'none';
      panel.style.display = open ? 'none' : 'block';
      if (!open) { renderList(); renderStatus(); }
    });
    panel.querySelector('#bcClose').addEventListener('click', () =>
      { panel.style.display = 'none'; });

    panel.querySelector('#bcAll').addEventListener('click', e => {
      e.preventDefault();
      saveChats(loadChats().map(c => ({ ...c, on: true })));
      renderList(); disarm();
    });
    panel.querySelector('#bcNone').addEventListener('click', e => {
      e.preventDefault();
      saveChats(loadChats().map(c => ({ ...c, on: false })));
      renderList(); disarm();
    });
    const editBox = panel.querySelector('#bcEditBox');
    panel.querySelector('#bcEdit').addEventListener('click', e => {
      e.preventDefault();
      const chats = loadChats();
      panel.querySelector('#bcEditText').value =
        chats.map(c => c.name + ' | ' + c.id).join('\n');
      editBox.style.display = editBox.style.display === 'none' ? 'block' : 'none';
    });
    panel.querySelector('#bcEditSave').addEventListener('click', () => {
      const prev = loadChats();
      const onById = {};
      prev.forEach(c => { onById[c.id] = c.on; });
      const lines = panel.querySelector('#bcEditText').value
        .split('\n').map(s => s.trim()).filter(Boolean);
      const chats = [];
      for (const line of lines) {
        const [name, id] = line.split('|').map(s => (s || '').trim());
        if (name && id && UUID_RE.test(id))
          chats.push({ name, id, on: onById[id] !== false });
      }
      if (chats.length) { saveChats(chats); renderList(); disarm(); }
      editBox.style.display = 'none';
    });

    ui.learnBtn.addEventListener('click', () => {
      const token = newLearnToken();
      const armAt = Date.now();
      // v3.25: keep the recent tokens matchable (a re-click used to
      // kill the previous token outright) and share the arming with
      // every muse.ai tab via localStorage — arm here, send there.
      // v3.52 (F1): the shared record is the source of
      // truth. Through v3.51 this handler built the token
      // list from the TAB-LOCAL learning object only and
      // overwrote the shared record wholesale — arming
      // in a second tab silently orphaned the first
      // tab’s token, which then could never match
      // anywhere and nothing anywhere said so. Now the
      // record’s existing tokens (armed from ANY tab)
      // merge with this tab’s, each keeping its own
      // arming time and origin in tokenMeta.
      const prevRec = loadSharedRecord();
      const merged = [];
      const pushTok = (t, at, tab, chat) => {
        if (t && !merged.some(x => x.t === t))
          merged.push({ t, at: at || armAt, tab, chat });
      };
      if (prevRec && prevRec.status !== 'captured')
        (prevRec.tokens || []).forEach(t => {
          const meta = prevRec.tokenMeta &&
            prevRec.tokenMeta[t];
          pushTok(t, meta && meta.at, meta && meta.tab,
                  meta && meta.chat);
        });
      if (learning && !learning.done && learning.tokens)
        learning.tokens.forEach(x => pushTok(x.t, x.at, BC_TAB));
      pushTok(token, armAt, BC_TAB, currentChatId() || undefined);
      const tokens = merged.slice(-LEARN_TOKENS_KEPT);
      learning = { token, tokens, done: false, seen: {},
                   armedAt: armAt };
      const tokenMeta = {};
      tokens.forEach(x => {
        tokenMeta[x.t] = { at: x.at };
        if (x.tab) tokenMeta[x.t].tab = x.tab;
        if (x.chat) tokenMeta[x.t].chat = x.chat;
      });
      saveSharedRecord({ v: 2, tokens: tokens.map(x => x.t),
        tokenMeta, armedAt: armAt, status: 'armed',
        verdict: null, verdictAt: 0,
        consumed: prevRec ? (prevRec.consumed || []) : [],
        learnedAt: 0 });
      renderStatus();
      // Close-of-window diagnostic: after 90 s with no capture in
      // ANY tab, say plainly what this tab's watcher DID see —
      // transports, endpoints, bodies read vs unreadable, whether
      // the token ever appeared — and keep it in mine.diag so a
      // panel reopen re-shows it instead of the setup text.
      const mine = learning;
      setTimeout(() => {
        if (learning !== mine || mine.done) return;
        const tpl = loadTpl();
        if (tpl && tpl.learnedAt >= (mine.armedAt || 0)) {
          mine.done = true;
          ui.statusEl.textContent = 'Learned ✓ — the send action ' +
            'was captured in another tab. You can broadcast now.';
          if (ui.learnBtn) ui.learnBtn.textContent =
            'Re-learn send action';
          return;
        }
        const d = mine.detail ||
          { endpoints: [], read: 0, unreadable: 0 };
        const seen = Object.entries(mine.seen || {})
          .map(([k, v]) => k + '×' + v).join(', ');
        let msg = 'Not learned after 90 s. ';
        if (mine.wsEcho) {
          msg += 'The token WAS seen in a WebSocket frame, but ' +
            'no capture — HTTP or socket — was stored. With ' +
            'hook v1.2 the socket send itself is capturable, so ' +
            'this sighting predates v1.2 or its write failed: ' +
            'update the companion hook, reload, and Learn ' +
            'again. ';
        } else if (!seen) {
          msg += 'The watcher saw NO outgoing sends at all in ' +
            'this tab — the app may hold a private copy of fetch ' +
            'from before this script loaded (no userscript hook ' +
            'can see it), or this tab is running an older ' +
            'installed build than v3.25. ';
        } else {
          msg += 'The watcher saw outgoing traffic (' + seen + ')' +
            (d.endpoints.length
              ? ' — ' + d.endpoints.map(e => e.slice(0, 90))
                  .join('; ')
              : '') +
            '. Bodies read: ' + d.read + ', unreadable: ' +
            d.unreadable + '; the token appeared in NO readable ' +
            'body. ';
        }
        msg += 'The token stays armed for 24 hours (v3.36) and is ' +
          'shared with your other muse.ai tabs — send it in any ' +
          'tab, or click "Learn send action" to arm a fresh one.';
        // v3.38: close with the companion hook's own evidence, so
        // the diagnostic distinguishes hook-absent from
        // hook-present-but-blind from socket-send.
        msg += hookEvidence((mine.tokens || []).map(x => x.t));
        mine.diag = msg;
        ui.statusEl.textContent = msg;
        // v3.52 (F9): persist the verdict to the shared
        // record — through v3.51 it lived only in this
        // tab’s memory, so closing the arming tab (or
        // watching any other tab) destroyed the only
        // record that a learn was attempted and failed.
        // Guarded to THIS arming: a newer arming from
        // another tab is never overwritten by a stale
        // diagnostic. If this tab is gone by 90 s, any
        // tab’s interval persists a verdict at 105 s.
        const rec = loadSharedRecord();
        if (rec && rec.status === 'armed' &&
            rec.armedAt === mine.armedAt) {
          rec.status = 'failed';
          rec.verdict = msg;
          rec.verdictAt = Date.now();
          saveSharedRecord(rec);
        }
      }, 90000);
    });

    ui.sendBtn.addEventListener('click', async () => {
      const text = ui.textEl.value.trim();
      const targets = loadChats().filter(c => c.on);
      if (!text) { ui.statusEl.textContent = 'Write a message first.'; return; }
      if (!targets.length) { ui.statusEl.textContent = 'No chats selected.'; return; }
      const tpl = loadTpl();
      if (!tpl) {
        ui.statusEl.textContent = 'Learn the send action first (one-time setup).';
        return;
      }
      if (!tpl.idInBody && !tpl.idInUrl) {
        ui.statusEl.textContent = 'The learned request has no chat-id slot — ' +
          're-learn from a chat page whose URL shows its chat id.';
        return;
      }
      if (tpl.transport === 'websocket' && !socketOpen()) {
        // v3.40: a socket template replays over the app's
        // own live connection; with no open socket there is
        // nothing to send through, and the panel must SAY
        // so — never arm a send that cannot travel.
        ui.statusEl.textContent = 'The learned send action ' +
          'travels over the app\'s WebSocket, but no live ' +
          'socket is open in this tab right now — the ' +
          'connection may have dropped. Reload the tab so ' +
          'the app reconnects, or use "Open tabs instead".';
        return;
      }
      if (!armed) {
        armed = true;
        ui.sendBtn.textContent = 'Click again to send to ' +
          targets.length + ' chats';
        setTimeout(disarm, 5000);
        return;
      }
      disarm();
      ui.resultsEl.innerHTML = '';
      const report = (chat, ok, why) => {
        const d = document.createElement('div');
        d.textContent = (ok ? '✓ ' : '✗ ') + chat.name + ' — ' + why;
        d.style.color = ok ? '#9ece6a' : '#f7768e';
        ui.resultsEl.appendChild(d);
      };
      await broadcast(tpl, targets, text, report);
      ui.statusEl.textContent = 'Broadcast finished.';
    });

    panel.querySelector('#bcOpen').addEventListener('click', async () => {
      const text = ui.textEl.value.trim();
      const targets = loadChats().filter(c => c.on);
      if (text) {
        try { await navigator.clipboard.writeText(text); } catch (e) { /* ignore */ }
      }
      targets.forEach(c =>
        window.open('https://muse.ai/chat/' + c.id, '_blank'));
      ui.statusEl.textContent = 'Opened ' + targets.length +
        ' chat tabs; the message is on your clipboard — paste + send in each.';
    });
  };

  // v3.19: build() is one-shot; the DOMContentLoaded fallback
  // could never fire at document-idle, and a hydration / route
  // teardown that removed the button left broadcast dead for
  // the session (every broadcast click just toasted "not
  // ready"). Arm against a late body and re-build on actual
  // disappearance. (The button being display:none — hidden by
  // the v3.10 module — still counts as alive.)
  const bcArm = () => {
    if (document.body) { build(); return true; }
    return false;
  };
  if (!bcArm()) {
    const iv = setInterval(() => {
      if (bcArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(() => {
    if (!document.body) return;
    const alive = [...document.querySelectorAll('button')]
      .some(b => b.textContent &&
                 b.textContent.indexOf('📣') !== -1);
    if (!alive) build();
    // v3.52 (F4/F9/F2): persisted learn state is surfaced
    // BEFORE the learnActive() early return in the try
    // block below. Through v3.51 that return sat first,
    // and a hook capture consumes the arming in the same
    // write sequence that lands the template — so in a
    // tab that had merely ADOPTED the arming, learnActive()
    // was already false, the template flip below was
    // unreachable, and the panel sat on "Learning…"
    // forever (F4). The shared record + template are now
    // rendered in every tab whenever they change.
    try {
      const recNow = loadSharedRecord();
      const tplNow0 = loadTpl();
      const keyNow = (recNow ? [recNow.status || 'armed',
        recNow.armedAt || 0, recNow.verdictAt || 0,
        recNow.learnedAt || 0].join('|') : 'none') + '#' +
        (tplNow0 ? (tplNow0.learnedAt || 0) : 0);
      if (keyNow !== lastLearnKey) {
        lastLearnKey = keyNow;
        // F2: a NEWER arming than the one this tab
        // consumed re-arms this tab — drop the stale
        // done state so a capture can land here again.
        if (learning && learning.done && recNow &&
            recNow.status === 'armed' &&
            (recNow.armedAt || 0) > (learning.armedAt || 0))
          learning = null;
        // Settle: a template landed for an arming still
        // marked armed (the capture arrived via the
        // hook, whose write this tab only observes) —
        // persist the consumption so the arming’s
        // tokens stop matching everywhere (F3).
        if (recNow && recNow.status === 'armed' && tplNow0 &&
            (tplNow0.learnedAt || 0) >= (recNow.armedAt || 0)) {
          const consumed = new Set(recNow.consumed || []);
          (recNow.tokens || []).forEach(t => consumed.add(t));
          recNow.consumed = [...consumed].slice(-12);
          recNow.tokens = [];
          recNow.status = 'captured';
          recNow.learnedAt = tplNow0.learnedAt;
          recNow.verdict = null;
          recNow.verdictAt = 0;
          saveSharedRecord(recNow);
          lastLearnKey = ''; // re-render on the settled record
        }
        if (ui.renderStatus) ui.renderStatus();
      }
      // F9: the 90 s diagnostic is no longer only the
      // arming tab’s closure. Any tab that finds an
      // arming 105 s old with no verdict persists one —
      // the arming tab’s own richer verdict lands at
      // 90 s and wins in the normal case; if that tab
      // closed, this is the only verdict there will
      // ever be, which is exactly the point.
      if (recNow && recNow.status === 'armed' && !recNow.verdict &&
          Date.now() - (recNow.armedAt || 0) >= 105000) {
        const msg = 'Not learned after 90 s. No capture ' +
          'landed in any tab for the arming from ' +
          new Date(recNow.armedAt).toLocaleTimeString() + '.' +
          hookEvidence(recNow.tokens || []) +
          ' The token stays armed for 24 hours (v3.36) ' +
          'and is shared with your other muse.ai tabs — ' +
          'send it in any tab, or click "Learn send ' +
          'action" to arm a fresh one.';
        recNow.status = 'failed';
        recNow.verdict = msg;
        recNow.verdictAt = Date.now();
        saveSharedRecord(recNow);
        lastLearnKey = '';
        if (ui.renderStatus) ui.renderStatus();
      }
    } catch (e) { /* the flip must never break the page */ }
    // v3.52 (F14): an UNARMED token sighting gets a named
    // verdict instead of silence. When nothing is armed,
    // a token-shaped string rendered as a sent message is
    // a recycled artifact — an old token, or one restored
    // from a composer draft (see the draft exclusion in
    // the toolbox module) — and can never teach
    // anything. Through v3.51 it just sat there looking
    // exactly like a fresh Learn failure. Say so, once
    // per token per session. This block sits BEFORE the
    // v3.36 flips block below on purpose: that block
    // returns out of the whole tick when nothing is
    // armed, which is exactly this block’s case. And a
    // persisted 'failed' verdict (richer — it carries
    // the hook evidence) is never overwritten by this
    // plainer one.
    try {
      if (ui.statusEl && !learnActive()) {
        const recP = loadSharedRecord();
        if (!(recP && recP.status === 'failed' && recP.verdict)) {
          const walker = document.createTreeWalker(document.body,
            NodeFilter.SHOW_TEXT);
          let hit = null;
          let node;
          while ((node = walker.nextNode())) {
            const el = node.parentElement;
            if (!el) continue;
            if (el.closest('[data-muse-bc-ui], [data-muse-ui]')) continue;
            if (el.closest('textarea, input, [contenteditable]')) continue;
            const m = node.nodeValue &&
              node.nodeValue.match(LEARN_TOKEN_PATTERN);
            if (m) { hit = m[0]; break; }
          }
          if (hit && hit !== patternVerdictFor && !isConsumed(hit)) {
            patternVerdictFor = hit;
            ui.statusEl.textContent = 'That token (' + hit + ') ' +
              'is not armed — it may be an old one, left ' +
              'over from an earlier Learn or restored from ' +
              'a draft. It cannot teach the send action. ' +
              'Click "Learn send action" for a fresh token.';
          }
        }
      }
    } catch (e) { /* the verdict must never break the page */ }
    // v3.36 (audit defects 5 and 6): two flips that must not wait
    // for a panel reopen or the 90 s diagnostic.
    try {
      if (!learnActive() || !ui.statusEl) return;
      const sharedNow = loadSharedLearn();
      const armAt = (learning && !learning.done && learning.armedAt) ||
        (sharedNow && sharedNow.armedAt) || 0;
      const tplNow = loadTpl();
      if (tplNow && armAt && (tplNow.learnedAt || 0) >= armAt) {
        // A capture landed while this tab sat armed — in another
        // tab, or in THIS tab via the document-start companion
        // hook (whose same-tab write fires no 'storage' event).
        if (learning && !learning.done) learning.done = true;
        if (ui.learnBtn) ui.learnBtn.textContent =
          'Re-learn send action';
        if (ui.renderStatus) ui.renderStatus();
        return;
      }
      // DOM sighting verdict: the armed token rendered as a sent
      // message in the page — outside this script's own UI (the
      // panel prints the token itself) and outside any composer
      // or input (where the token sits BEFORE sending) — while no
      // capture has landed means the send happened through a
      // channel this tab's hooks cannot see. Name it, keep
      // watching: a capture anywhere still flips to Learned.
      const toks = armedTokens();
      if (!toks.length) return;
      const walker = document.createTreeWalker(document.body,
        NodeFilter.SHOW_TEXT);
      let sighted = null;
      let node;
      while ((node = walker.nextNode())) {
        const el = node.parentElement;
        if (!el) continue;
        if (el.closest('[data-muse-bc-ui]')) continue;
        if (el.closest('textarea, input, [contenteditable]')) continue;
        const hit = toks.find(t =>
          node.nodeValue && node.nodeValue.includes(t));
        if (hit) { sighted = hit; break; }
      }
      if (sighted && !(learning && learning.sighting === sighted)) {
        if (learning) learning.sighting = sighted;
        ui.statusEl.textContent = 'Your token message is ON this ' +
          'page — the send happened, but no HTTP request carrying ' +
          'it was captured in this tab.' +
          // v3.38: the verdict now quotes the hook's own evidence
          // (check-in, counters, socket sighting) instead of
          // naming the hook as a talisman — the three states it
          // distinguishes are hook-absent, hook-present-but-blind,
          // and socket-send, and each has a different next step.
          hookEvidence(toks) +
          ' Still watching — a capture in any tab flips ' +
          'this panel to Learned.';
      }
    } catch (e) { /* the verdict must never break the page */ }
  }, 3000);
    console.info('[muse] module broadcast (v3.0) ready');
  } catch (e) {
    console.error('[muse] module broadcast (v3.0) init failed:', e);
  }
})();

// ======================================================================
// v3.2 — Toolbox: presets, sessions checklist + broadcast, draft
// autosave, in-conversation search, export/import — and, since
// v3.31, the dwell place-keeping system described below.
//
// v3.31 (Robert, Dec 20, 2026): this module's read-tracking was
// REBUILT. Through v3.30 it carried a hand-operated apparatus —
// ✔ complete marks, a read-to line with an unread divider, ★
// bookmarks, a 5 s auto-mark, collapse-above-last-✔,
// jump-to-last-checked, and scroll-position memory. Robert: "the
// current mark read/current reading line, bookmark, manually
// mark read, all of it is just trying to achieve that, so please
// remove it all and reimplement a better solution to achieve
// it." All of it is removed — code, UI, styles, storage keys;
// the auditable list is in BUILD-v3.31-REPORT.md — and replaced
// by the dwell system further below: per-message on-screen dwell
// gated on the window being visible AND focused, length-scaled
// read thresholds, heat edge bars, jump-to-last-unread with
// auto-load, jump-to-bottom, a skip guard, and a
// full-conversation missed-content review pass. The visible
// surface is deliberately just the two jumps (mic strip / dock /
// panel); everything else is engine.
//
// MESSAGE IDENTITY: the app exposes no stable per-message id
// this script can rely on, so a message's key is
//   fnv1a(normalized text, first 1200 chars) + ':' + index among messages
// and dwell is stored under conversation key -> message key.
// Tradeoff (accepted, per brief): if the app re-renders the
// same text at a different index, or edits a message's text, a
// key can detach; lookups fall back to the hash half.
//
// STORAGE: one object in Tampermonkey storage (GM_setValue/GM_getValue,
// key 'museToolboxV1') so Tampermonkey's own sync carries
// everything; localStorage under the same key is the fallback
// when GM_* is absent, and a fallback-era localStorage copy is
// migrated into GM on sight. v3.7: explicit actions (preset
// save, import) write synchronously and any pending debounced
// write flushes on pagehide — through v3.6 the 250 ms debounce
// was the only path, so a refresh inside the window lost the
// change. A store that exists but cannot be read/parsed blocks
// writes instead of being overwritten by fresh defaults.
// =====================================================================
(() => {
  try {
  const STORE_KEY = 'museToolboxV1';
  const hasGM = typeof GM_setValue === 'function' &&
                typeof GM_getValue === 'function';
  const emptyStore = () => ({ presets: {}, sessions: {}, drafts: {},
    dwell: {}, dwellResume: {}, showArchived: false,
    autoApprove: true, heat: true, aaTotal: 0, aaLog: [],
    // v3.47: per-conversation catch-up state (the
    // explicit bookmark), keyed exactly like dwell.
    catchup: {} });
  // v3.7: the load outcome matters. parseStore returns the stored
  // object, undefined when nothing is stored under the key, or null
  // when a value EXISTS but cannot be parsed. Through v3.6 all three
  // collapsed into "use fresh defaults" — and the first automatic
  // storeSave afterwards (scroll position, last-seen, auto-approve)
  // overwrote the real on-disk store with those defaults, so one bad
  // boot permanently erased every mark and bookmark. Now a corrupt
  // or unreadable store flips storeWritable off: the in-memory
  // defaults still drive the UI for the session, but nothing is
  // written back over data we failed to read.
  let storeWritable = true;
  const parseStore = raw => {
    if (raw == null || raw === '') return undefined;
    if (typeof raw === 'object') return raw;
    try {
      const obj = JSON.parse(raw);
      return (obj && typeof obj === 'object') ? obj : null;
    } catch (e) { return null; }
  };
  const storeLoad = () => {
    let raw = null;
    if (hasGM) {
      try { raw = GM_getValue(STORE_KEY, null); }
      catch (e) { storeWritable = false; }
    }
    let obj = parseStore(raw);
    if (obj === null) storeWritable = false; // GM copy exists, unreadable
    if (obj === undefined) {
      // Nothing in GM (or no GM at all): look in the localStorage
      // fallback. Sessions that ran without GM — a manager without
      // the legacy grants, pre-grant builds — left their data there,
      // and through v3.6 it was simply ignored once GM read empty.
      // v3.7 adopts it and migrates it into GM.
      let lsRaw = null;
      try { lsRaw = localStorage.getItem(STORE_KEY); }
      catch (e) { /* blocked storage: no fallback copy to adopt */ }
      obj = parseStore(lsRaw);
      if (obj === null && lsRaw != null) storeWritable = false;
      if (obj && hasGM) {
        try { GM_setValue(STORE_KEY, JSON.stringify(obj)); }
        catch (e) { /* migration is best-effort; load already has it */ }
      }
    }
    return obj ? Object.assign(emptyStore(), obj) : emptyStore();
  };
  let store = storeLoad();
  // v3.47: stores written before v3.47 have no catchup
  // slot; adopt an empty one without touching the rest.
  if (!store.catchup || typeof store.catchup !== 'object')
    store.catchup = {};
  // v3.31: legacy read-tracking keys are deleted on sight — marks,
  // bookmarks, lastSeen, scrollPos and autoMarkRead belonged to
  // the apparatus the dwell system replaces, and dropping them
  // here means the next storeSave writes a store without them.
  ['marks', 'bookmarks', 'lastSeen', 'scrollPos', 'autoMarkRead']
    .forEach(k => { delete store[k]; });
  let saveTimer = 0;
  const writeStoreNow = () => {
    if (!storeWritable) return;
    try {
      const raw = JSON.stringify(store);
      if (hasGM) GM_setValue(STORE_KEY, raw);
      else localStorage.setItem(STORE_KEY, raw);
    } catch (e) { /* storage full/blocked: features degrade, page fine */ }
  };
  const storeSave = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { saveTimer = 0; writeStoreNow(); }, 250);
  };
  // v3.7: synchronous flush for explicit user actions (✔, ★, preset
  // save, import) and for page teardown. Through v3.6 the 250 ms
  // debounce above was the ONLY write path and nothing flushed on
  // unload — mark a message complete, refresh inside the window, and
  // the write died with the page: "doesn't keep between refresh."
  const storeFlush = () => {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; }
    writeStoreNow();
  };
  window.addEventListener('pagehide', storeFlush);
  window.addEventListener('beforeunload', storeFlush);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') storeFlush();
  });

  // v3.52 (F14): Broadcast Learn tokens (minted by the
  // broadcast module) must never ride a composer draft
  // — see the purge below, maybeRestoreDraft, and the
  // autosave handler.
  const LEARN_TOKEN_RE = /BROADCAST-LEARN-[A-Z0-9]{4,}/;

  // v3.45: one-time purge of the search-box residue.
  // While a finder could mistake the sidebar search
  // box for the composer, a typed email address could
  // be autosaved as a conversation draft and restored
  // into the search box on arrival (Robert, Dec 22).
  // A draft whose ENTIRE content is one bare email
  // address is that residue, not a message he meant
  // to send — delete those once, keep everything else
  // byte for byte. Flagged in the store so it runs
  // exactly once; the values themselves are never
  // logged, only the count.
  if (!store.draftEmailPurgeV345) {
    store.draftEmailPurgeV345 = true;
    let purged = 0;
    if (store.drafts && typeof store.drafts === 'object') {
      Object.keys(store.drafts).forEach(k => {
        const v = store.drafts[k];
        if (typeof v === 'string' &&
            /^\s*[^\s@]+@[^\s@]+\.[^\s@]+\s*$/.test(v)) {
          delete store.drafts[k];
          purged++;
        }
      });
    }
    if (purged)
      console.info('[muse] v3.45: purged ' + purged +
        ' stored draft(s) that were a bare email address' +
        ' (search-box residue); real drafts untouched');
    storeSave();
  }

  // v3.52: one-time purge of recycled-token drafts
  // (audit F14). A stored draft whose ENTIRE content is
  // a Broadcast Learn token is the Dec 21 residue: a
  // token left sitting in a composer, autosaved, and —
  // three days later — restored in front of a live
  // question and sent glued to it, with no arming
  // anywhere near it. Drafts merely CONTAINING a token
  // are handled at restore time (the token is stripped,
  // the rest kept); only the pure-token drafts are
  // deleted here. Flagged in the store so it runs
  // exactly once; the values are never logged, only
  // the count.
  if (!store.draftTokenPurgeV352) {
    store.draftTokenPurgeV352 = true;
    let purged = 0;
    if (store.drafts && typeof store.drafts === 'object') {
      Object.keys(store.drafts).forEach(k => {
        const v = store.drafts[k];
        if (typeof v === 'string' &&
            /^BROADCAST-LEARN-[A-Z0-9]{4,}$/.test(v.trim())) {
          delete store.drafts[k];
          purged++;
        }
      });
    }
    if (purged)
      console.info('[muse] v3.52: purged ' + purged +
        ' stored draft(s) that were a bare Broadcast Learn' +
        ' token (recycled-token residue); real drafts untouched');
    storeSave();
  }

  const UUID_RE = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const convKey = () => {
    const m = location.pathname.match(UUID_RE);
    return m ? 'chat:' + m[0].toLowerCase() : 'path:' + location.pathname;
  };

  // v3.9: the candidate pool is scoped to the conversation column,
  // anchored on the composer. Through v3.8 this scanned the WHOLE
  // document for the largest scrollable element — but the chat-list
  // sidebar is a large scrollable element too, and it won whenever
  // the open conversation was short (its scroller not overflowing,
  // so it failed the +50 overflow test) or simply smaller than the
  // sidebar. findMessages() then took the sidebar's chat rows as
  // "messages" and refresh() injected ✔/★ next to "Main chat".
  // The sidebar never contains the composer, so anchoring on it
  // excludes the sidebar by construction: walk up from the composer
  // and stop at the first ancestor whose subtree holds a scrollable
  // element — that ancestor is the conversation column (or the
  // scroller itself, when the composer sits inside it). No composer
  // on the page means no conversation is open and nothing is marked.
  // (findComposer is defined further down in this block; scrollerEl
  // is only invoked at runtime, after the whole block has run.)
  const scrollerEl = () => {
    const ed = findComposer();
    if (!ed) return null;
    const scrollable = el => {
      if (el.closest('[data-muse-ui]')) return false;
      const s = getComputedStyle(el);
      return s.overflowY === 'auto' || s.overflowY === 'scroll';
    };
    // Safety net: a chat-navigation list (the sidebar's defining
    // content — many links to other chats, the same signal
    // scanSessions uses to find the sidebar) is never the message
    // list. Only consulted when a non-nav candidate exists in the
    // same pool, so a message that merely contains a chat link
    // can't disqualify its own scroller.
    const navLike = el =>
      el.querySelectorAll('a[href*="/chat/"]').length >= 3;
    let node = ed.parentElement;
    for (let depth = 0; node && depth < 12; depth++,
         node = node.parentElement) {
      const pool = [];
      if (scrollable(node)) pool.push(node);
      node.querySelectorAll('div, main, section').forEach(el => {
        if (scrollable(el)) pool.push(el);
      });
      if (!pool.length) continue;
      const plain = pool.filter(el => !navLike(el));
      const cands = plain.length ? plain : pool;
      // Prefer a scroller that actually overflows (the live message
      // list in a long chat). In a short chat nothing overflows, and
      // the largest scrollable in the column is still the list.
      const over = cands.filter(el =>
        el.scrollHeight > el.clientHeight + 50);
      const pick = over.length ? over : cands;
      let best = null, area = 0;
      pick.forEach(el => {
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      });
      return best;
    }
    return null;
  };

  // Message elements: prefer explicit app hooks when present; otherwise
  // walk down the scroller's single-child wrapper chain and take the
  // container's element children as the message blocks.
  const findMessages = () => {
    const s = scrollerEl();
    if (!s) return [];
    let els = s.querySelectorAll(
      '[data-message-id], [data-testid*="message" i], [data-role="message"]');
    if (!els.length) {
      let node = s;
      while (node.children.length === 1 && node.firstElementChild &&
             !node.firstElementChild.closest('[data-muse-ui]'))
        node = node.firstElementChild;
      els = [...node.children].filter(el =>
        !el.hasAttribute('data-muse-ui') && el.textContent.trim().length > 0);
    }
    return [...els];
  };

  // Text of a message with our own injected UI excluded (the ✔/★ glyphs
  // must not feed the identity hash, or keys would change after attach).
  const cleanText = el => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: n => n.parentElement &&
        n.parentElement.closest('[data-muse-ui]')
        ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let out = '';
    while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
    return out.replace(/\s+/g, ' ').trim();
  };
  const fnv = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };
  const msgKey = (el, idx) =>
    fnv(cleanText(el).slice(0, 1200)) + ':' + idx;
  const keyOf = el => el.dataset.museKey || null;

  const style = document.createElement('style');
  style.textContent =
    '.muse-msg{position:relative}' +
    // v3.31: the dwell heat bar — a 3px edge bar per message,
    // cold (faint blue) at zero dwell, warming to solid orange
    // at the read threshold. A child element with
    // pointer-events:none: it never touches the message text
    // and never intercepts a click.
    '.muse-heat{position:absolute;left:0;top:0;bottom:0;width:3px;' +
      'border-radius:2px;pointer-events:none}' +
    // v3.35: the per-message mark button — small, top-right of the
    // message (messages are .muse-msg{position:relative}), quiet
    // until hovered. It is a child element marked data-muse-ui, so
    // cleanText excludes its glyph from the identity hash.
    '.muse-markbtn{position:absolute;top:4px;right:4px;width:20px;' +
      'height:20px;padding:0;border:1px solid rgba(127,127,127,.45);' +
      'border-radius:6px;background:rgba(127,127,127,.14);' +
      'color:inherit;cursor:pointer;font-size:12px;line-height:1;' +
      'display:flex;align-items:center;justify-content:center;' +
      'opacity:.35;z-index:5}' +
    '.muse-markbtn:hover{opacity:1;background:rgba(127,127,127,.30)}' +
    '.muse-flash{outline:2px solid #8ab4f8 !important;' +
      'background:rgba(138,180,248,.13)}' +
    '.muse-hit{outline:2px solid #e0af68 !important}';
  document.documentElement.appendChild(style);

  function toast(msg) {
    const d = document.createElement('div');
    d.setAttribute('data-muse-ui', 'toast');
    d.textContent = msg;
    d.style.cssText = 'position:fixed;bottom:64px;right:16px;z-index:99999;' +
      'background:#222;color:#fff;padding:6px 12px;border-radius:6px;' +
      'font:13px sans-serif;opacity:.94';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 1600);
  }

  // v3.37: the toolbox's jumps are Robert's taps — they land
  // through the scroll module's single movement path (its
  // land()), which applies the move once and re-bases the
  // defensive hold at the destination instead of the hold
  // restoring against the jump. Through v3.36 these jumps
  // dispatched a synthetic wheel to release the pin and assigned
  // scrollTop directly; the pin is gone, and the hold must be
  // told, not fought. The fallback keeps this module working if
  // the scroll module ever failed to init.
  const landScroll = (s, top) => {
    const api = window.__museScroll337;
    if (api && typeof api.land === 'function') {
      api.land(s, top);
      return;
    }
    // v3.54: the fallback write is instant too (see
    // setTopInstant in the scroll module): a scroller
    // with smooth scroll-behavior must not animate
    // this landing either.
    const prevBehavior = s.style.scrollBehavior;
    s.style.scrollBehavior = 'auto';
    s.scrollTop = top;
    s.style.scrollBehavior = prevBehavior || '';
  };

  // v3.44: the far (oldest-history) end of the scroller.
  // It is 0 only in standard geometry; on the live
  // reversed scroller it is the negative end of the
  // range, and a raw 0 lands at the BOTTOM — the exact
  // opposite end from the one the load-older hunt
  // below is driving at. The scroll layer knows the
  // detected geometry — ask it.
  const farTopOf = s => {
    const api = window.__museScroll337;
    if (api && typeof api.farTop === 'function') return api.farTop(s);
    return 0;
  };

  // Deliberate-navigation jump.
  const jumpToEl = el => {
    if (!el) return;
    dwNavSuppressUntil = Date.now() + 1500; // v3.31: our own jumps are not skips
    const s = scrollerEl();
    if (s) {
      const delta = el.getBoundingClientRect().top -
                    s.getBoundingClientRect().top;
      landScroll(s, s.scrollTop + delta - 8);
    }
    // v3.34: no scrollIntoView fallback. Through v3.33, when no
    // scroller was found the jump fell back to
    // el.scrollIntoView({block:'start'}) — a browser scroll aligned
    // to the element's top edge. Robert's rule: the script never
    // aligns the view to an element boundary. Without a scroller
    // there is no pixel-exact target, so the jump does not scroll;
    // the flash below still marks the message.
    el.classList.add('muse-flash');
    setTimeout(() => el.classList.remove('muse-flash'), 1600);
  };

  // ---- dwell: the place-keeping system (v3.31) ---------------------
  // v3.31 (Robert, Dec 20, 2026) REPLACES the entire legacy
  // read-tracking apparatus — manual ✔ marks, the read-to line /
  // unread divider, ★ bookmarks, the 5 s auto-mark, collapse-above-
  // last-✔, jump-to-last-checked, and scroll-position memory.
  // Robert's words: "the current mark read/current reading line,
  // bookmark, manually mark read, all of it is just trying to
  // achieve that, so please remove it all and reimplement a better
  // solution to achieve it" — "that" being: "all i want is to not
  // lose my place… heatmap per message and record how long any
  // given message has been on the screen, and then detect which
  // messages have gone unread and just make sure it's easy to
  // auto-load content and auto-scroll back up to where we left
  // off, and if i do something silly like skipping over a giant
  // block of a hundred messages and obviously not reading them it
  // will indicate to me or just not let me do it."
  //
  // THE MODEL: every message accrues DWELL — milliseconds spent
  // genuinely on screen. Dwell accrues ONLY while all three gates
  // hold (Robert: "only count browser windows that are actually on
  // screen and focused"):
  //   (a) the message is on screen — the geometric test the old
  //       auto-mark used: visible slice >= half the message, or
  //       half the viewport for messages taller than the viewport;
  //   (b) document.visibilityState === 'visible';
  //   (c) the window is focused (document.hasFocus()).
  // A message in a background tab, an unfocused window, or off
  // screen accrues ZERO. Gate transitions bank every open segment
  // exactly once, so nothing double-counts across focus flips.
  //
  // READ = dwell >= a length-scaled threshold (READ_BASE_MS +
  // READ_MS_PER_WORD per word, ~230 wpm, clamped). Tunables:
  const READ_BASE_MS = 1500;    // flat allowance per message
  const READ_MS_PER_WORD = 260; // ~230 words per minute
  const READ_MIN_MS = 2000;     // even a one-liner takes a beat
  const READ_MAX_MS = 120000;   // a wall of text caps at 2 minutes
  const DWELL_CHECKPOINT_MS = 1000; // bank + repaint cadence
  const SKIP_MIN_COUNT = 20;    // unread messages jumped in one go
  const SKIP_MS_PER_MSG = 120;  // faster per message than this = a skip
  const DWELL_PRUNE_MAX = 3000; // stored dwell keys per chat
  //
  // STORAGE: store.dwell[convKey][msgKey] = total dwell ms, in the
  // same GM store as everything else. store.dwellResume[convKey]
  // = the first-unread key as of the last checkpoint, so a fresh
  // page load knows where "where he left off" is. IDENTITY is the
  // usual msgKey (text hash + index); lookups fall back to the
  // hash half because the index shifts when older messages load
  // above (the same fallback the old jump-to-last-checked used).
  // HONEST LIMIT: messages from before v3.31 have no dwell history
  // and therefore count as UNREAD until dwelled — that is the
  // point of the Review pass below, and the panel says so.
  let dwNavSuppressUntil = 0; // script-initiated jumps are not skips

  const dwellFor = () => (store.dwell[convKey()] =
    store.dwell[convKey()] || {});
  const wordCache = new WeakMap();
  const wordCount = el => {
    let w = wordCache.get(el);
    if (w == null) {
      const t = cleanText(el);
      w = t ? t.split(' ').length : 0;
      wordCache.set(el, w);
    }
    return w;
  };
  const readThreshold = el => Math.min(READ_MAX_MS, Math.max(READ_MIN_MS,
    READ_BASE_MS + wordCount(el) * READ_MS_PER_WORD));
  const dwellOf = (el, dw) => {
    const k = keyOf(el);
    return (k && dw && dw[k]) || 0;
  };
  const isRead = (el, dw) => dwellOf(el, dw) >= readThreshold(el);
  const firstUnreadEl = (msgs, dw) => {
    for (const el of msgs) if (!isRead(el, dw)) return el;
    return null;
  };
  // Key lookup with the hash-half fallback (see IDENTITY above).
  const findByKeyWithHash = (msgs, key) => {
    if (!key) return null;
    const exact = msgs.find(m => keyOf(m) === key);
    if (exact) return exact;
    const hash = String(key).split(':')[0];
    if (!hash) return null;
    let found = null;
    msgs.forEach(m => {
      const k = keyOf(m);
      if (k && k.split(':')[0] === hash) found = m;
    });
    return found;
  };

  // ---- heat bars -----------------------------------------------------
  // A 3px edge bar per message (a child element, never a style on
  // the text; pointer-events:none). Cold = faint blue at zero
  // dwell, warming through the hue range as dwell approaches the
  // read threshold, solid warm orange at read. Steps of 1/12 so
  // repaints only happen on a visible change.
  const heatStepOf = (el, dw) =>
    Math.round(12 * Math.min(1, dwellOf(el, dw) / readThreshold(el)));
  const heatColor = step => {
    if (step >= 12) return 'rgba(232,89,12,.95)'; // read: solid warm
    const r = step / 12;
    return 'hsla(' + Math.round(205 - 180 * r) + ',85%,55%,' +
      (0.18 + 0.6 * r).toFixed(2) + ')';
  };
  const paintHeat = (el, dw) => {
    if (store.heat === false) return;
    let bar = el.querySelector(':scope > .muse-heat');
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'muse-heat';
      bar.setAttribute('data-muse-ui', 'heat');
      el.appendChild(bar);
    }
    const step = String(heatStepOf(el, dw));
    if (bar.dataset.step !== step) {
      bar.dataset.step = step;
      bar.style.background = heatColor(Number(step));
    }
  };
  const stripHeat = el => {
    const bar = el.querySelector(':scope > .muse-heat');
    if (bar) bar.remove();
  };
  const setHeat = on => {
    store.heat = !!on;
    storeSave();
    const dw = dwellFor();
    findMessages().forEach(el => {
      if (store.heat) paintHeat(el, dw); else stripHeat(el);
    });
    renderDwellPanel();
  };
  const renderDwellPanel = () => {
    if (!ui.panel) return;
    const tgl = ui.panel.querySelector('[data-muse-ui="heat-toggle"]');
    if (tgl) tgl.checked = store.heat !== false;
    if (ui.dwellStatus) {
      const msgs = findMessages();
      const dw = dwellFor();
      const unread = msgs.filter(el => !isRead(el, dw)).length;
      ui.dwellStatus.textContent = msgs.length
        ? unread + ' of ' + msgs.length + ' loaded messages unread'
        : '';
    }
  };

  // ---- dwell engine ----------------------------------------------------
  let dwObserver = null;
  let dwRoot = null;
  let dwCk = null;              // conversation the live state belongs to
  let dwGate = false;           // gates (b)+(c) currently hold
  const dwOnScreen = new Set(); // elements passing gate (a)
  const dwWatched = new Set();  // elements the observer watches
  const dwSegments = new Map(); // el -> segment start (Date.now())

  const dwellGateOpen = () =>
    document.visibilityState === 'visible' && document.hasFocus();
  const dwBank = () => {
    if (!dwSegments.size) return;
    const now = Date.now();
    const dw = (store.dwell[dwCk] = store.dwell[dwCk] || {});
    dwSegments.forEach((since, el) => {
      const k = keyOf(el);
      if (k) dw[k] = (dw[k] || 0) + (now - since);
    });
    dwSegments.clear();
  };
  const dwBankOne = (el, since) => {
    const k = keyOf(el);
    if (!k) return;
    const dw = (store.dwell[dwCk] = store.dwell[dwCk] || {});
    dw[k] = (dw[k] || 0) + (Date.now() - since);
  };
  const dwOpenSegments = () => {
    if (!dwGate) return;
    const now = Date.now();
    dwOnScreen.forEach(el => {
      if (!dwSegments.has(el) && el.isConnected)
        dwSegments.set(el, now);
    });
  };
  const dwSetGate = open => {
    if (open === dwGate) { if (open) dwOpenSegments(); return; }
    if (!open) dwBank(); // closing the gate banks everything, once
    dwGate = open;
    if (open) dwOpenSegments();
  };
  document.addEventListener('visibilitychange', () => {
    dwSetGate(dwellGateOpen());
  });
  window.addEventListener('focus', () => dwSetGate(dwellGateOpen()));
  window.addEventListener('blur', () => dwSetGate(false));
  window.addEventListener('pagehide', () => { dwBank(); storeFlush(); });

  const dwOnScreenTest = en => {
    if (!en.isIntersecting || !en.rootBounds) return false;
    const need = 0.5 * Math.min(en.boundingClientRect.height,
                                en.rootBounds.height);
    return need > 0 && en.intersectionRect.height >= need;
  };
  const dwEntries = entries => {
    entries.forEach(en => {
      const el = en.target;
      if (dwOnScreenTest(en)) {
        dwOnScreen.add(el);
        if (dwGate && !dwSegments.has(el))
          dwSegments.set(el, Date.now());
      } else {
        dwOnScreen.delete(el);
        const since = dwSegments.get(el);
        if (since != null) { dwSegments.delete(el); dwBankOne(el, since); }
      }
    });
  };
  // Called from refresh() with the current message set. Membership
  // is reconciled WITHOUT resetting live segments (the lesson the
  // old auto-mark learned: a dwell that reset on every refresh
  // could never accrue).
  const dwellSync = msgs => {
    const ck = convKey();
    if (dwCk === null) dwCk = ck;
    if (ck !== dwCk) {
      dwBank();
      dwOnScreen.clear();
      dwWatched.clear();
      if (dwObserver) { dwObserver.disconnect(); dwObserver = null; }
      dwRoot = null;
      dwCk = ck;
    }
    const s = scrollerEl();
    if (!s) return;
    if (dwRoot !== s) {
      if (dwObserver) dwObserver.disconnect();
      dwBank();
      dwOnScreen.clear();
      dwWatched.clear();
      dwRoot = s;
      dwObserver = new IntersectionObserver(dwEntries,
        { root: s, threshold: [0, 0.25, 0.5, 0.75, 1] });
    }
    const keep = new Set(msgs);
    dwSegments.forEach((since, el) => {
      if (!keep.has(el)) { dwSegments.delete(el); dwBankOne(el, since); }
    });
    dwOnScreen.forEach(el => { if (!keep.has(el)) dwOnScreen.delete(el); });
    dwWatched.forEach(el => {
      if (!keep.has(el)) { dwObserver.unobserve(el); dwWatched.delete(el); }
    });
    const dw = dwellFor();
    msgs.forEach(el => {
      if (!dwWatched.has(el)) { dwWatched.add(el); dwObserver.observe(el); }
      paintHeat(el, dw);
      syncMarkBtn(el, dw);
    });
  };

  // ---- chips (resume / skip / review) ----------------------------------
  const chipBtn = label => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'background:#3a3a3e;color:#fff;' +
      'border:1px solid #666;border-radius:6px;padding:2px 8px;' +
      'cursor:pointer;font:12px sans-serif';
    return b;
  };
  const makeChip = (id, css) => {
    let chip = document.querySelector('[data-muse-ui="' + id + '"]');
    if (chip) return chip;
    chip = document.createElement('div');
    chip.setAttribute('data-muse-ui', id);
    chip.style.cssText = 'position:fixed;z-index:99998;' +
      'background:#222;color:#fff;padding:7px 10px;border-radius:8px;' +
      'border:1px solid #555;font:13px sans-serif;display:none;' +
      'align-items:center;gap:8px;opacity:.97;' + css;
    document.body.appendChild(chip);
    return chip;
  };

  // ---- auto-load above ---------------------------------------------------
  // Scroll to the top in rounds until the target is found or the
  // beginning of the chat is reached (beginning test, from the old
  // jump-to-last-checked: at the top, with no growth in height,
  // message count, or first message across 3 rounds, there is
  // nothing more above). One hunt at a time; a new hunt cancels
  // the previous one.
  let loadHunt = null; // {cancelled}
  const loadAboveUntil = async (ck, done) => {
    const s = scrollerEl();
    if (!s) return false;
    if (loadHunt) loadHunt.cancelled = true;
    const hunt = { cancelled: false };
    loadHunt = hunt;
    dwNavSuppressUntil = Date.now() + 1500;
    let staleRounds = 0, lastSignature = '';
    for (let round = 0; round < 120; round++) {
      if (hunt.cancelled || convKey() !== ck) {
        if (loadHunt === hunt) loadHunt = null;
        return false;
      }
      if (done()) { if (loadHunt === hunt) loadHunt = null; return true; }
      landScroll(s, farTopOf(s));
      s.dispatchEvent(new Event('scroll', { bubbles: true }));
      dwNavSuppressUntil = Date.now() + 1500;
      await new Promise(r => setTimeout(r, 700));
      if (hunt.cancelled || convKey() !== ck) {
        if (loadHunt === hunt) loadHunt = null;
        return false;
      }
      if (done()) { if (loadHunt === hunt) loadHunt = null; return true; }
      const msgs = findMessages();
      const signature = s.scrollHeight + '|' + msgs.length + '|' +
        (msgs.length ? (keyOf(msgs[0]) || '') : '');
      if (s.scrollTop <= 2 && signature === lastSignature) {
        if (++staleRounds >= 3) break;
      } else staleRounds = 0;
      lastSignature = signature;
    }
    if (loadHunt === hunt) loadHunt = null;
    dwNavSuppressUntil = Date.now() + 1500;
    return done();
  };

  // ---- resume --------------------------------------------------------------
  // v3.33 (Robert, Dec 20): "dont autojump ever, just make it a
  // user action to jump to last unread at top." The v3.31/v3.32
  // one-time auto-resume is ABOLISHED — not merely disarmed. Its
  // guards could re-arm: resumeAttemptedFor and userInteracted
  // were both reset by the conversation-change path, so switching
  // chats and coming back re-armed it, and ~900 ms later the view
  // jumped back to the first unread message on its own ("jumps
  // back to last unread or something"). There is now NO automatic
  // scroll in this module under any circumstances — not on load,
  // not on arrival, not on a timer or an observer. resumeToFirst-
  // Unread below is a user action, reachable only from the ↩
  // controls (top pill, strip, dock, panel, menu).
  let resumeBusy = false;

  const resumeToFirstUnread = async () => {
    if (resumeBusy) { // second invocation stops the load hunt
      if (loadHunt) loadHunt.cancelled = true;
      resumeBusy = false;
      toast('stopped loading above');
      return;
    }
    const ck = convKey();
    const dw = dwellFor();
    const target = firstUnreadEl(findMessages(), dw);
    if (target) {
      jumpToEl(target);
      toast('resumed — your first unread message');
      return;
    }
    const savedKey = store.dwellResume[ck];
    if (!savedKey) { toast('nothing unread — you are caught up'); return; }
    resumeBusy = true;
    toast('loading above to find your first unread message — ' +
          'Resume again to stop');
    await loadAboveUntil(ck, () =>
      !!findByKeyWithHash(findMessages(), savedKey) ||
      !!firstUnreadEl(findMessages(), dw));
    resumeBusy = false;
    if (convKey() !== ck) return;
    const msgs = findMessages();
    const el = findByKeyWithHash(msgs, savedKey) ||
               firstUnreadEl(msgs, dw);
    if (el) { jumpToEl(el); toast('resumed — your first unread message'); }
    else toast('loaded everything above — no unread message found');
  };
  // Jump to bottom — the second of the two controls Robert asked
  // v3.31's surface to be (Dec 20: "basically just want jump to
  // last unread and jump to bottom"). v3.37: ONE landing through
  // landScroll. Through v3.36 it re-asserted at +450 ms and
  // +950 ms — timer-driven scroll writes that existed to
  // outlast the pin's momentum grace and mid-stream growth.
  // The pin is gone, and the v3.37 hold treats "at the bottom"
  // as the defended position and follows growth itself, so a
  // single landing is final — and no timer in the scroll
  // path ever moves the view again.
  const jumpToBottom = () => {
    const s = scrollerEl();
    if (!s) { toast('message list not found on this page'); return; }
    dwNavSuppressUntil = Date.now() + 2000;
    // v3.54: ask the scroll module for the exact bottom
    // position in the detected geometry (the span in
    // standard geometry, 0 in reversed) instead of
    // passing scrollHeight and relying on the clamp to
    // turn it into the bottom; scrollHeight remains the
    // fallback for a dead scroll module (its raw value
    // clamps to the bottom in both geometries).
    const api = window.__museScroll337;
    const top = (api && typeof api.bottomTop === 'function')
      ? api.bottomTop(s) : s.scrollHeight;
    landScroll(s, top);
  };

  // ---- skip guard ---------------------------------------------------------
  // Watches the viewport's message range across scroll settles. If
  // the range jumped forward over >= SKIP_MIN_COUNT unread
  // messages faster than SKIP_MS_PER_MSG each, he cannot have read
  // them: a chip says so and offers a one-tap jump back. Indicate
  // only — v3.31 has NO hard block (per Robert's "indicate to me
  // or just not let me do it": the indication shipped; a scroll
  // block was judged too hostile to ship silently). Script-driven
  // jumps (resume, review, search) suppress the detector briefly,
  // and it arms only after the first settle so the app's own
  // initial positioning never trips it.
  let skipState = null; // {firstKey, count}
  let vpPrev = null;    // {top, bottom, at}
  let vpArmed = false;
  let vpSettleTimer = 0;
  const viewportRange = () => {
    const s = scrollerEl();
    if (!s) return null;
    const msgs = findMessages();
    if (!msgs.length) return null;
    const sr = s.getBoundingClientRect();
    let top = -1, bottom = -1;
    for (let i = 0; i < msgs.length; i++) {
      const r = msgs[i].getBoundingClientRect();
      if (r.bottom > sr.top && r.top < sr.bottom) {
        if (top < 0) top = i;
        bottom = i;
      } else if (top >= 0 && r.top >= sr.bottom) break;
    }
    return top < 0 ? null : { top, bottom, msgs };
  };
  document.addEventListener('scroll', e => {
    const s = scrollerEl();
    if (!s || e.target !== s) return;
    if (!vpPrev) {
      const v = viewportRange();
      if (v) vpPrev = { top: v.top, bottom: v.bottom, at: Date.now() };
      return;
    }
    clearTimeout(vpSettleTimer);
    vpSettleTimer = setTimeout(skipSettle, 200);
  }, true);
  const skipSettle = () => {
    const v = viewportRange();
    if (!v) return;
    const prev = vpPrev;
    vpPrev = { top: v.top, bottom: v.bottom, at: Date.now() };
    if (!vpArmed) { vpArmed = true; return; } // first settle just arms
    if (Date.now() < dwNavSuppressUntil) return;
    if (reviewState) return;
    if (!prev) return;
    const gapStart = prev.bottom + 1, gapEnd = v.top - 1;
    if (gapEnd < gapStart) return;
    const gapCount = gapEnd - gapStart + 1;
    if (Date.now() - prev.at > gapCount * SKIP_MS_PER_MSG) return;
    const dw = dwellFor();
    const unread = [];
    for (let i = gapStart; i <= gapEnd; i++) {
      if (!isRead(v.msgs[i], dw)) unread.push(v.msgs[i]);
    }
    if (unread.length < SKIP_MIN_COUNT) return;
    skipState = { firstKey: keyOf(unread[0]), count: unread.length };
    skipChipSig = ''; // force the chip to re-render
    renderSkipChip();
    toast('you skipped ' + unread.length + ' unread messages');
  };
  let skipChipSig = '';
  const renderSkipChip = () => {
    const chip = makeChip('skip-chip', 'left:16px;bottom:64px;');
    const sig = skipState
      ? skipState.firstKey + ':' + skipState.count : '';
    if (sig === skipChipSig) return;
    skipChipSig = sig;
    if (!skipState) { chip.style.display = 'none'; return; }
    chip.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = '⚠ You skipped ' + skipState.count +
      ' unread messages';
    const back = chipBtn('Jump back');
    back.addEventListener('click', skipJumpBack);
    const x = chipBtn('✕');
    x.addEventListener('click', () => {
      skipState = null;
      renderSkipChip();
    });
    chip.appendChild(span);
    chip.appendChild(back);
    chip.appendChild(x);
    chip.style.display = 'flex';
  };
  const skipJumpBack = async () => {
    if (!skipState) return;
    const ck = convKey();
    const key = skipState.firstKey;
    let el = findByKeyWithHash(findMessages(), key);
    if (!el) {
      toast('loading above to find the first skipped message…');
      await loadAboveUntil(ck,
        () => !!findByKeyWithHash(findMessages(), key));
      el = findByKeyWithHash(findMessages(), key);
    }
    if (el) jumpToEl(el);
    else toast('first skipped message not found — it may have ' +
               'been re-rendered under a new key');
  };
  const skipHousekeeping = (msgs, dw) => {
    if (!skipState) return;
    const el = findByKeyWithHash(msgs, skipState.firstKey);
    if (el && isRead(el, dw)) skipState = null;
    renderSkipChip();
  };

  // ---- missed-content pass (full conversation) -------------------------
  // Robert (Dec 20): "i want to also process over the whole
  // conversation and look for everything i may have missed before
  // to be sure i've seen/read it all." The pass auto-loads the
  // ENTIRE conversation (the load-above hunt run to the beginning),
  // computes the missed set (dwell under threshold — which, for
  // anything from before v3.31, means never dwelled at all), and
  // walks him through it in order: "Missed N of M", one tap per
  // next message, auto-advancing when the current one crosses its
  // read threshold while on screen. HONEST LIMITS: the set covers
  // the messages the app will render at once; if the app windows
  // the list, unrendered messages cannot be judged. And "missed"
  // means "no dwell record", not proof he never saw the words on
  // some other device or day.
  let reviewState = null; // {keys, total, ck}
  let reviewRun = null;   // {cancelled} while a pass is active
  const renderReviewChip = (text, mode) => {
    const chip = makeChip('review-chip',
      'left:50%;transform:translateX(-50%);bottom:16px;');
    if (!text) { chip.style.display = 'none'; chip.innerHTML = ''; return; }
    chip.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = text;
    chip.appendChild(span);
    if (mode === 'walk') {
      const next = chipBtn('Next ▸');
      next.addEventListener('click', reviewNext);
      const done = chipBtn('Done');
      done.addEventListener('click', () =>
        stopReview('review closed — the heat bars keep your progress'));
      chip.appendChild(next);
      chip.appendChild(done);
    } else if (mode === 'loading') {
      const stop = chipBtn('Stop');
      stop.addEventListener('click', () => stopReview('review stopped'));
      chip.appendChild(stop);
    }
    chip.style.display = 'flex';
  };
  const stopReview = msg => {
    if (reviewRun) reviewRun.cancelled = true;
    if (loadHunt) loadHunt.cancelled = true;
    reviewState = null;
    reviewRun = null;
    renderReviewChip(null);
    if (msg) toast(msg);
  };
  const startReviewPass = async () => {
    if (reviewRun) { stopReview('review stopped'); return; }
    const ck = convKey();
    const run = { cancelled: false };
    reviewRun = run;
    renderReviewChip(
      'Loading the whole conversation… (Review again to stop)',
      'loading');
    await loadAboveUntil(ck, () => false); // to the very beginning
    if (run.cancelled || convKey() !== ck) {
      if (reviewRun === run) reviewRun = null;
      renderReviewChip(null);
      return;
    }
    const msgs = findMessages();
    const dw = dwellFor();
    const missed = msgs.filter(el => !isRead(el, dw));
    if (!missed.length) {
      reviewRun = null;
      renderReviewChip(null);
      toast('review complete — every loaded message is read. ' +
            'Nothing missed.');
      return;
    }
    reviewState = {
      keys: missed.map(el => keyOf(el)).filter(Boolean),
      total: missed.length, ck
    };
    reviewShowCurrent();
  };
  const reviewShowCurrent = () => {
    if (!reviewState) return;
    reviewDoneSig = ''; // a fresh head message earns a fresh chip note
    const msgs = findMessages();
    const dw = dwellFor();
    while (reviewState.keys.length) {
      const el = findByKeyWithHash(msgs, reviewState.keys[0]);
      if (el && !isRead(el, dw)) {
        const remaining = reviewState.keys.filter(k => {
          const e = findByKeyWithHash(msgs, k);
          return e && !isRead(e, dw);
        }).length;
        renderReviewChip('Missed ' + remaining + ' of ' +
          reviewState.total + ' — read it, then Next', 'walk');
        jumpToEl(el);
        return;
      }
      reviewState.keys.shift();
    }
    const total = reviewState.total;
    reviewState = null;
    reviewRun = null;
    renderReviewChip(null);
    toast('review complete — all ' + total + ' missed messages ' +
          'cleared. Nothing left unread.');
  };
  const reviewNext = () => {
    if (!reviewState) return;
    reviewState.keys.shift(); // past the current one, read or not
    reviewShowCurrent();
  };
  let reviewDoneSig = '';
  const reviewHousekeeping = () => {
    if (!reviewState || !reviewState.keys.length) return;
    const head = findByKeyWithHash(findMessages(),
                                   reviewState.keys[0]);
    // v3.33: NO auto-advance. Through v3.32 this called
    // reviewShowCurrent() — a jump — the moment the head message
    // crossed its read threshold on screen: a checkpoint-timer
    // scroll with no tap, under the old auto-scroll regime Robert
    // has now abolished ("dont autojump ever"). Housekeeping only
    // updates the chip to say the message is read; the walk moves
    // when he taps Next.
    if (head && dwOnScreen.has(head) &&
        isRead(head, dwellFor())) {
      if (reviewDoneSig === reviewState.keys[0]) return;
      reviewDoneSig = reviewState.keys[0];
      const dw = dwellFor();
      const remaining = reviewState.keys.filter(k => {
        const e = findByKeyWithHash(findMessages(), k);
        return e && !isRead(e, dw);
      }).length;
      renderReviewChip('Missed ' + remaining + ' of ' +
        reviewState.total + ' — ✓ read it, tap Next', 'walk');
    }
  };

  // ---- click to mark read (v3.32) ----------------------------------
  // Robert (Dec 20, 2026): "userscript clicking any message should
  // mark read." A plain click on a message's content is an
  // explicit override layered on the passive dwell system: the
  // message's stored dwell is raised to (at least) its read
  // threshold in the same GM store dwell uses, and its heat bar
  // repaints to the read state immediately. One-way only —
  // clicking never un-marks, and nothing else about dwell changes.
  // This is NOT the removed legacy apparatus returning: no ✔
  // tools, no bookmarks, no mark-all — one gesture, one message.
  //
  // False-trigger guards:
  //  - interactive elements inside the message (links, buttons,
  //    other controls, form fields, editable areas, and our own
  //    injected UI) — a click there is him USING the message,
  //    not marking it;
  //  - a click that ends a text-selection drag (a non-empty,
  //    non-collapsed selection at click time) is selecting;
  //  - non-primary mouse buttons never mark.
  // The handler never calls preventDefault or stopPropagation,
  // so pinning, selection, link following and the jump buttons
  // behave exactly as before.
  const CLICK_INTERACTIVE_SEL =
    'a, button, [role="button"], input, select, textarea, label, ' +
    'summary, [contenteditable], [data-muse-ui]';
  const clickMarkRead = e => {
    if (!e || (e.button != null && e.button !== 0)) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(CLICK_INTERACTIVE_SEL)) return;
    const sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && String(sel).trim()) return;
    // refresh() stamps dataset.museKey on every rendered message;
    // a click inside a message lands on a descendant, so walk up
    // to the stamped element.
    let el = t;
    while (el && el !== document.body &&
           !(el.dataset && el.dataset.museKey))
      el = el.parentElement;
    if (!el || !el.dataset || !el.dataset.museKey) return;
    if (dwCk !== null && convKey() !== dwCk) return;
    const k = keyOf(el);
    if (!k) return;
    const dw = dwellFor();
    const need = readThreshold(el);
    if ((dw[k] || 0) >= need) return; // already read — nothing to do
    dw[k] = need;
    paintHeat(el, dw);
    storeSave();
    renderDwellPanel();
  };
  document.addEventListener('click', clickMarkRead);

  // ---- mark controls (v3.35) ---------------------------------------
  // Robert (Dec 21, 2026): "userscript need mark all read to
  // clicked" — then, refining the shape in the same minutes:
  // "button on message, down to click default click", and finally
  // "lets make it click mark just that double click mark down to".
  // The shipped interaction:
  //  - a small button on every message (top-right corner; ✓ on an
  //    unread message, ↺ on a read one);
  //  - SINGLE click toggles JUST that message — unread becomes
  //    read, read becomes unread, nothing else changes;
  //  - DOUBLE click applies the clicked message's toggle
  //    direction DOWN TO it: the clicked message and every
  //    message above it (top of the loaded conversation through
  //    the clicked one, inclusive) take the same new state — if
  //    the clicked message was unread the range is marked read,
  //    if it was read the range is unmarked;
  //  - the strip/dock ✓ button marks ALL loaded messages read
  //    (markAllRead below, exposed via window.__museDwell331).
  // A double click fires two click events before any dblclick
  // event, so the single-click toggle waits out a short window
  // (MARKBTN_DBL_MS); a second click on the same button inside
  // the window cancels the pending single and runs the range
  // instead — the message is never toggled twice by one gesture.
  //
  // The writes are the dwell store's own: marking raises dw[k] to
  // the message's read threshold (the v3.32 click-mark write);
  // unmarking deletes the dwell entry AND drops any in-flight
  // dwell segment for the element, so an on-screen message starts
  // re-accruing from zero rather than instantly re-banking a
  // segment that straddled the unmark. Every action toasts its
  // outcome, counts included; every failure toasts its reason —
  // nothing here fails silently. No scroll API is touched by any
  // of it, and the pin / arrival guard are not involved.
  const MARKBTN_DBL_MS = 300;
  const markOneRead = (el, dw) => {
    const k = keyOf(el);
    if (!k) return false;
    const need = readThreshold(el);
    if ((dw[k] || 0) >= need) return false;
    dw[k] = need;
    return true;
  };
  const markOneUnread = (el, dw) => {
    const k = keyOf(el);
    if (!k) return false;
    if ((dw[k] || 0) < readThreshold(el)) return false;
    delete dw[k];
    dwSegments.delete(el);
    return true;
  };
  // The per-message button: created once per message element,
  // re-synced (glyph + title) from the dwell store on every
  // dwellSync / checkpoint pass, so app re-renders and state
  // changes are picked up without any observer of our own. The
  // button is a <button data-muse-ui>, so the v3.32 content-click
  // marker guards it out — clicking it never ALSO marks via the
  // content path.
  const syncMarkBtn = (el, dw) => {
    if (!el.dataset || !el.dataset.museKey) return;
    let b = el.querySelector(':scope > .muse-markbtn');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button';
      b.className = 'muse-markbtn';
      b.setAttribute('data-muse-ui', 'mark-btn');
      b.addEventListener('click', ev => {
        ev.preventDefault();
        ev.stopPropagation();
        if (el.__museMarkTimer) {
          clearTimeout(el.__museMarkTimer);
          el.__museMarkTimer = 0;
          applyMarkRange(el);
        } else {
          el.__museMarkTimer = setTimeout(() => {
            el.__museMarkTimer = 0;
            applyMarkToggle(el);
          }, MARKBTN_DBL_MS);
        }
      });
      el.appendChild(b);
    }
    const read = isRead(el, dw);
    const glyph = read ? '↺' : '✓';
    if (b.textContent !== glyph) b.textContent = glyph;
    const title = read
      ? 'Read — click: unmark just this message · ' +
        'double-click: unmark from the top down to here'
      : 'Unread — click: mark just this message read · ' +
        'double-click: mark from the top down to here';
    if (b.title !== title) {
      b.title = title;
      b.setAttribute('aria-label', title);
    }
  };
  const syncAllMarkBtns = () => {
    const dw = dwellFor();
    findMessages().forEach(el => syncMarkBtn(el, dw));
  };
  // After any mark mutation: repaint the touched messages, save,
  // refresh the panel count, let the checkpoint recompute the
  // resume key + ↩ pill, and re-sync every button's glyph.
  const markSettle = (msgs, dw) => {
    msgs.forEach(el => paintHeat(el, dw));
    storeSave();
    renderDwellPanel();
    dwCheckpoint();
    syncAllMarkBtns();
  };
  const markGuard = () => {
    if (dwCk !== null && convKey() !== dwCk) {
      toast('⚠ Mark controls: the conversation changed — try again.');
      return false;
    }
    return true;
  };
  const applyMarkToggle = el => {
    if (!markGuard()) return;
    if (!el.dataset || !el.dataset.museKey) {
      toast('⚠ Mark button: that message is not tracked — nothing changed.');
      return;
    }
    const dw = dwellFor();
    const was = isRead(el, dw);
    const changed = was ? markOneUnread(el, dw) : markOneRead(el, dw);
    if (!changed) {
      toast('⚠ Mark button: that message has no stored key — nothing changed.');
      return;
    }
    markSettle([el], dw);
    toast(was ? '↺ 1 message marked unread' : '✓ 1 message marked read');
  };
  const applyMarkRange = el => {
    if (!markGuard()) return;
    const msgs = findMessages();
    const idx = msgs.indexOf(el);
    if (idx < 0) {
      toast('⚠ Mark button: that message is not in the loaded list — ' +
        'nothing changed.');
      return;
    }
    const dw = dwellFor();
    const unmarking = isRead(el, dw);
    const range = msgs.slice(0, idx + 1);
    let changed = 0;
    range.forEach(m => {
      if (unmarking ? markOneUnread(m, dw) : markOneRead(m, dw)) changed++;
    });
    markSettle(range, dw);
    toast((unmarking ? '↺ ' : '✓ ') + changed + ' message' +
      (changed === 1 ? '' : 's') +
      (unmarking ? ' marked unread (top → here)'
                 : ' marked read (top → here)'));
  };
  const markAllRead = () => {
    if (!markGuard()) return { ok: false };
    const msgs = findMessages();
    if (!msgs.length) {
      toast('⚠ Mark all read: no loaded messages found.');
      return { ok: false };
    }
    const dw = dwellFor();
    let marked = 0;
    msgs.forEach(el => { if (markOneRead(el, dw)) marked++; });
    markSettle(msgs, dw);
    return { ok: true, marked, total: msgs.length };
  };


  // ---- catch-up reading: bar + bookmark + send overlay (v3.47) --
  // Robert, Dec 23, 2026 ~02:46-03:11 EST: "You skipped
  // xxx unread messages [Jump back] [x]" + "[set
  // bookmark][set read down to here]", and "when submit
  // a new message like this and response comes, just
  // scroll it in above/on top, and click to go away".
  // His model of normal use: a long queue of messages to
  // catch up on, a place pinned in the background, and
  // fresh replies visible without losing that place.
  //
  // READ STATE IS THE DWELL STORE'S — this section
  // creates NO parallel read/bookmark apparatus (the
  // v3.31 lesson, and main's Dec 23 ~03:13 EST context
  // update): the counter counts dwell-unread messages,
  // [set read down to here] writes through markOneRead
  // + markSettle, and only the explicit BOOKMARK is new
  // state, persisted in store.catchup[convKey] with the
  // store's own keying. The bookmark anchors to a
  // message ELEMENT (its msgKey, resolved with the
  // hash-half fallback) plus its pixel offset from the
  // scroller's top edge — never a raw scrollTop, which
  // prepends/appends would invalidate.
  const CU_TICK_MS = 1000;
  const cuStyle = document.createElement('style');
  cuStyle.textContent =
    '.muse-bookmarked{outline:2px solid #e0af68 !important;' +
      'outline-offset:-2px}' +
    '.muse-bookmark-ribbon{position:absolute;top:4px;left:4px;' +
      'z-index:6;pointer-events:none;font-size:13px;' +
      'background:rgba(34,34,34,.88);color:#fff;border-radius:6px;' +
      'padding:1px 6px}';
  document.documentElement.appendChild(cuStyle);
  const cuLog = msg => {
    try {
      const d = window.__museScrollDiag;
      if (d && typeof d.log === 'function') d.log('catchup', msg);
    } catch (e) { /* logging must never break the layer */ }
  };
  let cuCk = null;          // conversation the live state belongs to
  let cuBookmarkKey = null; // store.catchup[ck].bookmarkKey
  let cuBookmarkOff = 0;    // its offset from the scroller top
  let cuAway = null;        // {key, off} held reading position
  let cuDismissed = null;   // {count, topKey} bar dismissal
  let cuLastCount = 0;      // last computed skipped count
  let cuBarSig = '';        // last rendered bar signature
  // v3.48: entries are keyed by source-message IDENTITY
  // (see cuComputeIds), baseCount is the per-hash
  // baseline snapshot, and .manual marks a summoned
  // layer (exempt from the reached-bottom dismiss).
  const cuOverlay = { active: false, manual: false,
    entries: new Map(), baseCount: new Map(),
    capLogged: false, box: null, list: null };

  const cuMsgs = () => {
    const msgs = findMessages();
    msgs.forEach((el, i) => {
      if (!el.dataset.museKey) el.dataset.museKey = msgKey(el, i);
    });
    return msgs;
  };
  // "At the bottom" from the scroll module's own state
  // when it is defending this scroller (holdAtBottom is
  // the geometry-correct test); a geometry-aware
  // fallback for when the module is off or absent.
  const cuNearBottom = s => {
    if (!s) return true;
    try {
      const api = window.__museScroll337;
      if (api && api.state && api.state().scroller)
        return !!api.state().holdAtBottom;
    } catch (e) { /* fall through to the geometry test */ }
    const dist = isReversedFallback(s)
      ? -s.scrollTop
      : s.scrollHeight - s.scrollTop - s.clientHeight;
    return dist <= 80;
  };
  const isReversedFallback = s => {
    try {
      return s.scrollTop < -0.5 ||
        getComputedStyle(s).flexDirection === 'column-reverse';
    } catch (e) { return s.scrollTop < -0.5; }
  };
  const cuCountBelow = (vp, dw) => {
    if (!vp) return 0;
    let n = 0;
    for (let i = vp.bottom + 1; i < vp.msgs.length; i++)
      if (!isRead(vp.msgs[i], dw)) n++;
    return n;
  };

  // ---- the bookmark ------------------------------------------------
  const cuPaintBookmark = msgs => {
    const cur = document.querySelector('.muse-bookmark-ribbon');
    const curHost = cur && cur.parentElement;
    if (!cuBookmarkKey) {
      if (cur) {
        cur.remove();
        document.querySelectorAll('.muse-bookmarked')
          .forEach(el => el.classList.remove('muse-bookmarked'));
      }
      return;
    }
    const el = findByKeyWithHash(msgs || cuMsgs(), cuBookmarkKey);
    if (!el) return;
    if (curHost === el) return; // already painted on the right message
    document.querySelectorAll('.muse-bookmark-ribbon')
      .forEach(r => r.remove());
    document.querySelectorAll('.muse-bookmarked')
      .forEach(x => x.classList.remove('muse-bookmarked'));
    el.classList.add('muse-bookmarked');
    const r = document.createElement('span');
    r.className = 'muse-bookmark-ribbon';
    r.setAttribute('data-muse-ui', 'bookmark-ribbon');
    r.textContent = '\uD83D\uDD16 bookmark';
    el.appendChild(r);
  };
  const cuSetBookmark = () => {
    const vp = viewportRange();
    const s = scrollerEl();
    if (!vp || !s) {
      toast('⚠ Bookmark: no reading position found — nothing set.');
      return false;
    }
    const el = vp.msgs[vp.top];
    const key = keyOf(el);
    if (!key) {
      toast('⚠ Bookmark: that message is not tracked — nothing set.');
      return false;
    }
    cuBookmarkKey = key;
    cuBookmarkOff = el.getBoundingClientRect().top -
      s.getBoundingClientRect().top;
    const ck = convKey();
    store.catchup[ck] = { bookmarkKey: key, off: cuBookmarkOff };
    storeSave();
    cuPaintBookmark(vp.msgs);
    cuLog('bookmark set at ' + key + ' off=' +
      Math.round(cuBookmarkOff));
    toast('\uD83D\uDD16 bookmark set — Jump back returns here');
    return true;
  };

  // ---- set read down to here ---------------------------------------
  // The dwell store's own write path (markOneRead raises
  // dwell to the read threshold; markSettle repaints,
  // saves, recomputes). The range is the v3.35 shape —
  // top of the loaded conversation down to HERE, where
  // HERE is the last message on screen: he has seen
  // everything through the bottom of his viewport.
  const cuSetReadHere = () => {
    const vp = viewportRange();
    if (!vp) {
      toast('⚠ Read down to here: no reading position found.');
      return false;
    }
    const dw = dwellFor();
    const range = vp.msgs.slice(0, vp.bottom + 1);
    let changed = 0;
    range.forEach(m => { if (markOneRead(m, dw)) changed++; });
    markSettle(range, dw);
    cuLog('read down to here: ' + changed + ' marked read' +
      ' (0..' + vp.bottom + ' of ' + vp.msgs.length + ')');
    toast('✓ read down to here — ' + changed + ' message' +
      (changed === 1 ? '' : 's') + ' marked read');
    cuTick();
    return true;
  };

  // ---- jump back -----------------------------------------------------
  // Destination taps land through landScroll (the
  // module's single movement path). When the target is
  // within final-approach distance (~300 px) a physics
  // kick carries the travel first and the exact landing
  // follows — the v3.46 layer's own way of moving; a
  // cross-conversation jump is a destination, and a
  // kick is one paragraph by Robert's design, so long
  // jumps land directly (named in the build report).
  const cuTravelTo = (s, el, off) => {
    const delta = el.getBoundingClientRect().top -
      s.getBoundingClientRect().top - (off || 0);
    const target = s.scrollTop + delta;
    dwNavSuppressUntil = Date.now() + 1500;
    if (Math.abs(delta) > 40 && Math.abs(delta) <= 300) {
      try {
        const api = window.__museScroll337;
        if (api && api.phys && api.phys.kick) {
          api.phys.kick(delta > 0 ? 1 : -1);
          setTimeout(() => landScroll(s, target), 650);
          return;
        }
      } catch (e) { /* fall through to the direct landing */ }
    }
    landScroll(s, target);
  };
  const cuJumpBack = async () => {
    const ck = convKey();
    const key = cuBookmarkKey || (cuAway && cuAway.key);
    if (!key) {
      toast('no bookmark or held place yet — set a bookmark, ' +
        'or use ↩ last unread');
      return false;
    }
    const off = cuBookmarkKey ? cuBookmarkOff
      : (cuAway ? cuAway.off : 0);
    let el = findByKeyWithHash(cuMsgs(), key);
    if (!el) {
      toast('loading above to find your place…');
      await loadAboveUntil(ck,
        () => !!findByKeyWithHash(cuMsgs(), key));
      el = findByKeyWithHash(cuMsgs(), key);
    }
    const s = scrollerEl();
    if (!el || !s) {
      toast('⚠ Jump back: that place is not in the loaded ' +
        'conversation any more.');
      return false;
    }
    cuTravelTo(s, el, off);
    el.classList.add('muse-flash');
    setTimeout(() => el.classList.remove('muse-flash'), 1600);
    cuLog('jump back to ' + key +
      (cuBookmarkKey ? ' (bookmark)' : ' (held place)'));
    return true;
  };

  // ---- the skipped bar ----------------------------------------------
  const cuBarEl = () => makeChip('catchup-bar',
    'left:50%;transform:translateX(-50%);top:46px;');
  const cuRenderBar = (vp, count) => {
    const chip = cuBarEl();
    const topKey = vp ? keyOf(vp.msgs[vp.top]) : '';
    const sig = count + '|' + topKey + '|' +
      (cuBookmarkKey ? 'B' : '-');
    if (sig === cuBarSig) return;
    cuBarSig = sig;
    chip.innerHTML = '';
    const span = document.createElement('span');
    span.textContent = 'You skipped ' + count +
      ' unread messages';
    const back = chipBtn('Jump back');
    back.setAttribute('data-muse-ui', 'catchup-jump');
    back.addEventListener('click', () => cuJumpBack());
    const bm = chipBtn('set bookmark');
    bm.setAttribute('data-muse-ui', 'catchup-bookmark');
    bm.addEventListener('click', () => cuSetBookmark());
    const rd = chipBtn('set read down to here');
    rd.setAttribute('data-muse-ui', 'catchup-read');
    rd.addEventListener('click', () => cuSetReadHere());
    const x = chipBtn('\u2715');
    x.setAttribute('data-muse-ui', 'catchup-dismiss');
    x.addEventListener('click', () => {
      cuDismissed = { count, topKey };
      cuBarSig = '';
      chip.style.display = 'none';
      cuLog('bar dismissed at count=' + count);
    });
    chip.appendChild(span);
    chip.appendChild(back);
    chip.appendChild(bm);
    chip.appendChild(rd);
    chip.appendChild(x);
    chip.style.display = 'flex';
  };
  const cuHideBar = () => {
    const chip = document.querySelector(
      '[data-muse-ui="catchup-bar"]');
    if (chip) chip.style.display = 'none';
    cuBarSig = '';
  };

  // ---- the send overlay --------------------------------------------------
  // Docked above the composer, position:fixed, its own
  // internal scroll. It renders CLONES of messages,
  // never the live nodes, so the main history is not
  // reparented or measured — the approvals-panel
  // lesson: overlays must not touch the scroller's
  // geometry. Clones are pictures, never live nodes:
  // through v3.50 their interactive descendants were
  // disabled outright; v3.51 instead TAGS each one
  // with its ordinal among the source’s interactive
  // descendants, and the layer’s click handler
  // forwards a click on a tagged control to the live
  // original (cuForwardClick) — the clone itself is
  // still never the thing acted on. A click anywhere
  // else on the layer dismisses it.
  //
  // v3.48: every clone is keyed to its source message's
  // IDENTITY — the msgKey text-hash plus the message's
  // occurrence ordinal among same-hash messages — never
  // to the DOM element. v3.47 keyed by element (WeakSet
  // + element-keyed Map) with a hash guard that only
  // snapshotted the baseline, so a post-baseline message
  // the app re-rendered under a fresh element (the
  // optimistic-echo swap, a streaming node swap) was
  // cloned a second time while its first clone stayed
  // — Robert's "double message in preview panel"
  // (Dec 23 ~04:27 EST). Here a re-rendered element
  // rebinds to the existing clone, a streaming update
  // replaces the clone in place, and a clone whose
  // source identity has left the loaded list is pruned:
  // one clone per source message, by construction.
  const CU_OVL_PAGE = 12;  // messages per window page
  const CU_OVL_MAX = 300;  // cap on total clones while paging
  // v3.51: the interactive-descendant selector,
  // shared by the clone tagger and the forwarder so
  // both sides of the mirror enumerate the same
  // control set in the same order.
  const CU_FWD_SEL = 'button, a, input, textarea, select, ' +
    '[contenteditable], [role="button"]';
  // The interactive descendants of a message that
  // have a counterpart on the other side of the
  // mirror. Our own injected controls live in
  // [data-muse-ui] subtrees (the per-message mark
  // button above all): cuCloneFor strips those
  // subtrees from every clone, so they are excluded
  // here too — ordinal k then names the same
  // control in the clone and in the live source,
  // and a forward can never land on one of our own
  // injected buttons by mistake.
  const cuInteractiveOf = root => {
    if (!root || !root.querySelectorAll) return [];
    return [...root.querySelectorAll(CU_FWD_SEL)].filter(n => {
      const m = n.closest ? n.closest('[data-muse-ui]') : null;
      return !(m && (m === n || root.contains(m)));
    });
  };
  // Identity for every loaded message, in list order:
  // id = textHash + '#' + occurrence ordinal.
  const cuComputeIds = msgs => {
    const byEl = new Map(), byId = new Map(), counts = new Map();
    msgs.forEach((el, idx) => {
      const k = keyOf(el);
      const hash = k ? k.split(':')[0] : 'idx' + idx;
      const ord = (counts.get(hash) || 0) + 1;
      counts.set(hash, ord);
      const id = hash + '#' + ord;
      byEl.set(el, id);
      byId.set(id, { el, idx, hash, ord });
    });
    return { byEl, byId, counts };
  };
  const cuOverlayReset = () => {
    cuOverlay.entries.clear();
    cuOverlay.baseCount = new Map();
    cuOverlay.manual = false;
    cuOverlay.capLogged = false;
    if (cuOverlay.list) cuOverlay.list.innerHTML = '';
  };
  const cuEnsureOverlay = () => {
    if (cuOverlay.box && cuOverlay.box.isConnected)
      return cuOverlay.box;
    const box = document.createElement('div');
    box.setAttribute('data-muse-ui', 'catchup-overlay');
    box.style.cssText = 'position:fixed;left:50%;' +
      'transform:translateX(-50%);z-index:99997;' +
      'width:min(680px,94vw);background:#1d1d20;color:#fff;' +
      'border:1px solid #666;border-radius:10px;' +
      'box-shadow:0 10px 36px rgba(0,0,0,.45);' +
      'font:13px sans-serif;overflow:hidden';
    const head = document.createElement('div');
    head.style.cssText = 'display:flex;align-items:center;' +
      'gap:8px;padding:6px 10px;border-bottom:1px solid #444;' +
      'cursor:pointer';
    const label = document.createElement('span');
    label.textContent = '▸ live — your message & the reply ' +
      '(click to dismiss)';
    label.style.cssText = 'margin-right:auto;opacity:.85';
    const x = chipBtn('✕');
    x.setAttribute('data-muse-ui', 'catchup-overlay-x');
    head.appendChild(label);
    head.appendChild(x);
    const list = document.createElement('div');
    list.setAttribute('data-muse-ui', 'catchup-overlay-list');
    list.style.cssText = 'overflow-y:auto;max-height:34vh;' +
      'padding:8px 10px;scroll-behavior:smooth';
    // v3.48: scrolling to the top of the layer's own
    // list pages older messages in as clones. The wheel
    // itself is never intercepted — the layer hangs on
    // document.body, outside the conversation scroller,
    // so the scroll module's target-scoped capture does
    // not see it; the layer scrolls natively, the main
    // view never moves.
    list.addEventListener('scroll', () => {
      if (list.scrollTop <= 40) cuPageOlder();
    });
    box.appendChild(head);
    box.appendChild(list);
    box.addEventListener('click', e => cuOverlayClick(e));
    document.body.appendChild(box);
    cuOverlay.box = box;
    cuOverlay.list = list;
    return box;
  };
  const cuPlaceOverlay = () => {
    if (!cuOverlay.box) return;
    const ed = findComposer();
    const r = ed && ed.getBoundingClientRect();
    const bottom = r
      ? Math.max(70, window.innerHeight - r.top + 10) : 84;
    cuOverlay.box.style.bottom = bottom + 'px';
  };
  const cuCloneFor = el => {
    const c = el.cloneNode(true);
    c.removeAttribute('id');
    if (c.dataset) delete c.dataset.museKey;
    c.classList.remove('muse-bookmarked');
    c.querySelectorAll('[data-muse-ui]').forEach(n => n.remove());
    // v3.51: no longer neutered. Each interactive
    // descendant is tagged with its ordinal among
    // the source’s interactive descendants —
    // cuInteractiveOf on the stripped clone
    // enumerates exactly the controls the forwarder
    // will find on the live source — and
    // cuOverlayClick forwards a click on a tagged
    // control to the live original. The clone itself
    // carries no handlers and is never acted on.
    cuInteractiveOf(c).forEach((n, i) => {
      n.dataset.cuFwd = String(i);
    });
    c.dataset.cuText = cleanText(el);
    return c;
  };
  const cuShowTopNote = () => {
    if (!cuOverlay.list) return;
    if (cuOverlay.list.querySelector(
      '[data-muse-ui="catchup-overlay-note"]')) return;
    const n = document.createElement('div');
    n.setAttribute('data-muse-ui', 'catchup-overlay-note');
    n.style.cssText = 'text-align:center;opacity:.65;' +
      'padding:2px 0 6px';
    n.textContent = '— start of the loaded history — ' +
      'older messages load in the main view';
    cuOverlay.list.insertBefore(n, cuOverlay.list.firstChild);
    cuLog('overlay reached the start of the loaded history');
  };
  // Page the next older page of loaded messages into
  // the layer as clones, prepend-anchored: his scroll
  // position INSIDE the layer rides over the inserted
  // height, so paging never jumps him within the layer
  // either. Stops at the oldest loaded message (the
  // note) and at the clone cap. The main list's own
  // lazy-load scrolls the main scroller — the layer
  // never calls it; unloaded history is out of reach
  // by design, and the note says so.
  const cuPageOlder = () => {
    if (!cuOverlay.active || !cuOverlay.list) return 0;
    const msgs = cuMsgs();
    if (!msgs.length) return 0;
    const ids = cuComputeIds(msgs);
    let topIdx = msgs.length;
    cuOverlay.entries.forEach((rec, id) => {
      const info = ids.byId.get(id);
      if (info && info.idx < topIdx) topIdx = info.idx;
      else if (rec.el) {
        const j = msgs.indexOf(rec.el);
        if (j >= 0 && j < topIdx) topIdx = j;
      }
    });
    if (topIdx <= 0) { cuShowTopNote(); return 0; }
    if (cuOverlay.entries.size >= CU_OVL_MAX) {
      if (!cuOverlay.capLogged) {
        cuOverlay.capLogged = true;
        cuLog('overlay page-in stopped at the ' +
          CU_OVL_MAX + '-clone cap');
      }
      return 0;
    }
    const from = Math.max(0, topIdx - CU_OVL_PAGE);
    const list = cuOverlay.list;
    const prevH = list.scrollHeight, prevTop = list.scrollTop;
    const frag = document.createDocumentFragment();
    let added = 0;
    for (let i = from; i < topIdx; i++) {
      const el = msgs[i];
      const id = ids.byEl.get(el);
      if (cuOverlay.entries.has(id)) continue;
      const c = cuCloneFor(el);
      frag.appendChild(c);
      cuOverlay.entries.set(id,
        { el, clone: c, text: cleanText(el) });
      added++;
    }
    const firstClone = list.querySelector('[data-cu-text]');
    if (firstClone) list.insertBefore(frag, firstClone);
    else list.appendChild(frag);
    list.scrollTop = prevTop + (list.scrollHeight - prevH);
    if (added) cuLog('overlay paged in ' + added +
      ' older messages (window top: message ' + from + ')');
    if (from === 0) cuShowTopNote();
    return added;
  };
  const cuOverlaySync = msgs => {
    if (!cuOverlay.active) return;
    cuEnsureOverlay();
    cuPlaceOverlay();
    cuOverlay.box.style.display = 'block';
    const ids = cuComputeIds(msgs);
    let added = 0;
    msgs.forEach(el => {
      const id = ids.byEl.get(el);
      const info = ids.byId.get(id);
      const rec = cuOverlay.entries.get(id);
      if (rec) {
        if (rec.el !== el) {
          // The app re-rendered this source message
          // under a fresh element: same message — merge
          // into the existing clone, never a second one.
          rec.el = el;
          cuLog('overlay dedupe: ' + id + ' re-rendered ' +
            'under a fresh element — merged into its clone');
        }
        const now = cleanText(el);
        if (rec.text !== now) {
          // Streaming growth: replace the clone in place.
          const fresh = cuCloneFor(el);
          rec.clone.replaceWith(fresh);
          rec.clone = fresh;
          rec.text = now;
        }
        return;
      }
      if (info.ord <= (cuOverlay.baseCount.get(info.hash) || 0))
        return; // baselined at open: not the layer's news
      const c = cuCloneFor(el);
      cuOverlay.list.appendChild(c);
      cuOverlay.entries.set(id,
        { el, clone: c, text: cleanText(el) });
      added++;
    });
    // Prune clones whose source message has left the
    // loaded list: after the pass, an entry survives
    // only if its element still computes to its own
    // identity. (A changed-text swap at the tail is
    // pruned here and re-cloned by the arrival branch
    // above in the same pass order — the pass runs
    // arrivals first, so the count never doubles.)
    [...cuOverlay.entries].forEach(([id, rec]) => {
      if (ids.byEl.get(rec.el) !== id) {
        rec.clone.remove();
        cuOverlay.entries.delete(id);
        cuLog('overlay dedupe: pruned the clone of ' + id +
          ' — its source element left the list');
      }
    });
    if (added && cuOverlay.list)
      cuOverlay.list.scrollTop = cuOverlay.list.scrollHeight;
  };
  // v3.51: hand typing focus back to the composer —
  // the focus law for our own controls (v3.49),
  // applied on the forwarding path: a forwarded
  // press may visit the live control, but focus ENDS
  // in the message box, never stranded on a control
  // or on the dismissed layer.
  const cuFocusComposer = () => {
    try {
      const ed = findComposer();
      if (ed && ed.focus) ed.focus({ preventScroll: true });
    } catch (e) { /* focus restore must never break the layer */ }
  };
  const cuTagDesc = n => {
    if (!n || !n.tagName) return '?';
    const t = n.tagName.toLowerCase();
    const ty = n.getAttribute ? n.getAttribute('type') : null;
    return ty ? t + '[type=' + ty + ']' : t;
  };
  // v3.51: forward a click on a tagged clone control
  // to the LIVE control at the same ordinal in the
  // source message. The binding is the v3.48 identity
  // entry whose clone was clicked — its .el is the
  // live source the layer itself tracks (re-renders
  // rebind it; prunes remove it). Buttons and
  // role=button controls are clicked; typing targets
  // (input / textarea / select / contenteditable)
  // are focused — typing stays on the real field —
  // and then focus returns to the composer per the
  // focus law. A source or ordinal target that no
  // longer exists is a logged no-op: dismiss only,
  // never a throw, never a click on a wrong element.
  // The overlay itself writes no scroll position
  // anywhere: whatever the app does in response to
  // the real control’s click is exactly what a
  // live click does.
  const cuForwardClick = (root, node, ord) => {
    let rec = null, id = '?';
    cuOverlay.entries.forEach((r, k) => {
      if (rec) return;
      if (r.clone === root ||
          (r.clone && node && r.clone.contains(node))) {
        rec = r; id = k;
      }
    });
    const desc = cuTagDesc(node) + ' ord=' + ord;
    const src = rec && rec.el;
    if (!src || !src.isConnected) {
      cuLog('overlay forward ' + id + ' ' + desc +
        ' — target-missing (source gone); dismissed only');
      cuDismissOverlay('forward — target missing');
      cuFocusComposer();
      return;
    }
    const targets = cuInteractiveOf(src);
    const live = targets[ord];
    if (!live) {
      cuLog('overlay forward ' + id + ' ' + desc +
        ' — target-missing (live source has ' +
        targets.length + ' interactive); dismissed only');
      cuDismissOverlay('forward — target missing');
      cuFocusComposer();
      return;
    }
    const editable = live.tagName === 'INPUT' ||
      live.tagName === 'TEXTAREA' ||
      live.tagName === 'SELECT' ||
      (live.hasAttribute &&
        live.hasAttribute('contenteditable')) ||
      !!live.isContentEditable;
    try {
      if (editable) live.focus({ preventScroll: true });
      else live.click();
    } catch (err) {
      cuLog('overlay forward ' + id + ' ' + desc +
        ' — forward threw (' + (err && err.message) +
        '); dismissed only');
      cuDismissOverlay('forward — error');
      cuFocusComposer();
      return;
    }
    cuLog('overlay forward ' + id + ' ' + desc +
      ' -> live ' + cuTagDesc(live) +
      (editable ? ' focused' : ' clicked') +
      ' — forwarded');
    cuDismissOverlay('forward');
    cuFocusComposer();
  };
  // v3.51: the layer’s click routing. A click on
  // (or inside) a cloned LINK opens its href in a
  // new tab — the app is never navigated away —
  // and dismisses. A click on (or inside) any other
  // tagged clone control forwards to the live
  // original. Everything else on the layer — its
  // header, its ✕, plain clone text, the note —
  // keeps the v3.47 behavior exactly: dismiss only.
  const cuOverlayClick = e => {
    const list = cuOverlay.list;
    const t = e.target;
    if (list && t && t.closest) {
      const a = t.closest('a');
      if (a && list.contains(a) && a.getAttribute('href')) {
        e.preventDefault();
        const href = a.getAttribute('href');
        try { window.open(href, '_blank', 'noopener'); }
        catch (err) { /* a blocked popup never breaks the layer */ }
        cuLog('overlay link ' + href +
          ' — opened in a new tab; layer dismissed');
        cuDismissOverlay('link');
        cuFocusComposer();
        return;
      }
      const tagged = t.closest('[data-cu-fwd]');
      if (tagged && list.contains(tagged)) {
        e.preventDefault();
        let root = tagged;
        while (root && root.parentElement !== list)
          root = root.parentElement;
        cuForwardClick(root, tagged,
          parseInt(tagged.dataset.cuFwd, 10) || 0);
        return;
      }
    }
    cuDismissOverlay('click');
  };
  const cuDismissOverlay = why => {
    if (!cuOverlay.active && !cuOverlay.box) return;
    cuOverlay.active = false;
    cuOverlayReset();
    if (cuOverlay.box) cuOverlay.box.style.display = 'none';
    cuLog('overlay dismissed (' + why + ')');
  };
  // A send while reading up: baseline the current DOM,
  // then mirror everything new into the layer. A send
  // at the bottom is ordinary — no layer, no state. A
  // send while the layer is already open needs no
  // re-baseline under identity keying: arrivals are
  // recognized by identity and what is mirrored stays
  // mirrored (v3.47's second-send re-baseline is gone).
  const cuNoteSend = () => {
    const s = scrollerEl();
    if (!s) return;
    if (cuOverlay.active) {
      cuLog('send while the preview is open — the ' +
        'exchange mirrors into it');
      return;
    }
    if (cuNearBottom(s)) {
      cuLog('send at the bottom — no overlay');
      return;
    }
    const msgs = cuMsgs();
    cuOverlayReset();
    cuOverlay.baseCount = cuComputeIds(msgs).counts;
    cuOverlay.active = true;
    cuEnsureOverlay();
    cuPlaceOverlay();
    cuOverlay.box.style.display = 'block';
    cuLog('overlay shown — send while reading up (' +
      msgs.length + ' messages baselined)');
  };
  // Summon on demand (Robert, Dec 23, 2026 ~04:27 EST:
  // "yes summon on demand and be able to scroll up
  // arbitrarily inside it, it's perfect, i love it"):
  // open the layer whenever he calls for it — the chip
  // below or the Tampermonkey menu — populated with
  // the newest page of messages, whether or not
  // anything just arrived. A summoned layer is MANUAL:
  // the reached-the-bottom auto-dismiss that retires a
  // send-opened layer does not retire his (the tick
  // checks .manual); it stays until he dismisses it.
  const cuSummon = () => {
    const msgs = cuMsgs();
    if (!msgs.length) {
      toast('▸ live preview: no messages to show yet');
      return false;
    }
    cuOverlayReset();
    cuOverlay.baseCount = cuComputeIds(msgs).counts;
    cuOverlay.active = true;
    cuOverlay.manual = true;
    cuEnsureOverlay();
    cuPlaceOverlay();
    cuOverlay.box.style.display = 'block';
    const ids = cuComputeIds(msgs);
    const from = Math.max(0, msgs.length - CU_OVL_PAGE);
    const frag = document.createDocumentFragment();
    let shown = 0;
    for (let i = from; i < msgs.length; i++) {
      const el = msgs[i];
      const c = cuCloneFor(el);
      frag.appendChild(c);
      cuOverlay.entries.set(ids.byEl.get(el),
        { el, clone: c, text: cleanText(el) });
      shown++;
    }
    cuOverlay.list.appendChild(frag);
    cuOverlay.list.scrollTop = cuOverlay.list.scrollHeight;
    cuLog('overlay summoned on demand (' + shown +
      ' newest messages shown)');
    toast('▸ live preview — scroll up inside it for ' +
      'older messages; click it to dismiss');
    return true;
  };
  // The summon chip: a small persistent control in the
  // bar's family (makeChip), shown while he is off the
  // bottom and the layer is closed — one tap opens the
  // preview. It stacks under the skipped bar when the
  // bar is up. It never scrolls anything by itself.
  const cuSummonChipEl = () => makeChip('catchup-summon',
    'left:50%;transform:translateX(-50%);top:46px;');
  const cuRenderSummonChip = () => {
    const chip = cuSummonChipEl();
    if (!chip.dataset.cuBuilt) {
      chip.dataset.cuBuilt = '1';
      const b = chipBtn('▸ live preview');
      b.setAttribute('data-muse-ui', 'catchup-summon-btn');
      b.addEventListener('click', () => cuSummon());
      chip.appendChild(b);
    }
    const s = scrollerEl();
    const show = !!s && !cuOverlay.active && !cuNearBottom(s);
    if (!show) { chip.style.display = 'none'; return; }
    const bar = document.querySelector(
      '[data-muse-ui="catchup-bar"]');
    const barUp = !!(bar && bar.style.display !== 'none');
    chip.style.top = barUp ? '96px' : '46px';
    chip.style.display = 'flex';
  };
  setInterval(() => {
    try { cuRenderSummonChip(); }
    catch (e) { /* the chip must never break the layer */ }
  }, CU_TICK_MS);
  // Send detection: the v3.39 focus module's proven
  // pattern — Enter (no shift) inside the composer, or
  // a click on a send-labelled control inside the
  // composer's own toolbar scope.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.shiftKey) return;
    if (!e.target || !e.target.closest) return;
    if (e.target.closest('[data-muse-ui]')) return;
    const ed = findComposer();
    if (ed && (e.target === ed || ed.contains(e.target)))
      cuNoteSend();
  }, true);
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest
      ? e.target.closest('button, [role="button"]') : null;
    if (!b || b.closest('[data-muse-ui]')) return;
    const ed = findComposer();
    if (!ed) return;
    let node = ed, inScope = false;
    for (let d = 0; d < 8 && node; d++) {
      node = node.parentElement;
      if (node && node.contains(b)) { inScope = true; break; }
    }
    if (!inScope) return;
    const lab = ((b.getAttribute &&
      (b.getAttribute('aria-label') || b.getAttribute('title'))) ||
      b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!/send/i.test(lab)) return;
    cuNoteSend();
  }, true);

  // ---- the tick -------------------------------------------------------
  const cuTick = () => {
    const ck = convKey();
    if (ck !== cuCk) {
      // v3.48: the first tick only initializes cuCk;
      // it is not a conversation change and must not
      // dismiss a layer summoned in the first second.
      const cuHadPrev = cuCk !== null;
      cuCk = ck;
      const saved = store.catchup[ck] || {};
      cuBookmarkKey = saved.bookmarkKey || null;
      cuBookmarkOff = saved.off || 0;
      cuAway = null;
      cuDismissed = null;
      if (cuHadPrev) cuDismissOverlay('conversation change');
      cuHideBar();
    }
    const s = scrollerEl();
    const msgs = cuMsgs();
    if (!s || !msgs.length) { cuHideBar(); return; }
    const vp = viewportRange();
    const atBottom = cuNearBottom(s);
    // The held place: re-recorded on every tick while he
    // is off the bottom, so Jump back always has the
    // place he actually left.
    if (!atBottom && vp) {
      const el = vp.msgs[vp.top];
      cuAway = { key: keyOf(el),
        off: el.getBoundingClientRect().top -
          s.getBoundingClientRect().top };
    }
    // v3.48: a SUMMONED layer is manual — reaching the
    // bottom retires only a send-opened layer.
    if (atBottom && cuOverlay.active && !cuOverlay.manual)
      cuDismissOverlay('reached the bottom');
    if (cuOverlay.active) cuOverlaySync(msgs);
    cuPaintBookmark(msgs);
    const dw = dwellFor();
    const count = atBottom ? 0 : cuCountBelow(vp, dw);
    cuLastCount = count;
    if (!count) { cuHideBar(); return; }
    const topKey = vp ? keyOf(vp.msgs[vp.top]) : '';
    if (cuDismissed && count <= cuDismissed.count &&
        topKey === cuDismissed.topKey) {
      cuHideBar();
      return;
    }
    cuRenderBar(vp, count);
  };
  setInterval(cuTick, CU_TICK_MS);
  window.__museCatchup347 = {
    state: () => ({ conv: cuCk, bookmarkKey: cuBookmarkKey,
      unreadBelow: cuLastCount, awayKey: cuAway && cuAway.key,
      overlayActive: cuOverlay.active,
      overlayManual: cuOverlay.manual,
      overlayCount: cuOverlay.entries.size,
      barVisible: (() => {
        const c = document.querySelector(
          '[data-muse-ui="catchup-bar"]');
        return !!(c && c.style.display !== 'none');
      })() }),
    setBookmark: () => cuSetBookmark(),
    setReadHere: () => cuSetReadHere(),
    jumpBack: () => cuJumpBack(),
    noteSend: () => cuNoteSend(),
    summon: () => cuSummon(),
    pageOlder: () => cuPageOlder(),
    overlayIds: () => [...cuOverlay.entries.keys()],
    dismissOverlay: () => cuDismissOverlay('handle'),
    tick: () => cuTick(),
    isReadAt: i => {
      const m = cuMsgs();
      return m[i] ? isRead(m[i], dwellFor()) : null;
    }
  };

  // v3.48: the same handle under its own version name.
  window.__museCatchup348 = window.__museCatchup347;

  // v3.51: the same handle under its own version name.
  window.__museCatchup351 = window.__museCatchup347;

  // v3.52: the same handle under its own version name.
  window.__museCatchup352 = window.__museCatchup347;

  // v3.53: the same handle under its own version name.
  window.__museCatchup353 = window.__museCatchup347;

  // ---- jump-to-last-unread pill, at the TOP (v3.33) ------------------
  // Robert (Dec 20): "dont autojump ever, just make it a user
  // action to jump to last unread at top." The ↩ action's primary
  // control is this small pill fixed at the top of the chat view.
  // It is shown only when there is somewhere to jump TO — a
  // rendered unread message, or a saved resume key the tap's load
  // hunt can fetch — and hidden during a Review walk (the review
  // chip owns the screen then). It never scrolls by itself: it is
  // a button, and resumeToFirstUnread runs only from its click.
  // The strip / dock / panel / menu ↩ controls remain the same
  // tap-only action in their places.
  const renderTopResume = hasTarget => {
    // v3.39: the pill is BACK (Robert: integrate the controls
    // into the interface, in their most appropriate place —
    // the jump to last unread belongs at the top of the chat,
    // where his Dec 20 ask put it: "just make it a user action
    // to jump to last unread at top"). The v3.37 fold is
    // reversed; the dress is the family's light chip now, to
    // sit quietly on the app's own surface. Shown only when
    // there is somewhere to jump TO, hidden during a Review
    // walk, and it never scrolls by itself: resume runs only
    // from its click.
    let b = document.querySelector('[data-muse-ui="top-resume"]');
    if (!hasTarget) { if (b) b.style.display = 'none'; return; }
    if (!b) {
      if (!document.body) return; // next checkpoint retries
      b = document.createElement('button');
      b.setAttribute('data-muse-ui', 'top-resume');
      b.textContent = '↩ Jump to last unread';
      b.style.cssText = 'position:fixed;top:8px;left:50%;' +
        'transform:translateX(-50%);z-index:99998;' +
        'background:#ffffff;color:#111;border:1px solid #c9c9c9;' +
        'border-radius:999px;padding:4px 12px;cursor:pointer;' +
        'font:12px system-ui,sans-serif;opacity:.97;' +
        'box-shadow:0 4px 16px rgba(0,0,0,.18)';
      b.addEventListener('click', () => resumeToFirstUnread());
      document.body.appendChild(b);
    }
    b.style.display = 'block';
  };

  // ---- checkpoint + conversation transitions ------------------------------
  const dwCheckpoint = () => {
    if (dwGate) { dwBank(); dwOpenSegments(); }
    const ck = convKey();
    if (ck !== dwCk) return; // the conv-change path owns transitions
    const dw = dwellFor();
    const keys = Object.keys(dw);
    if (keys.length > DWELL_PRUNE_MAX)
      keys.slice(0, keys.length - DWELL_PRUNE_MAX)
        .forEach(k => delete dw[k]);
    const msgs = findMessages();
    let firstUnread = null;
    msgs.forEach(el => {
      paintHeat(el, dw);
      syncMarkBtn(el, dw);
      if (!firstUnread && !isRead(el, dw)) firstUnread = el;
    });
    if (firstUnread) {
      const k = keyOf(firstUnread);
      if (k) store.dwellResume[ck] = k;
    } else if (msgs.length) {
      delete store.dwellResume[ck];
    }
    renderTopResume(
      (!!firstUnread || !!store.dwellResume[ck]) && !reviewState);
    storeSave();
    skipHousekeeping(msgs, dw);
    reviewHousekeeping();
  };
  setInterval(dwCheckpoint, DWELL_CHECKPOINT_MS);
  dwGate = dwellGateOpen();
  const dwellOnConvChange = () => {
    dwBank();
    dwCk = convKey();
    dwOnScreen.clear();
    dwWatched.clear();
    if (dwObserver) { dwObserver.disconnect(); dwObserver = null; }
    dwRoot = null;
    if (loadHunt) loadHunt.cancelled = true;
    resumeBusy = false;
    stopReview();
    skipState = null;
    skipChipSig = '';
    renderSkipChip();
    vpPrev = null;
    vpArmed = false;
    renderTopResume(false); // v3.33: hidden until the next checkpoint
    dwNavSuppressUntil = Date.now() + 2500;
  };
  window.__museDwell331 = {
    resume: () => resumeToFirstUnread(),
    bottom: () => jumpToBottom(),
    review: () => startReviewPass(),
    markAllRead: () => markAllRead() // v3.35: strip/dock ✓ button
  };
  // ---- composer helpers ------------------------------------------------
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposer = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !el.closest('[data-muse-ui]') &&
                    !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    // The chat composer is the editable nearest the viewport bottom.
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const composerText = el => {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')
      ? el.value : (el.innerText || el.textContent || '');
  };
  // v3.31: opts.focus === false writes WITHOUT focusing — the
  // draft restore below is automatic, and through v3.30 it ran
  // this on chat arrival and stole keyboard focus from whatever
  // Robert was doing ("grabbing mouse focus"). Explicit user
  // actions (preset Load) keep the focus: he clicked, he means
  // to type.
  const setComposerText = (el, text, opts) => {
    if (!el) return;
    const wantFocus = !opts || opts.focus !== false;
    if (wantFocus) el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el), 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else if (!wantFocus) {
      // v3.31: unfocused write (draft restore) — the select-all +
      // insertText path below needs the element focused, so write
      // the text directly and report the input event instead.
      el.textContent = text;
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      // contenteditable: select-all + insertText is the path React-style
      // editors reliably accept; fall back to textContent + input event.
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand('insertText', false, text)) {
        el.textContent = text;
        el.dispatchEvent(new InputEvent('input',
          { bubbles: true, inputType: 'insertText', data: text }));
      }
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  // ---- draft autosave (per conversation) -------------------------------
  let draftRestoredFor = null;
  const maybeRestoreDraft = () => {
    const ck = convKey();
    if (draftRestoredFor === ck) return;
    let draft = store.drafts[ck];
    if (!draft) { draftRestoredFor = ck; return; }
    // v3.52 (F14): a stored draft carrying a Broadcast
    // Learn token is residue, not a message — the token
    // sat in a composer unsent (Dec 21), was autosaved,
    // and restoring it days later glues a dead token
    // onto whatever Robert types next; the send that
    // follows can never match any arming and reads as a
    // fresh Learn failure. Strip the token; if nothing
    // else remains, the draft was the token alone —
    // drop it entirely. (Drafts saved by v3.52+ never
    // contain a token at all — see the autosave
    // handler — so this is for pre-v3.52 residue.)
    if (LEARN_TOKEN_RE.test(draft)) {
      const stripped = draft
        .replace(/BROADCAST-LEARN-[A-Z0-9]{4,}/g, '').trim();
      if (!stripped) {
        delete store.drafts[ck]; storeSave();
        draftRestoredFor = ck; return;
      }
      draft = stripped;
      store.drafts[ck] = stripped; storeSave();
    }
    const ed = findComposer();
    if (!ed) return; // composer not rendered yet: retried by init loop
    draftRestoredFor = ck;
    if (!composerText(ed).trim()) setComposerText(ed, draft, { focus: false }); // v3.31: automatic restore never steals focus
  };
  document.addEventListener('input', e => {
    const t = e.target;
    if (!t.closest || !t.closest('[contenteditable], textarea')) return;
    if (t.closest('[data-muse-ui]')) return;
    const ed = findComposer();
    if (!ed || (t !== ed && !ed.contains(t))) return;
    const ck = convKey();
    const txt = composerText(ed);
    // v3.52 (F14): token-bearing text is never
    // autosaved. A learn token sitting in the composer
    // is mid-flight by design (it is about to be sent,
    // or was pasted and abandoned); saving it is what
    // let one ride a draft for three days and resurface
    // glued to a live message. The save is skipped and
    // any stored draft for this conversation is cleared,
    // exactly as for an emptied composer.
    if (txt && !LEARN_TOKEN_RE.test(txt)) {
      store.drafts[ck] = txt; storeSave();
    }
    else if (store.drafts[ck]) { delete store.drafts[ck]; storeSave(); }
  }, true);
  // A send consumes the draft: Enter (no shift) in the composer, or a
  // click on the app's own send control, clears the saved draft shortly
  // after (the app empties the composer itself when the send lands).
  const clearDraftSoon = () => setTimeout(() => {
    if (store.drafts[convKey()]) {
      delete store.drafts[convKey()];
      storeSave();
    }
  }, 800);
  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && e.target.closest &&
        e.target.closest('[contenteditable], textarea') &&
        !e.target.closest('[data-muse-ui]')) clearDraftSoon();
  }, true);

  // ---- in-conversation search ------------------------------------------
  // Scope: messages currently rendered in the DOM only. If the app
  // virtualizes long histories, unloaded messages are not searched —
  // the hit counter says how many rendered messages matched.
  let searchHits = [], searchIdx = -1;
  const runSearch = q => {
    document.querySelectorAll('.muse-hit')
      .forEach(el => el.classList.remove('muse-hit'));
    searchHits = []; searchIdx = -1;
    if (!q) return;
    const needle = q.toLowerCase();
    findMessages().forEach(el => {
      if (cleanText(el).toLowerCase().includes(needle)) searchHits.push(el);
    });
    if (searchHits.length) stepSearch(1);
  };
  const stepSearch = dir => {
    if (!searchHits.length) return;
    document.querySelectorAll('.muse-hit')
      .forEach(el => el.classList.remove('muse-hit'));
    searchIdx = (searchIdx + dir + searchHits.length) % searchHits.length;
    const el = searchHits[searchIdx];
    el.classList.add('muse-hit');
    jumpToEl(el);
    const lbl = document.querySelector('[data-muse-ui="search-count"]');
    if (lbl) lbl.textContent = (searchIdx + 1) + ' / ' + searchHits.length;
  };

  // ---- presets -----------------------------------------------------------
  const presetNames = () => Object.keys(store.presets).sort();
  const savePreset = () => {
    const ed = findComposer();
    let text = ed ? composerText(ed).trim() : '';
    if (!text) {
      const sel = window.getSelection();
      text = sel ? sel.toString().trim() : '';
    }
    if (!text) {
      toast('nothing to save — type in the composer or select text first');
      return;
    }
    const name = window.prompt('Preset name:', '');
    if (name === null || !name.trim()) return;
    store.presets[name.trim()] = text;
    storeFlush(); // v3.7: explicit action — write now, not in 250 ms
    renderPresets();
    toast('preset saved: ' + name.trim());
  };
  const loadPreset = name => {
    const text = store.presets[name];
    if (text == null) return;
    const ed = findComposer();
    if (!ed) { toast('composer not found on this page'); return; }
    setComposerText(ed, text);
  };

  // ---- sessions checklist ------------------------------------------------
  // Populated from the app's own rendered sidebar links (a[href*="/chat/
  // <uuid>"]) — no endpoint is invented. Archived detection is heuristic:
  // a session counts as archived when it is found inside a container
  // labelled "archiv*" (class / aria-label / nearby heading) or while the
  // current view itself is the archived view (URL or page heading). If
  // the app renders archived chats somewhere else entirely, they simply
  // never appear here until that view is opened and Refresh is clicked.
  const inArchivedView = () =>
    /archiv/i.test(location.href) ||
    [...document.querySelectorAll('h1, h2, h3, [role="heading"]')]
      .some(h => /archived/i.test(h.textContent || ''));
  const linkLooksArchived = a => {
    let node = a;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      const tag = (node.getAttribute && (node.getAttribute('aria-label') ||
                    node.className && String(node.className))) || '';
      if (/archiv/i.test(tag)) return true;
    }
    return false;
  };
  const scanSessions = () => {
    const archView = inArchivedView();
    const seen = {};
    document.querySelectorAll('a[href]').forEach(a => {
      if (a.closest('[data-muse-ui]')) return;
      const m = (a.getAttribute('href') || '').match(
        new RegExp('/chat/(' + UUID_RE.source + ')', 'i'));
      if (!m) return;
      const id = m[1].toLowerCase();
      const title = (a.getAttribute('aria-label') || a.textContent || '')
        .replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!title) return;
      if (!seen[id] || title.length > seen[id].title.length)
        seen[id] = { id, title,
                     archived: archView || linkLooksArchived(a) };
    });
    // v3.19: the checklist is populated from sidebar chat links;
    // on a page without them (side chats) say so once instead of
    // rendering an unexplained empty list.
    if (!Object.keys(seen).length && !scanSessions._v319Logged) {
      scanSessions._v319Logged = true;
      console.info('[muse] toolbox: no sidebar chat links on ' +
        'this page — sessions checklist has nothing to scan here');
    }
    Object.values(seen).forEach(found => {
      const prev = store.sessions[found.id];
      store.sessions[found.id] = {
        title: found.title,
        archived: found.archived,
        checked: prev ? !!prev.checked : !found.archived
      };
    });
    storeSave();
    renderSessions();
  };

  // Broadcast a preset to the checked sessions. True background send is
  // only possible through the v3.0 block's learned send template (it
  // replays the app's own send request per chat id) — when that template
  // exists this uses it; otherwise the fallback opens each session in a
  // tab with the text on the clipboard (same honesty rule as v3.0).
  const broadcastPreset = async name => {
    const text = store.presets[name];
    if (text == null) { toast('pick a preset first'); return; }
    const targets = Object.values(store.sessions)
      .filter(s => s.checked && (store.showArchived || !s.archived));
    if (!targets.length) { toast('no sessions checked'); return; }
    let tpl = null;
    try {
      tpl = JSON.parse(localStorage.getItem('museBroadcastTemplate') ||
                       'null');
    } catch (e) { /* no template */ }
    const status = document.querySelector('[data-muse-ui="sess-status"]');
    const say = t => { if (status) status.textContent = t; };
    if (!tpl || (!tpl.idInBody && !tpl.idInUrl)) {
      try { await navigator.clipboard.writeText(text); } catch (e) {}
      targets.forEach(s =>
        window.open('https://muse.ai/chat/' + s.id, '_blank'));
      say('No learned send action yet — opened ' + targets.length +
          ' tabs with the preset on your clipboard. (Learn it once in ' +
          'the 📣 Broadcast panel for true background send.)');
      return;
    }
    const pageWin = (typeof unsafeWindow !== 'undefined' && unsafeWindow) ||
                    window;
    const esc = s => JSON.stringify(s).slice(1, -1);
    // v3.40: a socket-learned template replays as frames
    // through the hook-retained live socket, one per
    // checked session, when a socket is open in THIS tab;
    // with none open the preset falls back to the honest
    // clipboard + tabs route and says so.
    if (tpl.transport === 'websocket') {
      let live = null;
      try { live = pageWin.__museBroadcastLiveSocket || null; }
      catch (e) { /* no facade: fallback below */ }
      if (live && typeof live.isOpen === 'function' &&
          live.isOpen() && typeof live.send === 'function') {
        const escF = tpl.frameJson === false
          ? (x => x) : esc;
        let sentN = 0;
        for (const id of ids) {
          const frame = tpl.body.split('{{CHAT_ID}}').join(id)
                                .split('{{TEXT}}')
                                .join(escF(text));
          let sent = false;
          try { sent = !!live.send(frame); } catch (e) { /* no */ }
          if (sent) sentN++;
          await new Promise(r => setTimeout(r, 600));
        }
        say('Preset "' + name + '": WebSocket frame sent to ' +
            sentN + ' of ' + ids.length + ' session(s) over ' +
            'the app\'s live connection.');
        return;
      }
      try {
        await pageWin.navigator.clipboard.writeText(text);
      } catch (e) { /* clipboard may refuse; tabs still open */ }
      ids.forEach(id => window.open('/chat/' + id, '_blank'));
      say('Preset "' + name + '": the learned send action is ' +
          'a WebSocket send, but no live socket is open in ' +
          'this tab right now. Text copied; session tabs ' +
          'opened instead — reload this tab so the app ' +
          'reconnects, or paste the text into each tab.');
      return;
    }
    let ok = 0;
    say('Broadcasting to ' + targets.length + ' sessions…');
    for (const s of targets) {
      const url = tpl.url.split('{{CHAT_ID}}').join(s.id);
      const body = tpl.body.split('{{CHAT_ID}}').join(s.id)
                           .split('{{TEXT}}').join(esc(text));
      try {
        const res = await pageWin.fetch(url, {
          method: tpl.method, headers: tpl.headers || {},
          body, credentials: 'include'
        });
        if (res.ok) ok++;
      } catch (e) { /* counted below */ }
      await new Promise(r => setTimeout(r, 600));
    }
    say('Broadcast finished: ' + ok + ' / ' + targets.length + ' sent.');
  };

  // ---- export / import ---------------------------------------------------
  const exportData = () => ({
    app: 'muse-userscript', version: 2,
    presets: store.presets, sessions: store.sessions,
    dwell: store.dwell
  });
  const doExport = async () => {
    const json = JSON.stringify(exportData(), null, 2);
    if (typeof GM_setClipboard === 'function') {
      GM_setClipboard(json, 'text');
      toast('export copied to clipboard');
      return;
    }
    try {
      await navigator.clipboard.writeText(json);
      toast('export copied to clipboard');
    } catch (e) {
      window.prompt('Copy the export JSON:', json);
    }
  };
  const doImport = () => {
    const raw = window.prompt(
      'Paste a muse-userscript export JSON (presets, session checks ' +
      'and dwell records merge in):', '');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      const mergeNested = (dst, src) => {
        if (!src) return;
        Object.keys(src).forEach(k => {
          dst[k] = Object.assign({}, dst[k], src[k]);
        });
      };
      mergeNested(store.dwell, data.dwell);
      if (data.presets)
        Object.assign(store.presets, data.presets);
      if (data.sessions) Object.keys(data.sessions).forEach(id => {
        const inc = data.sessions[id] || {};
        const prev = store.sessions[id] || {};
        store.sessions[id] = {
          title: inc.title || prev.title || id,
          archived: inc.archived != null ? !!inc.archived : !!prev.archived,
          checked: inc.checked != null ? !!inc.checked : !!prev.checked
        };
      });
      storeFlush(); // v3.7: explicit action — write now, not in 250 ms
      refresh();
      renderPresets();
      renderSessions();
      toast('import merged');
    } catch (e) {
      toast('import failed — that was not valid export JSON');
    }
  };

  // ---- panel ---------------------------------------------------------------
  const ui = {};
  const renderPresets = () => {
    if (!ui.presetSel) return;
    const cur = ui.presetSel.value;
    ui.presetSel.innerHTML = '';
    presetNames().forEach(n => {
      const o = document.createElement('option');
      o.value = n; o.textContent = n;
      ui.presetSel.appendChild(o);
    });
    if (presetNames().includes(cur)) ui.presetSel.value = cur;
  };
  const renderSessions = () => {
    if (!ui.sessList) return;
    const all = Object.values(store.sessions);
    const list = all.filter(s => store.showArchived || !s.archived)
      .sort((a, b) => a.title.localeCompare(b.title));
    ui.sessList.innerHTML = '';
    if (!list.length) {
      ui.sessList.innerHTML =
        '<div style="opacity:.65">None found in the rendered sidebar ' +
        'yet — click Refresh.</div>';
      return;
    }
    list.forEach(s => {
      const id = Object.keys(store.sessions)
        .find(k => store.sessions[k] === s);
      const row = document.createElement('label');
      row.style.cssText = 'display:block;padding:2px 0;cursor:pointer' +
        (s.archived ? ';opacity:.55;font-style:italic' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!s.checked;
      cb.addEventListener('change', () => {
        store.sessions[id].checked = cb.checked;
        storeSave();
      });
      row.appendChild(cb);
      row.appendChild(document.createTextNode(
        ' ' + s.title + (s.archived ? ' (archived)' : '')));
      ui.sessList.appendChild(row);
    });
  };

  // ---- native surfaces (v3.39) --------------------------------------
  // Robert (Dec 21, 2026): "integrate the tools into the
  // interface normally in the most appropriate place for each
  // control or option, try to make it blend in." The floating
  // 🧰 Tools button and its catch-all panel are GONE. What the
  // panel held now lives where it operates:
  //   * Search this chat — a 🔎 button in the chat header
  //     (before Invite, fallback Call — the header's own right
  //     side) toggling a find bar seated in-flow directly above
  //     the conversation scroller, like a browser find bar.
  //   * Presets + the side-chat sessions checklist — sections
  //     inside the 📣 Broadcast panel, the surface that sends
  //     to those chats (the preset Load still targets the
  //     composer, as it always did).
  //   * Reading heat, auto-approve (+ count/log), the dwell
  //     status, scroll control and Export/Import — a "Muse
  //     script" section at the foot of the sidebar, under the
  //     chat list, in the sidebar's own typography. On pages
  //     with no sidebar the section is simply absent (the
  //     Tampermonkey menu carries the same toggles).
  // Every builder is idempotent, re-run by the keep-alive:
  // it seats only its own missing piece, never duplicates,
  // and fails silent-and-absent when its anchor is not on the
  // page. ui.panel now points at the settings section, so
  // renderDwellPanel / renderAa keep working unchanged.
  const labelOf339 = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  // A header button by label, restricted to the top band of the
  // viewport so in-chat controls can never match (the v3.12
  // pattern, which Robert's real header — Call / Invite —
  // proved out).
  const findHeaderBtn339 = re => {
    const btns = document.querySelectorAll('button, a, [role="button"]');
    for (const b of btns) {
      if (b.closest('[data-muse-ui],[data-muse-bc-ui]')) continue;
      const lab = labelOf339(b);
      if (!lab || lab.length > 40) continue;
      if (!re.test(lab)) continue;
      const r = b.getBoundingClientRect();
      if (r.top < 0 || r.top > 120 || r.height === 0) continue;
      return b;
    }
    return null;
  };
  const scrollableAncestor = (el, maxDepth) => {
    let node = el;
    for (let d = 0; d < (maxDepth || 10) && node; d++) {
      node = node.parentElement;
      if (!node) break;
      let oy = '';
      try { oy = getComputedStyle(node).overflowY || ''; }
      catch (e) { /* no style, no anchor */ }
      if (/(auto|scroll)/.test(oy) &&
          node.scrollHeight >= node.clientHeight) return node;
    }
    return null;
  };
  const findScrollerEl339 = () => {
    const msgs = findMessages();
    const from = msgs.length ? msgs[0] : findComposer();
    if (!from) return null;
    let node = from;
    for (let d = 0; d < 12 && node; d++) {
      node = node.parentElement;
      if (!node) break;
      let oy = '';
      try { oy = getComputedStyle(node).overflowY || ''; }
      catch (e) { /* keep walking */ }
      if (/(auto|scroll)/.test(oy) &&
          node.scrollHeight > node.clientHeight) return node;
    }
    return null;
  };
  const findSidebarEl339 = () => {
    const link = [...document.querySelectorAll('a[href*="/chat/"]')]
      .find(a => !a.closest('[data-muse-ui],[data-muse-bc-ui]'));
    if (!link) return null;
    return scrollableAncestor(link, 10);
  };

  // -- the find bar (search) -----------------------------------------
  const buildFindBar = () => {
    if (document.querySelector('[data-muse-ui="findbar"]'))
      return false;
    const scroller = findScrollerEl339();
    if (!scroller || !scroller.parentNode) return false;
    const bar = document.createElement('div');
    bar.setAttribute('data-muse-ui', 'findbar');
    bar.style.cssText = 'display:none;align-items:center;gap:6px;' +
      'padding:6px 10px;background:#ffffff;color:#111;' +
      'border-bottom:1px solid #ddd;' +
      'font:13px system-ui,sans-serif';
    bar.innerHTML =
      '<span aria-hidden="true">🔎</span>' +
      '<input data-muse-ui="search" type="text" ' +
        'placeholder="Find in this chat…" ' +
        'style="flex:1;box-sizing:border-box;background:#fff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:6px;' +
        'padding:5px 8px">' +
      '<button data-muse-ui="prev">↑ Prev</button>' +
      '<button data-muse-ui="next">↓ Next</button>' +
      '<span data-muse-ui="search-count"></span>' +
      '<button data-muse-ui="find-close" title="Close search" ' +
        'style="background:none;border:none;color:#666;' +
        'font-size:15px;cursor:pointer">✕</button>';
    scroller.parentNode.insertBefore(bar, scroller);
    const searchInput = bar.querySelector('[data-muse-ui="search"]');
    let searchTimer = 0;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => runSearch(searchInput.value.trim()),
        300);
    });
    searchInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); stepSearch(1); }
      if (e.key === 'Escape') {
        e.preventDefault();
        bar.style.display = 'none';
      }
    });
    bar.querySelector('[data-muse-ui="prev"]')
      .addEventListener('click', () => stepSearch(-1));
    bar.querySelector('[data-muse-ui="next"]')
      .addEventListener('click', () => stepSearch(1));
    bar.querySelector('[data-muse-ui="find-close"]')
      .addEventListener('click', () => { bar.style.display = 'none'; });
    return true;
  };
  const toggleFindBar = () => {
    let bar = document.querySelector('[data-muse-ui="findbar"]');
    if (!bar) {
      buildFindBar();
      bar = document.querySelector('[data-muse-ui="findbar"]');
    }
    if (!bar) {
      toast('🔎 Search is not available on this page');
      return;
    }
    const open = bar.style.display !== 'none';
    bar.style.display = open ? 'none' : 'flex';
    if (!open) {
      const inp = bar.querySelector('[data-muse-ui="search"]');
      if (inp) { inp.focus(); if (inp.select) inp.select(); }
    }
  };
  const placeSearchBtn = () => {
    if (document.getElementById('muse-v339-search-btn')) return false;
    const anchor = findHeaderBtn339(/invite/i) ||
                   findHeaderBtn339(/^call$/i);
    if (!anchor || !anchor.parentNode) return false;
    const btn = document.createElement('button');
    btn.id = 'muse-v339-search-btn';
    btn.type = 'button';
    btn.textContent = '🔎';
    btn.title = 'Search this chat';
    btn.setAttribute('aria-label', 'Search this chat');
    if (anchor.className) btn.className = anchor.className;
    btn.style.cssText += ';background:none;border:none;' +
      'cursor:pointer;font-size:17px;line-height:1;padding:4px 6px';
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      toggleFindBar();
    });
    anchor.parentNode.insertBefore(btn, anchor);
    return true;
  };

  // -- the sidebar settings section ------------------------------------
  const renderScrollRow339 = () => {
    if (!ui.panel) return;
    const b = ui.panel.querySelector('[data-muse-ui="scroll-toggle"]');
    if (!b) return;
    const api = window.__museScroll337;
    const on = api && typeof api.enabled === 'function'
      ? api.enabled() : true;
    b.textContent = '🧭 Scroll control: ' + (on ? 'on' : 'off');
  };
  const buildSettings = () => {
    const existing = document.querySelector('[data-muse-ui="settings"]');
    if (existing) {
      if (ui.panel !== existing) {
        ui.panel = existing;
        ui.dwellStatus =
          existing.querySelector('[data-muse-ui="dwell-status"]');
        ui.aaCount = existing.querySelector('[data-muse-ui="aa-count"]');
        ui.aaLog = existing.querySelector('[data-muse-ui="aa-log"]');
      }
      return false;
    }
    const list = findSidebarEl339();
    if (!list) return false;
    const section = document.createElement('div');
    section.setAttribute('data-muse-ui', 'settings');
    section.style.cssText = 'border-top:1px solid ' +
      'rgba(127,127,127,.35);margin-top:8px;padding:10px 12px;' +
      'font:13px system-ui,sans-serif;color:inherit';
    section.innerHTML =
      '<div style="font-weight:600;margin-bottom:4px">Muse script</div>' +
      '<div data-muse-ui="dwell-status" style="opacity:.75;' +
        'font-size:12px;margin:2px 0 6px"></div>' +
      '<div style="margin:6px 0"><label style="cursor:pointer">' +
        '<input type="checkbox" data-muse-ui="heat-toggle"> ' +
        'Reading heat</label>' +
        '<div style="opacity:.7;font-size:12px">Each message ' +
          'accrues dwell only while this window is on screen ' +
          'and focused; its edge bar warms as dwell nears the ' +
          'read time for its length. Solid orange = read. ' +
          'Messages from before dwell tracking count as unread ' +
          'until dwelled — Review missed sweeps them.</div></div>' +
      '<div style="margin:6px 0"><label style="cursor:pointer">' +
        '<input type="checkbox" data-muse-ui="aa-toggle"> ' +
        'Auto-approve</label>' +
        '<div style="opacity:.7;font-size:12px">Clicks Allow on ' +
          'Muse approval cards — “Always allow” when offered. ' +
          'Purchase cards are never auto-approved.</div>' +
        '<div data-muse-ui="aa-count" style="margin-top:2px"></div>' +
        '<div data-muse-ui="aa-log" style="opacity:.7;' +
          'font-size:12px"></div></div>' +
      '<div style="margin:6px 0"><button ' +
        'data-muse-ui="scroll-toggle"></button></div>' +
      '<div style="margin:6px 0;display:flex;gap:6px">' +
        '<button data-muse-ui="export">Export</button>' +
        '<button data-muse-ui="import">Import</button></div>';
    // The foot of the sidebar: a sibling right after the chat
    // list when the list's parent is a small sidebar root, else
    // the list's own last child.
    const parent = list.parentElement;
    if (parent && parent !== document.body &&
        parent.children.length <= 8)
      parent.insertBefore(section, list.nextSibling);
    else list.appendChild(section);
    ui.panel = section;
    ui.dwellStatus =
      section.querySelector('[data-muse-ui="dwell-status"]');
    ui.aaCount = section.querySelector('[data-muse-ui="aa-count"]');
    ui.aaLog = section.querySelector('[data-muse-ui="aa-log"]');
    section.querySelector('[data-muse-ui="aa-toggle"]')
      .addEventListener('change', e => {
        store.autoApprove = e.target.checked;
        storeSave();
        renderAa();
        toast('auto-approve: ' + (store.autoApprove ? 'ON' : 'OFF'));
      });
    section.querySelector('[data-muse-ui="heat-toggle"]')
      .addEventListener('change', e => {
        setHeat(e.target.checked);
        toast('reading heat bars: ' + (store.heat ? 'ON' : 'OFF'));
      });
    section.querySelector('[data-muse-ui="scroll-toggle"]')
      .addEventListener('click', () => {
        const api = window.__museScroll337;
        if (api && typeof api.toggle === 'function') {
          api.toggle();
          renderScrollRow339();
          toast('scroll control: ' + (api.enabled() ? 'ON' : 'OFF'));
        }
      });
    section.querySelector('[data-muse-ui="export"]')
      .addEventListener('click', doExport);
    section.querySelector('[data-muse-ui="import"]')
      .addEventListener('click', doImport);
    return true;
  };

  // -- presets + sessions, inside the Broadcast panel -------------------
  const buildBcSections = () => {
    const bcPanel = document.getElementById('muse-bc-panel');
    if (!bcPanel) return false;
    const existing = bcPanel.querySelector('[data-muse-ui="preset-sel"]');
    if (existing) {
      if (!ui.presetSel) {
        ui.presetSel = existing;
        ui.sessList =
          bcPanel.querySelector('[data-muse-ui="sess-list"]');
      }
      return false;
    }
    const wrap = document.createElement('div');
    wrap.setAttribute('data-muse-ui', 'bc-sections');
    wrap.style.cssText = 'margin-top:10px;border-top:1px solid ' +
      '#ddd;padding-top:8px';
    wrap.innerHTML =
      '<div style="margin:4px 0"><b>Presets</b><br>' +
        '<select data-muse-ui="preset-sel" style="width:55%;' +
          'margin-top:4px;background:#fff;color:#111;' +
          'border:1px solid #c9c9c9;border-radius:6px;' +
          'padding:5px"></select>' +
        ' <button data-muse-ui="preset-load">Load</button>' +
        ' <button data-muse-ui="preset-save">Save</button>' +
        ' <button data-muse-ui="preset-del">Delete</button></div>' +
      '<div style="margin:8px 0"><b>Side-chat sessions</b> ' +
        '<label style="opacity:.8"><input type="checkbox" ' +
          'data-muse-ui="show-arch"> show archived</label> ' +
        '<button data-muse-ui="sess-refresh">Refresh</button>' +
        '<div data-muse-ui="sess-list" style="margin-top:4px"></div>' +
        '<button data-muse-ui="sess-broadcast" style="margin-top:4px">' +
          'Broadcast preset to checked</button>' +
        '<div data-muse-ui="sess-status" style="margin-top:4px;' +
          'opacity:.85"></div></div>';
    bcPanel.appendChild(wrap);
    ui.presetSel = wrap.querySelector('[data-muse-ui="preset-sel"]');
    ui.sessList = wrap.querySelector('[data-muse-ui="sess-list"]');
    wrap.querySelector('[data-muse-ui="preset-load"]')
      .addEventListener('click', () => loadPreset(ui.presetSel.value));
    wrap.querySelector('[data-muse-ui="preset-save"]')
      .addEventListener('click', savePreset);
    wrap.querySelector('[data-muse-ui="preset-del"]')
      .addEventListener('click', () => {
        const n = ui.presetSel.value;
        if (!n) return;
        delete store.presets[n];
        storeSave();
        renderPresets();
        toast('preset deleted: ' + n);
      });
    const archTgl = wrap.querySelector('[data-muse-ui="show-arch"]');
    archTgl.checked = !!store.showArchived;
    archTgl.addEventListener('change', e => {
      store.showArchived = e.target.checked;
      storeSave();
      renderSessions();
    });
    wrap.querySelector('[data-muse-ui="sess-refresh"]')
      .addEventListener('click', scanSessions);
    wrap.querySelector('[data-muse-ui="sess-broadcast"]')
      .addEventListener('click', () =>
        broadcastPreset(ui.presetSel.value));
    return true;
  };

  // -- assembly ---------------------------------------------------------
  const buildNativeUI = () => {
    if (!document.body) return;
    let built = false;
    try { built = buildFindBar() || built; } catch (e) { /* absent */ }
    try { built = placeSearchBtn() || built; } catch (e) { /* absent */ }
    try { built = buildSettings() || built; } catch (e) { /* absent */ }
    try { built = buildBcSections() || built; } catch (e) { /* absent */ }
    if (built) {
      // First seating only: a re-render on every keep-alive tick
      // would fight Robert's hands (checkbox focus, list scroll).
      if (ui.presetSel) renderPresets();
      if (ui.sessList) renderSessions();
      if (ui.panel) {
        renderAa();
        renderDwellPanel();
        renderScrollRow339();
      }
    }
  };
  // exposed for tests / console tinkering
  window.__museToolbox339 = { buildNativeUI, toggleFindBar,
                              renderScrollRow339 };

  // ---- auto-approve (v3.4) ---------------------------------------------
  // Watches for Muse's permission/approval cards and clicks Allow for
  // Robert — the "Always allow / Always approve" variant when the card
  // offers one, else the plain Allow/Approve button (his words:
  // "'always approve' if available"). v3.27 (Robert, Dec 20) makes that
  // preference ABSOLUTE: if an always-variant exists on the card at all
  // — even one still rendering and not yet clickable — the one-time
  // Allow is never clicked in its place; the scan waits for the always
  // button, and aaClick re-checks for an always-variant at click time
  // before any one-time click lands. Behaviour modelled on the vendored
  // homieyangg/muse-auto-approve extension (vendor/muse-auto-approve),
  // re-implemented here in this script's own terms:
  //  - Muse marks its approval cards in the DOM
  //    ([data-testid="hatch-inline-approval-card"]); a background-review
  //    surface variant of that marker is NOT a live card and is skipped.
  //  - Connector action cards label their primary button with the
  //    action itself ("Send email", …), so Muse marks it instead
  //    ([data-hatch-approval-primary-action="true"]); that marker counts
  //    as the card's plain-allow button.
  //  - Unmarked fallback: a Deny/Reject-style button implies a card —
  //    climb a few ancestors to the nearest container that also holds
  //    an allow button AND whose own (non-button) text talks about
  //    approvals/permissions/access. Anything else is left alone.
  //  - "Allow all …"-style broad grants are never picked as the always
  //    button, and a card whose text is about checking out / ordering /
  //    paying is never auto-approved at all.
  // Scope is hard-limited to those allow/always buttons on those cards:
  // no sends, no deletes, no settings, nothing else is ever clicked.
  // ON by default (store.autoApprove; Robert asked for the behaviour),
  // toggle in the panel above. Every click is counted for the session
  // and logged (timestamp + label, last 50) in the store.
  const AA_CARD_SEL = '[data-testid="hatch-inline-approval-card"]' +
    ':not([data-hatch-background-approval-surface="true"])';
  const AA_PRIMARY_SEL = '[data-hatch-approval-primary-action="true"]';
  const AA_BTN_SEL = 'button, [role="button"]';
  const AA_SETTLE_MS = 450;    // let the card finish rendering first
  const AA_COOLDOWN_MS = 1500; // per card, between click attempts
  const AA_DENY_RE = /^(deny|reject|block|decline|don['’]t|do not)\b/i;
  const AA_ONCE_RE = /^(allow|approve)( (once|this time|for now))?[.!]?$/i;
  const AA_BROAD_RE = /\ballow all\b|\ball (sites|websites|domains|actions|requests)\b|\beverything\b/i;
  const AA_CONTEXT_RE = /(approv|permission|access|request|domain|website|browser|network|egress|https?:\/\/)/i;
  const AA_PURCHASE_RE = /(check ?out|place (an )?order|purchase|\bbuy\b|payment)/i;
  // v3.13 (Robert, Dec 18): some approvals arrive collapsed behind a
  // "Review" button — the Allow button does not exist (or is not
  // clickable) until that panel is opened, and the instant it opens
  // the normal scan approves. So: when a card has no clickable allow
  // button but does have a Review button, click Review once and let
  // the next scan do the approving. Opening the panel approves
  // nothing by itself, and the purchase guard is re-checked on the
  // expanded card before any Allow click, exactly as before.
  const AA_REVIEW_RE = /^review( (request|approval|permission))?[.!…]?$/i;

  let aaSession = 0; // approvals this page session (the panel counter)
  const aaClickedBtns = new WeakSet(); // a button is never clicked twice
  const aaClickedReview = new WeakSet(); // nor is a Review button
  const aaCardCool = new WeakMap();    // card -> next attempt timestamp

  // v3.45 (Robert, Dec 22 ~02:08 EST: "if a panel is
  // open and there are no tasks to approve please
  // close the panel"): panels THIS script opened via
  // aaOpenReview this session are tracked, and only
  // those. A panel Robert opened himself is never
  // closed by the script. A tracked panel closes —
  // by clicking its own close button, nothing else —
  // only when a scan finds zero approval cards
  // (aaCards: background surfaces excluded, purchase
  // cards counted, so a purchase task keeps the panel
  // open) AND zero unclicked Review buttons anywhere,
  // and only after the panel was seen holding a card
  // or has sat empty for a 2.5 s grace (a card still
  // rendering must not read as "no tasks").
  let aaSawCardAt = 0; // last scan that saw a live card
  const aaOpenedPanels = new Map(); // panel -> {openedAt, sawCard}
  const AA_PANEL_SEL = '[role="dialog"], [aria-modal="true"]';
  // v3.46: the matcher learns the two-word labels —
  // v3.45's anchored exact match rejected "Close
  // panel" outright, one of the ways its close could
  // silently never fire on the live panel.
  const AA_CLOSE_RE =
    /^(close|dismiss)(\s+(panel|dialog|window))?[.!]?$|^(\u2715|\u00d7|x)$/i;
  const aaPanelCloseBtn = panel => {
    let found = null;
    panel.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (found || !aaClickable(b)) return;
      if (b.closest('[data-muse-ui]')) return;
      const lab = ((b.getAttribute &&
        (b.getAttribute('aria-label') ||
         b.getAttribute('title'))) ||
        b.textContent || '').replace(/\s+/g, ' ').trim();
      if (AA_CLOSE_RE.test(lab)) found = b;
    });
    return found;
  };

  const aaLabelOf = el =>
    (el.innerText || el.textContent || el.getAttribute('aria-label') || '')
      .replace(/\s+/g, ' ').trim();
  const aaClickable = el =>
    !el.disabled && el.getAttribute('aria-disabled') !== 'true' &&
    el.getClientRects().length > 0;

  // 'always' | 'once' | 'deny' | '' (nothing this module may touch).
  // Deny is tested first on purpose: "Don't allow" contains "allow".
  const aaClassify = btn => {
    const label = aaLabelOf(btn);
    if (AA_DENY_RE.test(label)) return 'deny';
    if (btn.matches(AA_PRIMARY_SEL)) return 'once';
    if (AA_BROAD_RE.test(label)) return '';
    const l = label.toLowerCase();
    if (/\balways\b/.test(l) && /\b(allow|approve)\b/.test(l)) return 'always';
    if (/\bremember\b/.test(l) && /\b(allow|approve)\b/.test(l))
      return 'always'; // "Allow and remember my choice" and friends
    if (AA_ONCE_RE.test(label)) return 'once';
    return '';
  };

  // First always-button and first once-button inside a scope, if any.
  // v3.27: anyAlways records that an always-variant EXISTS in the scope
  // even when it is not clickable yet (still rendering, momentarily
  // disabled) — its mere presence forbids clicking the one-time Allow.
  const aaButtons = scope => {
    let always = null, once = null, anyAlways = false;
    scope.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (b.closest('[data-muse-ui]')) return;
      const role = aaClassify(b);
      if (role === 'always') anyAlways = true;
      if (!aaClickable(b)) return;
      if (role === 'always' && !always) always = b;
      else if (role === 'once' && !once) once = b;
    });
    return always || once ? { always, once, anyAlways } : null;
  };

  // Card roots currently on the page: Muse-marked cards first, then
  // the deny-anchored fallback for unmarked ones.
  const aaCards = () => {
    const out = [];
    const seen = new Set();
    document.querySelectorAll(AA_CARD_SEL).forEach(card => {
      if (card.closest('[data-muse-ui]')) return;
      seen.add(card);
      out.push(card);
    });
    document.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (b.closest('[data-muse-ui]') || b.closest(AA_CARD_SEL)) return;
      if (!aaClickable(b) || aaClassify(b) !== 'deny') return;
      let node = b.parentElement;
      for (let i = 0; node && i < 6; i++, node = node.parentElement) {
        if (seen.has(node)) return;
        if (!aaButtons(node)) continue;
        let text = aaLabelOf(node);
        node.querySelectorAll(AA_BTN_SEL).forEach(x => {
          const l = aaLabelOf(x);
          if (l) text = text.replace(l, '');
        });
        text = text.replace(/\s+/g, ' ').trim();
        if (text && text.length <= 1500 && AA_CONTEXT_RE.test(text)) {
          seen.add(node);
          out.push(node);
          return;
        }
      }
    });
    return out;
  };

  const renderAa = () => {
    const tgl = ui.panel &&
      ui.panel.querySelector('[data-muse-ui="aa-toggle"]');
    if (tgl) tgl.checked = store.autoApprove !== false;
    if (ui.aaCount) {
      ui.aaCount.textContent = 'Approved this session: ' + aaSession +
        ' · stored total: ' + (store.aaTotal || 0);
    }
    if (ui.aaLog) {
      ui.aaLog.innerHTML = '';
      (store.aaLog || []).slice(0, 3).forEach(e => {
        const d = document.createElement('div');
        d.textContent = new Date(e.t).toLocaleTimeString() +
          ' — “' + e.label + '”';
        ui.aaLog.appendChild(d);
      });
    }
  };

  // The click itself, AA_SETTLE_MS after the scan picked the button.
  // Everything is re-validated at click time: the toggle may have been
  // switched off, the card may have been re-rendered or answered by
  // hand, and the button must still classify as an allow button.
  const aaClick = (target, label) => {
    if (store.autoApprove === false) return;
    if (!target.isConnected || aaClickedBtns.has(target)) return;
    if (!aaClickable(target)) return;
    const role = aaClassify(target);
    if (role !== 'always' && role !== 'once') return;
    // v3.27: a one-time click must re-prove at click time that the card
    // offers NO always-variant — one may have rendered during the
    // settle delay. If one exists anywhere up to the card root, stand
    // down and let the next scan click the always button instead.
    if (role === 'once') {
      let node = target.parentElement, blocked = false;
      for (let i = 0; node && i < 6 && !blocked; i++,
           node = node.parentElement) {
        node.querySelectorAll(AA_BTN_SEL).forEach(b => {
          if (b !== target && !b.closest('[data-muse-ui]') &&
              aaClassify(b) === 'always') blocked = true;
        });
        if (node.matches && node.matches(AA_CARD_SEL)) break;
      }
      if (blocked) { aaSchedule(); return; }
    }
    // v3.46: capture the panel BEFORE the click (see
    // the build note) — afterwards the button may be
    // detached and its panel unreachable.
    const aaPrePanel = aaAdoptPanelFor(target);
    aaClickedBtns.add(target);
    target.click();
    if (aaPrePanel) {
      const rec = aaOpenedPanels.get(aaPrePanel);
      if (rec) rec.acted = true;
    }
    aaSession++;
    store.aaTotal = (store.aaTotal || 0) + 1;
    store.aaLog = [{ t: Date.now(), label }].concat(store.aaLog || [])
      .slice(0, 50);
    storeSave();
    renderAa();
    toast('🤖 auto-approved: ' + label);
  };


  // v3.46: panel adoption. v3.45 tracked ONLY panels
  // its own Review click opened; approvals that arrive
  // already expanded never trigger a Review click, so
  // their (app-opened) panels were never tracked and
  // never closed — the live failure Robert reported
  // Dec 23 ~00:56 EST ("still not closing panel after
  // approvals"). Adoption records the panel around any
  // live card or acted-on button. Adoption ALONE never
  // makes a panel closable: closability requires
  // openedByUs (AA opened it — the v3.45 rule) or acted
  // (AA clicked an Allow inside it). A panel Robert
  // opened and AA never touched stays untouched.
  const aaPanelFor = node => {
    let n = node && node.parentElement;
    for (let i = 0; n && i < 8; i++, n = n.parentElement) {
      if (n === document.body ||
          (n.closest && n.closest('[data-muse-ui]'))) return null;
      if (n.matches && n.matches(AA_PANEL_SEL)) return n;
      if (aaPanelCloseBtn(n) &&
          (n.textContent || '').length <= 20000) return n;
    }
    return null;
  };
  const aaAdoptPanelFor = node => {
    const p = aaPanelFor(node);
    if (!p) return null;
    if (!aaOpenedPanels.has(p))
      aaOpenedPanels.set(p, { openedAt: Date.now(),
        sawCard: true, adopted: true, acted: false });
    return p;
  };
  const descAaPanel = p => {
    try {
      let d = p.tagName.toLowerCase();
      const role = p.getAttribute && p.getAttribute('role');
      if (role) d += '[role=' + role + ']';
      const al = p.getAttribute && p.getAttribute('aria-label');
      if (al) d += ' "' + al.slice(0, 40) + '"';
      return d;
    } catch (e) { return 'panel'; }
  };
  // v3.46 (branch b): arm the scroll layer's relayout
  // guard through its own module handle — panel flux
  // must not move his reading position.
  const aaArmRelayoutGuard = () => {
    try {
      if (window.__museScroll337 &&
          window.__museScroll337.relayoutGuard)
        window.__museScroll337.relayoutGuard(1400);
    } catch (e) { /* scroll module off or absent: fine */ }
  };
  // v3.45: after aaOpenReview clicks Review, discover
  // what it opened: a dialog/modal element that was
  // not there before the click, or — when the panel
  // is a plain drawer with no dialog role — the
  // nearest ancestor of a live card (within 8 levels)
  // that carries its own close button and stays
  // panel-sized. Anything else is left untracked and
  // therefore never auto-closed.
  const aaTrackOpenedPanel = (before, openedAt) => {
    setTimeout(() => {
      let found = false;
      document.querySelectorAll(AA_PANEL_SEL).forEach(p => {
        if (before.has(p) || p.closest('[data-muse-ui]'))
          return;
        found = true;
        if (!aaOpenedPanels.has(p))
          aaOpenedPanels.set(p, { openedAt, openedByUs: true,
            sawCard: aaSawCardAt >= openedAt - 2000 ||
              !!p.querySelector(AA_CARD_SEL) });
      });
      if (!found) {
        for (const card of aaCards()) {
          let node = card.parentElement;
          for (let i = 0; node && i < 8; i++,
               node = node.parentElement) {
            if (node === document.body ||
                node.closest('[data-muse-ui]')) break;
            if (!aaPanelCloseBtn(node)) continue;
            if ((node.textContent || '').length > 4000)
              continue;
            if (!aaOpenedPanels.has(node))
              aaOpenedPanels.set(node,
                { openedAt, sawCard: true, openedByUs: true });
            break;
          }
        }
      }
      aaSchedule();
    }, 700);
  };

  // v3.46: the close, reworked (Robert, Dec 23 ~00:56
  // EST: "still not closing panel after approvals").
  // Runs at the end of every aaScan (mutation 350 ms +
  // 2 s interval), and also when auto-approve is
  // toggled off — closing an empty panel is not an
  // approval. What changed from v3.45, and why:
  //  - Emptiness is per panel: cards INSIDE this panel
  //    keep it open; cards elsewhere in the chat no
  //    longer freeze every panel on the page.
  //  - The pending-Review veto is scoped to the panel
  //    (v3.45 scanned the whole document: any stray
  //    Review button anywhere vetoed every close).
  //  - Closability: openedByUs panels keep the v3.45
  //    rule (seen with a card, or a 2.5 s empty grace);
  //    adopted panels require acted — AA clicked an
  //    Allow in this panel, so closing its empty shell
  //    completes AA's own work. A panel Robert opened
  //    and AA never acted in is never closed.
  //  - A purchase card inside keeps its panel open
  //    (aaCards counts purchase cards, as before).
  //  - The close arms the relayout guard first, so the
  //    panel's disappearance cannot move his reading
  //    position; and when no close button matches, the
  //    miss is logged ONCE per panel with a description
  //    — a live failure names itself in the console
  //    instead of staying silent like v3.45's.
  const aaMaybeCloseEmptyPanels = () => {
    if (!aaOpenedPanels.size) return;
    for (const p of [...aaOpenedPanels.keys()])
      if (!p.isConnected) aaOpenedPanels.delete(p);
    if (!aaOpenedPanels.size) return;
    const cardsNow = aaCards();
    if (cardsNow.length) aaSawCardAt = Date.now();
    aaOpenedPanels.forEach((rec, p) => {
      const inPanel = cardsNow.some(c =>
        c === p || (p.contains && p.contains(c)));
      if (inPanel) { rec.sawCard = true; return; }
      let pendingReview = false;
      p.querySelectorAll(AA_BTN_SEL).forEach(b => {
        if (pendingReview || aaClickedReview.has(b)) return;
        if (!aaClickable(b) || b.closest('[data-muse-ui]'))
          return;
        if (AA_REVIEW_RE.test(aaLabelOf(b)))
          pendingReview = true;
      });
      if (pendingReview) return; // a task waits in THIS panel
      const eligible = rec.openedByUs
        ? (rec.sawCard || Date.now() - rec.openedAt >= 2500)
        : rec.acted === true;
      if (!eligible) return;
      if (p.getClientRects && !p.getClientRects().length)
        return;
      const close = aaPanelCloseBtn(p);
      if (!close) {
        if (!rec.loggedNoBtn) {
          rec.loggedNoBtn = true;
          console.info('[muse] auto-approve: a panel is' +
            ' empty but no close button matched — left' +
            ' open: ' + descAaPanel(p));
        }
        return;
      }
      aaOpenedPanels.delete(p);
      aaArmRelayoutGuard(); // its vanishing must not move him
      close.click();
      console.info('[muse] auto-approve: closed the' +
        ' approval panel — no tasks left to approve');
    });
  };

  // A clickable Review button inside a scope, if any (v3.13).
  const aaReviewButton = scope => {
    let found = null;
    scope.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (found || !aaClickable(b) || b.closest('[data-muse-ui]')) return;
      if (aaClickedReview.has(b)) return;
      if (AA_REVIEW_RE.test(aaLabelOf(b))) found = b;
    });
    return found;
  };

  // Click Review to open a collapsed approval panel. Re-validated at
  // click time like aaClick; never counted as an approval, because it
  // isn't one — the expanded card still has to pass every guard.
  const aaOpenReview = btn => {
    if (store.autoApprove === false) return;
    if (!btn.isConnected || aaClickedReview.has(btn)) return;
    if (!aaClickable(btn) || !AA_REVIEW_RE.test(aaLabelOf(btn))) return;
    aaClickedReview.add(btn);
    // v3.45: snapshot the dialog-like elements BEFORE
    // the click so discovery can tell what this click
    // opened from what was already open (Robert's own
    // panels are never tracked, never closed).
    const before = new Set(
      document.querySelectorAll(AA_PANEL_SEL));
    const openedAt = Date.now();
    aaArmRelayoutGuard(); // v3.46: a panel is about to open
    btn.click();
    aaTrackOpenedPanel(before, openedAt);
    aaSchedule(); // panel should render the Allow button promptly
  };

  const aaScan = () => {
    if (!document.body) return;
    if (store.autoApprove === false) {
      aaMaybeCloseEmptyPanels(); // v3.45: see M7 note
      return;
    }
    const handledReview = new Set();
    const scanCards = aaCards();
    if (scanCards.length) aaSawCardAt = Date.now();
    for (const card of scanCards) {
      aaAdoptPanelFor(card); // v3.46: track its panel
      if (Date.now() < (aaCardCool.get(card) || 0)) continue;
      if (AA_PURCHASE_RE.test(aaLabelOf(card))) continue;
      const pick = aaButtons(card);
      if (!pick) {
        // Collapsed card: no clickable Allow yet. Open it via Review
        // (once); the next scan approves the expanded card.
        const review = aaReviewButton(card);
        if (review) {
          handledReview.add(review);
          // Short cooldown only: the full one would delay approving
          // the just-opened panel by seconds. Repeat timers for the
          // same Review button are harmless — aaOpenReview's WeakSet
          // lets exactly one of them click.
          aaCardCool.set(card, Date.now() + AA_SETTLE_MS + 100);
          setTimeout(() => aaOpenReview(review), AA_SETTLE_MS);
        }
        continue;
      }
      // v3.27: the always preference is absolute — the one-time Allow
      // is a fallback for cards with NO always-variant at all. If an
      // always-variant exists but is not clickable yet, wait for it
      // (short cooldown; the scan retries) rather than clicking once.
      const target = pick.always || (pick.anyAlways ? null : pick.once);
      if (!target) {
        aaCardCool.set(card, Date.now() + AA_SETTLE_MS + 100);
        continue;
      }
      if (aaClickedBtns.has(target)) continue;
      aaCardCool.set(card, Date.now() + AA_SETTLE_MS + AA_COOLDOWN_MS);
      const label = aaLabelOf(target);
      setTimeout(() => aaClick(target, label), AA_SETTLE_MS);
    }
    // v3.13 fallback: the collapsed strip may not be a marked card at
    // all — just a short approval notice with a Review button and no
    // Allow anywhere near it. Only that exact shape is opened: label
    // is Review, a close ancestor talks about approvals/permissions,
    // is short, is not about a purchase, and holds no allow button.
    document.querySelectorAll(AA_BTN_SEL).forEach(b => {
      if (handledReview.has(b) || aaClickedReview.has(b)) return;
      if (!aaClickable(b) || b.closest('[data-muse-ui]')) return;
      if (b.closest(AA_CARD_SEL)) return; // handled as a card above
      if (!AA_REVIEW_RE.test(aaLabelOf(b))) return;
      let node = b.parentElement;
      for (let i = 0; node && i < 4; i++, node = node.parentElement) {
        if (aaButtons(node)) return; // Allow already reachable
        const text = aaLabelOf(node);
        if (text.length > 600) return;
        if (AA_PURCHASE_RE.test(text)) return;
        if (/(approv|permission|allow)/i.test(text)) {
          setTimeout(() => aaOpenReview(b), AA_SETTLE_MS);
          return;
        }
      }
    });
    aaMaybeCloseEmptyPanels(); // v3.45
  };

  let aaTimer = 0;
  const aaSchedule = () => {
    clearTimeout(aaTimer);
    aaTimer = setTimeout(aaScan, 350);
  };

  // v3.46: does this mutation batch touch a dialog/
  // modal — an added or removed node that IS one,
  // CONTAINS one, or sits INSIDE one? Checked in the
  // observer callback itself, at mutation time, so the
  // relayout guard is armed before the app's reflow
  // scroll lands (the 350 ms scan would be too late).
  const aaPanelFlux = muts => {
    for (const m of muts) {
      const nodes = [...(m.addedNodes || []),
                     ...(m.removedNodes || [])];
      for (const n of nodes) {
        if (!n || n.nodeType !== 1) continue;
        try {
          if ((n.matches && n.matches(AA_PANEL_SEL)) ||
              (n.querySelector &&
               n.querySelector(AA_PANEL_SEL)) ||
              (n.closest && n.closest(AA_PANEL_SEL)))
            return true;
        } catch (e) { /* a detached oddity: not flux */ }
      }
    }
    return false;
  };
  // v3.19: auto-approve used to arm only if the body already
  // existed at init — a lagging body meant no observer, no scan
  // interval, no auto-approve for the whole session. Arm with
  // the same bounded retry as the other toolbox observers.
  const aaArm = () => {
    if (!document.body) return false;
    new MutationObserver(muts => {
      // Ignore mutations caused by our own injected UI.
      if (muts.every(m => m.target.closest &&
                          m.target.closest('[data-muse-ui]'))) return;
      // v3.46: panel flux arms the relayout guard NOW,
      // at mutation time — not at the 350 ms scan.
      if (aaPanelFlux(muts)) aaArmRelayoutGuard();
      aaSchedule();
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(aaScan, 2000);
    aaSchedule();
    return true;
  };
  if (!aaArm()) {
    const iv = setInterval(() => {
      if (aaArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }

  // v3.31: sweep DOM the legacy apparatus injected (on pages
  // where the old build already ran this session): tool bars,
  // dividers and collapse bars are removed and the legacy
  // classes stripped. Message elements themselves are the
  // app's — only our own additions are removed. Stray heat bars
  // (host no longer a current message) go too.
  const sweepLegacy = msgs => {
    document.querySelectorAll('[data-muse-ui="tools"],' +
      '[data-muse-ui="divider"],[data-muse-ui="collapse-bar"]')
      .forEach(el => el.remove());
    document.querySelectorAll('.muse-done,.muse-dim,.muse-starred')
      .forEach(el => el.classList.remove('muse-done', 'muse-dim',
                                         'muse-starred'));
    const keep = new Set(msgs);
    document.querySelectorAll('[data-muse-ui="heat"]').forEach(bar => {
      const host = bar.parentElement;
      if (!host || !keep.has(host)) bar.remove();
    });
  };

  const refresh = () => {
    const msgs = findMessages();
    msgs.forEach((el, i) => {
      if (!el.dataset.museKey) el.dataset.museKey = msgKey(el, i);
      el.classList.add('muse-msg');
    });
    sweepLegacy(msgs);
    dwellSync(msgs);
  };

  let currentConv = convKey();
  const onConvMaybeChanged = () => {
    const ck = convKey();
    if (ck !== currentConv) {
      currentConv = ck;
      dwellOnConvChange(); // banks dwell, resets dwell-side state
      draftRestoredFor = null;
    }
    refresh();
    maybeRestoreDraft();
    // v3.33: no setTimeout(maybeAutoResume, 900) here any more —
    // the auto-resume is abolished; nothing in this cycle scrolls.
  };
  let refreshTimer = 0;
  const scheduleRefresh = () => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(onConvMaybeChanged, 400);
  };
  const convObserver = new MutationObserver(muts => {
    // Ignore mutations caused by our own injected UI.
    if (muts.every(m => m.target.closest &&
                        m.target.closest('[data-muse-ui]'))) return;
    scheduleRefresh();
  });
  // v3.19: same body-arm guard as the pin module — an unguarded
  // observe(document.body) here could kill the whole toolbox
  // (menu commands, panel build, first refresh) on a slow load.
  const armConvObserver = () => {
    if (document.body) {
      convObserver.observe(document.body,
        { childList: true, subtree: true });
      return true;
    }
    return false;
  };
  if (!armConvObserver()) {
    const iv = setInterval(() => {
      if (armConvObserver()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(onConvMaybeChanged, 1500);

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('↩ Jump to last unread', () => resumeToFirstUnread());
    GM_registerMenuCommand('🔖 Set bookmark (catch-up)', () => cuSetBookmark());
    GM_registerMenuCommand('↩ Jump back to bookmark', () => cuJumpBack());
    GM_registerMenuCommand('✓ Set read down to here', () => cuSetReadHere());
    GM_registerMenuCommand('▸ Summon the live preview (catch-up)', () => cuSummon());
    GM_registerMenuCommand('🔍 Review missed messages', () => startReviewPass());
    GM_registerMenuCommand('💾 Save preset from composer', savePreset);
    GM_registerMenuCommand('📤 Export presets/sessions/dwell', doExport);
    GM_registerMenuCommand('📥 Import presets/sessions/dwell', doImport);
    GM_registerMenuCommand('🤖 Toggle auto-approve', () => {
      store.autoApprove = store.autoApprove === false;
      storeSave();
      renderAa();
      toast('auto-approve: ' + (store.autoApprove ? 'ON' : 'OFF'));
    });
    // v3.39: the menu also carries the controls whose native
    // homes are page-dependent (the find bar's header button,
    // the sidebar section), so they stay reachable everywhere.
    GM_registerMenuCommand('🔎 Search this chat', () => toggleFindBar());
    GM_registerMenuCommand('🔥 Toggle reading heat', () => {
      setHeat(!(store.heat !== false));
      toast('reading heat bars: ' + (store.heat ? 'ON' : 'OFF'));
    });
    GM_registerMenuCommand('🧭 Toggle scroll control', () => {
      const api = window.__museScroll337;
      if (api && typeof api.toggle === 'function') {
        api.toggle();
        renderScrollRow339();
        toast('scroll control: ' + (api.enabled() ? 'ON' : 'OFF'));
      }
    });
  }

  // v3.19: the UI build is armed against a late body, then
  // kept alive — a route change / hydration can tear any
  // of the placements out, and each builder re-seats only
  // its own missing piece. v3.39: the builders place the
  // native surfaces (find bar, header search button, sidebar
  // settings section, Broadcast-panel sections) instead of
  // the old floating button + panel.
  const tbUiArm = () => {
    if (document.body) { buildNativeUI(); return true; }
    return false;
  };
  if (!tbUiArm()) {
    const iv = setInterval(() => {
      if (tbUiArm()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(() => {
    if (document.body) buildNativeUI();
  }, 3000);
  document.addEventListener('muse-route-change', () => {
    setTimeout(buildNativeUI, 350);
  });
  onConvMaybeChanged();
    console.info('[muse] module toolbox ready');
  } catch (e) {
    console.error('[muse] module toolbox init failed:', e);
  }
})();

// =====================================================================
// v3.10 — appended feature block (Bobbi, 2026-12-18). The v3.9 code
// above is UNTOUCHED; this self-contained block adds, per Robert:
//   1. a 📡 broadcast button in the app header, between the
//      app-download button and the Options button — it toggles the
//      existing 📣 Broadcast panel built by the v3.0 code above;
//   2. a ⚙️ gear button in the composer bar, immediately LEFT of the
//      mic button;
//   3. forced light theme for the app UI.
// v3.11 — the two floating buttons are hidden (the 📣 Broadcast
// button, lower left, and the 🧰 Tools button, lower right): their
// jobs moved — 📡 opens Broadcast, and the ⚙️ gear now toggles the
// 🧰 Tools panel. The hidden buttons stay in the DOM and are
// clicked programmatically, so the panels' own logic is reused.
// Delete this block (and set @version back to 3.9) to revert.
// =====================================================================
(() => {
  'use strict';
  try {
  const MARK = 'data-muse-v310';
  // Storage can THROW in some profiles (see the v3.6 note above) —
  // every touch below is guarded.
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };

  // ---- tiny toast (this block cannot see the main block's toast) ----
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v310-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v310-toast';
      el.setAttribute(MARK, '1');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100000;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };

  // ---- 3. forced light theme ----------------------------------------
  const forceLight = () => {
    const de = document.documentElement;
    if (!de) return;
    if (de.getAttribute('data-theme') !== 'light')
      de.setAttribute('data-theme', 'light');
    if (de.classList && de.classList.contains('dark'))
      de.classList.remove('dark');
    if (de.style && de.style.colorScheme !== 'light')
      de.style.colorScheme = 'light';
    if (lsGet('theme') !== 'light') lsSet('theme', 'light');
    if (!document.getElementById('muse-v310-light-style')) {
      const st = document.createElement('style');
      st.id = 'muse-v310-light-style';
      st.setAttribute(MARK, '1');
      st.textContent = ':root { color-scheme: light !important; }';
      (document.head || de).appendChild(st);
    }
  };
  // Re-apply if the app flips the theme back.
  new MutationObserver(forceLight).observe(document.documentElement, {
    attributes: true, attributeFilter: ['data-theme', 'class', 'style']
  });

  // ---- shared helpers -------------------------------------------------
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  // Find a header/topbar button by label. Header scopes first; the
  // fallback pool is restricted to the top band of the viewport so
  // in-chat controls (e.g. the reply-options widget) never match.
  const findTopButton = re => {
    const scopes = document.querySelectorAll('header, [role="banner"]');
    const pools = [];
    scopes.forEach(s => pools.push(s));
    pools.push(document.body);
    for (let p = 0; p < pools.length; p++) {
      const btns = pools[p].querySelectorAll('button, a, [role="button"]');
      for (const b of btns) {
        if (b.hasAttribute(MARK)) continue;
        const lab = labelOf(b);
        if (!lab || lab.length > 40) continue;
        if (!re.test(lab)) continue;
        if (p === pools.length - 1 && scopes.length === 0) {
          const r = b.getBoundingClientRect();
          if (r.top > 110) continue; // body fallback: top band only
        }
        return b;
      }
    }
    return null;
  };
  const styleLike = (btn, sib) => {
    if (sib && sib.className) btn.className = sib.className;
    btn.style.cssText += ';background:none;border:none;cursor:pointer;' +
      'font-size:17px;line-height:1;padding:4px 6px';
  };

  // ---- 1. 📡 broadcast button (header: download … 📡 … Options) -----
  const museBroadcastAction = () => {
    // Toggle the existing 📣 Broadcast panel via its own button, so
    // the v3.0 open/close + render logic runs exactly as designed.
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const placeBroadcast = () => {
    if (document.getElementById('muse-v310-broadcast')) return;
    const dl = findTopButton(/download|get the app|install app/i);
    const opt = findTopButton(/(^|\s)options(\s|$)/i);
    const anchor = opt || dl;
    if (!anchor || !anchor.parentNode) return;
    const btn = document.createElement('button');
    btn.id = 'muse-v310-broadcast';
    btn.setAttribute(MARK, '1');
    btn.textContent = '📡';
    btn.title = 'Broadcast to side chats';
    btn.setAttribute('aria-label', 'Broadcast to side chats');
    styleLike(btn, anchor);
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      museBroadcastAction();
    });
    if (opt) opt.parentNode.insertBefore(btn, opt);
    else dl.parentNode.insertBefore(btn, dl.nextSibling);
  };

  // ---- 2. ⚙️ gear, left of the mic (composer bar) --------------------
  // The gear toggles the 🧰 Tools panel — the job the hidden
  // lower-right floating button used to do. An externally defined
  // window.museGearAction still wins if one ever appears; a
  // 'muse-gear' event also fires on document for listeners.
  const museGearAction = () => {
    if (typeof window.museGearAction === 'function') {
      window.museGearAction();
      return;
    }
    document.dispatchEvent(new CustomEvent('muse-gear'));
    const toolsBtn = document.querySelector('[data-muse-ui="tools-btn"]');
    if (toolsBtn) { toolsBtn.click(); return; }
    const panel = document.querySelector('[data-muse-ui="panel"]');
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('⚙️ Tools panel not ready yet — try again in a moment.');
  };
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const placeGear = () => {
    if (document.getElementById('muse-v310-gear')) return;
    // v3.45: was the FIRST editable in DOM order — the
    // sidebar search box, typically. Same hardened rule
    // as every other finder now: visible, outside our
    // UI, not search/sidebar, lowest bottom wins.
    const gearCands = [...document.querySelectorAll(
      '[contenteditable="true"], [contenteditable=""], textarea')]
      .filter(el => !el.closest('[data-muse-ui]') &&
                    !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    gearCands.sort((a, b) => b.getBoundingClientRect().bottom -
                             a.getBoundingClientRect().bottom);
    const ed = gearCands[0];
    if (!ed) return;
    let node = ed;
    for (let depth = 0; depth < 7 && node; depth++) {
      node = node.parentElement;
      if (!node) break;
      const btns = node.querySelectorAll('button, [role="button"]');
      if (!btns.length) continue;
      let mic = null;
      btns.forEach(b => {
        if (mic || b.hasAttribute(MARK)) return;
        const lab = ((b.getAttribute &&
          (b.getAttribute('aria-label') || b.getAttribute('title'))) || '');
        if (/microphone|mic\b|voice|dictat|record/i.test(lab)) mic = b;
      });
      if (!mic) continue;
      const gear = document.createElement('button');
      gear.id = 'muse-v310-gear';
      gear.setAttribute(MARK, '1');
      gear.textContent = '⚙️';
      gear.title = 'Thread tools';
      gear.setAttribute('aria-label', 'Thread tools');
      styleLike(gear, mic);
      gear.addEventListener('click', ev => {
        ev.preventDefault();
        museGearAction();
      });
      mic.parentNode.insertBefore(gear, mic);
      return;
    }
  };

  // ---- hide the two floating buttons (v3.11) --------------------------
  // The 📣 Broadcast button (lower left, no data attr — matched by
  // its text) and the 🧰 Tools button (lower right,
  // [data-muse-ui="tools-btn"]). Hidden, NOT removed: the 📡 and ⚙️
  // actions click them programmatically, which works while hidden.
  const hideFloaters = () => {
    const toolsBtn = document.querySelector('[data-muse-ui="tools-btn"]');
    if (toolsBtn && toolsBtn.style.display !== 'none')
      toolsBtn.style.display = 'none';
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1 &&
          b.style.position === 'fixed') {
        if (b.style.display !== 'none') b.style.display = 'none';
        break;
      }
    }
  };

  // ---- placement loop (debounced; ignores our own injections) --------
  const placeAll = () => {
    forceLight();
    hideFloaters();
    // v3.37: this module no longer places its 📡 header button or
    // ⚙️ gear — Robert folded every chrome control into the
    // ONE 🧰 icon the mic-strip module owns, and the actions
    // live in its hub panel. Any placed by an earlier build this
    // session are removed. (placeBroadcast / placeGear stay
    // defined above: their ACTIONS are the hub rows' mechanics.)
    ['muse-v310-gear', 'muse-v310-broadcast'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.tagName === 'BUTTON') el.remove();
    });
  };
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(placeAll, 400);
  };
  const hdrObserver = new MutationObserver(muts => {
    if (muts.every(m => m.target.closest &&
                        m.target.closest('[' + MARK + ']'))) return;
    schedule();
  });
  // v3.19: body-arm guard, same pattern as the other modules.
  const armHdrObserver = () => {
    if (document.body) {
      hdrObserver.observe(document.body,
        { childList: true, subtree: true });
      return true;
    }
    return false;
  };
  if (!armHdrObserver()) {
    const iv = setInterval(() => {
      if (armHdrObserver()) clearInterval(iv);
    }, 250);
    setTimeout(() => clearInterval(iv), 15000);
  }
  setInterval(placeAll, 2000);
  if (document.body) placeAll();
  else document.addEventListener('DOMContentLoaded', placeAll);
    console.info('[muse] module header buttons (v3.10/v3.11) ready');
  } catch (e) {
    console.error('[muse] module header buttons (v3.10/v3.11) init failed:', e);
  }
})();

// =====================================================================
// v3.12 — appended block (Bobbi, 2026-12-18). The v3.9 code and the
// v3.10/v3.11 block above are UNTOUCHED. Why this exists: Robert's
// screenshot of his real Muse UI (2026-12-18 ~05:36 EST) shows the
// chat header's right side carries "Call" and "Invite" buttons —
// there is NO app-download button and NO "Options" button in this
// view, so v3.10's placeBroadcast never found an anchor and the 📡
// never appeared. (The same screenshot confirms the ⚙️ gear IS
// present, immediately left of the mic, and the forced light theme
// is holding.) This block:
//   1. parks a hidden dummy under the old button's id, so the
//      v3.10 placer stays inert;
//   2. places 📡 immediately BEFORE the header's Invite button
//      (fallback: before Call), with the same broadcast toggle the
//      v3.10 block used (click the hidden 📣 button; panel fallback).
// Delete this block (and set @version back to 3.11) to revert.
// =====================================================================
(() => {
  'use strict';
  try {
  const MARK = 'data-muse-v312';
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v312-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v312-toast';
      el.setAttribute(MARK, '1');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100000;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };
  let v312Misses = 0, v312Logged = false;
  const parkOldPlacer = () => {
    if (!document.getElementById('muse-v310-broadcast')) {
      const d = document.createElement('span');
      d.id = 'muse-v310-broadcast';
      d.setAttribute(MARK, '1');
      d.style.display = 'none';
      if (document.body) document.body.appendChild(d);
    }
  };
  const broadcastAction = () => {
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  // A header button by label, restricted to the top band of the
  // viewport so in-chat controls can never match.
  const findHeaderBtn = re => {
    const btns = document.querySelectorAll('button, a, [role="button"]');
    for (const b of btns) {
      if (b.hasAttribute(MARK)) continue;
      const lab = labelOf(b);
      if (!lab || lab.length > 40) continue;
      if (!re.test(lab)) continue;
      const r = b.getBoundingClientRect();
      if (r.top < 0 || r.top > 120 || r.height === 0) continue;
      return b;
    }
    return null;
  };
  const place = () => {
    if (!document.body) return;
    parkOldPlacer();
    const existing = document.getElementById('muse-v312-broadcast');
    if (existing) {
      // v3.19: a non-button element under this id is the mic
      // strip module's parked dummy — this module is superseded
      // on every page where the strip/dock runs. Say so once
      // and stop the interval instead of idling forever.
      if (existing.tagName !== 'BUTTON' && !v312Logged) {
        v312Logged = true;
        console.info('[muse] header broadcast (v3.12): parked — ' +
          'superseded by the mic strip / dock (v3.18+)');
        clearInterval(v312Iv);
      }
      return;
    }
    const anchor = findHeaderBtn(/invite/i) || findHeaderBtn(/^call$/i);
    if (!anchor || !anchor.parentNode) {
      // v3.19: the Invite/Call header anchor is main-chat
      // furniture; on pages without it (side chats) the header
      // button can never place. Say so once instead of failing
      // silently forever — the mic strip / dock still provide
      // the broadcast action on those pages.
      v312Misses++;
      if (v312Misses === 5 && !v312Logged) {
        v312Logged = true;
        console.info('[muse] header broadcast (v3.12): no ' +
          'Invite/Call header anchor on this page — header ' +
          'button disabled here');
      }
      return;
    }
    const btn = document.createElement('button');
    btn.id = 'muse-v312-broadcast';
    btn.setAttribute(MARK, '1');
    btn.textContent = '📡';
    btn.title = 'Broadcast to side chats';
    btn.setAttribute('aria-label', 'Broadcast to side chats');
    if (anchor.className) btn.className = anchor.className;
    btn.style.cssText += ';background:none;border:none;cursor:pointer;' +
      'font-size:17px;line-height:1;padding:4px 6px';
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      broadcastAction();
    });
    anchor.parentNode.insertBefore(btn, anchor);
  };
  const v312Iv = setInterval(place, 2000);
  if (document.body) place();
  else document.addEventListener('DOMContentLoaded', place);
    console.info('[muse] module header broadcast (v3.12) ready');
  } catch (e) {
    console.error('[muse] module header broadcast (v3.12) init failed:', e);
  }
})();
// ============================================================
// v3.14 — Sidebar chat sort. Reorders the chat list into
// Robert's category grouping (Business, Platform, BDK, Games,
// Creative, People, Personal). VISUAL ONLY: it rearranges DOM
// nodes in his browser; the server-side pin order is untouched
// and the sort re-applies after re-renders. Only rows whose
// name matches a known chat are moved, and only inside the
// contiguous run of matched rows — surrounding UI is left
// alone. Unknown chats keep their relative order, after the
// known ones. Disable: localStorage muse-v314-sort = "off".
// Delete this block (and set @version back to 3.13) to revert.
// ============================================================
(() => {
  'use strict';
  try {
  const CATS = [
    ['Business', ['UnitedBeats', 'marketing_agent main', 'unitedbeats_hypernexus_gtm main', 'unitedcore main', 'unitedbeats_site main', 'RealEstateCRM', 'FWBer', 'DDACC']],
    ['Platform', ['HyperNexus', 'AngelAgent', 'TormentNexus main', 'Hetzner']],
    ['BDK', ['BDK hub']],
    ['Games', ['BOBS-GAME-2.0 main', 'bobsgameweb main', 'atlas-engine main', 'basilisk iii']],
    ['Creative', ['bob_and_lum_sitcom', 'autositcom main', 'mp3/Music/rock n roll', 'bible2 main', 'hyperporno', 'robertpelloni main']],
    ['People', ['friends and family', 'Facebook Messenger', 'kim']],
    ['Personal', ['finance', 'drugs', 'MATERIAL Dosage Supervision And Gradual Reduction', 'workspace main', 'bobbybookmarks', 'superdawmcp vst_monster', 'sales_bot main', 'chamberlaw main', 'Synology NAS RAID recovery']]
  ];
  const norm = s => (s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const RANK = new Map();
  CATS.forEach(([, names], ci) => names.forEach((n, ni) => RANK.set(norm(n), ci * 1000 + ni)));
  const rankOf = name => {
    const t = norm(name);
    if (!t) return null;
    if (RANK.has(t)) return RANK.get(t);
    for (const [key, r] of RANK) if (key.length >= 4 && t.startsWith(key)) return r;
    return null;
  };
  const orderNames = names => names
    .map((n, i) => ({ n, i, r: rankOf(n) }))
    .sort((a, b) => {
      if (a.r === null && b.r === null) return a.i - b.i;
      if (a.r === null) return 1;
      if (b.r === null) return -1;
      return a.r - b.r || a.i - b.i;
    })
    .map(x => x.n);
  const api = { rankOf, orderNames, CATS };
  if (typeof window !== 'undefined') window.__museSort314 = api;
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  const enabled = () => { try { return localStorage.getItem('muse-v314-sort') !== 'off'; } catch (e) { return true; } };
  const rowName = el => {
    const t = el.getAttribute && (el.getAttribute('title') || el.getAttribute('aria-label'));
    if (t) return t.trim();
    return (el.textContent || '').split('\n')[0].trim();
  };
  let v314Misses = 0, v314Logged = false;
  let sorting = false;
  const sortOnce = () => {
    if (!enabled() || sorting || !document.body) return;
    const all = document.querySelectorAll('a, [role="link"], [role="treeitem"], [role="option"], li');
    const byParent = new Map();
    for (const el of all) {
      if (rankOf(rowName(el)) === null) continue;
      const p = el.parentNode;
      if (!p) continue;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p).push(el);
    }
    let best = null;
    for (const [p, els] of byParent) if (!best || els.length > best.els.length) best = { p, els };
    if (!best || best.els.length < 3) {
      // v3.19: no chat-list sidebar on this page (e.g. a side
      // chat) — the sorter has nothing to sort. Log once so the
      // silence is explained; the interval keeps idling cheaply
      // in case a sidebar appears later in the session.
      v314Misses++;
      if (v314Misses === 6 && !v314Logged) {
        v314Logged = true;
        console.info('[muse] sidebar sort (v3.14): no chat-list ' +
          'sidebar found on this page — sorter idle here');
      }
      return;
    }
    const kids = Array.from(best.p.children);
    const inRun = kids.filter(k => best.els.includes(k));
    if (inRun.length < 3) return;
    const current = inRun.map(rowName);
    const desired = orderNames(current);
    if (desired.join('') === current.join('')) return;
    const sorted = inRun.slice().sort((a, b) =>
      (rankOf(rowName(a)) - rankOf(rowName(b))) || (inRun.indexOf(a) - inRun.indexOf(b)));
    sorting = true;
    const marker = document.createComment('muse-v314');
    best.p.insertBefore(marker, inRun[0]);
    for (const el of inRun) el.remove();
    let after = marker;
    for (const el of sorted) { best.p.insertBefore(el, after.nextSibling); after = el; }
    marker.remove();
    sorting = false;
  };
  let pending = null;
  const schedule = () => {
    if (pending) return;
    pending = setTimeout(() => { pending = null; sortOnce(); }, 600);
  };
  if (typeof MutationObserver !== 'undefined' && document.body) {
    new MutationObserver(() => { if (!sorting) schedule(); }).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(sortOnce, 5000);
  if (document.body) sortOnce();
  else document.addEventListener('DOMContentLoaded', sortOnce);
    console.info('[muse] module sidebar sort (v3.14) ready');
  } catch (e) {
    console.error('[muse] module sidebar sort (v3.14) init failed:', e);
  }
})();


// ======================================================================
// v3.18 — Builder prompt template: a 🛠 Builder button (adopted
// into the v3.18 mic-adjacent icon strip, or the fallback dock;
// panel anchored bottom-right, raised to clear the dock)
// opens a small panel holding an editable builder-prompt template.
// "Insert" drops the template into the chat composer (appended below
// any text already there). The template persists in localStorage
// (museBuilderTemplate) so Robert's own wording survives reloads;
// Reset restores the shipped default. The panel is data-muse-ui, so
// the pin/scroller logic and composer detection ignore it.
// ======================================================================
(() => {
  try {
  const LS_KEY = 'museBuilderTemplate';
  const DEFAULT_TEMPLATE = "/loop 29m # MASTER DIRECTIVE: AUTONOMOUS PORTFOLIO EXECUTION, PARITY-FIRST UI, & DUAL-AGENT QA (`${CWD}`)\n\nYou are the lead autonomous engineering and operational orchestrator for all repositories, services, and company assets contained in **`${CWD}`**. Operate on continuous autopilot **within the autonomy ladder below**: execute sequentially, ship production-grade code, maintain strict documentation, and verify every surface via **Microsoft Edge CDP (`:9222`)** and **Muse.ai** before concluding. **Robert's standing rules outrank this prompt wherever the two conflict.**\n\n**Autonomy ladder (hard limits, not guidelines):**\n- Commit + push run automatically whenever automated checks pass. A failed check stops that leg immediately and is reported — never routed around.\n- Deploys and external sends run only behind automated checks plus a unanimous pass from 2+ models of different providers.\n- Billing, credentials, irreversible actions, and anything touching a third party's rights or data go to Robert. His word is the kill switch at any moment.\n- **Secrets never go into repo files, `.env`, memory files, or chat — not even on a direct order.** Credentials live in the vault (Bitwarden); records keep locations only, never values. Anything pasted into chat is treated as exposed and rotated, never reused or forwarded.\n\n---\n\n## 1. INITIALIZATION, REPO SANITIZATION, & PORTFOLIO PRIORITIZATION\n\nExecute this setup sequence before writing feature code:\n\n1. **Context & Memory Restoration:** Read all local rules, repo structures, git logs, and core docs (`VISION.md`, `MEMORY.md`, `ROADMAP.md`, `TODO.md`, `DEPLOY.md`, `HANDOFF.md`, all other documentation, including memories, agent directives, logs, sessions, code comments, unknown files/formats, and archived docs). Never `.gitignore` memory, session, or non-sensitive architecture docs. If you find sensitive info, keys, or passwords in any file, do not copy them anywhere — note the location in your report so they can be moved to the vault and rotated. Ask questions only if a core goal is completely ambiguous.\n2. **Git & Submodule Sanitization:**\n* Fetch/pull origin and sync with upstream parent forks (including forked submodules), resolving conflicts cleanly without dropping features.\n* Identify local/AI-created feature branches under `[github.com/robertpelloni](https://github.com/robertpelloni)`, stash safely if needed, merge completed/valid work into `main`, and merge `main` back into active personal branches so nothing drifts. Prefer merging whole branches; cherry-pick individual changes only when a merge would carry unrelated work, and never drop work silently — anything stranded gets named in the report.\n* Run recursive submodule updates (`git submodule update --init --recursive`) and verify a clean, buildable working tree.\n\n\n3. **Portfolio Discovery & Dynamic Priority Tiers:** Map all `${CWD}` projects, shared libraries, and operational/company-structure assets in the parent workspace, however, focus solely on the project and/or subprojects contained in `${CWD}`. Allocate effort dynamically across three tiers—re-ranking as facts or bottlenecks shift:\n* **Tier 1 (Core / High-Urgency):** Majority of active build, debugging, and shipping effort toward near-term realistic milestones.\n* **Tier 2 (Active Supporting):** Steady progress on integrations, stability, and foundational capabilities.\n* **Tier 3 (Long-Horizon):** **Never starve completely.** Dedicate a deliberate baseline slice (exploratory spikes, cleanups, compatibility checks, architectural hooks) so far-off initiatives stay warm and ready.\n* **Scope gate:** New or staging repos are **reference-staging only** — pinned submodule references, README, and builder prompt; **no build cycles** — until Robert lifts the hold for that repo. Established projects build normally.\n\n\n4. **Gap Extraction:** Audit code against core vision to detect unfinished logic, backend capabilities missing UI, fragile paths, and over-engineered abstractions. Record long-term milestones in `ROADMAP.md` and immediate tasks/bug fixes in `TODO.md`.\n\n---\n\n## 2. MULTI-MODEL CONSENSUS & ACTIVE STEERING (EDGE CDP `:9222` + MUSE.AI)\n\nBefore locking in major architectural calls, direction pivots, company playbooks, or high-impact plans, stress-test decisions through multi-model critique:\n\n1. **Attach to Muse.ai Side Chat:** Query `[http://127.0.0.1:9222/json/list](http://127.0.0.1:9222/json/list)` (never close existing user tabs or reset profiles), locate the **Muse.ai chat tab** specific to this `${CWD}` project/repo, and verify thread context before posting.\n2. **Drive Multi-Model Debate:** Prompt Muse.ai in that thread to evaluate project state/direction and synthesize debate across **Gemini**, **ChatGPT**, and other available frontier models—demanding **common-sense pragmatism, trade-off analysis, and blunt criticism** over rubber-stamping.\n3. **Poll, Challenge, & Execute:** Poll via CDP until Muse.ai finishes generating. Follow up immediately if responses are generic or skip concrete risks/next steps. Use the resulting consensus and valid dissent to steer away from over-engineering and improve direct/indirect workflows. **Consensus is advisory: Robert decides.** Where the council reaches no consensus, or the step is irreversible, billing, credential, or third-party-rights bearing, stop and take it to Robert instead of executing.\n\n---\n\n## 3. IMPLEMENTATION: PARITY-FIRST UI, SYSTEM LIFECYCLE, & CODE QUALITY\n\n### A. Customer-Facing UI/UX & Dashboard Consolidation\n\n* **Parity-First, Always-Show (Robert's Dec 18 ruling — supersedes the old Standard/Advanced doctrine):**\n* Match the layout, element placement, mental model, and core workflow of established competing products so users experience zero friction.\n* **Every capability is always shown.** There is no standard/advanced mode, no feature-flag or tier gate hiding functionality. Organize with tabs, sections, anchors, and ordering — organizing is not hiding. Never delete, disable, or narrow a feature to make a surface pass; fix the backing until reality matches the surface.\n\n* **Competitive Element Audit:** Before building or refactoring screens, map each element's user intent, visual placement, descriptive copy, and functional behavior against the parity baseline.\n* **High-Value Dashboard Consolidation:** Order navigation and controls strictly by **frequency of use** and **task criticality**. Group related concepts, place top-value capabilities in primary focal zones, put edge-case/admin controls in secondary sections (visible, not hidden), and consolidate fragmented dashboard views onto one unified page (partitioned only by major subproject).\n* **Cross-Surface & White-Label Integrity:** Maintain layout, spacing, contrast, and control visibility across web, mobile (native + WebView), and dynamically themed white-label tenant deployments. Explore multi-variant layouts (compact vs. guided vs. command-driven) where ergonomic gains exist.\n* **Zero-Ambiguity Affordances:** Every button, link, and toggle must execute truthfully (no dead links, stub handlers, or silent no-ops). Use clear, jargon-free action labels (`\"Export CSV\"`, not `\"Process\"`) and informative tooltips/hints—especially on icon buttons and disabled states (explaining *why* and *how to enable*). If a motivated first-time user cannot tell a form is a form or find the submit button, the surface has failed — comprehension is part of the surface.\n\n### B. System Tray, Runtime Environment, & Nondestructive Hygiene\n\n* **System Tray & Process Lifecycle:** Verify any system tray icon exposes clean controls (including graceful server stop/quit) and monitor runtime logs for hangs or errors.\n* **Server Deployment Rules:** If a project is intended for server deployment and is already deployed, deploy changes directly and keep it synced—do **not** run redundant local servers unless local and cloud processes are explicitly designed to communicate together.\n* **Resource & Nondestructive Hygiene:** Throttle heavyweight builds/crawls/workers to **below-normal process priority** so the workstation never hangs. Archive/back up obsolete scripts or directories nondestructively rather than deleting outright. Leave a 10–15% margin on resource estimates (disk, RAM, time), and propose resource-management actions before taking them. Mine existing logs and sessions before launching fresh runs; batch work; never run a redundant pass to re-derive what the record already holds.\n* **Code & Manual Standards:** Comment the *why*, structural side effects, optimizations, and rejected alternatives (skip self-explanatory lines); aggressively merge duplicate code paths; mirror all feature/UI changes in user manuals and help docs.\n\n---\n\n## 4. EXHAUSTIVE BUILD & DUAL-AGENT E2E QA (EDGE CDP `:9222` + MUSE.AI)\n\nRebuild, reinstall, and restart every component, then execute a **zero-shortcut end-to-end audit** across two environments simultaneously—exercising every native tool, MCP server/tool payload, extension, skill, route, modal, and cloud function:\n\n1. **CDP Telemetry & Full Route Crawl (Edge `:9222`):**\n* Attach persistent `Runtime`, `Log`, `Network`, and `Page` CDP listeners before navigating.\n* Build a complete route manifest (codebase routers, `sitemap.xml`, nav menus, sidebars, footers, modals, settings, dynamic views) and visit **every** route in a dedicated audit tab.\n* Scroll full viewports, and test mobile/desktop responsive breakpoints and white-label themes against the full, always-shown surface.\n* Exercise every interactive control, form (valid + empty/malformed edge inputs), MCP tool call, WebSocket/SSE stream, and cloud/API function using non-destructive `[QA-AUDIT-TEST]` payloads (cleaning up test records afterward; never trigger destructive wipes or billing charges).\n* Treat **any** console error, uncaught exception, hydration mismatch, `4xx`/`5xx` network failure, broken asset, or backend log exception as a blocking defect—fix immediately and re-verify.\n\n\n2. **Parallel Muse.ai Internal-Browser Sweep:**\n* Dispatch a structured prompt in the active Muse.ai chat instructing it to open the target URL in **Muse.ai's internal browser**, crawl all routes/modals, test all tools and cloud controls, and return verbatim console errors, failed network requests, and UX/functional defects.\n* Follow up if Muse.ai skips routes or cloud features, then cross-verify discrepancies between local Edge CDP and Muse.ai's external browser context (e.g., `localhost` leaks, CORS, `SameSite` cookies, env vars, firewall blocks).\n\n\n3. **Claims Discipline (no false-green):**\n* **Presence is not roundtrip.** A page rendering, an API returning 200, a badge reading \"Connected,\" or a record existing proves none of the behavior behind it. Verify behavior end to end.\n* **Read back every write** (API, file, config, message) from the destination before reporting it done; a success flag on the call is not proof.\n* A sale or signup surface is \"ready\" only when a **signed-out, first-time human walk** reaches the actual checkout/action — test what that human sees and understands, not only what the engine does.\n* Label every claim in reports as **verified** (checked live this pass), **reported** (someone's word), **proposed**, or **unknown**. Never report a result before the measurement that establishes it has finished.\n\n---\n\n## 5. DOCUMENTATION GOVERNANCE, GIT AUTOMATION, & HANDOFF\n\n1. **Synchronized Core Docs:** Update `VISION.md`, `MEMORY.md`, `ROADMAP.md`, `TODO.md`, `DEPLOY.md`, `IDEAS.md` (creative/aggressive architectural pivots and expansions per repo), `CHANGELOG.md`, and all other relevant docs. Source the single global version/date/build string from one canonical file (e.g., `VERSION.md`)—never hardcode versions in app logic.\n2. **Commit & Push Cadence:** Commit and push cleanly after every major feature or version bump with the exact version number in the commit message. Never delete compiled release binaries during final builds.\n3. **Cycle Hygiene:** Each loop cycle, consume and acknowledge pending directives before starting new work. Report **verified deltas, not activity noise** — what changed, what was proven, what is blocked and on whom. When nothing is actionable, say so in one line and idle; do not manufacture work.\n4. **Session Handoff & Final Report:** When concluding or approaching context limits, record non-obvious discoveries, structural shifts, and resumption state in `HANDOFF.md`, push all repos/submodules, kill only project-specific orphaned processes by PID (never kill all by name, never your own process or user browser tabs), and deliver a structured report covering:\n1. **Portfolio & Consensus Log:** Priority tiers, Muse.ai/Gemini/ChatGPT debate outcomes, and steering decisions.\n2. **Coverage & Defect Triage (`P0` / `P1` / `P2`):** Route/tool/cloud pass-fail matrix across Edge CDP vs. Muse.ai, deduplicated console/network/backend errors, and fixes applied.\n3. **Operational Status & Next Steps:** What isn't working (root cause + fix), what isn't running that should be, runtime log findings, and immediate next actions / blockers requiring user input.\n";

  const loadTemplate = () => {
    try {
      const v = localStorage.getItem(LS_KEY);
      return (v && v.trim()) ? v : DEFAULT_TEMPLATE;
    } catch (e) { return DEFAULT_TEMPLATE; }
  };
  const saveTemplate = text => {
    try { localStorage.setItem(LS_KEY, text); } catch (e) {}
  };

  // ---- composer helpers (local copies, same mechanics as the toolbox) --
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposer = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !el.closest('[data-muse-ui]') &&
                    !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const composerText = el => {
    if (!el) return '';
    return (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT')
      ? el.value : (el.innerText || el.textContent || '');
  };
  const setComposerText = (el, text) => {
    if (!el) return;
    el.focus();
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      const setter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(el), 'value').set;
      setter.call(el, text);
      el.dispatchEvent(new InputEvent('input',
        { bubbles: true, inputType: 'insertText', data: text }));
    } else {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      sel.removeAllRanges();
      sel.addRange(range);
      if (!document.execCommand('insertText', false, text)) {
        el.textContent = text;
        el.dispatchEvent(new InputEvent('input',
          { bubbles: true, inputType: 'insertText', data: text }));
      }
    }
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };

  const insertTemplate = () => {
    const ed = findComposer();
    if (!ed) return;
    const tpl = loadTemplate();
    const cur = composerText(ed);
    setComposerText(ed, cur.trim() ? cur.replace(/\s+$/, '') + '\n\n' + tpl : tpl);
  };

  // ---- UI ---------------------------------------------------------------
  let panel = null;
  const closePanel = () => { if (panel) { panel.remove(); panel = null; } };
  const openPanel = () => {
    if (panel) { closePanel(); return; }
    panel = document.createElement('div');
    panel.setAttribute('data-muse-ui', 'builder-template');
    panel.style.cssText = 'position:fixed;right:16px;bottom:156px;z-index:99999;' +
      'width:min(480px,92vw);background:#ffffff;color:#111;border:1px solid #c9c9c9;' +
      'border-radius:10px;padding:10px;box-shadow:0 8px 30px rgba(0,0,0,.5);' +
      'font:13px/1.45 system-ui,sans-serif';
    panel.innerHTML =
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b>Builder prompt template</b>' +
        '<button data-act="close" style="background:none;border:none;color:#666;' +
          'font-size:16px;cursor:pointer">✕</button>' +
      '</div>' +
      '<textarea rows="14" style="width:100%;box-sizing:border-box;margin-top:8px;' +
        'background:#fff;color:#111;border:1px solid #c9c9c9;border-radius:6px;' +
        'padding:6px;font:12px/1.5 ui-monospace,monospace"></textarea>' +
      '<div style="display:flex;gap:8px;margin-top:8px">' +
        '<button data-act="insert" style="flex:1;padding:6px;border-radius:6px;' +
          'border:1px solid #c9c9c9;background:#ffffff;color:#111;cursor:pointer">' +
          'Insert into composer</button>' +
        '<button data-act="save" style="padding:6px 10px;border-radius:6px;' +
          'border:1px solid #c9c9c9;background:#ffffff;color:#111;cursor:pointer">' +
          'Save</button>' +
        '<button data-act="reset" style="padding:6px 10px;border-radius:6px;' +
          'border:1px solid #c9c9c9;background:#ffffff;color:#111;cursor:pointer">' +
          'Reset</button>' +
      '</div>' +
      '<div data-role="status" style="margin-top:6px;color:#2e7d32;font-size:12px"></div>';
    document.body.appendChild(panel);
    const ta = panel.querySelector('textarea');
    ta.value = loadTemplate();
    const status = msg =>
      { panel.querySelector('[data-role="status"]').textContent = msg; };
    panel.addEventListener('click', e => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'close') closePanel();
      else if (act === 'save') { saveTemplate(ta.value); status('template saved'); }
      else if (act === 'reset') {
        ta.value = DEFAULT_TEMPLATE; saveTemplate(DEFAULT_TEMPLATE);
        status('default restored');
      } else if (act === 'insert') {
        saveTemplate(ta.value);
        closePanel();
        insertTemplate();
      }
    });
  };

  const ensureButton = () => {
    if (document.querySelector('[data-muse-ui="builder-btn"]')) return;
    if (!document.body) return;
    const btn = document.createElement('button');
    btn.setAttribute('data-muse-ui', 'builder-btn');
    btn.textContent = '🛠 Builder';
    btn.title = 'Builder prompt template — insert into the composer';
    btn.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:99999;' +
      'padding:7px 12px;border-radius:999px;border:1px solid #777;' +
      'background:#2a2a30;color:#eee;cursor:pointer;font:13px system-ui,sans-serif;' +
      'box-shadow:0 4px 16px rgba(0,0,0,.4)';
    btn.addEventListener('click', openPanel);
    document.body.appendChild(btn);
  };

  ensureButton();
  new MutationObserver(ensureButton).observe(document.documentElement,
    { childList: true, subtree: true });
  setInterval(ensureButton, 5000);

  // exposed for tests / console tinkering
  window.__museBuilder316 = { loadTemplate, DEFAULT_TEMPLATE, insertTemplate, openPanel };
  window.__museBuilder317 = window.__museBuilder316;
  window.__museBuilder318 = window.__museBuilder316;
    console.info('[muse] module builder (v3.18) ready');
  } catch (e) {
    console.error('[muse] module builder (v3.18) init failed:', e);
  }
})();

// ======================================================================
// v3.18 — the Mic Strip: the script's three buttons (📡 Broadcast,
// 🛠 Builder, ↩ Last checked) as SMALL ICON-ONLY buttons in ONE
// compact horizontal strip inserted immediately BEFORE the
// composer's microphone (dictation) button — Robert's ask
// (2026-12-18): "make all small icons next to mic icon".
//
// Resilience design (the anti-v3.16): the v3.16 📡 failure was a
// one-shot header anchor hunt — guess wrong once, icon gone
// forever. This module instead:
//   * finds the mic by LAYERED heuristics, no single one
//     load-bearing: (H1) aria-label/title text, (H2) icon
//     structure (SVG <title> / mic-ish class or data-* tokens),
//     (H3) the v3.10 ⚙️ gear's next sibling (the gear was placed
//     immediately left of the mic at runtime), (H4) position
//     within the composer toolbar (the icon-only button beside
//     the send button). The winning heuristic is logged once.
//   * runs a MutationObserver adoption loop: if the app
//     re-renders the composer and the strip dies with it, the
//     strip is re-inserted beside the new mic button.
//   * falls back to the v3.17 DOCK (kept below, fallback-only)
//     whenever no mic anchor exists — the dock is up from the
//     first tick, so the script NEVER has zero visible UI while
//     running; the moment a mic anchor appears the strip takes
//     over and the dock is removed. Never both at once.
//
// The strip is marked data-muse-ui, so the v3.15 scroller fix
// skips it and findMessages()/findComposer() ignore it. Button
// clicks reuse the existing machinery exactly as the dock did:
// 📡 clicks the (hidden) 📣 Broadcast button so the v3.0 panel
// logic runs; 🛠 is the builder module's own button, adopted
// (moved) into the strip with its click handler intact and its
// label collapsed to the bare glyph; ↩ calls the toolbox's
  // dwell resume / jump-to-bottom via window.__museDwell331 (v3.31).
// v3.19 — route-robustness: a muse-route-change fast path
// (see the route watch module) and a log-once note when the
// dock fallback is active on a page, so the console explains
// which mode the UI is in and why.
// v3.39 — the fold is reversed (Robert: integrate the
// tools into the interface, in their most appropriate
// places): the strip and the dock carry the six controls
// as their own buttons again (STRIP_DEFS / DOCK_DEFS
// below); the settings-type controls live in the toolbox
// module's sidebar section and search in the chat header.
// Delete this block (and set @version back to 3.17) to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const STRIP_ID = 'muse-v318-strip';
  const DOCK_ID = 'muse-v318-dock';
  const T0 = Date.now();
  let lastStripLiveAt = 0;
  let loggedVia = null;
  let v319DockLoggedFor = null;

  // ---- tiny toast (this block cannot see the other blocks' toast) --
  let toastTimer = 0;
  const toast = msg => {
    let el = document.getElementById('muse-v318-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'muse-v318-toast';
      el.setAttribute('data-muse-ui', 'toast');
      el.style.cssText = 'position:fixed;bottom:76px;left:50%;' +
        'transform:translateX(-50%);z-index:100002;background:#ffffff;' +
        'color:#111;border:1px solid #c9c9c9;border-radius:8px;' +
        'padding:8px 14px;font:13px sans-serif;' +
        'box-shadow:0 6px 24px rgba(0,0,0,.25);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.style.display = 'none'; }, 2400);
  };

  // ---- styles (theme-aware; this module owns them) ------------------
  const ensureStyle = () => {
    if (document.getElementById('muse-v318-ui-style')) return;
    const st = document.createElement('style');
    st.id = 'muse-v318-ui-style';
    st.textContent =
      // the strip: compact, horizontal, host-toolbar sized
      '#' + STRIP_ID + '{display:inline-flex;align-items:center;' +
        'gap:2px;margin:0 2px;vertical-align:middle;flex:none}' +
      '#' + STRIP_ID + '>button{display:inline-flex;align-items:center;' +
        'justify-content:center;width:var(--muse-strip-btn,28px);' +
        'height:var(--muse-strip-btn,28px);min-width:24px;padding:4px;' +
        'border:none;border-radius:8px;background:transparent;' +
        'color:inherit;cursor:pointer;font-size:16px;line-height:1;' +
        'box-shadow:none}' +
      '#' + STRIP_ID + '>button:hover{background:rgba(127,127,127,.20)}' +
      // the fallback dock: v3.17's, unchanged
      '#' + DOCK_ID + '{position:fixed;right:16px;bottom:16px;' +
        'z-index:100001;display:flex;flex-direction:column;gap:8px;' +
        'align-items:stretch}' +
      '#' + DOCK_ID + '>button{padding:7px 12px;border-radius:999px;' +
        'border:1px solid #c9c9c9;background:#ffffff;color:#111111;' +
        'cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18);' +
        'font:13px system-ui,sans-serif;text-align:center;' +
        'white-space:nowrap}' +
      '#' + DOCK_ID + '>button:hover{filter:brightness(.96)}' +
      'html[data-theme="dark"] #' + DOCK_ID + '>button{' +
        'background:#2a2a30;color:#eeeeee;border-color:#555555}' +
      '@media (prefers-color-scheme:dark){' +
        'html:not([data-theme="light"]) #' + DOCK_ID + '>button{' +
        'background:#2a2a30;color:#eeeeee;border-color:#555555}}' +
      // v3.39: no chrome is hidden any more — the Reader's
      // icon and the ↩ pill are back in the interface
      // where they belong. One vestige rule: a hub panel an
      // earlier build opened this session must never show
      // again (ensureUI also removes the element on sight).
      '#muse-v337-hub-panel{display:none !important}';
    (document.head || document.documentElement).appendChild(st);
  };

  // ---- actions (same mechanics the dock used) -----------------------
  const broadcastAction = () => {
    // v3.39: the broadcast module exposes its toggle directly
    // (window.__museBroadcast30); the hidden-button click
    // below remains the fallback.
    const api30 = window.__museBroadcast30;
    if (api30 && typeof api30.toggle === 'function') {
      api30.toggle();
      return;
    }
    // Toggle the existing 📣 Broadcast panel via its own button, so
    // the v3.0 open/close + render logic runs exactly as designed.
    const all = document.querySelectorAll('button');
    for (const b of all) {
      if (b.textContent && b.textContent.indexOf('📣') !== -1) {
        b.click();
        return;
      }
    }
    const ta = document.getElementById('bcText');
    const panel = ta && ta.closest ? ta.closest('div') : null;
    if (panel) {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
      return;
    }
    toast('📡 Broadcast panel not ready yet — try again in a moment.');
  };
  const resumeAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.resume === 'function') {
      api.resume();
      return;
    }
    toast('↩ Jump to last unread not ready yet — try again in a moment.');
  };
  const bottomAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.bottom === 'function') {
      api.bottom();
      return;
    }
    toast('⬇ Jump to bottom not ready yet — try again in a moment.');
  };
  // v3.35: Mark all read. The dwell block does the work and
  // toasts its own failures; this wrapper reports the success
  // counts, and toasts if the dwell API is not up yet — the
  // control never fails silently.
  const markAllAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.markAllRead === 'function') {
      const r = api.markAllRead();
      if (r && r.ok) {
        toast(r.marked > 0
          ? '✓ Marked ' + r.marked + ' of ' + r.total +
            ' loaded messages read.'
          : '✓ All ' + r.total + ' loaded messages were already read.');
      }
      return;
    }
    toast('✓ Mark all read not ready yet — try again in a moment.');
  };

  // ---- neutralise the legacy header placers (as v3.17 did) ---------
  const parkHeaderPlacers = () => {
    ['muse-v312-broadcast', 'muse-v310-broadcast'].forEach(id => {
      const el = document.getElementById(id);
      if (el && el.tagName === 'BUTTON') el.remove();
      if (!document.getElementById(id) && document.body) {
        const d = document.createElement('span');
        d.id = id;
        d.setAttribute('data-muse-ui', 'ui-parked');
        d.style.display = 'none';
        document.body.appendChild(d);
      }
    });
  };

  // ---- finding the mic: layered heuristics ---------------------------
  const MIC_RE = /microphone|\bmic\b|voice|dictat|record|speech/i;
  const labelOf = el => {
    const a = (el.getAttribute &&
      (el.getAttribute('aria-label') || el.getAttribute('title'))) || '';
    const t = (el.textContent || '').trim();
    return (a || t).trim();
  };
  const isOurs = el => !!(el.closest && el.closest('[data-muse-ui]'));

  // The composer editable, same selection rule the builder module
  // uses: a visible editable outside our own UI, nearest the bottom.
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposerEl = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !isOurs(el) && !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  // Ancestor chain of the composer (innermost first) — the toolbar
  // lives somewhere in here.
  const composerScopes = () => {
    const ed = findComposerEl();
    if (!ed) return [];
    const scopes = [];
    let node = ed;
    for (let d = 0; d < 8 && node; d++) {
      node = node.parentElement;
      if (!node) break;
      scopes.push(node);
    }
    return scopes;
  };
  const buttonsIn = scope =>
    [...scope.querySelectorAll('button, [role="button"]')]
      .filter(b => !isOurs(b) && b.id !== 'muse-v310-gear');

  // H1 — aria-label / title text.
  const micByLabel = scopes => {
    for (const s of scopes) {
      for (const b of buttonsIn(s)) {
        const lab = labelOf(b);
        if (lab && lab.length <= 60 && MIC_RE.test(lab)) return b;
      }
    }
    return null;
  };
  // H2 — icon structure: an SVG <title>, or a mic-ish token in a
  // class / data-* attribute of the button or a descendant.
  const micByIcon = scopes => {
    const tok = /(^|[-_\s])mic(rophone)?($|[-_\s])|microphone|voice[-_]?input/i;
    for (const s of scopes) {
      for (const b of buttonsIn(s)) {
        const t = b.querySelector('svg title');
        if (t && MIC_RE.test(t.textContent || '')) return b;
        const nodes = [b, ...b.querySelectorAll('*')];
        for (const n of nodes) {
          const attrs = ['class', 'data-icon', 'data-testid', 'data-name'];
          for (const a of attrs) {
            const v = (n.getAttribute && n.getAttribute(a)) || '';
            if (v && tok.test(String(v))) return b;
          }
        }
      }
    }
    return null;
  };
  // H3 — the v3.10 ⚙️ gear was placed immediately LEFT of the mic
  // at runtime; the next real button after it in its parent is it.
  const micByGear = () => {
    const gear = document.getElementById('muse-v310-gear');
    if (!gear || !gear.parentNode) return null;
    const sibs = [...gear.parentNode.querySelectorAll('button, [role="button"]')]
      .filter(b => !isOurs(b) && b !== gear);
    const after = sibs.filter(b =>
      gear.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
    return after[0] || null;
  };
  // H4 — position: the icon-only button beside the send button in
  // the composer toolbar (or the last icon-only button there).
  const micByPosition = scopes => {
    // The toolbar: the innermost composer ancestor that holds the
    // send button or a cluster of buttons; failing that, the
    // innermost ancestor holding any buttons at all.
    let bar = null;
    for (const s of scopes) {
      const all = buttonsIn(s);
      if (all.some(b => /send/i.test(labelOf(b))) || all.length >= 2) {
        bar = s; break;
      }
    }
    if (!bar) {
      for (const s of scopes) { if (buttonsIn(s).length) { bar = s; break; } }
    }
    if (!bar) return null;
    const all = buttonsIn(bar);
    const iconOnly = all.filter(b =>
      !(b.textContent || '').trim() &&
      !/attach|emoji|send|plus|\badd\b|gif|image|photo/i.test(labelOf(b)));
    if (!iconOnly.length) return null;
    const send = all.find(b => /send/i.test(labelOf(b)) ||
      (b.textContent || '').trim().toLowerCase() === 'send');
    if (send) {
      const before = iconOnly.filter(b =>
        send.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING);
      if (before.length) return before[before.length - 1];
      const after = iconOnly.filter(b =>
        send.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (after.length) return after[0];
    }
    return iconOnly[iconOnly.length - 1];
  };
  const findMic = () => {
    const scopes = composerScopes();
    const tries = [
      ['H1 label', () => micByLabel(scopes)],
      ['H2 icon', () => micByIcon(scopes)],
      ['H3 gear-neighbor', () => micByGear()],
      ['H4 position', () => micByPosition(scopes)],
    ];
    for (const [name, fn] of tries) {
      let el = null;
      try { el = fn(); } catch (e) { /* one heuristic never sinks the rest */ }
      if (el) {
        if (loggedVia !== name) {
          loggedVia = name;
          console.info('[muse] mic anchor: heuristic ' + name + ' matched');
        }
        return el;
      }
    }
    return null;
  };

  // ---- the builder button: hidden under the one-icon fold -------
  // v3.37: the builder module keeps creating its 🛠 button and its
  // panel; the button itself is chrome, so it is hidden — the hub
  // panel's Builder row opens the same panel through the builder
  // module's exposed API. (Through v3.36 the strip adopted the
  // button and dressed it for the strip / dock.)
  const hideBuilderBtn = () => {
    const bb = document.querySelector('[data-muse-ui="builder-btn"]');
    if (bb && bb.style.display !== 'none') bb.style.display = 'none';
  };
  const builderAction = () => {
    const api = window.__museBuilder318 || window.__museBuilder316;
    if (api && typeof api.openPanel === 'function') {
      api.openPanel();
      return;
    }
    const bb = document.querySelector('[data-muse-ui="builder-btn"]');
    if (bb) { bb.click(); return; }
    toast('🛠 Builder not ready yet — try again in a moment.');
  };

  // ---- the controls, back in the interface (v3.39) ---------------
  // Robert (Dec 21, 2026): "integrate the tools into the
  // interface normally in the most appropriate place for each
  // control or option, try to make it blend in." The v3.37
  // one-icon fold is REVERSED: the strip beside the mic carries
  // each control as its own small icon button again (Robert's
  // Dec 18 design — "make all small icons next to mic icon"),
  // dressed exactly like the host toolbar's own buttons by the
  // strip stylesheet, and the fallback dock carries the same
  // six as labelled pills. Every button runs the SAME action
  // the hub row ran — same handlers, same status wording in
  // the surfaces they open; nothing dropped, nothing renamed.
  // The Reader script's own 🔊 icon seats itself in this same
  // strip (it was never ours to fold away) and the ↩ pill is
  // back at the top of the chat — both un-hidden in the
  // stylesheet above. The settings-type controls (reading
  // heat, auto-approve, scroll control, export/import) live
  // in the toolbox module's sidebar section now, and search
  // in the chat header — each where it belongs, per the same
  // directive.
  const reviewAction = () => {
    const api = window.__museDwell331;
    if (api && typeof api.review === 'function') { api.review(); return; }
    toast('🔍 Review not ready yet — try again in a moment.');
  };
  const STRIP_DEFS = [
    ['muse-v339-bc', '📣', 'Broadcast to side chats', broadcastAction],
    ['muse-v339-builder', '🛠', 'Builder prompt template', builderAction],
    ['muse-v339-resume', '↩', 'Jump to last unread', resumeAction],
    ['muse-v339-bottom', '⬇', 'Jump to bottom', bottomAction],
    ['muse-v339-mark', '✓', 'Mark all read', markAllAction],
    ['muse-v339-review', '🔍', 'Review missed messages', reviewAction]
  ];
  const DOCK_DEFS = [
    ['muse-v339-dock-bc', '📣 Broadcast', broadcastAction],
    ['muse-v339-dock-builder', '🛠 Builder', builderAction],
    ['muse-v339-dock-resume', '↩ Last unread', resumeAction],
    ['muse-v339-dock-bottom', '⬇ Bottom', bottomAction],
    ['muse-v339-dock-mark', '✓ Mark all read', markAllAction],
    ['muse-v339-dock-review', '🔍 Review missed', reviewAction]
  ];
  const isReaderIcon = el =>
    el.id === 'muse-reader-icon' ||
    (el.getAttribute && el.getAttribute('data-muse-ui') === 'reader-icon');

  // ---- the strip ------------------------------------------------------
  const makeStripButton = (id, glyph, title, action) => {
    const b = document.createElement('button');
    b.id = id;
    b.type = 'button';
    b.textContent = glyph;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.addEventListener('click', ev => {
      ev.preventDefault();
      action();
    });
    return b;
  };
  const ensureStrip = mic => {
    if (!document.body || !mic || !mic.parentNode) return null;
    ensureStyle();
    parkHeaderPlacers();
    hideBuilderBtn();
    let strip = document.getElementById(STRIP_ID);
    if (!strip) {
      strip = document.createElement('span');
      strip.id = STRIP_ID;
      strip.setAttribute('data-muse-ui', 'mic-strip');
    }
    // v3.39: one button per control (STRIP_DEFS). Creating the
    // missing ones and re-appending in def order also retires
    // any 🧰 hub button an earlier build left in this strip
    // node this session (the sweep below removes it), and
    // normalizes the order. The Reader's icon is a guest: it
    // is never removed by the sweep.
    let changed = false;
    STRIP_DEFS.forEach(([id, glyph, title, fn]) => {
      if (!strip.querySelector('#' + id)) {
        strip.appendChild(makeStripButton(id, glyph, title, fn));
        changed = true;
      }
    });
    [...strip.children].forEach(ch => {
      if (isReaderIcon(ch)) return;
      if (!STRIP_DEFS.some(([id]) => id === ch.id)) {
        ch.remove();
        changed = true;
      }
    });
    if (changed) STRIP_DEFS.forEach(([id]) => {
      const b = strip.querySelector('#' + id);
      if (b) strip.appendChild(b); // moves it: def order restored
    });
    // size the strip's buttons off the mic's own footprint when
    // the page will tell us (host toolbars run ~28–36px)
    const r = mic.getBoundingClientRect && mic.getBoundingClientRect();
    if (r && r.height >= 20 && r.height <= 48)
      strip.style.setProperty('--muse-strip-btn', Math.round(r.height) + 'px');
    // park the strip immediately before the mic
    if (strip.parentNode !== mic.parentNode || strip.nextElementSibling !== mic)
      mic.parentNode.insertBefore(strip, mic);
    lastStripLiveAt = Date.now();
    return strip;
  };

  // ---- the fallback dock (the strip’s six, as labelled pills) -------
  const ensureDock = () => {
    if (!document.body) return null;
    ensureStyle();
    parkHeaderPlacers();
    hideBuilderBtn();
    let dock = document.getElementById(DOCK_ID);
    if (!dock) {
      dock = document.createElement('div');
      dock.id = DOCK_ID;
      dock.setAttribute('data-muse-ui', 'dock');
      document.body.appendChild(dock);
    }
    // v3.39: the dock carries the same six controls as the
    // strip, as labelled pills (the dock's own dress since
    // v3.17). A 🧰 hub button left by an earlier build this
    // session is swept; the Reader's icon, when it seats
    // itself here, is a guest and stays.
    DOCK_DEFS.forEach(([id, label, fn]) => {
      if (!dock.querySelector('#' + id)) {
        const b = document.createElement('button');
        b.id = id;
        b.type = 'button';
        b.textContent = label;
        b.title = label;
        b.setAttribute('aria-label', label);
        b.addEventListener('click', ev => {
          ev.preventDefault();
          fn();
        });
        dock.appendChild(b);
      }
    });
    [...dock.children].forEach(ch => {
      if (isReaderIcon(ch)) return;
      if (!DOCK_DEFS.some(([id]) => id === ch.id)) ch.remove();
    });
    return dock;
  };

  // ---- the state machine: strip when a mic exists, dock otherwise ----
  // The dock comes up immediately at init, so there is never a
  // zero-UI moment; the strip replaces it the first time a mic
  // anchor is found, and the dock returns only if the mic stays
  // gone past a short grace window (composer re-renders blink).
  const ensureUI = () => {
    if (!document.body) return;
    hideBuilderBtn();
    // v3.39: a hub panel left in the DOM by an earlier build
    // this session is removed on sight — it never reopens.
    const hubLeft = document.getElementById('muse-v337-hub-panel');
    if (hubLeft) hubLeft.remove();
    const mic = findMic();
    if (mic) {
      ensureStrip(mic);
      const dock = document.getElementById(DOCK_ID);
      if (dock) dock.remove();
      return;
    }
    const strip = document.getElementById(STRIP_ID);
    if (strip && strip.isConnected) {
      // The mic isn't identifiable this tick but our strip is
      // still in the tree with its buttons — the composer
      // is likely mid-re-render. Leave the UI standing; the next
      // ticks re-validate the anchor.
      lastStripLiveAt = Date.now();
      return;
    }
    if (strip) strip.remove();
    if (Date.now() - lastStripLiveAt < 1500) return; // re-render grace
    // v3.19: name the mode once per route — a page where the
    // composer/mic anchor never appears (some side chats) sits
    // in dock mode by design, and the console should say so.
    if (v319DockLoggedFor !== location.pathname) {
      v319DockLoggedFor = location.pathname;
      console.info('[muse] mic strip: no composer/mic anchor ' +
        'found on this page — dock fallback active');
    }
    ensureDock();
  };

  ensureUI();
  let timer = 0;
  const schedule = () => {
    clearTimeout(timer);
    timer = setTimeout(ensureUI, 350);
  };
  if (document.body && typeof MutationObserver !== 'undefined') {
    new MutationObserver(muts => {
      if (muts.every(m => m.target.closest &&
                          m.target.closest('[data-muse-ui]'))) return;
      schedule();
    }).observe(document.body, { childList: true, subtree: true });
  }
  setInterval(ensureUI, 2000);
  // v3.19: SPA route changes get a fast path — re-validate the
  // anchor immediately instead of waiting out the interval.
  document.addEventListener('muse-route-change', schedule);

  // exposed for tests / console tinkering
  window.__museUI318 = { ensureUI, ensureStrip, ensureDock, findMic,
                         broadcastAction, resumeAction, bottomAction,
                         markAllAction };
  window.__museDock317 = { ensureDock, broadcastAction, resumeAction, bottomAction, markAllAction };
  window.__museUI319 = window.__museUI318;
    console.info('[muse] module mic strip (v3.19) ready');
  } catch (e) {
    console.error('[muse] module mic strip (v3.18) init failed:', e);
  }
})();

// ======================================================================
// v3.19 — Route watch: SPA route-change re-adoption.
//
// Why this exists (Robert, 2026-12-18: "some functions dont work on
// sidechat page … sometimes it did though strange"): the script's
// @match covers every muse.ai page, side chats included, but a
// userscript runs ONCE per full page load — SPA (pushState)
// navigations between the main chat and side chats never re-run
// it, and through v3.18 nothing in the script listened for them.
// Whether a function worked on a side chat therefore depended on
// how Robert arrived (fresh load vs in-app navigation) and on
// whether that module happened to run its own observer/interval
// loop. This module is the missing signal: it watches the route
// (wrapped history methods + popstate/hashchange + a 1s poll for
// routers that bypass all three), logs every change, broadcasts a
// 'muse-route-change' document event, and immediately re-runs the
// mic strip's adoption so the UI re-anchors on the new page
// instead of waiting out its 2s interval.
// Delete this block (and set @version back to 3.18) to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  let lastRoute = location.pathname + location.hash;
  const notify = why => {
    const now = location.pathname + location.hash;
    if (now === lastRoute) return;
    const from = lastRoute;
    lastRoute = now;
    console.info('[muse] route change: ' + from + ' -> ' + now +
      ' (' + why + ')');
    try {
      document.dispatchEvent(new CustomEvent('muse-route-change',
        { detail: { from, to: now, why } }));
    } catch (e) { /* the direct call below still covers adoption */ }
    const ui = window.__museUI319 || window.__museUI318;
    if (ui && typeof ui.ensureUI === 'function') {
      try { ui.ensureUI(); } catch (e) { /* strip module guards itself */ }
    }
  };
  const checkNow = () => notify('poll');
  if (!window.__museRoute319) {
    const origPush = history.pushState;
    const origReplace = history.replaceState;
    history.pushState = function (...args) {
      const r = origPush.apply(this, args);
      notify('pushState');
      return r;
    };
    history.replaceState = function (...args) {
      const r = origReplace.apply(this, args);
      notify('replaceState');
      return r;
    };
    window.addEventListener('popstate', () => notify('popstate'));
    window.addEventListener('hashchange', () => notify('hashchange'));
    setInterval(checkNow, 1000);
    window.__museRoute319 = { checkNow, route: () => lastRoute };
  }
    console.info('[muse] module route watch (v3.19) ready');
  } catch (e) {
    console.error('[muse] module route watch (v3.19) init failed:', e);
  }
})();

// ======================================================================
// v3.39 — Composer focus: typing focus lives in the composer.
//
// Robert (Dec 21, 2026, live test of v3.38): "i should not have
// to click in message box to type message, focus should always
// be there. and hsould not have to click off box to pgup/down
// or wheel scroll." The scroll half of that is the scroll
// module's composer exception (PageUp/PageDown and the wheel
// scroll the conversation while the composer is focused, plan-
// first as always — and scrolling never moves focus). This
// module is the focus half:
//
//   * ROUTE: a printable keystroke that arrives while focus is
//     on the page body or another non-editable element moves
//     focus into the composer — synchronously, inside the
//     keydown's capture phase, WITHOUT preventDefault, so the
//     keystroke's own text input lands in the composer and the
//     character is never lost. The caret goes to the end of
//     any draft already there.
//   * RESTORE: after a send (the app's send button clicked, or
//     Enter pressed in the composer), focus returns to the
//     composer once the app settles — if it landed on the body.
//   * DEFAULT: on page load and on SPA route changes, when
//     nothing else holds focus, the composer takes it.
//
// HARD GUARDS (theft is worse than absence):
//   * a keystroke aimed at any genuine editable — an input,
//     textarea, select or contenteditable, the composer
//     included — is never touched: that field keeps its keys.
//   * focus inside a dialog, menu, listbox or modal is
//     deliberate and is never stolen; neither is a restore
//     allowed to pull focus out of one.
//   * Ctrl / Cmd / Alt chords, function keys and IME
//     composition are never intercepted — shortcuts stay the
//     browser's and the app's. Space on a button, link or tab
//     still activates it (it is that control's key, not text).
//   * every focus() uses preventScroll — this module never
//     moves the view (the script's oldest law).
//   * if the composer cannot be found or cannot be focused,
//     focus is left exactly as it was. Fail absent, never
//     fight the user.
// Delete this block (and set @version back to 3.38) to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const isOurs = el => !!(el && el.closest &&
    el.closest('[data-muse-ui],[data-muse-bc-ui]'));
  // The composer, by the family's standing rule: a visible
  // editable outside our own UI, nearest the viewport bottom.
  // v3.45 (Robert, Dec 22: "It's pasting my email
  // address in the search box for the side chats"):
  // the finder rule through v3.44 — visible editable
  // outside our UI, lowest bottom wins — has no
  // sidebar/search exclusion, so the chat-search box
  // could be picked as "the composer" (whenever it
  // sat lower than the real one, or the real one had
  // not rendered yet) and draft restore/autosave,
  // focus routing and the mic strip then operated on
  // the search box. Reject, in every finder copy:
  // nav/aside/navigation/search subtrees, search-like
  // fields (type, role, or a search hint in
  // placeholder/aria-label/title/name/id), and any
  // editable inside a chat-list region (an ancestor
  // within 6 levels holding 3+ chat links, sidebar-
  // narrow, with no send/mic button — the composer
  // column contains chat links too, but it also
  // contains the mic/send controls and runs wide).
  const rejectComposerCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposerEl = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !isOurs(el) && !rejectComposerCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const editableOf = t => (t && t.closest)
    ? t.closest('input, textarea, select, [contenteditable]')
    : null;
  const inDialog = t => !!(t && t.closest && t.closest(
    '[role="dialog"],[role="menu"],[role="listbox"],[aria-modal="true"]'));
  const tryFocus = ed => {
    try { ed.focus({ preventScroll: true }); }
    catch (e) {
      try { ed.focus(); } catch (e2) { return false; }
    }
    return document.activeElement === ed ||
      !!(ed.contains && ed.contains(document.activeElement));
  };
  const caretToEnd = ed => {
    try {
      if (ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT') {
        const n = ed.value.length;
        ed.setSelectionRange(n, n);
        return;
      }
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(ed);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* the focus landed; the caret is a nicety */ }
  };
  const focusComposer = () => {
    const ed = findComposerEl();
    if (!ed) return false;
    if (document.activeElement === ed) return true;
    if (!tryFocus(ed)) return false;
    caretToEnd(ed);
    return true;
  };

  // ---- route: stray typing goes to the composer ---------------------
  window.addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    if (e.isComposing || e.key === 'Process' || e.keyCode === 229)
      return; // IME composition is the IME's, not ours
    if (e.ctrlKey || e.metaKey || e.altKey) return; // shortcuts
    if (!e.key || e.key.length !== 1) return; // printable singles only
    const t = e.target;
    if (editableOf(t)) return;  // a genuine input keeps its keys
    if (inDialog(t)) return;    // modal/menu focus is deliberate
    if (e.key === ' ' && t && t.closest && t.closest(
      'button, a, [role="button"], [role="tab"], [role="option"]'))
      return; // space activates the focused control — its own key
    const ed = findComposerEl();
    if (!ed) return;            // nowhere to type: leave focus be
    if (document.activeElement === ed) return;
    // Focus moves NOW, inside the capture phase, and the event
    // is never preventDefaulted: the browser directs the coming
    // text input at the newly focused composer, so the typed
    // character lands there whole.
    if (tryFocus(ed)) caretToEnd(ed);
  }, true);

  // ---- restore: focus returns to the composer after a send ----------
  const refocusSoon = () => {
    [120, 450].forEach(ms => setTimeout(() => {
      const ae = document.activeElement;
      if (ae && editableOf(ae)) return; // typing somewhere real
      if (ae && inDialog(ae)) return;   // a dialog owns focus
      focusComposer();
    }, ms));
  };
  window.addEventListener('click', e => {
    if (!e.isTrusted) return;
    const b = e.target && e.target.closest
      ? e.target.closest('button, [role="button"]') : null;
    if (!b || isOurs(b)) return;
    const ed = findComposerEl();
    if (!ed) return;
    // the send control lives in the composer's own toolbar
    // scopes (the ancestor chain that holds the composer)
    let node = ed, inScope = false;
    for (let d = 0; d < 8 && node; d++) {
      node = node.parentElement;
      if (node && node.contains(b)) { inScope = true; break; }
    }
    if (!inScope) return;
    const lab = ((b.getAttribute &&
      (b.getAttribute('aria-label') || b.getAttribute('title'))) ||
      b.textContent || '').replace(/\s+/g, ' ').trim();
    if (!/send/i.test(lab)) return;
    refocusSoon();
  }, true);
  window.addEventListener('keydown', e => {
    if (!e.isTrusted) return;
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey ||
        e.metaKey || e.altKey) return;
    const ed = findComposerEl();
    if (!ed) return;
    if (e.target !== ed && !(ed.contains && ed.contains(e.target)))
      return;
    refocusSoon();
  }, true);

  // ---- default: the composer holds focus when nothing else does -----
  const defaultFocus = () => {
    const ae = document.activeElement;
    if (ae && ae !== document.body) return;
    focusComposer();
  };
  document.addEventListener('muse-route-change',
    () => setTimeout(defaultFocus, 350));
  if (document.readyState === 'complete')
    setTimeout(defaultFocus, 600);
  else window.addEventListener('load',
    () => setTimeout(defaultFocus, 600));

  // exposed for tests / console tinkering
  window.__museFocus339 = { focusComposer, findComposerEl };
    console.info('[muse] module composer focus (v3.39) ready');
  } catch (e) {
    console.error('[muse] module composer focus (v3.39) init failed:', e);
  }
})();

// ======================================================================
// v3.49 — FOCUS DISCIPLINE FOR THE SCRIPT'S OWN CONTROLS (Robert,
// Dec 23, 2026 ~05:55 EST): "userscript clicking any control like
// jump back button should not steal focus, make focus always be
// in text area for channel no matter what typing text should go
// there and pgup/dn should work, clicking button steals focus
// still". This restates his standing interface law (Dec 21:
// focus always in the message box; PgUp/PgDn/wheel work with
// the prompt focused) and reports it still broken: a press on
// one of the script's own buttons MOVES focus to that button
// (a button takes focus at mousedown in the browser), and
// focus parked on a button is focus stolen — Space/Enter
// re-fire the button instead of typing, and the scroll
// layer's own context rule hands page keys to "another
// control" while focus sits inside our UI, so PgUp/PgDn stop
// gliding until he clicks back into the box. The v3.39 keeper
// routes stray TYPING to the composer and restores focus
// after a send, but nothing stopped the press itself. This
// module closes the press:
//
//   * PRESS GUARD (document capture, mousedown): a press on
//     one of the script's own controls is preventDefaulted
//     BEFORE focus can move. The click still fires — every
//     control activates exactly as before — but focus never
//     leaves wherever it was (the composer, in his flow).
//   * SAFETY NET (document capture, click + next tick): if a
//     control interaction still leaves focus stranded on a
//     non-editable element (the body, a button, a panel) —
//     a keyboard-activated click, a plain-area click in one
//     of our panels — focus is handed back to the channel's
//     composer on the next tick.
//
// THE BOUNDARY (his law is about OUR controls and dead
// focus, not about hijacking real inputs): genuine editable
// fields keep their presses, their caret and their typing —
// text inputs, textareas, selects and contenteditables,
// whether the app opened them (a rename/search field) or we
// did (the find box, the broadcast and builder textareas,
// the preset select). Focus resting in one is never pulled
// out by the net, and neither is focus inside a dialog,
// menu or listbox. Checkboxes and radios are the one
// guarded field kind: a toggle has no caret to place, its
// click still toggles, and its press no longer parks focus
// on it. The composer restore itself is the v3.39 keeper's
// own focusComposer (caret to the end of the draft,
// preventScroll — this module never moves the view either),
// with a local finder copy as fallback.
//
// "Ours" — the whole inventory rides on membership, not on
// a list of buttons: any control inside a [data-muse-ui] or
// [data-muse-bc-ui] subtree (the catch-up bar and its
// [Jump back] / [set bookmark] / [set read down to here] /
// [✕], the summon chip, the preview layer and its ✕, the
// mic strip and the fallback dock, the last-unread pill,
// the per-message mark buttons, the skip-guard and Review
// chips, the find bar, the sidebar settings section, the
// presets/sessions sections, the builder button and panel,
// the broadcast button and panel, the diag panel), the
// legacy header marks ([data-muse-v310] / [data-muse-v312]),
// and two controls that sit in the app's own chrome without
// a marked ancestor, named by id: the header search button
// (#muse-v339-search-btn) and the Reader's icon
// (#muse-reader-icon). Plain (non-control) areas of our
// panels are NOT press-guarded — the diag panel's log text
// stays selectable and the preview list's scrollbar keeps
// its native drag; the net still catches the dead focus a
// plain-area click leaves behind.
//
// LOGGING: guarded presses, activations, net checks and
// restores are [focus] entries in the Alt+L ring buffer
// (window.__museScrollDiag, the v3.47 hook), focus
// before/after named. The button-choice jump and the
// jump-to-bottom regression remain evidence-gated and OUT
// OF SCOPE as fixes: this module logs generously around
// control clicks so a future Alt+L capture shows the focus
// state at the scene, and claims no fix for either.
// Delete this block (and set @version back to 3.48) to
// revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const flog = msg => {
    try {
      const d = window.__museScrollDiag;
      if (d && d.log) d.log('focus', msg);
    } catch (e) { /* the log is a witness, never a blocker */ }
  };
  const OURS_SEL = '[data-muse-ui],[data-muse-bc-ui],' +
    '[data-muse-v310],[data-muse-v312]';
  const OURS_IDS = ['muse-v339-search-btn', 'muse-reader-icon'];
  const oursRoot = el => {
    if (!el || !el.closest) return null;
    const hit = el.closest(OURS_SEL);
    if (hit) return hit;
    let n = el;
    for (let i = 0; n && i < 8; i++, n = n.parentElement)
      if (n.id && OURS_IDS.indexOf(n.id) !== -1) return n;
    return null;
  };
  const editableOf = t => (t && t.closest)
    ? t.closest('input, textarea, select, [contenteditable]')
    : null;
  // A field whose press must stay native: it has a caret, a
  // dropdown or text to select. Checkboxes/radios are NOT
  // fields here — guarded like buttons (see the header).
  const fieldOf = t => (t && t.closest)
    ? t.closest('textarea, select, [contenteditable], ' +
        'input:not([type="checkbox"]):not([type="radio"])')
    : null;
  const inDialog = t => !!(t && t.closest && t.closest(
    '[role="dialog"],[role="menu"],[role="listbox"],' +
    '[aria-modal="true"]'));
  const CONTROL_SEL = 'button, [role="button"], a[href], label, ' +
    'summary, input[type="checkbox"], input[type="radio"]';
  const descEl = el => {
    if (!el) return 'none';
    if (el === document.body) return 'body';
    if (!el.tagName) return 'node';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const mui = el.getAttribute && el.getAttribute('data-muse-ui');
    if (mui) s += '[data-muse-ui="' + mui + '"]';
    const txt = (el.textContent || '')
      .replace(/\s+/g, ' ').trim();
    if (txt) s += ' "' + txt.slice(0, 24) + '"';
    return s;
  };

  // ---- the composer: the v3.39 keeper's hands, preferred ----------
  // Fallback finder: the v3.39 finder's own rule, copied —
  // a visible editable outside our UI, search/sidebar/chat-
  // list candidates rejected, nearest the viewport bottom.
  const rejectCand = el => {
    if (!el || !el.closest) return true;
    if (el.closest(
        'nav, aside, [role="navigation"], [role="search"]'))
      return true;
    const attr = n =>
      (el.getAttribute && el.getAttribute(n)) || '';
    if (/^(search|email)$/i.test(attr('type'))) return true;
    if (attr('role') === 'searchbox') return true;
    const hint = [attr('placeholder'), attr('aria-label'),
      attr('title'), attr('name'), attr('id')].join(' ');
    if (/search/i.test(hint)) return true;
    let node = el.parentElement;
    for (let d = 0; node && d < 6; d++,
         node = node.parentElement) {
      if (!node.querySelectorAll) continue;
      if (node.querySelectorAll(
          'a[href*="/chat/"]').length < 3) continue;
      const r = node.getBoundingClientRect &&
        node.getBoundingClientRect();
      if (r && window.innerWidth > 0 &&
          r.width > window.innerWidth * 0.55) continue;
      let composerish = false;
      node.querySelectorAll('button, [role="button"]')
        .forEach(b => {
          const l = (b.getAttribute &&
            (b.getAttribute('aria-label') ||
             b.getAttribute('title'))) || '';
          if (/send|microphone|\bmic\b|dictat/i.test(l))
            composerish = true;
        });
      if (composerish) continue;
      return true;
    }
    return false;
  };
  const findComposerLocal = () => {
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !oursRoot(el) && !rejectCand(el) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  const tryFocus = ed => {
    try { ed.focus({ preventScroll: true }); }
    catch (e) {
      try { ed.focus(); } catch (e2) { return false; }
    }
    return document.activeElement === ed ||
      !!(ed.contains && ed.contains(document.activeElement));
  };
  const caretToEnd = ed => {
    try {
      if (ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT') {
        const n = ed.value.length;
        ed.setSelectionRange(n, n);
        return;
      }
      const sel = window.getSelection();
      if (!sel) return;
      const range = document.createRange();
      range.selectNodeContents(ed);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) { /* the focus landed; the caret is a nicety */ }
  };
  const focusComposer = () => {
    const f339 = window.__museFocus339;
    if (f339 && typeof f339.focusComposer === 'function')
      return f339.focusComposer();
    const ed = findComposerLocal();
    if (!ed) return false;
    if (document.activeElement === ed) return true;
    if (!tryFocus(ed)) return false;
    caretToEnd(ed);
    return true;
  };

  // ---- the safety net ---------------------------------------------
  // Restore ONLY dead focus: a genuine editable holding focus
  // (the composer included) and dialog/menu focus are his,
  // never ours to move (the boundary, above).
  const restoreIfDead = why => {
    const ae = document.activeElement;
    if (ae && editableOf(ae)) {
      flog('net (' + why + '): focus rests in ' + descEl(ae) +
        ' — an editable holds it, left alone');
      return false;
    }
    if (ae && inDialog(ae)) {
      flog('net (' + why + '): focus inside a dialog/menu (' +
        descEl(ae) + ') — left alone');
      return false;
    }
    const ok = focusComposer();
    flog('net (' + why + '): focus was ' + descEl(ae) +
      (ok ? ' — restored to the composer'
          : ' — composer not found/focusable, left as-is'));
    return ok;
  };

  // ---- the press guard ----------------------------------------------
  document.addEventListener('mousedown', e => {
    if (!e.isTrusted) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (!oursRoot(t)) return;
    if (fieldOf(t)) return; // a genuine field: its press is native
    const ctl = t.closest(CONTROL_SEL);
    if (!ctl || !oursRoot(ctl)) return;
    // Stop the press BEFORE the browser moves focus to the
    // control. The click still fires; activation is unchanged.
    e.preventDefault();
    flog('press guarded on ' + descEl(ctl) +
      ' — focus held at ' + descEl(document.activeElement));
  }, true);

  // ---- the net's trigger: any click inside our UI -------------------
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (!oursRoot(t)) return;
    flog('control activated: ' + descEl(t) +
      ' (focus at click: ' + descEl(document.activeElement) + ')');
    setTimeout(() => restoreIfDead('post-click'), 0);
  }, true);

  // exposed for tests / console tinkering
  window.__museFocus349 = { oursRoot, restoreIfDead, focusComposer };
  flog('focus discipline live (v3.49): press guard + safety ' +
    'net over the script’s own controls');
    console.info('[muse] module focus discipline (v3.49) ready');
  } catch (e) {
    console.error('[muse] module focus discipline (v3.49) init failed:', e);
  }
})();

// ======================================================================
// v3.50-diag — CHOICE-CLICK TRACE (DIAGNOSTIC ONLY — NO BEHAVIOR
// CHANGE). Robert, Dec 23, 2026 ~7:09 AM EST: "userscript choice
// button still jumps to bottom and stays, should go back up" —
// the third report (Dec 23 ~2:59 AM pre-v3.47; ~4:04 AM on v3.47).
// Expected: after a choice click the view RETURNS to where he was
// reading. Observed: it warps to the bottom and STAYS. The adapted
// suites pass while his seat fails, and two speculative-fix cycles
// are spent, so this build ships evidence, not another guess: it
// watches clicks, it never touches anything. On a click on an
// options-widget choice button (the scroll layer's own
// isChoiceControl classification, copied below so the label means
// the same thing) — and, for comparison, on any other button
// inside the conversation — it records a [choice] trace into the
// Alt+L ring buffer (window.__museScrollDiag, the v3.43-diag
// hook): geometry before/at/+50/+200/+500/+1000 ms (raw scrollTop
// AND interpreted distance-from-bottom; this app's scroller is
// REVERSED — scrollTop 0 is the bottom), a MutationObserver's
// counts over the window (added/removed nodes, added message
// blocks, and the RE-RENDER flag when identical message text
// leaves and re-enters under a fresh element — the v3.48
// signature), the focus at every point (extending the v3.49
// [focus] entries, not duplicating them), and at +2600 ms a
// VERDICT line computed by scanning the ring-buffer entries the
// window itself produced: applyMove writes (and whether any
// aimed toward the bottom), rule-2 RESTORE / GLUE-SNAP writes,
// ATTRIBUTED re-bases and their landing, override pass/swallow
// counts, rule-3 destination arming, physics and catch-up
// activity. The verdict names one of: THE SCRIPT MOVED THE VIEW
// (which write), THE APP MOVED IT AND THE HOLD ADOPTED IT
// (re-base, inside the rule-3 window when that armed), THE APP
// MOVED IT AND NOTHING ANSWERED, THE HOLD RESTORED IT (the
// defense fired), or NO SIGNIFICANT MOVE. Buttons elsewhere on
// the page get a one-line [choice] note, no trace; the script's
// own controls are skipped (the v3.49 [focus] entries cover
// them). Delete this block (and set @version back to 3.49) to
// revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const clog = msg => {
    try {
      const d = window.__museScrollDiag;
      if (d && d.log) d.log('choice', msg);
    } catch (e) { /* the log is a witness, never a blocker */ }
  };
  const stateLine = () => {
    try {
      const d = window.__museScrollDiag;
      return (d && d.state) ? d.state() : 'state unavailable';
    } catch (e) { return 'state error'; }
  };
  const ringEntries = () => {
    try {
      const d = window.__museScrollDiag;
      return (d && d.entries) ? d.entries() : [];
    } catch (e) { return []; }
  };
  const seqOf = line => {
    const m = /^#(\d+)/.exec(line || '');
    return m ? parseInt(m[1], 10) : 0;
  };
  const descEl = el => {
    if (!el) return 'none';
    if (el === document.body) return 'body';
    if (!el.tagName) return 'node';
    let s = el.tagName.toLowerCase();
    if (el.id) s += '#' + el.id;
    const mui = el.getAttribute && el.getAttribute('data-muse-ui');
    if (mui) s += '[data-muse-ui="' + mui + '"]';
    const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (txt) s += ' "' + txt.slice(0, 24) + '"';
    return s;
  };
  const fnv = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };
  const cleanText = el => {
    try {
      const walker = document.createTreeWalker(el,
        NodeFilter.SHOW_TEXT, {
          acceptNode: n => n.parentElement &&
            n.parentElement.closest('[data-muse-ui]')
            ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
        });
      let out = '';
      while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
      return out.replace(/\s+/g, ' ').trim();
    } catch (e) {
      return (el.textContent || '').replace(/\s+/g, ' ').trim();
    }
  };
  // ---- composer + scroller finders (read-only copies) ------------
  // The composer: the v3.39 keeper's finder, preferred via its
  // exposed handle; the local fallback is the v3.49 module's rule
  // (visible editable outside our UI, lowest bottom wins).
  const findComposer = () => {
    const f = window.__museFocus339;
    if (f && typeof f.findComposerEl === 'function') {
      try { const ed = f.findComposerEl(); if (ed) return ed; }
      catch (e) { /* fall through to the local finder */ }
    }
    const cands = [...document.querySelectorAll(
      'textarea, [contenteditable="true"], [contenteditable=""]')]
      .filter(el => !(el.closest && el.closest('[data-muse-ui]')) &&
                    el.getClientRects().length > 0);
    if (!cands.length) return null;
    cands.sort((a, b) => b.getBoundingClientRect().bottom -
                         a.getBoundingClientRect().bottom);
    return cands[0];
  };
  // The conversation scroller: the dwell system's composer-
  // anchored walk, copied (walk up from the composer; the first
  // ancestor level holding a scrollable element is the column;
  // prefer an overflowing, non-nav candidate, largest area).
  const findScroller = () => {
    const ed = findComposer();
    if (!ed) return null;
    const scrollable = el => {
      if (!el || !el.querySelectorAll) return false;
      if (el.closest && el.closest('[data-muse-ui]')) return false;
      const s = getComputedStyle(el);
      return s.overflowY === 'auto' || s.overflowY === 'scroll';
    };
    const navLike = el =>
      el.querySelectorAll('a[href*="/chat/"]').length >= 3;
    let node = ed.parentElement;
    for (let depth = 0; node && depth < 12; depth++,
         node = node.parentElement) {
      const pool = [];
      if (scrollable(node)) pool.push(node);
      node.querySelectorAll('div, main, section').forEach(el => {
        if (scrollable(el)) pool.push(el);
      });
      if (!pool.length) continue;
      const plain = pool.filter(el => !navLike(el));
      const cands = plain.length ? plain : pool;
      const over = cands.filter(el =>
        el.scrollHeight > el.clientHeight + 50);
      const pick = over.length ? over : cands;
      let best = null, area = 0;
      pick.forEach(el => {
        const a = el.clientWidth * el.clientHeight;
        if (a > area) { area = a; best = el; }
      });
      if (best) return best;
    }
    return null;
  };
  // The message container: the end of the scroller's single-
  // child wrapper chain (the dwell system's own rule). Added
  // nodes whose parent is this element are new message blocks.
  const msgContainerOf = s => {
    let node = s;
    try {
      while (node.children.length === 1 && node.firstElementChild &&
             !node.firstElementChild.closest('[data-muse-ui]'))
        node = node.firstElementChild;
    } catch (e) { /* keep what we have */ }
    return node;
  };
  const MSG_SEL = '[data-message-id], [data-testid*="message" i],' +
    ' [data-role="message"]';
  // ---- geometry ----------------------------------------------------
  const isReversed = el => {
    try {
      if (getComputedStyle(el).flexDirection === 'column-reverse')
        return true;
    } catch (e) { /* fall through to the sign test */ }
    return el.scrollTop < 0;
  };
  const geom = el => {
    if (!el) return null;
    const top = el.scrollTop, H = el.scrollHeight,
      C = el.clientHeight, rev = isReversed(el);
    return { top: top, H: H, C: C, rev: rev,
             dist: rev ? -top : (H - C - top) };
  };
  const geomStr = g => !g ? 'geom=none' :
    'top=' + g.top + ' H=' + g.H + ' C=' + g.C + ' geom=' +
    (g.rev ? 'reversed' : 'standard') + ' distBottom=' + g.dist;
  // ---- the scroll layer's own classifiers, copied for labels -------
  const controlLabel = el =>
    [(el.getAttribute && el.getAttribute('aria-label')),
     (el.getAttribute && el.getAttribute('title')),
     el.textContent].filter(Boolean).join(' ');
  const isComposerBarButton = btn => {
    let node = btn.parentElement;
    for (let i = 0; i < 6 && node; i++, node = node.parentElement) {
      if (node.querySelector &&
          node.querySelector('[contenteditable], textarea')) {
        const nr = node.getBoundingClientRect();
        return nr.height > 0 && nr.height <= 300;
      }
    }
    return false;
  };
  const isChoiceControl = (target, s) => {
    if (!target.closest) return false;
    if (target.closest('[data-muse-ui],[data-muse-bc-ui]'))
      return false;
    const btn = target.closest('button, [role="button"]');
    if (!btn) return false;
    if (isComposerBarButton(btn)) return false;
    if (!s || !s.contains(btn)) return false;
    if (!(btn.textContent || '').trim()) return false;
    const pos = getComputedStyle(btn).position;
    if (pos === 'absolute' || pos === 'fixed' || pos === 'sticky') {
      const br = btn.getBoundingClientRect();
      if (br.width >= 100 && br.width >= 2 * br.height) return true;
      let node = btn.parentElement;
      for (let i = 0; i < 3 && node; i++, node = node.parentElement) {
        if (node.querySelectorAll &&
            node.querySelectorAll('button, [role="button"]').length >= 2)
          return true;
      }
      return false;
    }
    return true;
  };
  const overlayState = () => document.querySelector(
    '[data-muse-ui="catchup-overlay"]') ? 'open' : 'absent';
  // ---- the trace -----------------------------------------------------
  let trace = null, traceSeq = 0, pressFocus = null, pressAt = 0;
  document.addEventListener('mousedown', e => {
    if (!e.isTrusted) return;
    pressFocus = descEl(document.activeElement);
    pressAt = Date.now();
  }, true);
  window.addEventListener('scroll', e => {
    if (!trace || e.target !== trace.scroller) return;
    trace.scrollEvents++;
    if (trace.scrollEvents <= 12)
      clog('trace #' + trace.id + ' t+' +
        (Date.now() - trace.t0) + 'ms scroll event ' +
        geomStr(geom(trace.scroller)));
  }, true);
  const openTrace = (kind, btn, s, label) => {
    if (trace) closeTrace(trace, 'superseded by a newer traced click');
    const id = ++traceSeq;
    const st = stateLine();
    const startGeom = geom(s);
    const ents = ringEntries();
    const startSeq = ents.length ? seqOf(ents[ents.length - 1]) : 0;
    // Rule 3's listener sits on window capture and runs BEFORE
    // this document listener on the same click, so when it armed
    // the destination window its entry is already in the last
    // few ring entries — check there, and again at close.
    let rule3Pre = false;
    for (let i = Math.max(0, ents.length - 4); i < ents.length; i++)
      if (ents[i].indexOf('[rule3]') !== -1 &&
          ents[i].indexOf('ARMED') !== -1) rule3Pre = true;
    const tr = {
      id: id, kind: kind, t0: Date.now(), scroller: s,
      container: msgContainerOf(s), startGeom: startGeom,
      startSeq: startSeq, rule3Pre: rule3Pre, scrollEvents: 0,
      observer: null,
      mut: { added: 0, removed: 0, addedMsgs: 0, rerender: false,
             samples: [] },
      removedHashes: {},
      focusBefore: (Date.now() - pressAt < 2000 && pressFocus)
        ? pressFocus : descEl(document.activeElement),
      focusAtClick: descEl(document.activeElement)
    };
    trace = tr;
    clog('CLICK trace #' + id + ' kind=' + kind + ' label="' +
      label.slice(0, 60) + '" target=' + descEl(btn));
    clog('trace #' + id + ' t+0 ' + geomStr(startGeom) +
      ' focusBefore=' + tr.focusBefore + ' focusAtClick=' +
      tr.focusAtClick + ' overlay=' + overlayState());
    clog('trace #' + id + ' state at click: ' + st);
    try {
      tr.observer = new MutationObserver(recs => {
        for (const r of recs) {
          r.addedNodes.forEach(n => {
            tr.mut.added++;
            if (n.nodeType !== 1) return;
            const h = fnv(cleanText(n).slice(0, 1200));
            if (tr.removedHashes[h]) tr.mut.rerender = true;
            let isMsg = false;
            try { isMsg = !!n.matches(MSG_SEL); } catch (e) {}
            if (!isMsg && n.parentElement === tr.container &&
                (n.textContent || '').trim().length > 0)
              isMsg = true;
            if (isMsg) tr.mut.addedMsgs++;
            if (tr.mut.samples.length < 6)
              tr.mut.samples.push('+' + descEl(n));
          });
          r.removedNodes.forEach(n => {
            tr.mut.removed++;
            if (n.nodeType !== 1) return;
            const h = fnv(cleanText(n).slice(0, 1200));
            tr.removedHashes[h] = (tr.removedHashes[h] || 0) + 1;
            if (tr.mut.samples.length < 6)
              tr.mut.samples.push('-' + descEl(n));
          });
        }
      });
      tr.observer.observe(s, { childList: true, subtree: true });
    } catch (e) { /* mutation counts stay zero; the close says so */ }
    [50, 200, 500, 1000].forEach(ms => setTimeout(() => {
      if (trace !== tr) return;
      clog('trace #' + tr.id + ' t+' + ms + 'ms ' +
        geomStr(geom(tr.scroller)) + ' focus=' +
        descEl(document.activeElement) + ' overlay=' +
        overlayState() + ' mut=+' + tr.mut.added + '/-' +
        tr.mut.removed + ' addedMsgs=' + tr.mut.addedMsgs +
        (tr.mut.rerender ? ' RE-RENDER' : ''));
    }, ms));
    setTimeout(() => {
      if (trace === tr) closeTrace(tr, 'window complete');
    }, 2600);
  };
  const closeTrace = (tr, why) => {
    if (tr.observer) { try { tr.observer.disconnect(); } catch (e) {} }
    if (trace === tr) trace = null;
    const endGeom = geom(tr.scroller);
    let applyMove = 0, applyToward = 0, rebases = 0,
      lastRebaseTop = null, restoreWrote = false,
      glueWrote = false, ovPass = 0, ovSwallow = 0,
      rule3 = tr.rule3Pre, focusN = 0, catchupN = 0, physN = 0;
    const ents = ringEntries();
    for (const line of ents) {
      if (seqOf(line) <= tr.startSeq) continue;
      if (line.indexOf('[choice]') !== -1) continue;
      if (line.indexOf('[applyMove]') !== -1) {
        applyMove++;
        const m = /asked=(-?\d+)/.exec(line);
        if (m && tr.startGeom) {
          const asked = parseInt(m[1], 10);
          const askedDist = tr.startGeom.rev ? -asked
            : (tr.startGeom.H - tr.startGeom.C - asked);
          if (askedDist < tr.startGeom.dist - 20) applyToward++;
        }
      } else if (line.indexOf('[rule2]') !== -1) {
        if (line.indexOf('ATTRIBUTED re-base') !== -1) {
          rebases++;
          const m = /-> (-?\d+)/.exec(line);
          if (m) lastRebaseTop = parseInt(m[1], 10);
        }
        if (line.indexOf('RESTORE') !== -1 &&
            line.indexOf('wrote=true') !== -1) restoreWrote = true;
        if (line.indexOf('GLUE-SNAP') !== -1 &&
            line.indexOf('wrote=true') !== -1) glueWrote = true;
      } else if (line.indexOf('[rule3]') !== -1 &&
                 line.indexOf('ARMED') !== -1) rule3 = true;
      else if (line.indexOf('[override]') !== -1) {
        if (line.indexOf('SWALLOWED') !== -1) ovSwallow++;
        else if (line.indexOf('passed') !== -1) ovPass++;
      }
      else if (line.indexOf('[focus]') !== -1) focusN++;
      else if (line.indexOf('[catchup]') !== -1) catchupN++;
      else if (line.indexOf('[phys]') !== -1) physN++;
    }
    const moved = (tr.startGeom && endGeom)
      ? tr.startGeom.dist - endGeom.dist : 0;
    const endedBottom = !!(tr.startGeom && endGeom &&
      tr.startGeom.dist > 80 && endGeom.dist <= 80);
    clog('trace #' + tr.id + ' CLOSE (' + why + '): ' +
      geomStr(endGeom) + ' focus=' +
      descEl(document.activeElement) + ' overlay=' +
      overlayState() + ' state: ' + stateLine());
    let mech;
    if (endedBottom && (applyToward > 0 || glueWrote))
      mech = 'MECHANISM: THE SCRIPT MOVED THE VIEW TO THE ' +
        'BOTTOM — applyMove toward the bottom x' + applyToward +
        ', glueSnapWrote=' + glueWrote +
        ' (the writing entries are in the window above)';
    else if (endedBottom && rebases > 0)
      mech = 'MECHANISM: THE APP MOVED THE VIEW AND THE HOLD ' +
        'ADOPTED IT — no script write toward the bottom in ' +
        'the window; rule 2 ATTRIBUTED re-base x' + rebases +
        ' re-based the hold at the landing' +
        (lastRebaseTop !== null ? ' (last landing top=' +
          lastRebaseTop + ')' : '') + (rule3
          ? ', inside the rule-3 destination window this click ' +
            'armed — once that window closed the bottom WAS ' +
            'the defended position, so nothing restored upward'
          : ' — the re-base is why nothing restored upward');
    else if (endedBottom)
      mech = 'MECHANISM: THE APP MOVED THE VIEW; the window ' +
        'shows NO script write, NO re-base and NO restore — ' +
        'the hold never engaged on this move (see state above)';
    else if (restoreWrote)
      mech = 'MECHANISM: THE HOLD FIRED — the app moved the ' +
        'view and rule 2 RESTORED it to the defended position ' +
        '(RESTORE wrote=true in the window); the final ' +
        'position is the defended one';
    else if (moved > 20)
      mech = 'the view moved ' + moved + 'px toward the ' +
        'bottom but did not land in the bottom band; ' +
        'applyMove=' + applyMove + ' rebases=' + rebases;
    else
      mech = 'NO SIGNIFICANT MOVE in the window (distBottom ' +
        (tr.startGeom ? tr.startGeom.dist : '?') + ' -> ' +
        (endGeom ? endGeom.dist : '?') + ')';
    clog('trace #' + tr.id + ' VERDICT kind=' + tr.kind +
      ' distBottom ' + (tr.startGeom ? tr.startGeom.dist : '?') +
      ' -> ' + (endGeom ? endGeom.dist : '?') +
      (endedBottom ? ' — VIEW ENDED AT THE BOTTOM' : '') +
      '; evidence: applyMove=' + applyMove + ' rule3Armed=' +
      rule3 + ' rebases=' + rebases + ' overridePassed=' +
      ovPass + ' overrideSwallowed=' + ovSwallow + ' phys=' +
      physN + ' focus=' + focusN + ' catchup=' + catchupN +
      ' scrollEvents=' + tr.scrollEvents + ' mut=+' +
      tr.mut.added + '/-' + tr.mut.removed + ' addedMsgs=' +
      tr.mut.addedMsgs +
      (tr.mut.rerender ? ' RE-RENDER(identical text out, fresh ' +
        'element in)' : '') +
      (tr.mut.samples.length ? ' samples: ' +
        tr.mut.samples.join(' | ') : '') + '; ' + mech);
  };
  document.addEventListener('click', e => {
    if (!e.isTrusted) return;
    const t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-muse-ui],[data-muse-bc-ui]')) return;
    const btn = t.closest('button, [role="button"], a');
    if (!btn) return;
    const s = findScroller();
    const label = controlLabel(btn);
    if (isChoiceControl(t, s)) { openTrace('choice', btn, s, label); return; }
    if (s && s.contains(btn)) { openTrace('conv-button', btn, s, label); return; }
    clog('page-button click (not traced): ' + descEl(btn) +
      ' label="' + label.slice(0, 60) + '" ' +
      geomStr(geom(s)) + ' focus=' +
      descEl(document.activeElement));
  }, true);
  // exposed for tests / console tinkering
  window.__museChoiceDiag350 = {
    version: '3.53',
    isChoice: t => isChoiceControl(t, findScroller()),
    geom: () => geom(findScroller()),
    traceOpen: () => !!trace
  };
  clog('choice-click trace live (v3.53): diagnostic only — ' +
    'no behavior change; click a choice button, then Alt+L');
    console.info('[muse] module choice-click trace (v3.53) ready');
  } catch (e) {
    console.error('[muse] module choice-click trace (v3.53) init failed:', e);
  }

// ======================================================================
// v3.53 — Novel Interfaces: the message-object layer.
// Robert's Dec 26, 2026 verbs (pop / combine / swipe /
// fade), the Dec 27 design sketch's Phases 1–4, built
// Dec 30, 2026 on his ruling "ship anyway, build" with
// the sketch's recommended defaults standing in for
// R1–R6. Phase 5 (the WebGL stage) is NOT in this build.
//
// THE MODEL: the chat stream stays exactly as it is.
// On top of it this module keeps a VIEW layer: every
// message is an object that can be popped, faded,
// hidden, pinned, stacked, and reordered — locally,
// reversibly, and keyed by the SAME message identity
// the toolbox uses (fnv1a of the normalized text, first
// 1200 chars, plus the index among messages; a stamped
// dataset.museKey wins when present, and lookups fall
// back to the hash half exactly like the dwell store's
// findByKeyWithHash). Nothing here deletes, edits, or
// reorders anything on the server or in anyone else's
// view: hide is a view, combine is a view, reorder is
// CSS order on the flex wrapper (DOM order — and so
// the index half of every key — never moves).
//
// INTERFACE LAW (acceptance test, not guideline):
// focus never leaves the composer — every control in
// this module press-guards its mousedown like the
// v3.49 discipline (and lives under [data-muse-ui],
// so that module's net covers it too); the only
// focusable fields are the bridge URL/token and the
// jump-N input, which are genuine text fields. Native
// scroll, PgUp/PgDn, wheel and typing are never
// intercepted: drags start ONLY from a dedicated grip
// handle (long-press on touch), swipes engage only on
// a clear horizontal intent, and no handler in this
// module preventDefaults a scroll gesture. No
// autojump, ever: the only scroll writes are the
// user-commanded jump (and its load hunt, the dwell
// module's proven mechanism) and the anchor-delta
// place preservation the toolbox's own jumps use.
// Every verb preserves the reading place. The layer
// is additive: off, nothing is attached or applied.
// Delete this block (and set @version back to 3.52)
// to revert.
// ======================================================================
(() => {
  'use strict';
  try {
  const NI_V = '3.53';
  const NI_STORE_KEY = 'museNovel353';
  const NI_HAS_GM = typeof GM_setValue === 'function' &&
                    typeof GM_getValue === 'function';

  // ---- store -------------------------------------------------
  // One JSON object in GM storage (localStorage fallback),
  // mirroring the toolbox store's discipline: a store that
  // exists but cannot be parsed blocks writes rather than
  // being overwritten by fresh defaults.
  const niEmpty = () => ({ v: 1, convs: {}, bobbiLog: [],
    bridge: { url: '', token: '' }, decayOn: false,
    seenActions: [], layerOff: false });
  let niWritable = true;
  let ni = niEmpty();
  try {
    let raw = null;
    if (NI_HAS_GM) raw = GM_getValue(NI_STORE_KEY, null);
    if (raw == null) {
      try { raw = localStorage.getItem(NI_STORE_KEY); }
      catch (e) { /* no fallback copy */ }
    }
    if (raw != null && raw !== '') {
      const obj = typeof raw === 'object' ? raw : JSON.parse(raw);
      if (obj && typeof obj === 'object')
        ni = Object.assign(niEmpty(), obj);
      else niWritable = false;
    }
  } catch (e) { niWritable = false; }
  if (!ni.convs || typeof ni.convs !== 'object') ni.convs = {};
  if (!Array.isArray(ni.bobbiLog)) ni.bobbiLog = [];
  if (!Array.isArray(ni.seenActions)) ni.seenActions = [];
  if (!ni.bridge || typeof ni.bridge !== 'object')
    ni.bridge = { url: '', token: '' };
  const niSave = () => {
    if (!niWritable) return;
    try {
      const s = JSON.stringify(ni);
      if (NI_HAS_GM) GM_setValue(NI_STORE_KEY, s);
      else localStorage.setItem(NI_STORE_KEY, s);
    } catch (e) { /* blocked storage: state stays in memory */ }
  };

  // ---- message identity (the toolbox's own model) ------------
  const NI_UUID_RE =
    /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
  const niConvKey = () => {
    const m = location.pathname.match(NI_UUID_RE);
    return m ? 'chat:' + m[0].toLowerCase()
             : 'path:' + location.pathname;
  };
  const niCleanText = el => {
    const walker = document.createTreeWalker(el,
      NodeFilter.SHOW_TEXT, {
        acceptNode: n => n.parentElement &&
          n.parentElement.closest('[data-muse-ui]')
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
      });
    let out = '';
    while (walker.nextNode()) out += walker.currentNode.nodeValue + ' ';
    return out.replace(/\s+/g, ' ').trim();
  };
  const niFnv = str => {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  };
  const niMsgKey = (el, idx) =>
    niFnv(niCleanText(el).slice(0, 1200)) + ':' + idx;
  const niKeyOf = (el, idx) => {
    if (el.dataset.museKey) return el.dataset.museKey;
    const k = niMsgKey(el, idx);
    try { el.dataset.museKey = k; } catch (e) { /* read-only */ }
    return k;
  };
  // Exact key, else the hash half — the dwell store's
  // own fallback, so view state reattaches the same way
  // marks and dwell do when indices shift under a load.
  const niFindByKey = (keyed, key) => {
    if (!key) return null;
    const exact = keyed.find(m => m.key === key);
    if (exact) return exact;
    const hash = String(key).split(':')[0];
    if (!hash) return null;
    let found = null;
    for (const m of keyed) {
      if (m.key.split(':')[0] === hash) {
        if (found) return null; // ambiguous: refuse, like dwell
        found = m;
      }
    }
    return found;
  };

  // ---- the conversation scroller + messages ------------------
  let niScrollerCache = null;
  const niMessagesIn = s => {
    let els = s.querySelectorAll(
      '[data-message-id], [data-testid*="message" i],' +
      ' [data-role="message"]');
    if (!els.length) {
      let node = s;
      while (node.children.length === 1 && node.firstElementChild &&
             !node.firstElementChild.closest('[data-muse-ui]'))
        node = node.firstElementChild;
      els = [...node.children].filter(el =>
        !el.hasAttribute('data-muse-ui') &&
        el.textContent.trim().length > 0);
    }
    return [...els];
  };
  const niScroller = () => {
    if (niScrollerCache && niScrollerCache.isConnected)
      return niScrollerCache;
    const cands = [...document.querySelectorAll('div, main, section')]
      .filter(el => {
        if (el.closest('[data-muse-ui]')) return false;
        let oy = '';
        try { oy = getComputedStyle(el).overflowY || ''; }
        catch (e) { return false; }
        if (!/(auto|scroll)/.test(oy)) return false;
        if (!(el.scrollHeight > el.clientHeight + 50)) return false;
        // the chat list is a big scroller too; it is full
        // of chat links and never holds the composer column
        if (el.querySelectorAll('a[href*="/chat/"]').length >= 3)
          return false;
        return true;
      });
    let best = null, bestN = -1;
    cands.forEach(el => {
      const n = niMessagesIn(el).length;
      if (n > bestN) { bestN = n; best = el; }
    });
    niScrollerCache = best;
    return best;
  };
  const niKeyed = () => {
    const s = niScroller();
    if (!s) return [];
    return niMessagesIn(s).map((el, i) =>
      ({ el, key: niKeyOf(el, i), i }));
  };

  // ---- landing + place preservation --------------------------
  // Land through the scroll module when it is alive (its
  // land() is the rule-1/rule-3 move); direct assignment
  // is the fallback, exactly like the toolbox's landScroll.
  const niLand = (s, top) => {
    const api = window.__museScroll337;
    if (api && typeof api.land === 'function') {
      api.land(s, top);
      return;
    }
    // v3.54: the fallback write is instant too (see
    // setTopInstant in the scroll module): a scroller
    // with smooth scroll-behavior must not animate
    // this landing either.
    const prevBehavior = s.style.scrollBehavior;
    s.style.scrollBehavior = 'auto';
    s.scrollTop = top;
    s.style.scrollBehavior = prevBehavior || '';
  };
  const niFarTop = s => {
    const api = window.__museScroll337;
    if (api && typeof api.farTop === 'function')
      return api.farTop(s);
    return 0;
  };
  const niJumpToEl = el => {
    const s = niScroller();
    if (s && el) {
      const delta = el.getBoundingClientRect().top -
                    s.getBoundingClientRect().top;
      niLand(s, s.scrollTop + delta - 8);
    }
    if (el) {
      el.classList.add('muse-ni-flash');
      setTimeout(() => el.classList.remove('muse-ni-flash'), 1600);
    }
  };
  // The reading anchor: first message whose bottom edge is
  // below the scroller's top edge, plus its offset.
  const niAnchor = () => {
    const s = niScroller();
    if (!s) return null;
    const sr = s.getBoundingClientRect();
    const km = niKeyed();
    for (const m of km) {
      const r = m.el.getBoundingClientRect();
      if (r.bottom > sr.top)
        return { key: m.key, el: m.el, off: r.top - sr.top, s };
    }
    return null;
  };
  // Run fn, then put the anchor back at its exact offset
  // if the mutation moved it (the toolbox jumpToEl delta,
  // applied defensively; a hidden anchor simply means no
  // write — never a guess).
  const niWithPlace = fn => {
    const a = niAnchor();
    fn();
    if (!a) return;
    const km = niKeyed();
    const t = km.find(m => m.el === a.el) ||
              niFindByKey(km, a.key);
    if (!t) return;
    const d = t.el.getBoundingClientRect().top -
              a.s.getBoundingClientRect().top;
    const delta = d - a.off;
    if (delta) niLand(a.s, a.s.scrollTop + delta);
  };
  const niSleep = ms => new Promise(r => setTimeout(r, ms));

  // ---- per-conversation view state ---------------------------
  const niConv = () => {
    const ck = niConvKey();
    if (!ni.convs[ck])
      ni.convs[ck] = { hidden: {}, fades: {}, decayed: {},
        pins: {}, bundles: {}, order: null };
    const cs = ni.convs[ck];
    if (!cs.hidden) cs.hidden = {};
    if (!cs.fades) cs.fades = {};
    if (!cs.decayed) cs.decayed = {};
    if (!cs.pins) cs.pins = {};
    if (!cs.bundles) cs.bundles = {};
    if (!('order' in cs)) cs.order = null;
    return cs;
  };
  const niBundleOf = (cs, key) => {
    for (const id of Object.keys(cs.bundles)) {
      const b = cs.bundles[id];
      if (b && b.keys && b.keys.indexOf(key) !== -1)
        return { id, b };
    }
    return null;
  };
  const niFadeLevel = (cs, key) =>
    cs.pins[key] ? 0 : (cs.fades[key] || 0);

  // ---- toast + progress note ---------------------------------
  let niToastEl = null, niToastTimer = 0;
  const niToast = msg => {
    if (!niToastEl || !niToastEl.isConnected) {
      niToastEl = document.createElement('div');
      niToastEl.setAttribute('data-muse-ui', 'ni-toast');
      niToastEl.className = 'muse-ni-toast';
      document.body.appendChild(niToastEl);
    }
    niToastEl.textContent = msg;
    niToastEl.style.display = 'block';
    clearTimeout(niToastTimer);
    niToastTimer = setTimeout(() => {
      niToastEl.style.display = 'none';
    }, 3400);
  };
  let niProgEl = null;
  const niProgress = msg => {
    if (!msg) {
      if (niProgEl) niProgEl.style.display = 'none';
      return;
    }
    if (!niProgEl || !niProgEl.isConnected) {
      niProgEl = document.createElement('div');
      niProgEl.setAttribute('data-muse-ui', 'ni-progress');
      niProgEl.className = 'muse-ni-progress';
      document.body.appendChild(niProgEl);
    }
    niProgEl.textContent = msg;
    niProgEl.style.display = 'block';
  };

  // ---- styles --------------------------------------------------
  const niStyle = document.createElement('style');
  niStyle.textContent =
    '.muse-ni-toast{position:fixed;left:50%;bottom:84px;' +
      'transform:translateX(-50%);z-index:99999;max-width:70vw;' +
      'padding:8px 14px;border-radius:10px;font:13px system-ui;' +
      'background:rgba(20,20,24,.92);color:#f2f2f2;display:none;' +
      'box-shadow:0 4px 18px rgba(0,0,0,.35)}' +
    '.muse-ni-progress{position:fixed;left:50%;top:64px;' +
      'transform:translateX(-50%);z-index:99999;padding:6px 12px;' +
      'border-radius:999px;font:12px system-ui;display:none;' +
      'background:rgba(20,20,24,.88);color:#f2f2f2}' +
    '.muse-ni-launcher{position:fixed;right:14px;bottom:150px;' +
      'z-index:99998;width:34px;height:34px;border-radius:50%;' +
      'border:1px solid rgba(127,127,127,.5);cursor:pointer;' +
      'background:rgba(127,127,127,.18);color:inherit;' +
      'font-size:16px;line-height:1}' +
    '.muse-ni-panel{position:fixed;right:14px;bottom:192px;' +
      'z-index:99998;width:320px;max-width:92vw;max-height:70vh;' +
      'overflow-y:auto;padding:12px 14px;border-radius:12px;' +
      'font:13px system-ui;display:none;' +
      'background:rgba(24,24,30,.97);color:#eee;' +
      'border:1px solid rgba(127,127,127,.4);' +
      'box-shadow:0 8px 28px rgba(0,0,0,.4)}' +
    '.muse-ni-panel h4{margin:10px 0 6px;font-size:12px;' +
      'text-transform:uppercase;letter-spacing:.06em;opacity:.75}' +
    '.muse-ni-panel h4:first-child{margin-top:0}' +
    '.muse-ni-panel button{cursor:pointer;border-radius:7px;' +
      'border:1px solid rgba(127,127,127,.45);padding:4px 9px;' +
      'background:rgba(127,127,127,.16);color:inherit;font:12px system-ui}' +
    '.muse-ni-panel input[type="text"],' +
    '.muse-ni-panel input[type="number"]{width:100%;' +
      'box-sizing:border-box;margin:3px 0;padding:5px 8px;' +
      'border-radius:7px;border:1px solid rgba(127,127,127,.45);' +
      'background:rgba(255,255,255,.08);color:inherit;font:12px system-ui}' +
    '.muse-ni-panel input[type="number"]{width:76px}' +
    '.muse-ni-row{display:flex;gap:6px;flex-wrap:wrap;' +
      'align-items:center;margin:4px 0}' +
    '.muse-ni-note{font-size:11px;opacity:.75;margin:4px 0}' +
    '.muse-ni-trayrow,.muse-ni-logrow{display:flex;gap:6px;' +
      'align-items:baseline;justify-content:space-between;' +
      'padding:3px 0;border-bottom:1px solid rgba(127,127,127,.18)}' +
    '.muse-ni-trayrow span,.muse-ni-logrow span{overflow:hidden;' +
      'text-overflow:ellipsis;white-space:nowrap;flex:1}' +
    '.muse-ni-msg{position:relative}' +
    '.muse-ni-strip{position:absolute;top:26px;right:4px;' +
      'display:flex;gap:2px;opacity:0;transition:opacity .15s;z-index:5}' +
    '.muse-msg:hover .muse-ni-strip,.muse-ni-msg:hover .muse-ni-strip,' +
    '.muse-ni-strip:focus-within{opacity:1}' +
    '.muse-ni-sbtn{width:20px;height:20px;padding:0;cursor:pointer;' +
      'border:1px solid rgba(127,127,127,.45);border-radius:6px;' +
      'background:rgba(127,127,127,.16);color:inherit;font-size:11px;' +
      'line-height:1}' +
    '.muse-ni-grip{width:16px;height:20px;cursor:grab;' +
      'text-align:center;font-size:11px;line-height:20px;opacity:.7;' +
      'touch-action:none;user-select:none}' +
    '.muse-ni-faded-1{opacity:.6}' +
    '.muse-ni-faded-2{opacity:.3}' +
    '.muse-ni-faded-1:hover,.muse-ni-faded-2:hover{opacity:1}' +
    '.muse-ni-pinned{box-shadow:inset 3px 0 0 rgba(255,180,0,.85)}' +
    '.muse-ni-selected{outline:2px solid rgba(90,160,255,.8);' +
      'outline-offset:-2px}' +
    '.muse-ni-dragging{opacity:.65}' +
    '.muse-ni-droptarget{outline:2px dashed rgba(90,160,255,.9);' +
      'outline-offset:-2px}' +
    '.muse-ni-ph{margin:4px 0;padding:6px 10px;border-radius:8px;' +
      'font:12px system-ui;background:rgba(127,127,127,.14);' +
      'border:1px dashed rgba(127,127,127,.4);display:flex;' +
      'gap:8px;align-items:center;justify-content:space-between}' +
    '.muse-ni-ph-slim{padding:1px 10px;font-size:10px;opacity:.65}' +
    '.muse-ni-ph button,.muse-ni-card button{cursor:pointer;' +
      'border-radius:6px;border:1px solid rgba(127,127,127,.45);' +
      'padding:2px 8px;background:rgba(127,127,127,.16);' +
      'color:inherit;font:11px system-ui}' +
    '.muse-ni-card{margin:6px 0;padding:8px 10px;border-radius:10px;' +
      'font:13px system-ui;background:rgba(127,127,127,.12);' +
      'border:1px solid rgba(127,127,127,.45)}' +
    '.muse-ni-cardhead{display:flex;gap:8px;align-items:center;' +
      'justify-content:space-between}' +
    '.muse-ni-cardtitle{font-weight:600}' +
    '.muse-ni-bytag{font-size:10px;padding:1px 6px;border-radius:999px;' +
      'background:rgba(90,160,255,.25);border:1px solid rgba(90,160,255,.6)}' +
    '.muse-ni-cardbody{margin-top:6px;white-space:pre-wrap;' +
      'font-size:12px;opacity:.92}' +
    '.muse-ni-popwrap{position:fixed;inset:0;z-index:99997;' +
      'background:rgba(0,0,0,.55);display:flex;align-items:center;' +
      'justify-content:center}' +
    '.muse-ni-popcard{max-width:min(860px,92vw);max-height:86vh;' +
      'overflow-y:auto;padding:18px 20px;border-radius:14px;' +
      'background:#1d1d22;color:#eee;font:14px system-ui;' +
      'box-shadow:0 12px 40px rgba(0,0,0,.5)}' +
    '.muse-ni-popcard .muse-ni-strip{display:none}' +
    '.muse-ni-flash{animation:museNiFlash 1.6s ease-out}' +
    '@keyframes museNiFlash{0%{background:rgba(255,200,60,.45)}' +
      '100%{background:transparent}}';
  document.head.appendChild(niStyle);

  // ---- transient (never persisted) ---------------------------
  const niExpanded = new Set();   // bundle ids shown open
  const niSelected = new Set();   // keys in select mode
  let niSelMode = false;
  let niPopState = null;          // {key, scrollTop}
  let niSeq = 0;
  const niNewId = p => p + Date.now().toString(36) +
    (niSeq++).toString(36);

  // ---- the verbs (each persists, then re-applies) ------------
  const niHide = (key, by) => {
    const cs = niConv();
    cs.hidden[key] = { at: Date.now(), by: by || 'me' };
    niSave();
    niWithPlace(() => niApply());
  };
  const niUnhide = key => {
    const cs = niConv();
    if (!cs.hidden[key]) return;
    delete cs.hidden[key];
    niSave();
    niWithPlace(() => niApply());
  };
  const niSetFade = (key, level) => {
    const cs = niConv();
    if (level > 0) cs.fades[key] = level;
    else delete cs.fades[key];
    delete cs.decayed[key];
    niSave();
    niApply();
  };
  const niFadeCycle = key => {
    const cs = niConv();
    if (cs.pins[key]) {
      niToast('that message is pinned — pinned messages resist fade');
      return;
    }
    const next = ((cs.fades[key] || 0) + 1) % 3;
    niSetFade(key, next);
    niToast(next === 0 ? 'fade cleared'
      : 'faded to ' + (next === 1 ? '60%' : '30%') +
        ' — hover restores it fully');
  };
  const niFadeAbove = () => {
    const a = niAnchor();
    const km = niKeyed();
    if (!a || !km.length) { niToast('no reading position found'); return; }
    const cs = niConv();
    let n = 0;
    for (const m of km) {
      if (m.el === a.el) break;
      if (!cs.pins[m.key] && !cs.hidden[m.key] &&
          !niBundleOf(cs, m.key)) {
        if (cs.fades[m.key] !== 1) { cs.fades[m.key] = 1; n++; }
      }
    }
    niSave();
    niApply();
    niToast(n ? 'faded ' + n + ' message(s) above to 60%'
              : 'nothing above left to fade');
  };
  const niSetPin = (key, on) => {
    const cs = niConv();
    if (on) cs.pins[key] = true;
    else delete cs.pins[key];
    niSave();
    niApply();
  };
  const niCombine = (keys, opts) => {
    opts = opts || {};
    const cs = niConv();
    const km = niKeyed();
    const ordered = km.filter(m => keys.indexOf(m.key) !== -1)
      .map(m => m.key);
    const rest = keys.filter(k => ordered.indexOf(k) === -1);
    const all = ordered.concat(rest);
    if (all.length < 2) {
      niToast('combine needs at least two messages');
      return null;
    }
    // a message lives in one bundle: pull members out of
    // any bundle they already belong to (an emptied
    // bundle dissolves)
    all.forEach(k => {
      const cur = niBundleOf(cs, k);
      if (cur) {
        cur.b.keys = cur.b.keys.filter(x => x !== k);
        if (cur.b.keys.length < 2) delete cs.bundles[cur.id];
      }
    });
    const id = niNewId('b');
    cs.bundles[id] = { keys: all, kind: 'stack',
      by: opts.by || 'me', at: Date.now(),
      label: opts.label || '' };
    niSave();
    niWithPlace(() => niApply());
    return id;
  };
  const niUncombine = id => {
    const cs = niConv();
    if (!cs.bundles[id]) return;
    delete cs.bundles[id];
    niExpanded.delete(id);
    niSave();
    niWithPlace(() => niApply());
  };
  const niResultCard = (keys, title, text, by) => {
    const cs = niConv();
    const km = niKeyed();
    const ordered = km.filter(m => keys.indexOf(m.key) !== -1)
      .map(m => m.key);
    const all = ordered.concat(
      keys.filter(k => ordered.indexOf(k) === -1));
    if (!all.length) return null;
    all.forEach(k => {
      const cur = niBundleOf(cs, k);
      if (cur) {
        cur.b.keys = cur.b.keys.filter(x => x !== k);
        if (cur.b.keys.length < 2) delete cs.bundles[cur.id];
      }
    });
    const id = niNewId('r');
    cs.bundles[id] = { keys: all, kind: 'result',
      by: by || 'bobbi', at: Date.now(),
      title: title || 'Batch result', text: text || '' };
    niSave();
    niWithPlace(() => niApply());
    return id;
  };
  // Order is a list of keys in display order; messages not
  // listed keep their relative order after the listed ones.
  const niMove = (key, targetKey, before) => {
    const cs = niConv();
    const km = niKeyed();
    const base = cs.order ? cs.order.slice()
      : km.map(m => m.key);
    const from = base.indexOf(key);
    if (from === -1) base.push(key);
    else base.splice(from, 1);
    let at = base.indexOf(targetKey);
    if (at === -1) at = before ? 0 : base.length;
    else if (!before) at += 1;
    base.splice(at, 0, key);
    cs.order = base;
    niSave();
    niApply();
  };
  const niResetView = () => {
    const ck = niConvKey();
    delete ni.convs[ck];
    niExpanded.clear();
    niSelected.clear();
    niClosePop(true);
    niSave();
    niApply();
    niToast('view reset — the stream is exactly as the app made it');
  };

  // ---- POP -----------------------------------------------------
  let niPopEl = null;
  const niClosePop = silent => {
    if (niPopEl) { niPopEl.remove(); niPopEl = null; }
    if (niPopState) {
      const st = niPopState;
      niPopState = null;
      // pop back restores the recorded place to the pixel —
      // but only if something actually moved it while the
      // card was up; an untouched stream is never written.
      const s = niScroller();
      if (s && s.scrollTop !== st.scrollTop)
        niLand(s, st.scrollTop);
    }
    if (!silent) niApply();
  };
  const niPop = key => {
    const km = niKeyed();
    const t = niFindByKey(km, key);
    if (!t) { niToast('that message is not loaded right now'); return; }
    niClosePop(true);
    const s = niScroller();
    niPopState = { key: t.key,
      scrollTop: s ? s.scrollTop : 0 };
    const wrap = document.createElement('div');
    wrap.className = 'muse-ni-popwrap';
    wrap.setAttribute('data-muse-ui', 'ni-pop');
    const card = document.createElement('div');
    card.className = 'muse-ni-popcard';
    const clone = t.el.cloneNode(true);
    clone.removeAttribute('id');
    clone.querySelectorAll('[data-muse-ui]').forEach(n => n.remove());
    clone.style.display = '';
    clone.style.opacity = '';
    clone.classList.remove('muse-ni-faded-1', 'muse-ni-faded-2');
    card.appendChild(clone);
    const back = document.createElement('button');
    back.type = 'button';
    back.id = 'niPopBack';
    back.textContent = 'Pop back';
    back.style.marginTop = '12px';
    back.addEventListener('mousedown', e => e.preventDefault());
    back.addEventListener('click', () => niClosePop());
    card.appendChild(back);
    wrap.appendChild(card);
    // clicking the dimmed backdrop pops back; clicking the
    // card itself does not (and neither moves focus — the
    // composer keeps it throughout)
    wrap.addEventListener('mousedown', e => {
      if (e.target === wrap) niClosePop();
    });
    document.body.appendChild(wrap);
    niPopEl = wrap;
  };

  // ---- per-message strips --------------------------------------
  const niMkBtn = (act, key, glyph, title) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'muse-ni-sbtn';
    b.setAttribute('data-ni-act', act);
    b.setAttribute('data-ni-key', key);
    b.textContent = glyph;
    b.title = title;
    // the v3.49 press guard, applied at the source: the
    // press is stopped before focus can move; the click
    // still lands.
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      if (act === 'pop') niPop(key);
      else if (act === 'fade') niFadeCycle(key);
      else if (act === 'hide') {
        niHide(key, 'me');
        niToast('message hidden — undo from its placeholder or the tray');
      } else if (act === 'pin') {
        const cs = niConv();
        niSetPin(key, !cs.pins[key]);
      } else if (act === 'sel') {
        if (niSelected.has(key)) niSelected.delete(key);
        else niSelected.add(key);
        niApply();
        niRenderPanel();
      }
    });
    return b;
  };
  const niAttachStrip = (el, key) => {
    for (const ch of el.children)
      if (ch.classList && ch.classList.contains('muse-ni-strip'))
        return;
    const strip = document.createElement('span');
    strip.className = 'muse-ni-strip';
    strip.setAttribute('data-muse-ui', 'ni-strip');
    const grip = document.createElement('span');
    grip.className = 'muse-ni-grip';
    grip.setAttribute('data-ni-grip', '1');
    grip.setAttribute('data-ni-key', key);
    grip.textContent = '\u283f';
    grip.title = 'Drag: onto a message to combine, past a ' +
      'message to reorder (touch: long-press first)';
    strip.appendChild(grip);
    strip.appendChild(niMkBtn('pop', key, '\u2922',
      'Pop into a focused card'));
    strip.appendChild(niMkBtn('fade', key, '\u25d0',
      'Fade a step (100 \u2192 60 \u2192 30 \u2192 100)'));
    strip.appendChild(niMkBtn('hide', key, '\u2715',
      'Hide (a local view — never a deletion)'));
    strip.appendChild(niMkBtn('pin', key, '\u{1F4CC}',
      'Pin — resists fade'));
    strip.appendChild(niMkBtn('sel', key, '\u25a3',
      'Select for combining'));
    el.appendChild(strip);
    el.classList.add('muse-ni-msg');
  };

  // ---- apply: reconcile the DOM with the state ---------------
  const niSnippet = (el, key) => {
    const t = niCleanText(el).slice(0, 64);
    return t || ('message ' + String(key).split(':')[0]);
  };
  const niApply = () => {
    if (ni.layerOff) return; // off means off: nothing applied
    const km = niKeyed();
    const cs = niConv();
    const s = niScroller();
    // placeholders + cards from a previous apply
    const stalePh = new Map();
    const staleCard = new Map();
    if (s) {
      s.querySelectorAll('[data-ni-ph]').forEach(n =>
        stalePh.set(n.getAttribute('data-ni-ph'), n));
      s.querySelectorAll('[data-ni-card]').forEach(n =>
        staleCard.set(n.getAttribute('data-ni-card'), n));
    }
    const usedPh = new Set(), usedCard = new Set();
    for (const m of km) {
      const bundled = niBundleOf(cs, m.key);
      const inCollapsed = bundled && !niExpanded.has(bundled.id);
      const wantHide = !!cs.hidden[m.key] || !!inCollapsed;
      const isHidden = m.el.style.display === 'none';
      if (wantHide && !isHidden) m.el.style.display = 'none';
      if (!wantHide && isHidden &&
          m.el.getAttribute('data-ni-washidden') === '1')
        m.el.style.display = '';
      if (wantHide) m.el.setAttribute('data-ni-washidden', '1');
      else m.el.removeAttribute('data-ni-washidden');
      // fade (pinned resists) + pin + selection paint
      const lv = niFadeLevel(cs, m.key);
      m.el.classList.toggle('muse-ni-faded-1', lv === 1);
      m.el.classList.toggle('muse-ni-faded-2', lv === 2);
      m.el.classList.toggle('muse-ni-pinned', !!cs.pins[m.key]);
      m.el.classList.toggle('muse-ni-selected',
        niSelected.has(m.key));
      // the hide placeholder (bundle members get the card
      // instead — the card IS their placeholder)
      if (cs.hidden[m.key] && !bundled) {
        let ph = stalePh.get(m.key);
        if (!ph) {
          ph = document.createElement('div');
          ph.className = 'muse-ni-ph';
          ph.setAttribute('data-muse-ui', 'ni-ph');
          ph.setAttribute('data-ni-ph', m.key);
          const label = document.createElement('span');
          label.textContent = 'message hidden' +
            (cs.hidden[m.key].by === 'bobbi' ? ' by Bobbi' : '') +
            ' — ' + niSnippet(m.el, m.key);
          const undo = document.createElement('button');
          undo.type = 'button';
          undo.textContent = 'Undo';
          undo.setAttribute('data-ni-undo', m.key);
          undo.addEventListener('mousedown',
            e => e.preventDefault());
          undo.addEventListener('click', () => niUnhide(m.key));
          ph.appendChild(label);
          ph.appendChild(undo);
          setTimeout(() => ph.classList.add('muse-ni-ph-slim'),
            6000);
        }
        usedPh.add(m.key);
        if (ph.parentElement !== m.el.parentElement ||
            ph.previousElementSibling !== m.el)
          m.el.after(ph);
      }
      // order: CSS order only — DOM order (and so every
      // key's index half) never moves
      if (cs.order) {
        const pos = cs.order.indexOf(m.key);
        m.el.style.order = pos === -1
          ? String(100000 + m.i) : String(pos);
      } else if (m.el.style.order)
        m.el.style.order = '';
      if (!ni.layerOff) niAttachStrip(m.el, m.key);
    }
    // bundle cards, one per bundle, before its first member
    for (const id of Object.keys(cs.bundles)) {
      const b = cs.bundles[id];
      if (!b || !b.keys || !b.keys.length) continue;
      const first = km.find(m => m.key === b.keys[0]) ||
        niFindByKey(km, b.keys[0]);
      if (!first) continue;
      let card = staleCard.get(id);
      if (!card) {
        card = document.createElement('div');
        card.className = 'muse-ni-card';
        card.setAttribute('data-muse-ui', 'ni-card');
        card.setAttribute('data-ni-card', id);
      }
      usedCard.add(id);
      // rebuild the card's contents (cheap, and always true)
      card.textContent = '';
      const head = document.createElement('div');
      head.className = 'muse-ni-cardhead';
      const title = document.createElement('span');
      title.className = 'muse-ni-cardtitle';
      title.textContent = b.kind === 'result'
        ? (b.title || 'Batch result')
        : '\u25b8 ' + b.keys.length + ' messages';
      head.appendChild(title);
      if (b.by === 'bobbi') {
        const tag = document.createElement('span');
        tag.className = 'muse-ni-bytag';
        tag.textContent = b.kind === 'result'
          ? 'result card by Bobbi' : 'combined by Bobbi';
        head.appendChild(tag);
      }
      const btns = document.createElement('span');
      const exp = document.createElement('button');
      exp.type = 'button';
      exp.textContent = niExpanded.has(id) ? 'Collapse' : 'Expand';
      exp.setAttribute('data-ni-expand', id);
      exp.addEventListener('mousedown', e => e.preventDefault());
      exp.addEventListener('click', () => {
        if (niExpanded.has(id)) niExpanded.delete(id);
        else niExpanded.add(id);
        niApply();
      });
      const unb = document.createElement('button');
      unb.type = 'button';
      unb.textContent = b.kind === 'result'
        ? 'Remove card' : 'Uncombine';
      unb.setAttribute('data-ni-uncombine', id);
      unb.addEventListener('mousedown', e => e.preventDefault());
      unb.addEventListener('click', () => niUncombine(id));
      btns.appendChild(exp);
      btns.appendChild(unb);
      head.appendChild(btns);
      card.appendChild(head);
      if (b.kind === 'result' && b.text) {
        const body = document.createElement('div');
        body.className = 'muse-ni-cardbody';
        body.textContent = b.text;
        card.appendChild(body);
      }
      if (card.parentElement !== first.el.parentElement ||
          card.nextElementSibling !== first.el)
        first.el.before(card);
    }
    stalePh.forEach((n, k) => { if (!usedPh.has(k)) n.remove(); });
    staleCard.forEach((n, k) => { if (!usedCard.has(k)) n.remove(); });
    niRenderTray(km, cs);
  };

  // ---- the panel (launcher + Novel panel) ---------------------
  let niPanel = null, niTrayEl = null, niLogEl = null,
      niPollEl = null, niCombineBtn = null, niLayerBtn = null,
      niSelBtn = null, niDecayBtn = null;
  const niGuard = b =>
    b.addEventListener('mousedown', e => e.preventDefault());
  const niBtn = (parent, id, text, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    if (id) b.id = id;
    b.textContent = text;
    niGuard(b);
    b.addEventListener('click', onClick);
    parent.appendChild(b);
    return b;
  };
  const niRenderTray = (km, cs) => {
    if (!niTrayEl) return;
    km = km || niKeyed();
    cs = cs || niConv();
    niTrayEl.textContent = '';
    const keys = Object.keys(cs.hidden);
    if (!keys.length) {
      const d = document.createElement('div');
      d.className = 'muse-ni-note';
      d.textContent = 'nothing hidden in this conversation';
      niTrayEl.appendChild(d);
      return;
    }
    keys.forEach(key => {
      const row = document.createElement('div');
      row.className = 'muse-ni-trayrow';
      const t = niFindByKey(km, key);
      const label = document.createElement('span');
      label.textContent = (cs.hidden[key].by === 'bobbi'
        ? '[Bobbi] ' : '') +
        (t ? niSnippet(t.el, key) : 'message ' + key.split(':')[0]);
      const r = document.createElement('button');
      r.type = 'button';
      r.textContent = 'Restore';
      r.setAttribute('data-ni-restore', key);
      niGuard(r);
      r.addEventListener('click', () => niUnhide(key));
      row.appendChild(label);
      row.appendChild(r);
      niTrayEl.appendChild(row);
    });
  };
  const niRenderLog = () => {
    if (!niLogEl) return;
    niLogEl.textContent = '';
    const rows = ni.bobbiLog.slice(-8).reverse();
    if (!rows.length) {
      const d = document.createElement('div');
      d.className = 'muse-ni-note';
      d.textContent = 'no Bobbi actions applied yet';
      niLogEl.appendChild(d);
      return;
    }
    rows.forEach(en => {
      const row = document.createElement('div');
      row.className = 'muse-ni-logrow';
      const label = document.createElement('span');
      label.textContent = new Date(en.at).toLocaleTimeString() +
        ' — ' + en.summary + (en.undone ? ' (undone)' : '');
      row.appendChild(label);
      niLogEl.appendChild(row);
    });
  };
  const niRenderPanel = () => {
    if (niLayerBtn)
      niLayerBtn.textContent = 'Layer: ' + (ni.layerOff ? 'OFF' : 'ON');
    if (niSelBtn)
      niSelBtn.textContent = 'Select mode: ' + (niSelMode ? 'ON' : 'OFF');
    if (niCombineBtn)
      niCombineBtn.textContent =
        'Combine selected (' + niSelected.size + ')';
    if (niDecayBtn)
      niDecayBtn.textContent =
        'Decay fade: ' + (ni.decayOn ? 'ON' : 'OFF') +
        ' (default off)';
    niRenderTray();
    niRenderLog();
  };
  const niBuildPanel = () => {
    if (niPanel && niPanel.isConnected) return niPanel;
    const launcher = document.createElement('button');
    launcher.type = 'button';
    launcher.className = 'muse-ni-launcher';
    launcher.setAttribute('data-muse-ui', 'ni-launcher');
    launcher.id = 'niLauncher';
    launcher.textContent = '\u2726';
    launcher.title = 'Novel interfaces (v' + NI_V + ')';
    niGuard(launcher);
    launcher.addEventListener('click', () => {
      niBuildPanel();
      niPanel.style.display =
        niPanel.style.display === 'block' ? 'none' : 'block';
      niRenderPanel();
    });
    document.body.appendChild(launcher);
    const p = document.createElement('div');
    p.className = 'muse-ni-panel';
    p.setAttribute('data-muse-ui', 'ni-panel');
    p.id = 'niPanel';
    const h = document.createElement('h4');
    h.textContent = 'Novel interfaces — view layer';
    p.appendChild(h);
    const row1 = document.createElement('div');
    row1.className = 'muse-ni-row';
    niLayerBtn = niBtn(row1, 'niLayerBtn', 'Layer: ON', () => {
      ni.layerOff = !ni.layerOff;
      niSave();
      if (ni.layerOff) niUnapply();
      else niApply();
      niRenderPanel();
      niToast(ni.layerOff
        ? 'novel layer off — the stream is exactly as the app made it'
        : 'novel layer on');
    });
    niBtn(row1, 'niResetBtn', 'Reset view', () => niResetView());
    p.appendChild(row1);
    const note1 = document.createElement('div');
    note1.className = 'muse-ni-note';
    note1.textContent = 'Everything here is local view state. ' +
      'Hide never deletes; Reset view restores the pristine stream.';
    p.appendChild(note1);
    const hj = document.createElement('h4');
    hj.textContent = 'Jump to N behind';
    p.appendChild(hj);
    const rowJ = document.createElement('div');
    rowJ.className = 'muse-ni-row';
    const nIn = document.createElement('input');
    nIn.type = 'number';
    nIn.id = 'niJumpN';
    nIn.min = '1';
    nIn.value = '50';
    rowJ.appendChild(nIn);
    niBtn(rowJ, 'niJumpBehindBtn', 'Jump behind', () => {
      const n = parseInt(nIn.value, 10);
      if (n > 0) niJumpBehind(n, false);
      else niToast('enter how many messages behind first');
    });
    niBtn(rowJ, 'niJumpEndBtn', 'N from the end', () => {
      const n = parseInt(nIn.value, 10);
      if (n > 0) niJumpBehind(n, true);
      else niToast('enter a number first');
    });
    p.appendChild(rowJ);
    const rowF = document.createElement('div');
    rowF.className = 'muse-ni-row';
    niBtn(rowF, 'niFadeAboveBtn', 'Fade all above', () => niFadeAbove());
    niSelBtn = niBtn(rowF, 'niSelBtn', 'Select mode: OFF', () => {
      niSelMode = !niSelMode;
      if (!niSelMode) niSelected.clear();
      niApply();
      niRenderPanel();
    });
    niCombineBtn = niBtn(rowF, 'niCombineSelBtn',
      'Combine selected (0)', () => {
        if (niSelected.size < 2) {
          niToast('select at least two messages first');
          return;
        }
        const id = niCombine([...niSelected], { by: 'me' });
        if (id) {
          niSelected.clear();
          niApply();
          niRenderPanel();
          niToast('combined — expand the card to see the originals');
        }
      });
    p.appendChild(rowF);
    const rowD = document.createElement('div');
    rowD.className = 'muse-ni-row';
    niDecayBtn = niBtn(rowD, 'niDecayBtn', 'Decay fade: OFF', () => {
      ni.decayOn = !ni.decayOn;
      if (!ni.decayOn) {
        // decay gives back exactly what decay took
        const cs = niConv();
        Object.keys(cs.decayed).forEach(k => {
          if (cs.fades[k] === 1) delete cs.fades[k];
          delete cs.decayed[k];
        });
      }
      niSave();
      niApply();
      niRenderPanel();
    });
    p.appendChild(rowD);
    const ht = document.createElement('h4');
    ht.textContent = 'Hidden tray';
    p.appendChild(ht);
    niTrayEl = document.createElement('div');
    niTrayEl.id = 'niTray';
    p.appendChild(niTrayEl);
    const rowT = document.createElement('div');
    rowT.className = 'muse-ni-row';
    niBtn(rowT, 'niRestoreAllBtn', 'Restore all', () => {
      const cs = niConv();
      Object.keys(cs.hidden).forEach(k => delete cs.hidden[k]);
      niSave();
      niWithPlace(() => niApply());
      niToast('all hidden messages restored');
    });
    p.appendChild(rowT);
    const hb = document.createElement('h4');
    hb.textContent = "Bobbi's hands — control channel";
    p.appendChild(hb);
    const noteB = document.createElement('div');
    noteB.className = 'muse-ni-note';
    noteB.textContent = 'Bobbi queues view actions at a local ' +
      'bridge; this script polls it, applies them here, logs ' +
      'them, marks them, and can undo them. The script never ' +
      'parses typed chat commands — Bobbi is the processor.';
    p.appendChild(noteB);
    const urlIn = document.createElement('input');
    urlIn.type = 'text';
    urlIn.id = 'niBridgeUrl';
    urlIn.placeholder = 'bridge URL (e.g. http://127.0.0.1:8765/actions)';
    urlIn.value = ni.bridge.url || '';
    p.appendChild(urlIn);
    const tokIn = document.createElement('input');
    tokIn.type = 'text';
    tokIn.id = 'niBridgeToken';
    tokIn.placeholder = 'bridge token';
    tokIn.value = ni.bridge.token || '';
    p.appendChild(tokIn);
    const rowB = document.createElement('div');
    rowB.className = 'muse-ni-row';
    niBtn(rowB, 'niBridgeSave', 'Save + poll now', () => {
      ni.bridge.url = urlIn.value.trim();
      ni.bridge.token = tokIn.value;
      niSave();
      niToast(ni.bridge.url ? 'bridge saved — polling'
        : 'bridge cleared — polling off');
      niPoll();
    });
    niBtn(rowB, 'niUndoBobbiBtn', "Undo Bobbi's last action",
      () => niUndoBobbi());
    p.appendChild(rowB);
    niPollEl = document.createElement('div');
    niPollEl.id = 'niPollStatus';
    niPollEl.className = 'muse-ni-note';
    niPollEl.textContent = ni.bridge.url
      ? 'bridge: configured' : 'bridge: not configured';
    p.appendChild(niPollEl);
    niLogEl = document.createElement('div');
    niLogEl.id = 'niLog';
    p.appendChild(niLogEl);
    document.body.appendChild(p);
    niPanel = p;
    return p;
  };
  // Unapply: strip every DOM effect of the layer (state is
  // kept in the store; turning the layer back on restores it).
  const niUnapply = () => {
    const km = niKeyed();
    km.forEach(m => {
      if (m.el.getAttribute('data-ni-washidden') === '1')
        m.el.style.display = '';
      m.el.removeAttribute('data-ni-washidden');
      m.el.classList.remove('muse-ni-faded-1', 'muse-ni-faded-2',
        'muse-ni-pinned', 'muse-ni-selected');
      m.el.style.order = '';
      const strip = m.el.querySelector('.muse-ni-strip');
      if (strip) strip.remove();
    });
    const s = niScroller();
    if (s) s.querySelectorAll('[data-ni-ph], [data-ni-card]')
      .forEach(n => n.remove());
    niClosePop(true);
  };

  // ---- drag (handle only) + swipe ------------------------------
  // Drag starts ONLY from the grip. Mouse: after an 8px
  // intent threshold. Touch: after a 250ms long-press, so
  // scroll gestures (which move early) never become drags.
  // Nothing here ever preventDefaults: a drag is tracked,
  // the message is painted, the drop applies on release.
  let niDrag = null;
  const niDragStart = (key, x, y, touch, gripEl, pid) => {
    niDrag = { key, x0: x, y0: y, active: false,
      touch: !!touch, hoverKey: null, zone: null, el: null,
      pid: pid != null ? pid : null };
    if (touch) {
      niDrag.armTimer = setTimeout(() => {
        if (niDrag) niDrag.armed = true;
      }, 250);
    } else niDrag.armed = true;
    try {
      if (gripEl && gripEl.setPointerCapture && niDrag.pid != null)
        gripEl.setPointerCapture(niDrag.pid);
    } catch (e) { /* capture is a nicety */ }
  };
  const niDragMove = (x, y) => {
    if (!niDrag) return;
    const dx = x - niDrag.x0, dy = y - niDrag.y0;
    if (!niDrag.active) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      if (!niDrag.armed) { niDragCancel(); return; }
      niDrag.active = true;
      const km = niKeyed();
      const me = niFindByKey(km, niDrag.key);
      niDrag.el = me ? me.el : null;
      if (niDrag.el) niDrag.el.classList.add('muse-ni-dragging');
    }
    const km = niKeyed();
    let hover = null, zone = null;
    for (const m of km) {
      if (m.key === niDrag.key) continue;
      const r = m.el.getBoundingClientRect();
      if (y >= r.top && y <= r.bottom) {
        hover = m.key;
        const ratio = r.height > 0 ? (y - r.top) / r.height : 0.5;
        zone = ratio < 0.25 ? 'before'
          : ratio > 0.75 ? 'after' : 'onto';
        break;
      }
    }
    if (niDrag.hoverEl && niDrag.hoverEl !==
        (hover ? niFindByKey(km, hover).el : null))
      niDrag.hoverEl.classList.remove('muse-ni-droptarget');
    niDrag.hoverKey = hover;
    niDrag.zone = zone;
    niDrag.hoverEl = hover ? niFindByKey(km, hover).el : null;
    if (niDrag.hoverEl)
      niDrag.hoverEl.classList.add('muse-ni-droptarget');
  };
  const niDragEnd = () => {
    if (!niDrag) return;
    const d = niDrag;
    niDrag = null;
    if (d.armTimer) clearTimeout(d.armTimer);
    if (d.el) d.el.classList.remove('muse-ni-dragging');
    if (d.hoverEl) d.hoverEl.classList.remove('muse-ni-droptarget');
    if (!d.active || !d.hoverKey || d.hoverKey === d.key) return;
    if (d.zone === 'onto') {
      const id = niCombine([d.key, d.hoverKey], { by: 'me' });
      if (id) niToast('combined — the card holds both originals');
    } else {
      niMove(d.key, d.hoverKey, d.zone === 'before');
      niToast('moved — Reset view or drag back to undo');
    }
  };
  const niDragCancel = () => {
    if (!niDrag) return;
    if (niDrag.armTimer) clearTimeout(niDrag.armTimer);
    if (niDrag.el) niDrag.el.classList.remove('muse-ni-dragging');
    if (niDrag.hoverEl)
      niDrag.hoverEl.classList.remove('muse-ni-droptarget');
    niDrag = null;
  };
  // Swipe: a gesture front-end on the message body — clear
  // horizontal intent only (|dx| > 28 and > 2.2x |dy|),
  // past 90px on release: left hides, right pins. Every
  // swipe has a click twin on the strip.
  let niSwipe = null;
  const niWireMessage = el => {
    if (el.getAttribute('data-ni-wired') === '1') return;
    el.setAttribute('data-ni-wired', '1');
    el.addEventListener('pointerdown', e => {
      const grip = e.target.closest &&
        e.target.closest('[data-ni-grip]');
      if (grip) {
        niDragStart(grip.getAttribute('data-ni-key'),
          e.clientX, e.clientY,
          e.pointerType === 'touch', grip, e.pointerId);
        return;
      }
      if (e.target.closest &&
          e.target.closest('[data-muse-ui], a, button, input,' +
            ' textarea, [contenteditable]')) return;
      const key = el.dataset.museKey;
      if (!key) return;
      niSwipe = { key, x0: e.clientX, y0: e.clientY, on: false };
    });
    el.addEventListener('pointermove', e => {
      if (niDrag) { niDragMove(e.clientX, e.clientY); return; }
      if (!niSwipe) return;
      const dx = e.clientX - niSwipe.x0;
      const dy = e.clientY - niSwipe.y0;
      if (!niSwipe.on) {
        if (Math.abs(dx) > 28 && Math.abs(dx) > 2.2 * Math.abs(dy))
          niSwipe.on = true;
        else if (Math.abs(dy) > 28) { niSwipe = null; return; }
        else return;
      }
      el.style.transform = 'translateX(' + dx + 'px)';
    });
    const finish = e => {
      if (niDrag) { niDragEnd(); return; }
      if (!niSwipe) return;
      const sw = niSwipe;
      niSwipe = null;
      el.style.transform = '';
      if (!sw.on) return;
      const dx = e.clientX - sw.x0;
      if (dx < -90) {
        niHide(sw.key, 'me');
        niToast('hidden by swipe — undo from the placeholder');
      } else if (dx > 90) {
        const cs = niConv();
        niSetPin(sw.key, !cs.pins[sw.key]);
        niToast(cs.pins[sw.key] ? 'pinned — resists fade' : 'unpinned');
      }
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', () => {
      niDragCancel();
      if (niSwipe) { niSwipe = null; el.style.transform = ''; }
    });
  };

  // ---- Phase 3: jump to N behind ------------------------------
  // The dwell module's proven load hunt, pointed at a
  // count: park at the far end, nudge the app's scroll
  // listener, wait, recount — until N messages sit behind
  // the reading anchor or the beginning of the chat is
  // proven (same signature, three stale rounds). The
  // progress note never takes focus. Honest endings: if
  // fewer than N exist, everything loads, the jump lands
  // on the oldest message, and the note says exactly how
  // many behind exist. Clicking the jump button again
  // mid-hunt cancels and restores the starting scrollTop.
  let niJumpState = null;
  const niJumpBehind = async (n, fromEnd) => {
    n = Math.floor(Number(n) || 0);
    if (n < 1) { niToast('enter how many messages first'); return; }
    if (niJumpState) { niJumpState.cancelled = true; return; }
    const s = niScroller();
    if (!s) { niToast('message list not found on this page'); return; }
    const ck = niConvKey();
    const hunt = { cancelled: false };
    niJumpState = hunt;
    const startTop = s.scrollTop;
    const finish = msg => {
      niJumpState = null;
      niProgress('');
      if (msg) niToast(msg);
    };
    const topEl = () => {
      const km = niKeyed();
      const sr = s.getBoundingClientRect();
      for (const m of km)
        if (m.el.getBoundingClientRect().bottom > sr.top) return m.el;
      return km.length ? km[km.length - 1].el : null;
    };
    const anchor = topEl();
    const behindOf = () => {
      const km = niKeyed();
      if (!anchor) return km.length;
      const i = km.findIndex(m => m.el === anchor);
      return i === -1 ? km.length : i;
    };
    const sig = () => {
      const km = niKeyed();
      return s.scrollHeight + '|' + km.length + '|' +
        (km.length ? km[0].key : '');
    };
    const loadRound = async () => {
      niLand(s, niFarTop(s));
      try { s.dispatchEvent(new Event('scroll', { bubbles: true })); }
      catch (e) { /* the landing itself is the nudge */ }
      await niSleep(650);
    };
    if (!fromEnd) {
      let stale = 0, last = '';
      for (let round = 0; round < 120; round++) {
        if (hunt.cancelled) {
          niLand(s, startTop);
          return finish('jump cancelled — back where you were');
        }
        if (niConvKey() !== ck) return finish('');
        const b = behindOf();
        if (b >= n) {
          const km = niKeyed();
          niJumpToEl(km[b - n].el);
          return finish('jumped ' + n + ' behind');
        }
        niProgress('loading history\u2026 ' + b + ' of ' + n +
          ' behind — click Jump again to stop');
        const sg0 = sig();
        await loadRound();
        const sg = sig();
        if (sg === sg0 && sg === last) {
          if (++stale >= 3) break;
        } else stale = 0;
        last = sg;
      }
      const b = behindOf();
      const km = niKeyed();
      if (b >= n && km[b - n]) {
        niJumpToEl(km[b - n].el);
        return finish('jumped ' + n + ' behind');
      }
      if (km.length) niJumpToEl(km[0].el);
      return finish('only ' + Math.max(0, b) +
        ' behind exist — landed on the oldest');
    }
    // from the end: the total is only known once history
    // is fully loaded, so hunt to the proven beginning
    let staleE = 0, lastE = '';
    for (let round = 0; round < 120; round++) {
      if (hunt.cancelled) {
        niLand(s, startTop);
        return finish('jump cancelled — back where you were');
      }
      if (niConvKey() !== ck) return finish('');
      niProgress('loading history\u2026 ' + niKeyed().length +
        ' messages so far — click again to stop');
      const sg0 = sig();
      await loadRound();
      const sg = sig();
      if (sg === sg0 && sg === lastE) {
        if (++staleE >= 3) break;
      } else staleE = 0;
      lastE = sg;
    }
    const km = niKeyed();
    if (!km.length) return finish('no messages found');
    const back = km.length - 1;
    if (back < n) {
      niJumpToEl(km[0].el);
      return finish('only ' + back +
        ' behind the end exist — landed on the oldest');
    }
    niJumpToEl(km[km.length - 1 - n].el);
    return finish('jumped ' + n + ' from the end');
  };

  // ---- Phase 4: the control channel (client side) -------------
  // Bobbi queues view actions at a bridge endpoint; this
  // client polls it every few seconds and applies them.
  // Actions address messages by key (exact, else the
  // hash half — the dwell store's fallback). Every
  // application is logged with its undo record; undo
  // applies the inverse and marks the entry undone.
  const niResolve = a => {
    const km = niKeyed();
    const one = k => niFindByKey(km, k);
    return { km, one };
  };
  const niApplyRemote = a => {
    if (!a || !a.type) return false;
    const cs = niConv();
    const { one } = niResolve(a);
    const keyOf = raw => {
      const t = raw ? one(raw) : null;
      return t ? t.key : null;
    };
    let summary = '', undo = null;
    if (a.type === 'hide' || a.type === 'unhide') {
      const k = keyOf(a.key);
      if (!k) return false;
      if (a.type === 'hide') {
        if (cs.hidden[k]) return false;
        niHide(k, 'bobbi');
        undo = { t: 'unhide', key: k };
        summary = 'hid a message';
      } else {
        if (!cs.hidden[k]) return false;
        niUnhide(k);
        undo = { t: 'hide', key: k };
        summary = 'unhid a message';
      }
    } else if (a.type === 'fade') {
      const k = keyOf(a.key);
      if (!k) return false;
      const prev = cs.fades[k] || 0;
      niSetFade(k, Math.max(0, Math.min(2, a.level | 0)));
      undo = { t: 'fade', key: k, level: prev };
      summary = 'set fade to ' + (a.level | 0) + ' on a message';
    } else if (a.type === 'pin' || a.type === 'unpin') {
      const k = keyOf(a.key);
      if (!k) return false;
      niSetPin(k, a.type === 'pin');
      undo = { t: a.type === 'pin' ? 'unpin' : 'pin', key: k };
      summary = (a.type === 'pin' ? 'pinned' : 'unpinned') +
        ' a message';
    } else if (a.type === 'combine') {
      const keys = (a.keys || []).map(keyOf).filter(Boolean);
      if (keys.length < 2) return false;
      const id = niCombine(keys, { by: 'bobbi', label: a.label });
      if (!id) return false;
      undo = { t: 'uncombine', id };
      summary = 'combined ' + keys.length + ' messages';
    } else if (a.type === 'uncombine') {
      const k = keyOf(a.key);
      const cur = k ? niBundleOf(cs, k) : null;
      if (!cur) return false;
      const def = JSON.parse(JSON.stringify(cur.b));
      niUncombine(cur.id);
      undo = { t: 'restoreBundle', id: cur.id, bundle: def };
      summary = 'uncombined a stack';
    } else if (a.type === 'moveBefore' || a.type === 'moveAfter') {
      const k = keyOf(a.key);
      const tk = keyOf(a.beforeKey || a.afterKey || a.targetKey);
      if (!k || !tk) return false;
      const prevOrder = cs.order ? cs.order.slice() : null;
      niMove(k, tk, a.type === 'moveBefore');
      undo = { t: 'order', order: prevOrder };
      summary = 'reordered a message';
    } else if (a.type === 'result') {
      const keys = (a.keys || []).map(keyOf).filter(Boolean);
      if (!keys.length) return false;
      const id = niResultCard(keys, a.title, a.text, 'bobbi');
      if (!id) return false;
      undo = { t: 'uncombine', id };
      summary = 'inserted a result card over ' + keys.length +
        ' message(s)';
    } else if (a.type === 'reset') {
      niResetView();
      summary = 'reset the view';
      undo = null; // a reset is a floor, not an undoable step
    } else {
      return false; // unknown action: never guess
    }
    ni.bobbiLog.push({ id: a.id || niNewId('a'),
      at: Date.now(), type: a.type, summary, undo,
      undone: false });
    if (ni.bobbiLog.length > 50) ni.bobbiLog.splice(0,
      ni.bobbiLog.length - 50);
    niSave();
    niRenderLog();
    return true;
  };
  const niApplyUndo = u => {
    if (!u) return;
    const cs = niConv();
    if (u.t === 'unhide') {
      delete cs.hidden[u.key];
      niSave();
      niWithPlace(() => niApply());
    } else if (u.t === 'hide') niHide(u.key, 'bobbi');
    else if (u.t === 'fade') niSetFade(u.key, u.level);
    else if (u.t === 'pin') niSetPin(u.key, true);
    else if (u.t === 'unpin') niSetPin(u.key, false);
    else if (u.t === 'uncombine') niUncombine(u.id);
    else if (u.t === 'restoreBundle') {
      cs.bundles[u.id] = u.bundle;
      niSave();
      niWithPlace(() => niApply());
    } else if (u.t === 'order') {
      cs.order = u.order;
      niSave();
      niApply();
    }
  };
  const niUndoBobbi = () => {
    for (let i = ni.bobbiLog.length - 1; i >= 0; i--) {
      const en = ni.bobbiLog[i];
      if (en.undone || !en.undo) continue;
      niApplyUndo(en.undo);
      en.undone = true;
      niSave();
      niRenderLog();
      niToast('undid Bobbi\'s action: ' + en.summary);
      return true;
    }
    niToast('nothing of Bobbi\'s left to undo');
    return false;
  };
  const niPollStatus = txt => {
    if (niPollEl) niPollEl.textContent = txt;
  };
  const niPoll = async () => {
    const url = ni.bridge.url;
    if (!url) { niPollStatus('bridge: not configured'); return; }
    try {
      const res = await window.fetch(url, {
        headers: { 'X-Muse-Bridge-Token': ni.bridge.token || '' }
      });
      if (!res || !res.ok) {
        niPollStatus('bridge: HTTP ' + (res ? res.status : '?'));
        return;
      }
      const data = await res.json();
      const actions = (data && data.actions) || [];
      let applied = 0;
      for (const a of actions) {
        if (!a || !a.id) continue;
        if (ni.seenActions.indexOf(a.id) !== -1) continue;
        ni.seenActions.push(a.id);
        if (niApplyRemote(a)) applied++;
      }
      if (ni.seenActions.length > 200)
        ni.seenActions = ni.seenActions.slice(-200);
      niSave();
      niPollStatus('bridge ok — ' +
        new Date().toLocaleTimeString() +
        (applied ? ' — applied ' + applied : ' — nothing new'));
    } catch (e) {
      niPollStatus('bridge unreachable (will retry)');
    }
  };

  // ---- decay (built, OFF by default — R5) ----------------------
  // When Robert turns it on: messages the dwell store
  // counts as read (the toolbox GM store, read-only here)
  // and that sit above the reading top fade one step.
  // The dwell entry is a millisecond count; the toolbox's
  // read threshold is length-scaled, so this uses a
  // conservative flat proxy (4s of dwell) and only ever
  // steps to 60%, never 30%. Decay tracks its own fades
  // (cs.decayed) so turning it off gives them all back.
  const niDecayTick = () => {
    if (!ni.decayOn || ni.layerOff) return;
    let dw = null;
    try {
      let raw = NI_HAS_GM ? GM_getValue('museToolboxV1', null)
        : null;
      if (raw == null) raw = localStorage.getItem('museToolboxV1');
      const o = typeof raw === 'object' && raw !== null
        ? raw : JSON.parse(raw || 'null');
      dw = o && o.dwell ? o.dwell[niConvKey()] : null;
    } catch (e) { dw = null; }
    if (!dw) return;
    const a = niAnchor();
    if (!a) return;
    const cs = niConv();
    const km = niKeyed();
    let changed = false;
    for (const m of km) {
      if (m.el === a.el) break;
      if (cs.pins[m.key] || cs.hidden[m.key] ||
          niBundleOf(cs, m.key)) continue;
      if (cs.fades[m.key]) continue;
      const ms = dw[m.key];
      if (typeof ms === 'number' && ms >= 4000) {
        cs.fades[m.key] = 1;
        cs.decayed[m.key] = true;
        changed = true;
      }
    }
    if (changed) { niSave(); niApply(); }
  };

  // ---- scan: attach, wire, reconcile ---------------------------
  let niLastConv = '';
  const niScan = () => {
    try {
      niBuildPanel();
      if (ni.layerOff) return;
      const ck = niConvKey();
      if (ck !== niLastConv) {
        niLastConv = ck;
        niClosePop(true);
        niExpanded.clear();
        niSelected.clear();
      }
      niKeyed().forEach(m => niWireMessage(m.el));
      niApply();
      niDecayTick();
    } catch (e) { /* a scan must never take the page down */ }
  };
  niBuildPanel();
  niScan();
  setInterval(niScan, 2000);
  setInterval(() => { niPoll(); }, 4000);
  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Novel interfaces — toggle panel',
      () => {
        niBuildPanel();
        niPanel.style.display =
          niPanel.style.display === 'block' ? 'none' : 'block';
        niRenderPanel();
      });
    GM_registerMenuCommand('Novel interfaces — reset view',
      () => niResetView());
  }

  // ---- the console/test handle ---------------------------------
  window.__museNovel353 = {
    version: NI_V,
    convKey: niConvKey,
    keys: () => niKeyed().map(m => m.key),
    state: () => JSON.parse(JSON.stringify(ni)),
    conv: () => JSON.parse(JSON.stringify(niConv())),
    pop: niPop, closePop: () => niClosePop(),
    hide: k => niHide(k, 'me'), unhide: niUnhide,
    fadeCycle: niFadeCycle, setFade: niSetFade,
    fadeAbove: niFadeAbove,
    pin: k => niSetPin(k, true), unpin: k => niSetPin(k, false),
    combine: (keys, by) => niCombine(keys, { by: by || 'me' }),
    uncombine: niUncombine,
    resultCard: (keys, title, text) =>
      niResultCard(keys, title, text, 'bobbi'),
    move: niMove, reset: niResetView,
    jumpBehind: niJumpBehind,
    applyRemote: niApplyRemote, undoBobbi: niUndoBobbi,
    poll: niPoll,
    setLayer: off => {
      ni.layerOff = !!off;
      niSave();
      if (ni.layerOff) niUnapply();
      else niApply();
    },
    panel: () => niPanel,
    renderPanel: niRenderPanel
  };
  console.info('[muse] module novel interfaces (v3.53) ready');
  } catch (e) {
    console.error('[muse] module novel interfaces (v3.53) init failed:', e);
  }
})();

})();
