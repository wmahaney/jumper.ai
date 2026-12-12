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
  },

  physics: {
    gravity: 2000, // how fast you speed up when falling
    maxFallSpeed: 900, // falling speed never goes above this

    runSpeed: 260, // top running speed
    groundAccel: 2400, // how quickly you reach top speed on the ground
    groundDecel: 2600, // how quickly you stop on the ground when you let go
    airAccel: 1600, // steering strength while in the air
    airDecel: 500, // how quickly you slow down in the air when you let go

    jumpSpeed: 680, // upward speed at the start of a jump (higher = taller jump)
    jumpCutMultiplier: 0.45, // let go of jump early and your upward speed is multiplied by this (short hops)
    coyoteTime: 0.1, // you can still jump this long after running off a ledge
    jumpBufferTime: 0.12, // pressing jump this long before landing still counts

    bounceSpeed: 1000, // upward speed a bounce pad gives you
    iceAccelMultiplier: 0.25, // on ice, acceleration is multiplied by this
    iceDecelMultiplier: 0.08, // on ice, stopping power is multiplied by this (so you slide)
  },
};
