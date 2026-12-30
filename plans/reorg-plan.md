# Plan: SpellWeaver rooms by difficulty, and a continuously visible world

## Change 1: SpellWeaver rooms by problem number

Today: 12 rooms (Weavers' Hall + one per year, 10 doors each).
After: 11 rooms (Weavers' Hall + rooms 1–10). Room *n* holds problem *n* from 2013–2023,
11 doors each. Still 110 doors, so `ND` is unchanged.

### 1.1 Layout

Same 4×3 grid and snake order, so consecutive difficulties touch. The last slot is empty.

```
        c0             c1   c2   c3
r0   Weavers' Hall      1    2    3
r1        7             6    5    4
r2        8             9   10    —
```

### 1.2 Door ids

Map tokens are exactly two characters. Use `l0`–`l9` for 2013–2022 and `lA` for 2023.

### 1.3 Room maps

- Make 10 rooms, reusing the existing 11×11 wall layouts in place with one added door, each with a `"problem": n` field in place of `"year"`, and a new name
  and theme each (the year themes no longer fit).
- Same structure as now: an open antechamber holds every edge exit, and door-gated wings
  lead off it, running in year order. At least three doors are open on arrival.
- Edge openings match the neighbouring room on both sides. Borders facing no room are walled.

### 1.4 Content

- Move the 110 existing door entries into the new files with a one-off script. No
  re-download, so the problem text and tests stay byte-identical.
- Update `tools/quest.mjs` to fill by `problem` (looping over years) for later regeneration.

### 1.5 Saved progress

Solved doors are stored by room and door id, so old saves would point at the wrong doors.
`restore()` converts them: old (year, problem *n*) → room *n*, door (year − 2013).
It drops old SpellWeaver fog and mini-map entries, and puts a player who was inside
SpellWeaver back in Weavers' Hall. The converted save is marked so this runs only once.
RuneMaster progress is untouched.

### 1.6 Rooms unlock in order

Room *n* can be entered only when every door in rooms 1 to *n*−1 is solved (11 × (*n*−1)
doors). Room 1 is always open.

- `step()` checks this before crossing into a SpellWeaver room, so it covers 2D and 3D. The
  room number comes from the grid position, so a locked room is never loaded or drawn.
- A refused crossing leaves the player in place and shows how many lower-room doors remain.
- The check is on the destination, so it also covers the vertical edges that join
  non-consecutive rooms (such as Hall to room 7). Going back to lower rooms is always allowed.
- Converted saves keep every solved door, including those in rooms that are now locked.
- `cheat()` needs no bypass, because it already solves each door you walk into.

## Change 2: Visited rooms stay visible

Applies to RuneMaster and SpellWeaver. A room appears when first entered and then stays in
its place in the world. Unvisited rooms are not drawn.

All rooms are 11×11 and the SpellWeaver edges all line up, so rooms tile directly. Each keeps
its own border wall, so the boundary between two rooms is two tiles thick.

### 2.1 Engine (`index.js`)

- Add a `#world` container holding one table per visited room, placed by `mr`/`mc`.
  Only the current room's table has `id="M"`.
- Drop the per-cell ids, which would repeat between rooms. `td(r,c)` becomes
  `M.rows[r].cells[c]`.
- Each room keeps its own element and JSON. This replaces the `innerHTML` save and restore
  in `loadM`.
- `chk()` updates locks in every visible room, using that room's JSON.
- Wall and floor colours move from the page root to each room. The page background still
  follows the current room.
- On load and after a portal hop, rebuild the visited rooms of that level from `atlas`.

### 2.2 Camera and layout (`index.js`, `index.css`)

- Tiles stay about their current size, and the view scrolls to keep the player centred.
- The board area takes all the space not used by the belt and mini-map.
- The player sits inside `#world`, so it scrolls with the map and glides across room
  boundaries instead of jumping.
- A button and the `v` key toggle an overview that fits all visited rooms on screen.
- Clicking outside the current room still steps in that direction.

### 2.3 3D view (`three-view.js`)

- Build one group per visited room, offset to its world position.
- Camera, hero, hover ring and click picking use world coordinates.
- "Room" mode still frames the current room.

### 2.4 Unchanged behaviour

Nine RuneMaster edge cells have a door on one side of the boundary. Crossing from the other
side lands on the door without solving it. This stays as it is, because changing it could
affect whether the game can be completed.

## Order of work

1. Change 1: maps, content move, importer, save conversion.
2. Change 2 in 2D.
3. Change 2 in 3D.
4. `README.md`, `spellweaver/LICENSE.md`, and any in-game text that mentions years or halls.

## Verification

- Script: every room is 11×11; all 110 problems appear exactly once, in the right room;
  moved entries equal the originals; edges match; every room and door is reachable.
- Browser: room *n*+1 refuses entry with one lower-room door unsolved, from every
  neighbouring side, and admits the player once it is solved.
- Script: an old-format save converts to the same set of solved problems.
- Browser, 2D and 3D: walk both levels, cross every kind of boundary, use both portals,
  reload, and check the overview. Include a narrow portrait window.

## Choices to confirm

1. **Camera:** follow the player with an overview toggle (planned), or always shrink to fit
   every visited room.
2. **Old saves:** convert them (planned), or reset SpellWeaver progress.
3. **Room names:** new themes chosen during implementation (planned), or names you supply.
