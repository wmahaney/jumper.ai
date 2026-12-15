// The source of every built-in level. Run "node tools/levelgen/build.js" to rewrite levels/*.js
// from this file, then "npm run solve" to prove each one can still be beaten.
//
// Rules of thumb (John Henry jumps about 3.6 tiles up; about 7 tiles across at a run, 11 at full sprint):
//   - Rail spikes (type "coin") are a GUIDE: an arc over each gap, a line up to each climb.
//   - One halfway marker per level (lib.js drops any extras).
//   - No spikes hanging in the open sky, and no jump that forces a hit.
//   - Few flame jets. Fire bars sit low enough that their sweep crosses your path.
const { Lvl } = require("./lib.js");
const L = [];

// ---------------- Boss arena template ----------------
// A short approach at a high floor, the halfway marker, then a drop into a walled arena (no way back up).
// The mainframe John Henry smashes after the fight stands at the left end of the arena.
function arenaLevel(name, theme, file, blurb) {
  const H = 17, AX = 30, AW = 32; // arena inside: x = AX .. AX+AW-1
  const l = new Lvl(name, AX + AW + 2, H, theme, file, blurb);
  l.ground(0, AX - 1, 10);
  l.box(AX + AW, 0, AX + AW + 1, H - 1); // right wall
  l.ground(AX, AX + AW - 1, 15); // arena floor
  l.o("spawn", 2, 9);
  l.cp(AX - 3, 9);
  l.o("mainframe", AX + 1, 8);
  return l;
}

// Vertical climbs: a list of ledges, each 3 rows above the last (or "up" rows).
//   kind: "-" cloud/one-way (default), "crumble", "plat" (moving, to toX/toY), or any block character
//   add:  [[type, dx, dy, extra], ...] objects placed relative to the ledge (dy default -1 = standing on it)
function climb(l, row, steps) {
  for (const s of steps) {
    row -= s.up || 3;
    const w = s.w || 3;
    if (s.kind === "crumble") l.crumbles(s.x, s.x + w - 1, row);
    else if (s.kind === "plat") l.plat(s.x, row, s.toX ?? s.x, row + (s.dy || 0));
    else l.row(s.x, row, s.str || (s.kind || "-").repeat(w));
    if (!s.plain) l.o("coin", s.x + Math.floor(w / 2), row - 2);
    (s.add || []).forEach(([type, dx, dy, extra]) => l.o(type, s.x + dx, row + (dy ?? -1), extra || {}));
    if (s.cp) l.cp(s.x + 1, row - 1);
  }
  return row;
}

// =====================================================================
// WORLD 1: THE DESERT LINE  (gentle: few enemies, first gaps and hazards)
// =====================================================================
{
  const l = new Lvl("1-1: The Rail Yard", 124, 17, "desert", "w1-1-rail-yard",
    "The first level: a gentle start with a few sweeper bots, a servitor, gaps and a crumbling bridge, ending at a data center to smash.");
  l.o("spawn", 3, 14);
  l.ground(0, 123);
  l.hop(7, 10, 14, 1);
  l.enemy(17, 14);
  l.box(22, 13, 22, 14, "B"); // a crate to hop
  l.row(25, 11, "-----").coins(26, 10, 3);
  l.pit(31, 33);
  l.enemy(37, 14).serv(41, 14);
  l.pit(46, 48);
  l.box(50, 13, 57, 14, "B").enemy(54, 12); // a low boxcar with a robot on top
  l.clear(59, 15, 63, 16).crumbles(59, 63, 15).coins(59, 13, 5); // crumbling bridge
  l.cp(66, 14);
  l.row(73, 12, "---").row(77, 9, "---").coins(77, 8, 3).o("coin", 74, 11);
  l.row(84, 14, "^^^").hop(83, 87, 15);
  l.serv(92, 14);
  l.clear(99, 15, 107, 16).plat(99, 13, 105, 13).coins(100, 11, 7); // first moving platform
  l.finish(114, 15);
  L.push(l);
}
{
  const l = new Lvl("1-2: Dust Devil Flats", 160, 17, "desertwork", "w1-2-dust-devil-flats",
    "Bigger gaps, a bounce pad, the first spike pits and a crumbling bridge.");
  l.o("spawn", 3, 14);
  l.ground(0, 159);
  l.coins(8, 13, 3).enemy(16, 14);
  l.box(23, 13, 31, 14).enemy(28, 12); // step up
  l.pit(32, 35);
  l.set(41, 14, "J").coins(41, 11, 1).coins(41, 9, 1).coins(41, 7, 1); // bounce pad: the spikes show how high
  l.enemy(47, 14);
  l.trap(53, 56);
  l.serv(64, 14).enemy(69, 14).enemy(72, 14);
  l.clear(75, 15, 80, 16).crumbles(75, 80, 15).coins(75, 13, 6); // crumbling bridge over a pit
  l.cp(83, 14);
  l.row(86, 11, "-----").coins(87, 10, 3);
  l.enemy(88, 14).enemy(95, 14);
  l.box(101, 14, 102, 14).box(103, 13, 104, 14).box(105, 12, 106, 14, "B"); // stairs up
  l.clear(107, 15, 110, 16).box(111, 12, 112, 14).hop(107, 110, 12);
  l.enemy(119, 14);
  l.trap(126, 129);
  l.serv(134, 14).enemy(138, 14);
  l.finish(146, 15);
  L.push(l);
}
{
  const l = new Lvl("1-3: Water Tower Junction", 170, 17, "desertbusy", "w1-3-water-tower-junction",
    "Climb the water tower scaffolds, ride the first moving platforms and meet the first fire bar.");
  l.o("spawn", 3, 14);
  l.ground(0, 169);
  l.row(10, 12, "---").row(14, 9, "---").row(18, 12, "---"); // water tower scaffold
  l.o("coin", 11, 11).coins(14, 8, 3).o("coin", 19, 11);
  l.enemy(22, 14).enemy(27, 14);
  l.trap(31, 34);
  l.jet(41, 14, "up").enemy(45, 14);
  l.clear(49, 15, 60, 16).plat(50, 13, 57, 13).coins(51, 11, 8); // first moving platform over a wide gap
  l.serv(66, 14).enemy(71, 14).enemy(77, 14);
  l.box(81, 13, 83, 14, "B").box(84, 11, 86, 14, "B");
  l.clear(87, 13, 92, 16).crumbles(87, 92, 11).coins(87, 9, 6);
  l.box(93, 13, 110, 14);
  l.cp(95, 12);
  l.o("firebar", 103, 10); // first fire bar: its sweep crosses the path, so time your run
  l.enemy(108, 12);
  l.trap(111, 114);
  l.clear(126, 15, 130, 16).plat(126, 14, 126, 9).o("coin", 127, 12).o("coin", 127, 10).o("coin", 127, 8); // lift to a high ledge
  l.box(131, 10, 145, 14);
  l.enemy(136, 9).enemy(141, 9);
  l.o("coin", 146, 11).o("coin", 147, 12).o("coin", 148, 13);
  l.serv(152, 14);
  l.finish(157, 15);
  L.push(l);
}
{
  // The Tech CEO stands on a pedestal too tall to jump onto from the floor: ride the moving platform
  // (or bounce off one of his drones) to land on him. The wall behind him means you can't get stuck there.
  const l = arenaLevel("1-4: Boss - The Tech CEO", "desert", "w1-4-boss-tech-ceo",
    "The Tech CEO: stands on his pedestal sending out drones and minions. Ride the moving platform (or bounce on a drone) to land on him. Each hit makes him put up a 3-second bubble shield, throw you back and fire more drones. 3 hits.");
  l.coins(8, 8, 4); // no enemies on the way in
  l.box(49, 12, 51, 14, "B"); // pedestal
  l.box(52, 0, 61, 14, "B"); // solid wall behind him
  l.o("boss", 49, 10);
  l.plat(37, 12, 43, 12); // slides left and right
  L.push(l);
}

// =====================================================================
// WORLD 2: THE CANYON LINE  (trains; the rail gang throws spikes and hammers; drones)
// =====================================================================
{
  const l = new Lvl("Bonus: Red Rock Pass", 180, 20, "canyon", "bonus-red-rock-pass",
    "A bonus level (not part of the main game): up and down the canyon cliffs, with spike pits and a flame jet in the rock.");
  const F = 18; // normal floor row
  l.o("spawn", 3, F - 1);
  l.ground(0, 18, F);
  l.ground(19, 24, 15).ground(25, 30, 12); // cliffs up
  l.enemy(27, 11);
  l.ground(35, 44, 12).hop(31, 34, 12); // gap 31-34
  l.o("hopper", 40, 11);
  l.ground(45, 60, 16).enemy(50, 15).o("skydrone", 55, 10);
  l.ground(61, 65, 19).row(61, 18, "^^^^^").hop(61, 65, 16); // spike pit
  l.ground(66, 76, 16);
  l.box(70, 14, 70, 15, "B").jet(70, 13, "up");
  l.ground(77, 90, 13);
  l.serv(82, 12).enemy(86, 12).enemy(89, 12);
  l.ground(95, 104, 13).hop(91, 94, 13); // gap 91-94
  l.cp(96, 12);
  l.o("firebar", 101, 10);
  l.ground(105, 109, 19).row(105, 18, "^^^^^").hop(105, 109, 13);
  l.ground(110, 125, 15);
  l.o("spikethrower", 116, 14).o("hammerthrower", 122, 14);
  l.ground(130, 140, 12).hop(126, 129, 13); // gap 126-129 up onto a ledge
  l.enemy(133, 11).enemy(137, 11);
  l.ground(141, 150, F).row(144, 13, "---").coins(144, 12, 3);
  l.serv(147, F - 1);
  l.ground(155, 179, F).hop(151, 154, F); // gap 151-154
  l.enemy(158, F - 1).enemy(161, F - 1);
  l.finish(166, F);
  L.push(l);
}
{
  const l = new Lvl("Bonus: The Long Trestle", 190, 18, "canyon", "bonus-long-trestle",
    "A bonus level (not part of the main game): a rickety railroad bridge over a bottomless canyon: narrow beams, crumbling ties and moving platforms.");
  l.o("spawn", 3, 12);
  l.ground(0, 12, 13);
  // the trestle: one-way beams with gaps, held up by nothing at all
  l.row(13, 13, "------").row(23, 13, "-----").enemy(25, 12).hop(19, 22, 13);
  l.crumbles(31, 35, 13).hop(28, 30, 13);
  l.row(39, 13, "------").enemy(42, 12).hop(36, 38, 13);
  l.ground(48, 54, 13).hop(45, 47, 13);
  l.plat(56, 13, 62, 13).coins(57, 11, 6);
  l.row(68, 13, "----").row(75, 11, "----").row(82, 13, "----");
  l.coins(75, 10, 4);
  l.enemy(83, 12);
  l.ground(89, 96, 13).cp(91, 12);
  l.plat(98, 13, 98, 8).row(103, 8, "-----").plat(110, 8, 117, 12);
  l.o("coin", 99, 11).o("coin", 99, 9).coins(103, 7, 5);
  l.ground(122, 130, 13).serv(126, 12);
  l.crumbles(131, 142, 13);
  l.o("firebar", 137, 10);
  l.ground(143, 150, 13);
  l.row(154, 13, "---").row(161, 13, "---").enemy(162, 12).row(168, 13, "---");
  l.hop(151, 153, 13).hop(157, 160, 13).hop(164, 167, 13);
  l.ground(173, 189, 13);
  l.finish(177, 13);
  L.push(l);
}
{
  // Walking the line: trains come roaring down the track from the right. Each yellow "!" marker in the
  // editor is an oncoming train: when you reach it, the horn sounds. Get up on a platform before it arrives.
  // The rail spikes sit on the platforms: follow them to safety.
  const l = new Lvl("2-1: Down the Line", 200, 17, "canyonday", "w2-1-down-the-line",
    "Walk the railroad through the canyon. When the horn sounds, a train is coming: climb onto a platform before it gets to you. Drones patrol overhead.");
  l.o("spawn", 3, 14);
  l.ground(0, 199);
  l.enemy(12, 14);
  l.row(20, 12, "-------").coins(21, 11, 5).o("train", 23, 14); // first train: plenty of time
  l.enemy(32, 14);
  l.pit(45, 49);
  l.o("skydrone", 52, 8);
  l.row(57, 12, "------").coins(58, 11, 4).enemy(59, 11).o("train", 60, 14); // a robot on the platform
  l.serv(72, 14);
  l.row(80, 12, "---------").coins(81, 11, 7).o("train", 82, 14).o("train", 87, 14); // two trains in a row
  l.cp(96, 14);
  l.row(98, 12, "----"); // a second chance if you left the last platform too early
  l.pit(104, 108);
  l.o("spikethrower", 116, 14);
  l.row(124, 12, "---").coins(124, 11, 3).o("train", 125, 14); // a small platform
  l.o("skydrone", 131, 7);
  l.row(137, 12, "----").row(142, 9, "---").o("train", 139, 14).coins(137, 11, 4).coins(142, 8, 3);
  l.pit(149, 153);
  l.o("hammerthrower", 159, 14);
  l.row(166, 12, "-----").coins(167, 11, 3).o("train", 168, 14);
  l.finish(182, 15);
  L.push(l);
}
{
  // On top of a moving train in the daytime. Fall between the cars and the wheels get you.
  const l = new Lvl("2-2: The Noon Freight", 200, 17, "canyonday", "w2-2-noon-freight",
    "Ride an AI freight train across the canyon in broad daylight. Jump from car to car past the rail gang and their drones. Fall off and the wheels get you.");
  l.train = true;
  const tops = [];
  const car = (x0, x1, top) => { l.box(x0, top, x1, 15, "B"); tops.push([x0, x1, top]); return l; };
  car(0, 10, 13).o("spawn", 2, 12);
  car(14, 24, 12).enemy(19, 11);
  car(28, 38, 13).enemy(34, 12);
  car(42, 52, 14).serv(45, 13).enemy(49, 13);
  car(56, 66, 12).o("skydrone", 61, 6);
  car(70, 80, 13).enemy(72, 12).o("hammerthrower", 78, 12);
  car(84, 94, 12).crumbles(87, 89, 11);
  car(98, 108, 14).cp(99, 13).jet(103, 13, "up");
  car(112, 122, 12).serv(118, 11);
  car(127, 137, 13).o("spikethrower", 134, 12);
  car(141, 151, 12).o("skydrone", 146, 6);
  car(155, 165, 13).enemy(161, 12);
  car(169, 199, 11).box(190, 9, 191, 10, "B"); // the locomotive
  // an arc of rail spikes over every gap between cars
  for (let i = 0; i + 1 < tops.length; i++) l.hop(tops[i][1] + 1, tops[i + 1][0] - 1, Math.min(tops[i][2], tops[i + 1][2]), 1);
  l.o("goal", 174, 10).o("datacenter", 180, 7);
  L.push(l);
}
{
  // A level on top of a moving train at night: the scenery rushes past ("train": true).
  const l = new Lvl("2-3: The Midnight Express", 192, 17, "canyon", "w2-3-midnight-express",
    "On top of a speeding AI freight train at night: jump from car to car, past the rail gang, drones, a steam vent and a coal fire, to the engine.");
  l.train = true;
  const tops = [];
  const car = (x0, x1, top) => { l.box(x0, top, x1, 15, "B"); tops.push([x0, x1, top]); return l; };
  car(0, 9, 13).box(4, 11, 6, 12, "B"); // caboose
  l.o("spawn", 2, 12);
  car(13, 23, 12).enemy(18, 11);
  car(27, 37, 14).serv(30, 13).enemy(34, 13); // flatcar
  car(41, 50, 13).jet(46, 12, "up"); // tank car with a steam vent
  car(54, 64, 12).enemy(59, 11).o("spikethrower", 63, 11);
  car(68, 79, 14).crumbles(71, 73, 13).row(76, 13, "^^"); // flatcar with loose crates and scrap
  car(83, 94, 12).cp(84, 11).o("skydrone", 90, 6); // boxcar
  car(98, 108, 14).box(98, 12, 98, 13, "B").box(108, 12, 108, 13, "B").row(99, 13, "FFFFFFFFF"); // gondola full of burning coal
  l.row(100, 10, "--").row(105, 10, "--").coins(100, 9, 2).coins(105, 9, 2);
  car(112, 122, 12).serv(117, 11).o("hammerthrower", 120, 11);
  car(126, 137, 13).o("skydrone", 131, 7).enemy(134, 12);
  car(141, 152, 12).o("firebar", 147, 9); // a low fire bar: wait for it to swing past
  car(156, 166, 13).enemy(159, 12).enemy(163, 12); // coal tender
  // the locomotive, with the AI's data center riding on the cab roof
  car(170, 182, 11).box(183, 12, 190, 15, "B").box(188, 9, 189, 11, "B");
  for (let i = 0; i + 1 < tops.length; i++) {
    if (tops[i][0] === 98 || tops[i + 1][0] === 98) continue; // the coal car has its own trail
    l.hop(tops[i][1] + 1, tops[i + 1][0] - 1, Math.min(tops[i][2], tops[i + 1][2]), 1);
  }
  l.o("goal", 173, 10).o("datacenter", 177, 7);
  L.push(l);
}
{
  const l = new Lvl("Bonus: Midnight Mine", 200, 17, "canyon", "bonus-midnight-mine",
    "A bonus level (not part of the main game): into an old mine under the canyon: crushers, fire bars in tight tunnels and fire pits.");
  l.o("spawn", 3, 14);
  l.ground(0, 199);
  l.box(14, 0, 199, 7); // mine ceiling
  l.enemy(20, 14);
  l.o("crusher", 26, 8).o("crusher", 34, 8);
  l.trap(44, 47, "F");
  l.o("firebar", 54, 11);
  l.serv(60, 14).o("rambot", 65, 14);
  l.trap(71, 75, "F");
  l.o("crusher", 84, 8).o("crusher", 88, 8).o("crusher", 92, 8);
  l.box(98, 12, 101, 14, "B").o("firebar", 99, 11);
  l.trap(104, 108, "F");
  l.cp(111, 14);
  l.o("turret", 118, 8, { dir: "down" }).o("turret", 126, 8, { dir: "down" });
  l.enemy(119, 14).o("hopper", 124, 14);
  l.clear(130, 15, 134, 15).row(130, 16, "FFFFF").crumbles(130, 134, 14).coins(130, 12, 5);
  l.o("firebar", 140, 11).o("firebar", 148, 11);
  l.o("crusher", 158, 8).serv(164, 14).o("crusher", 167, 8);
  l.trap(172, 176, "F");
  l.clear(178, 0, 199, 7); // out of the mine
  l.finish(184, 15);
  L.push(l);
}
{
  // The Machine: a race, in split screen. The top lane (rows 0-12) is The Machine's: it drives right,
  // laying track over the gaps, and reaches the end when time runs out. The bottom lane (rows 14-29) is
  // John Henry's: collect rail spikes (1 point) and rail ties (5 points) to get 100 points in time.
  // Two kinds of 16-tile stretch, taking turns (about 150 points in all):
  //   A: 4 spikes on the ground, 3 on a low ledge, a tie on a high ledge, then a spike strip.
  //   B: an arc of 5 spikes over a spike strip, a tie on a low ledge, 3 spikes on a high ledge.
  const W = 208, H = 30, END = 200;
  const l = new Lvl("2-4: Boss - The Machine", W, H, "canyon", "w2-4-boss-the-machine",
    "The Machine: a race, man against machine. In split screen, The Machine lays track along the top while John Henry runs the bottom lane collecting rail spikes (1 point) and rail ties (5 points). Get 100 points before The Machine finishes its line.");
  l.box(0, 10, W - 1, 13); // The Machine's track bed, and the ceiling over John Henry's lane
  for (let g = 18; g < W - 12; g += 24) l.clear(g, 10, g + 3, 12); // gaps it lays track over
  l.ground(0, W - 1, 27); // John Henry's lane floor
  l.box(0, 14, 0, 26).box(W - 1, 14, W - 1, 26); // lane walls
  l.o("boss", 3, 8);
  l.o("spawn", 3, 26);
  let n = 0;
  for (let X = 8; X + 16 <= END - 6; X += 16, n++) {
    if (n % 2 === 0) {
      for (let i = 0; i < 4; i++) l.o("racespike", X + i, 26);
      l.row(X + 5, 24, "-----");
      for (let i = 0; i < 3; i++) l.o("racespike", X + 6 + i, 23);
      l.row(X + 10, 21, "----");
      l.o("racetie", X + 11, 20);
      l.row(X + 14, 26, "^");
    } else {
      l.row(X + 2, 26, "^^^");
      [25, 24, 23, 24, 25].forEach((y, i) => l.o("racespike", X + 1 + i, y));
      l.row(X + 8, 24, "-----");
      l.o("racetie", X + 10, 23);
      l.row(X + 12, 21, "----");
      for (let i = 0; i < 3; i++) l.o("racespike", X + 12 + i, 20);
    }
  }
  l.o("mainframe", END - 5, 20);
  L.push(l);
}

// =====================================================================
// WORLD 3: THE JUNGLE  (lumberjack robots, hoppers, falling trees, buzz bits)
// =====================================================================
{
  const l = new Lvl("3-1: Overgrown Line", 200, 22, "jungle", "w3-1-overgrown-line",
    "The railroad vanishes into the jungle. Bounce up into the canopy and back down, past the first hoppers.");
  const F = 20;
  l.o("spawn", 3, F - 1);
  l.ground(0, 25, F);
  l.enemy(14, F - 1).o("hopper", 20, F - 1);
  l.set(24, F - 1, "J").o("coin", 24, 16).o("coin", 25, 14).o("coin", 27, 12);
  l.row(27, 13, "------").row(35, 11, "-----").coins(35, 10, 5).row(42, 13, "------"); // canopy
  l.enemy(29, 12).enemy(44, 12);
  l.ground(26, 47, F + 1).row(26, F, "^".repeat(22)); // spikes under the canopy
  l.ground(48, 64, F);
  l.o("coin", 48, 15).o("coin", 49, 17);
  l.serv(56, F - 1).o("hopper", 61, F - 1);
  l.ground(69, 73, 17).ground(78, 82, 14).ground(87, 94, 17); // tree stumps
  l.hop(65, 68, 17).hop(74, 77, 14).hop(83, 86, 14);
  l.enemy(90, 16);
  l.ground(95, 110, F).cp(96, F - 1);
  l.o("crusher", 100, 13).o("crusher", 104, 13);
  l.box(98, 12, 108, 12, "B");
  l.set(110, F - 1, "J").o("coin", 110, 16).o("coin", 111, 14).o("coin", 113, 12);
  l.ground(111, 131, F + 1).row(111, F, "^".repeat(21));
  l.row(112, 13, "-----").row(120, 14, "-----").enemy(122, 13).row(127, 13, "----");
  l.hop(117, 119, 14, 1).hop(125, 126, 14, 1);
  l.ground(132, 150, 14);
  l.serv(140, 13).o("hopper", 146, 13);
  l.ground(151, 199, F);
  l.ground(155, 159, F + 1).clear(155, F, 159, F).row(155, F, "^^^^^").hop(155, 159, F);
  l.enemy(165, F - 1).o("hopper", 172, F - 1);
  l.finish(184, F);
  L.push(l);
}
{
  // The loggers have arrived: stumps, smoke, lumberjack robots, buzz bits, and trees that come
  // crashing down when you get close (wait for them, or run under before they land).
  const l = new Lvl("3-2: Timber Road", 200, 17, "junglecut", "w3-2-timber-road",
    "The logging robots are cutting their way into the jungle. Watch out for trees coming down (TIMBER!) and buzz bits: drones with saw blades.");
  const tree = (x, dir = "left") => l.o("fallingtree", x, 14, { dir });
  l.o("spawn", 3, 14);
  l.ground(0, 199);
  l.enemy(12, 14);
  tree(22);
  l.pit(30, 34);
  l.o("buzzbit", 44, 13, { toX: 52, toY: 13 });
  tree(58).serv(62, 14);
  l.pit(66, 70);
  l.o("hopper", 78, 14);
  tree(86).enemy(92, 14).enemy(96, 14);
  l.cp(103, 14);
  l.o("buzzbit", 112, 9, { toX: 112, toY: 13 });
  l.pit(118, 122);
  l.o("hopper", 126, 14);
  tree(132);
  tree(139).serv(144, 14);
  l.pit(150, 154);
  l.o("buzzbit", 149, 9, { toX: 156, toY: 9 });
  tree(164, "right").enemy(171, 14);
  l.finish(182, 15);
  L.push(l);
}
{
  const l = new Lvl("3-3: Rusted Temple", 210, 17, "junglecleared", "w3-3-rusted-temple",
    "The jungle is gone: an old temple stands in a clear-cut wasteland of stumps, smog and brown, polluted water. Crushers, crumbling floors, a fire bar and ram bots.");
  l.o("spawn", 3, 14);
  l.ground(0, 209);
  l.box(12, 0, 209, 6, "B");
  l.trap(8, 10, "W"); // a puddle of runoff
  l.enemy(16, 14).o("crusher", 22, 7).o("crusher", 27, 7);
  l.trap(32, 36);
  l.box(39, 13, 40, 14, "B"); // a fallen pillar: hop it
  l.clear(48, 15, 55, 16).crumbles(48, 55, 15).coins(48, 13, 8);
  l.row(49, 7, "vvvvvv"); // spikes on the ceiling over the bridge: don't jump
  l.serv(60, 14).o("rambot", 67, 14);
  l.o("crusher", 75, 7).o("crusher", 79, 7).o("crusher", 83, 7);
  l.box(92, 13, 95, 14, "B"); // a low block
  l.cp(97, 14);
  l.trap(101, 105, "W");
  l.o("firebar", 111, 11);
  l.o("stomper", 117, 14);
  l.box(123, 13, 124, 14, "B");
  l.box(130, 7, 131, 11, "B").set(130, 12, "v").set(131, 12, "v"); // a spiked ceiling block: walk under, don't jump
  l.clear(135, 15, 140, 16).crumbles(135, 140, 15).coins(135, 13, 6);
  l.jet(145, 14, "up").o("hopper", 150, 14);
  l.o("buzzbit", 155, 13, { toX: 162, toY: 13 });
  l.o("crusher", 158, 7).serv(164, 14).o("crusher", 167, 7);
  l.trap(171, 175, "W");
  l.clear(180, 0, 209, 6);
  l.finish(190, 15);
  L.push(l);
}
{
  // The Clear-Cutter drives round the edge of the arena. Stay on the platforms when it sweeps the floor,
  // and mind the buzz bits patrolling between them.
  const l = arenaLevel("3-4: Boss - The Clear-Cutter", "junglecleared", "w3-4-boss-clear-cutter",
    "The Clear-Cutter: races round the edge of the arena throwing rolling logs, and stops on the floor to use its flamethrower, while saw drones patrol, volleys of saw blades fly across the arena (a buzzsaw bullet hell) and it keeps popping out more buzz drones. It can't be hurt until its fuel runs out (60 seconds); then stomp it.");
  // (no enemies or traps on the way in)
  l.row(37, 12, "-----").row(52, 12, "-----").row(44, 9, "------");
  l.o("buzzbit", 37, 7, { toX: 41, toY: 7 }).o("buzzbit", 56, 7, { toX: 52, toY: 7 });
  l.o("buzzbit", 46, 11, { toX: 46, toY: 14 });
  l.o("boss", 58, 13);
  L.push(l);
}

// =====================================================================
// WORLD 4: THE FACTORY  (lava and lava fish, gears, ram bots, the lights go out)
// =====================================================================
{
  const l = new Lvl("4-1: Smelter Floor", 210, 17, "factory", "w4-1-smelter-floor",
    "Molten metal pools with lava fish leaping out of them, moving platforms and giant gears across the smelter. Don't touch the gears: one touch and you're done.");
  const fish = (x, height) => l.o("lavafish", x, 15, { height });
  l.o("spawn", 3, 14);
  l.ground(0, 209);
  l.enemy(12, 14).enemy(16, 14);
  l.trap(21, 24, "F"); // 4 wide: an easy first jump
  l.jet(33, 14, "up").o("rambot", 38, 14);
  l.trap(41, 60, "F");
  l.objs = l.objs.filter((o) => !(o.type === "coin" && o.x >= 41 && o.x <= 60)); // (this pool is crossed on platforms, not jumped)
  l.plat(42, 13, 48, 13).box(53, 13, 54, 13, "B").plat(56, 13, 57, 13);
  l.coins(43, 11, 3).coins(48, 11, 3).coins(53, 11, 2).coins(57, 11, 3);
  fish(51, 4);
  l.serv(68, 14).o("gputhrower", 73, 14);
  l.o("gear", 66, 14, { toX: 70, toY: 14 }); // a gear rolling back and forth: jump it
  l.trap(76, 100, "F");
  l.objs = l.objs.filter((o) => !(o.type === "coin" && o.x >= 76 && o.x <= 100));
  l.plat(77, 13, 84, 10).row(88, 10, "---").o("firebar", 92, 7).plat(94, 10, 97, 13);
  l.coins(88, 9, 3).o("coin", 81, 10).o("coin", 96, 10);
  fish(86, 6);
  fish(99, 4);
  l.cp(103, 14);
  l.o("gear", 106, 14); // half sunk in the floor
  l.jet(110, 14, "up").o("hopper", 114, 14);
  l.trap(119, 122, "F");
  fish(120, 4);
  l.serv(130, 14).o("stomper", 135, 14);
  l.trap(141, 170, "F");
  l.objs = l.objs.filter((o) => !(o.type === "coin" && o.x >= 141 && o.x <= 170));
  l.crumbles(143, 146, 13).plat(149, 13, 155, 13).crumbles(159, 162, 12).o("firebar", 160, 8).plat(164, 12, 167, 14);
  l.coins(143, 11, 4).coins(150, 11, 5).coins(164, 10, 3);
  fish(157, 5);
  l.o("rambot", 177, 14);
  l.o("gear", 180, 14, { toX: 186, toY: 14 });
  l.finish(190, 15);
  L.push(l);
}
{
  const l = new Lvl("4-2: Assembly Line", 220, 17, "factory", "w4-2-assembly-line",
    "Where the robots are built: crushers stamp in rows, oil slicks, ram bots, and halfway through the power fails.");
  l.o("spawn", 3, 14);
  l.ground(0, 219);
  l.box(10, 0, 219, 5, "B");
  l.o("crusher", 16, 6).o("crusher", 20, 6).o("crusher", 24, 6).o("crusher", 28, 6);
  l.enemy(33, 14).o("rambot", 37, 14);
  l.box(46, 15, 60, 15, "I"); // oil slick
  l.jet(55, 14, "up");
  l.trap(62, 66, "F");
  l.serv(71, 14).o("gputhrower", 77, 14).serv(81, 14);
  l.o("lightsout", 88, 14); // the power fails...
  l.o("crusher", 90, 6).o("firebar", 96, 11).o("crusher", 100, 6);
  l.cp(104, 14);
  l.o("firebar", 108, 11);
  l.trap(113, 117, "F");
  l.box(122, 15, 135, 15, "I");
  l.o("crusher", 125, 6).o("crusher", 131, 6);
  l.trap(137, 141, "F");
  l.box(144, 12, 147, 14, "B").o("firebar", 145, 11);
  l.o("lightson", 150, 14); // ...and comes back
  l.serv(156, 14).enemy(159, 14).o("rambot", 164, 14);
  l.o("turret", 172, 6, { dir: "down" }).o("turret", 176, 6, { dir: "down" });
  l.clear(180, 15, 184, 15).crumbles(180, 184, 15).row(180, 16, "FFFFF").coins(180, 13, 5);
  l.clear(190, 0, 219, 5);
  l.finish(198, 15);
  L.push(l);
}
{
  const l = new Lvl("4-3: Furnace Core", 220, 20, "forge", "w4-3-furnace-core",
    "The forge at the heart of the factory: crucibles pour molten metal, lava fish leap, and the floor is lava. Fall in and no heart will save you.");
  const F = 18;
  const fish = (x, height) => l.o("lavafish", x, F, { height });
  l.o("spawn", 3, F - 1);
  l.ground(0, 14, F);
  l.ground(15, 219, F + 1).row(15, F, "L".repeat(205)); // the whole floor is lava
  l.ground(18, 20, 15).ground(24, 26, 13).ground(30, 32, 11);
  l.o("coin", 19, 13).o("coin", 25, 11).o("coin", 31, 9);
  l.o("firebar", 25, 9);
  l.ground(36, 50, 11);
  l.jet(42, 10, "up").o("rambot", 47, 10);
  l.plat(52, 11, 58, 7).row(62, 7, "----").o("firebar", 68, 4).row(66, 9, "--").plat(70, 9, 76, 12);
  l.o("coin", 55, 8).coins(62, 6, 3).o("coin", 67, 8).o("coin", 74, 9);
  fish(60, 8);
  l.ground(80, 95, 12);
  l.serv(88, 11).o("hopper", 92, 11);
  l.crumbles(97, 100, 12).crumbles(104, 107, 11).crumbles(111, 114, 12);
  l.coins(97, 10, 4).coins(104, 9, 4).coins(111, 10, 4);
  fish(102, 7);
  fish(109, 7);
  l.ground(117, 130, 12).cp(118, 11);
  l.o("crusher", 123, 4);
  l.box(122, 0, 130, 3, "B");
  l.o("firebar", 134, 12).ground(133, 135, 15);
  l.o("firebar", 140, 9).ground(139, 141, 12);
  l.ground(145, 160, 12);
  l.jet(153, 11, "up").o("stomper", 157, 11);
  // two moving platforms with a fire bar between them: its block is low enough to hop onto
  l.plat(162, 12, 167, 12).o("firebar", 173, 13).plat(177, 12, 184, 12);
  l.o("coin", 173, 10).coins(178, 10, 5);
  fish(170, 6);
  fish(176, 6);
  l.ground(190, 219, 12);
  l.enemy(195, 11);
  l.finish(203, 12);
  L.push(l);
}
{
  // The Machine King: wreck 10 minions while dodging missiles and drones,
  // then stomp him 3 times while he runs around. Die and it's back to phase 1.
  const l = arenaLevel("4-4: Boss - The Machine King", "factory", "w4-4-boss-machine-king",
    "The Machine King: he rolls along the bottom of the arena firing homing missiles out of his body while his minions drop in and drones dive at you. Wreck 10 minions and he comes down off his throne: stomp him 3 times as he runs around.");
  l.row(35, 12, "-----").row(47, 12, "-----").row(41, 9, "-----");
  l.o("boss", 56, 13);
  L.push(l);
}

// =====================================================================
// WORLD 5: MACHINE PARADISE  (everything at once: chrome ice, turrets, long gauntlets)
// =====================================================================
{
  const l = new Lvl("5-1: Chrome Gardens", 220, 18, "machine", "w5-1-chrome-gardens",
    "Behind the AI's gleaming gardens are the tanks: people asleep, wired up to power the machines. Slippery chrome floors, bounce pads, turrets and low fire bars.");
  const F = 16;
  l.o("spawn", 3, F - 1);
  l.ground(0, 30, F, "I").box(0, F + 1, 30, F + 1, "#");
  l.enemy(14, F - 1).o("hopper", 21, F - 1).enemy(26, F - 1);
  l.ground(36, 50, F, "I").box(36, F + 1, 50, F + 1).hop(31, 35, F); // gap 31-35
  l.o("firebar", 43, 13);
  l.ground(51, 55, F + 1).row(51, F, "^^^^^").hop(51, 55, F);
  l.ground(56, 70, F);
  l.set(69, F - 1, "J").o("coin", 69, 12).o("coin", 70, 10).o("coin", 72, 8);
  l.row(73, 9, "----");
  l.ground(71, 92, F + 1).row(71, F, "^".repeat(22));
  l.row(80, 11, "----").enemy(81, 10).row(86, 9, "---").row(90, 12, "---");
  l.o("coin", 78, 9).o("coin", 84, 8).o("coin", 89, 9).o("coin", 93, 12);
  l.ground(93, 115, F, "I").box(93, F + 1, 115, F + 1);
  l.serv(102, F - 1).o("rambot", 107, F - 1).o("gputhrower", 113, F - 1);
  l.ground(121, 125, 13, "I").box(121, 14, 125, F + 1).hop(116, 120, 13); // gap 116-120
  l.ground(131, 150, F).hop(126, 130, 13); // gap 126-130
  l.cp(132, F - 1);
  l.o("firebar", 137, 13).o("firebar", 145, 13); // low: wait for a gap in each sweep
  l.ground(151, 155, F + 1).row(151, F, "^^^^^").hop(151, 155, F);
  l.ground(156, 170, F, "I").box(156, F + 1, 170, F + 1);
  l.jet(161, F - 1, "up").o("turret", 167, F - 1, { dir: "left" });
  l.set(170, F - 1, "J").o("coin", 170, 12).o("coin", 172, 10).o("coin", 174, 8);
  l.ground(171, 187, F + 1).row(171, F, "^".repeat(17));
  l.row(175, 9, "-----").plat(182, 9, 182, 13);
  l.ground(188, 219, F);
  l.o("stomper", 198, F - 1);
  l.finish(204, F);
  L.push(l);
}
{
  const H = 48;
  const l = new Lvl("5-2: The Server Spires", 44, H, "machinedeep", "w5-2-server-spires",
    "A climb up the AI's tallest server tower over a floor of spikes: moving platforms, crumbling ledges, turrets in the walls and a fire bar.");
  const B = H - 2; // floor row
  l.o("spawn", 3, B - 1);
  l.ground(0, 43, B);
  l.box(0, 0, 0, H - 1).box(43, 0, 43, H - 1);
  l.row(9, B - 1, "^".repeat(34)); // spikes everywhere but the start
  l.row(9, B - 3, "-----").o("coin", 11, B - 5);
  l.row(16, B - 6, "-----").enemy(18, B - 7).o("coin", 18, B - 9);
  l.row(24, B - 9, "-----").o("coin", 26, B - 11);
  l.row(31, B - 12, "-----").o("coin", 33, B - 14);
  l.row(38, B - 15, "-----").o("coin", 40, B - 17);
  l.o("turret", 42, B - 16, { dir: "left" }); // on the ledge: hop its bolts
  l.plat(32, B - 18, 24, B - 18).coins(26, B - 20, 5);
  l.row(18, B - 21, "-----").o("hopper", 20, B - 22);
  l.row(13, B - 24, "----").o("coin", 14, B - 26);
  l.row(6, B - 27, "-----").cp(7, B - 28);
  l.o("turret", 1, B - 31, { dir: "right" });
  l.plat(12, B - 29, 12, B - 36).o("coin", 13, B - 32).o("coin", 13, B - 35);
  l.crumbles(16, 20, B - 36).coins(16, B - 38, 5);
  l.row(21, B - 39, "-----").enemy(23, B - 40).o("firebar", 23, B - 44);
  l.box(28, B - 42, 42, B - 42, "B");
  l.o("goal", 30, B - 43).o("datacenter", 36, B - 46);
  L.push(l);
}
{
  const l = new Lvl("5-3: Paradise Gate", 240, 18, "machinecore", "w5-3-paradise-gate",
    "The last stretch before The Network: every trap the machines have, one after another. John Henry's own broken tank stands at the start.");
  const F = 16;
  l.o("spawn", 3, F - 1);
  l.ground(0, 20, F);
  l.o("pod", 6, F - 3); // the tank he escaped from: the only one of its kind
  l.serv(11, F - 1).o("hopper", 15, F - 1).enemy(18, F - 1);
  l.ground(21, 25, F + 1).row(21, F, "^^^^^").hop(21, 25, F);
  l.ground(26, 40, F, "I").box(26, F + 1, 40, F + 1);
  l.jet(31, F - 1, "up").o("firebar", 35, 12);
  l.ground(41, 60, F + 1).row(41, F, "F".repeat(20));
  l.plat(42, 13, 48, 13).crumbles(52, 54, 12).plat(56, 12, 56, 14);
  l.coins(43, 11, 3).coins(52, 10, 3).o("coin", 57, 10);
  l.ground(61, 75, F);
  l.box(64, 0, 75, 9, "B").o("crusher", 67, 10).o("crusher", 71, 10);
  l.ground(76, 80, F + 1).row(76, F, "^^^^^").hop(76, 80, F);
  l.ground(81, 100, F).o("firebar", 86, 13).o("firebar", 94, 13);
  l.serv(90, F - 1).o("rambot", 98, F - 1);
  l.ground(101, 130, F + 1).row(101, F, "F".repeat(30));
  l.plat(102, 13, 109, 10).row(113, 10, "--").row(117, 10, "--").o("firebar", 117, 6).row(121, 10, "--").plat(124, 10, 127, 13);
  l.o("coin", 106, 10).o("coin", 113, 8).o("coin", 121, 8).o("coin", 126, 10);
  l.ground(131, 150, F, "I").box(131, F + 1, 150, F + 1).cp(133, F - 1);
  l.enemy(138, F - 1).o("gputhrower", 143, F - 1).o("turret", 149, F - 1, { dir: "left" });
  l.ground(151, 155, F + 1).row(151, F, "^^^^^").hop(151, 155, F);
  l.ground(156, 175, F);
  l.box(160, 14, 161, 15, "B").o("hopper", 164, F - 1);
  l.box(168, 0, 175, 9, "B").o("crusher", 169, 10).o("crusher", 172, 10);
  l.ground(176, 200, F + 1).row(176, F, "F".repeat(25));
  l.crumbles(177, 179, 13).crumbles(183, 185, 12).o("firebar", 188, 8).crumbles(191, 193, 12).crumbles(196, 198, 13);
  l.coins(177, 11, 3).coins(183, 10, 3).coins(191, 10, 3).coins(196, 11, 3);
  l.ground(201, 239, F);
  l.o("stomper", 210, F - 1).serv(214, F - 1);
  l.finish(224, F);
  L.push(l);
}
{
  // The Network: a tall tower. Climb it (phase 1), step on the four switches in the arena at the top
  // (phase 2), then stomp its core 3 times through rings of orbs (phase 3).
  const H = 64;
  const l = new Lvl("5-4: Boss - The Network", 32, H, "machinecore", "w5-4-boss-the-network",
    "The Network: climb its tower while tentacles sweep all the way across, drones chase you, homing missiles hunt you and bursts of bullets fly at you, step on all four switches at the top while it flies around shooting at you, then dodge rings of energy orbs and stomp its core 3 times.");
  l.box(0, 0, 0, H - 1).box(31, 0, 31, H - 1);
  l.ground(0, 31, H - 2);
  l.o("spawn", 3, H - 3);
  const L_ = [3, 8], M = [10, 15], R = [17, 22];
  const order = [L_, M, R, M];
  let i = 0;
  for (let row = H - 5; row >= 23; row -= 3) {
    const [a, b] = order[i++ % order.length];
    l.row(a, row, "-".repeat(b - a + 1));
  }
  l.row(1, 20, "-".repeat(30)); // the arena floor (jump up through it)
  l.cp(15, 19);
  l.row(3, 17, "------").row(21, 17, "-----");
  l.row(10, 14, "-----").row(17, 14, "-----");
  l.row(3, 11, "--------").row(21, 11, "-----");
  l.row(13, 8, "------"); // a high perch for reaching the core
  l.o("switch", 5, 16).o("switch", 23, 16).o("switch", 5, 10).o("switch", 23, 10);
  l.o("boss", 15, 2);
  l.o("mainframe", 13, 13);
  L.push(l);
}

// =====================================================================
// WORLD 6: THE CORE  (only a hallway and The Brain)
// =====================================================================
{
  // A long, dark, empty hallway (nothing in it on purpose), then The Brain's chamber, then the escape tunnel.
  //   columns  0-49   the hallway (lights out; the halfway marker is at its end)
  //   columns 50-81   the chamber: The Brain's tube in the middle, 4 switches on the ledges
  //   columns 82-83   the exit wall, which opens when the meltdown starts
  //   columns 84-215  the escape tunnel, with the end marker at 206
  const l = new Lvl("6-1: Boss - The Brain", 216, 17, "core", "w6-1-boss-the-brain",
    "The Brain: a long dark hallway, then the last machine. Step on 4 switches through its spiral of orbs to break its tube, stomp it 3 times as it flies around firing missiles, then outrun the meltdown to the end marker.");
  const F = 13;
  l.ground(0, 215, F);
  l.box(0, 0, 49, 6, "B"); // hallway ceiling
  l.box(84, 0, 215, 6, "B"); // tunnel ceiling
  l.box(50, 0, 81, 0, "B");
  l.box(82, 0, 83, 12, "B"); // exit wall
  l.o("spawn", 3, F - 1);
  l.o("lightsout", 6, F - 1).o("lightson", 48, F - 1);
  l.cp(45, F - 1);
  l.o("boss", 65, 5);
  l.row(53, 10, "----").row(76, 10, "----").row(58, 7, "----").row(71, 7, "----");
  l.o("switch", 54, 9).o("switch", 78, 9).o("switch", 59, 6).o("switch", 73, 6);
  // the escape
  l.keepCheckpoints = true;
  l.cp(86, F - 1);
  l.pit(96, 99, F);
  l.box(108, 12, 109, 12, "B");
  l.pit(116, 120, F);
  l.clear(130, F, 135, 16).crumbles(130, 135, F).coins(130, F - 2, 6);
  l.box(144, 11, 145, 12, "B").o("coin", 144, 9).o("coin", 145, 9);
  l.pit(154, 158, F);
  l.box(166, 12, 167, 12, "B");
  l.pit(174, 179, F);
  l.clear(188, F, 192, 16).crumbles(188, 192, F).coins(188, F - 2, 5);
  l.o("goal", 206, F - 1);
  L.push(l);
}

// =====================================================================
// BONUS WORLD: HEAVEN  (unlocked by beating The Brain. Hard vertical climbs over a bottomless sky;
// the robots here are devils. Miss a jump and you fall all the way out.)
// =====================================================================
function heavenLevel(name, file, blurb, W, H) {
  const l = new Lvl(name, W, H, "heaven", file, blurb);
  l.box(0, 0, 0, H - 1, "B").box(W - 1, 0, W - 1, H - 1, "B"); // marble pillars either side
  l.box(1, H - 2, 9, H - 1, "#"); // the only solid ground: the ledge you start on
  l.o("spawn", 3, H - 3);
  return l;
}
function heavenTop(l, row, x) {
  // the top: a marble terrace with the end marker and a data center
  l.box(x, row, x + 11, row, "#");
  l.o("goal", x + 4, row - 1).o("datacenter", x + 8, row - 4);
}
{
  const H = 78;
  const l = heavenLevel("H-1: Stairway of Clouds", "heaven-1-stairway-of-clouds",
    "Heaven, a bonus world: climb the clouds past devil robots. There is no floor: miss a jump and you fall out of the sky.", 36, H);
  const top = climb(l, H - 2, [
    { x: 11, w: 5 },
    { x: 18, w: 5, add: [["hopper", 3]] },
    { x: 26, w: 5 },
    { x: 30, w: 4 },
    { x: 22, w: 4, kind: "crumble" },
    { x: 14, w: 4, add: [["enemy", 2]] },
    { x: 6, w: 5 },
    { x: 2, w: 3 },
    { x: 8, kind: "plat", toX: 16 },
    { x: 23, w: 5, add: [["skydrone", 2, -6]] },
    { x: 30, w: 4, cp: true },
    { x: 23, w: 3, kind: "crumble" },
    { x: 15, w: 4, add: [["turret", -14, -1, { dir: "right" }]] },
    { x: 8, w: 4, add: [["hopper", 2]] },
    { x: 2, w: 4, str: "-J--" },
    { x: 9, w: 5, up: 8 },
    { x: 17, kind: "plat", toX: 24 },
    { x: 30, w: 4, add: [["firebar", -4, -1]] },
    { x: 22, w: 4, kind: "crumble" },
    { x: 14, w: 5, add: [["servitor", 2]] },
  ]);
  heavenTop(l, top - 3, 2);
  L.push(l);
}
{
  const H = 90;
  const l = heavenLevel("H-2: The Pearly Works", "heaven-2-pearly-works",
    "Higher up, the devils have built machines into the clouds: moving platforms, turrets in the pillars and fire bars.", 38, H);
  const top = climb(l, H - 2, [
    { x: 12, w: 4 },
    { x: 19, kind: "plat", toX: 26 },
    { x: 32, w: 4, add: [["turret", -31, -1, { dir: "right" }]] },
    { x: 25, w: 3, kind: "crumble" },
    { x: 18, w: 3, add: [["firebar", -4, -2]] },
    { x: 10, w: 4, add: [["rambot", 1]] },
    { x: 3, w: 3 },
    { x: 7, kind: "plat", toX: 7, dy: -6, plain: true },
    { x: 12, w: 4, up: 9 },
    { x: 19, w: 3, kind: "crumble" },
    { x: 25, w: 3, kind: "crumble" },
    { x: 31, w: 5, cp: true },
    { x: 24, w: 4, add: [["hopper", 1], ["turret", 12, -1, { dir: "left" }]] },
    { x: 15, kind: "plat", toX: 9 },
    { x: 2, w: 4, str: "--J-" },
    { x: 8, w: 4, up: 8, add: [["skydrone", 6, -5]] },
    { x: 16, w: 3, add: [["firebar", 5, -1]] },
    { x: 26, w: 3 },
    { x: 32, w: 4, add: [["servitor", 2]] },
    { x: 25, kind: "plat", toX: 18 },
    { x: 11, w: 3, kind: "crumble" },
    { x: 4, w: 4, add: [["hopper", 2]] },
  ]);
  heavenTop(l, top - 3, 9);
  L.push(l);
}
{
  const H = 92;
  const l = heavenLevel("H-3: Choir of Saws", "heaven-3-choir-of-saws",
    "The last climb before SatAIn: buzz bits singing between the clouds, gears, drones, and ledges that don't stay put.", 38, H);
  const top = climb(l, H - 2, [
    { x: 12, w: 4, add: [["buzzbit", 5, -3, { toX: 22, toY: H - 8 }]] },
    { x: 20, w: 3 },
    { x: 27, w: 3, kind: "crumble" },
    { x: 33, w: 3 },
    { x: 25, kind: "plat", toX: 18 },
    { x: 11, w: 3, add: [["gear", -4, -6, { toX: 7, toY: H - 21 }]] } /* a gear rolling up and down the gap to the next ledge: time the jump */,
    { x: 3, w: 4, add: [["hopper", 2]] },
    { x: 9, w: 3, kind: "crumble" },
    { x: 15, w: 3 },
    { x: 21, w: 4, add: [["skydrone", 2, -6]] },
    { x: 28, kind: "plat", toX: 28, dy: -6, plain: true },
    { x: 32, w: 4, up: 9, cp: true },
    { x: 25, w: 3, add: [["buzzbit", -5, -2, { toX: 20, toY: H - 54 }]] },
    { x: 18, w: 3 },
    { x: 10, w: 4, add: [["rambot", 1], ["turret", -9, -1, { dir: "right" }]] },
    { x: 4, w: 3, str: "-J-" },
    { x: 8, w: 3, up: 8, kind: "crumble" },
    { x: 15, kind: "plat", toX: 22 },
    { x: 29, w: 3, add: [["firebar", -4, -1]] },
    { x: 33, w: 3 },
    { x: 27, w: 3, kind: "crumble", add: [["skydrone", 1, -6]] },
    { x: 20, w: 4, add: [["servitor", 2]] },
    { x: 13, w: 3, kind: "crumble" },
  ]);
  heavenTop(l, top - 3, 17);
  L.push(l);
}
{
  // SatAIn's arena: one screen. He hovers at one side, throws pitchforks and breathes fire along his row.
  // Humanity lights appear over the ledges and the floor; 9 of them charge the laser 3 times.
  const l = new Lvl("H-4: Boss - SatAIn", 32, 17, "heavengate", "heaven-4-boss-satain",
    "SatAIn: he can't be stomped. Collect the glowing Humanity lights to charge the laser: every 3 lights it fires. Each hit makes him faster. Dodge his pitchforks, and get off his row when he breathes fire.");
  l.box(0, 0, 0, 16, "B").box(31, 0, 31, 16, "B");
  l.ground(0, 31, 15);
  l.o("spawn", 4, 14);
  l.row(3, 12, "-----").row(24, 12, "-----").row(12, 11, "--------");
  l.row(5, 8, "-----").row(22, 8, "-----").row(13, 5, "------");
  l.o("boss", 15, 1);
  L.push(l);
}

{
  const H = 44;
  const l = new Lvl("Bonus: The Canopy Climb", 40, H, "jungle", "bonus-canopy-climb",
    "Straight up a giant jungle tree: branches, a rising platform and crumbling twigs. Don't look down.");
  l.o("spawn", 3, H - 3);
  l.ground(0, 39, H - 2);
  l.box(0, 0, 0, H - 1).box(39, 0, 39, H - 1); // tree trunk walls
  l.enemy(20, H - 3);
  // climb from the bottom up: each branch is 3 rows above the last
  l.row(6, 39, "-----");
  l.row(13, 36, "-----").enemy(15, 35);
  l.row(20, 33, "------").coins(21, 32, 4);
  l.row(28, 30, "------");
  l.row(32, 27, "-----");
  l.row(26, 24, "-----").o("hopper", 28, 23);
  l.row(19, 21, "-----").cp(20, 20);
  l.plat(13, 21, 13, 15).o("coin", 14, 18).o("coin", 14, 16); // rising platform
  l.row(5, 15, "-----").coins(5, 13, 3);
  l.crumbles(11, 16, 12);
  l.row(19, 9, "-------").enemy(23, 8);
  l.row(27, 6, "----").o("firebar", 33, 3);
  l.box(1, 3, 22, 3, "B"); // the top branch, back to the left
  l.row(24, 3, "----");
  l.o("goal", 13, 2).o("datacenter", 5, 0);
  L.push(l);
}
module.exports = L;
