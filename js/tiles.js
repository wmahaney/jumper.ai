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
  goal: { name: "End marker" }, // touch it to finish the level (and smash the data center, if there is one)
  datacenter: { name: "Data center", w: 3, h: 4 }, // the AI's data center: John Henry smashes it at the end

  flamejet: { name: "Flame jet", obstacle: true, hasDir: true }, // shoots fire on a timer
  firebar: { name: "Fire bar", obstacle: true }, // a line of fireballs spinning around a block
  platform: { name: "Moving platform", obstacle: true, hasPath: true, w: 3 }, // rides back and forth
  crumble: { name: "Crumbling block", obstacle: true }, // falls away soon after you step on it
  crusher: { name: "Crusher", obstacle: true, w: 2, h: 2 }, // drops when you walk underneath
  enemy: { name: "Sweeper bot", obstacle: true }, // rolls back and forth; jump on it to defeat it
  servitor: { name: "Servitor", obstacle: true }, // stomp to stun it, then kick it into other robots
  boss: { name: "Boss", obstacle: true, w: 2, h: 2 }, // the world's boss: which one depends on the level's theme
};

// The look of a level: its background and block colours (drawn in render.js).
// Each world of the main game has its own theme; the boss in a level also depends on it (world.js).
Jumper.THEMES = ["classic", "desert", "canyon", "jungle", "factory", "machine"];
Jumper.THEME_NAMES = {
  classic: "Classic (blue sky)",
  desert: "World 1: Desert rail line",
  canyon: "World 2: Canyon at night",
  jungle: "World 3: Jungle",
  factory: "World 4: Factory",
  machine: "World 5: Machine world",
};

Jumper.DIRECTIONS = ["up", "right", "down", "left"];
