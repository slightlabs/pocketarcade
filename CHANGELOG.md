# Changelog

All notable changes are documented here. This project follows [Semantic Versioning](https://semver.org/).

## [1.154.3] — 2027-01-02

### Changed

- Corrected the release notes of 1.154.1 and 1.154.2 about sending feedback by email. Nothing changes in the games.

## [1.154.2] — 2027-01-02

### Removed

- The *Support the project* section on the About page and its footer link. The GitHub repository still has its Sponsor
  button and README links.
- Sending feedback by email. Bugs, improvements and new game ideas go through the GitHub forms, where everyone can see
  and discuss them.

## [1.154.1] — 2027-01-02

### Changed

- **Clearer about privacy.** The website counts visits with Cloudflare Web Analytics, so it no longer says "no tracking"
  or "no analytics". About → Privacy now explains what is counted. There are still no accounts, no ads and no cookies.
- Feedback could also be sent by email. This was removed again in 1.154.2.

## [1.154.0] — 2027-01-02

### Added

- **Start here.** Ten of our best games, from today's Prism puzzle to pinball, bridge building and chess, lead the home
  screen on your first visit. Once you have played something, your recent games and today's puzzles come first again. The
  README opens with the same ten.
- A link to send feedback at the end of the home screen.

## [1.153.1] — 2027-01-01

### Changed

- Updated the development dependencies: Vite 8.4.6, its React plugin 6.4.0, typescript-eslint 8.79.0, Playwright 1.66.1
  and globals 17.15.1. Nothing changes in the games.

## [1.153.0] — 2026-12-25

### Added

- **Challenge a friend.** After a game of Number Forge, Quick Sums, Letter Ladder, Anagram Rush or Market Day, send a link:
  your friend gets the same puzzles at the same level, with your score to beat, and can challenge you back. No accounts, and
  nothing is uploaded: the link holds it all. Challenge games don't change best scores.

### Changed

- **Five Scrolls** has new step patterns on twelve of its sixteen scrolls.

## [1.152.0] — 2026-12-24

### Added

- **Licences** page, linked from the footer and About, with the notices of the open-source software and word lists in the
  app. It works offline.

### Changed

- **Paddle Tour** is the new name of the paddle-and-ball game against eight rivals. Best scores, progress, streaks,
  reached sets and favourites move over by themselves, also from older backups, and old links still work.

### Removed

- **Block Drop.**

## [1.151.0] — 2026-12-24

### Added

- **Simplified Chinese (简体中文).** The menus, all 167 games with their titles, rules and in-game text, and the web page of
  each game. It follows your device's language, or pick it in Settings. Word games keep their English words.
- Web pages of games and groups link to the same page in every other language.

### Changed

- Game titles, and labels such as “Combo” and “Par”, are drawn from each language's own text inside the last few games that
  still drew them in English.
- Long text drawn inside games can wrap in languages without spaces.
- Size budgets: 16 kB for the largest game (was 14) and 1,300 kB in all (was 1,200), to hold a third language.

## [1.150.0] — 2026-12-24

### Added

- **Game controllers.** Connect a gamepad and press any button. The D-pad or left stick moves, A selects, LB and RB
  are Q and E, and Start pauses. The right stick moves a pointer that A or RT taps, so games made for tapping work too.
  The home screen, settings and menus can all be used from the controller, and B goes back.
- A second controller plays the WASD side of Tandem.
- Unplugging the controller pauses the game.

## [1.149.0] — 2026-12-24

### Added

- **Surprise me**, at the top of the home screen, opens a random game that you haven't played lately.
- **More like this**: the game-over screen suggests three similar games, putting ones you haven't played lately first.

### Fixed

- **Block Drop** no longer freezes without a game-over screen, and without saving your score, when you hard-drop or hold
  a piece as the stack reaches the top.

## [1.148.0] — 2026-12-24

### Added

- **Favourites.** Star a game on its card, start screen or game-over screen, and it appears in its own row on the home
  screen.
- **Slow mode.** *Settings → Game speed* runs 27 games that need quick reactions, such as Snake, Pong and Lumo Leap, at
  75% or 50% speed. Each speed has its own best scores.

### Changed

- *Continue playing* remembers the last twelve games instead of four.

### Fixed

- On phones, the top of a tall start screen, such as Snake's, was cut off. You can now scroll up to it.

## [1.147.0] — 2026-12-24

### Added

- **Back up your progress.** Settings can save your scores, unfinished games, streaks and settings to a file, and restore
  it on another phone or browser. The file stays with you: there is still no account, and nothing is uploaded.
- PocketArcade asks the browser to keep your data when the device runs low on space. Settings shows whether it agreed.

### Changed

- The first page loads faster: the games' preview drawings now arrive just after it, in a file of their own. This also
  makes room for many more games.

## [1.146.3] — 2026-12-24

### Fixed

- The English word games no longer accept, suggest or show rude words and slurs. **Anagram Rush** could list one when a
  round ended, because it shows every word the letters make.
- In Spanish, translated game names now also appear in *Seguir jugando*, today's puzzles, the calendar, the game screen
  and shared results. These used to show the English name.
- When the browser's storage is full, your saved scores and progress stay visible instead of seeming to vanish until you
  reload. The game's start, pause and game-over screens now say when new progress can't be saved.
- The language setting no longer says that game text is only in English.

## [1.146.2] — 2026-12-22

### Fixed

- The daily check of the live site no longer reports the games as broken when Cloudflare's analytics script, added by
  the host, fails to load, and it allows slow page loads over the internet a longer time limit and one more retry
  ([#16](https://github.com/slightlabs/pocketarcade/issues/16)). Nothing changes in the games.

## [1.146.1] — 2026-12-19

### Changed

- Updated the development dependencies, including Vite 8.4.3, ESLint 10.17.0, typescript-eslint 8.76.0 and Playwright
  1.66.0. Nothing changes in the games.
- A slow Tandem test has a longer time limit, so it no longer fails on a busy computer.

## [1.146.0] — 2026-12-19

### Added

- **Lumen Ward**, **Cinder Keep** and **Deepdelve** can now start again from any wave, night or floor you have reached, with
  your towers, upgrades or hero as they were then. Before, losing a run lost everything, and Lumen Ward also forgot the
  run when you left.

### Fixed

- Switching difficulty (or hero, or board) on the start screen and back no longer erases an unfinished game.

## [1.145.0] — 2026-12-19

### Added

- **Start from any stage you have reached.** Thirteen games with stages now save on your device each time you pass one, and
  offer a *Start from* choice on the start, pause and game-over screens, separately for each difficulty:
  - Brick Breaker, Pong, Lumo Leap, Dino Chomp and Ember Front used to start over every time. They start the chosen stage
    with fresh lives and a score of 0.
  - Aether Wing, Cannon Crest, Velvet Cue, Banner Tactics, Crownfall, Driftwood Isle, Ironvale and Shardbound used to lose
    everything when a run ended. They bring back your upgrades and score as they were when you reached the stage.

### Changed

- **Restart** in these games goes back to the start of the current stage, unless you choose another.

## [1.144.0] — 2026-12-18

### Added

- The last four of twenty new **strategy games**, each with twelve levels, stars and saved progress:
  - **Archipelago**: a sea empire in ten minutes, with exploring, building, science and rival captains.
  - **Shadow Network**: recruit a chain of agents, reason out the informers and dodge the inspector.
  - **Convoy**: raiders show where they will strike; push, block and shoot to bring the merchants through.
  - **Five Scrolls**: a duel where every move you use goes to your rival next.

### Changed

- The total download budget is now 1200 kB, to make room for the new games. Each game still loads only when opened.

## [1.143.0] — 2026-12-18

### Added

- Four games of **money and politics** in Strategy & tactics, each with twelve levels, stars and saved progress:
  - **Gavel**: outbid rivals with habits of their own, in open and sealed auctions.
  - **Majority**: win seats, not just votes, with rallies, canvassing and adverts.
  - **Moonbase Nine**: grow a base on the Moon, one building a day, through dust and meteors.
  - **Silk Roads**: claim roads between market towns to fill your contracts before rivals cut you off.

## [1.142.0] — 2026-12-18

### Added

- Four **crisis games** in Strategy & tactics, each with twelve levels, stars and saved progress:
  - **Firebreak**: hold back a wildfire that shows exactly where it will burn next.
  - **Floodgate**: run a river's dams through a wet season without flooding the towns or wasting the water.
  - **Fever Map**: stop an outbreak with clinics, closed roads, vaccines and a race for the cure.
  - **Gridkeeper**: match a city's power demand with coal, gas, water, wind, sun and batteries.

## [1.141.0] — 2026-12-18

### Added

- Four **war games** in Strategy & tactics, each with twelve levels, stars and saved progress:
  - **Dice Legion**: conquer a hex country with dice, reading the odds and joining up your lands.
  - **Frostline**: a winter front where every unit needs an unbroken supply line, and so does the enemy.
  - **Deep Signal**: find hidden submarines by crossing sonar answers.
  - **Siegecraft**: run a siege day by day, from foraging and tunnels to the final storm.

## [1.140.0] — 2026-12-18

### Added

- Four **board duels** in Strategy & tactics, each with twelve levels, stars and saved progress:
  - **Stonewall**: race across the board, or spend your turn building walls in the other side's way.
  - **King's Flight**: a Norse siege game; lead the escaping king, then the army hunting him.
  - **Nine Stones**: Go, taught from your first capture up to the nine by nine board.
  - **Sunhollow**: grow a wood in a shared clearing while the sun moves round and tall trees cast shade.
- A shared kit for campaign games (level map, stars, rules page, saving and keyboard control).

## [1.139.0] — 2026-12-18

### Added

- **Reefkeeper** in Sim & tycoon: look after a coral reef, one day at a time.
  - A working food chain: corals compete with weed, grazers eat the weed, hunters eat the grazers, and live graphs show how they are doing.
  - Twelve reefs with their own goals, through storms, heatwaves, weed blooms, starfish plagues and fishing nets.
  - Thirty species to keep alive long enough to write in your log, each showing what it eats and what eats it.

## [1.138.0] — 2026-12-18

### Added

- **Unravel** in Words: trace hidden words on a theme through a knitted grid. Each one comes undone and the letters above drop;
  use every letter to win.
  - Sixty levels and a daily puzzle, with their own words in English and Spanish. The daily result can be shared without spoilers.
  - Hints spell out the next word bit by bit, and the game says when the remaining words are tangled, so you can undo.

## [1.137.0] — 2026-12-18

### Added

- **Tandem** in Two players: two birds carry a parcel on one stretchy rope.
  - Thirty levels to fly with a friend, or alone with two thumbs: carry, swing and throw past spikes, moving walls, storms and wind.
    Stars for never dropping the parcel and for picking up every gem.
  - Five contests where each player pulls for their own side, against a friend or the computer.
  - On a keyboard, one player uses WASD and the other the arrow keys.

## [1.136.0] — 2026-12-18

### Added

- **Chimewright** in Puzzles: build a marble run that plays a tune.
  - Thirty original tunes in five worlds. Chimes ring their column's note, ramps steer marbles, splitters make two of one,
    and flippers send them left and right in turn. Stars for using few pieces, and hints that show where pieces go.
  - A studio for tunes of your own, with four scales, which you can share as a link.

## [1.135.0] — 2026-12-18

### Added

- **Sandfall** in Puzzle: a falling-sand game. Dig and draw planks so sand, water and lava pour where you want them.
  - Forty levels in five worlds: fill jars, water plants until they flower, and let lava burn through wooden doors.
    Stars for neat digging, and hints that show where to dig.
  - A sandbox with ten materials to play with, which keeps what you made.

## [1.134.0] — 2026-12-18

### Added

- **Beetle Code** in Kids: learn to code by snapping blocks into a program that walks a hungry beetle to every leaf.
  - Forty levels in four worlds: steps, repeats, questions about the garden, and a block of your own that can even use itself.
    Stars for short programs, and hints when you are stuck.
  - Build your own levels. Once you have solved one, share it as a link for a friend to play.
- Games can now share things players make, as links.

## [1.133.0] — 2026-12-17

### Added

- A page for every game, with how to play, a screenshot and a Play button, in English and Spanish, plus an index and a page
  for each group such as *Maths games for kids*. Search engines can now find each game; before, they saw a single page.
- A preview image for every game when its link is shared in a chat or post.
- A sitemap.

### Changed

- Share links open the game's own page, so the preview shows that game. Shared daily puzzles still open on the right day.

### Fixed

- When sharing a daily puzzle fails, the text to copy links to that puzzle rather than the ordinary game.

## [1.132.0] — 2026-12-17

### Added

- **Feedback** page, linked from the footer, About and every game's pause screen: report a bug, improve a game or suggest
  a new one. It opens a GitHub form with the game, version and device filled in; nothing is submitted until you send it.
- An *Improve a game* issue template, and a "Which game?" field on bug reports.

## [1.131.1] — 2026-12-12

### Changed

- Fresh screenshots, with all twelve new Maths for kids games.

## [1.131.0] — 2026-12-12

### Added

- **Sum Bridge** in Maths for kids: fill the gaps so that every sum is true.
  - Adding and taking away, then bridges whose columns are sums too, then times and dividing. Spare planks to fool you.
  - Thirty levels, then an endless mode.

## [1.130.0] — 2026-12-12

### Added

- **Zoo Charts** in Maths for kids: count the animals, make the chart, then use it.
  - Bars from animals and from tally marks, pictograms where a picture is worth 2, 5 or 10, and scales that count in
    twos, fives and tens. How many more elephants than lions?
  - Thirty levels, then an endless mode.

## [1.129.0] — 2026-12-12

### Added

- **Number Sorters** in Maths for kids: which hoop does the number go in?
  - Odd, even, more, less, and times tables. Two hoops can cross, and then a number may fit both.
  - Some hoops have a secret rule to work out. Thirty levels, then an endless mode.

## [1.128.0] — 2026-12-12

### Added

- **Treasure Steps** in Maths for kids: help the pirate to the treasure.
  - Dig at (3, 2), count squares from the palm tree, then write a list of steps and watch the pirate walk it.
  - Later the pirate turns on the spot, and the treasure is buried too. Thirty levels, then an endless mode.

## [1.127.0] — 2026-12-12

### Added

- **Bubble Bonds** in Maths for kids: which numbers go together?
  - Pop pairs that make 10, 20 and 100, then three bubbles at a time, numbers so far apart, and times tables.
  - Thirty levels, then an endless mode.

### Fixed

- Endless mode in the Maths for kids games really has no lives now.

## [1.126.0] — 2026-12-12

### Added

- **Measure Up** in Maths for kids: read the scale and make just the right amount.
  - Rulers, jugs, kitchen scales and thermometers. Some ribbons don't start at 0, and not every mark has a number.
  - Thirty levels, then an endless mode.

## [1.125.0] — 2026-12-12

### Added

- **Mirror Garden** in Maths for kids: plant flowers so that both sides of the mirror match.
  - Upright and flat mirrors, two at once, and slanted ones, with up to three kinds of flower.
  - Thirty levels, then an endless mode.

## [1.124.0] — 2026-12-12

### Added

- **Fair Shares** in Maths for kids: share the treats so that everyone gets the same.
  - Deal them out at first, then work out how many each friend gets. The dog eats what's left over.
  - Later, fill bags with so many in each. Thirty levels, then an endless mode.

## [1.123.0] — 2026-12-12

### Added

- **Bun Bakery** in Maths for kids: ones, tens and hundreds you can pick up.
  - Make the number on the order, add two orders and pack ten loose buns into a tray, or take an order from the shelf
    and open a tray when there aren't enough buns.
  - Thirty levels, up to 999 buns, then an endless mode.

## [1.122.0] — 2026-12-12

### Added

- **Pizza Parts** in Maths for kids: make the fraction on the order.
  - Tap slices to cover them. Later you choose how to cut the pizza too, find equal fractions, use two toppings, and
    add or take away parts.
  - Thirty levels, then an endless mode.

## [1.121.0] — 2026-12-12

### Added

- **Field Day** in Maths for kids: fence a farm into fields, each as big as the number on its sign.
  - As you draw a field it shows its times table: 3 × 4 = 12.
  - Thirty farms, from 4 by 4 up to 7 by 8, then an endless mode.

## [1.120.0] — 2026-12-12

### Added

- A new group on the home screen, **Maths for kids**, with games for ages 7 to 8. Nobody loses: there are no lives and
  no clock, and every finished level earns a star. Quick Sums, Clock Wise, Spare Change and Count Up are there too.
- **Frog Hop**, its first new game: catch the fly by hopping along a number line.
  - Hop in ones, tens and hundreds, and use as few hops as you can. Watch out for crocodiles!
  - Thirty levels, to 20, to 100 and then to 1000, then an endless mode.

## [1.119.0] — 2026-12-12

### Added

- **Sixfold** now draws on all 24 IQ games, and has a **No timed puzzles** choice for those who'd rather not be rushed.

### Changed

- Fresh screenshots of all 129 games.

## [1.118.0] — 2026-12-12

### Added

- **Ballpark** in IQ games (and Brain & maths): judge amounts by eye, and know how sure you are.
  - Crowds of dots, lengths, parts, angles, totals and products. Set a range: a narrow one scores more, but if the
    answer is outside it you get nothing.
  - Thirty levels, then an endless mode. This completes the set of 25 IQ games.

## [1.117.0] — 2026-12-12

### Added

- **Stackyard** in IQ games (and Puzzles): load a ship in order from stacks in a muddle.
  - The ship takes the next container as soon as it is on top. Move the rest out of the way in as few lifts as you can.
  - Thirty levels with the fewest lifts worked out, from three stacks to six, then an endless mode.

## [1.116.0] — 2026-12-12

### Added

- **Switchback** in IQ games (and Brain & maths): how fast can you change your mind?
  - Send each wagon down the right track. The rule is a secret, and after a few right answers it changes.
  - Thirty levels, from two possible rules to four, then an endless mode.

## [1.115.0] — 2026-12-12

### Added

- **Tumbledie** in IQ games (and Puzzles): roll a die so that the right number is on top at each goal.
  - The edges of the die show every side. Later, locked squares only let the die in with one number up.
  - Thirty levels with the fewest rolls worked out, then an endless mode.

## [1.114.0] — 2026-12-12

### Added

- **Cloudchamber** in IQ games (and Puzzles): find hidden crystals by firing rays into the fog.
  - A crystal swallows a ray that hits it and turns away one that passes beside it. Any layout that explains every
    ray counts as right.
  - Thirty levels, from two crystals to five in bigger boxes, then an endless mode.

## [1.113.0] — 2026-12-12

### Added

- **Triad** in IQ games (and Puzzles): all the same, or all different.
  - Find every triad on the table; on some levels you see two cards and make the third yourself.
  - Thirty levels, from two features to four and up to twelve cards, then an endless mode.

## [1.112.0] — 2026-12-12

### Added

- **Lucky Wells** in IQ games (and Brain & maths): find the best well before your buckets run out.
  - Stars come from which wells you choose, not from how lucky the buckets were.
  - Thirty levels, up to six wells, some that pay more but less often, and rain that moves half way. Then an endless
    mode.

## [1.111.0] — 2026-12-12

### Added

- **Unbroken** in IQ games (and Puzzles): go over every line of a figure without lifting your finger.
  - Later figures have one-way lines, and double lines to draw twice. Stepping back costs stars.
  - Thirty levels, every one drawable in a single stroke, then an endless mode.

## [1.110.0] — 2026-12-12

### Added

- **Guest List** in IQ games (and Brain & maths): never forget a face.
  - Guests arrive one by one and give their names. Then greet each at the party, and later bring the treat they asked
    for, even after they change clothes.
  - Thirty levels, from three guests to nine, then an endless mode.

## [1.109.0] — 2026-12-12

### Added

- **Slicewise** in IQ games (and Puzzles): see the cut before you make it.
  - Set a blade so that the flat face it leaves in a solid matches the outline. Three cuts to get it right.
  - Nine solids. Thirty levels, first only tilting the blade, then raising and turning it too. Then an endless mode.

## [1.108.0] — 2026-12-12

### Added

- **Alibi** in IQ games (and Puzzles): the diamond is gone. Work out who was where, when and with what, then accuse.
  - Every case has exactly one true story and no clue to spare. Notes mode, and clues you can cross off.
  - Thirty levels, from three suspects to five, then an endless mode.

## [1.107.0] — 2026-12-12

### Added

- **Inkworks** in IQ games (and Puzzles): work out which machines, in which order, turn each picture into the one below.
  - Eight machines: turn, mirror, flip, negative, drop, slide, grow and hollow. Run the line to see what comes out.
  - Thirty levels, from two machines to four with decoys, then an endless mode.

## [1.106.0] — 2026-12-12

### Added

- **Ferryman** in IQ games (and Puzzles): get everyone across the river.
  - Four kinds of river: animals that eat each other, boats with a weight limit, goblins who must not outnumber
    wizards, and races where the boat goes at the slowest rower's pace.
  - Thirty levels, each with the fewest possible crossings worked out, and a hint that sends the best next boat.
    Then an endless mode.

## [1.105.0] — 2026-12-12

### Added

- **Firefly Watch** in IQ games (and Brain & maths): a test of attention.
  - A few fireflies flash, then they all look the same and fly about. When they settle, net the ones that flashed.
  - Thirty levels, from two among six to six among thirteen, faster each time and later passing behind bushes. Then
    an endless mode.

## [1.104.0] — 2026-12-12

### Added

- **Cubefold** in IQ games (and Puzzles): finish a paper net so that it folds into the cube shown.
  - Choose which symbol goes on each blank square and which way up it sits. When you are right, watch it fold.
  - All eleven nets of a cube appear. Thirty levels go from one missing symbol to five, some with only one picture
    of the cube to work from. Then an endless mode.

## [1.103.0] — 2026-12-12

### Added

- **Cagework** in IQ games (and Puzzles): fill the grid so that every cage makes its number.
  - No number repeats in a row or column, and each cage adds, subtracts, multiplies or divides to its target.
  - Thirty levels from three by three to six by six, some with the signs hidden, each with exactly one answer. Then
    an endless mode.

## [1.102.0] — 2026-12-12

### Added

- **Skyline** in IQ games (and Puzzles): place towers so that every view from the edge is right.
  - Each row and column holds one tower of every height. An edge number says how many you can see from there, since
    tall towers hide shorter ones.
  - Thirty levels from four by four to six by six, each with exactly one answer, with pencil notes and hints. Then
    an endless mode.

## [1.101.0] — 2026-12-12

### Added

- **Vaultbreaker** in IQ games (and Puzzles): crack the vault's secret code.
  - Each guess shows how many symbols are in the right place and how many are in the wrong one.
  - A dial counts the codes that still fit, so you can see how much each guess taught you.
  - Thirty levels, from three symbols to five with repeats, then an endless mode. Sixfold draws on it too.

## [1.100.0] — 2026-12-12

### Added

- **Sixfold** in IQ games (and Brain & maths): a mixed thinking test.
  - Twelve puzzles, two each for reasoning, deduction, space, memory, planning and numbers. The second of each pair
    is harder or easier depending on how the first went.
  - Ends with a six-sided profile, your trend since last time, and games to try for your weakest skill. It is a game
    score, not an IQ.
  - A test in progress is saved after every puzzle.
  - The daily six gives everyone the same six puzzles.

## [1.99.0] — 2026-12-12

### Added

- **Last Stone** in IQ games (and Strategy): take turns taking stones against a computer that never slips.
  - Every level starts in a position you can win, so any loss can be thought through.
  - Thirty levels: one pile, several piles, at most three at a time, odd sets of allowed numbers, and finally games
    where taking the last stone loses. Then an endless mode.
  - A hint shows a winning move, or takes back the one that lost it. Afterwards it explains the winning idea.

## [1.98.0] — 2026-12-12

### Added

- **Gridlock** in IQ games (and Puzzles): slide cars and lorries along their lanes to let the red van out.
  - Sixty packed yards found by computer search, from 4 moves to 29. Match the fewest moves for three stars.
  - Undo and restart freely; a hint makes the best next move from wherever you are.

## [1.97.0] — 2026-12-12

### Added

- **Order Up** in IQ games (and Brain & maths): a working-memory game at a noodle counter.
  - The newest customer says an order while the one at the window waits for theirs. Serve from memory and keep up.
  - Thirty levels, from one customer back to four, with drinks to remember and customers who won't wait. Then an
    endless mode.

## [1.96.0] — 2026-12-12

### Added

- **Blockwright** in IQ games (and Puzzles): stack blocks so your model throws the shadows on the walls.
  - Tap the plan to raise towers and watch the model grow. The shadows fill in as they match and turn red if you
    overshoot.
  - Use as few blocks as you can: one tower can serve a column and a row at once.
  - Thirty levels on grids from three to five squares wide. Later levels hide the top view or add soft ground. Then
    an endless mode.

## [1.95.0] — 2026-12-12

### Added

- **Two Faces** in IQ games (and Puzzles): some islanders always tell the truth, the rest always lie.
  - Read what they say about each other and give everyone the right mask. Every puzzle has exactly one answer.
  - Thirty levels from two people to seven: who lies, who is alike, how many liars there are, what one person would
    say about another, and finally a Trickster whose words prove nothing. Then an endless mode.

## [1.94.0] — 2026-12-12

### Added

- **IQ games**, a new group on the home screen. Twenty-four thinking games and a mixed test will arrive here one at
  a time; Pattern Sense, Balance Bench and Number Forge are listed here too.
- **Rulesmith**, the first of them: a secret rule lights the lamp, and you find it by experiment.
  - Change a figure's shape, fill and dots, test it, and see whether it obeys.
  - Prove you know the rule by sorting six new figures. Fewer tests earn more stars.
  - Thirty levels, from one feature to two-part rules to rows of pieces that are compared, plus an endless mode.
    Each answer explains the rule.

### Changed

- Raised the bundle budgets on purpose to make room for the series: shell 132 to 142 kB, language pack 23 to 31 kB,
  total 860 to 1000 kB.

## [1.93.1] — 2026-12-11

### Changed

- The live site check now waits for the deployed bundle instead of sleeping for a fixed time.
- Updated the typescript-eslint development dependency to 8.75.0.

## [1.93.0] — 2026-12-11

### Added

- **Waggle** in Brain & maths (and Sim): read the honeybee's waggle dance and send the foragers to the flowers.
  - On the comb, the angle of the scout's waggle run from straight up is the flowers' bearing from the sun. The
    length of the run gives the distance, shown on a stopwatch bar.
  - The sun crosses the sky from east at dawn to west at dusk, so the same dance points somewhere new by afternoon.
  - Tap the meadow where you think the flowers are. The nearer you land, the more nectar comes home, and richer
    patches give more.
  - Ten days of six dances that take the helpers away: first the sun ray, then the distance readout, then the
    rings. On cloudy days the sun itself is hidden, and you work out where it is from the clock.
  - Stars come from each day's share of the nectar, and progress saves.

## [1.92.0] — 2026-12-10

### Added

- **Lockflight** in Puzzles: work narrowboats up and down a flight of canal locks while saving water.
  - Run a paddle and one step of water falls through a gate:
    - The top reservoir fills the lock below it, and a full lock empties into the next.
    - Short pounds between locks hold up to three units.
    - Water falling into a full lock or a brimming pound spills over the weir and is lost.
  - Gates open only when the water is level on both sides. A lock holds one boat, and a pound with a boat in it
    can't be drained dry.
  - Every unit drawn from the top reservoir counts, so boats going up can use the water that boats going down
    bring with them.
  - Twenty flights, from a single lock to five-lock staircases and flights with short pounds. A search over every
    state gives each flight's exact par. Undo, restart, and progress saves.

## [1.91.0] — 2026-12-10

### Added

- **Belfry** in Puzzles: ring the changes on a tower of bells.
  - Each change swaps neighbouring bells, and no bell moves more than one place, as with real bells.
  - Ring from rounds to a named row (Priory, Queens, Kings, Tittums, Whittingtons, Backrounds) in as few changes
    as you can. A search over every row gives the exact par.
  - Twenty-four peals on four to eight bells, in three chapters:
    - Call changes: swap freely.
    - Treble at lead: the treble may never move.
    - Hunting: the treble must move every change.
  - Each row rings out note by note as the bells swing. A chart traces the treble's and tenor's paths down the
    rows, as in a method diagram. Tips show a change that gets one step closer and cost a star. Progress saves.

## [1.90.0] — 2026-12-10

### Added

- **Loomwork** in Puzzles: weave a pattern by working out its draft.
  - Each warp thread runs through one shaft, and each row of weft lifts some shafts. Where a lifted warp crosses
    the weft its colour shows; elsewhere the weft shows.
  - Twenty-five cloths in five chapters:
    - Plain weave and Twills: the threading is given, so you mark the lifts.
    - Colour & weave: striped threads turn simple weaves into checks and houndstooth.
    - Threading: the lifts are given, so you thread the warps.
    - Whole drafts: nothing is given, and any draft that weaves the same cloth counts.
  - The cloth is drawn as real crossings, with a match meter and the target pattern beside it. Drag to mark
    several boxes at once. Tips fix a row or a thread and cost a star. Progress saves.

## [1.89.0] — 2026-12-10

### Added

- **Ridgecall** in Puzzles: carry a radio signal from the station to every village over real hills.
  - Masts link only when they are in range and the line between their tips clears the ground. A ridge, or a
    forest on one, cuts the signal; water never does. Villages receive but never pass the signal on.
  - Hold a finger on the map to see what a mast there would reach: green lines to masts it can see, red dashes
    where a hill is in the way. Let go to build it.
  - Thirty maps in five regions (meadows, coast, highlands, old forest, high peaks). Each map is checked by a
    solver, which also sets its par. Matching par earns three stars, and a tip costs one. Progress saves.
  - A shaded relief map with contour lines, blinking mast lights and signal pulses running down the links.

## [1.88.1] — 2026-12-10

### Fixed

- A broken test in the last three releases (v1.86.0 to v1.88.0) stopped them deploying. This release ships
  Waterworks, Mines and Nonogram together.

## [1.88.0] — 2026-12-10

### Changed

- **Nonogram: the Picture Book and a daily grid.**
  - Twenty-four hand-drawn pictures to uncover, eight each at 5×5, 8×8 and 10×10: a heart, a cat, a rocket, an
    owl, a castle, a whale and more. Every one is checked to be solvable by logic alone.
  - Each picture colours in when solved and shows its name. Stars are for solving without hints.
  - The book page shows your solved pictures as coloured thumbnails.
  - Daily grid: an 8×8 that's the same for everyone each day, in the daily calendar.
  - Quick grid keeps the random patterns, with their sizes and best scores.

## [1.87.0] — 2026-12-10

### Changed

- **Mines: the Minefield Tour and a daily field.**
  - Fifteen shaped fields: rectangles, diamonds, crosses, rings and hearts. They grow in size and mine density
    as you go.
  - Hearts: each tour field gives you three. Stepping on a mine costs one heart and marks the mine, and play goes
    on. Every heart you keep is a star, and progress saves.
  - Daily field: a 10×14 field with three hearts. It opens from the same starting area for everyone each day.
  - Classic keeps one-mine-ends-it play, with its sizes and best scores.

## [1.86.0] — 2026-12-10

### Changed

- **Waterworks: Pipe Packs and a daily board.**
  - Thirty fixed boards in three packs: Garden taps, Town mains and City works, growing from 4×4 to 9×9. Each
    board awards up to three stars for solving within par turns, with one off for each hint. Progress saves.
  - Gaps: the later packs leave patches of grass in the board, so the pipes have to route around them.
  - Daily board: a 7×7 with gaps, the same for everyone each day, in the daily calendar.
  - Quick board keeps the old random boards, with their sizes and best scores.

## [1.85.0] — 2026-12-10

### Changed

- **Clock Wise: A Day Out.**
  - Twelve moments through a day, from waking up and catching the bus to the park, a film and bedtime. Each has
    six questions, and times fall in that moment's hours, so breakfast is in the morning. Each moment awards up
    to three stars, and progress saves.
  - Set the clock: a new kind of question where you drag the long hand round and the short hand follows, as on a
    real clock. Sweeping past 12 carries the hour on. There are ±1 hour buttons, and arrow keys work too.
    - Early moments show a digital readout as you turn.
    - Later moments ask you to set "25 minutes later".
    - A wrong answer shows ghost hands where the right ones go.
  - A sky for each time of day, from dawn pink to night.
  - The classic quiz keeps its ten clocks, levels, best scores and progress notes.

## [1.84.0] — 2026-12-10

### Changed

- **Spare Change: the Corner Shop.**
  - Twelve days across six shops: sweet shop, bakery, toy shop, market stall, bookshop and cinema. Each day
    awards up to three stars for right change, with the fewest coins. Progress saves.
  - New customers on later days:
    - baskets of two or three items to add up before you work out the change;
    - helpful customers who add a coin or two so the change comes out round;
    - a low till, where a coin has run out. The fewest-coins answer then accounts for what's left in the till.
  - Each shop has its own coloured awning.
  - The classic till keeps its eight customers, levels, best scores and progress notes.

## [1.83.0] — 2026-12-10

### Changed

- **Echo Grid: Star Charts.**
  - Fifteen charts in five skies, each with a target path length and three lives, on grids from 3×3 to 5×5.
    Each chart awards up to three stars for few slips, and progress saves.
  - New rounds come every other round:
    - mirror rounds, where you tap the path flipped left to right along a dashed centre line;
    - decoy rounds, with red flashes to ignore;
    - backwards rounds;
    - the last charts mix all three.
  - Graphics: a starry night sky, cells that glow as stars when lit, and the path you tap drawn as a gold
    constellation.
  - Classic keeps the endless mode, with its levels, best scores and progress notes.

## [1.82.0] — 2026-12-10

### Changed

- **Spot the Difference: the Picture Walk.**
  - Twelve scenes in four places: a meadow, a beach with waves, a starry night sky and snowy mountains. Each scene
    awards up to three stars for finishing near par with few slips, with one star off for each hint. Progress
    saves.
  - New, subtler changes: an object can shift a little sideways or turn upside down, and you can tap either spot
    to find a moved one.
  - Scenes grow from three differences to eight.
  - Night scenes leave out colours that would vanish on a dark sky.
  - Quick game keeps the old one-picture mode, with its levels and best scores.

## [1.81.0] — 2026-12-10

### Changed

- **Count Up: the Counting Trail.**
  - Twelve stages of six rounds each, with up to three stars a stage for answers right first time. Progress saves.
  - Stages bring in new kinds of question:
    - quick looks, where the picture hides after a moment;
    - adding up two groups;
    - "how many more", comparing two groups;
    - make ten, where you count the empty boxes in a ten-frame.

    The last stage mixes them all.
  - When you answer, the reveal counts in reading order and explains the answer:
    - in a sum, it counts across both groups;
    - in a comparison, it counts the extras;
    - in a ten-frame, it numbers the empty boxes.
  - Quick game keeps the old ten counting rounds, with their levels and best scores.

## [1.80.0] — 2026-12-10

### Changed

- **Memory Match: the Sticker Trail.**
  - Fifteen boards, growing from three pairs to twelve, along a winding trail. Each board awards up to three stars
    for finishing near par, and progress saves.
  - Twins: later boards hide twins, the same shape in two colours, so you have to look closely. A corner dot marks
    each twin, so colour isn't the only clue.
  - Swappers: on the last boards, two face-down cards trade places after every miss, with a slide you can follow.
  - Quick game keeps the old one-board mode, with its sizes and best scores.
  - Graphics: a deep-blue table, card shadows and gradient backs, sparkles when you find a pair, and a fan of cards
    on the menu.

## [1.79.0] — 2026-12-10

### Changed

- **Pong, rebuilt as a tour.**
  - Rivals: eight named rivals, one per set, each with their own paddle width, speed, accuracy and spin. They run
    from Rookie Rae and The Wall to Professor Spin and The Champion, who then returns sharper for every rematch.
  - Spin: moving your paddle as you hit curves the ball, and spin-loving rivals bend their returns away from you.
  - Smash: five returns in a row charge a smash, a faster shot the rival struggles to read.
  - Graphics: a neon arena tinted for each rival, glowing paddles, a ball trail that shows the curve, hit sparks, a
    smash flash, and an intro card for each rival.
  - Easy, Normal and Hard and the best scores are unchanged.

## [1.78.0] — 2026-12-10

### Changed

- **Brick Breaker, rebuilt.**
  - Levels: thirty designed levels across five worlds (Night Sky, Nebula, Reef, Forge and Fortress), with pyramids,
    diamonds, checkerboards, columns and a picture level ending each world.
  - Bricks: tough bricks crack before they break, steel never breaks but doesn't block the level, and bombs blow up
    their neighbours in chain reactions.
  - Power-ups fall from broken bricks: wide paddle, multi-ball (the round goes on while any ball is in play), slow
    motion, a fireball that burns straight through, and the odd extra life. Every fifth level also earns a bonus
    life.
  - Graphics: glossy bevelled bricks, metal steel, lit bombs, a ball trail, brick shards, screen shake on
    explosions, a glowing capsule paddle, a sky for each world, and power timers in the corner.
  - Tests cover every level, steel, bomb chains, each power-up and the bonus lives.

## [1.77.0] — 2026-12-10

### Changed

- **Snake, rebuilt.**
  - Two modes:
    - **Classic:** the endless high-score game, with its Easy, Normal and Hard levels and best scores kept.
    - **Journey:** twenty walled gardens. Each has an apple goal and a par time for three stars, and progress saves
      as you go.
  - Eating quickly builds a combo up to ×3. Every fifth apple brings a golden apple, worth five apples, or a berry
    that slows time for five seconds.
  - Graphics: a grassy garden board with hedge walls, a smooth snake with eyes and a flicking tongue, drawn apples,
    berries and golden apples, sparks and score pop-ups.
  - Tests check that every garden's start is clear, that every open cell is reachable, and that walls, combos,
    bonuses and stars work.

## [1.76.0] — 2026-12-10

### Changed

- **New categories that match how people pick games.** Twelve groups instead of nine: Action & arcade, Puzzles,
  Strategy & tactics, Sim & tycoon, Adventure & RPG, Sports, Cards & tiles, Board games, Words, Brain & maths, Kids
  and Two players.
  - The old Arcade group held thirty games, so sports, sims and adventures now have their own homes.
  - A game can sit in more than one group. Runeward appears under Cards and Adventure, the board games under Two
    players, and Clock Wise and Spare Change under Kids.
- **Finding games on the home screen:**
  - A search box matches a game's name, description or group, ignoring accents.
  - A length filter shows quick rounds or long play.
  - A "New games" row links the latest releases.
  - Cards carry "New" and "Saves progress" badges.
- **Game of the day** now picks from the long games: careers, campaigns and level sets.

### Removed

- Nine games that repeated another or ended too quickly:
  - Fuse Cube and Tile Fuse: 2048 covers slide-and-merge.
  - Reedwater: Tidecraft is the fishing career.
  - Hollow Swarm: Thornveil is the horde survivor.
  - Neon Rally: Dust Rally is the racing championship.
  - Star Courier: Farhaul and Market Day cover trading.
  - Glowtail: Snake.
  - Orbit Hop and Blackout.

## [1.75.0] — 2026-12-10

### Added

- **Kiteline** in Arcade: fly a kite on a real tether through twelve two-minute days, from a calm meadow to a storm
  front.
  - Physics: the kite rides on lift across the apparent wind and drag along it, with gravity, and the line holds it
    taut.
  - Line control: pull down to reel in and gain airspeed through lulls, hold still to lock the spool, and let go so
    line runs out when a gust would snap it. Strain builds on a locked spool in strong wind.
  - Drag sideways to steer across the wind and through ribbons. Birds cross the sky, and a kite flown past
    overhead loses its lift and falls back.
  - A warning flag shows before each gust or lull. You have three kites a day, and stars come from the ribbons you
    catch over the target.
  - Graphics: twelve places with their own skies and scenery (sea, rooftops, harbour houses, dunes, snow), grass
    and clouds that move with the wind, wind streaks, a sagging line that reddens under strain, a streaming tail
    with bows, and a windsock.
  - Saves as you go. Available in English and Spanish.
  - Tests cover flight in a breeze, crashing in a calm, snapping a locked line in a gust, steering, safety past
    overhead, line limits, wind easing between gusts and lulls, and day results.

## [1.74.0] — 2026-12-10

### Added

- **Shadowplay** in Puzzles: hold paper cut-outs between a lamp and the wall so their shadows make a figure.
  - Drag a shadow across the wall, turn its piece in eighths, and slide it nearer the lamp for a bigger, softer
    shadow or nearer the wall for a small, sharp one.
  - A meter compares your shadow with the target on a sampled grid. Reach 86% to cast the figure. Peeking at a
    chalk outline caps you at two stars.
  - Twenty-four figures, from a sun to a snail, each built from exactly the pieces you are handed.
  - Graphics: a lamplit plaster wall, penumbras that widen with depth, coloured cut-outs on sticks that move across
    the stage as you work, and a hand-shadow rabbit on the title.
  - Saves as you go. Available in English and Spanish.
  - Tests check that every figure is exactly reachable on the snap grid, that the starting tray never matches, that
    depth grows shadows, and that near and far misses score correctly.

## [1.73.0] — 2026-12-10

### Added

- **Creasewise** in Puzzles: fold a printed sheet until the view from above matches the target picture.
  - Folding: drag from a square across a crease, and everything from that edge flips over the crease. Layers stack in
    reverse and show their backs, and folding a wide part over a narrow one overhangs the far side.
  - Every square has a front and a back. The paper is thin enough to see a faint ghost of what is printed on the
    other side.
  - Thirty sheets, from a two-square strip to six-by-six sheets that need five folds. Every puzzle is made by
    folding a random sheet, so each one is solvable in its par, and early sheets are checked to have no shorter
    solution.
  - Stars for matching par. You can undo and reset, and a hint shows the next fold. If you are off track, the hint
    tells you to undo first.
  - Graphics: cream paper with stacked edges, six coloured glyphs, an animated fold that swings each square over
    the crease and turns it to show its back, a cutting-mat background and dog-eared sheet cards.
  - Saves as you go. Available in English and Spanish.
  - Tests cover fold geometry (flips, stacking order and overhang), every sheet's own solution, no shortcuts on early
    sheets, stars and unlocks.

## [1.72.0] — 2026-12-10

### Added

- **Murmur** in Arcade: lead a starling flock north on a twelve-leg migration.
  - The flock: every bird flocks with its neighbours (spacing, alignment and cohesion) and eases toward your finger,
    so the whole cloud swirls and stretches as one. Birds find the gaps in tree lines, pylon rows and boulder fields
    by themselves, unless you lead them into trouble.
  - Hawks pick off isolated birds, but a hawk that dives into a dense swirl gets confused and gives up.
  - Storm fronts gust sideways, and lightning gives a short warning ring before it strikes.
  - Sweep past lone starlings to gather them in.
  - The route runs through marsh, fields, orchards, moors, hills, pine ridges, coast and high fells to the roost.
    Your flock carries over from leg to leg. A leg is lost if fewer than five birds remain, and you can fly it again
    with the flock you started it with. A full migration takes about twenty minutes.
  - Graphics: scrolling patchwork farmland with furrows and a winding river, trees, pylons with wires and boulders
    that are snow-capped up north, storm bands with rain and lightning bolts, drifting clouds, bird shadows, feather
    puffs and a swirling murmuration on the title screen.
  - Easy, Normal and Hard change hawk frequency, gap width and storm strength. Saves after every leg. Available in
    English and Spanish.
  - Tests cover leg generation, the flock holding together and avoiding rocks, gathering loners, lightning, hawk
    confusion, losing a leg and carrying the flock on.

## [1.71.0] — 2026-12-10

### Added

- **Lightkeeper** in Arcade: keep a lighthouse through foggy nights and bring the ships home.
  - Drag to turn the beam. A ship in the light can see the rocks and steers for harbour, picking a clear lane, and
    its captain keeps to that course for a few seconds after the beam moves on.
  - Ships left in the dark drift and slow to a crawl. Rocks stay hidden until the beam sweeps them, then fade from
    view.
  - Tap the lighthouse to switch between a wide beam and a long focused one for far-off ships.
  - Fifteen nights. Fog thickens, captains remember the light for less time, crosswinds push lost ships, and
    lightning storms light up the whole sea for a moment. Each night has three stars, and four wrecks end it.
  - Graphics: moonlit waves, drifting fog banks, a glowing beam cone, ships with lanterns and wakes, docks with town
    lights, a striped lighthouse and rain on storm nights.
  - Easy, Normal and Hard change how fast lost ships drift and how often ships arrive. Saves as you go. Available
    in English and Spanish.
  - Tests cover rock placement within beam reach, beam aim and turn speed, guided ships reaching harbour, a steady
    sweep winning the first nights, losing, stars and unlocks.

### Changed

- Raised the app shell budget to 132 kB and the language pack budget to 23 kB, leaving room for more games.
- Gave one long Hollow Swarm simulation test a 20-second timeout, because it ran past 5 seconds when the whole
  suite runs at once.

## [1.70.0] — 2026-12-10

### Added

- **Afterself** in Puzzles: a time-loop puzzle where you team up with yourself.
  - Each loop gives you a few turns. When they run out, or when you rewind early, time resets and every earlier self
    replays its moves beside you. Arrows show where each past self steps next.
  - Plates hold their doors open only while someone stands on them, and a door cannot close on anyone standing in it.
  - Crates can be pushed onto plates to hold them down for good, and past selves push crates too.
  - Twelve hand-made rooms, from a first plate-and-door to the finale, where you slip through each door in the one
    turn a passing self holds it open. Undo any move, rewind any loop, and earn ✦ for solving a room without undo.
  - Saves as you go. Available in English and Spanish.
  - Tests replay a known solution for every room, check that rooms with extra selves cannot be solved alone, and cover
    replay, doors, crates, losing and undo.

## [1.69.0] — 2026-12-10

### Added

- **Echowing** in Arcade: fly a bat up out of pitch-black caves by sonar.
  - Sight: the caves are dark. A ping sends out an echo ring that lights the rock as it sweeps past, then the walls
    fade back to black, so you fly from memory between pings.
  - Flying: hold and drag anywhere to steer like a joystick, and tap to ping. Brushing rock gently is safe; crashing
    into it costs one of three hearts.
  - Hazards and help:
    - Rock pillars and falling drips.
    - Owls that wake when you ping near them and hunt you for a few seconds.
    - Moths glow on their own, and every sixth one you eat mends a heart.
  - Twenty-four caverns in four cave systems, each longer and tighter than the last. Each cavern has three stars:
    reach the exit, eat half the moths, and eat every moth without losing a heart.
  - Easy, Normal and Hard change cave width and owl speed. Saves as you go. Available in English and Spanish.
  - Tests cover cave generation, ping cooldown and owls, brushes and crashes, healing, and winning a cavern.

## [1.68.0] — 2026-12-10

### Added

- **Strikelane** in Arcade: a bowling league career.
  - Bowling:
    - Drag the ball to choose your spot, then swipe up to bowl. Swipe faster for pace and flick sideways at the end
      to hook.
    - The ball skids through the oil and curves once it reaches the dry boards.
    - Pins scatter, tumble and knock each other over, and falling pins sweep their neighbours.
  - The camera follows the ball down the lane to the pin deck. A pin diagram shows what is left for the spare.
  - Six neon alleys with different oil lengths and hook. Each alley is three rounds of ten-frame games against
    rivals who get sharper, with full ten-pin scoring (strikes, spares and the tenth frame).
  - Prize money buys power, hook and accuracy at the pro shop.
  - Graphics: a perspective wooden lane with boards, arrows and an oil sheen, gutters, ceiling light panels and neon
    trim, plus shaded pins with red stripes and a rolling ball with finger holes.
  - Easy, Normal and Hard change rival skill. Saves as you go. Available in English and Spanish.
  - Tests cover scoring (including a perfect 300), the pin rack, strikes and gutters, hook off the oil, a full game,
    prizes and training.

## [1.67.0] — 2026-12-10

### Added

- **Wildbond** in Strategy: a creature-collecting adventure.
  - Choose Emberkit, Puddlepup or Sproutle as your first companion, then explore eight regions from Meadowmere to
    Skyreach Citadel.
  - Creatures: eighteen original species across flame, tide, leaf, spark, stone and gale. Each learns new moves as it
    levels and evolves at level 14.
  - Battles:
    - Turn-based. Elements decide strengths and weaknesses.
    - Moves can heal, raise your stats, lower the foe's, or leave a lingering burn.
    - The faster creature acts first, and higher levels hit harder.
    - Switch creatures, use tonics, or run from wild battles.
  - Catch wild creatures with lanterns or great lanterns; weakened or burning foes are easier. Keep a team of four
    and send the rest to the box.
  - Each region has a Warden with a team of up to five. Beat them all to become champion.
  - The camp rests your team for free, sells tonics and lanterns, and swaps creatures with the box. If your whole
    team falls, you lose a little money and wake at camp.
  - Graphics: every creature is drawn procedurally by body type (blob, beast, bird, sprite, serpent and golem) with
    element features such as flame tails, fins, leaves, lightning, rock spikes and swirls. Creatures bob, blink and
    flap, and grow manes, crests, halos or crystals when they evolve.
  - Battle animation: themed scenes per region, lunges, hit flashes, damage numbers, health bars that drain in step
    with the messages, an evolution flash, and a lantern throw that shakes before the catch.
  - Easy, Normal and Hard shift wild and Warden levels. Saves as you go. Available in English and Spanish.
  - Tests cover elements and damage, learning and evolution, wild battles, catching, forced switches and defeat, and
    Warden badges with camp healing, shopping and the box.
- Raised the total bundle budget to 860 kB, to make room for more games.

## [1.66.0] — 2026-12-10

### Added

- **Stormhold** in Strategy: a real-time lane battle campaign.
  - Two castles face each other across three lanes. Gold flows in; tap a unit card, then a lane, to send it.
  - Units:
    - Seven types: footmen, archers, spearmen, knights, mages, clerics and rams.
    - Spears skewer knights, knights ride down archers, mages blast whole groups and clerics heal the front line.
    - Rams ignore troops and smash the walls.
  - Castle archers defend each side, and you can call an arrow volley on any stretch of a lane.
  - Battles that drag past two and a half minutes escalate as both treasuries speed up.
  - The enemy commander defends the lane under the most pressure and counters what it sees.
  - Campaign: 24 battles across Greenvale, the Ashen Marches, Frostpeak and Stormhold Keep, with up to three stars for
    how much wall you keep. New units join your roster as you advance.
  - The armory upgrades each unit, your castle walls and your treasury.
  - Graphics: crenellated castles that crack as they weaken, waving banners and a region-themed battlefield. Units are
    drawn by type with their weapons and lunge when they attack. Arrows, magic bolts and heals fly between them.
  - Easy, Normal and Hard change the enemy treasury and castle. Saves as you go. Available in English and Spanish.
  - Tests cover gold and rosters, marching and sieges, unit counters, volleys, victory rewards and upgrades, and full
    commander-versus-commander battles.

## [1.65.0] — 2026-12-10

### Added

- **Baseline** in Arcade: a tennis tour career.
  - Playing:
    - Your player runs to the ball on their own. You release to swing as a timing ring closes on the contact point.
    - Swipe sideways to aim, up for power, or down for a drop shot. Early or late swings pull the ball wide.
    - Serve with a press to toss and a release at the top. The target box is highlighted, and two faults lose the
      point.
    - The ball has real flight and bounce. Each surface plays differently: grass skids low and fast, clay sits up and
      slows down.
  - Opponents: they read your position, aim away from you and make more errors when stretched. Later rounds are
    faster and steadier.
  - Matches are one set to four games, with a tiebreak at 4–4 and full tennis scoring (deuce, advantage).
  - Eight tournaments of three rounds each. Reach a final to unlock the next tournament. Prize money and ranking
    points move you up the world rankings.
  - Training improves speed, power, control and serve.
  - Graphics: a perspective court with crowds in the stands, an indoor arena with floodlights, a net with mesh,
    animated players with swinging rackets, and a ball with its shadow.
  - Easy, Normal and Hard change rival skill. Saves as you go. Available in English and Spanish.
  - Tests cover tennis scoring and tiebreaks, serves into the right box, outs and missed returns, timed returns over
    the net, and career prizes, unlocks and training.

## [1.64.0] — 2026-12-10

### Added

- **Longbow** in Arcade: an archery tournament career.
  - Shooting:
    - Hold to draw, drag to aim and let go to loose. An arrow released before full draw drops low.
    - The bow sways more with distance and as your arm tires. Keep still at full draw to hold your breath and steady
      it for a moment.
    - Read the wind from the range flags and aim off for it. On the moving-target courses, lead the target.
  - Eight events from the Village Fair to the Royal Final, each four ends of three arrows against three rivals. Finish
    in the top two to unlock the next event.
  - Prize money buys a steadier bow, better-fletched arrows and longer breath at the fletcher's stall.
  - Graphics: each venue has its own scenery (fair tents and bunting, deer-run forest, castle lists, lantern night),
    plus a drawn bow, a flying arrow, waving wind flags and an end scoreboard.
  - Easy, Normal and Hard change bow sway, wind and rival skill. Saves as you go. Available in English and Spanish.
  - Tests cover ring scoring, ends, rivals and prizes, underdrawn shots, breath and fatigue, and gear.

## [1.63.0] — 2026-12-10

### Added

- **Farhaul** in Strategy: a 120-day space trading career across ten star systems.
  - Trading:
    - Each system's economy decides what is cheap and what is wanted: farm, ice, mining, foundry, tech hub or the
      capital.
    - Prices drift day to day, news brings shortages and gluts, and big trades move a market's price.
  - Star map: lanes show what your fuel can reach. Each system shows the prices you saw on your last visit, compared
    with where you are.
  - Contracts: deliver goods by a deadline for a bonus, up to three at once.
  - Encounters on arrival:
    - Pirates: pay, fight with your cannons or run with your engine.
    - Drifting wrecks: salvage their cargo.
    - Capital patrols: they confiscate contraband relics.
  - Shipyards sell cargo pods, fuel tanks, engines, cannons and shields. If you are stranded with no fuel money, a tug
    tows you to the nearest system.
  - At the end you retire with a rank from Drifter to Star Baron.
  - Graphics: a nebula star map with glowing ringed planets and an animated jump between systems, plus illustrated
    encounters.
  - Easy, Normal and Hard change starting money, pirate risk and trade margins. Saves as you go. Available in English
    and Spanish.
  - Tests cover the economies, buying and selling with market depth, jumps, fuel and towing, pirates, patrols,
    contracts, upgrades and the end of the career.

## [1.62.0] — 2026-12-10

### Added

- **Starsling** in Puzzles: forty gravity-slingshot levels across four sectors of space.
  - Launching: pull back anywhere to aim and set power, and watch the dotted preview. Let go to launch, and tap once
    in flight for a thruster boost.
  - Sectors: Home Orbit has planets only. Moonrise Belt adds orbiting moons, Hollow Reach adds black holes and asteroid
    fields, and Fold Space adds wormhole pairs.
  - Levels:
    - Each level is generated around a launch the game has flown itself. The beacon sits on that path and the crystals
      are strung along it, so three stars is always possible.
    - Nudged launches must also arrive, so the solution is not knife-edge.
    - After five shots, a hint shows a launch that works.
  - Graphics:
    - Shaded planets with bands, rings and glowing atmospheres; swirling black holes and wormholes; a pulsing beacon.
    - Twinkling starfields over a different nebula for each sector, and a glowing flight trail with sparks.
  - Easy, Normal and Hard change the preview length, beacon size and number of boosts. Progress saves as you play.
    Available in English and Spanish.
  - Tests:
    - Every third level's own launch is flown on every difficulty.
    - Also covered: nudged launches, the sector features, gravity, crashes and lost probes, moons, wormholes, boosts,
      stars and unlocking.

## [1.61.0] — 2026-12-10

### Added

- **Cragspire** in Arcade: climb an 800-metre spire, one ledge at a time.
  - Four bands, each with its own hazards:
    - Foothills: spikes.
    - Frost Caves: slippery ice and bats.
    - Storm Ridge: wind gusts that push you mid-jump.
    - Ember Crown: crumbling ledges and fire vents that flare in turn.
  - Campfires roughly every 50 m save your climb and refill your hearts. Losing every heart sends you back to the last
    one, with your gems kept.
  - The campfire trader sells double jump, dash, glide and extra hearts for gems.
  - The spire is generated so every ledge can be reached with the basic jump. Overhanging ledges are raised, or made
    one-way so you can jump up through them.
  - Controls: tight jumping with coyote time, an input buffer and higher jumps when you hold.
  - Graphics:
    - Parallax ranges and a sky that changes with height, from blue day to aurora, storm and ember dusk.
    - Snow, rain and rising embers; glowing campfires with height markers.
    - Flapping bats, spinning gems, and a climber whose scarf streams behind.
  - Easy, Normal and Hard change ledge width and how many hazards you meet. Available in English and Spanish.
  - Tests:
    - Every step of the route is climbed with the real physics on four towers.
    - Also covered: generation, jump height, double jump, damage and respawn, campfires and the summit, gems and the
      trader.

## [1.60.0] — 2026-12-10

### Added

- **Reedwater** in Arcade: a fishing career across five waters, from a millpond to the open deep.
  - Fishing:
    - Hold to charge a cast, then watch the float.
    - Fish that like your bait come to look, nibble and bite; strike in time to hook one.
    - The fight is a tug of war: reel while the line can take it and ease off before it snaps. Big fish make hard runs
      as they tire, and a slack line lets them swim off.
  - Thirty species, six per water. Each has its own baits, depth and hours (day, night, or dawn and dusk), plus rare
    giants.
  - Progress:
    - Sell every catch to upgrade your rod (takes more strain), reel (faster) and line (casts further, sinks deeper).
    - Buy new baits and open new waters.
    - A journal records each species with its best length and hints at where and when to find the rest.
  - Graphics:
    - A day-and-night sky with a moving sun and moon, stars and drifting clouds.
    - Each water has its own far shore, weeds or coral, and seabed. Light falls through the water.
    - Fish shadows reveal their colours only once hooked. The rod bends with the strain, a float bobs, and water
      splashes.
  - Easy, Normal and Hard change how hard fish pull, how long bites last and what fish sell for. Saves as you go.
    Available in English and Spanish.
  - Tests cover the species data, casting, bites, landing, snapped and lost lines, spawning by water and hour, the
    tackle shop and fish values.

### Changed

- Pitchside moves from Versus to Arcade: it is played against the computer, not by two players on one screen.

## [1.59.0] — 2026-12-10

### Added

- **Nightglass** in Puzzle: a turn-based stealth heist over twenty-four floors.
  - Turns: each step you take (or wait) moves every guard one tile along a patrol and turns every camera.
  - Sight: vision cones widen with distance and stop at walls. Next turn's light is outlined, so you can plan ahead.
  - Heist: take every gem, then reach the exit unseen.
  - Sites: a museum, a manor and a vault. Cameras join in the manor, and the vault has longer sight lines.
  - Levels:
    - Generated from a fixed seed, and each one is proven solvable by a search over position, time and gems taken.
    - That search also sets par: three stars within two turns of it.
  - Free undo and restart, so getting spotted means stepping back rather than starting over.
  - Graphics:
    - Lit torch cones over a dark floor, tiled floors and wall blocks that differ by site.
    - Guards and the thief move smoothly between tiles; gems glow, and the exit door lights up once you have them all.
  - Easy, Normal and Hard change the number of guards and how far they see. Progress saves as you play. Available in
    English and Spanish.
  - Tests replay the generated plan for every level on every difficulty, and cover sight lines, getting caught, undo,
    stars and unlocking.

## [1.58.0] — 2026-12-10

### Added

- **Pitchside** in Versus: a five-a-side football season against seven rival clubs.
  - Matches:
    - Two live halves. Drag anywhere to run with the player nearest the ball, who switches automatically.
    - Pass to the best open teammate in the direction you steer, shoot for a corner, or slide-tackle without the ball.
    - Rivals dribble around defenders, pass under pressure and shoot in range. Keepers track the ball and make saves.
  - Season:
    - A double round robin of fourteen matchdays, with every other result simulated and a live league table.
    - You meet the weaker clubs first.
  - Training: earn points from every match (more for wins) and spend them on pace, shooting, passing, tackling and
    goalkeeping.
  - Graphics:
    - A striped pitch with full markings, netted goals and a swaying crowd.
    - Running players in club kits, a ring and arrow on the player you control, and a lofted ball with its shadow and
      trail.
    - A scoreboard and match clock, plus confetti and a banner for goals.
  - Easy, Normal and Hard change rival strength and how hard they press. Saves between matches. Available in English
    and Spanish.
  - Tests cover the fixtures, full matches, squad strength, scoring, control switching and passing, the table and
    training, and a whole season.

## [1.57.0] — 2026-12-10

### Added

- **Wildmoor** in Strategy: a wildlife-sanctuary tycoon over a three-year campaign.
  - Building:
    - Drag paths from the gate, and build 3×3 habitats in four biomes. Arctic opens in year 2 and jungle in year 3.
    - Add ice-cream kiosks, benches, trees and toilets, or clear anything for a partial refund.
  - Animals:
    - Adopt twelve species, up to four of one kind per habitat.
    - Animals are happier with company and with trees or ponds nearby, and happier animals draw more interest.
  - Visitors:
    - Visitors pay at the gate, wander the paths and stop to watch habitats beside them.
    - They grow hungry, tired and in need of a toilet, then leave happy or grumbling, and that shapes your rating.
  - Economy:
    - Set the ticket price: higher prices earn more per head, but bring fewer visitors.
    - Animal upkeep and kiosk wages are paid monthly. Three months in a row in debt closes the sanctuary.
  - Goals:
    - Each year asks for a number of visitors, a star rating and a number of species.
    - A missed year can be tried again, within five years in all.
  - Graphics:
    - A tiled parkland with fenced habitats in biome colours and wandering animals.
    - Little visitors with moods, striped kiosks, ponds with ripples, and autumn leaves and winter snow.
    - Floating takings, and the game can run at 1×, 2× or 3× speed.
  - Easy, Normal and Hard change the starting money, visitor numbers and upkeep. Saves as you play. Available in
    English and Spanish.
  - Tests cover building, habitats, adoption, happiness, viewing from paths, the visitor loop, ticket pricing, year
    ends and debt.
  - Balance was tuned with a park-building bot: about 24 minutes to win on Easy.

## [1.56.0] — 2026-12-10

### Added

- **Spanwright** in Puzzle: a bridge-building campaign over twenty gaps in Meadow Creek, Red Canyon and Frost Fjord.
  - Building:
    - Drag from an anchor or joint to lay a beam, or tap two points. Beams snap to a grid.
    - Road carries the vehicle; wood and steel brace it. Each material has its own price, reach and strength.
    - Erase, undo and clear are on the toolbar.
  - Testing:
    - Beams are springs that sag, stretch and snap, coloured from green to red by stress.
    - A car, truck or bus drives across. Bridges fail when they break apart or drop the vehicle into the water.
  - Levels:
    - Later gaps are wider, with uneven banks, missing cliff anchors and rock pillars to build from.
    - Steel unlocks in Red Canyon.
  - Stars reward thrift: three at three-quarters of the budget, two at nine-tenths. An over-budget bridge still
    unlocks the next gap, but earns no stars. Each bridge's design is saved.
  - Graphics:
    - Each region has its own sky, mountains, clouds, water and banks.
    - Animated vehicles, flying debris when beams snap, and a splash when the vehicle falls.
  - Easy, Normal and Hard change beam strength. Available in English and Spanish.
  - Tests cover building rules, erasing, costs, a bare road snapping, stars and unlocking. A further test proves every
    bridge can be crossed within budget, even on Hard.

### Changed

- Raised the language pack budget to 20 kB and the total budget to 780 kB, to make room for more games.

## [1.55.0] — 2026-12-10

### Added

- **Brambleborn** in Strategy: a woodland auto-battler over twenty rounds.
  - Shop:
    - Buy from five offers, reroll, or spend gold on levels. Each level adds a place on the field and better shop odds.
    - Three alike merge into a two-star, and three two-stars into a three-star.
    - Earn pay each round, plus a win bonus, interest on saved gold and streak bonuses.
  - Creatures:
    - Twenty creatures in four tiers, each with a special move: heal, blast, shield, stun, volley or rage.
    - Five families (beast, shroom, ember, tide, thorn) give bonuses with two or four different members on the field.
  - Battles:
    - Battles play out on their own: creatures close in, attack, fill their mana and cast.
    - Lost battles cost health for each surviving foe. You can preview the next enemy army and speed battles up to 2×.
    - Bosses come in rounds 10 and 20.
  - Graphics:
    - A moonlit forest field with drifting fireflies.
    - Hand-drawn creatures with family auras and rank stars: enemies scowl, yours smile.
    - Arrows, fire bolts and spores in flight, spell rings, damage numbers, and shake on big hits.
  - Easy, Normal and Hard change rival strength and your health. Saves as you play. Available in English and Spanish.
  - Tests cover the shop, merges (including with a full bench), the field cap, levels, rerolls and selling, families,
    enemy armies, battles, income, defeat and victory.
  - Balance was tuned with bots that shop at different skill levels.

## [1.54.0] — 2026-12-10

### Added

- **Driftwood Isle** in Arcade: a shipwreck survival game across three isles.
  - Gathering:
    - Tap anything to walk there and gather it: trees, palms, rocks, berry bushes, reeds, driftwood and flint.
    - Plants regrow, and driftwood and flint wash ashore each dawn.
  - Crafting: a stone axe (3 wood per tree), a pickaxe (stone from rocks), a spear (catch crabs), rope and campfires.
  - Survival:
    - Hunger falls all day; berries, coconuts and cooked crab restore it.
    - Nights are dark and cold: stay near a fire and keep it fed with wood.
  - Escape:
    - Build a raft from wood, rope and stone to sail on. Only tools and food fit aboard.
    - Driftwood Isle, then Ember Isle (hungrier), then Frost Isle (long, freezing nights), each needing a bigger raft.
  - Graphics:
    - A scrolling island with surf foam, swaying trees and palms, scuttling crabs and a straw-hatted castaway.
    - Nightfall darkens everything except the glow of your fires, with a frosty edge when you are freezing.
    - The raft grows log by log, then gains a mast and sail.
  - Easy, Normal and Hard change hunger, cold and raft size. Saves as you play. Available in English and Spanish.
  - Tests cover the island, gathering, tools, rope, cold nights, fires and cooking, hunger, sailing on, death and crab catching.
  - Balance was tuned with a survivor bot: a full run takes it 10–18 minutes, and it can die on Hard.

## [1.53.0] — 2026-12-10

### Added

- **Lantern Noodles** in Arcade: run a night-market noodle stall for 24 nights across three districts.
  - Cooking:
    - Boil noodles before they burn.
    - Ladle miso, clear or spicy broth, and top the bowl with scallions, eggs, pork or tofu.
    - Steam dumplings and pour tea onto a side tray.
  - Customers:
    - Each one shows an order bubble and a patience bar.
    - Tap a bowl, then the customer, to serve. Faster service earns bigger tips.
  - Nights:
    - New dishes join the menu as the season goes on.
    - Each night has a takings goal. Missing it means repeating the night with a slightly easier goal.
  - Between nights, buy a third burner, a hotter stove, paper lanterns, a fourth bowl, a second steamer and a
    tip jar.
  - Graphics:
    - A lantern-strung market at night, with silhouetted stalls and twinkling stars.
    - Cat, fox, panda, frog, bear and rabbit customers whose faces sour as they wait, and who leave with a heart
      or a huff.
    - Flickering burner flames, steam, timer rings, and pots that glow when ready and smoke when burnt.
    - Bowls drawn with their broth, noodles and toppings.
  - Easy, Normal and Hard change customer patience and the goals. Saves as you play. Available in English and
    Spanish.
  - Tests cover:
    - The menu, cooking and burning, assembling bowls, serving and refusals.
    - Sides, walk-outs, the end of a night, and retries.
    - The shop and difficulty.
  - Balance was tuned with bots tapping at different speeds.

## [1.52.0] — 2026-12-10

### Added

- **Crownfall** in Strategy: hex-island conquest across eight generated isles, from Gull Rock to Crownfall. You
  face one rival house at first, then up to three.
  - Economy: every tile you hold pays a gold piece each turn. Soldiers cost upkeep, more for each rank. If you
    cannot pay, your strongest soldiers desert.
  - Units and defence:
    - Recruit militia and train or merge them into spearmen, knights and champions.
    - A unit can walk up to three tiles through your land and capture a tile next to it.
    - It can only take a tile whose defence it beats. A tile's defence is the strongest unit, tower or capital on
      it or on its same-owner neighbours.
    - Towers guard your border.
  - Taking a house's capital breaks that house and frees its land. Take every rival capital to win the isle. If
    your own capital falls, you can retry the isle.
  - Rival houses take each move in turn, with a short animation. They attack where they can and train units to
    break defences, wall themselves in when threatened, and march idle troops to the border.
  - Graphics:
    - Raised hex tiles in house colours with strong borders.
    - Hand-drawn militia, spearmen, knights and crowned champions, which bob when ready and dim once moved.
    - Castles with waving flags, stone towers, dust clouds when you capture, and a rippling sea.
  - Easy, Normal and Hard change your starting gold and the rivals' income. Saves every turn. Available in
    English and Spanish.
  - Tests cover:
    - Island generation and the hex neighbours.
    - Recruiting, defence and capture rules, and merging.
    - Capitals, income, upkeep and desertion.
    - The AI and difficulty.
  - Balance was tuned by playing the AI against itself.

### Changed

- The app-shell bundle budget rises from 120 kB to 128 kB. Each game's card adds a little to the shell.

## [1.51.0] — 2026-12-10

### Added

- **Ironvale** in Strategy: a freight railway campaign across three regions: Millbrook Valley, Timber Crossing and
  Ironvale.
  - Building:
    - Lay track by dragging across the map. Hills block it, forests cost more and rivers need bridges.
    - Stations serve the eight tiles around them.
  - Trains:
    - Tap two stations to run a train between them. Trains load only what the far end accepts.
    - Farms, logging camps and iron mines feed the flour mill, sawmill and smelter. Their flour, planks and steel
      then travel on to the towns.
    - Longer routes pay more, and each train costs upkeep every month.
  - Win a region by delivering its goal of goods before the deadline. Run out of time or go bankrupt and the
    campaign ends.
  - Pause or run at 1×, 2× or 4× speed.
  - Graphics:
    - Hand-drawn terrain with rippling water, shorelines, forests and snow-capped hills.
    - Track that joins up with its neighbours, and wooden bridges.
    - A spinning windmill, sawmill blade and smoking smelter, and red-roofed towns.
    - Stations stacked with waiting crates, and trains whose wagons show their cargo.
    - Steam puffs, and payments that float up from stations.
  - Easy, Normal and Hard change your budget and goals. Saves as you play, with full keyboard play. Available in
    English and Spanish.
  - Tests cover:
    - Map generation, track costs and stations.
    - Routing, a full farm-to-mill-to-town chain, and train movement.
    - Removal, upkeep, winning and the deadline.
  - Balance was tuned with a route-planning bot.

## [1.50.0] — 2026-12-10

### Added

- **Thornveil** in Arcade: survive a ten-minute night against swelling hordes while your weapons fire on their own.
  - Runs:
    - Gather experience gems to level up and pick one of three upgrades.
    - Six weapons, up to four at once and each to level 5: Witch Bolt, Thorn Ring, Moon Nova, Storm Chain,
      Bramble Trail and Hurl Axe.
    - Six passives, up to four at once: Might, Haste, Swift Boots, Vigour, Lodestone and Bark Skin.
  - Foes:
    - Bats, ghouls, brutes and wisps that fire bolts, with swarm rings of bats every 75 seconds.
    - Elites every three minutes drop a treasure chest.
    - The Night Lord rises at ten minutes. Defeat it to see the dawn.
  - Coins carry over between runs and buy permanent upgrades: Power, Health, Speed, Greed, Reach and Second Wind.
    Winning a map unlocks the next of three: Moonlit Meadow, Ashen Ruins and Frozen Barrow.
  - Graphics:
    - A lantern-lit night over procedurally decorated ground for each map.
    - Hand-drawn foes with hit flashes and shadows, orbiting thorns, nova rings and crackling chain lightning.
    - Spinning axes, glowing bolts, burst particles, damage numbers, and a boss health bar.
  - Easy, Normal and Hard change the hordes. A run in progress is saved when you leave and resumes on a cleared
    field with your build intact.
  - Available in English and Spanish.
  - Tests cover:
    - Movement, spawning and bolts, experience and levelling.
    - Upgrade limits and weapon growth.
    - Contact damage and Second Wind.
    - Elites and chests, the Night Lord.
    - Permanent upgrades and map unlocks.
  - Balance was tuned with a kiting bot.

## [1.49.0] — 2026-12-10

### Added

- **Deepwake** in Arcade: pilot a small submarine into a vast generated undersea cave. Each cave descends through
  four zones, from the Sunlit Shallows and Kelp Caverns to the Twilight Trench and the Abyss.
  - Dives:
    - Gather shells, pearls, gold and gems from the cave floors. Your hold has limited space.
    - Return to the dock to sell your haul and refill. Air drains whenever you are below the surface.
    - Diving below your hull's safe depth makes it creak and take damage.
    - Jellyfish drift and eels patrol the deeper tunnels.
    - If the sub is stranded, it is towed home for a fee. The haul is lost and any relics go back where you found
      them.
  - Upgrade the air tank, hull, lamp, engine and cargo hold, four levels each. Bring all five relics home to win.
  - A gold arrow points to the nearest relic. A white arrow points home when air is low, the hold is full or you
    carry a relic.
  - Graphics:
    - Water that darkens with depth, with light rays near the surface.
    - A lamp that lights a pool around the sub, and a wider beam with lamp upgrades.
    - Bioluminescent jellies and glowing gems and relics that show through the dark.
    - Rock colours for each zone, swaying weeds, bubbles, sparkles, and a pier at sunset.
  - Drag anywhere for a floating joystick, or steer with the arrow keys. Saves as you play.
  - Easy, Normal and Hard change your air and the creatures' strength and numbers.
  - Available in English and Spanish.
  - Tests cover:
    - Cave generation, including checks that every item can be reached.
    - Movement and collisions.
    - Air, loot and hold limits, docking and depth damage.
    - Creatures, upgrades and rescue.
    - Winning.

### Changed

- The bundle-size budget for all JS and CSS rises from 600 kB to 680 kB to make room for more games. The app
  shell and per-game budgets are unchanged.

## [1.48.0] — 2026-12-10

### Added

- **Cannon Crest** in Strategy: turn-based artillery. Fight twelve tank duels against named rivals across four
  lands: Green Hills, Red Mesa, Frost Ridge and Ember Night.
  - Physics:
    - Shells arc under gravity and drift with a wind that shifts each turn.
    - Explosions carve craters out of the ground. Tanks drop into them and take fall damage.
    - Ridges and valleys in the middle of the map grow taller as the campaign goes on.
  - Weapons:
    - Endless shells.
    - Heavy shells with a big blast.
    - Triple shots that fan out three shells.
    - Cluster bombs that burst into five bomblets.
  - Drive with limited fuel to change your angle. The armoury between duels sells ammo, armour plate, bigger
    fuel tanks and repairs. Your tank keeps most of its damage from one duel to the next.
  - Rivals aim by searching for the best shot and then adding an aiming error. They get sharper and tougher
    through the campaign, and Easy, Normal and Hard shift how often they miss.
  - Drag back from anywhere to set the angle and power, shown in degrees and percent, then tap FIRE. On a
    keyboard, aim with Left and Right, set power with Up and Down, fire with Space, switch weapon with Q and E,
    and drive with 1 and 2.
  - Graphics:
    - A sky, sun or moon for each land, far hills, and clouds that drift with the wind.
    - Glowing lava crust at night.
    - Fireballs, flying dirt, smoke, shell trails, screen shake and floating damage numbers.
  - Saves each turn. Available in English and Spanish.
  - Tests cover:
    - Setup, flight, craters and turns.
    - Hits, heavy shells, ammo, triple and cluster shots.
    - Wind and driving.
    - Rival aim, the armoury, defeat and the campaign win.
  - Balance was tuned with bots.

## [1.47.0] — 2026-12-10

### Added

- **Shardbound** in Puzzles: a match-three adventure over three acts of eight battles: Thornwood, the Sunken
  Crypt and Emberpeak, ending with the Goblin King, the Crypt Hydra and the Ember Dragon.
  - Swap gems to make runs of three:
    - Swords strike, and shields build guard that soaks the next blow.
    - Hearts heal, mana charges Blaze, and coins pay the merchant.
    - A run of four or more leaves a bomb that blasts its 3×3 neighbours, and bombs can set each other off.
    - Each step of a cascade multiplies the effect further.
  - Monsters attack on a visible countdown. Your HP carries between battles, with a short rest after each win.
  - Experience levels you up for more HP and attack. A wandering merchant appears every other battle, selling a
    whetstone, plate mail, hearty stew, a focus charm and healing draughts.
  - Easy, Normal and Hard change monster toughness.
  - Graphics:
    - Faceted gems with icons, sliding swaps and falling refills.
    - Shards that fly to the monster, the HP bar or the meter, and floating damage numbers.
    - Monsters drawn for each region, with a lunge when they attack, and a red flash when you are hit.
    - Skylines that change with each act.
  - Touch drag-or-tap swapping and full keyboard play. Saves as you play. Available in English and Spanish.
  - Tests cover:
    - Board filling and runs.
    - Legal swaps, bombs and gravity.
    - Effects, combos and attacks with guard.
    - Blaze, rewards and the merchant.
    - Bosses and defeat.
  - Balance was tuned with a greedy bot. Bosses are the real walls on Normal and Hard.

## [1.46.0] — 2026-12-10

### Added

- **Lily Shove** in Puzzles: a crate-pushing campaign. A frog shoves crates onto lily pads across sixty garden
  levels in six chapters.
  - Levels:
    - Each level is generated by pulling crates backwards from the solved position, so every one is solvable.
    - The same level number always gives the same puzzle, so every player sees the same levels.
    - Rooms grow from 7×7 with two crates up to 9×11 with four.
  - Par is set from each level's fewest pushes, found by a solver, plus a small allowance. Meet par for three
    stars. A test checks the first levels still solve in exactly the recorded number of pushes.
  - Swipe to hop and push, or tap a tile to walk there by the shortest route. Undo as often as you like, and
    restart at any time. Arrow keys, Q or Backspace to undo, and E to restart.
  - A chapter map lays the levels out as lily pads along a winding path, each showing its stars. Levels unlock in
    order. Finishing a chapter records your score, and Play again carries on with the next chapter.
  - Graphics:
    - Hedges around grass rooms set in a rippling pond.
    - Wooden crates that bloom with a flower and glow once they reach a pad.
    - A hopping frog that faces where it moves, sparkles on solving, and stars that pop in one by one.
  - Progress and the level in play are saved. Available in English and Spanish.
  - Tests cover:
    - Generating the same level every time.
    - Solver-checked par.
    - Moves, pushes and undo.
    - Stars and walking routes.
    - Unlocking and scoring.

## [1.45.0] — 2026-12-10

### Added

- **Aether Wing** in Arcade: a vertical shooter across five stages: Coral Coast, Cloud Sea, Dune Wastes, Neon
  City and Starfall Rim.
  - Each stage has almost two minutes of waves: diving darts, weaving fighters, swarms, turrets and bombers that
    fire rings. A boss closes each stage with spinning spirals, aimed fans and bullet rings, and fires harder
    once it is below half health.
  - Your ship fires on its own:
    - Power-ups raise it through five weapon levels, and you lose a level when you lose a ship.
    - Bombs clear the screen.
    - Medals build a chain worth up to 1,000 each.
    - Extra ships come at 60k and every 100k after.
  - After each boss, pick one of three upgrades: a wingman (up to two), a bigger bomb bay, a shield that blocks
    one hit each stage, a magnet, more weapon power, or a spare ship.
  - Drag anywhere to fly. The ship keeps its distance from your finger, so it never hides under it. On a
    keyboard, the arrows fly and Space bombs.
  - Easy, Normal and Hard change bullet speed, rate of fire, enemy toughness and spare ships.
  - Graphics:
    - A scrolling background for each stage: islands, parallax clouds, dunes, neon rooftops, and a starfield
      with nebulae.
    - Glowing bullets, explosions with shockwave rings, screen shake and an engine flame.
    - A boss health bar and a stage progress line.
  - Saves at the start of each stage. Available in English and Spanish.
  - Tests cover:
    - Firing, steering and weapon levels.
    - Waves and kills.
    - Losing a ship, the shield and bombs.
    - Collecting items and medal chains.
    - The boss, upgrades, winning and game over.
  - Balance was tuned with a dodging bot. A perfect bot takes about 12 to 14 minutes to clear a run.

## [1.44.0] — 2026-12-10

### Added

- **Hearthfield** in Strategy: a year on a little farm, over three seasons of twenty days.
  - Farming:
    - Till, plant, water and harvest on a daily energy budget, then sleep to ship the day's crops.
    - Crops only grow on days they are watered. Watering every day earns a starred crop that sells for half
      again as much.
  - Nine seasonal crops. Turnips, potatoes, yams, melons and pumpkins are one-offs, and strawberries, tomatoes,
    corn and grapes regrow. Crops wither when the season turns.
  - Rain waters the whole field. Sprinklers water the eight tiles around them each morning.
  - The shop sells seeds plus upgrades: four more rows of field, a copper can that waters 3×3, and hearty meals
    for more energy.
  - Each season has a request board with three crop orders and gold rewards. Easy, Normal and Hard change the
    starting gold, request sizes and crop prices.
  - Graphics:
    - A farmhouse, trees and grass that change colour with the seasons.
    - Furrowed soil that darkens when watered, and crops drawn through each growth stage.
    - Glowing ripe crops, falling rain, sprinkler spray, dirt and water puffs, floating coin counts, and a
      starry night screen with tomorrow's weather.
  - Touch and full keyboard controls. Saves after every action. Available in English and Spanish.
  - Tests cover:
    - Tilling, planting and watering.
    - Growth, harvest and shipping.
    - Starred crops and regrowth.
    - Rain, sprinklers and the copper can.
    - Upgrades and requests.
    - Seasons and energy.
  - A farming bot simulation was used to tune the economy.

## [1.43.0] — 2026-12-10

### Added

- **Velvet Cue** in Arcade: eight-ball pool up a ladder of seven rivals, from Dot to The Duchess, each sharper
  than the last.
  - Matches are best of three frames, and the loser of a frame breaks the next.
  - Rules: open table, solids and stripes, ball in hand after fouls (behind the line after a break scratch),
    the eight re-spotted if it drops on the break, and the eight to finish.
  - Fouls: a scratch, a miss, the wrong ball first, or no rail after contact.
  - Rivals choose shots by simulating real candidates, and their aim gets steadier as you climb. Easy, Normal and
    Hard shift how often they miss.
  - Aiming guide with a ghost ball and the object ball's path. Drag the cue ball when it is in hand, and slide
    the power bar to shoot. On a keyboard, aim with Left and Right, set power with Up and Down, and shoot with
    Space.
  - Graphics: a lamp-lit felt table, wooden rails with diamonds, and glossy numbered balls with stripes. There is
    a cue stick, collision sparks and a tray of potted balls.
  - Saves after every shot. Available in English and Spanish.
  - Tests cover the rack, placement, the break, collisions, groups, fouls, scratches, the eight, match progress,
    the aiming guide and the rival AI. An AI-against-AI simulation checked that frames finish and that stronger
    rivals win.

## [1.42.0] — 2026-12-10

### Added

- **Starfall Pinball** in Arcade: a single neon space pinball table.
  - Physics:
    - Flippers pass on their own swing speed to the ball.
    - Springy slingshots, three pop bumpers, and kickers on the side walls.
    - Inlanes and outlanes, and a plunger lane you charge by holding.
  - Goals:
    - Light the three top lanes to raise the multiplier, up to ×5.
    - Knock down the four drop targets to score the bank. Every second bank launches an extra ball for multiball,
      and the spinning star then pays a jackpot.
  - Ball save just after each launch. Extra balls at 100k, 300k, 700k and so on.
  - Multitouch, so both flippers can be held at once. On a keyboard, use Left and Right for the flippers and Space
    or Down to launch.
  - Graphics:
    - Glowing neon rails over a starfield and nebula, and lit lamps.
    - Bumper flashes, spark bursts, a chrome ball, and screen shake on jackpots.
  - A game in progress is saved when you leave and resumes with the ball on the plunger. Available in English and
    Spanish.
  - Tests cover the plunger, flippers, bumpers, multiball, lanes, the jackpot, ball save and drains, and extra
    balls. The table was tuned with a flipper bot so balls never come to rest anywhere.

### Changed

- The total bundle budget is raised from 520 to 600 kB gzip, on purpose. The catalogue's long games had brought
  the total to 510 kB. The app shell and per-game chunk budgets are unchanged, so what a player downloads to open
  one game does not grow.

## [1.41.0] — 2026-12-10

### Added

- **Fairway Isles** in Arcade: an eighteen-hole minigolf tour over three courses of six holes. Meadow Links,
  Sandy Cove and Crystal Caves each have their own look.
  - Holes are designed by hand:
    - Doglegs, a U-turn and an S-bend.
    - Banks of bumpers and windmills that sweep across the path.
    - Sliding blocks and sand traps.
    - Water that costs a stroke and returns you to your last spot.
    - Hills that push the ball away and bowls that gather it toward the cup.
  - Physics:
    - Ball physics with wall bounces and springy bumpers.
    - Sand slows the ball, and slopes push it.
    - Balls that arrive too fast lip out, while slow ones near the cup are drawn in.
  - Drag back anywhere to aim and set power, with a dotted guide and a coloured power arc. On a keyboard, aim
    with Left and Right, set power with Up and Down, and putt with Space.
  - A scorecard after every hole circles birdies and better. Results are called out from hole-in-one to bogey,
    and a hole is picked up at ten strokes.
  - Graphics:
    - Painted fairways with mown stripes and rails, and flowers, beach sand or glowing cave crystals around them.
    - Rippling water, contour-shaded slopes, a waving flag, a ball trail, spark bursts and cave shadows.
  - Saves after every stroke. Available in English and Spanish.
  - Tests cover:
    - Holes.
    - Rolling and stopping.
    - Sinking a putt.
    - Walls.
    - Water.
    - Sand.
    - Windmills.
    - The stroke limit.
    - The round's end and scoring.
  - Every hole was checked as playable with a brute-force shot search.

## [1.40.0] — 2026-12-10

### Added

- **Runeward** in Cards: a deckbuilding roguelike climb through three acts of eight floors.
  - Each act has a branching map of fights, elites, campfires, merchants, treasure and mystery nodes, ending in a
    boss: the Hollow King, the Twin Hag and the Ash Titan.
  - Fights:
    - Three energy a turn and a hand of five.
    - 24 original cards: strikes, blocks, multi-hits, area attacks, draw and energy, and the powers Might,
      Bulwark and Pyre.
    - Burn ticks each turn, Weak cuts damage, and Exposed raises it.
    - Foes always show their next move (attack, block, buff, weaken or burn), and the numbers include every
      modifier.
  - Rewards:
    - Pick one of three cards or skip, earn gold, and win relics from elites and chests.
    - Ten relics, including the Ember Crown that each boss drops.
  - Between fights:
    - Campfires heal or upgrade a card, and upgrades raise its numbers.
    - Merchants sell cards and a relic, and remove a card.
    - Mystery nodes can help or hurt.
  - Graphics:
    - Painted cards with type runes and glowing art.
    - Creatures with glowing eyes, horns, wings, crowns and armour.
    - Intent badges, damage numbers, a red flash when you are hit, drifting embers, and a campfire.
  - Saves after every play, with a separate save for each difficulty. Available in English and Spanish.
  - Tests cover:
    - Maps.
    - Damage and block.
    - Energy.
    - Weak, Exposed and Might.
    - Area and burn.
    - Intents.
    - Rewards.
    - Upgrades.
    - Rest and shop.
    - Nodes.
    - Winning the run.
  - Balance was set with simulated climbs: a simple bot sometimes wins on Easy, and the Ash Titan is a real wall.

## [1.39.1] — 2026-12-10

### Fixed

- The v1.39.0 deploy stopped at the bundle size check. The Banner Tactics chunk measured 12.1 kB gzip on the
  build server, over the 12 kB limit, though it measured 11.9 kB locally. Banner Tactics now uses one shared
  pathfinding search for both its movement range and its paths.

### Changed

- The budget for a single game chunk rises from 12 kB to 14 kB gzip on purpose. The long-session games carry
  large renderers and both languages' text. The app shell, language pack and total budgets are unchanged.

## [1.39.0] — 2026-12-10

### Added

- **Dust Rally** in Arcade: a top-down rally championship of eight races, four laps each, against five rivals.
  - Eight fixed loop tracks (generated from set seeds) across meadow, desert, snow and autumn themes. Each has curbs on the bends, a
    chequered start, trees, rocks and snow-capped pines. Surfaces grip differently, and snow slides the most.
  - Physics:
    - The car's velocity stays in the world while the nose turns, so hard steering at speed makes it drift.
    - Leaving the road costs speed.
    - Nitro boosts and recharges.
    - Cars bump each other.
  - Rivals follow the racing line, brake for the bends ahead, and get quicker as the season goes on. Points and
    prize money for every finishing place go toward engine, tyre, steering and nitro upgrades in the garage. The
    championship table decides the season.
  - Graphics:
    - Tyre marks are laid into the track as you slide.
    - Dust clouds, nitro flames, a minimap, countdown lights, and a speed and nitro HUD.
  - Saves between races, with a separate save for each difficulty. Available in English and Spanish.
  - Tests cover:
    - Track generation.
    - Bends.
    - The countdown.
    - Off-road and nitro speed.
    - Drift.
    - A full race with ranking, points and prizes.
    - Parts.
    - The season's end.
  - Rival pace and upgrade value were tuned with simulated races.

## [1.38.0] — 2026-12-10

### Added

- **Banner Tactics** in Strategy: a turn-based tactics campaign of twelve battles on 9×12 grid maps.
  - The squad: a Knight, an Archer who shoots two or three tiles (four from a hill), a Mage whose fire splashes
    onto neighbouring foes, and a Cleric who heals. Units earn experience, and more of it against stronger
    foes. Levels raise their stats.
  - Terrain matters:
    - Forest gives +2 defence and costs double to enter.
    - Hills give +1 defence and extra range for archers.
    - Water and rock block movement.
    - Each battlefield is generated with clear deployment zones, and no part of it is cut off.
  - Foes: goblins, fast wolves, bowmen, armoured orcs and healing shamans. The Warlord guards battle six and the
    flying Ember Wyrm battle twelve. Their AI picks targets by expected damage, kills and counterattacks, uses
    cover, and walks around obstacles.
  - Combat:
    - Tapping a foe once shows a forecast (damage, defeat, counterattack); tapping again confirms.
    - Melee defenders hit back.
    - A move can be undone before acting.
  - Between battles, at camp, choose one of three rewards: extra HP, attack, defence or move, a free level, or
    after battles four and eight a recruit. Losing a battle costs one of three banners and you refight on a
    new field.
  - Graphics:
    - Painted battle maps with trees, hills, boulders and shimmering water.
    - Animated figures with pennants, plus lunges, arrows, fire and healing orbs.
    - Damage numbers, sparks, level-up callouts and a campfire camp.
  - Saves after every action, with a separate save for each difficulty. Available in English and Spanish.
  - Tests cover:
    - Map connectivity.
    - Movement costs and flying.
    - Archer range from hills.
    - Damage, cover and counters.
    - Healing and splash.
    - Experience and levels.
    - Enemy turns.
    - Banners, rewards, recruits and bosses.
  - The difficulty curve was tuned with simulated campaigns, which turned up and fixed a stalemate where units
    could not reach each other.

## [1.37.0] — 2026-12-10

### Added

- **Cinder Keep** in Strategy: defend a castle for ten nights. This completes the series of six long games.
  - By night your hero fights in the dark beside the towers. Drag to move; the sword strikes on its own in a
    wide arc, and the Ember Burst blasts and sets alight everything nearby.
  - Warbands come out of the forest from all sides: goblins, wolves that hunt the hero, archers, brutes and
    battering rams. They break down wall segments before they reach the keep. On night ten the Ash Giant
    arrives.
  - By day you spend the gold you earned. Repair the walls and the keep. Build archers, a fire brazier or a
    piercing ballista on four tower spots, and upgrade each to level 3. Buy sword, armour and burst upgrades for
    the hero.
  - Night lighting is cut from a darkness layer around the hero's torch, the keep fire, the braziers and
    burning foes, with glowing eyes in the dark. There are also ember particles, sword arcs, screen shake on
    breaches, and crumbled wall rubble.
  - Saves at each dawn, with a separate save for each of Easy, Normal and Hard. Available in English and
    Spanish.
  - Tests cover building, upgrades, perks, repairs, wall segments, wave growth, the giant, wall-then-keep
    sieges, dawn rewards and the burst. The economy and waves were tuned with bot campaigns: Easy is comfortable,
    Normal is tense, and Hard usually falls to the giant.

## [1.36.0] — 2026-12-10

### Added

- **Tidecraft** in Arcade: a relaxed thirty-day fishing season. Cast from your boat, strike when the bobber dips,
  then hold to keep the reel zone over the fish until the meter fills.
  - Four fishing grounds (Harbour, Coral Reef, Kelp Forest and the Abyss) with six species each, from sardines to
    the Golden Leviathan. Some bite only by day or at night, and some only in rain, cloud, clear skies or storms.
  - A field log records every species, its best size and how often you caught it; unknown fish show as
    silhouettes with a hint about where and when to find them. Log all 24 to finish the season early with a bonus.
  - Fill the cooler, sell at the harbour (bigger fish pay more), and upgrade your rod (a wider reel zone), boat
    (sail further out), cooler and lure (faster bites, rarer fish).
  - Side-view sea that changes with the hour and the weather: sunrise to starlight, drifting clouds, rain,
    lightning, light shafts, waving kelp and coral, a lighthouse beam at night, glowing fish in the deep,
    bubbles and splashes. Saves as you play. English and Spanish.
  - Tests cover the species table, what bites when, sizes, reeling, rod upgrades, the log and records, the cooler,
    selling, gear and sailing, weather and the season's end. The reel was tuned with a reaction-delayed bot.

### Changed

- The bundle budget for everything precached rises from 450 kB to 520 kB gzip, to make room for the new
  long-session games (each about 10 kB). The app shell and per-game budgets are unchanged.

## [1.35.0] — 2026-12-10

### Added

- **Star Courier** in Strategy: a space trading campaign. You owe the bank ◆ 12,000 for your ship; pay it off by
  day 150 or lose it.
  - Seven star systems on a chart, each with its own economy (farm, mining, foundry, research, resort, frontier)
    and danger level. Six goods whose prices drift between jumps; your average purchase price shows profit at a
    glance.
  - Each station offers three contracts: deliver a parcel by a deadline, or hunt a pirate ace who is always
    waiting in the target system. Up to three jobs at once.
  - Shipyard: refuel, repair, and upgrade laser, shield, hull, engine and cargo hold (three levels each).
  - Pirates may jump you on arrival, more often in dangerous systems. Fights are real time: drag to fly (or ← → ↑),
    your guns aim and fire on their own, shields recharge, and after twelve seconds your drive can jump you clear.
    Salvage pays.
  - Planets with rings and atmosphere, a turning station, parallax starfields tinted by each system, warp
    streaks, engine flames, laser bolts, shield flashes and explosions. Saves at every dock. English and Spanish.
  - Tests cover the map, prices, trading limits, jumps and fuel, parcels and deadlines, bounties, upgrades, the
    loan, auto-fire, shields, fleeing and carrying damage, and a profitable round trip. Fights were tuned with a
    pursuit bot.

## [1.34.0] — 2026-12-10

### Added

- **Skyhaven** in Strategy: grow a colony on a floating island, one day at a time. Meant to be played over many
  sessions: it saves as you go.
  - Ten buildings: houses, farms, lumber camps beside trees, quarries beside rocks, windmills that boost nearby
    farms, storehouses, shrines, storm spires, sky docks and the Sky Beacon. Grow new land out of the clouds, and
    clear trees and rocks for wood and stone.
  - Each dawn settlers work (every workplace gets a worker before any gets two), eat, and arrive by airship when
    there is room, food and good cheer. Hunger or gloom makes them leave.
  - Seasons change the harvest: summer is rich and winter is lean, so store food in autumn. Storms are announced
    a day ahead and strike buildings that no spire protects; repair them with wood.
  - Light the Sky Beacon (30 settlers, and a Storehouse to hold its stone) to win, or simply keep growing.
  - Isometric island that bobs above the clouds and zooms to fit as it grows, a full day/night sky with sun, moon
    and stars, glowing windows at night, seasonal grass and trees, rain, snow, lightning, airships, a turning
    windmill and strolling settlers. Time runs at 1×, 2× or 4×. English and Spanish.
  - Tests cover the founding, building rules, staffing, harvests and seasons, windmills, storage, arrivals,
    starvation, storms and spires, repairs, new land, clearing, the beacon and the save format.

## [1.33.0] — 2026-12-10

### Added

- **Hollow Swarm** in Arcade: survive fifteen minutes in an endless glowing field while the swarm closes in. You
  only move; your weapons fire on their own.
  - Five weapons (Star Bolt, Moon Blades, Nova, Arc lightning and Comet) and six passives (Might, Haste, Swift,
    Lodestone, Vigor, Carapace), each up to level 5. Every level offers three upgrades, so each run builds
    differently.
  - Six kinds of foe arrive as the clock runs (spitters keep their distance and shoot), a ring closes around you
    every minute, and a Hollow Maw rises at 5, 10 and 15 minutes. Slay the third to win.
  - Up to 320 foes at once, drawn from pre-rendered glow sprites so it stays smooth on phones. Gems, hearts and
    magnets to collect, a boss health bar and pointer, screen shake and particles (calmer with Reduce motion).
  - Easy, Normal and Hard. English and Spanish.
  - Tests cover movement, spawning and the foe cap, weapons, contact damage, gems and levelling, queued upgrade
    choices, Mend when everything is maxed, bosses and winning.

## [1.32.0] — 2026-12-10

### Added

- **Deepdelve** in Strategy: a turn-based dungeon crawl by torchlight, made for long sessions. Fight down fifteen
  randomly built floors to slay the Ember Wyrm.
  - Every move is a turn: walk into a foe to attack it, then everything awake acts. Seven kinds of foe (bats flit,
    slimes are slow, spiders and wraiths move twice) grow tougher with depth. Guardians on floors 5, 10 and 15 seal
    the stairs until they fall.
  - Chests offer a choice of three relics out of ten (Ember Blade, Frost Ring, Echo Charm, Vampire Fang…). They
    stack and combine, so every run builds differently. Gain levels from kills; carry potions for emergencies.
  - Pick a hero: Warrior (most health), Rogue (critical hits, extra gold) or Seer (sees further, stronger
    potions). Each keeps its own best score.
  - **Your run is saved after every turn**, so you can leave and pick up on the same floor later.
  - Flickering torchlight with field of view, remembered map and minimap, wall sconces, smooth movement, attack
    lunges, particles and damage numbers (calmer with Reduce motion). English and Spanish.
  - Tests cover connected floors, deterministic saves, combat, levelling, potions, relic choice, gold bonuses,
    sealed stairs and winning.

## [1.31.1] — 2026-12-07

### Changed

- **Spanish loads only when it's needed.** The interface strings and every game's Spanish card and start-screen text
  now come as one separate download, fetched the first time Spanish is picked (or before the first paint on a
  Spanish-language device). English players no longer download it, and the app shell shrinks from 118.8 kB to
  108.6 kB gzip, which leaves room for more games. It is still cached for offline play.
- Each game's Spanish text lives in `meta.es.ts` beside its `meta.tsx`. The size check now reports language packs
  separately (budget 16 kB).

## [1.31.0] — 2026-12-07

### Added

- **Blackjack** in Cards: beat the dealer to 21 without going over. Start with 100 chips; the score is what you
  finish with.
  - Six-deck shoe, dealer stands on all 17s, blackjack pays 3:2, and the dealer peeks with an Ace or ten showing.
    Double on any two cards; split a pair once (split Aces get one card each).
  - Sessions of 10 or 25 hands. Tap chips to build a bet (it carries over between hands), then Hit, Stand, Double
    or Split. The dealer's cards are revealed one by one, and the result shows on each hand.
  - **Hint** shows the basic-strategy play for your hand against the dealer's card, a gentle way to learn it.
    English and Spanish.
  - Tests cover hand values with soft Aces, naturals, dealer blackjack, the dealer drawing to 17, busting,
    doubling, splitting (including Aces), basic strategy spots and bet limits.

### Changed

- Regenerated the screenshot grid, link preview and social image with the new card games: sixty-four games.

## [1.30.0] — 2026-12-07

### Added

- **Crazy Eights** in Cards: match the suit or number to shed your cards first; eights are wild. You against two
  computer players.
  - Five cards each. With nothing to play, tap the deck to draw until you can (the discards are reshuffled when
    the deck runs out). Play an 8 and choose the next suit; the suit in force is shown beside the pile.
  - The round winner scores the cards left in the other hands (8 = 50, K/Q/J = 10, A = 1); first to 100 ends the
    game. Playable cards lift, a player down to one card is flagged, and cards fly between hands and the pile.
  - Easy players pick at random; Normal ones save eights, shed high cards and stay in their long suit; Hard ones
    also remember which suits each player has drawn on and steer them away from what they need.
    English and Spanish (Ochos locos).
  - Tests cover the deal, matching and wild eights, reshuffling, scoring, computer choices and whole rounds played
    legally at every level.

## [1.29.0] — 2026-12-07

### Added

- **Hearts** in Cards: four-player tricks against three computer players. Dodge the hearts and the Queen of
  Spades; the lowest score wins.
  - Standard rules: pass three cards (left, right, across, then hold), the 2♣ leads, follow suit, hearts can't be
    led until broken, no points on the first trick, and shooting the moon gives everyone else 26. The game ends
    when someone reaches 50, so it fits a short session.
  - Easy players pass and play at random (legally); Normal ones pass danger cards, duck under the winning card and
    dump the Queen when void; Hard ones also empty short suits when passing and lead low spades to flush the Queen.
  - Cards you received glow teal; cards you can't play are dimmed. A summary shows each hand's points and totals.
    Score: 130 minus your points, plus 100 for finishing lowest. English and Spanish (Corazones).
  - Tests cover dealing and passing, the opening lead, following suit, broken hearts, trick winners, shooting the
    moon, computer passing and play (legal at every level across whole hands) and the result.

## [1.28.0] — 2026-12-07

### Added

- **FreeCell** in Cards: every card face up in eight columns; use the free cells to sort all four suits home.
  - 4, 3 or 2 free cells. Columns build down in alternating colours; runs move at once when there's room to shuffle
    them through the free cells and empty columns (the standard supermove limit).
  - Tap a card or run to send it home, onto a column, or to a free cell, or drag it. Cards nothing still needs go
    home automatically. Unlimited undo. Score: +10 per card home, plus up to 400 for winning in few moves. English
    and Spanish (Carta blanca).
  - Tests cover the deal, stacking, the supermove limit, moves and undo, safe auto-play, tap destinations, winning
    and stuck detection.

### Changed

- Spider (and FreeCell) no longer end the moment you run out of moves: a banner offers Undo, or a tap to finish
  and record the score.

## [1.27.0] — 2026-12-07

### Added

- **Spider** in Cards: two-deck patience in ten columns. Build King-to-Ace runs of one suit to clear them.
  - 1, 2 or 4 suits. Standard rules: any card goes on one a rank higher, same-suit runs move together, finished
    runs leave the table, and the stock deals ten (one per column) only when no column is empty; a reminder appears
    if you try.
  - Tap a card or run to send it to the best spot (a same-suit card first), or drag it; long columns squeeze to fit.
    Unlimited undo. Score: start at 500, −1 per move or deal, +100 per finished run. English and Spanish (Araña).
  - Tests cover the deal, runs, placement, collecting runs and winning, dealing rules, the best move and stuck
    detection.
- A shared card module (deck, shuffling, card faces and backs at any size, felt) for the new card games.

## [1.26.0] — 2026-12-07

### Added

- **Count Up** in Kids: count the shapes in the picture and tap the right number, over ten friendly rounds.
  - The question shows the shape itself ("How many ◆?"), so children who don't read yet can play.
  - Easy counts up to 5 with nothing else in the picture; Normal up to 10 with other shapes mixed in; Hard up to 15,
    where the shape comes in any colour. The three answers are always close together.
  - After a right answer, or two wrong ones, the shapes are counted out one by one with numbered badges before
    the next round. A right first answer earns full points, a right second answer half. English and Spanish (A
    contar).
  - Tests cover the counts, distractors, colours, answer choices, spacing and scoring.

### Changed

- Regenerated the screenshot grid, link preview and social image with the Kids games: fifty-nine games.

## [1.25.0] — 2026-12-07

### Added

- **Colour by Number** in Kids: pick a colour, then paint every cell with its number to reveal a pixel picture.
  - Eight original pixel pictures: a heart, fish, mushroom and house (10×10), and a rocket, apple tree, cat and
    sailboat (14×14). A new picture each time, never the same one twice in a row.
  - Tap or drag to paint. Cells that need the selected colour are highlighted; a finished colour gets a ✓ and the
    next colour is picked for you. A wrong colour shows a red corner and can be painted over.
  - Grid lines fade away when the picture is done. Score: the size's base plus the same again, minus 10% per slip.
    English and Spanish (Colorea por números).
  - Tests check every design (square, only listed colours, every colour used), numbering, picking and scoring.

## [1.24.0] — 2026-12-07

### Added

- **Spot the Difference** in Kids: two pictures, a few changes. Tap everything that's different.
  - Every puzzle is a fresh scene of bold shapes on sky and hills. The bottom picture has 3, 5 or 7 changes: an
    object removed, recoloured, swapped for another shape, or resized. Objects are spaced apart, so a tap can only
    mean one thing, with extra room for small fingers.
  - Tap in either picture; found differences get a ring in both, wrong taps show a brief cross. **Hint** pulses a
    ring around one. Score: the level's base plus up to the same again for speed, minus 5% per wrong tap and 10%
    per hint. English and Spanish (Las diferencias).
  - Tests cover the changes, object spacing, finding differences by position and scoring.

### Changed

- Memory Match's shapes moved to a shared module so other games can draw them.

## [1.23.0] — 2026-12-07

### Added

- A **Kids** category on the home screen (Niños in Spanish).
- **Memory Match** in Kids: turn over two cards at a time and remember where the shapes are to find every pair.
  - 6, 8 or 10 pairs on big cards with ten bold, distinct shapes and colours (drawn on the canvas, so they look the
    same on every device). No clock: mismatches turn back after a moment, or straight away on the next tap.
  - Cards flip with a smooth turn and hop when a pair is found. Score: the level's base plus up to the same again
    for finishing in few turns. English and Spanish (Parejas).
  - Tests cover dealing, matching and misses, finishing and scoring.

## [1.22.0] — 2026-12-07

### Added

- **Waterworks** in Puzzles: turn the pipe tiles until water from the pump reaches every tap, with no leaks.
  - 5×5, 7×7 and 9×9 boards. Each is a random spanning tree of pipes (every tile joined, no loops, no four-way
    crosses) with every tile given a random turn. Any leak-free arrangement that waters every tile counts.
  - Tap a tile to turn it clockwise, with a quick eased spin; water flows live, so connected pipes glow blue and
    the counter shows how many tiles are flowing.
  - **Hint** turns a tile next to the water into place and locks it. Score: the level's base plus up to the same
    again for using no more turns than needed, minus 10% per hint. English and Spanish (Fontanería).
  - Tests cover rotation, the spanning tree, water flow through matching openings, generation and scoring.

### Changed

- Regenerated the screenshot grid, link preview and social image to include the Logic puzzles (Nonogram, Kakuro,
  Bridges, Blackout, Waterworks): fifty-five games.

## [1.21.0] — 2026-12-07

### Added

- **Blackout** in Puzzles: tapping a light flips it and its four neighbours. Switch the whole board off.
  - 4×4, 5×5 and 6×6 boards, scrambled by random presses from a dark board, so every one is solvable.
  - The par (fewest presses possible) is worked out exactly with linear algebra over GF(2) and shown up front;
    the score is the level's base plus up to the same again for matching par.
  - **Hint** outlines one press from an optimal solution of the current board; **Start over** restores the
    scramble. Lights fade with a warm glow. English and Spanish (Apagón).
  - Tests cover toggling, the minimum-press solver, unsolvable boards, generation at every size and scoring.

## [1.20.0] — 2026-12-07

### Added

- **Bridges** in Puzzles: link every island with straight bridges. Each island needs as many bridges as its number,
  at most two join any pair, bridges never cross, and all islands must end up connected.
  - Three seas (7×7 with about 9 islands, 9×9 with about 16, 11×11 with about 21). Each puzzle grows a random
    network and is kept only if a solver finds exactly one answer.
  - Drag from an island towards a neighbour, tap the gap between two islands, or tap one island then the other:
    each adds a bridge, cycling one → two → none. A blocked (crossing) bridge flashes red.
  - Islands turn teal when complete and red when over. **Hint** sets one bridge pair correctly. Score: 100 / 250 /
    400 by size, up to the same again for speed, minus 10% per hint. English and Spanish (Puentes).
  - Tests cover neighbours and crossings, the solver (impossible and unique cases), generation at every size, checking
    and scoring.

## [1.19.0] — 2026-12-07

### Added

- **Kakuro** in Puzzles: a crossword of numbers. Fill each run with different digits 1–9 that add up to its clue.
  - Three sizes (5×5, 7×7, 8×8 playable cells) with fresh, symmetric layouts; runs are 2–6 cells long.
  - Every puzzle has exactly one answer: a solver checks it, and if two answers exist, a cell where they differ is
    shown as a given (grey). Of several candidates, the one needing the fewest givens is kept, typically a handful.
  - Selecting a cell highlights its runs and clues and lists the digit combinations still possible for each
    (e.g. "Across 10/3: 145 · 235"). Repeated digits and wrong totals turn red.
  - Number pad or keyboard; **Hint** fills the selected (or a random) cell. Score: 100 / 250 / 400 by size, up to
    the same again for speed, minus 10% per hint. English and Spanish.
  - Tests cover digit combinations, runs and clue cells, solution counting, generation at every size (unique, runs
    of 2–6, few givens), conflicts and scoring.

## [1.18.0] — 2026-12-07

### Added

- **Nonogram** in Puzzles: use the row and column number clues to work out which cells are filled and reveal the
  hidden pattern.
  - Sizes 5×5, 8×8 and 10×10. Every grid is generated fresh and kept only if line-by-line logic can solve it, so
    there's always exactly one answer and no guessing. Most grids are mirror-symmetric, so they read as patterns.
  - Tap a cell, or drag along a row or column to paint several; switch to **Cross** to mark cells you know are
    empty. Clues dim as their line is satisfied; heavier grid lines every five cells.
  - **Hint** fixes one wrong cell, or reveals an unknown one. Score: 100 / 250 / 400 by size, up to the same again
    for speed, minus 10% per hint. English and Spanish (Nonograma).
  - Tests cover clues, single-line deduction (overlaps, anchors, contradictions), solving, generation at every
    size, checking the player's grid and scoring.

## [1.17.0] — 2026-12-07

### Added

- **Air Hockey** in Two players: slide your mallet, bank the puck off the rails and score past the keeper. First to
  seven goals.
  - Two players share one phone, one at each end: every finger is tracked separately, so both mallets move at once
    and messages are shown the right way up for each player.
  - Against the computer: Easy is slow and shoots straight, Normal picks the corner you leave open, Hard is quicker,
    predicts your shots and banks off the side rails. Mouse and arrow keys work too.
  - Real physics in small fixed steps (no shot passes through a mallet), a faceoff when the puck is stuck or pinned
    for three seconds, and a puck trail.
  - Against the computer: 20 points per goal plus 100 / 200 / 400 by level for winning. English and Spanish
    (Hockey de aire).
  - Tests cover keeping mallets in their halves, rail bounces, goals versus the end rail, mallet hits and the speed
    cap, fast shots, faceoffs, the computer's defence and attack, and a full game between computer levels.
- Games can ask for **multitouch** input (`input.multitouch`): each finger is reported with its own id, including
  moves and lifts, so two players can share a screen. Existing games are unchanged; tests cover both modes.

### Changed

- Regenerated the README games grid, link-preview image and demo with the Two players games (now fifty games).

### Fixed

- Missing React keys in the Dominoes preview.

## [1.16.0] — 2026-12-07

### Added

- **Dots & Boxes** in Two players: take turns joining dots on a 6 × 6 grid; close a box to claim it and move again.
  - The line under your finger (or the keyboard cursor) lights up before you draw it; boxes fill in their owner's
    colour, and the last line drawn is thicker.
  - Against the computer (Easy sometimes gives boxes away, Normal plays safe and gives away as few as it can, Hard
    also double-deals at the end to keep control of the long chains) or **2P**.
  - Beating the computer scores 100 / 200 / 400 by level plus 10 per box; a draw scores 50. English and Spanish
    (Puntos y cajas).
  - Tests cover line and box numbering, claiming one or two boxes, extra turns, safe moves, the smallest
    sacrifice, double-dealing and a self-played game.

## [1.15.0] — 2026-12-07

### Added

- A **Two players** category on the home screen (Dos jugadores), for games built around playing a friend on one
  device; each also has a computer opponent.
- **Ultimate Tic-Tac-Toe**, the first Two players game: nine games of noughts and crosses in one.
  - Where you play inside a small board sends your opponent to the matching board; a board that's already won or
    full sets them free to play in any open board. Three small boards in a row wins.
  - The boards you may play in glow; won boards show one big mark; the last move is outlined and the winning
    line is drawn across the big board.
  - Against the computer (Easy makes mistakes, Normal and Hard search deeper, each within a fixed budget so moves
    stay quick) or **2P**.
  - Beating the computer scores 100 / 200 / 400 by level plus 10 per small board won; a draw scores 50. English
    and Spanish (Tres en raya definitivo).
  - Tests cover being sent to a board, free moves, winning small boards and the game, draws, the computer taking
    a win and never handing one over, and self-play.

## [1.14.0] — 2026-12-07

### Added

- **Dominoes** (the draw game, double-six set) in Board games: match tiles to the open ends and go out first.
  - Seven tiles each; when nothing fits you draw from the boneyard, and pass once it's empty. Going out scores the
    pips left in the other hand; a blocked round goes to the lighter hand. First to 100 wins the match.
  - Round one is led by the highest double (or heaviest tile); after that the round's winner leads.
  - The line of play snakes across the table; playable tiles are ringed, a freshly drawn tile glows, and a tile
    that fits both ends asks Left or Right.
  - Against the computer (Easy plays anything that fits, Normal dumps heavy tiles, Hard also remembers which
    numbers you've drawn or passed on and blocks you) or **2P**, with a pass-the-device screen that hides each
    hand between turns.
  - Beating the computer scores your match points plus 50 / 100 / 200 by level. English and Spanish (Dominó).
  - Tests cover the set and deal, the round-one lead, end matching and orientation, drawing, passing, blocked
    and domino scoring, the computer's choices and thirty self-played rounds.

### Changed

- Regenerated the README games grid, link-preview image and demo with the six Board games (now forty-seven
  games).

### Fixed

- Duplicate React keys in the Checkers preview.

## [1.13.0] — 2026-12-07

### Added

- **Backgammon** in Board games: roll, race your fifteen checkers home and bear them off first.
  - Full rules: hitting blots to the bar, entering before anything else, made points block, bearing off only with
    everyone home (bigger dice bear off from the highest point), doubles play four times, and every turn must use
    as many dice as possible (the larger one if only one fits). An opening roll decides who starts.
  - Tap a ringed checker, then a dot: one die or both at once with the same checker. **Undo** takes back moves until
    you press **Done**; a turn with no legal move passes by itself.
  - Against the computer (Easy makes mistakes, Normal plays sensibly, Hard weighs the chance of each blot being
    hit) or **2P**. Pip counts for both sides, bear-off trays, sliding checkers and tumbling dice.
  - Beating the computer scores 100 / 200 / 400 by level, doubled for a gammon and tripled for a backgammon. No
    doubling cube. English and Spanish.
  - Tests cover the start, blocks and hits, the bar, shut-outs, the use-both-dice and larger-die rules, doubles,
    bearing off, gammon scoring, the computer's classic 3-1 opening and a full self-played game.

## [1.12.0] — 2026-12-07

### Added

- **Chess** in Board games: the full game against the computer or a friend.
  - Every rule: castling (never out of, through or into check), en passant, promotion to any piece (a picker
    appears), check, checkmate and stalemate, plus draws by the fifty-move rule, threefold repetition and
    insufficient material.
  - Computer levels: Easy plays like a beginner, Normal looks two moves ahead, Hard three plus a capture search.
    Or **2P** on one device. You play White.
  - Tap a piece to see its moves (dots, rings for captures); the last move and a king in check are highlighted;
    captured pieces line up beside the board; the status line shows the last move in algebraic notation.
  - Beating the computer scores 200 / 400 / 800 by level plus ten times your material left; a draw scores 50.
    English and Spanish (Ajedrez).
  - Tests include standard move-count checks (perft) from the start and from the "Kiwipete" position, castling,
    en passant, promotion, every way a game ends, the computer finding mate and a hanging queen, and notation.

## [1.11.0] — 2026-12-07

### Added

- **Checkers** (English draughts) in Board games: move diagonally, jump your opponent’s pieces to capture them,
  and reach the far row to crown a king.
  - Full rules: compulsory captures, multi-jumps (each hop tapped in turn, with dots showing where the piece can go
    next), crowning ends a move, kings move both ways, and forty moves each without a capture or a man moving is
    a draw.
  - Against the computer (Easy makes mistakes, Normal looks four moves ahead, Hard six) or **2P**. You play Red.
  - Ringed pieces are the ones that can move; the last move is highlighted; captured pieces fade as they are
    jumped. Kings wear a crown.
  - Beating the computer scores 100 / 200 / 400 by level plus 20 for each man and 30 for each king left; a draw
    scores 50. English and Spanish (Damas).
  - Tests cover the setup, compulsory and chained captures, capture choices, forward-only men, crowning, wins by
    capture or blockade, the draw rule, the computer’s captures and a full self-played game.

## [1.10.0] — 2026-12-07

### Added

- **Reversi** in Board games: place a disc to trap a line of your opponent’s discs between yours and flip them.
  Most discs when neither side can move wins.
  - Against the computer (Easy grabs the most discs, Normal looks two moves ahead, Hard four, and both always take
    a corner when they can), or **2P** on one device. You play Dark and move first.
  - Dashed rings show where you can play, a red dot marks the last move, and flipped discs turn over.
    Passing is automatic and announced.
  - Beating the computer scores 100 / 200 / 400 by level plus 10 for every disc you win by; a draw scores 50.
  - Tap a square, or arrows and Space. English and Spanish.
  - Tests cover the opening, flips in several directions, passing, game end, corners, a full self-played game and
    scoring.

### Changed

- Board games share one opponent picker (Easy, Normal, Hard or 2P).

## [1.9.0] — 2026-12-07

### Added

- **Four in a Row** in a new **Board games** category: drop discs into a 7×6 grid and line up four across, down
  or diagonally before your opponent.
  - **Against the computer** (Easy, Normal or Hard; Hard looks six moves ahead), a run is a winning streak:
    each win scores 100 / 200 / 400 plus 5 for every empty square left, a draw scores 50, and the run ends at
    your first loss. You and the computer take turns to go first.
  - **2P:** two players take turns on one device.
  - Discs carry a mark as well as a colour (gold ● and teal ○), the winning four are ringed, and discs drop with
    a little bounce of sound and vibration.
  - Tap a column, or use ← → and Space, or 1–7. English and Spanish (Cuatro en Raya).
  - Tests cover dropping, full columns, wins in all four directions, draws, the computer taking wins and
    blocking threats, and scoring.

## [1.8.0] — 2026-12-07

### Added

- **Word Fit**, a fill-in crossword in the Words category: a crossword with no clues. Every word in the grid is
  listed below it; fit them all in so every crossing agrees.
  - The longest word starts filled in. Tap a space, then a word (or a word, then a space). Only words of the right
    length light up, and a word that clashes with a crossing letter won't go in.
  - Tap a filled space again to clear it; tap a crossing square twice to switch between across and down.
  - Difficulty: 6, 9 or 12 words. Also a daily puzzle at `#/daily/word-fit`.
  - Points: 600 / 1,000 / 1,500 by difficulty, plus up to 600 for speed, minus 25 for each word that didn't fit.
  - Grids are built fresh each game from the everyday four- and five-letter words, and tests check that they never
    form stray words. English words; Spanish menus.

### Changed

- Screenshots, the demo GIF and the link preview are regenerated with all 41 games, now including the word games
  and Block Drop.

## [1.7.0] — 2026-12-07

### Added

- **Anagram Rush**, a word game in the Words category: make as many words as you can from six letters before the
  clock runs out.
  - Words of 3 to 6 letters score 60, 120, 200 or 400 points. Columns show how many words of each length the
    letters make, and fill in as you find them.
  - Find a six-letter word to unlock the next round; go on early to bank 5 points for every second left. Run out
    of time without one and the run ends, showing the word you missed and every word you could have made.
  - Tap tiles (tap a used tile to drop it), or type; **Mix** (or 0) shuffles the tiles.
  - Difficulty sets the clock: 2:30, 2:00 or 1:30 a round. Also a daily run at `#/daily/anagram-rush`.
  - 144 hand-picked six-letter seed words, each making at least 20 words, checked against the same SCOWL lists as
    the other word games, plus plurals. English words; Spanish menus.

### Changed

- Bundle limits raised to make room for the new games on the way: everything precached for offline play from
  300 kB to 450 kB, and the main app from 110 kB to 120 kB (gzip). The limit for each game stays at 12 kB.
## [1.6.0] — 2026-12-06

### Added

- **Block Drop**, the classic falling-block game. Stack the seven tetrominoes on a 10×20 well,
  clear lines and survive as the pieces fall faster every ten lines.
  - Hold each piece once per drop — tap the HOLD box or press Q; E rotates the other way.
  - Ghost piece shows where the piece will land; completed rows flash before clearing.
  - Scoring follows the classic guide (100/300/500/800 × level) plus points for soft and hard drops.
  - Seven-bag randomizer, wall-kick rotation, a lock delay and an Easy / Normal / Hard pace picker.
  - Swipe, arrow pad, arrow keys or WASD; tap or Space hard-drops. English and Spanish.
  - Tests cover movement and wall kicks, gravity and locking, soft/hard drop scoring, single and
    Tetris clears, hold, game over and the pace levels.

## [1.5.0] — 2026-12-06

### Added

- **Letter Ladder**, a word game in the Words category: turn one four-letter word into another by changing one
  letter at a time, and every step must be a real word (COLD → CORD → WORD → WORM → WARM).
  - Five ladders per run. Each has a par, the fewest steps using everyday words, and every puzzle is built so that
    path exists.
  - 100 points × par per ladder, minus 25 for each step over par and 50 for each hint.
  - **Back** (or 0) takes off the last rung, and tapping an earlier rung climbs back down to it. **Hint** (or 1)
    adds the next word of a shortest path.
  - The letter that changed on each rung is highlighted and underlined.
  - Difficulty: pars 2–4, 3–5 or 4–6. Also a daily set of five ladders (Normal) at `#/daily/letter-ladder`.
  - English words (about 2,400, from the same SCOWL list as Daily Five, loaded on their own); Spanish menus.

## [1.4.0] — 2026-12-06

### Added

- **Daily Five**, a word game: find the hidden five-letter word in six guesses. After each guess every letter
  is marked: right letter in the right place (teal, ●), in the word somewhere else (gold, ○), or not in the
  word. Nothing relies on colour alone.
  - A new word every day for everyone (at `#/daily/daily-five`, with the daily calendar and streak), or endless
    practice words from the games list.
  - 636 hand-picked answers and about 3,200 accepted guesses (any guess ending in S counts too). The word list is
    loaded on its own when the game opens, keeping the game itself small.
  - Type on a keyboard or tap the on-screen one. Share sends a spoiler-free grid of circles.
  - 600 points for a first-guess win, 100 less for each extra guess.
  - English and Spanish (Spanish has its own answers and accepts any five letters).
- **Words**, a new category on the home screen, for Daily Five and Word Search.
- Games can now take typed letters (`input.letters`): while playing, letter keys and Enter go to the game and
  Esc pauses; the shortcut hint says so.

## [1.3.0] — 2026-12-06

### Added

- **2048**, the classic number-merging puzzle. Slide the board to merge matching tiles into double their
  value, reach the 2048 tile, then keep going for a higher score.
  - Undo takes back the last move, one at a time (tap the Undo button, or Backspace or 0). Unlimited per run.
  - Board size on the start screen: the classic 4×4, or a roomier 5×5 or 6×6 for bigger scores.
  - Tiles slide with a short animation, merged tiles pop, and reaching 2048 shows a banner once.
  - Swipe, arrow pad, arrow keys or WASD. English and Spanish.
  - Tests cover sliding and merging in all four directions, merging only once per move, spawning, the win
    flag, game over and undo.

## [1.2.1] — 2026-12-06

### Fixed

- v1.2.0 didn't deploy: the full offline bundle came to 260.1 kB on the build server, just over its 260 kB
  limit. The limit is now 300 kB to leave room for more games. The limits on the main app (110 kB) and on each
  game (12 kB) are unchanged.

## [1.2.0] — 2026-12-06

### Added

- **Tile Fuse** now has a goal, a move counter and undo, in a new bar above the board.
  - **Goal tile:** 11 on the 4×4 board, 12 on 5×5 and 13 on 6×6. Reaching it shows a banner and ticks the goal;
    the run carries on, so you can keep sliding for a higher score.
  - **Undo:** three per run, each taking back the last move (one move at a time, not after game over). Tap the
    Undo button, or press Backspace or 0.
  - **Moves:** counts your moves; an undo takes one back.
  - The board-size hints on the start screen show each goal. English and Spanish.
  - Tests cover the goals, winning once and continuing, undoing score, moves and a win, running out of undos,
    and no undo after game over.

### Changed

- Tile Fuse's canvas is a little taller (480×560) to fit the new bar.
- Media regenerated.

## [1.1.0] — 2026-12-06

### Added

- **Gem Quarry**, an original sliding-merge puzzle with stones. Slide a 5×5 board to fuse matching gems into
  higher levels. Every few moves a stone drops into an empty cell. Stones never move, so gems stop against them
  and can't fuse across them. Each fusion beside a stone hits it, and a stone with no hits left crumbles for
  bonus points.
  - Easy: a stone every 12 moves, broken in one hit. Normal: every 9 moves, two hits. Hard: every 6 moves, two hits.
  - Gems show their level and stones show pips for the hits they have left, so nothing relies on colour alone.
  - The status line counts down to the next stone. The share text tells your best gem and how many stones you smashed.
  - Swipe, arrow pad, arrow keys or WASD. English and Spanish.
  - Tests cover sliding against stones, cracking and breaking stones (including two hits in one move),
    walled-in empty cells, stone timing per difficulty and game over.
- Media regenerated with all 35 games.

## [1.0.0] — 2026-12-05

PocketArcade goes live at its own home: **https://pocketarcade.link/**

### Changed

- The site is now served from the custom domain https://pocketarcade.link/. The old
  https://slightlabs.github.io/pocketarcade/ address redirects there.
- Deployment builds for the domain in the `CNAME` file (served from `/`), and falls back to the
  `/<repo>/` path when there is no custom domain.
- The daily live-site check now tests the custom domain.
- Links in the README and docs point to the new address.

### Fixed

- pocketarcade.link showed a blank page because the build still loaded its files from `/pocketarcade/`.

## [0.38.0] — 2026-12-05

### Added

- **Dino Chomp** has three stages in every world, twelve in all, each harder than the last:
  - Forest: Fern Forest, Mossy Logs, Treetop Trail.
  - Cliffs: Crumble Cliffs, Windy Ledges, Eagle Peak.
  - Fierce Forest: Fierce Forest, Ember Hollow, Blaze Grove.
  - Space: Star Swirl, Moon Craters, Comet Run.
  - The HUD and title card show the world and stage, e.g. "World 2-3".

## [0.37.0] — 2026-12-05

### Added

- **Dino Chomp**, a dinosaur platformer in English and Spanish, from a design drawn by Gayel. Run, jump and chomp
  through four worlds to the trophy at the end of each:
  - Fern Forest, Crumble Cliffs (pits, ledges and mushroom pads), Fierce Forest (fire, dangling spiders) and Star
    Swirl, out in space, where gravity is lighter and jumps float.
  - Chomp bites whatever is in front of you and breaks crates open for stars. Chomp in the air spins you round,
    hitting everything close and slowing your fall, once per jump.
  - Beetles, hopping mushrooms, spiders, birds, alien eyes and robots. Land on most of them to squash them; robots
    are too tough to stomp, so you have to chomp them.
  - Stars from the air, crates and egg blocks; every 30 gives an extra life. Nests are checkpoints.
  - Easy / Normal / Hard set lives and how fast the creatures move.
- Games can ask for a second touch button beside the main one (`input.pad.action2`, sent as ↓).
- README and link previews show all 34 games.

## [0.36.0] — 2026-12-05

### Added

- **304**, the Sri Lankan bidding and trick-taking game, in English and Spanish, with a computer partner against
  two computer opponents. Jacks and nines rank highest in every suit (J 9 A 10 K Q 8 7, worth 30 20 11 10 3 2 0 0:
  304 points in all).
  - Bidding: first on four cards (160 to 240, with the usual rules for bidding under 200 and over your partner),
    then a second round on all eight cards for bids of 250 or more.
  - The winning bidder lays one card face down; its suit is trumps, and nobody else knows it. A player who can't
    follow suit plays face down. Until trumps are out, the bidder can only cut with that hidden card, and can't lead
    trumps to the first trick. When a face-down card turns out to be a trump, trumps are revealed and play is open.
    A bid of 250 or more reveals trumps after the first trick.
  - The bidding team needs card points equal to its bid. Each team starts with 11 stones and pays 1 to 4 per hand
    by the traditional table, plus one for losing all eight tricks. A hand where the opponents hold no trumps is
    spoilt and dealt again. A team with no stones left loses.
  - On Easy the opponents bid cautiously and often play at random. On Normal they count the high cards played. On
    Hard they bid more boldly and remember who is out of a suit.
  - Rules follow pagat.com. Calling caps aloud, Partner Close Caps and the open-trump option are left out.
- README and link previews show all 33 games.

## [0.35.0] — 2026-12-05

### Added

- **Omi**, the Sri Lankan trick-taking card game, in English and Spanish. You and a computer partner play two
  computer opponents with a 32-card deck (7 to Ace). The player on the dealer's right sees four cards and calls
  trumps, then everyone gets four more. Follow suit if you can; trumps beat everything else. Five tricks win the
  hand: 1 point if your team called trumps, 2 for beating the team that called, 3 for all eight (kapothi). A 4–4 tie
  scores nothing, the same dealer deals again, and the next hand's winner takes 1 extra. First to 10 wins.
  Cards you can't play are greyed out. On Easy the opponents are relaxed. On Normal they count which high cards
  are gone. On Hard they also remember who has run out of a suit and pull trumps when they called them.
- README and link previews show all 32 games.

## [0.34.0] — 2026-12-05

### Added

- Ways to support the project: GitHub Sponsors and Buy Me a Coffee. They are linked from the repository's Sponsor
  button, the README, and a new *Support the project* section on the About page, which the footer links to. The
  app stays free, with no ads or nags.

## [0.33.0] — 2026-12-05

### Added

- Three new **Brain & maths** games, in English and Spanish from the start, each with a *Your progress* panel:
  - **Clock Wise**: learn to tell the time. Read an analogue clock and pick the time from four. The wrong options
    are the classic slips: the hour hand read as the next hour, quarter past and quarter to swapped, the long
    hand's number read as minutes. Every answer explains what each hand shows and gives the time in words
    ("quarter to four", "las cuatro menos cuarto"). Later questions ask what time it will be after some minutes,
    and the explanation counts on to the next o'clock. Progress shows which kinds of time trip you up.
  - **Spare Change**: run the till. Give each customer the right change by tapping coins and notes, with a bonus
    for the fewest coins. The working counts up from the price like a shopkeeper (81 → 83 → 85 → 90 → 100).
    There is no currency, just amounts, so it works anywhere.
  - **Echo Grid**: memory. Watch a path light up across the grid, then tap it back. It gets one step longer each
    round, and on Hard every third round has to be tapped backwards. A slip shows which square was next and
    gives a memory tip (chunking, seeing the path as a shape).
- README and link previews show all 31 games.

## [0.32.0] — 2026-12-05

### Added

- **Every game in Spanish.** The remaining 24 games now follow the app's language: in-game text and buttons,
  status lines, messages, share text and the start screen. Some needed more than swapping words:
  - Word Search has its own Spanish themes and word lists (written without accents, as Spanish word searches are)
    and Spanish filler letters, Ñ included.
  - Market Day's news, Lumen Ward's build messages and wave previews, and Ember Front's unit names and abilities
    are worded per language rather than built from English.
  - The big touch button is translated too (Lumo Leap's *Saltar*).

  Checked at phone width in Spanish; a few lines were shortened to fit (Lumen Ward's *Hielo* tower, Drift
  Garden's intro).

## [0.31.0] — 2026-12-05

### Added

- **Your progress** in the Brain & maths games. After each game a panel charts your recent scores and says how
  this game compares with your recent average, plus what's worth practising:
  - Quick Sums: which times tables or kinds of sum you get wrong, or failing that, which take you longest.
  - Pattern Sense: the highest level reached, and the kinds of rule that catch you out (primes, alternating steps…).
  - Number Forge: your bullseye rate over recent games.
  - Balance Bench: how many puzzles you solved without a wrong check.

  Each difficulty or mode, and the daily puzzle, keeps its own history of your last 30 games. It's in English and
  Spanish, stays on the device like best scores, and Settings' *Forget…* clears it along with the best score.

## [0.30.0] — 2026-12-05

### Added

- **The Brain & maths games in Spanish**: Number Forge, Pattern Sense, Quick Sums and Balance Bench now follow the
  app's language, inside the game as well as on the start screen. That includes the teaching text: Pattern
  Sense's rules and Balance Bench's step-by-step working are written for each language (articles, plurals and
  all), not patched English. Fractions read "3/4 de 20".
- Games can be translated one at a time: `ctx.locale()` and `pickStrings()` for canvas text, and `l10n` in each
  game's `meta.tsx` for its description, controls and option hints (see CONTRIBUTING).

### Changed

- Balance Bench explains Hard puzzles more directly: it prefers comparing scales that settle a single shape, no
  longer repeats a weight it has just found, and every puzzle can be explained in at most one step more than it
  has shapes. The explanation panel is taller, so long workings no longer run under the button.

## [0.29.1] — 2026-12-05

### Changed

- Each game's registry entry (title, controls, preview and so on) now lives in its own folder as
  `src/games/<id>/meta.tsx`, with shared types and helpers in `src/registry/kit.tsx`. Adding a game is a new
  folder plus one import, instead of editing a 950-line file. No change for players.
- Fresh screenshots, demo GIF and link previews with all twenty-eight games.

### Fixed

- CI keeps the Lighthouse reports again (mobile and desktop): they were written to a hidden folder, which the
  upload step skips, and the desktop run wiped the mobile reports.

## [0.29.0] — 2026-12-04

### Added

- **Brain & maths**, a new home-screen group of four educational games for everyone (Easy suits about 8 and up,
  Hard challenges adults). Each one shows the working after an answer, so mistakes teach something.
  - **Number Forge**: combine six numbers with + − × ÷ to hit a target, five rounds a run. Only whole numbers;
    Undo and Restart are free. Missing the target shows one way to make it. Also a daily set, the same for
    everyone, with a spoiler-free share.
  - **Pattern Sense**: IQ-style questions, number sequences and 3×3 grids of shapes (shape, count and fill; colour
    is never the clue). Levels rise every three right answers, three mistakes end the run, and every answer
    explains the rule. Each grid is checked to have exactly one fitting answer.
  - **Quick Sums**: sixty seconds of mental maths with a streak bonus. Times tables, mixed sums that get harder
    as you go, or fractions drawn the way they're written in school. Answers check themselves: no Enter key.
  - **Balance Bench**: algebra with pictures. Balanced scales hold mystery shapes; work out each one's weight.
    Every puzzle has exactly one answer and can be solved step by step without guessing (Hard ones by comparing
    scales, like subtracting equations), and the steps are shown afterwards.
- Backspace and Delete now arrive with `erase: true`, so games can tell them apart from the 0 key.
- A small shared canvas UI kit (`src/games/shared/ui.ts`): buttons, taps and arrow-key focus.

## [0.28.0] — 2026-12-04

### Added

- **Fuse Cube**, Tile Fuse in three dimensions. Tiles live in a 3×3×3 or 4×4×4 cube, drawn as an exploded stack
  of layers, and every move slides them along one of six directions: up or down between layers, or either way
  along the cube's two diagonals. Matching tiles fuse across layers as well as within them. Swipe in the
  direction you want, tap one of the six arrows below the cube, or use the keyboard: ↑ ↓ change layer, ← → and
  Q E slide along the diagonals (7 8 9 / 1 2 3 work too, laid out like a number pad).
- Games can now receive Q and E key presses (`{ type: 'key' }` input).

## [0.27.0] — 2026-12-04

### Added

- **Drift Garden**, a daily sliding puzzle (#5). Swiping moves *every* seed until it hits a rock, the edge, a
  flower or another seed; a seed that slides onto a pot of its own colour and shape stops there and blooms, and
  then blocks like a rock. Plant them all in as few swipes as you can: each garden scores 100 at par, 15 fewer per
  extra swipe. Three gardens a day, the same for everyone, in *Today's puzzles* and the calendar. Par is the true
  minimum, found by a solver that also proves every garden can be solved. Undo and Restart are free; one drag is
  always one swipe.

## [0.26.0] — 2026-12-04

### Added

- **Spanish**, and the groundwork for more languages: menus, buttons and Settings follow your device's language,
  with a **Language** choice in Settings to override it. The page's `lang` attribute follows, so screen readers
  pronounce it correctly, and dates in the calendar use the chosen language. Game titles, descriptions and text
  inside games are still English for now. See *Adding a language* in CONTRIBUTING.md. (#4)
- **Forget one game's best score**: Settings now lists every game you have a best score in, each with a
  *Forget…* button (with a confirm step), so you can start fresh on one game without clearing everything.
  Daily-puzzle results are kept, so the calendar still shows which days you played. (#2)

## [0.25.0] — 2026-12-04

### Added

- **Three Lanes**, a card duel against the computer. You both hold the cards 1–9; each round you each put one
  card into one of three lanes, face down, then reveal. When every card is down, the higher total takes each
  lane's points (from the second hand, one lane may reward the *lower* total). Three hands make a match. The
  computer weighs its options by simulating the rest of the hand; on Hard it also expects you to play sensibly.

That completes the five new strategy games: Lumen Ward, Bloom, Ember Front, Market Day and Three Lanes.

## [0.24.0] — 2026-12-04

### Added

- **Market Day**, a trading game: fifteen days to grow 100 gold by trading grain, cloth, glass and spice. Prices
  drift, and market news arrives a few days ahead ("In 2 days: festival, cloth in demand"), so planning pays.
  Buying pushes a price up and selling pushes it down, with a spread that makes quick flips lose money. Spend on a
  bigger cart or a market stall that earns gold every morning.
- Market Day is also a **daily challenge**: the same market for everyone each day, in *Today's puzzles* and the
  calendar.

## [0.23.0] — 2026-12-04

### Added

- **Ember Front**, pocket tactics against the computer on a 5×7 field. Each turn you move one unit, then may
  attack: Guards are tough, Archers shoot two or three squares along a clear line, Runners move two squares, and
  Sparks can burst to hurt everything around them (friends too). Win by defeating every enemy or by stepping onto
  their back row. Eight battles in a campaign, with the enemy growing stronger; three computer levels, the hardest
  searching four moves ahead.

## [0.22.0] — 2026-12-04

### Added

- **Bloom**, a territory game against the computer. Each round you plant a seed, the computer plants one, then
  the garden grows: empty soil blooms into a colour when three or more neighbours share it, and a flower changes
  sides when rivals outnumber its friends by two. Fill the garden with more of your colour to win. Tap a cell to
  preview what it would grow before you commit. Three computer levels, the hardest looking a round ahead.

### Changed

- Browser tests in CI use the Chrome that GitHub's runners already have, instead of spending about six minutes
  installing Playwright's Chromium.

## [0.21.0] — 2026-12-04

### Added

- **Lumen Ward**, the first strategy game: tower defence where your towers are also the maze. Shadows walk the
  shortest open path to your lantern, so where you build decides their route (you can't seal it off completely).
  Four towers (Beam, Pulse, Frost and Prism, which boosts its neighbours), upgrades to level 3, selling, twenty
  waves with a boss every fifth, and a 2× speed button. Easy, Normal and Hard.
- A **Strategy** category on the home screen.

### Fixed

- The home-screen category filter wraps onto two lines on narrow phones instead of hiding options off-screen.

## [0.20.0] — 2026-12-04

### Added

- **Automated quality checks** before every deploy: browser tests on phone and desktop for all 17 games, the daily
  puzzles, offline play and accessibility; Lighthouse scores; a bundle-size budget. A daily check of the live site
  opens an issue if anything breaks. CodeQL security scanning and Dependabot updates.

### Fixed

- The home page no longer jumps while loading (layout shift 0.14 → 0), and update banners float instead of pushing
  the page down. Mobile Lighthouse performance is now 93–98; accessibility, best practices and SEO are 100.
- Screen readers and voice control: game cards and daily cards are named by their visible titles, the calendar uses
  the right roles, and the in-game Home button is called "Home".
- Bubble Pop: a shot can no longer overwrite a bubble in a rare crowded case.

## [0.19.0] — 2026-12-04

### Added

- **Daily calendar** (`#/daily`): a month view where every day shows which daily puzzles you finished. Tap any past day
  to play that day's Sudoku, Mahjong, Word Search or Prism, the same puzzles everyone got that day. Scores are kept per
  day; only today's puzzles count towards the daily streak.
- The home screen shows today's progress ("1 of 4 done") with a link to the calendar.
- Prism joins the daily puzzles properly, including past days.

No new permissions, no server: everything is generated and stored on your device.

## [0.18.0] — 2026-12-04

### Added

- **Daily puzzles** for Sudoku, Mahjong and Word Search: the same puzzle for everyone each day, made on your device
  (works offline). Open them from **Today's puzzles** on the home screen (Prism's daily is there too); each card shows a
  tick and your score once done, and a daily streak counts days in a row. Daily scores are kept per day, apart from
  your normal bests, and Share sends a link to today's puzzle.
- **Categories** on the home screen: filter all games by Cards & tiles, Puzzles or Arcade.

## [0.17.0] — 2026-12-04

### Added

- **Word Search**. A new puzzle every game from ten themes (Animals, Space, Ocean, Music…). Drag across a word, or tap
  its first and last letters. Easy: 8×8, across and down; Normal: 10×10 with diagonals; Hard: 11×11 in any direction,
  backwards too. Hints light up a word's first letter.
- README and link-preview media now include Mahjong, Mines, Bubble Pop and Word Search.

## [0.16.0] — 2026-12-04

### Added

- **Mahjong** (tile-matching solitaire) with traditional dots, bamboo, characters, winds and dragons. Tap two matching
  free tiles to remove them; blocked tiles are shaded so free ones stand out. Every deal is built from a solution, so
  it can always be cleared, and Shuffle (3 per game) rearranges what's left into a solvable layout. Quick matches build
  a combo up to ×5. Hint and undo included. 72, 108 or 136 tiles by level.

## [0.15.0] — 2026-12-04

### Added

- **Bubble Pop**, an original bubble shooter. Drag to aim (a dotted guide shows the bounce), let go to fire. Match
  three or more to pop them; bubbles cut loose fall for double points. Every few shots that pop nothing, the ceiling
  drops a row; clear the board for a bonus and a fresh board. Tap your bubble to swap it with the next one. Each colour
  has a symbol too. Easy / Normal / Hard: 4, 5 or 6 colours and how fast the ceiling comes down.

## [0.14.0] — 2026-12-04

### Added

- **Mines**, the classic mine-sweeping puzzle. The first tap is always safe and opens an area. Tap to dig, hold to
  flag (or switch to Flag mode), and tap a number whose flags are all placed to open the rest around it. Three board
  sizes; clearing the board adds a time bonus.

## [0.13.0] — 2026-12-04

### Added

- **Sudoku**. Every game is a new puzzle made on your device, always with exactly one solution: 40, 32 or 26 clues on
  Easy, Normal and Hard. Tap a cell, then a number; pencil notes (cleared automatically when you place a number),
  hints, undo, a timer and finish bonus, and finished rows, columns and boxes light up. Three mistakes end the game.
- Number keys reach games as a new `digit` input action.
- README and link-preview media now show Solitaire, Block Fit and Sudoku.

## [0.12.0] — 2026-12-04

### Added

- **Solitaire** (classic Klondike). Tap a card and it jumps to the best place (a foundation first, then a column), or
  drag it where you want. Unlimited undo, Draw 1 or Draw 3, cards that glide into place, and the last cards play
  themselves once everything is face up. It tells you when no moves are left.

## [0.11.0] — 2026-12-04

### Added

- **Block Fit**, a relaxed block-placement puzzle. Drag shapes from a tray of three onto an 8×8 board; fill a row or
  column to clear it. Clearing several lines at once, and clearing on back-to-back moves (combos), scores much more.
  While you drag, the lines a shape would clear light up. No timer; the game ends when no shape fits. Easy / Normal /
  Hard deal smaller or bigger shapes.

## [0.10.0] — 2026-12-04

### Added

- **Glow Chain**, an original colour-chain puzzle. Pairs of orbs fall into a 6×12 well; link four or more of one
  colour to pop them, and orbs that fall into new groups set off chains (each chain step scores ×1, ×4, ×9…). Drag to
  move, tap to turn, flick down to drop; a landing guide shows where each orb will end up. Every colour has its own
  symbol, so it works without telling colours apart. Easy / Normal / Hard: slower or faster falling, and five colours
  on Hard.

### Changed

- The mouse cursor stays visible in games you click on (Glow Chain, Neon Rally).

## [0.9.0] — 2026-12-04

### Added

- **Neon Rally**, an original top-down racer. A three-race cup (Harbor Loop, Dune Run, Neon Night) against three CPU
  rivals on winding roads full of traffic. Drag anywhere to steer (or ← →), three nitro boosts per race plus boost pads.
  Points for your finishing place, overtakes, cars passed and near misses. Easy / Normal / Hard change the rivals' pace
  and the traffic.
- Touch pads can now show just a labelled action button (`pad: { action: 'Nitro' }`), and games can opt out of
  tap-on-board as the primary action (`noTap`).

## [0.8.0] — 2026-12-04

### Added

- **Lumo Leap**, an original side-scrolling platformer. Five hand-made worlds with ledges, launch pads, thorns, spark
  boxes, grubs to stomp and hovering wisps, checkpoint lanterns, and a beacon at the end of each world. Variable-height
  jumps with forgiving timing (a short grace period after leaving a ledge, and jump presses just before landing still
  count). Easy / Normal / Hard: 5 / 3 / 2 lives and slower or faster enemies.
- **Hold-to-run touch pad** for platformers: ◀ ▶ under the left thumb, a big Jump button under the right, with
  multi-touch so you can run and jump together. It sits beside the board when the phone is sideways.
- Releasing Space is now sent to games (`primaryUp`), and holding Space no longer repeats presses.

## [0.7.0] — 2026-12-04

### Added

- **Glowtail**, an original free-swimming snake. Drag anywhere and it swims towards your finger (or follows the
  mouse; ← → steer too). Eat glowing orbs to grow, grab short-lived golden orbs, and don't tangle your tail.
  Easy wraps around the edges; Hard is fast from the start.

## [0.6.0] — 2026-12-04

### Added

- **Difficulty levels** on the start and game-over screens, remembered per game, with a separate best score for each:
  - **Snake** — Easy: slower, and the edges wrap around. Hard: fast from the first move.
  - **Brick Breaker** — Easy: 5 lives, wider paddle, slower ball. Hard: 2 lives, narrow paddle, faster ball.
  - **Pong vs. CPU** — Easy: a forgiving opponent. Hard: the CPU starts at set-3 strength.
  - **Orbit Hop** — Easy: bigger orbits and slower spin (about twice the launch window). Hard: tight orbits, fast spin.
  - **Tile Fuse** — board size 4×4, 5×5 or 6×6.
- Existing best scores carry over as Normal (5×5 for Tile Fuse). Prism's daily puzzles stay the same for everyone.

## [0.5.0] — 2026-12-04

### Added

- **Share** button on every game-over screen: uses the phone's share sheet, or copies to the clipboard on desktop.
  Includes your streak and a link straight to the game.
- **Prism share card**: a spoiler-free daily result, one gem per puzzle (💎 at par, 🔷 close, 🔹 solved).
- **Daily streaks** (stored on your device): a 🔥 streak badge on the home screen.
- **Link previews**: Open Graph / Twitter card image and tags, so shared links show a proper preview.
- Structured data (schema.org `WebApplication`) and a crawler-readable game list shown before the app loads.
- README demo GIF and game screenshots, generated from the real app with `npm run media`.

## [0.4.0] — 2026-12-04

Usability pass for phones and computers.

### Changed

- **Immersive game screen**: the site header and banners are hidden while playing; the HUD has Home, score, sound,
  full screen and pause. Overlays now sit exactly over the board and trim extra text on small boards.
- **Landscape phones**: slim HUD and the arrow pad beside the board. Snake's board grew from 152 px to ~330 px on a
  sideways phone; Brick Breaker from 5% to 22% of the screen.
- **Portrait phones**: boards are larger (iPhone SE Snake board from 246 px to 343 px), smaller arrow pad, and the
  home screen uses compact rows so games are visible without scrolling.
- Swipe, drag and tap **anywhere around the board**, so your thumb doesn't hide the game (Prism still requires taps
  on the board).
- 44 px minimum touch targets in the header and footer; no double-tap zoom on buttons; hover effects only on devices
  that can hover; safe-area padding for notched phones in landscape.

### Added

- Sound toggle and full screen button in the HUD (full screen where the browser supports it).
- Keyboard shortcuts: **M** sound, **F** full screen, **R** restart (paused or game over).
- Screen stays awake while playing (Wake Lock API where available).
- Short vibrations on key moments on supporting phones, with a Settings toggle.
- Settings toggle for the on-screen arrow pad.
- The mouse cursor hides over paddle games while playing.

## [0.3.0] — 2026-12-04

### Added

- **Orbit Hop**, an original one-tap arcade game: launch from orbit to orbit, collect stars, and climb as planets
  spread out, spin faster and start to drift. Includes an aim guide for the first planets.
- **Prism**, an original daily light puzzle: flip mirrors so red, green and blue beams reach their targets, mixing
  colours on the way. Five puzzles a day (5×5 up to 7×7), generated from the date on-device, scored against par.
  Targets show a letter as well as a colour.
- `tapOnDown` input option for timing games (fires on touch-down instead of release).
- Shared `dailySeed()` helper for date-based content.

## [0.2.0] — 2026-12-04

### Added

- **Tile Fuse**, an original sliding-merge puzzle: a 5×5 board where matching tiles fuse into the next level.
  Swipe, on-screen arrow pad or arrow keys/WASD. Short slide and fuse animations, skipped with reduced motion.
- Canvas `roundRectPath()` helper with a fallback for older Safari.

## [0.1.0] — 2026-12-04

First public release.

### Added

- Mobile-first arcade home screen with a daily featured game, game grid and "Continue playing" list.
- **Snake**, **Brick Breaker** and **Pong vs. CPU**, each with touch and keyboard controls, pause/restart and local
  best scores.
- Shared game contract (`start`, `pause`, `resume`, `reset`, `resize`, `handleInput`, `dispose`) and a lazy-loaded
  game registry.
- Installable PWA: web manifest, original icons, install button / iOS guidance.
- Offline support: the app shell and all games are precached; versioned caches with an in-app *Reload* prompt for
  updates.
- Settings: sound, motion (follow system / reduced / full), controls help, and clearing local data.
- About page with controls, install guide, offline, privacy and accessibility notes.
- CI (lint, type-check, tests, build) and GitHub Pages deployment.
