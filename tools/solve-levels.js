// solve-levels.js
// A robot player that proves every level of the main game can be beaten.
//
// How it works, in plain steps:
//   1. It loads the game's own physics and obstacle code (the same files the browser uses).
//   2. It plays the level by trying short bursts of random button presses
//      (run left/right, jump for a random time, wait...), starting from places it has already reached.
//   3. It remembers the furthest-along moment for each spot in the level and keeps exploring from there,
//      so it doesn't have to get lucky all in one go. Any attempt that dies is thrown away.
//   4. When it touches the end marker (or beats the boss), it saves the winning button presses to
//      tests/solutions/<level file>.json. The automated tests (npm test) replay those presses
//      and check that they still win, so if a level change makes it unbeatable, the tests fail.
//
// Run it with:   npm run solve                 (every level of the main game)
//           or:  npm run solve -- 2-3          (only levels whose name starts with "2-3")
// A run can take a few minutes. If it can't solve a level, it says so: that level may be too hard
// (or impossible), or the robot just needs more tries: run it again with  --tries 3000000

const path = require("node:path");
const fs = require("node:fs");
const { loadGame, replay, encodeInputs, findLevelFile } = require("./sim.js");

const J = loadGame();
const T = J.config.TILE_SIZE;
const DT = J.config.FIXED_STEP;

const args = process.argv.slice(2);
let tries = 600000;
const ti = args.indexOf("--tries");
if (ti >= 0) {
  tries = Number(args[ti + 1]);
  args.splice(ti, 2);
}
const seedArg = args.indexOf("--seed");
let seed = 12345;
if (seedArg >= 0) {
  seed = Number(args[seedArg + 1]);
  args.splice(seedArg, 2);
}
// --start x,y  starts the robot at that tile instead of the player start (to test one part of a level).
const startArg = args.indexOf("--start");
let startAt = null;
if (startArg >= 0) {
  startAt = args[startArg + 1].split(",").map(Number);
  args.splice(startArg, 2);
}
const filter = args[0] || "";

// A small random number generator with a seed, so runs can be repeated.
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// ---- copying the game state, so we can go back to a moment and try something else ----
function cloneWorld(w, level) {
  const nw = J.world.create(level);
  nw.entities = w.entities.map((e) => {
    const c = Object.create(Object.getPrototypeOf(e));
    for (const k of Object.keys(e)) {
      const v = e[k];
      if (k === "world") c[k] = nw;
      else c[k] = Array.isArray(v) ? v.map((x) => (x && typeof x === "object" ? { ...x } : x)) : v;
    }
    return c;
  });
  // Something that points at another object in the level (SatAIn's Humanity light) must point at the copy.
  const index = new Map(w.entities.map((e, i) => [e, i]));
  for (const c of nw.entities)
    for (const k of Object.keys(c)) if (c[k] && typeof c[k] === "object" && index.has(c[k])) c[k] = nw.entities[index.get(c[k])];
  // Copy the rest of the world's state (time, scrolling, kills, boss phase...).
  for (const k of Object.keys(w)) {
    const v = w[k];
    if (typeof v === "function" || ["entities", "level", "boss", "player"].includes(k)) continue;
    nw[k] = Array.isArray(v) ? v.slice() : v && typeof v === "object" ? { ...v } : v;
  }
  if (w.level !== level) nw.level.grid = w.level.grid.map((r) => r.slice()); // blocks a boss changed
  nw.boss = nw.entities.find((e) => e.type === "boss") || null;
  return nw;
}
function cloneState(s, level) {
  const world = cloneWorld(s.world, level);
  const p = { ...s.p };
  if (s.p.groundSolid) {
    const i = s.world.entities.indexOf(s.p.groundSolid.entity);
    p.groundSolid = { ...s.p.groundSolid, entity: world.entities[i] };
  }
  return { p, world };
}

// How many tiles away from the goal each empty tile is (ignoring gravity): a rough "how far along" score.
function distanceMap(level, targets) {
  const d = level.grid.map((r) => r.map(() => Infinity));
  const q = [];
  targets.forEach(([x, y]) => {
    d[y][x] = 0;
    q.push([x, y]);
  });
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx,
        ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= level.width || ny >= level.height) continue;
      if (d[ny][nx] !== Infinity || J.tiles.get(level.grid[ny][nx]).solid) continue;
      d[ny][nx] = d[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  return d;
}

// In a tall climbing level the straight-line distance is a bad guide: the way up zig-zags, so the robot
// often has to move away from the goal to get nearer to it. So for those levels the distance is only
// counted through the air a jump can actually reach: within 4 tiles above (and 3 to the side of)
// something to stand on. That makes the "how far along" score follow the real route.
function routeMap(level, targets, spawn) {
  const W = level.width, H = level.height;
  const ok = level.grid.map((r) => r.map(() => false));
  function support(x, y, up) {
    for (let cy = y - 1; cy >= Math.max(0, y - up); cy--)
      for (let cx = Math.max(0, x - 3); cx <= Math.min(W - 1, x + 3); cx++) ok[cy][cx] = true;
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const t = J.tiles.get(level.grid[y][x]);
      if (y > 0 && J.tiles.get(level.grid[y - 1][x]).solid) continue; // not a top you can stand on (inside a wall)
      if (level.grid[y][x] === "J") support(x, y, 11);
      else if (t.solid || t.oneWay || level.grid[y][x] === "-") support(x, y, 4);
    }
  for (const o of level.objects) {
    if (o.type === "platform") {
      const n = Math.max(Math.abs((o.toX ?? o.x) - o.x), Math.abs((o.toY ?? o.y) - o.y), 1);
      for (let i = 0; i <= n; i++) {
        const px = Math.round(o.x + (((o.toX ?? o.x) - o.x) * i) / n), py = Math.round(o.y + (((o.toY ?? o.y) - o.y) * i) / n);
        for (let k = 0; k < 3; k++) if (px + k < W && py >= 0 && py < H) support(px + k, py, 4);
      }
    } else if (o.type === "crumble" || o.type === "turret" || o.type === "firebar") support(o.x, o.y, 4);
  }
  targets.forEach(([x, y]) => (ok[y][x] = true));
  const d = level.grid.map((r) => r.map(() => Infinity));
  const q = [];
  targets.forEach(([x, y]) => {
    d[y][x] = 0;
    q.push([x, y]);
  });
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      if (d[ny][nx] !== Infinity || !ok[ny][nx] || J.tiles.get(level.grid[ny][nx]).solid) continue;
      d[ny][nx] = d[y][x] + 1;
      q.push([nx, ny]);
    }
  }
  if (d[spawn.y][spawn.x] === Infinity) return null; // the route can't be traced this way: use the plain distance
  // Open air off the route scores like the route cell below it (you'll fall there), a little worse.
  for (let x = 0; x < W; x++)
    for (let y = H - 2; y >= 0; y--) if (d[y][x] === Infinity && !J.tiles.get(level.grid[y][x]).solid && d[y + 1][x] !== Infinity) d[y][x] = d[y + 1][x] + 1;
  return d;
}

function randomMacro() {
  const r = rng();
  const dir = r < 0.55 ? 2 : r < 0.75 ? 0 : 1; // bits: 1 = left, 2 = right
  const len = 4 + Math.floor(rng() * 22);
  const jump = rng() < 0.55;
  const hold = 1 + Math.floor(rng() * 24);
  const jumpStart = rng() < 0.7 ? 0 : Math.floor(rng() * len);
  const down = rng() < 0.04;
  const out = [];
  for (let i = 0; i < len; i++) {
    let m = dir;
    if (jump && i >= jumpStart && i < jumpStart + hold) m |= 4;
    if (down) m |= 8;
    out.push(m);
  }
  return out;
}

function toInput(m) {
  return { left: !!(m & 1), right: !!(m & 2), jump: !!(m & 4), down: !!(m & 8) };
}

function solve(data) {
  const level = J.level.fromJSON(data);
  const goal = level.objects.find((o) => o.type === "goal");
  const spawn = startAt ? { x: startAt[0], y: startAt[1] } : J.level.findSpawn(level);
  const world0 = J.world.create(level, process.env.SOLVE_PHASE ? { bossPhase: +process.env.SOLVE_PHASE } : undefined); // SOLVE_PHASE: debug a later boss phase
  const hasBoss = !!world0.boss;
  if (!goal && !hasBoss) return { error: "no end marker or boss" };
  let targets = goal ? [[goal.x, goal.y]] : [];
  if (hasBoss) {
    // Head for the data center (the boss guards it).
    // (The Brain's level has an end marker instead: the escape at the end of the fight runs to it.)
    const dc = level.objects.find((o) => o.type === "datacenter" || o.type === "mainframe");
    const size = dc && J.objectTypes[dc.type];
    targets = goal ? [[goal.x, goal.y]] : dc ? [[dc.x + 1, dc.y + size.h - 1]] : [[Math.floor(world0.boss.x / T), Math.floor((world0.boss.y + world0.boss.h - 1) / T)]];
  }
  const dist = (!hasBoss && level.height > 24 && routeMap(level, targets, spawn)) || distanceMap(level, targets);

  const p0 = J.physics.createPlayerAtTile(spawn.x, spawn.y);
  const cells = new Map();
  const list = [];
  function progress(s) {
    const tx = Math.max(0, Math.min(level.width - 1, Math.floor((s.p.x + s.p.w / 2) / T)));
    const ty = Math.max(0, Math.min(level.height - 1, Math.floor((s.p.y + s.p.h - 1) / T)));
    let d = dist[ty][tx];
    if (d === Infinity) d = 999;
    const b = s.world.boss;
    // While a boss can be stomped, head for the top of the boss instead of the data center.
    const aim = b && b.stompTarget && b.stompTarget();
    if (aim) d = Math.hypot(s.p.x + s.p.w / 2 - aim.x, s.p.y + s.p.h - aim.y) / T;
    return -d + (b ? b.progress() * 1000 : 0);
  }
  // Two moments count as "the same spot" if the player is in the same place and the obstacles
  // nearby are in roughly the same state (so waiting for a platform or a flame counts as new).
  function keyOf(s) {
    const b = s.world.boss;
    const parts = [Math.floor(s.p.x / 16), Math.floor(s.p.y / 16), s.p.onGround ? 1 : 0, b ? Math.floor(b.progress()) + b.state + (b.phase || "") + (b.hurtTimer > 0 ? "h" : "") : ""];
    if (b && b.stompTarget && b.stompTarget()) parts.push("b" + Math.floor(b.x / 48) + "/" + Math.floor(b.y / 48));
    if (b && b.fire) parts.push(b.fire > 0 ? "fw" : "fo"); // SatAIn drawing breath / breathing fire
    for (const e of s.world.entities) {
      if (Math.abs(e.x - s.p.x) > 10 * T || Math.abs(e.y - s.p.y) > 8 * T) continue;
      if (e.type === "platform") parts.push(Math.round(e.x / 24) + "/" + Math.round(e.y / 24));
      else if (e.type === "flamejet") parts.push(e.phase[0]);
      else if (e.type === "firebar") parts.push(Math.floor(((e.angle % (2 * Math.PI)) / (2 * Math.PI)) * 6));
      else if (e.type === "crusher" || e.type === "crumble" || e.type === "servitor") parts.push(e.state[0]);
      else if (e.type === "enemy") parts.push(e.state[0] + Math.floor(e.x / 64));
      else if (e.type === "train") parts.push("t" + e.state[0]);
      else if (e.type === "fallingtree") parts.push("f" + e.state[0]);
      else if (e.type === "gear" || e.type === "buzzbit" || e.type === "gputhrower" || e.type === "spikethrower" || e.type === "hammerthrower" || e.type === "stomper")
        parts.push(e.type[0] + e.state[0] + Math.floor(e.x / 32) + "/" + Math.floor(e.y / 32));
      else if (e.type === "hopper" || e.type === "rambot" || e.type === "lavafish") parts.push(e.type[0] + (e.mode ? e.mode[0] : e.state[0]) + Math.floor(e.x / 32) + "/" + Math.floor(e.y / 32));
      else if (e.type === "turret") parts.push("u" + Math.floor(e.timer * 3));
      else if (e.type === "humanity") parts.push("y" + Math.floor(e.x / 32));
      else if (e.type === "oncoming" || e.type === "shot" || e.type === "drone" || e.type === "tentacle" || e.minion)
        parts.push(e.type[0] + Math.floor(e.x / 48) + "/" + Math.floor(e.y / 48) + (e.state ? e.state[0] : ""));
    }
    // Trains coming from off-screen to the right still matter.
    for (const e of s.world.entities) if (e.type === "oncoming" && Math.abs(e.x - s.p.x) > 10 * T) parts.push("o" + Math.floor(e.x / 128));
    return parts.join(",");
  }
  // Boss fights go in stages (a stomp landed, a switch pressed, a phase passed...). Once the robot has
  // plenty of different moments at the newest stage, it forgets the moments from earlier stages:
  // that keeps it focused on finishing the fight, and stops it running out of memory.
  const stageCount = new Map();
  let topStage = -Infinity;
  const STAGE_KEEP = 300;
  const STUCK_AFTER = 60000; // tries without getting any further before going back a stage
  // On ordinary levels the stages are the checkpoints: a stage is passed once the robot is a couple
  // of tiles closer to the goal than that checkpoint.
  const checkpointDist = level.objects
    .filter((o) => o.type === "checkpoint")
    .map((o) => dist[Math.min(level.height - 1, o.y)][o.x])
    .filter((d) => d !== Infinity);
  function stageOf(s) {
    const b = s.world.boss;
    if (b) return Math.floor(b.progress());
    const tx = Math.max(0, Math.min(level.width - 1, Math.floor((s.p.x + s.p.w / 2) / T)));
    const ty = Math.max(0, Math.min(level.height - 1, Math.floor((s.p.y + s.p.h - 1) / T)));
    const d = dist[ty][tx];
    if (d === Infinity) return 0;
    let n = 0;
    for (const c of checkpointDist) if (d < c - 2) n++;
    return n;
  }
  // Sometimes every moment at the newest stage turns out to be a dead end (say, the robot ran past
  // the last safe platform with a train already on its way). So the stage before is kept as a
  // backup: if the robot stops getting anywhere, it goes back to the backup and never drops that stage again.
  let backup = null;
  const neverDrop = new Set();
  let lastGain = 0;
  let now = 0;
  function settled(stage) {
    return !neverDrop.has(stage) && (stageCount.get(stage) || 0) >= STAGE_KEEP;
  }
  function add(s, parent, macro) {
    const k = keyOf(s);
    if (cells.has(k)) return false;
    const stage = stageOf(s);
    if (stage < topStage && settled(topStage)) return false; // an old stage we've moved on from
    const node = { s, parent, macro, score: progress(s), chosen: 0, key: k, stage };
    cells.set(k, node);
    list.push(node);
    stageCount.set(stage, (stageCount.get(stage) || 0) + 1);
    if (stage > topStage) topStage = stage;
    if (stage === topStage && !neverDrop.has(stage) && stageCount.get(stage) === STAGE_KEEP) {
      const keep = [];
      const dropped = [];
      for (const n of list) {
        if (n.stage < topStage) {
          cells.delete(n.key);
          dropped.push(n);
        } else keep.push(n);
      }
      if (dropped.length) {
        // only the newest backup keeps its saved moments; older ones keep just their moves
        // (later moments still need those to replay the route)
        if (backup) for (const n of backup.nodes) n.s = null;
        backup = { nodes: dropped, stage: topStage };
        list.length = 0;
        for (const n of keep) list.push(n);
        lastGain = now;
      }
    }
    return true;
  }
  function goBack() {
    // Throw away the stuck stage and carry on from the one before it.
    const stuck = backup.stage;
    const keep = [];
    for (const n of list) {
      if (n.stage >= stuck) {
        cells.delete(n.key);
        n.s = null;
      } else keep.push(n);
    }
    list.length = 0;
    for (const n of keep) list.push(n);
    for (const n of backup.nodes) {
      cells.set(n.key, n);
      list.push(n);
    }
    stageCount.clear();
    for (const n of list) stageCount.set(n.stage, (stageCount.get(n.stage) || 0) + 1);
    neverDrop.add(stuck);
    topStage = -Infinity;
    best = list[0];
    for (const n of list) {
      if (n.stage > topStage) topStage = n.stage;
      if (n.score > best.score) best = n;
    }
    backup = null;
    lastGain = now;
  }
  add({ p: p0, world: world0 }, null, []);
  let best = list[0];

  for (let it = 0; it < tries; it++) {
    now = it;
    // Pick where to explore from: usually one of the most-advanced spots, sometimes anywhere.
    let node;
    if (rng() < 0.65) {
      // Prefer spots where the player is standing (falling spots often end in death),
      // and slowly lose interest in spots we've already tried a lot.
      if (it % 200 === 0) list.sort((a, b) => b.score - (b.s.p.onGround ? 0 : 3) - b.chosen * 0.02 - (a.score - (a.s.p.onGround ? 0 : 3) - a.chosen * 0.02));
      const top = Math.min(list.length, 40);
      node = list[Math.floor(Math.pow(rng(), 2) * top)];
    } else {
      node = list[Math.floor(rng() * list.length)];
    }
    if (!node) throw new Error("solver bug: empty pick, list " + list.length + " top " + topStage + " counts " + JSON.stringify([...stageCount]));
    node.chosen++;
    const s = cloneState(node.s, level);
    const macro = randomMacro();
    let ok = true,
      won = false,
      used = 0;
    for (const m of macro) {
      used++;
      if (s.world.playStep(s.p, toInput(m), DT)) {
        // died or lost a heart: the robot only counts wins where it never gets hit
        ok = false;
        break;
      }
      if ((!s.world.boss && s.world.reachedGoal(s.p)) || s.world.bossDefeated) {
        won = true;
        break;
      }
    }
    if (!ok) continue;
    const used_macro = macro.slice(0, used);
    if (won) {
      const inputs = [];
      for (let n = node; n; n = n.parent) inputs.unshift(...n.macro);
      inputs.push(...used_macro);
      return { inputs, iterations: it, cells: list.length };
    }
    if (add(s, node, used_macro) && (!best.s || list[list.length - 1].score > best.score)) {
      best = list[list.length - 1];
      lastGain = it;
    }
    if (backup && it - lastGain > STUCK_AFTER) goBack();
  }
  const bp = best.s.p;
  if (process.env.SOLVE_DEBUG) {
    const byProg = {};
    list.forEach((n) => { const b = n.s.world.boss; const k = b ? b.progress() : 0; byProg[k] = (byProg[k] || 0) + 1; });
    console.log("debug: best score", best.score, "cells by boss progress", JSON.stringify(byProg));
    const deaths = {};
    console.log("debug: best hearts", bp.hearts, "phase", best.s.world.boss && best.s.world.boss.phase, best.s.world.entities.filter((e) => e.type === "switch").map((e) => Math.floor(e.x / 32) + "," + Math.floor(e.y / 32) + ":" + e.state).join(" "));
  }
  return { error: "not solved", bestTile: [Math.floor(bp.x / T), Math.floor(bp.y / T)], cells: list.length };
}

const outDir = path.join(__dirname, "..", "tests", "solutions");
fs.mkdirSync(outDir, { recursive: true });
let failed = 0;
for (const name of J.save.CAMPAIGN) {
  if (filter && !name.startsWith(filter)) continue;
  const data = J.builtInLevels.find((l) => l.name === name);
  if (!data) {
    console.log("MISSING  " + name);
    failed++;
    continue;
  }
  const t0 = Date.now();
  const r = solve(data);
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  if (r.error) {
    console.log(`FAILED   ${name}: ${r.error}${r.bestTile ? " (got as far as tile " + r.bestTile + ")" : ""}  [${secs}s]`);
    failed++;
    continue;
  }
  const check = startAt ? { won: true } : replay(J, data, r.inputs);
  if (!check.won) {
    console.log(`FAILED   ${name}: solution did not replay (${check.reason})`);
    failed++;
    continue;
  }
  if (startAt) {
    console.log(`solved   ${name} from tile ${startAt} (not saved, because it didn't start at the player start)`);
    continue;
  }
  const file = findLevelFile(name);
  fs.writeFileSync(
    path.join(outDir, path.basename(file, ".js") + ".json"),
    JSON.stringify({ level: name, frames: r.inputs.length, inputs: encodeInputs(r.inputs) }) + "\n"
  );
  console.log(`solved   ${name} in ${(r.inputs.length / 60).toFixed(1)}s of play  [${secs}s, ${r.cells} spots]`);
}
process.exit(failed ? 1 : 0);
