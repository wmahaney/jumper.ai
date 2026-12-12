// level.js
// Reading, checking, and writing levels.
//
// A level file is JSON that looks like this (shortened):
//
//   {
//     "format": "jumper-level",
//     "version": 1,
//     "name": "Flat test level",
//     "theme": "classic",          (which world's look to use: see Jumper.THEMES in tiles.js)
//     "train": false,              (true = the level is on top of a moving train: the scenery rushes past)
//     "width": 60,
//     "height": 17,
//     "tiles": [
//       "............................................................",
//       "...",
//       "############################################################"
//     ],
//     "objects": [ { "type": "spawn", "x": 3, "y": 14 } ]
//   }
//
// "tiles" is one string per row, top row first. Each character is one block (see tiles.js).
// Object x and y are tile positions: x counts from the left, y counts from the top, both start at 0.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

Jumper.level = {
  FORMAT: "jumper-level",
  VERSION: 1,
  MAX_WIDTH: 300,
  MAX_HEIGHT: 100,

  // Make a blank level. If withFloor is true, the bottom two rows are ground.
  createEmpty: function (width, height, name, withFloor) {
    var grid = [];
    for (var y = 0; y < height; y++) {
      var row = [];
      for (var x = 0; x < width; x++) {
        row.push(withFloor && y >= height - 2 ? "#" : ".");
      }
      grid.push(row);
    }
    var level = { name: name || "Untitled level", theme: "classic", width: width, height: height, grid: grid, objects: [] };
    if (withFloor) level.objects.push({ type: "spawn", x: 2, y: height - 3 });
    return level;
  },

  // Turn JSON data (from a file or a built-in level) into a level the game can use.
  // Throws an Error with a readable message if something is wrong.
  fromJSON: function (data) {
    if (typeof data === "string") data = JSON.parse(data);
    if (!data || typeof data !== "object") throw new Error("Level file is empty or not an object.");
    if (data.format !== undefined && data.format !== this.FORMAT) {
      throw new Error('This is not a Jumper level file (format is "' + data.format + '").');
    }
    if (data.version !== undefined && data.version > this.VERSION) {
      throw new Error("This level was made with a newer version of Jumper (version " + data.version + ").");
    }
    if (!Array.isArray(data.tiles) || data.tiles.length === 0) {
      throw new Error('Level file has no "tiles" rows.');
    }

    var height = data.height || data.tiles.length;
    var width = data.width || 0;
    if (!width) {
      for (var i = 0; i < data.tiles.length; i++) width = Math.max(width, String(data.tiles[i]).length);
    }
    if (width < 1 || height < 1 || width > this.MAX_WIDTH || height > this.MAX_HEIGHT) {
      throw new Error("Level size " + width + "x" + height + " is out of range (max " + this.MAX_WIDTH + "x" + this.MAX_HEIGHT + ").");
    }

    // Build the grid, padding short rows with empty tiles and replacing unknown characters.
    var grid = [];
    for (var y = 0; y < height; y++) {
      var src = String(data.tiles[y] || "");
      var row = [];
      for (var x = 0; x < width; x++) {
        var ch = src[x] || ".";
        row.push(Jumper.tiles.types[ch] ? ch : ".");
      }
      grid.push(row);
    }

    var objects = [];
    var hasSpawn = false;
    (data.objects || []).forEach(function (o) {
      if (!o || !Jumper.objectTypes[o.type]) return; // skip unknown objects
      var ox = Math.floor(Number(o.x));
      var oy = Math.floor(Number(o.y));
      if (!(ox >= 0 && ox < width && oy >= 0 && oy < height)) return; // skip objects outside the level
      if (o.type === "spawn") {
        if (hasSpawn) return; // only the first player start counts
        hasSpawn = true;
      }
      objects.push(Jumper.level.cleanObject(o, ox, oy, width, height));
    });

    var theme = Jumper.THEMES.indexOf(data.theme) >= 0 ? data.theme : "classic";
    return { name: String(data.name || "Untitled level"), theme: theme, train: !!data.train, width: width, height: height, grid: grid, objects: objects };
  },

  // Turn a level back into plain JSON data, ready to save to a file.
  toJSON: function (level) {
    return {
      format: this.FORMAT,
      version: this.VERSION,
      name: level.name,
      theme: level.theme || "classic",
      train: !!level.train,
      width: level.width,
      height: level.height,
      tiles: level.grid.map(function (row) {
        return row.join("");
      }),
      objects: level.objects.map(function (o) {
        return Jumper.level.cleanObject(o, o.x, o.y, level.width, level.height);
      }),
    };
  },

  // Pretty JSON text with one tile row per line, so level files are easy to read.
  toText: function (level) {
    var data = this.toJSON(level);
    var lines = [];
    lines.push("{");
    lines.push('  "format": ' + JSON.stringify(data.format) + ",");
    lines.push('  "version": ' + data.version + ",");
    lines.push('  "name": ' + JSON.stringify(data.name) + ",");
    lines.push('  "theme": ' + JSON.stringify(data.theme) + ",");
    lines.push('  "train": ' + data.train + ",");
    lines.push('  "width": ' + data.width + ",");
    lines.push('  "height": ' + data.height + ",");
    lines.push('  "tiles": [');
    data.tiles.forEach(function (row, i) {
      lines.push("    " + JSON.stringify(row) + (i < data.tiles.length - 1 ? "," : ""));
    });
    lines.push("  ],");
    lines.push('  "objects": [');
    data.objects.forEach(function (o, i) {
      lines.push("    " + JSON.stringify(o) + (i < data.objects.length - 1 ? "," : ""));
    });
    lines.push("  ]");
    lines.push("}");
    return lines.join("\n");
  },

  // Keep only the settings an object type uses, with sensible defaults.
  //   dir:      direction for objects that point somewhere (flame jet)
  //   toX, toY: end tile of the path for objects that move (moving platform)
  cleanObject: function (o, x, y, width, height) {
    var type = Jumper.objectTypes[o.type];
    var out = { type: o.type, x: x, y: y };
    if (type.hasDir) out.dir = Jumper.DIRECTIONS.indexOf(o.dir) >= 0 ? o.dir : "up";
    if (type.hasPath) {
      var tx = Math.floor(Number(o.toX)),
        ty = Math.floor(Number(o.toY));
      out.toX = tx >= 0 && tx < width ? tx : x;
      out.toY = ty >= 0 && ty < height ? ty : y;
    }
    return out;
  },

  // Which block is at tile (tx, ty)?
  // Outside the left and right edges counts as solid ground (invisible walls).
  // Above the top and below the bottom counts as empty (so you can fall out).
  getTile: function (level, tx, ty) {
    if (tx < 0 || tx >= level.width) return "#";
    if (ty < 0 || ty >= level.height) return ".";
    return level.grid[ty][tx];
  },

  setTile: function (level, tx, ty, ch) {
    if (tx < 0 || tx >= level.width || ty < 0 || ty >= level.height) return false;
    if (level.grid[ty][tx] === ch) return false;
    level.grid[ty][tx] = ch;
    return true;
  },

  // Where the player starts, in tiles. Uses a sensible default if no start was placed.
  findSpawn: function (level) {
    for (var i = 0; i < level.objects.length; i++) {
      if (level.objects[i].type === "spawn") return { x: level.objects[i].x, y: level.objects[i].y };
    }
    return { x: 1, y: 0 };
  },

  // Make an independent copy (used for undo in the editor).
  clone: function (level) {
    return this.fromJSON(this.toJSON(level));
  },
};

// Built-in levels (the files in the levels/ folder) call Jumper.registerLevel(...).
Jumper.builtInLevels = Jumper.builtInLevels || [];
Jumper.registerLevel = function (data) {
  Jumper.builtInLevels.push(data);
};
