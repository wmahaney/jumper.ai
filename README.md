# jumper.ai

A basic 2D platformer, plus a level editor for making your own levels.
The graphics are simple placeholder shapes for now; they are all drawn in one file
([`js/render.js`](js/render.js)) so they are easy to replace with real art later.

## How to play (no installs needed)

1. Download this repository: on GitHub, click the green **Code** button, then **Download ZIP**.
   (Or, if you use git: `git clone https://github.com/wmahaney/jumper.ai.git`.)
2. Unzip it.
3. Double-click **`index.html`**. It opens in your web browser and the game starts.

That's it. There is nothing to install and no build step. Any modern browser works
(Chrome, Edge, Firefox, Safari).

### Controls

| Action | Keys |
| --- | --- |
| Move | ← → or A D |
| Jump | Space, ↑, W or Z. Hold it for a higher jump, tap it for a short hop |
| Drop through a one-way platform | Hold ↓ or S |
| Restart the level | R |
| Debug view (hitbox and physics numbers) | F3 or ` |

Use the **Level** menu at the top to switch between levels:

- **Flat test level**: an empty, flat floor for trying out the physics.
- **Block sampler**: one of every block type and object.

## How to make a level

1. Double-click **`editor.html`** (or click **Level editor** in the game).
2. Click a block or object on the left, then click or drag on the grid to place it.
   Right-click (or drag with the right button) to erase.
3. Click **▶ Play test** at the top to try your level in a new tab.
4. Click **Save level file (.json)** to download your level.
5. To play a saved level later: in the game, click **Open level file…** and pick the `.json` file.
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
| Spikes | Touch them and you go back to the start (or the last checkpoint) |

| Object | What it does |
| --- | --- |
| Player start | Where you begin. Only one per level; placing another moves it |
| Coin | Collect them. The counter is at the top left |
| Checkpoint | Touch it and you respawn here instead of at the start |
| Goal flag | Touch it to finish the level |

Falling off the bottom of the level also sends you back to the start or last checkpoint.
The left and right edges of the level are invisible walls.

### Adding a level to the built-in list (optional)

1. In the editor, click **Export for game folder (.js)**.
2. Move the downloaded `.js` file into the `levels/` folder.
3. Open `index.html` and `editor.html` in a text editor. Near the bottom, next to the other
   `levels/...` lines, add a line like:
   `<script src="levels/my-level.js"></script>`
4. Refresh the browser. Your level is now in the **Level** menu.

## How the code is organised

| File | What it does |
| --- | --- |
| `js/config.js` | All the numbers that control the feel: gravity, jump height, run speed, and so on. Change these to tune the physics |
| `js/tiles.js` | The list of block and object types and what each one does |
| `js/level.js` | Loading, checking and saving level files |
| `js/physics.js` | The physics engine: movement, gravity, jumping, and collision with blocks |
| `js/render.js` | All drawing. Swap the placeholder shapes for real art here |
| `js/input.js` | Keyboard controls |
| `js/game.js` | The game loop, camera, coins, checkpoints and goal |
| `js/editor.js` | The level editor |
| `levels/` | Built-in levels |
| `tests/` | Automated checks for the physics engine |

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
| `^` | Spikes |

`objects` lists the objects with their tile position: `x` counts from the left, `y` counts
from the top, and both start at 0. See [`levels/test-level.js`](levels/test-level.js) for an example.

### Running the automated tests (optional)

This needs [Node.js](https://nodejs.org) (version 22 or newer). In a terminal, inside this folder, run:

```
npm test
```

You should see `# pass 17` and `# fail 0` at the end.
