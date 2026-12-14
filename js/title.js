// title.js
// The title menu: the game's name, a little scene with John Henry and the robots, and the menu.
// game.js decides what happens when you pick something; this file only knows the menu
// layout and how to draw it.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var TITLE = "JUMPER";
  var SUBTITLE = "John Henry's Revenge";
  var TAGLINE = "The machines took the railroad. John Henry is taking it back.";

  // The story shown when you start a new game. It types itself out; press Enter to skip ahead.
  var STORY =
    "John Henry, the Steel Driving Man, was the menace of all machines. " +
    "The AI overlords resurrected him from the grave and ruined his body with cybernetic implants. " +
    "John Henry used his indomitable human spirit to break free, and now he\u2019s on a path of revenge.";
  var STORY_SPEED = 40; // letters per second

  // How many letters of the story are showing right now.
  function storyShown(menu, time) {
    if (menu.storySkipped) return STORY.length;
    return Math.min(STORY.length, Math.floor((time - menu.storyStart) * STORY_SPEED));
  }

  // Split text into lines that fit within maxWidth pixels.
  function wrap(ctx, text, maxWidth) {
    var words = text.split(" ");
    var lines = [];
    var line = "";
    words.forEach(function (word) {
      var test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  // Menu screens. Each item has a label and an action name that game.js handles.
  function itemsFor(menu) {
    if (menu.screen === "levels") {
      // First pick a world (or the extra levels)...
      var worlds = Jumper.save.WORLDS.map(function (w, i) {
        // The bonus world shows as locked until The Brain is beaten.
        if (w.bonus && !Jumper.save.heavenUnlocked()) return { label: "??? (beat The Brain to unlock)", action: "locked", index: i };
        return { label: w.name, action: "world", index: i };
      });
      worlds.push({ label: "Extras and test levels", action: "world", index: -1 });
      worlds.push({ label: "Back", action: "back" });
      return worlds;
    }
    if (menu.screen === "worldlevels") {
      // ...then a level in it.
      var names = menu.world >= 0 ? Jumper.save.WORLDS[menu.world].levels : null;
      var items = [];
      Jumper.builtInLevels.forEach(function (data, i) {
        var inCampaign = Jumper.save.CAMPAIGN.indexOf(data.name) >= 0;
        if (names ? names.indexOf(data.name) >= 0 : !inCampaign) {
          items.push({ label: data.name || "Level " + (i + 1), action: "level", index: i, order: names ? names.indexOf(data.name) : i });
        }
      });
      items.sort(function (a, b) {
        return a.order - b.order;
      });
      items.push({ label: "Back", action: "levels" });
      return items;
    }
    if (menu.screen === "controls") return [{ label: "Back", action: "back" }];
    if (menu.screen === "story") return [{ label: "Begin", action: "begin" }];
    if (menu.screen === "files" || menu.screen === "erase") {
      var files = [];
      for (var f = 0; f < Jumper.save.SLOTS; f++) {
        var label = Jumper.save.describe(f);
        if (menu.screen === "erase" && menu.confirmErase === f) label = "Press again to erase File " + (f + 1);
        files.push({ label: label, action: menu.screen === "erase" ? "erase" : "file", index: f });
      }
      if (menu.screen === "files") files.push({ label: "Erase a file", action: "erasemode" });
      files.push({ label: "Back", action: menu.screen === "erase" ? "files" : "back" });
      return files;
    }
    return [
      { label: "Play", action: "play" },
      { label: "Choose level", action: "levels" },
      { label: "Level editor", action: "editor" },
      { label: "How to play", action: "controls" },
    ];
  }

  // Where each menu item sits on the canvas (used for drawing and mouse clicks).
  // Screens with long lists use a smaller title at the top, so the list has room to fit
  // above the railroad without running into the ground, John Henry or the robots.
  function isListScreen(menu) {
    return menu.screen === "levels" || menu.screen === "worldlevels" || menu.screen === "files" || menu.screen === "erase";
  }

  function layout(menu, w, h) {
    var items = itemsFor(menu);
    var list = isListScreen(menu);
    var itemH = list ? 36 : 40;
    var top = menu.screen === "controls" || menu.screen === "story" ? h - 90 : list ? 150 : 250;
    // Squeeze the buttons together if a list is still too long to end above the ground.
    var bottom = h - 80;
    if (list && items.length > 0) itemH = Math.min(itemH, Math.floor((bottom - top + 6) / items.length));
    var bw = menu.screen === "files" || menu.screen === "erase" || menu.screen === "levels" || menu.screen === "worldlevels" ? 460 : 300;
    return items.map(function (item, i) {
      return { item: item, x: w / 2 - bw / 2, y: top + i * itemH, w: bw, h: itemH - 6 };
    });
  }

  function draw(ctx, w, h, menu, time) {
    var R = Jumper.render;

    // Sky and railroad ground.
    var sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#ffb74d");
    sky.addColorStop(0.55, "#ffe0b2");
    sky.addColorStop(1, "#bcaaa4");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    var groundY = h - 70;
    ctx.fillStyle = "#6d4c41";
    ctx.fillRect(0, groundY, w, 70);
    // railroad track: wooden ties and two steel rails
    ctx.fillStyle = "#4e342e";
    for (var tx = -40 + ((time * 40) % 40); tx < w; tx += 40) ctx.fillRect(tx, groundY + 4, 24, 14);
    ctx.fillStyle = "#90a4ae";
    ctx.fillRect(0, groundY + 6, w, 3);
    ctx.fillRect(0, groundY + 14, w, 3);

    // John Henry, big, on the left.
    ctx.save();
    ctx.translate(90, groundY - 120);
    ctx.scale(4, 4);
    R.drawJohnHenry(ctx, 0, 0, 1, { kind: "stand" });
    ctx.restore();

    // Robots rolling in from the right.
    for (var i = 0; i < 3; i++) {
      var rx = w - 220 + i * 60 + Math.sin(time * 1.5 + i) * 12;
      var rw = 26 * 2,
        rh = 22 * 2;
      R.drawRobot(ctx, rx, groundY - rh, rw, rh, -1, false, time + i);
    }

    if (menu.screen === "story") {
      drawStory(ctx, w, h, menu, time);
      return;
    }

    // Title. List screens get a smaller one (and no tagline) to make room for the list.
    var list = isListScreen(menu);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var titleY = list ? 50 : 92;
    ctx.font = list ? "bold 56px sans-serif" : "bold 88px sans-serif";
    ctx.fillStyle = "#3e2723";
    ctx.fillText(TITLE, w / 2 + 4, titleY + 4);
    ctx.fillStyle = "#fff8e1";
    ctx.fillText(TITLE, w / 2, titleY);
    ctx.font = list ? "bold 24px sans-serif" : "bold 32px sans-serif";
    ctx.fillStyle = "#7b1f1f";
    ctx.fillText(SUBTITLE, w / 2, list ? 96 : 160);
    if (!list) {
      ctx.font = "italic 16px sans-serif";
      ctx.fillStyle = "#4e342e";
      ctx.fillText(TAGLINE, w / 2, 200);
    }

    if (menu.screen === "controls") drawControls(ctx, w);
    var headings = { levels: "Choose a world (free play)", files: "Choose a save file", erase: "Erase which file?" };
    if (menu.screen === "worldlevels") {
      headings.worldlevels = menu.world >= 0 ? Jumper.save.WORLDS[menu.world].name : "Extras and test levels";
    }
    if (headings[menu.screen]) {
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = "#3e2723";
      ctx.fillText(headings[menu.screen], w / 2, list ? 130 : 232);
    }

    // Menu buttons.
    var bw = layout(menu, w, h).length ? layout(menu, w, h)[0].w : 300;
    layout(menu, w, h).forEach(function (b, i) {
      var selected = i === menu.index;
      var danger = b.item.action === "erase" && menu.confirmErase === b.item.index;
      ctx.fillStyle = danger ? "#c62828" : selected ? "#7b1f1f" : "rgba(62, 39, 35, 0.75)";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      if (selected) {
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
      }
      ctx.fillStyle = "#fff8e1";
      // Shrink the text if a long name would spill out of its button.
      var size = bw > 300 ? 18 : 20;
      ctx.font = (selected ? "bold " : "") + size + "px sans-serif";
      while (size > 11 && ctx.measureText(b.item.label).width > b.w - 20) {
        size--;
        ctx.font = (selected ? "bold " : "") + size + "px sans-serif";
      }
      ctx.fillText(b.item.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    });

    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#4e342e";
    ctx.fillText("↑ ↓ to choose · Enter or Space to select · Esc to go back · or use the mouse", w / 2, h - 12);
  }

  function drawStory(ctx, w, h, menu, time) {
    ctx.fillStyle = "rgba(62, 39, 35, 0.85)";
    ctx.fillRect(w / 2 - 330, 40, 660, 260);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 28px sans-serif";
    ctx.fillStyle = "#ffd54f";
    ctx.fillText("John Henry's Revenge", w / 2, 80);

    // Wrap the whole story first, so words don't jump between lines as they type out.
    ctx.font = "21px Georgia, serif";
    var lines = wrap(ctx, STORY, 580);
    var left = storyShown(menu, time);
    ctx.textAlign = "left";
    ctx.fillStyle = "#fff8e1";
    lines.forEach(function (line, i) {
      var part = line.slice(0, Math.max(0, left));
      left -= line.length + 1;
      ctx.fillText(part, w / 2 - 290, 135 + i * 34);
    });
    ctx.textAlign = "center";

    var done = storyShown(menu, time) >= STORY.length;
    if (done) {
      var b = layout(menu, w, h)[0];
      ctx.fillStyle = "#7b1f1f";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeStyle = "#ffd54f";
      ctx.lineWidth = 3;
      ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
      ctx.fillStyle = "#fff8e1";
      ctx.font = "bold 20px sans-serif";
      ctx.fillText("Begin", b.x + b.w / 2, b.y + b.h / 2 + 1);
    }
    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#4e342e";
    ctx.fillText(done ? "Enter or Space to begin · Esc to go back" : "Enter or Space to skip ahead", w / 2, h - 12);
  }

  function drawControls(ctx, w) {
    var lines = [
      ["Move", "← → or A D"],
      ["Jump", "Space, ↑, W or Z (hold for higher)"],
      ["Drop through a platform", "hold ↓ or S"],
      ["Defeat a robot", "jump on its head"],
      ["Restart level", "R"],
      ["Back to this menu", "Esc"],
    ];
    ctx.fillStyle = "rgba(62, 39, 35, 0.8)";
    ctx.fillRect(w / 2 - 240, 225, 480, lines.length * 28 + 20);
    ctx.font = "17px sans-serif";
    lines.forEach(function (l, i) {
      var y = 245 + i * 28;
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffd54f";
      ctx.fillText(l[0], w / 2 - 10, y);
      ctx.textAlign = "left";
      ctx.fillStyle = "#fff8e1";
      ctx.fillText(l[1], w / 2 + 10, y);
    });
    ctx.textAlign = "center";
  }

  Jumper.title = {
    NAME: "Jumper: John Henry's Revenge",
    STORY: STORY,
    storyDone: function (menu, time) {
      return storyShown(menu, time) >= STORY.length;
    },
    itemsFor: itemsFor,
    layout: layout,
    draw: draw,
  };
})();
