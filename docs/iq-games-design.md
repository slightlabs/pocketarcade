# IQ games: design

Status: in progress, one release per game. 24 games across six thinking skills, plus one mixed test. See CHANGELOG for what has shipped.

## Principles

1. **Build the answer, don't pick it.** Players place, turn, draw or test things. No four-option quizzes; Pattern Sense already does that.
2. **Deep, not one-minute.** Every game has 30 saved levels with three stars each, then an endless mode.
3. **Always fair.** Levels are generated from a seed and checked by a solver: solvable, and with one answer (or a known best move count) where the game needs it.
4. **Explain afterwards.** A solved or failed level shows why, in one sentence. One hint per level costs a star.
5. **No IQ number.** A real IQ score needs a tested population sample. We show levels reached, a six-skill profile and your own trend.
6. **Colour is never the only cue; reduced motion is respected.** Timed games say so on the start screen, and the mixed test lets you leave them out.

## Shared pieces

**Category.** New home-screen group `iq`, "IQ games". Pattern Sense, Balance Bench and Number Forge join through `also`.

**Trial engine**, `src/games/shared/iq/`. Each game supplies a `Trial`; the engine does the rest.

```ts
interface Trial {
  render(g: CanvasRenderingContext2D): void;
  input(a: InputAction): void;
  update?(dt: number): void;                 // timed games only
  result(): null | { stars: 0 | 1 | 2 | 3; why: string };
  hint?(): void;
}
type MakeTrial = (level: number, seed: number, ctx: GameContext) => Trial;
```

The engine owns the level map, stars, saving, undo and hint buttons, the result card, keyboard focus, endless mode and progress lines.
Endless goes up a level after two good results in a row and down after a miss. Daily play uses `dailyRng` on Vaultbreaker, Skyline and Sixfold only.

**Tests, per game.** 200 seeds per difficulty band through the solver, plus the usual scoring and registry tests. Slow solvers store a par table, as Lockflight does.

## The games

### Reasoning: work out the rule

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Rulesmith** | A bench lights up when a figure obeys a secret rule. Build figures to test it, then sort six new ones. Fewer tests, more stars. | One feature → and/or → comparing parts | The six figures must separate the rule from every near-miss rule |
| **Vaultbreaker** | Crack a colour-and-symbol code from pegs. A dial shows how many codes still fit, so you see what each guess taught you. | 3 to 6 slots, repeats, one dial that lies once | Minimax solver sets par |
| **Inkworks** | Put stamping machines (turn, mirror, invert, grow) in order so all three examples come out right. | 2 to 5 machines, decoy machines | Search all orders; exactly one result class |
| **Triad** | Find three cards where each feature is all the same or all different. Later you draw the third card yourself. | 2 to 5 features, no-set boards | Count the sets on every deal |

### Deduction: prove it

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Two Faces** | Islanders always lie or always tell the truth. Read what they say and turn each mask. | 2 to 7 people, "exactly one of us", people who alternate | Try all assignments; one fits |
| **Skyline** | Place towers so each edge clue equals how many you can see from there. The city turns in your hand. | 4×4 to 6×6, fewer clues, parks | Unique-solution solver |
| **Alibi** | Seat suspects by room, hour and object from their statements, then name the thief. | 3×3 to 5×4, negative and either/or clues | Constraint solver; drop every unneeded clue |
| **Cloudchamber** | Fire rays into a sealed box and watch where they come out to find the crystals inside. | 3 to 6 crystals, bigger box, fewer rays | Accept any layout the full set of rays can't tell apart |

### Spatial: see it in your head

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Blockwright** | Build a block model that matches its front, side and top shadows. Fewest cubes earns the third star. | 3³ to 5³, floating parts, fewer views | Minimum-cube search |
| **Cubefold** | Put the missing symbols on a flat net, the right way up, so it folds into the cube shown. It folds as you check. | 1 to 5 missing faces, odd nets, one view | Try all placements; one fits |
| **Slicewise** | Tilt and slide a blade through a solid until the cut face matches the outline. | Cube → prism → cone → joined solids | Compare outlines; target is a real cut |
| **Tumbledie** | Roll a die across a board so the right face lands on each goal. | Blocked squares, face-locked squares, two dice | Breadth-first search sets par |

### Memory and attention: hold it

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Order Up** | A noodle counter: serve the order from two customers ago while taking the new one. | 1 to 4 back, dish plus side, look-alikes | Target and decoy rates per round |
| **Firefly Watch** | A few fireflies flash, then all look alike and drift. Net the ones that flashed. | 2 to 6 targets, speed, passing behind leaves | Minimum gap so paths stay followable |
| **Guest List** | Meet guests at the door, then greet and serve each from memory at the party. | 3 to 10 guests, two facts, coats swapped | Guests always differ in two visible features |
| **Switchback** | Sort rail cars by a rule that changes without warning. Notice, drop the old rule, find the new one. | 2 to 4 rules, faster changes, rules that depend on the track | A car pins down the rule within three of each change |

### Planning: think ahead

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Gridlock** | Slide cars and lorries in a packed yard to let the red van out. | Par 6 to 40 moves | Breadth-first search sets par |
| **Ferryman** | Get everyone across the river when some can't be left together. New rules as you go. | Boat size, who can row, crossing times | Breadth-first search sets par |
| **Stackyard** | A crane sorts containers into the ship's loading order, one lift at a time. | 3 to 6 stacks, height limits, two cranes | A* sets par |
| **Unbroken** | Draw the whole figure in one stroke. | Must-cross-twice lines, one-way lines, bridges that fall | Build levels backwards from a path |

### Numbers and judgment: weigh it

| Game | What you do | Gets harder by | Checked by |
| --- | --- | --- | --- |
| **Last Stone** | Take stones in turn; whoever takes the last wins. The computer never slips, but each level starts as a position you can win. | New piles, new taking rules, "last loses" | Sprague-Grundy table (full search for "last loses") |
| **Cagework** | Fill the grid so each cage makes its number with + − × ÷. | 3×3 to 6×6, hidden signs | Unique-solution solver |
| **Lucky Wells** | Five wells with unknown luck and forty buckets. Explore, or stick with the best so far? | More wells, luck that drifts, costs | Stars measured against a Thompson-sampling bot, averaged over three runs |
| **Ballpark** | Judge crowds, lengths and sums by eye, then set a range. Narrow is worth more, wrong is worth nothing. | Less time, clutter, mixed units | Proper interval score, so honest doubt pays |

### The mixed test

**Sixfold.** Twelve puzzles, two from each skill, about fifteen minutes. Ends with a six-sided profile, your trend and a link into the games for your weakest skill. Runs the other games' `Trial`s, so it needs little code. A shorter six-puzzle version is the daily.

## Build order

One minor release each, v1.94.0 to v1.118.0. Every wave covers all six skills.

| Wave | Games |
| --- | --- |
| 1 | Trial engine with Rulesmith, Two Faces, Blockwright, Order Up, Gridlock, Last Stone, then **Sixfold** |
| 2 | Vaultbreaker, Skyline, Cubefold, Firefly Watch, Ferryman, Cagework |
| 3 | Inkworks, Alibi, Slicewise, Guest List, Unbroken, Lucky Wells |
| 4 | Triad, Cloudchamber, Tumbledie, Switchback, Stackyard, Ballpark |

## Size budgets

Estimates assume about 5.5 kB, 0.42 kB of shell and 0.3 kB of Spanish per game.

| | Now (v1.93.1) | After 25 games | Budget now | Proposed |
| --- | --- | --- | --- | --- |
| App shell | 128.4 kB | ~139 kB | 132 kB | 142 kB |
| Spanish pack | 21.5 kB | ~29 kB | 23 kB | 31 kB |
| All JS + CSS | 833 kB | ~971 kB | 860 kB | 1000 kB |
| Largest game | 13.6 kB | unchanged | 14 kB | 14 kB |

## Reserves

If one turns out dull in play: tangram silhouettes, lights-out switches, water jugs, untangle-the-graph, counting animals in and out of a barn.
