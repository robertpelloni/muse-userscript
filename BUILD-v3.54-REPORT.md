# BUILD v3.54 — Report

**"Instant landings"** — the fix for Robert's Dec 31, 2026
seat report: **"userscript jump to bottom button does
not work"** (on v3.53).

Built by the workspace-main lane's subagent; **NOT
published** — no GitHub push, no connector calls. The
parent lane publishes after review.
`~/workspace/muse-userscript-repo/` untouched.

## The built file

- `muse-no-scroll-jump.user.js` — **@version 3.54**,
  499,647 bytes, sha256
  `ab86490249974417b472540255ef801ef324b134c31d8cdba5b2c6d72cd43ad7`
- Input guarded by version AND hash, as v3.53's build
  did: v3.53, 496,502 bytes, sha256
  `3c852e7e87d864b5d849f20a31de38fac40e76b16f0b3c380dc658b0f89b796d`
  — preserved byte-identical as
  `muse-no-scroll-jump.user.js.bak-v3.53` before
  building (sha256 verified after the copy).
- Build script: `build-v354.js` (guards, `replaceOnce`
  anchors — all 13 anchors found exactly once).
  `node --check` clean.
- The companion hook `muse-learn-hook.user.js` stays
  **v1.2, unchanged**.
- A full diff of the output against the preserved
  v3.53 was read end to end: it contains exactly the
  edits below and nothing else.

## Root cause

Every script landing writes `el.scrollTop` and reads
it back synchronously to re-base the defensive hold
(see `applyMove`). On a scroller whose computed
`scroll-behavior` is `smooth`, a `scrollTop`
assignment **animates**: the read-back returns the
pre-animation position, so the hold re-bases at the
jump's **starting** position. The animation's later
steps then arrive after the 900 ms attribution window
(`USER_GRACE_MS`) as unattributed downward moves
(toward the bottom, no content growth), and rule 2's
RESTORE branch writes `holdTop` back — cancelling the
landing. Jump-to-bottom is the longest landing in the
script, so it is the one that visibly dies at the seat,
while the harness — which has always modeled
assignments as instant — passed everything.

The fix removes the dependency on the scroller's
scroll-behavior entirely: **every scroll write the
script makes on the conversation scroller is an
instant assignment** — the inline `scroll-behavior`
is forced to `'auto'` for the instant of the write
and the prior inline value restored immediately after.

## What changed, edit by edit

- **F1 — the helper.** Beside `clampTop` in the scroll
  module, with the root cause written into its comment:
  `const setTopInstant = (el, v) => { const prev =
  el.style.scrollBehavior; el.style.scrollBehavior =
  'auto'; el.scrollTop = v; el.style.scrollBehavior =
  prev || ''; };`
  Anchor: the `clampTop` definition.
- **F2 — the scroll module's five scroller writes**
  route through it:
  - `applyMove`: `el.scrollTop = clampTop(el, top);` →
    `setTopInstant(el, clampTop(el, top));`
  - `physWrite` (the physics glide's per-frame write):
    `el.scrollTop = clampTop(el, pos);` →
    `setTopInstant(el, clampTop(el, pos));`
  - relayout guard: `if (rgFrom !== rgExpected)
    el.scrollTop = rgExpected;` → `setTopInstant(el,
    rgExpected)`
  - bottom-glue snap: `if (glueWrote) el.scrollTop =
    mt;` → `setTopInstant(el, mt)`
  - rule-2 restore: `if (restoreWrote) el.scrollTop =
    holdTop;` → `setTopInstant(el, holdTop)`
  
  The catch-up overlay's writes (`list.scrollTop`,
  `cuOverlay.list.scrollTop`) are on its OWN list
  element, not the conversation scroller, and are
  untouched, as specified.
- **F3 — `land()`'s fallback:** `else el.scrollTop =
  top;` → `else setTopInstant(el, top);` (verified:
  `land` is defined inside the same scroll-module
  closure as the helper — both live in the module
  that closes after the `window.__museScroll337`
  block, so the helper is in scope).
- **F4 — the two fallbacks outside the scroll
  closure** each got a tiny local instant-set (save
  `s.style.scrollBehavior`, set `'auto'`, assign,
  restore), with a v3.54 comment pointing at
  `setTopInstant`:
  - the dwell module's `landScroll` fallback
    (`s.scrollTop = top;` — anchored with the
    following v3.44 comment block to distinguish it
    from the identical NI line);
  - the Novel Interfaces module's `niLand` fallback
    (anchored with the following `niFarTop` line).
- **F5 — `jumpToBottom`** now asks the scroll module
  for the exact bottom position in the detected
  geometry: `const api = window.__museScroll337;
  const top = (api && typeof api.bottomTop ===
  'function') ? api.bottomTop(s) : s.scrollHeight;
  landScroll(s, top);` — replacing
  `landScroll(s, s.scrollHeight);`. `scrollHeight`
  remains the fallback for a dead scroll module (its
  raw value clamps to the bottom in both geometries).
- **F6 — version identity**, exactly the three named
  changes: `@version 3.54`; a `(v3.54)` passage
  appended to the `@description` stating the fix and
  the seat failure it answers; the scroll module's
  ready line → `module scroll control (v3.54) ready`.
  The diag/choice modules' internal build strings
  remain `v3.53` (they are module identities, not the
  script version; the regression adaptations below map
  to the strings actually present, the same method the
  v3.53 build used for v3.50's `-diag` strings).

## Tests

### New: `tests-v354.js` — 71 passed, 0 failed

The harness is tests-v353's (jsdom tabs, per-tab GM,
resolving fetch before eval, staged rects), with the
one thing every earlier suite lacked: **an
animated-assignment scroller model**. The fake
scroller's `scrollTop` is a property whose effective
behavior is the element's inline `style.scrollBehavior`
when set, else the tab's configured stylesheet
behavior. Under `'smooth'`, a raw assignment does not
move the position — it records an in-flight target and
the getter keeps returning the in-flight position;
the test steps a virtual clock (`model.step()` closes
a third of the remaining distance and fires a scroll
event on the scroller, as a browser does during an
animated scroll). Under `'auto'`, assignment lands
instantly and clears any target.

- **Statics** — @version 3.54, the v3.54 ready line,
  the helper and its three named call sites present,
  the hook still v1.2.
- **Landing, smooth sheet, BOTH geometries**
  (reversed: start −2000 → bottom 0; standard: start
  500 → bottom 2500): the setup `api.land` is itself
  instant on the smooth model; the dwell bottom jump
  (`__museDwell331.bottom()`) then lands on the
  bottom **synchronously**, starts no animation, is
  exactly **one** scroll write, re-bases the hold AT
  the bottom (`holdAtBottom` true, `holdTop` = the
  bottom), hands the inline scroll-behavior back
  untouched, and is still on the bottom after scroll
  events during and past the 900 ms attribution
  window — with **no RESTORE entry** in the diag log.
- **Control, BOTH geometries — the model CAN express
  the old failure.** A raw assignment of the bottom
  (exactly the write v3.53's `applyMove` made),
  given an attribution window via `api.authorize(600)`
  standing in for the old `land()`'s `noteUser()`
  grace: the read-back is still the start (the
  defect's first half), an animation is in flight,
  its early steps are adopted as attributed re-bases,
  and once the window closes the next step is
  restored against — in both geometries the landing
  did NOT survive (reversed: ended at −116 of a
  0 bottom; standard: 2384 of 2500), the diag log
  names rule 2's RESTORE as what cancelled it, and
  the view rests at the defended position. One honest
  simplification versus the seat: the window is
  `destUntil` (the same `userAttributed()` term the
  old grace fed) at 600 ms rather than the 900 ms
  `noteUser` grace — it changes how far the animation
  gets before cancellation, not whether it is
  cancelled.
- **Landing, auto sheet, both geometries** — the
  identical landing assertions pass unchanged: where
  assignments were already instant, the fix changes
  nothing.
- **Law** — wheel toward a boundary AT the boundary
  passes through with no `preventDefault` and no move
  (both geometries, both ends); one mid-list wheel
  step is captured and moves the view exactly the one
  step (±120 px for a 120 px delta, both geometries);
  with physics OFF, PageDown at the bottom and PageUp
  at the far end are NOT eaten (both geometries);
  tapping the **real** mic-strip ⬇ button
  (`#muse-v339-bottom`) lands on the bottom with
  focus still in the composer; and simulated content
  growth while scrolled up (scrollHeight 3000 → 4000,
  no scroll event) produces **zero** scroll writes
  and leaves the reading position unmoved (both
  geometries).

### Regressions — all at their v3.53 levels

Adapted copies per the established method (each
suite's own-version assertions adjusted to the built
file's identity: `@version` → 3.54 everywhere;
tests-v350's `-diag` strings mapped to the plain
v3.53 forms actually present in the file;
tests-v345's `.bak-v3.44` comparison input read from
the Dec 29 cleanup archive, where it lives):

| suite | v3.53 level | v3.54 run |
|---|---|---|
| tests-v354 (new) | — | **71 / 0** |
| tests-v353 | 103 / 0 | **103 / 0** |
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
spot-check ("PgUp from composer climbs one page"),
identical at v3.50/v3.51/v3.52/v3.53 — not a new
failure and not in code this build touched.

## NOT claimed

- **Live seat behavior is NOT proven by any of
  this.** The new model proves the mechanism and the
  fix inside the harness: a smooth-behavior scroller
  can no longer animate a script landing, in either
  geometry, and the shipped rule 2 demonstrably
  cancels a landing that tries to animate. Whether
  Robert's seat scroller is in fact the smooth case —
  and whether the button now lands for him — is
  exactly what his **Tampermonkey update + seat test**
  decides. That is the closing verdict; this report
  does not pre-empt it.
- **The model's animation is a model.** Real browsers
  ease over ~300–500 ms with their own step cadence
  and dispatch scroll events per frame; the model
  closes a third of the distance per test-stepped
  tick. The property under test — synchronous
  read-back returns the pre-animation position, and
  post-window steps are unattributed — is the
  documented behavior the root cause rests on, and
  the control section proves the harness expresses
  it; the exact pixel a real cancelled animation
  stops at will differ from the model's −116 / 2384.
- **Focus behavior in a real browser** is asserted
  only to harness depth, as in every prior suite:
  jsdom does not move focus on synthetic clicks the
  way a browser does. The strip-button test proves
  the button calls the dwell bottom jump and that
  nothing in the path calls a focus-moving API; the
  seat test is the proof that matters.
- Nothing was published, pushed, or deployed; the
  repo at `~/workspace/muse-userscript-repo/` was
  not touched. The regression adaptations were made
  on throwaway copies under `/tmp/regress-v354/` —
  the archived suites and the in-tree v352/v353
  suites are byte-unchanged.
