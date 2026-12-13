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

  // The main game: five worlds of three levels and a boss, then The Brain, then the bonus world, in order.
  // "Play" goes through them by level name, so each name here must match a level in levels/.
  var WORLDS = [
    {
      name: "World 1: The Desert Line",
      levels: ["1-1: The Rail Yard", "1-2: Dust Devil Flats", "1-3: Water Tower Junction", "1-4: Boss - The Tech CEO"],
    },
    {
      name: "World 2: The Canyon Line",
      levels: ["2-1: Down the Line", "2-2: The Noon Freight", "2-3: The Midnight Express", "2-4: Boss - The Machine"],
    },
    {
      name: "World 3: The Jungle",
      levels: ["3-1: Overgrown Line", "3-2: Timber Road", "3-3: Rusted Temple", "3-4: Boss - The Clear-Cutter"],
    },
    {
      name: "World 4: The Factory",
      levels: ["4-1: Smelter Floor", "4-2: Assembly Line", "4-3: Furnace Core", "4-4: Boss - The Machine King"],
    },
    {
      name: "World 5: Machine Paradise",
      levels: ["5-1: Chrome Gardens", "5-2: The Server Spires", "5-3: Paradise Gate", "5-4: Boss - The Network"],
    },
    {
      name: "World 6: The Core",
      levels: ["6-1: Boss - The Brain"],
    },
    {
      // The bonus world. It stays locked until a save file has beaten The Brain (see heavenUnlocked).
      name: "Bonus World: Heaven",
      bonus: true,
      levels: ["H-1: Stairway of Clouds", "H-2: The Pearly Works", "H-3: Choir of Saws", "H-4: Boss - SatAIn"],
    },
  ];
  var CAMPAIGN = [];
  WORLDS.forEach(function (w) {
    CAMPAIGN = CAMPAIGN.concat(w.levels);
  });

  // Levels that were renamed: old saves that finished them still count them as finished.
  var RENAMED = { "Level 1: The Rail Yard": "1-1: The Rail Yard", "3-2: The Canopy Climb": "3-2: Timber Road" };

  function readAll() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(data) && data.length === SLOTS) {
        data.forEach(function (save) {
          if (!save) return;
          save.completed = save.completed.map(function (name) {
            return RENAMED[name] || name;
          });
        });
        return data;
      }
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

  // Which world (0 to 4) a level of the main game is in, or -1 if it isn't in the main game.
  function worldOf(name) {
    for (var w = 0; w < WORLDS.length; w++) if (WORLDS[w].levels.indexOf(name) >= 0) return w;
    return -1;
  }

  // The bonus world opens once any save file has beaten The Brain.
  var FINAL_LEVEL = "6-1: Boss - The Brain";
  function heavenUnlocked() {
    return readAll().some(function (save) {
      return save && save.completed.indexOf(FINAL_LEVEL) >= 0;
    });
  }
  // Is this level in a world that is still locked?
  function locked(name) {
    var w = worldOf(name);
    return w >= 0 && !!WORLDS[w].bonus && !heavenUnlocked();
  }

  // Short text for the file select menu, e.g. "File 1 - World 2-3 - 14 deaths".
  function describe(i) {
    var save = get(i);
    if (!save) return "File " + (i + 1) + "  -  New game";
    var next = nextLevel(save);
    var code = next < 0 ? "" : CAMPAIGN[next].split(":")[0];
    var where = next < 0 ? "Everything done!" : code[0] === "H" ? "Heaven " + code.slice(2) : "World " + code;
    return "File " + (i + 1) + "  -  " + where + "  -  " + save.deaths + (save.deaths === 1 ? " death" : " deaths");
  }

  Jumper.save = {
    SLOTS: SLOTS,
    WORLDS: WORLDS,
    CAMPAIGN: CAMPAIGN,
    worldOf: worldOf,
    FINAL_LEVEL: FINAL_LEVEL,
    heavenUnlocked: heavenUnlocked,
    locked: locked,
    get: get,
    create: create,
    update: update,
    erase: erase,
    nextLevel: nextLevel,
    describe: describe,
  };
})();
