// title.js
// The title menu: the game's name, a little scene with John Henry and the robots, and the menu.
// game.js decides what happens when you pick something; this file only knows the menu
// layout and how to draw it.

var Jumper = (globalThis.Jumper = globalThis.Jumper || {});

(function () {
  var TITLE = "JUMPER";
  var SUBTITLE = "John Henry's Revenge";
  var TAGLINE = "The machines took the railroad. John Henry is taking it back.";

  // Menu screens. Each item has a label and an action name that game.js handles.
  function itemsFor(menu) {
    if (menu.screen === "levels") {
      var items = Jumper.builtInLevels.map(function (data, i) {
        return { label: data.name || "Level " + (i + 1), action: "level", index: i };
      });
      items.push({ label: "Back", action: "back" });
      return items;
    }
    if (menu.screen === "controls") return [{ label: "Back", action: "back" }];
    return [
      { label: "Play", action: "play" },
      { label: "Choose level", action: "levels" },
      { label: "Level editor", action: "editor" },
      { label: "How to play", action: "controls" },
    ];
  }

  // Where each menu item sits on the canvas (used for drawing and mouse clicks).
  function layout(menu, w, h) {
    var items = itemsFor(menu);
    var itemH = menu.screen === "levels" ? 34 : 40;
    var top = menu.screen === "controls" ? h - 90 : 250;
    return items.map(function (item, i) {
      return { item: item, x: w / 2 - 150, y: top + i * itemH, w: 300, h: itemH - 6 };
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

    // Title.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 88px sans-serif";
    ctx.fillStyle = "#3e2723";
    ctx.fillText(TITLE, w / 2 + 4, 92 + 4);
    ctx.fillStyle = "#fff8e1";
    ctx.fillText(TITLE, w / 2, 92);
    ctx.font = "bold 32px sans-serif";
    ctx.fillStyle = "#7b1f1f";
    ctx.fillText(SUBTITLE, w / 2, 160);
    ctx.font = "italic 16px sans-serif";
    ctx.fillStyle = "#4e342e";
    ctx.fillText(TAGLINE, w / 2, 200);

    if (menu.screen === "controls") drawControls(ctx, w);
    if (menu.screen === "levels") {
      ctx.font = "bold 18px sans-serif";
      ctx.fillStyle = "#3e2723";
      ctx.fillText("Choose a level", w / 2, 232);
    }

    // Menu buttons.
    layout(menu, w, h).forEach(function (b, i) {
      var selected = i === menu.index;
      ctx.fillStyle = selected ? "#7b1f1f" : "rgba(62, 39, 35, 0.75)";
      ctx.fillRect(b.x, b.y, b.w, b.h);
      if (selected) {
        ctx.strokeStyle = "#ffd54f";
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3);
      }
      ctx.fillStyle = "#fff8e1";
      ctx.font = (selected ? "bold " : "") + "20px sans-serif";
      ctx.fillText(b.item.label, b.x + b.w / 2, b.y + b.h / 2 + 1);
    });

    ctx.font = "13px sans-serif";
    ctx.fillStyle = "#4e342e";
    ctx.fillText("↑ ↓ to choose · Enter or Space to select · Esc to go back · or use the mouse", w / 2, h - 12);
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
    itemsFor: itemsFor,
    layout: layout,
    draw: draw,
  };
})();
