// input.js
// Keeps track of which keys are held down and turns them into game controls.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  // Which keys do what. "code" names are the physical keys (works on any keyboard layout).
  var BINDINGS = {
    left: ["ArrowLeft", "KeyA"],
    right: ["ArrowRight", "KeyD"],
    jump: ["Space", "ArrowUp", "KeyW", "KeyZ"],
    down: ["ArrowDown", "KeyS"],
  };

  var held = {};

  function isGameKey(code) {
    for (var action in BINDINGS) if (BINDINGS[action].indexOf(code) >= 0) return true;
    return false;
  }

  function attach(target) {
    target.addEventListener("keydown", function (e) {
      if (e.target && /INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName) && e.code === "Space") return;
      held[e.code] = true;
      if (isGameKey(e.code)) e.preventDefault(); // stop arrows/space from scrolling the page
    });
    target.addEventListener("keyup", function (e) {
      held[e.code] = false;
    });
    // If the window loses focus, let go of everything so the player doesn't run forever.
    target.addEventListener("blur", function () {
      held = {};
    });
  }

  // The current controls, e.g. { left: true, right: false, jump: false, down: false }.
  function read() {
    var state = {};
    for (var action in BINDINGS) {
      state[action] = BINDINGS[action].some(function (code) {
        return !!held[code];
      });
    }
    return state;
  }

  Jumper.input = { BINDINGS: BINDINGS, attach: attach, read: read };
})();
