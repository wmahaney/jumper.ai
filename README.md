# Jumper: John Henry's Revenge

*The machines took the railroad. John Henry is taking it back.*

A 2D platformer starring John Henry, the steel-driving folk hero, against an army of little AI robots,
plus a level editor for making your own levels.
The graphics are simple placeholder shapes for now; they are all drawn in one file
([`js/render.js`](js/render.js)) so they are easy to replace with real art later.

## How to play (no installs needed)

1. Download this repository: on GitHub, click the green **Code** button, then **Download ZIP**.
   (Or, if you use git: `git clone https://github.com/wmahaney/jumper.ai.git`.)
2. Unzip it.
3. Double-click **`index.html`**. It opens in your web browser on the title menu.
   Choose **Play**, then pick one of **three save files**. A new file opens with the story
   (press Enter to skip ahead); a used file carries on from the next level you haven't beaten. **Choose level** to pick a level, **Level editor** to make levels,
   or **How to play** for the controls. Press **Esc** during a level to come back to the menu.

That's it. There is nothing to install and no build step. Any modern browser works
(Chrome, Edge, Firefox, Safari).

### Controls

| Action | Keys |
| --- | --- |
| Move | ← → or A D |
| Jump | Space, ↑, W or Z. Hold it for a higher, floatier jump, tap it for a short hop. Hold it when you land on a bounce pad to bounce higher |
| Drop through a one-way platform | Hold ↓ or S |
| Restart the level | R |
| Back to the title menu | Esc |
| Debug view (hitbox and physics numbers) | F3 or ` |

John Henry **speeds up the longer he keeps running** the same way (from a run to a sprint in about a second and a half). Jumping never costs him that speed: the build-up carries on in the air, and he falls a little slower than he rises.
Stopping, turning around or hitting a wall resets it. A sprinting jump goes much further than a running one.

### The worlds

The main game has **five worlds**, each with **three levels and a boss**, then **World 6: The Core**, which is
only a dark hallway and the final boss, **The Brain**. Beating The Brain unlocks a bonus world, **Heaven**:
three hard vertical climbs and one more boss, **SatAIn**. Worlds get harder as you go,
and each has its own background and block colours. Later worlds get more and more industrial.

Each world tells a little story through its backgrounds as you go.

| World | Levels | The story you see | What's new |
| --- | --- | --- | --- |
| 1: The Desert Line | 1-1 The Rail Yard, 1-2 Dust Devil Flats, 1-3 Water Tower Junction, 1-4 Boss: The Tech CEO | 1-1 is a quiet old rail yard; in 1-2 robot crews are building a new railroad and a freight train rolls by in the distance; in 1-3 there are cranes, two trains and crews everywhere. The robots here are dressed as a rail gang (striped caps, neckerchiefs, denim bibs) but are all machine underneath | The basics: gaps, robots, first spikes, crumbling bridges, a first moving platform, a first fire bar |
| 2: The Canyon Line | 2-1 Down the Line, 2-2 The Noon Freight, 2-3 The Midnight Express, 2-4 Boss: The Machine | Red rock canyon by day, then at night | 2-1: walk the tracks and climb onto platforms when a train comes (the horn warns you). 2-2 and 2-3: ride on top of a moving train, by day and by night. Fall between the cars and the wheels get you. New robots: spike throwers, hammer chuckers, and drones that hover over you and dive |
| 3: The Jungle | 3-1 Overgrown Line, 3-2 Timber Road, 3-3 Rusted Temple, 3-4 Boss: The Clear-Cutter | 3-1 is a lush jungle with flowers and butterflies; in 3-2 the loggers arrive (stumps, smoke, pylons); 3-3 is clear-cut: stumps, log piles, smog and a brown, polluted river. The robots here dress as lumberjacks | Falling trees ("TIMBER!"), buzz bits, hoppers, polluted water |
| 4: The Factory | 4-1 Smelter Floor, 4-2 Assembly Line, 4-3 Furnace Core, 4-4 Boss: The Machine King | Smokestacks and girders; 4-3 is a forge with crucibles pouring molten metal | 4-1: giant gears that kill in one touch, and lava fish leaping out of the molten metal. 4-2: halfway through, the power fails and the lights go out. 4-3: a floor of lava (falling in kills you outright). Ram bots charge when they see you |
| 5: Inside the Machine | 5-1 Chrome Gardens, 5-2 The Server Spires, 5-3 Paradise Gate, 5-4 Boss: The Network | Dark. Behind the AI's gleaming front, people sleep in glowing tanks, wired up to power the robots' cores. Each tank is labelled with the job the AI took and the year: artists and musicians first (5-1), then engineers, mathematicians and doctors (5-2), then everyone (5-3). No label is used twice. At the very start of 5-3 stands one tank smashed open from the inside: STEEL DRIVER, ESCAPED | Slippery chrome, turrets, a tall tower over spikes, and every trap at once |
| 6: The Core | 6-1 Boss: The Brain | A long, dark, empty hallway. Red lights pulse down it, one after another, toward whatever is at the end | Only the final boss |
| Bonus: Heaven (unlocked by beating The Brain) | H-1 Stairway of Clouds, H-2 The Pearly Works, H-3 Choir of Saws, H-4 Boss: SatAIn | Above the clouds: sunbeams, golden gates, marble. The robots here are devils, with horns. You are climbing to defend Humanity from SatAIn | Hard vertical climbs with no floor: miss a jump and you fall out of the sky |

Every level ends at an **End marker** and a data center for John Henry to smash. Passing the marker at any
height counts, and from that moment nothing can hurt him.
A boss guards something bigger: the world's **mainframe**, a black tower with a red eye. Beat the boss and John Henry smashes it.

**Rail spikes** (golden ones) are the collectible. They are laid out as a guide: an arc of them shows
where to jump a gap, and a line of them shows the way up. Each level has **one halfway marker** (a flag).

#### Hearts

John Henry has **2 hearts**. Getting hit by a robot, spikes, fire, a shot and so on takes one heart
(he flashes for a moment and can't be hit again until he stops); the **second hit kills him**.
Nothing refills hearts during a life, but dying refills them. Some things kill outright, hearts or not:
falling out of the level, getting squashed, lava, giant gears, an oncoming train, and falling off a moving train.

Bouncing off a boss makes John Henry safe for a moment (0.7 seconds), so he can get clear.

#### Bosses

Each boss fight starts with a **title card** naming the boss (press Enter or Space to skip it). It only plays
the first time you start that fight, not after you die.

| Boss | How the fight works |
| --- | --- |
| 1-4 The Tech CEO | Stands still on his pedestal while sweeper bots walk out and he launches drones. The platform beside him slides left and right, so wait for it to come close. Stomp him 3 times. A blinking "!" shows where each sweeper bot will come out, about a second before it does. Each stomp makes him put up a bubble shield for 3 seconds (a ring around it counts down, and it flickers just before it pops), throws you back and fires a burst of drones. You can bounce off the drones, and a drone that flies up into your feet gets stomped too |
| 2-4 The Machine | The steam drill from the John Henry legend, and a race like the old story. The screen is split: The Machine lays track along the top lane, and John Henry runs the bottom lane collecting rail spikes (1 point) and rail ties (5 points). Get 100 points before The Machine finishes its line (35 seconds); about 137 points are on offer. Run out of time and the race starts over (it counts as a death). It wears down as the race goes on (thicker smoke, sparks, shaking, bands snapping, loose plates, a bent stack), and the pieces that break off it are the scrap it drops into your lane, a little more often as it falls apart. Every attack is warned: scrap shows a "!" on the ceiling and a red target where it will land, drill drones show a "!" where they will come in and a crosshair before they dive, and rail spike drones show a "!" at the screen edge at the height they will fly. A crowd of people behind his lane cheers him on: they wave and bob, jump and throw their hats for each rail tie, and get louder as he nears the target. Win and John Henry smashes the mainframe at the end of his lane. The numbers are in `drill` in `BOSS_NUMBERS` (js/bosses.js) |
| 3-4 The Clear-Cutter | Drives around the edge of the arena throwing rolling logs, and stops on the floor to use its flamethrower. Buzz bits patrol the arena too, volleys of saw blades (one or two at a time, from both walls) fly across it about every 1.25 seconds (a blinking "!" shows where each one comes from), and it pops out a buzz drone about every 3 seconds, up to 4 at once, that swoops at you (it glows first). When the fuel runs out its drones fall out of the sky. It can't be hurt until its fuel runs out (60 seconds, counted from the moment you step into the arena): then stomp it |
| 4-4 The Machine King | Nothing stands in your way on the walk in. Phase 1: he rolls back and forth along the bottom of the arena while minions drop in and drones chase you. Every 3 seconds he stops, glows, a "!" blinks at his front, and he fires a missile out of his body. It turns gently after you for about a second, then flies straight. A blinking "!" with an arrow at the top of the arena shows where each minion will drop in, a second early. Touching him in phase 1 just shoves you away. Wreck 10 minions and phase 2 starts: he runs and hops around the arena. Stomp him 3 times. If you die, the fight starts again from phase 1 |
| 5-4 The Network | A tall tower. Phase 1: climb it while tentacles strike all the way across the tower, drones chase you, homing missiles hunt you and bursts of 3 bullets fly at you (both come out of the tower walls a few tiles above you, after a blinking "!"). Phase 2: step on all 4 switches while The Network flies around above them firing bursts of bolts at you (it glows first). Once you're up, the arena floor turns solid so you can't drop back down the tower. Phase 3: its core comes down and fires rings of energy orbs (with a gap to slip through) along with tentacles and drones. Stomp the core 3 times |
| 6-1 The Brain | First a long dark hallway. Then the door shuts behind you. Phase 1: The Brain floats in a glass tube, throwing a 3-armed spiral of orbs, bursts of 5 aimed bolts and now and then a homing missile; step on all 4 switches to break the tube. Phase 2: it flies around firing homing missiles and rings of orbs (with a gap to slip through) while drones cross the room; stomp it 3 times. Phase 3: it melts down, the far wall blows open, and you run for the exit with a wall of fire behind you and debris falling thick and fast. If you die during the escape you restart at the escape, not the whole fight |
| H-4 SatAIn | You can't stomp him. Glowing lights of **Humanity** appear on the platforms: collect one and the next appears. Every 3 you collect fire a laser at him; 9 in all beat him. He throws bionic pitchforks (1 at a time, then 2, then 3) and breathes a long flame along one row. After each laser he gets faster |

Any boss that shoots **glows** for a moment before it fires, so watch for the glow.

The numbers for each fight are in `BOSS_NUMBERS` in [`js/bosses.js`](js/bosses.js) (and `FINAL_NUMBERS` in [`js/finalbosses.js`](js/finalbosses.js) for The Brain and SatAIn), and each boss's drawing
is in [`js/render.js`](js/render.js) (`drawTechCeo`, `drawSteamDrill`, ...), so they're easy to tune or redraw.

**Choose level** on the title menu (or the **Level** menu at the top of the page) lets you play any level
for free (not saved). Pick a world, then a level. Under **Extras and test levels** you'll also find:

- **Flat test level**: an empty, flat floor for trying out the physics.
- **Block sampler**: one of every basic block type.
- **Hazard course**: every hazard and obstacle in a row, with halfway markers along the way.
- **Bonus levels**: Midnight Mine (an old mine full of crushers and fire bars), Red Rock Pass and The Long Trestle
  (the first versions of World 2), and The Canopy Climb (straight up a giant jungle tree).

### Save files

There are three save files. Each one remembers which levels of the main game you've beaten and
your total death count, and the file menu shows where you're up to (for example "World 2-3").
**Play** always takes you to the next level you haven't beaten, in order: 1-1, 1-2, 1-3, the World 1 boss, then 2-1, and so on. Use **Erase a file** on the file menu to clear one (pick it twice to confirm).
Levels picked from **Choose level** are free play and aren't saved.
Save files live in your browser, so clearing the browser's site data erases them.

### Finishing a level

Pass the **End marker** and John Henry walks up to the AI's **data center**, winds up, and smashes it
with one hard, fast swing of his sledgehammer. In the main game, press **Enter** to go on to the next level.

### Dying

There are no lives (but see **Hearts** above). When you die, you burst into pieces and reappear at the halfway marker
if you touched it (or the start). The **Deaths** counter at the top counts every death, and your
total is shown when you finish the level. Obstacles and enemies reset each time you reappear.

## How to make a level

1. Double-click **`editor.html`** (or click **Level editor** in the game).
2. Click a block or object on the left, then click or drag on the grid to place it.
   Right-click (or drag with the right button) to erase.
3. Pick the level's **Look** (which world's background and block colours it uses) under **Level** on the left.
   Tick **On a moving train** to make the scenery rush past, like 2-3: brick blocks become train cars with wheels,
   and gaps between them are deadly drops onto the tracks.
4. Click **▶ Play test** at the top to try your level in a new tab.
5. Click **Save level file (.json)** to download your level.
6. To play a saved level later: in the game, click **Open level file…** and pick the `.json` file.
   In the editor, click **Load level file (.json)…** to keep editing it.

Your work in the editor is also kept automatically in the browser, so closing the tab won't lose it.

Editor shortcuts: number keys **1–9** pick from the palette, **E** picks the eraser,
**Ctrl+Z** undo, **Ctrl+Y** redo, **Ctrl+S** save.
Use **W / H** and **Resize** to change the level size (the bottom-left corner stays put).

### Blocks and objects

| Block | What it does |
| --- | --- |
| Ground | Solid. Stand on it, bump into it |
| Brick | Solid (same as ground, different look) |
| Ice | Solid and slippery: you speed up slowly and slide when you let go |
| Bounce pad | Solid. Land on it to be launched high into the air |
| One-way platform | Jump up through it from below, land on top, hold ↓ to drop down |
| Spikes (up, down, left, right) | Deadly on their pointy side. Up spikes sit on floors, down spikes hang from ceilings, left/right spikes stick out of walls |
| Fire | A pool of fire. Touching it costs a heart |
| Lava | Molten metal. Falling in kills you outright, hearts or not |
| Polluted water | Brown, oily runoff. Touching it costs a heart |

| Object | What it does |
| --- | --- |
| Boss | 2 x 2. The world's boss (which one depends on the level's **Look**). Put a Mainframe (or a Data center) in the same arena: beating the boss finishes the level |
| Player start | Where you begin. Only one per level; placing another moves it |
| Rail spike | The collectible. Lay them out as a trail that shows the way. The counter is at the top left |
| Halfway marker | Touch it and you respawn here instead of at the start. The built-in levels have one each |
| End marker | Touch it to finish the level |
| Data center | 3 wide, 4 tall. Put it after the end marker: John Henry smashes it when you finish |
| Mainframe | 5 wide, 7 tall. The bigger target for a boss arena |
| Broken tank | 2 wide, 3 tall. Scenery: the tank the Steel Driver broke out of |

| Obstacle | What it does |
| --- | --- |
| Flame jet | A metal nozzle (you can stand on it) that shoots fire 3 blocks in one direction: a short warning puff, then a big flame, then off. Press **R** in the editor to turn it before placing, or click a placed one to turn it |
| Fire bar | A block with a line of 7 fireballs spinning around it. You can stand on the block itself |
| Moving platform | 3 blocks wide. Rides back and forth between two points and carries you along. In the editor, click where it starts and drag to where it should go (a dotted line shows the path) |
| Crumbling block | Solid until you stand on it. It shakes, falls away, and comes back a few seconds later |
| Crusher | A heavy 2x2 block. When you walk underneath, it shakes, slams down, waits, and slowly rises |
| Sweeper bot | A little robot with a spinning brush. Rolls back and forth, turning at walls and ledges. Jump on its head to defeat it; touching it any other way kills you |
| GPU thrower | A robot that lobs graphics cards at you in an arc when you're in range. Stomp it |
| Spike thrower | Throws rail spikes fast and flat, in a shallow arc: jump them. Stomp it |
| Hammer chucker | Lobs hammers high in an arc so they come down where you're standing: keep moving. Stomp it |
| Sky drone | Sleeps until you come near, then hovers over you and dives. Stomp it, or bounce off it |
| Lava fish | Leaps out of lava or water in a tall arc, again and again. Time your jump; you can stomp it at the top |
| Hopper | A robot on a spring: it bounces toward you in big hops. Stomp it |
| Ram bot | Paces slowly until it sees you on its level, flashes, then charges fast. Jump it or stomp it |
| Rail spike drone | A giant railroad spike with a rotor and a thruster. A "!" blinks at the edge of the screen at its height, then it flies straight across. Jump over it or stomp it |
| Turret | Bolted to the floor. Glows, then fires a straight bolt the way it faces (press **R** to turn it). Stomp it |
| Stomper | A heavy robot that jumps and slams down, sending a shockwave along the floor both ways: jump over the waves. Stomp it |
| Buzz bit | A small drone with a spinning saw blade underneath. Flies back and forth along a path (drag it out like a moving platform's). The blade hurts; land on the drone on top to knock it down |
| Falling tree | A half-cut tree. When you get close it shakes ("TIMBER!") and topples over in its direction (press **R** to choose left or right). Getting hit costs a heart. Once it's down it's a log you can stand on |
| Gear | A huge 2x2 spinning cog. One touch kills you, hearts or not. Give it a path and it rolls back and forth |
| Lights out / Lights on | Invisible markers. Past a Lights out, the lights flicker and go out: you only see a small circle around John Henry (robots' eyes and fire still glow). Past a Lights on, they come back |
| Oncoming train | Put it on a track. When you reach it a horn sounds and a train roars in from the right: get up onto a platform before it arrives. Getting hit kills you outright |
| Switch | Step on it to turn it on (used in The Network's fight) |
| Servitor | A taller robot. Jump on it to stun it (it folds into a cube). Touch the cube to kick it: it slides along, wrecking every robot it hits (drones, buzz bits and all). A sliding servitor can hurt you too, so jump on it to stop it. Leave it alone and it reboots after 4 seconds |

Getting squashed between a crusher (or a moving block) and a wall also kills you.
Falling off the bottom of the level also sends you back to the start or last checkpoint.
The left and right edges of the level are invisible walls.

### Adding a level to the built-in list (optional)

1. In the editor, click **Export for game folder (.js)**.
2. Move the downloaded `.js` file into the `levels/` folder.
3. Open `index.html` and `editor.html` in a text editor. Near the bottom, next to the other
   `levels/...` lines, add a line like:
   `<script src="levels/my-level.js"></script>`
4. Refresh the browser. Your level is now in the **Level** menu, under **Extras and test levels**.
5. To make it part of the main game, add its name to `WORLDS` in [`js/save.js`](js/save.js).

## How the code is organised

| File | What it does |
| --- | --- |
| `js/config.js` | All the numbers that control the feel: gravity, jump height, run speed, and so on. Change these to tune the physics |
| `js/tiles.js` | The list of block and object types and what each one does |
| `js/level.js` | Loading, checking and saving level files |
| `js/physics.js` | The physics engine: movement, gravity, jumping, and collision with blocks |
| `js/render.js` | All drawing, including John Henry (`drawJohnHenry`), the robots (`drawEnemyBody`, and `drawLumberBot` for World 3), the bosses and every world's background (`THEME_STYLES`). Swap the placeholder shapes for real art here |
| `js/title.js` | The title menu, save file menu and story screen |
| `js/save.js` | The three save files, and the worlds and their levels in order (`WORLDS`), including the locked bonus world |
| `js/input.js` | Keyboard controls |
| `js/world.js` | The simple obstacles (flame jets, fire bars, moving platforms, crumbling blocks, crushers): how each one moves and when it hurts. Their timing and speed numbers are at the top. Also hearts and the shared "one step of play" (`playStep`) |
| `js/enemies/` | The regular enemies, one file each: `sweeper.js` (sweeper bot), `servitor.js`, `throwers.js` (GPU thrower, spike thrower, hammer chucker), `stomper.js`, `buzzbit.js`, `drone.js` (drones and sky drones), `lavafish.js`, `hopper.js`, `rambot.js`, `turret.js` and `spikedrone.js` (rail spike drone). `shared.js` has what they share: the things they throw ("shots") and their numbers (`NUMBERS`). A new enemy goes here as a new file, with a script line in `index.html` and `editor.html` |
| `js/hazards.js` | The bigger hazards of the later worlds: oncoming trains, falling trees, gears and the lights going out |
| `js/bosses.js` | The five boss fights and their helpers (drones, tentacles, switches). The numbers are in `BOSS_NUMBERS` at the top |
| `js/finalbosses.js` | The Brain and SatAIn. The numbers are in `FINAL_NUMBERS` at the top |
| `js/game.js` | The game loop, camera, rail spikes, halfway markers, goal, and death and respawn |
| `js/editor.js` | The level editor |
| `levels/` | Built-in levels. The main game's are named after their world, e.g. `w2-3-midnight-express.js` |
| `tests/` | Automated checks for the physics engine, the bosses, and that every level can be beaten |
| `tools/` | The level-solving robot (`solve-levels.js`, see below), and `levelgen/`, the script the built-in levels are written in (`node tools/levelgen/build.js` rebuilds `levels/`) |

### The level file format

A level is a JSON file. `tiles` is one line of text per row of the level, top row first,
and each character is one block:

| Character | Block |
| --- | --- |
| `.` | Empty |
| `#` | Ground |
| `B` | Brick |
| `I` | Ice |
| `J` | Bounce pad |
| `-` | One-way platform |
| `^` `v` `<` `>` | Spikes pointing up, down, left, right |
| `F` | Fire |

`theme` is the level's look: `classic`, `desert`, `canyon`, `jungle`, `factory`, `machine`, `core` or `heaven` (the editor's **Look** list has them all).
`train` is `true` for a level on top of a moving train.
`objects` lists the objects with their tile position: `x` counts from the left, `y` counts
from the top, and both start at 0. A flame jet also has `"dir"` (`"up"`, `"down"`, `"left"`
or `"right"`), and a moving platform has `"toX"` and `"toY"`, the tile it travels to. See [`levels/test-level.js`](levels/test-level.js) for an example.

### Running the automated tests (optional)

This needs [Node.js](https://nodejs.org) (version 22 or newer). In a terminal, inside this folder, run:

```
npm test
```

You should see `# fail 0` at the end.

### Checking that levels can be beaten (optional)

There is a robot player that tries to beat every level of the main game, using the game's own physics.
It tries short bursts of random button presses, remembers the furthest-along spot it has reached in each
part of the level, and keeps exploring from there. When it reaches the end marker (or beats the boss),
it saves its winning button presses in `tests/solutions/`. `npm test` replays those button presses and
fails if they no longer win.

So, **after you change a level of the main game**, run:

```
npm run solve -- 2-3
```

(use the level's number, or leave it off to do every level; it can take a few minutes). It prints
`solved` for each level it beats. If it prints `FAILED`, it says how far it got: look there for a jump
that's too high or too long. John Henry can jump about 3.5 blocks up and 5 blocks across at full speed.

The robot only counts a win where John Henry **never gets hit**, so every level can be beaten without
losing a heart. It works through a level in stages (checkpoints, or the steps of a boss fight), and if a
stage turns out to be a dead end it goes back one. For a hard level, give it more tries:
`npm run solve -- 5-4 --tries 3000000`. To test from the middle of a level, add `--start 96,14`
(a tile position; the result isn't saved).

The main game's levels are generated from short scripts in [`tools/levelgen/`](tools/levelgen/README.md).
