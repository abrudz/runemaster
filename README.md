# RuneMaster

_Explore the maze and master the runes_

Concept: Brian Becker

Implementation: Adám Brudzewsky & Claude (Opus 4.8)

[Play in your browser now!](https://abrudz.github.io/runemaster/) Explore the maze, solve the APL puzzles, collect the runes, and gather all sixteen apples to win.

<img width="727" height="727" alt="image" src="https://github.com/user-attachments/assets/2547dbf3-ca4b-4d33-aa08-b28075cdeb22" />

## Gameplay

- Move yourself (🕴️) with the arrow keys, numpad, or <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> (and <kbd>Q</kbd><kbd>E</kbd><kbd>Z</kbd><kbd>C</kbd> for diagonals), or <kbd>I</kbd><kbd>J</kbd><kbd>K</kbd><kbd>L</kbd> (and <kbd>U</kbd><kbd>O</kbd><kbd>M</kbd><kbd>.</kbd> for diagonals).
- On a touchscreen or with a mouse, tap a tile to step toward it, or tap outside the map to step that way — even across an edge.
- Move about the map to uncover it and collect coloured rune gems.
- When prompted for an APL expression, either type it or click the rune gems and buttons to insert.
- Closed passages (🔒 on a 🚪) open (🚪) once you have collected all the required rune gems.
- Move across the edges of the map to switch to the neighbouring map.
- Free-standing apples (🍎) are the capstone challenges: like doors, each wears a 🔒 and needs its required runes before it will pose its puzzle, but it never blocks your path. Every room holds one. **Gather all sixteen apples to win.**
- A sealed portal (🌀) waits in The Grove. It opens once you have gathered **all sixteen apples**, leading to **Spellweaver**.
- Your progress is saved automatically; use _Restart Game_ to begin afresh.

## Spellweaver

The post-game: eleven halls, one for each year of the [APL Quest](https://apl.quest) (2013–2023), each with ten doors — one per problem, 110 in all.

- Answers are free-form APL: click the glyph bar, or type a backtick then a key (`` `i `` → `⍳`, `` `r `` → `⍴`, the standard Dyalog layout).
- Each door opens deeper into its hall; walk between halls freely through the galleries along their north and west sides.
- Every door credits its problem and links to its walkthrough on apl.quest. **Unweave all 110 doors to become the Spellweaver.**

Problems and tests © Dyalog Ltd, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/) — see `spellweaver/LICENSE.md`. Regenerate them with `cd tools && npm i && node quest.mjs`.
