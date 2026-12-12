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
| Jump | Space, ↑, W or Z. Hold it for a higher jump, tap it for a short hop |
| Drop through a one-way platform | Hold ↓ or S |
| Restart the level | R |
| Back to the title menu | Esc |
| Debug view (hitbox and physics numbers) | F3 or ` |

### The five worlds

The main game has **five worlds**, each with **three levels and a boss**. They get harder as you go,
and each world has its own background and block colours. Later worlds get more and more industrial.

| World | Look | Levels | What's new |
| --- | --- | --- | --- |
| 1: The Desert Line | Desert sunset and railroad | 1-1 The Rail Yard, 1-2 Dust Devil Flats, 1-3 Water Tower Junction, 1-4 Boss: The Tech CEO | The basics: gaps, robots, first spikes, crumbling bridges, a first moving platform |
| 2: Canyon by Night | Red rock under the moon, a trestle bridge | 2-1 Red Rock Pass, 2-2 The Long Trestle, 2-3 The Midnight Express, 2-4 Boss: The Machine | Cliffs, narrow bridges over a bottomless canyon, and a level on top of a speeding train |
| 3: The Jungle | Vines, mossy ruins, rusty pylons | 3-1 Overgrown Line, 3-2 The Canopy Climb, 3-3 Rusted Temple, 3-4 Boss: The Clear-Cutter | Bounce pads, a tall climbing level, spikes on every wall |
| 4: The Factory | Smokestacks, girders, molten metal | 4-1 Smelter Floor, 4-2 Assembly Line, 4-3 Furnace Core, 4-4 Boss: The Machine King | Fire floors, rows of crushers, oil slicks, moving platforms over fire |
| 5: Machine Paradise | The AI's gleaming white-and-cyan city | 5-1 Chrome Gardens, 5-2 The Server Spires, 5-3 Paradise Gate, 5-4 Boss: The Network | Slippery chrome, a tall tower over spikes, and every trap at once |

Every level ends at an **End marker** and a data center for John Henry to smash.
In a boss level, the boss guards the data center: beat it and John Henry smashes the data center.

**Bosses** are placeholders for now and all share one pattern: the boss patrols toward you
(from World 2 on it also fires bolts along the floor: jump over them), stops and shakes, then
charges across the arena. When it rams the wall it gets dizzy: **jump on its head**. Each stomp takes
one bar off its health bar, and it flashes for a moment after each hit. Touching it any other way kills you.
Bosses get tougher each world (more health, faster charges, more bolts). The numbers are in `BOSSES`
in [`js/world.js`](js/world.js), and the drawing is `drawBoss` in [`js/render.js`](js/render.js),
so each boss can be given its own look and moves later.

**Choose level** on the title menu (or the **Level** menu at the top of the page) lets you play any level
for free (not saved). Pick a world, then a level. Under **Extras and test levels** you'll also find:

- **Flat test level**: an empty, flat floor for trying out the physics.
- **Block sampler**: one of every basic block type.
- **Hazard course**: every hazard and obstacle in a row, with checkpoints along the way.
- **Bonus: Midnight Mine**: an extra canyon level in an old mine, full of crushers and fire bars.

### Save files

There are three save files. Each one remembers which levels of the main game you've beaten and
your total death count, and the file menu shows where you're up to (for example "World 2-3").
**Play** always takes you to the next level you haven't beaten, in order: 1-1, 1-2, 1-3, the World 1 boss, then 2-1, and so on. Use **Erase a file** on the file menu to clear one (pick it twice to confirm).
Levels picked from **Choose level** are free play and aren't saved.
Save files live in your browser, so clearing the browser's site data erases them.

### Finishing a level

Touch the **End marker** and John Henry walks up to the AI's **data center**, swings his hammer,
and smashes it. In the main game, press **Enter** to go on to the next level.

### Dying

There are no lives. When you die, you burst into pieces and reappear at the last checkpoint
you touched (or the start). The **Deaths** counter at the top counts every death, and your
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
| Fire | A pool of fire. Fall in and you die |

| Object | What it does |
| --- | --- |
| Boss | 2 x 2. The world's boss (which one depends on the level's **Look**). Put a Data center in the same arena: beating the boss finishes the level |
| Player start | Where you begin. Only one per level; placing another moves it |
| Coin | Collect them. The counter is at the top left |
| Checkpoint | Touch it and you respawn here instead of at the start |
| End marker | Touch it to finish the level |
| Data center | 3 wide, 4 tall. Put it after the end marker: John Henry smashes it when you finish |

| Obstacle | What it does |
| --- | --- |
| Flame jet | A metal nozzle (you can stand on it) that shoots fire 3 blocks in one direction: a short warning puff, then a big flame, then off. Press **R** in the editor to turn it before placing, or click a placed one to turn it |
| Fire bar | A block with a line of fireballs spinning around it |
| Moving platform | 3 blocks wide. Rides back and forth between two points and carries you along. In the editor, click where it starts and drag to where it should go (a dotted line shows the path) |
| Crumbling block | Solid until you stand on it. It shakes, falls away, and comes back a few seconds later |
| Crusher | A heavy 2x2 block. When you walk underneath, it shakes, slams down, waits, and slowly rises |
| Sweeper bot | A little robot with a spinning brush. Rolls back and forth, turning at walls and ledges. Jump on its head to defeat it; touching it any other way kills you |
| Servitor | A taller robot. Jump on it to stun it (it folds into a cube). Touch the cube to kick it: it slides along, wrecking every robot it hits. A sliding servitor can hurt you too, so jump on it to stop it. Leave it alone and it reboots after 4 seconds |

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
| `js/render.js` | All drawing, including John Henry (`drawJohnHenry`) and the robots (`drawEnemyBody`). Swap the placeholder shapes for real art here |
| `js/title.js` | The title menu, save file menu and story screen |
| `js/save.js` | The three save files, and the five worlds and their levels in order (`WORLDS`) |
| `js/input.js` | Keyboard controls |
| `js/world.js` | The obstacles and enemies: how each one moves and when it hurts. Their timing and speed numbers are at the top |
| `js/game.js` | The game loop, camera, coins, checkpoints, goal, and death and respawn |
| `js/editor.js` | The level editor |
| `levels/` | Built-in levels. The main game's are named after their world, e.g. `w2-3-midnight-mine.js` |
| `tests/` | Automated checks for the physics engine, the bosses, and that every level can be beaten |
| `tools/` | The level-solving robot (`solve-levels.js`, see below) |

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

`theme` is the level's look: `classic`, `desert`, `canyon`, `jungle`, `factory` or `machine`.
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
