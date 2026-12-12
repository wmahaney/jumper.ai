// save.js
// Three save files, kept in the browser (localStorage), so you can come back to your game later.
//
// Each file remembers:
//   - which levels of the main game you have finished
//   - your total death count
// Clearing your browser's site data also clears the save files.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var KEY = "jumper.saveFiles";
  var SLOTS = 3;

  // The main game, in order. "Play" goes through these by name.
  var CAMPAIGN = ["Level 1: The Rail Yard", "Hazard course"];

  function readAll() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(data) && data.length === SLOTS) return data;
    } catch (err) {
      // no saves yet, or storage is blocked
    }
    var empty = [];
    for (var i = 0; i < SLOTS; i++) empty.push(null);
    return empty;
  }

  function writeAll(all) {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (err) {
      // storage blocked: the game still works, it just won't remember
    }
  }

  // The save in slot i (0, 1 or 2), or null if it is empty.
  function get(i) {
    return readAll()[i];
  }

  function create(i) {
    var all = readAll();
    all[i] = { completed: [], deaths: 0 };
    writeAll(all);
    return all[i];
  }

  function update(i, changes) {
    var all = readAll();
    if (!all[i]) return;
    for (var k in changes) all[i][k] = changes[k];
    writeAll(all);
  }

  function erase(i) {
    var all = readAll();
    all[i] = null;
    writeAll(all);
  }

  // Index (into CAMPAIGN) of the first level this save hasn't finished, or -1 if it finished them all.
  function nextLevel(save) {
    for (var i = 0; i < CAMPAIGN.length; i++) {
      if (save.completed.indexOf(CAMPAIGN[i]) < 0) return i;
    }
    return -1;
  }

  // Short text for the file select menu, e.g. "File 1 - Level 2 - 14 deaths".
  function describe(i) {
    var save = get(i);
    if (!save) return "File " + (i + 1) + "  -  New game";
    var next = nextLevel(save);
    var where = next < 0 ? "All levels done!" : "Level " + (next + 1) + " of " + CAMPAIGN.length;
    return "File " + (i + 1) + "  -  " + where + "  -  " + save.deaths + (save.deaths === 1 ? " death" : " deaths");
  }

  Jumper.save = {
    SLOTS: SLOTS,
    CAMPAIGN: CAMPAIGN,
    get: get,
    create: create,
    update: update,
    erase: erase,
    nextLevel: nextLevel,
    describe: describe,
  };
})();
