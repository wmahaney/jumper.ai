// config.js
// All the numbers that control how the game feels live here, in one place.
// Change a number, save, and refresh the browser to try it out.
//
// Units: distances are in pixels, times are in seconds,
// speeds are in pixels per second, accelerations in pixels per second per second.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

Jumper.config = {
  // Size of one block (tile) in pixels. Levels are a grid of these.
  TILE_SIZE: 32,

  // The game updates physics in fixed steps of this length (60 times per second).
  // Fixed steps make jumps the same height on every computer.
  FIXED_STEP: 1 / 60,

  // Size of the game screen in pixels (must match the canvas in index.html).
  VIEW_WIDTH: 960,
  VIEW_HEIGHT: 540,

  player: {
    width: 24, // hitbox width (a bit narrower than a tile so you fit through 1-tile gaps)
    height: 30, // hitbox height (a bit shorter than a tile so you fit under 1-tile ceilings)
    hearts: 2, // hits you can take per life (the last one kills you). Nothing refills them; dying does
    hurtTime: 1.5, // seconds of flashing after a hit, when nothing can hurt you
    bossBounceSafeTime: 0.7, // seconds nothing can hurt you after you bounce off a boss
  },

  physics: {
    gravity: 1750, // how fast you speed up when falling
    fallGravity: 0.78, // on the way DOWN gravity is multiplied by this (lower = slower, floatier fall)
    maxFallSpeed: 720, // falling speed never goes above this
    // "Floaty" jumps: near the top of a jump (while you hold the jump key) gravity is weaker,
    // so John Henry hangs in the air a little. Set hangGravity to 1 to switch this off.
    hangSpeed: 170, // "near the top" = moving up or down slower than this
    hangGravity: 0.5, // gravity is multiplied by this near the top

    runSpeed: 280, // top running speed when you start running
    // Keep running the same way and John Henry speeds up, from runSpeed to sprintSpeed.
    // The build-up carries on through jumps. Stopping on the ground, turning around or hitting a wall resets it.
    sprintSpeed: 420, // top speed once fully sped up
    sprintTime: 1.6, // seconds of running (jumps count too) to get from runSpeed to sprintSpeed
    groundAccel: 2400, // how quickly you reach top speed on the ground
    groundDecel: 2600, // how quickly you stop on the ground when you let go
    airAccel: 1600, // steering strength while in the air
    airDecel: 150, // how quickly you slow down in the air when you let go (low = a jump keeps its momentum)

    jumpSpeed: 640, // upward speed at the start of a jump (higher = taller jump)
    jumpCutMultiplier: 0.45, // let go of jump early and your upward speed is multiplied by this (short hops)
    coyoteTime: 0.15, // you can still jump this long after running off a ledge
    jumpBufferTime: 0.12, // pressing jump this long before landing still counts

    bounceSpeed: 900, // upward speed a bounce pad gives you
    bounceHeldSpeed: 1100, // ...and if you are holding jump when you land on it
    iceAccelMultiplier: 0.25, // on ice, acceleration is multiplied by this
    iceDecelMultiplier: 0.08, // on ice, stopping power is multiplied by this (so you slide)
  },
};
