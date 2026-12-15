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
    L: { name: "Lava", hazard: "lava" }, // molten metal: falling in kills you outright, hearts or not
    W: { name: "Polluted water", hazard: "sludge" }, // brown, oily runoff from the logging camps: it hurts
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
  coin: { name: "Rail spike" }, // the collectible. Lay them as a trail to show the player the way
  checkpoint: { name: "Halfway marker" }, // die after touching it and you restart here. One per level
  goal: { name: "End marker" }, // touch it to finish the level (and smash the data center, if there is one)
  datacenter: { name: "Data center", w: 3, h: 4 }, // the AI's data center: John Henry smashes it at the end

  mainframe: { name: "Mainframe (boss levels)", w: 5, h: 7 }, // the bigger target John Henry smashes after beating a boss
  pod: { name: "Steel Driver's pod", w: 2, h: 3 }, // scenery: the broken tank John Henry escaped from
  flamejet: { name: "Flame jet", obstacle: true, hasDir: true }, // shoots fire on a timer
  firebar: { name: "Fire bar", obstacle: true }, // a line of fireballs spinning around a block
  platform: { name: "Moving platform", obstacle: true, hasPath: true, w: 3 }, // rides back and forth
  crumble: { name: "Crumbling block", obstacle: true }, // falls away soon after you step on it
  crusher: { name: "Crusher", obstacle: true, w: 2, h: 2 }, // drops when you walk underneath
  enemy: { name: "Sweeper bot", obstacle: true }, // rolls back and forth; jump on it to defeat it
  servitor: { name: "Servitor", obstacle: true }, // stomp to stun it, then kick it into other robots
  gputhrower: { name: "GPU thrower", obstacle: true }, // lobs graphics cards at you in an arc; stomp it
  spikethrower: { name: "Spike thrower", obstacle: true }, // throws rail spikes fast and flat; stomp it
  hammerthrower: { name: "Hammer chucker", obstacle: true }, // lobs hammers high in an arc at where you stand; stomp it
  stomper: { name: "Stomper", obstacle: true }, // jumps and slams down, sending shockwaves along the floor; stomp it
  buzzbit: { name: "Buzz bit", obstacle: true, hasPath: true }, // a drone with a saw blade, flies along its path; stomp the drone on top
  skydrone: { name: "Drone", obstacle: true }, // hovers over you, then dives. Bounce on it for a big jump
  lavafish: { name: "Lava fish", obstacle: true }, // put it on a lava block: it leaps straight up every few seconds
  hopper: { name: "Hopper", obstacle: true }, // springs toward you in hops; stomp it
  rambot: { name: "Ram bot", obstacle: true }, // charges when it sees you; jump it or stomp it
  spikedrone: { name: "Rail spike drone", obstacle: true }, // flies straight right to left at its height after a "!" at the screen edge; stomp it
  turret: { name: "Turret", obstacle: true, hasDir: true }, // fires bolts the way it points; glows before each shot
  fallingtree: { name: "Falling tree", obstacle: true, hasDir: true }, // topples left or right when you get close; then it's a log
  gear: { name: "Gear", obstacle: true, hasPath: true, w: 2, h: 2 }, // a huge spinning cog: touching it kills outright. Can move along a path
  lightsout: { name: "Lights out", obstacle: true }, // past this column the lights go out (only a little light around John Henry)
  lightson: { name: "Lights on", obstacle: true }, // past this column the lights come back on
  boss: { name: "Boss", obstacle: true, w: 2, h: 2 }, // the world's boss: which one depends on the level's theme
  racespike: { name: "Race rail spike (1 point)", obstacle: true }, // The Machine's race: worth points, comes back if the race restarts
  racetie: { name: "Race rail tie (5 points)", obstacle: true },
  switch: { name: "Switch", obstacle: true }, // step on it to turn it on (The Network's boss fight)
  train: { name: "Oncoming train", obstacle: true }, // when you reach it, a train comes down this track from the right: get up high!
};

// The look of a level: its background and block colours (drawn in render.js).
// Each world of the main game has its own theme; the boss in a level also depends on it (world.js).
Jumper.THEMES = ["classic", "desert", "desertwork", "desertbusy", "canyonday", "canyon", "jungle", "junglecut", "junglecleared", "factory", "forge", "machine", "machinedeep", "machinecore", "core", "heaven", "heavengate"];
Jumper.THEME_NAMES = {
  classic: "Classic (blue sky)",
  desert: "World 1: Desert rail yard",
  desertwork: "World 1: Desert (railroad being built)",
  desertbusy: "World 1: Desert (busy building site)",
  canyonday: "World 2: Canyon by day",
  canyon: "World 2: Canyon at night",
  jungle: "World 3: Jungle",
  junglecut: "World 3: Jungle (logging)",
  junglecleared: "World 3: Jungle (cleared)",
  factory: "World 4: Factory",
  forge: "World 4: Forge (lava)",
  machine: "World 5: Machine world",
  machinedeep: "World 5: Machine world (deeper)",
  machinecore: "World 5: Machine core",
  core: "World 6: The Core (The Brain)",
  heaven: "Bonus world: Heaven",
  heavengate: "Bonus world: Heaven (SatAIn's arena)",
};

Jumper.DIRECTIONS = ["up", "right", "down", "left"];
