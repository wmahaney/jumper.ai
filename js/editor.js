// editor.js
// The level editor: pick a block or object from the palette and paint it onto the grid.
//
// How it works, in plain steps:
//   1. The level is the same kind of object the game uses (see level.js).
//   2. When you click or drag on the canvas, we work out which tile is under the mouse
//      and change the level there.
//   3. After every change we redraw the canvas and save a copy in the browser (autosave).
//   4. "Save level file" turns the level into JSON text and downloads it.

(function () {
  var J = Jumper;
  var T = J.config.TILE_SIZE;
  var AUTOSAVE_KEY = "jumper.editor.autosave";

  var canvas = document.getElementById("editor-canvas");
  var ctx = canvas.getContext("2d");
  var $ = function (id) {
    return document.getElementById(id);
  };

  var level = null;
  var zoom = 1;
  var showGrid = true;
  var hover = null; // tile under the mouse: { x, y }
  var painting = null; // "place" or "erase" while a mouse button is held
  var lastPaint = null;
  var undoStack = [];
  var redoStack = [];

  // ---------- The palette ----------
  // Every entry is a "tool": either a block, an object, or the eraser.

  var tools = [];
  Object.keys(J.tiles.types).forEach(function (ch) {
    if (ch === J.tiles.EMPTY) return;
    tools.push({ kind: "tile", id: ch, name: J.tiles.types[ch].name, group: "palette-tiles" });
  });
  Object.keys(J.objectTypes).forEach(function (type) {
    var group = J.objectTypes[type].obstacle ? "palette-obstacles" : "palette-objects";
    tools.push({ kind: "object", id: type, name: J.objectTypes[type].name, group: group });
  });
  tools.push({ kind: "erase", id: "erase", name: "Eraser", group: "palette-tools" });

  var currentTool = tools[0];
  var currentDir = "up"; // direction for new flame jets (R turns it)
  var dragObject = null; // the moving platform whose path is being dragged out

  function nextDir(d) {
    return J.DIRECTIONS[(J.DIRECTIONS.indexOf(d) + 1) % J.DIRECTIONS.length];
  }

  function buildPalette() {
    tools.forEach(function (tool, i) {
      var btn = document.createElement("button");
      btn.title = tool.name + (i < 9 ? "  (key " + (i + 1) + ")" : "");
      var icon = document.createElement("canvas");
      icon.width = 32;
      icon.height = 32;
      drawToolIcon(icon.getContext("2d"), tool, 32);
      btn.appendChild(icon);
      var label = document.createElement("span");
      label.textContent = tool.name;
      btn.appendChild(label);
      btn.addEventListener("click", function () {
        selectTool(tool);
      });
      tool.button = btn;
      $(tool.group).appendChild(btn);
    });
    selectTool(currentTool);
  }

  function drawToolIcon(c, tool, s, preview) {
    if (tool.kind === "tile") J.render.drawTile(c, tool.id, 0, 0, s);
    else if (tool.kind === "object") J.render.drawObject(c, preview || tool.id, 0, 0, s, 0);
    else {
      c.strokeStyle = "#e53935";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(8, 8);
      c.lineTo(24, 24);
      c.moveTo(24, 8);
      c.lineTo(8, 24);
      c.stroke();
    }
  }

  function selectTool(tool) {
    currentTool = tool;
    tools.forEach(function (t) {
      t.button.classList.toggle("selected", t === tool);
    });
    var extra = tool.kind === "object" && J.objectTypes[tool.id].hasDir ? " — facing " + currentDir + " (press R to turn)" : "";
    setStatus("Selected: " + tool.name + extra);
    draw();
  }

  // ---------- Changing the level ----------

  // Which object covers tile (x, y)? Big objects (crusher, platform) cover more than one tile.
  function objectIndexAt(x, y) {
    for (var i = level.objects.length - 1; i >= 0; i--) {
      var o = level.objects[i];
      var t = J.objectTypes[o.type];
      if (x >= o.x && x < o.x + (t.w || 1) && y >= o.y && y < o.y + (t.h || 1)) return i;
    }
    return -1;
  }

  // Apply the current tool (or the eraser) to tile (x, y). Returns true if anything changed.
  function applyAt(x, y, mode) {
    if (x < 0 || y < 0 || x >= level.width || y >= level.height) return false;
    var tool = mode === "erase" ? { kind: "erase" } : currentTool;
    var idx = objectIndexAt(x, y);

    if (tool.kind === "tile") {
      return J.level.setTile(level, x, y, tool.id);
    }
    if (tool.kind === "object") {
      var type = J.objectTypes[tool.id];
      if (idx >= 0 && level.objects[idx].type === tool.id) {
        // Clicking a placed flame jet again turns it.
        if (type.hasDir && mode === "click") {
          level.objects[idx].dir = nextDir(level.objects[idx].dir);
          return true;
        }
        return false;
      }
      if (idx >= 0) level.objects.splice(idx, 1); // one object per tile
      if (J.objectTypes[tool.id].unique) {
        // Only one player start: placing a new one moves it.
        level.objects = level.objects.filter(function (o) {
          return o.type !== tool.id;
        });
      }
      var obj = { type: tool.id, x: x, y: y };
      if (type.hasDir) obj.dir = currentDir;
      if (type.hasPath) {
        obj.toX = Math.min(level.width - 1, x + 4); // default path: 4 tiles to the right
        obj.toY = y;
      }
      level.objects.push(obj);
      return true;
    }
    // Eraser: remove the object here if there is one, otherwise the block.
    if (idx >= 0) {
      level.objects.splice(idx, 1);
      return true;
    }
    return J.level.setTile(level, x, y, J.tiles.EMPTY);
  }

  // Paint every tile on the line between two points, so fast mouse moves don't leave gaps.
  function paintLine(a, b, mode) {
    var changed = false;
    var dx = Math.abs(b.x - a.x),
      dy = Math.abs(b.y - a.y);
    var sx = a.x < b.x ? 1 : -1,
      sy = a.y < b.y ? 1 : -1;
    var err = dx - dy;
    var x = a.x,
      y = a.y;
    for (;;) {
      if (applyAt(x, y, mode)) changed = true;
      if (x === b.x && y === b.y) break;
      var e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
    return changed;
  }

  // ---------- Undo / redo ----------
  // We keep text snapshots of the level before each change.

  function snapshot() {
    return JSON.stringify(J.level.toJSON(level));
  }

  function pushUndo(snap) {
    undoStack.push(snap);
    if (undoStack.length > 200) undoStack.shift();
    redoStack = [];
  }

  function undo() {
    if (!undoStack.length) return setStatus("Nothing to undo.");
    redoStack.push(snapshot());
    setLevel(J.level.fromJSON(undoStack.pop()), true);
    setStatus("Undone.");
  }

  function redo() {
    if (!redoStack.length) return setStatus("Nothing to redo.");
    undoStack.push(snapshot());
    setLevel(J.level.fromJSON(redoStack.pop()), true);
    setStatus("Redone.");
  }

  // ---------- Mouse ----------

  function tileFromEvent(e) {
    var rect = canvas.getBoundingClientRect();
    var s = T * zoom;
    return { x: Math.floor((e.clientX - rect.left) / s), y: Math.floor((e.clientY - rect.top) / s) };
  }

  var strokeStart = null;

  canvas.addEventListener("mousedown", function (e) {
    if (e.button !== 0 && e.button !== 2) return;
    e.preventDefault();
    painting = e.button === 2 || e.shiftKey ? "erase" : "place";
    strokeStart = snapshot();
    var t = tileFromEvent(e);
    lastPaint = t;
    if (applyAt(t.x, t.y, painting === "place" ? "click" : painting)) changed();
    // Moving platform: keep dragging to set where it travels to.
    if (painting === "place" && currentTool.kind === "object" && J.objectTypes[currentTool.id].hasPath) {
      dragObject = level.objects[objectIndexAt(t.x, t.y)] || null;
      if (dragObject && dragObject.type !== currentTool.id) dragObject = null;
    }
  });

  window.addEventListener("mousemove", function (e) {
    var t = tileFromEvent(e);
    var inside = t.x >= 0 && t.y >= 0 && t.x < level.width && t.y < level.height && e.target === canvas;
    var newHover = inside ? t : null;
    if (painting && dragObject) {
      var ex = Math.max(0, Math.min(level.width - 1, t.x));
      var ey = Math.max(0, Math.min(level.height - 1, t.y));
      if (dragObject.toX !== ex || dragObject.toY !== ey) {
        dragObject.toX = ex;
        dragObject.toY = ey;
        changed();
      }
    } else if (painting && lastPaint && (t.x !== lastPaint.x || t.y !== lastPaint.y)) {
      if (paintLine(lastPaint, t, painting)) changed();
      lastPaint = t;
    }
    if (JSON.stringify(newHover) !== JSON.stringify(hover)) {
      hover = newHover;
      $("status-pos").textContent = hover ? "Tile x " + hover.x + ", y " + hover.y : "";
      draw();
    }
  });

  window.addEventListener("mouseup", function () {
    if (painting && strokeStart !== null && strokeStart !== snapshot()) pushUndo(strokeStart);
    painting = null;
    strokeStart = null;
    lastPaint = null;
    dragObject = null;
  });

  canvas.addEventListener("contextmenu", function (e) {
    e.preventDefault(); // right-click erases instead of opening a menu
  });

  // ---------- Keyboard shortcuts ----------

  window.addEventListener("keydown", function (e) {
    if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if (mod && (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
      e.preventDefault();
      redo();
    } else if (mod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      saveJSON();
    } else if (!mod && e.key >= "1" && e.key <= "9") {
      var tool = tools[Number(e.key) - 1];
      if (tool) selectTool(tool);
    } else if (!mod && (e.key === "e" || e.key === "E")) {
      selectTool(tools[tools.length - 1]);
    } else if (!mod && (e.key === "r" || e.key === "R")) {
      currentDir = nextDir(currentDir);
      selectTool(currentTool); // refreshes the status text and preview
    }
  });

  // ---------- Drawing ----------

  function resizeCanvas() {
    canvas.width = Math.round(level.width * T * zoom);
    canvas.height = Math.round(level.height * T * zoom);
  }

  function draw() {
    if (!level) return;
    var view = { x: 0, y: 0, w: level.width * T, h: level.height * T };
    J.render.drawLevel(ctx, level, view, zoom, { grid: showGrid });
    var s = T * zoom;
    level.objects.forEach(function (o) {
      // Moving platforms: show the path and a faint copy where it ends up.
      if (J.objectTypes[o.type].hasPath && (o.toX !== o.x || o.toY !== o.y)) {
        var w = (J.objectTypes[o.type].w || 1) * s;
        ctx.save();
        ctx.strokeStyle = "rgba(255,255,255,0.8)";
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x * s + w / 2, o.y * s + s * 0.2);
        ctx.lineTo(o.toX * s + w / 2, o.toY * s + s * 0.2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 0.4;
        J.render.drawObject(ctx, { type: o.type, x: o.toX, y: o.toY }, o.toX * s, o.toY * s, s, 0);
        ctx.restore();
      }
      J.render.drawObject(ctx, o, o.x * s, o.y * s, s, 0);
    });

    // Preview of what a click would do, under the mouse.
    if (hover) {
      var hx = hover.x * s,
        hy = hover.y * s;
      if (currentTool.kind !== "erase" && !painting) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.translate(hx, hy);
        var preview = currentTool.kind === "object" && J.objectTypes[currentTool.id].obstacle
          ? { type: currentTool.id, x: hover.x, y: hover.y, dir: currentDir }
          : null;
        drawToolIcon(ctx, currentTool, s, preview);
        ctx.restore();
      }
      ctx.strokeStyle = currentTool.kind === "erase" ? "#ff1744" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, s - 2, s - 2);
    }
  }

  // ---------- Loading and saving ----------

  function setLevel(newLevel, keepHistory) {
    level = newLevel;
    if (!keepHistory) {
      undoStack = [];
      redoStack = [];
    }
    $("level-name").value = level.name;
    $("level-theme").value = level.theme || "classic";
    $("level-train").checked = !!level.train;
    $("level-width").value = level.width;
    $("level-height").value = level.height;
    resizeCanvas();
    changed(true);
  }

  // Called after every change: redraw and autosave.
  function changed(skipStatus) {
    draw();
    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(J.level.toJSON(level)));
    } catch (err) {
      // Some browsers block storage for local files; the editor still works without autosave.
    }
    if (!skipStatus) checkLevel();
  }

  function checkLevel() {
    var hasSpawn = level.objects.some(function (o) {
      return o.type === "spawn";
    });
    if (!hasSpawn) setStatus("Tip: place a Player start, or the game will drop you in the top-left corner.", true);
  }

  function setStatus(text, isError) {
    var el = $("status-msg");
    el.textContent = text;
    el.className = isError ? "error" : "ok";
  }

  function fileSafeName(name) {
    return (name || "level").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "level";
  }

  // Make the browser download some text as a file.
  function download(filename, text, type) {
    var blob = new Blob([text], { type: type });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function saveJSON() {
    var name = fileSafeName(level.name) + ".json";
    download(name, J.level.toText(level) + "\n", "application/json");
    setStatus("Saved " + name + " (check your Downloads folder).");
  }

  function exportJS() {
    var name = fileSafeName(level.name) + ".js";
    var text =
      "// " + level.name + "\n" +
      "// Built-in level made with the Jumper level editor.\n" +
      "// To use it: put this file in the levels/ folder and add\n" +
      '//   <script src="levels/' + name + '"></script>\n' +
      "// to index.html and editor.html, next to the other level lines.\n\n" +
      "Jumper.registerLevel(" + J.level.toText(level) + ");\n";
    download(name, text, "text/javascript");
    setStatus("Exported " + name + ". See the README for how to add it to the game.");
  }

  // ---------- Buttons ----------

  $("btn-undo").addEventListener("click", undo);
  $("btn-redo").addEventListener("click", redo);
  $("btn-save").addEventListener("click", saveJSON);
  $("btn-export-js").addEventListener("click", exportJS);

  $("btn-play").addEventListener("click", function () {
    // Send the level to the game inside the address, after "#play=".
    var data = encodeURIComponent(JSON.stringify(J.level.toJSON(level)));
    window.open("index.html#play=" + data, "_blank");
  });

  $("btn-new").addEventListener("click", function () {
    if (!confirm("Start a new level? (You can undo this.)")) return;
    var before = snapshot();
    setLevel(J.level.createEmpty(60, 17, "New level", true), true);
    pushUndo(before);
    setStatus("New level created.");
  });

  J.builtInLevels.forEach(function (data, i) {
    var opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = data.name;
    $("builtin-select").appendChild(opt);
  });
  $("builtin-select").addEventListener("change", function (e) {
    var v = e.target.value;
    if (v === "") return;
    var before = snapshot();
    setLevel(J.level.fromJSON(J.builtInLevels[Number(v)]), true);
    pushUndo(before);
    setStatus("Opened a copy of " + level.name + ".");
    e.target.value = "";
    e.target.blur();
  });

  $("file-input").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var loaded = J.level.fromJSON(JSON.parse(reader.result));
        var before = snapshot();
        setLevel(loaded, true);
        pushUndo(before);
        setStatus("Loaded " + file.name + ".");
      } catch (err) {
        setStatus("Could not load " + file.name + ": " + err.message, true);
      }
      e.target.value = "";
    };
    reader.readAsText(file);
  });

  // The "Look" menu: which world's background and block colours this level uses.
  J.THEMES.forEach(function (id) {
    var opt = document.createElement("option");
    opt.value = id;
    opt.textContent = J.THEME_NAMES[id];
    $("level-theme").appendChild(opt);
  });
  $("level-theme").addEventListener("change", function (e) {
    pushUndo(snapshot());
    level.theme = e.target.value;
    changed();
  });

  $("level-train").addEventListener("change", function (e) {
    pushUndo(snapshot());
    level.train = e.target.checked;
    changed();
  });

  $("level-name").addEventListener("change", function (e) {
    pushUndo(snapshot());
    level.name = e.target.value || "Untitled level";
    changed();
  });

  // Resize keeps the bottom-left corner where it is, since the ground is usually at the bottom.
  $("btn-resize").addEventListener("click", function () {
    var w = Math.max(5, Math.min(J.level.MAX_WIDTH, Math.floor(Number($("level-width").value)) || level.width));
    var h = Math.max(5, Math.min(J.level.MAX_HEIGHT, Math.floor(Number($("level-height").value)) || level.height));
    if (w === level.width && h === level.height) return;
    pushUndo(snapshot());
    var resized = J.level.createEmpty(w, h, level.name, false);
    resized.theme = level.theme;
    resized.train = level.train;
    var dy = h - level.height; // rows added at the top (negative = rows removed from the top)
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        var srcY = y - dy;
        if (srcY >= 0 && srcY < level.height && x < level.width) resized.grid[y][x] = level.grid[srcY][x];
      }
    }
    resized.objects = level.objects
      .map(function (o) {
        var moved = Object.assign({}, o, { y: o.y + dy }); // keep direction and path settings
        if (moved.toY !== undefined) moved.toY = Math.max(0, Math.min(h - 1, moved.toY + dy));
        if (moved.toX !== undefined) moved.toX = Math.min(w - 1, moved.toX);
        return moved;
      })
      .filter(function (o) {
        return o.x < w && o.y >= 0 && o.y < h;
      });
    setLevel(resized, true);
    setStatus("Level is now " + w + " x " + h + " tiles.");
  });

  $("show-grid").addEventListener("change", function (e) {
    showGrid = e.target.checked;
    draw();
  });

  $("zoom").addEventListener("change", function (e) {
    zoom = Number(e.target.value);
    resizeCanvas();
    draw();
    e.target.blur();
  });

  // ---------- Start up ----------

  buildPalette();
  var start = null;
  try {
    var saved = localStorage.getItem(AUTOSAVE_KEY);
    if (saved) start = J.level.fromJSON(saved);
  } catch (err) {
    start = null;
  }
  if (!start) start = J.builtInLevels.length ? J.level.fromJSON(J.builtInLevels[0]) : J.level.createEmpty(60, 17, "New level", true);
  setLevel(start);
  setStatus(saved && start ? "Restored your last level from autosave." : "Pick a block on the left, then click on the grid.");
})();
