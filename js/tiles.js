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
    "^": { name: "Spikes", hazard: true }, // touching them sends you back to the last checkpoint
  },

  // Look up a tile type by its character. Unknown characters count as empty.
  get: function (ch) {
    return this.types[ch] || this.types["."];
  },
};

// Objects sit on top of the block grid at a tile position.
Jumper.objectTypes = {
  spawn: { name: "Player start", unique: true }, // only one per level
  coin: { name: "Coin" },
  checkpoint: { name: "Checkpoint" },
  goal: { name: "Goal flag" },
};
