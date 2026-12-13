const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const levels = require("./levels.js");
for (const l of levels) {
  const d = l.json();
  // pretty, one row per line, same layout as the editor's export
  const lines = ["{", `  "format": "jumper-level",`, `  "version": 1,`, `  "name": ${JSON.stringify(d.name)},`, `  "theme": ${JSON.stringify(d.theme)},`, `  "train": ${d.train},`,
    `  "width": ${d.width},`, `  "height": ${d.height},`, `  "tiles": [`];
  d.tiles.forEach((r, i) => lines.push("    " + JSON.stringify(r) + (i < d.tiles.length - 1 ? "," : "")));
  lines.push("  ],", `  "objects": [`);
  d.objects.forEach((o, i) => lines.push("    " + JSON.stringify(o) + (i < d.objects.length - 1 ? "," : "")));
  lines.push("  ]", "}");
  const text = `// ${d.name}\n// ${l.blurb}\n// To edit it: open editor.html, choose it under "Open built-in level", change it,\n// then click "Export for game folder (.js)" and replace this file with the download.\n// Then run "npm run solve" to check it can still be beaten (see README).\n\nJumper.registerLevel(${lines.join("\n")});\n`;
  fs.writeFileSync(path.join(ROOT, "levels", l.file + ".js"), text);
}
// script tags
const tags = ["  <script src=\"levels/w1-1-rail-yard.js\"></script>", ...levels.map((l) => `  <script src="levels/${l.file}.js"></script>`)].join("\n");
for (const f of ["index.html", "editor.html"]) {
  let s = fs.readFileSync(path.join(ROOT, f), "utf8");
  s = s.replace(/(  <script src="levels\/(w|bonus)[^\n]*\n)+/, tags + "\n");
  fs.writeFileSync(path.join(ROOT, f), s);
}
console.log("built", levels.length);
