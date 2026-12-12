// tiles.js
// The list of block types and object types, and what each one DOES in the game.
// What each one LOOKS like is in render.js, so you can change the art later
// without touching gameplay.
//
// Each block is stored in a level file as a single character, for example "#" for ground.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

Jumper.tiles = {
  EMPTY: ".",

  types: {
    ".": { name: "Empty" },
    "#": { name: "Ground", solid: true },
    B: { name: "Brick", solid: true },
    I: { name: "Ice", solid: true, slippery: true },
    J: { name: "Bounce pad", solid: true, bouncy: true },
    "-": { name: "One-way platform", oneWay: true }, // jump up through it, land on top, hold Down to drop
    "^": { name: "Spikes (up)", hazard: "spikeUp" }, // touching them sends you back to the last checkpoint
    v: { name: "Spikes (down)", hazard: "spikeDown" }, // hang from ceilings
    "<": { name: "Spikes (left)", hazard: "spikeLeft" }, // stick out of a wall, pointing left
    ">": { name: "Spikes (right)", hazard: "spikeRight" }, // stick out of a wall, pointing right
    F: { name: "Fire", hazard: "fire" }, // a pool of fire: fall in and you're toast
  },

  // Look up a tile type by its character. Unknown characters count as empty.
  get: function (ch) {
    return this.types[ch] || this.types["."];
  },
};

// Objects sit on top of the block grid at a tile position (their top-left tile).
//   w, h      = how many tiles the object covers (default 1 x 1)
//   hasDir    = the object points in a direction (up/down/left/right), set in the editor
//   hasPath   = the object moves between its tile and an end tile you drag out in the editor
//   obstacle  = listed in the editor's "Obstacles" section
// What obstacles DO in the game is in world.js.
Jumper.objectTypes = {
  spawn: { name: "Player start", unique: true }, // only one per level
  coin: { name: "Coin" },
  checkpoint: { name: "Checkpoint" },
  goal: { name: "Goal flag" },

  flamejet: { name: "Flame jet", obstacle: true, hasDir: true }, // shoots fire on a timer
  firebar: { name: "Fire bar", obstacle: true }, // a line of fireballs spinning around a block
  platform: { name: "Moving platform", obstacle: true, hasPath: true, w: 3 }, // rides back and forth
  crumble: { name: "Crumbling block", obstacle: true }, // falls away soon after you step on it
  crusher: { name: "Crusher", obstacle: true, w: 2, h: 2 }, // drops when you walk underneath
  enemy: { name: "Walker enemy", obstacle: true }, // walks back and forth; jump on it to defeat it
};

Jumper.DIRECTIONS = ["up", "right", "down", "left"];
