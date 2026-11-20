# Spellweaver: a second level of 11 APL Quest rooms behind a rune-locked portal

## Context

`plans/spellweaver.md` asks for a post-game for RuneMaster. Once a player has collected
all 16 apples (i.e. won RuneMaster), a portal in the existing world opens onto a new level. The level has
**11 rooms, one per APL Quest year (2013–2023)**, and **10 doors per room, one per problem**
(110 in total).

Decisions from clarification:

| Question | Answer |
| --- | --- |
| Room topology | **Grid, walk between rooms**, using the same edge-crossing travel and a mini-map |
| What doors do | **Gate maze sections**, like RuneMaster's doors. Win = all 110 solved |
| Answer input | **Free APL + glyph bar**: no allowed-runes restriction, a clickable APL bar, and `` ` `` prefix keys |
| Portal room | **The Grove (`r0c0`)** |
| Portal unlock | **All 16 apples** (winning RuneMaster), not merely all runes |

Key finding: each apl.quest page (`Dyalog/apl.quest`, `docs/{year}/{n}.md`) embeds
`testCases={"a":[…],"b":[…],"f":"…","p":"…"}`. That is the same schema the engine already
checks in `ans()` (`index.js`, the `q.f`/`q.a`/`q.p` branch, including dyadic `[[⍺,⍵],…]`
pairs). Importing the problems is therefore mechanical, and their validation works with no
change to the checker. The content is **CC BY-NC-SA 4.0** (Dyalog), so attribution is required
(see Epic 3).

---

## Epic 1: Engine support for levels (`index.js`)

**1.1 Level-aware room keys.** Add a global `lv` (`""` = RuneMaster, `"s"` = Spellweaver).
- `loadM`: fetch `lv?"spellweaver/r…json":"r…json"`, and set `key=lv+mr+" "+mc`. This
  prefixes every per-room store (`mem`, `doors`, `seen`, `atlas`, `cur`), so the two `"0 0"`
  rooms never collide, and `three-view.js` (which rebuilds on `cur!==key`) follows for free.
- Add a per-level bounds table, `const LV={"":{r:[-2,1],c:[-1,2]},s:{r:[0,2],c:[0,3]}}`, and use
  it in `mini()` in place of the hard-coded `-2..1`/`-1..2` loops.
- `save()`/`restore()`: persist `lv`, defaulting to `""`. This keeps old saves valid, so `KEY`
  is **not** bumped.

**1.2 Portal tile `p`.** It is a new 2-character token, free-standing and non-blocking like an
apple.
- In the `loadM` renderer, draw `🌀` with the `<b class="lk">🔒</b>` overlay.
- In `chk()`, the portal sheds its lock once all 16 apples are gathered (`const NA=16`, also the
  RuneMaster win threshold; `react()` calls `chk()` after each apple). A `p` entry may also carry `req`, which is the same gate as the
  other tiles.
- In `step()`, `className=="p"` moves the player onto the tile. If the portal is locked, show
  its `task` text: *"This portal will unlock when you have gathered all sixteen apples"*. If it is
  unlocked, call `travel(q.to)`.
- `travel([L,mr,mc,r,c])`: set `lv=L`, `await loadM(mr,mc)`, `jump(r,c)`, then `show()` and
  `save()`. The same mechanism powers the return portal in the Spellweaver hall.
- A portal entry may carry `intro` (md text). `travel()` shows it on arrival. The Grove portal's
  intro explains Spellweaver and urges players to research runes they haven't met yet.

**1.3 Free-answer challenges (`"free":1` on a door entry).**
- `keys()` returns `""` for free challenges, which never get rune lists.
- `openask()` uses `askp.innerHTML=q.html??md(q.task)`. Imported statements are pre-rendered
  HTML, so `md()`'s `_`/backtick passes can't mangle APL names like `your_function`. It also
  sets `aski.inputMode=q.free?"text":"none"`.
- `lb()`: for free challenges, skip the `pattern` and shuffle logic, and render the **APL
  glyph bar** into `#askb` instead. The bar is a fixed glyph string from the standard Dyalog
  layout. Reuse the existing click-to-insert handler: lift it out of `lb()` into a small `ins1`
  helper used by both paths.
- Backtick prefix: an `aski` keydown handler maps `` ` ``+key to its glyph via a Dyalog-layout
  table (`` `i ``→`⍳`, `` `r ``→`⍴`, …), only while `q.free`. `ans()` needs no change, because
  `f`-type answers already skip the pattern check.
- The `#askb` fieldset legend reads "APL glyphs — click to insert" for free challenges.

**1.4 Level-2 progress and win.**
- `atlas[key]` also records `doors:[…ids of l tokens]`.
- `mini()` shows remaining unsolved doors for `s` rooms, where RuneMaster rooms show remaining
  runes, plus a ✨ badge when a room is complete.
- `count()` titles the tab with the doors left in a Spellweaver room.
- In `react()`'s door branch, when `lv=="s"` and the total across `doors["s…"]` reaches 110,
  call `win2()`, the Spellweaver victory message.

**1.5 3D view (`three-view.js`).** In `make()`, add a `p`/`pl` kind (a bobbing `🌀` sprite plus
a lock sprite while locked) and its lock-drop transition in `change()`, mirroring the `a`/`al`
apple handling. `kindOf()` gets the matching `.lk` check. No other 3D changes: free-answer
dialogs share the same `#ask` markup in `index.html` and `3d.html`, because the glyph bar is
generated in JS.

**1.6 CSS (`index.css`).** Glyph-bar button styling (it reuses the `#askb > button` APL font
rule), `#askp pre` (APL font, `white-space:pre`, `overflow-x:auto`), and a `.p` tile sized like
`.a`.

---

## Epic 2: World and maps

**2.1 Portal in The Grove (`r0c0.json`).** Put token `p0` on an open floor cell that is not a
chokepoint, such as the central chamber around `r5c8`, and confirm with the solver (4.2). Its
entry is `{"req":"","task":"This portal will unlock when you have gathered all sixteen apples","to":["s",0,0,R,C]}`.
Note the portal in `README.md` gameplay.

**2.2 Spellweaver grid: `spellweaver/r{0..2}c{0..3}.json`**, a 4×3 grid in a snake layout so
that consecutive years touch:

```
        c0              c1      c2      c3
r0   Weavers' Hall     2013    2014    2015
r1   2019              2018    2017    2016
r2   2020              2021    2022    2023
```

- **Weavers' Hall (`r0c0`)** has no problems. It is the arrival point, holds the return portal
  (`"to":["",0,0,…]` beside the Grove portal), and has a short lore plaque.
- **Each year room** is 11×11, like the existing rooms, with its own `theme` (name, wall emoji,
  colours) drawn from that year's problem flavour.
- **Layout rule:** an **antechamber** holds every edge exit to existing neighbours, so travel
  between years never requires solving anything. **Three wings** of door-gated chambers lead
  off it: P1→P4→P7, P2→P5→P8, and P3→P6→P9→P10. Door id `l{n-1}` ↔ problem `n`. Each door
  entry has `"req":""`, so `chk()` makes it `o` (open challenge) immediately. At least two
  unsolved doors are always reachable, so being stuck on one problem never blocks the room.
- **Edges:** every internal edge of the grid (17 of them) has a matching open-ground crossing
  on both sides. Missing neighbours (outside the 4×3 grid) already 404 → stay put in `step()`.

---

## Epic 3: Content import (`tools/quest.mjs`, Node, no runtime deps)

**3.1 Importer.** For each year and problem n, fetch
`raw.githubusercontent.com/Dyalog/apl.quest/main/docs/{y}/{n}.md`, then:
- `title`: from the front-matter `title`.
- `html`: the statement between the `# …` heading and `<div class="pdiv">`, converted to
  HTML. A small converter handles paragraphs, inline code, fenced ```APL → `<pre>`, lists,
  bold/italic, and links. It rewrites `(your_function)` as `{answer}` (the house wording)
  and **reports** any table or image it doesn't handle, for hand-fixing.
- `f`, `p`, `a`: from `testCases`, with **`a = [...a, ...b]`**. The engine has no separate
  edge-case list, and the `b` cases must be checked too.
- Attribution footer in `html`: *"APL Quest {y}-{n}: {title} — apl.quest/{y}/{n} (CC BY-NC-SA
  4.0, Dyalog Ltd)"*. The link doubles as a hint, since it leads to the walkthrough video.
- Merge the result into the `l0`–`l9` entries of the hand-drawn `spellweaver/r…json` map whose
  `"year"` field matches, preserving `M`/`theme`. Each entry also gets `"free":1` and
  `"src":"{y}-{n}"`. The script is idempotent, so re-running it refreshes the content.

**3.2 Licensing.** Add `spellweaver/LICENSE.md` stating that the folder's problem text and
tests are adapted from Dyalog/apl.quest under CC BY-NC-SA 4.0. Credit apl.quest in `README.md`.
*(Worth confirming internally at Dyalog that this is fine, since the RuneMaster repo itself has
no licence file.)*

---

## Epic 4: Verification tooling (scratchpad scripts, not committed)

**4.1 Map and topology solver.** Load all 12 Spellweaver rooms plus the Grove, then assert:
- the rooms are 11×11;
- each year room has exactly `l0`–`l9` with unique `src`, covering all 110 problems;
- every edge crossing lands on open ground in both directions;
- a BFS from the Hall reaches every room without passing a door;
- within each room, every door is reachable when solved doors count as passable;
- at least two doors are reachable initially;
- the Grove portal cell doesn't cut any path, so the existing 16-apple solvability still holds.

**4.2 TryAPL check.** For each problem, rebuild the exact `ans()` expression with
`G←` the reference `f` and expect `1`, then with a wrong stub (`{⍵}` or `{⍺}`) and expect `0`.
POST to `tryapl.org/Exec` throttled to about 1 request/s. This catches import errors in `p`, the
`a+b` merge, and dyadic encoding.

---

## Files touched

- `index.js`: `lv`/`LV`, `loadM` path+key, `mini()` bounds and door badges, `save`/`restore`,
  `p` tile in the renderer, `chk`, `step`, `travel()`, free mode in `keys`/`openask`/`lb`, backtick
  keymap, `count`, `react` → `win2()`.
- `three-view.js`: portal kind in `kindOf`/`make`/`change`.
- `index.css`: glyph bar, `#askp pre`, `.p`.
- `r0c0.json`: `p0` portal.
- New: `spellweaver/r{0..2}c{0..3}.json` (12 rooms), `spellweaver/LICENSE.md`,
  `tools/quest.mjs`.
- `README.md`: portal, Spellweaver level, apl.quest credit.

## Order of work

1. Engine 1.1–1.4 plus the Hall room and one year room (2013) by hand, to prove the loop end
   to end.
2. Write the importer and fill 2013.
3. Draw the other 10 year rooms and run the importer.
4. Run the solver and the TryAPL check; fix until clean.
5. 3D portal, CSS polish, README.

Commits go on the current `level-2` branch, one per epic step. A PR to `main` is opened only
when asked (`gh` is not authenticated here).

## Verification (end to end)

1. `python3 -m http.server`, then open `/?reset`.
2. In the Grove the portal shows 🌀🔒, and stepping on it shows the unlock message.
3. Gather all 16 apples: play through, or use `cheat()` and walk the apples. Alternatively, seed a
   16-apple save in `localStorage`. The lock falls, and stepping on the portal arrives in
   Weavers' Hall. The mini-map switches to the 4×3 grid.
4. Walk Hall → 2013 → … → 2023 through the antechambers without solving anything.
5. Open a door: the statement renders with `<pre>` examples, the glyph bar is shown, `` `i ``
   types `⍳`, a correct answer opens the door and a wrong one says "Not quite".
6. Reload: the position, level and solved doors persist. The return portal leads back to the
   Grove.
7. With `cheat()`, pass all 110 doors, which triggers the Spellweaver win.
8. Repeat steps 2–5 in `3d.html`.
9. Solver (4.1) and TryAPL (4.2) scripts both report clean.
