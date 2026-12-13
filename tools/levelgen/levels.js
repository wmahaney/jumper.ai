const { Lvl } = require("./lib.js");
const L = [];

// ---------------- Boss arena template ----------------
// A short approach at a high floor, a checkpoint, then a drop into a walled arena (no way back up).
// The level adds the boss, the data center and anything else.
function arenaLevel(name, theme, file, blurb) {
  const H = 17, AX = 30, AW = 32; // arena inside: x = AX .. AX+AW-1
  const l = new Lvl(name, AX + AW + 2, H, theme, file, blurb);
  l.ground(0, AX - 1, 10);
  l.box(AX + AW, 0, AX + AW + 1, H - 1); // right wall
  l.ground(AX, AX + AW - 1, 15); // arena floor
  l.o("spawn", 2, 9);
  l.cp(AX - 3, 9);
  return l;
}

// =====================================================================
// WORLD 1: THE DESERT LINE  (gentle: gaps of 2-3, a few robots, first hazards)
// =====================================================================
{
  const l = new Lvl("1-2: Dust Devil Flats", 160, 17, "desertwork", "w1-2-dust-devil-flats",
    "Bigger gaps, a bounce pad, the first spike pits and a crumbling bridge.");
  l.o("spawn", 3, 14);
  l.ground(0, 22);
  l.coins(8, 12, 3).enemy(16, 14);
  l.ground(23, 31, 13); // step up
  l.enemy(28, 12);
  l.ground(35, 52); // gap 32-34
  l.set(41, 14, "J").coins(41, 8, 1).coins(40, 7, 3).coins(41, 6, 1);
  l.enemy(47, 14);
  l.ground(53, 55, 16).row(53, 15, "^^^"); // spike pit
  l.ground(56, 74);
  l.cp(58, 14);
  l.serv(64, 14).enemy(69, 14).enemy(72, 14);
  l.crumbles(75, 79, 15); // crumbling bridge over a pit
  l.ground(80, 100);
  l.row(84, 11, "-----").coins(84, 10, 5);
  l.enemy(88, 14).enemy(95, 14);
  l.box(101, 14, 102, 16).box(103, 13, 104, 16).box(105, 12, 106, 16, "B"); // stairs up
  l.ground(110, 111, 12).ground(112, 125); // gap 107-109 from the top of the stairs
  l.box(110, 12, 111, 16);
  l.cp(114, 14);
  l.jet(119, 14, "up");
  l.ground(126, 128, 16).row(126, 15, "^^^");
  l.ground(129, 159);
  l.serv(134, 14).enemy(138, 14);
  l.finish(146, 15);
  L.push(l);
}
{
  const l = new Lvl("1-3: Water Tower Junction", 170, 17, "desertbusy", "w1-3-water-tower-junction",
    "Climb the water tower scaffolds, ride the first moving platforms and dodge flame jets.");
  l.o("spawn", 3, 14);
  l.ground(0, 30);
  l.row(10, 12, "---").row(14, 9, "---").coins(14, 8, 3).row(18, 12, "---"); // water tower scaffold
  l.enemy(20, 14).enemy(25, 14);
  l.ground(31, 33, 16).row(31, 15, "^^^");
  l.ground(34, 48);
  l.jet(40, 14, "up").jet(44, 14, "up");
  l.cp(46, 14);
  l.plat(50, 13, 56, 13); // first moving platform over a wide gap
  l.ground(61, 80);
  l.serv(66, 14).enemy(71, 14).enemy(74, 14).enemy(77, 14);
  l.box(81, 13, 83, 16, "B").box(84, 11, 86, 16, "B");
  l.crumbles(87, 92, 11);
  l.ground(93, 110, 13);
  l.coins(88, 9, 5);
  l.cp(95, 12);
  l.row(100, 9, "B").o("firebar", 104, 9); // first fire bar, high up
  l.enemy(107, 12);
  l.ground(111, 113, 16).row(111, 15, "^^^");
  l.ground(114, 125);
  l.plat(126, 14, 126, 9); // up-and-down platform to a high ledge
  l.ground(131, 145, 10);
  l.box(131, 10, 145, 16);
  l.enemy(136, 9).enemy(141, 9);
  l.cp(133, 9);
  l.ground(146, 169);
  l.serv(151, 14);
  l.finish(157, 15);
  L.push(l);
}
{
  // The Tech CEO stands on a pedestal too tall to jump onto: bounce off one of his drones
  // (or jump from the ledge) to land on him.
  const l = arenaLevel("1-4: Boss - The Tech CEO", "desert", "w1-4-boss-tech-ceo",
    "The Tech CEO: stands on his pedestal sending out drones and minions. Bounce on a drone (or jump from the ledge) to land on him. Each hit makes him shield, throw you back and fire more drones. 3 hits.");
  l.coins(8, 8, 4).enemy(14, 9);
  l.box(49, 12, 51, 14, "B"); // pedestal
  l.o("boss", 49, 10);
  l.row(40, 12, "----");
  l.o("datacenter", 56, 11);
  L.push(l);
}

// =====================================================================
// WORLD 2: CANYON BY NIGHT  (cliffs, the trestle, a mine; gaps of 3-4, flame jets, fire bars)
// =====================================================================
{
  const l = new Lvl("Bonus: Red Rock Pass", 180, 20, "canyon", "bonus-red-rock-pass",
    "A bonus level (not part of the main game): up and down the canyon cliffs, with spike pits and flame jets in the rock.");
  const F = 18; // normal floor row
  l.o("spawn", 3, F - 1);
  l.ground(0, 18, F);
  l.ground(19, 24, 15).ground(25, 30, 12); // cliffs up
  l.enemy(27, 11);
  l.ground(34, 44, 12); // gap 31-33
  l.jet(38, 11, "up");
  l.ground(45, 60, 16).enemy(50, 15).enemy(56, 15);
  l.cp(46, 15);
  l.ground(61, 64, 19).row(61, 18, "^^^^"); // 4-wide spike pit
  l.ground(65, 76, 16);
  l.box(70, 14, 70, 15, "B").jet(70, 13, "up");
  l.ground(77, 90, 13);
  l.serv(82, 12).enemy(86, 12).enemy(89, 12);
  l.ground(94, 104, 13); // gap 91-93
  l.cp(96, 12);
  l.box(100, 9, 104, 9, "B").set(102, 10, "v"); // low ceiling with hanging spikes
  l.ground(105, 108, 19).row(105, 18, "^^^^");
  l.ground(109, 125, 15);
  l.jet(113, 14, "up").jet(117, 14, "up").jet(121, 14, "up");
  l.coins(113, 10, 9);
  l.ground(129, 140, 12); // gap 126-128 up onto a ledge
  l.enemy(133, 11).enemy(137, 11);
  l.cp(131, 11);
  l.ground(141, 150, F).row(144, 13, "---").coins(144, 12, 3);
  l.serv(147, F - 1);
  l.ground(154, 179, F); // gap 151-153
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
  l.row(13, 13, "------").row(22, 13, "-----").enemy(24, 12);
  l.crumbles(30, 34, 13);
  l.row(37, 13, "------").enemy(40, 12);
  l.ground(46, 52, 13).cp(48, 12);
  l.plat(54, 13, 61, 13);
  l.row(66, 13, "----").row(73, 11, "----").row(80, 13, "----");
  l.coins(73, 10, 4);
  l.enemy(81, 12);
  l.ground(87, 94, 13).cp(89, 12);
  l.plat(96, 13, 96, 8).row(101, 8, "-----").plat(108, 8, 115, 12);
  l.ground(120, 128, 13).serv(124, 12);
  l.crumbles(129, 140, 13);
  l.o("firebar", 135, 9);
  l.ground(141, 148, 13).cp(143, 12);
  l.row(151, 13, "---").row(157, 13, "---").enemy(158, 12).row(163, 13, "---");
  l.ground(169, 189, 13);
  l.finish(176, 13);
  L.push(l);
}
{
  // Walking the line: trains come roaring down the track from the right. Each yellow "!" marker in the
  // editor is an oncoming train: when you reach it, the horn sounds. Get up on a platform before it arrives.
  const l = new Lvl("2-1: Down the Line", 200, 17, "canyonday", "w2-1-down-the-line",
    "Walk the railroad through the canyon. When the horn sounds, a train is coming: climb onto a platform before it gets to you.");
  l.o("spawn", 3, 14);
  l.ground(0, 199);
  [[46, 48], [104, 107], [150, 152]].forEach(([a, b]) => l.clear(a, 15, b, 16));
  l.enemy(12, 14);
  l.row(20, 12, "-------").o("train", 23, 14); // first train: plenty of time
  l.enemy(32, 14).cp(40, 14);
  l.row(56, 12, "------").enemy(58, 11).o("train", 59, 14); // a robot on the platform
  l.cp(66, 14).serv(72, 14);
  l.row(80, 12, "---------").o("train", 82, 14).o("train", 87, 14); // two trains in a row
  l.coins(81, 10, 7).cp(96, 14);
  l.row(98, 12, "----"); // a second chance if you left the last platform too early
  l.o("spikethrower", 115, 14);
  l.row(124, 12, "---").o("train", 125, 14); // a small platform
  l.row(136, 12, "----").row(141, 9, "---").o("train", 138, 14).coins(141, 8, 3);
  l.cp(146, 14).o("hammerthrower", 158, 14);
  l.row(166, 12, "-----").o("train", 168, 14);
  l.finish(182, 15);
  L.push(l);
}
{
  // On top of a moving train in the daytime. Fall between the cars and the wheels get you.
  const l = new Lvl("2-2: The Noon Freight", 200, 17, "canyonday", "w2-2-noon-freight",
    "Ride an AI freight train across the canyon in broad daylight. Jump from car to car past robots and steam vents. Fall off and the wheels get you.");
  l.train = true;
  const car = (x0, x1, top) => l.box(x0, top, x1, 15, "B");
  car(0, 10, 13).o("spawn", 2, 12);
  car(13, 24, 12).enemy(19, 11);
  car(27, 38, 13).coins(29, 10, 4).enemy(34, 12);
  car(41, 52, 14).serv(45, 13).enemy(49, 13);
  car(55, 66, 12).cp(57, 11).jet(62, 11, "up");
  car(69, 80, 13).enemy(72, 12).o("hammerthrower", 78, 12);
  car(83, 94, 12).crumbles(87, 89, 11);
  car(97, 108, 14).jet(101, 13, "up").jet(105, 13, "up");
  car(111, 122, 12).cp(113, 11).serv(118, 11);
  car(126, 137, 13).o("spikethrower", 134, 12);
  car(140, 151, 12).row(144, 8, "vv");
  car(154, 165, 13).cp(156, 12).enemy(161, 12);
  car(168, 199, 11).box(190, 9, 191, 10, "B"); // the locomotive
  l.o("goal", 174, 10).o("datacenter", 180, 7);
  L.push(l);
}
{
  // A level on top of a moving train: the scenery rushes past ("train": true).
  // Fall between the cars and you're under the wheels.
  const l = new Lvl("2-3: The Midnight Express", 192, 17, "canyon", "w2-3-midnight-express",
    "On top of a speeding AI freight train at night: jump from car to car, past robots, steam vents and a coal fire, to the engine.");
  l.train = true;
  const car = (x0, x1, top) => l.box(x0, top, x1, 15, "B");
  // caboose
  car(0, 9, 13).box(4, 11, 6, 12, "B");
  l.o("spawn", 2, 12);
  car(12, 23, 12).enemy(18, 11).coins(14, 9, 3);
  car(26, 37, 14).serv(30, 13).enemy(34, 13); // flatcar
  car(41, 50, 13).jet(46, 12, "up"); // tank car with a steam vent
  car(53, 64, 12).cp(55, 11).enemy(59, 11).o("spikethrower", 63, 11);
  car(68, 79, 14).crumbles(71, 73, 13).row(76, 13, "^^"); // flatcar with loose crates and scrap
  car(83, 94, 12).row(88, 8, "vvv"); // boxcar under hanging chains
  car(97, 108, 14).box(97, 12, 97, 13, "B").box(108, 12, 108, 13, "B").row(98, 13, "FFFFFFFFFF"); // gondola full of burning coal
  l.row(100, 10, "--").row(104, 10, "--").coins(100, 9, 2).coins(104, 9, 2);
  car(111, 122, 12).cp(113, 11).serv(117, 11).o("hammerthrower", 120, 11);
  car(126, 137, 13).jet(130, 12, "up").jet(134, 12, "up");
  car(141, 152, 12).o("firebar", 147, 8);
  car(155, 166, 13).enemy(159, 12).enemy(163, 12).cp(156, 12); // coal tender
  // the locomotive, with the AI's data center riding on the cab roof
  car(169, 182, 11).box(183, 12, 190, 15, "B").box(188, 9, 189, 11, "B");
  l.o("goal", 172, 10).o("datacenter", 176, 7);
  L.push(l);
}
{
  const l = new Lvl("Bonus: Midnight Mine", 200, 17, "canyon", "bonus-midnight-mine",
    "A bonus level (not part of the main game): into an old mine under the canyon: crushers, fire bars in tight tunnels and fire pits.");
  l.o("spawn", 3, 14);
  l.ground(0, 199);
  l.box(14, 0, 199, 8); // mine ceiling
  l.clear(14, 8, 199, 8);
  l.box(14, 0, 199, 7);
  l.enemy(20, 14);
  l.o("crusher", 26, 8).o("crusher", 34, 8);
  l.cp(40, 14);
  l.clear(44, 15, 47, 16).row(44, 16, "FFFF"); // fire pit
  l.o("firebar", 54, 11);
  l.serv(60, 14).enemy(64, 14).enemy(67, 14);
  l.clear(71, 15, 74, 16).row(71, 16, "FFFF");
  l.cp(78, 14);
  l.o("crusher", 84, 8).o("crusher", 88, 8).o("crusher", 92, 8);
  l.box(98, 12, 101, 14, "B").o("firebar", 99, 11);
  l.box(98, 12, 98, 12, "B");
  l.clear(104, 15, 107, 16).row(104, 16, "FFFF");
  l.cp(111, 14);
  l.jet(116, 8, "down").jet(121, 8, "down").jet(126, 8, "down");
  l.enemy(119, 14).enemy(124, 14);
  l.clear(130, 15, 133, 16).row(130, 16, "FFFF");
  l.crumbles(130, 133, 14);
  l.o("firebar", 140, 12).o("firebar", 148, 12);
  l.cp(153, 14);
  l.o("crusher", 158, 8).serv(164, 14).o("crusher", 167, 8);
  l.clear(172, 15, 175, 16).row(172, 16, "FFFF");
  l.clear(178, 0, 199, 7); // out of the mine
  l.finish(184, 15);
  L.push(l);
}
{
  // The Machine: the screen scrolls on its own. It fills every gap in the track ahead of it,
  // and drops traps behind it. Keep up and survive until it breaks down at the data center.
  const l = new Lvl("2-4: Boss - The Machine", 160, 17, "canyon", "w2-4-boss-the-machine",
    "The Machine: an endurance race. The screen scrolls by itself; The Machine lays track over the gaps ahead and drops spikes, steam vents and hot rivets behind it. Survive until it breaks down.");
  l.ground(0, 159, 13);
  [[30, 33], [45, 49], [60, 62], [75, 79], [92, 95], [108, 112], [124, 127]].forEach(([a, b]) => l.clear(a, 13, b, 16));
  l.o("spawn", 3, 12).cp(2, 12);
  l.row(52, 9, "----").row(84, 9, "----").row(116, 9, "----"); // places to hop up out of the way
  l.o("boss", 20, 11);
  l.o("datacenter", 145, 9);
  L.push(l);
}

// =====================================================================
// WORLD 3: THE JUNGLE  (vertical climbing, bounce pads, crushers in ruins; gaps of 3-4)
// =====================================================================
{
  const l = new Lvl("3-1: Overgrown Line", 200, 22, "jungle", "w3-1-overgrown-line",
    "The railroad vanishes into the jungle. Bounce up into the canopy and back down.");
  const F = 20;
  l.o("spawn", 3, F - 1);
  l.ground(0, 25, F);
  l.enemy(14, F - 1).enemy(20, F - 1);
  l.set(24, F - 1, "J");
  l.row(27, 13, "------").row(35, 11, "-----").coins(35, 10, 5).row(42, 13, "------"); // canopy
  l.enemy(29, 12).enemy(44, 12);
  l.ground(28, 47, F + 1).row(28, F, "^^^^^^^^^^^^^^^^^^^^"); // spikes under the canopy
  l.ground(48, 64, F);
  l.cp(50, F - 1);
  l.serv(56, F - 1).enemy(60, F - 1).enemy(62, F - 1);
  l.ground(68, 72, 17).ground(76, 80, 14).ground(84, 92, 17); // tree stumps
  l.enemy(87, 16);
  l.ground(93, 110, F).cp(95, F - 1);
  l.o("crusher", 100, 13).o("crusher", 104, 13);
  l.box(98, 12, 108, 12, "B");
  l.set(110, F - 1, "J");
  l.ground(111, 130, F + 1).row(111, F, "^^^^^^^^^^^^^^^^^^^^");
  l.row(112, 13, "-----").row(119, 14, "-----").enemy(121, 13).row(126, 13, "----");
  l.coins(113, 12, 4);
  l.ground(131, 150, 14).cp(133, 13);
  l.serv(140, 13).enemy(145, 13);
  l.ground(151, 199, F);
  l.ground(154, 157, F + 1).clear(154, F, 157, F).row(154, F, "^^^^");
  l.enemy(165, F - 1).enemy(170, F - 1);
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
  [[30, 33], [66, 69], [118, 121], [150, 153]].forEach(([a, b]) => l.clear(a, 15, b, 16));
  l.enemy(12, 14);
  tree(22).coins(24, 12, 3);
  l.cp(38, 14);
  l.o("buzzbit", 44, 13, { toX: 52, toY: 13 });
  tree(58).serv(62, 14);
  l.cp(74, 14);
  tree(86).enemy(92, 14).enemy(96, 14);
  l.cp(106, 14);
  l.o("buzzbit", 114, 9, { toX: 114, toY: 13 });
  tree(130);
  tree(137).serv(142, 14);
  l.cp(146, 14);
  l.o("buzzbit", 148, 8, { toX: 156, toY: 8 });
  tree(162, "right").enemy(170, 14);
  l.finish(182, 15);
  L.push(l);
}
{
  const l = new Lvl("3-3: Rusted Temple", 210, 17, "junglecleared", "w3-3-rusted-temple",
    "The jungle is gone: an old temple stands in a clear-cut wasteland of stumps, smog and brown, polluted water. Spikes, crushers and crumbling floors.");
  l.o("spawn", 3, 14);
  l.ground(0, 209);
  l.box(12, 0, 209, 6, "B");
  l.enemy(16, 14).o("crusher", 22, 7).o("crusher", 27, 7);
  l.clear(32, 15, 35, 16).row(32, 16, "^^^^").ground(32, 35, 16, "#").row(32, 15, "^^^^");
  l.box(38, 12, 39, 14, "B").set(37, 12, "<").set(37, 13, "<"); // spiked pillar
  l.cp(44, 14);
  l.clear(48, 15, 55, 16).crumbles(48, 55, 15);
  l.row(49, 7, "vvvvvv");
  l.serv(60, 14).enemy(64, 14).enemy(70, 14);
  l.clear(9, 15, 11, 16).row(9, 16, "WWW"); // a puddle of runoff
  l.o("crusher", 75, 7).o("crusher", 79, 7).o("crusher", 83, 7);
  l.cp(88, 14);
  l.box(92, 12, 95, 14, "B").row(92, 11, "^^^^"); // spiky block: jump over
  l.row(96, 7, "vvvv");
  l.clear(100, 15, 104, 16).row(100, 16, "WWWWW");
  l.o("firebar", 110, 10);
  l.o("stomper", 114, 14);
  l.cp(118, 14);
  l.box(122, 12, 123, 14, "B").set(124, 13, ">").set(124, 12, ">").set(121, 13, "<").set(121, 12, "<");
  l.box(130, 7, 131, 11, "B").set(130, 12, "v").set(131, 12, "v");
  l.clear(135, 15, 140, 16).crumbles(135, 140, 15);
  l.jet(144, 14, "up").jet(149, 14, "up");
  l.o("buzzbit", 155, 13, { toX: 162, toY: 13 });
  l.cp(153, 14);
  l.o("crusher", 158, 7).serv(163, 14).o("crusher", 166, 7);
  l.clear(171, 15, 174, 16).row(171, 16, "WWWW");
  l.clear(180, 0, 209, 6);
  l.finish(190, 15);
  L.push(l);
}
{
  // The Clear-Cutter drives round the edge of the arena. Stay on the platforms when it sweeps the floor.
  const l = arenaLevel("3-4: Boss - The Clear-Cutter", "junglecleared", "w3-4-boss-clear-cutter",
    "The Clear-Cutter: drives round the edge of the arena throwing rolling logs, and stops on the floor to use its flamethrower. It can't be hurt until its fuel runs out (40 seconds); then stomp it.");
  l.o("crusher", 10, 5).enemy(18, 9).serv(22, 9);
  l.row(35, 12, "-----").row(52, 12, "-----").row(43, 9, "------");
  l.o("boss", 58, 13);
  l.o("datacenter", 44, 11);
  L.push(l);
}

// =====================================================================
// WORLD 4: THE FACTORY  (fire everywhere, moving platforms over fire, crushers in rows)
// =====================================================================
{
  const l = new Lvl("4-1: Smelter Floor", 210, 17, "factory", "w4-1-smelter-floor",
    "Molten metal pools, flame jets, moving platforms and giant gears across the smelter. Don't touch the gears: one touch and you're done.");
  l.o("spawn", 3, 14);
  l.ground(0, 20);
  l.enemy(12, 14).enemy(16, 14);
  l.ground(21, 26, 16).row(21, 15, "FFFFFF");
  l.ground(27, 40).jet(32, 14, "up").jet(36, 14, "up");
  l.ground(41, 60, 16).row(41, 15, "FFFFFFFFFFFFFFFFFFFF");
  l.plat(42, 13, 49, 13).box(53, 13, 54, 13, "B").plat(56, 13, 56, 13);
  l.ground(61, 75).cp(63, 14);
  l.serv(68, 14).o("gputhrower", 73, 14);
  l.o("gear", 66, 14, { toX: 70, toY: 14 }); // a gear rolling back and forth: jump it
  l.ground(76, 100, 16).row(76, 15, "FFFFFFFFFFFFFFFFFFFFFFFFF");
  l.plat(77, 13, 84, 10).row(88, 10, "---").o("firebar", 92, 7).plat(94, 10, 97, 13);
  l.ground(101, 118).cp(103, 14);
  l.o("gear", 105, 14); // half sunk in the floor
  l.jet(108, 14, "up").jet(110, 14, "up").jet(112, 14, "up");
  l.box(114, 9, 118, 9, "B").jet(116, 10, "down");
  l.ground(119, 124, 16).row(119, 15, "FFFFFF");
  l.ground(125, 140).serv(130, 14).o("stomper", 135, 14);
  l.cp(127, 14);
  l.ground(141, 170, 16).row(141, 15, "FFFFFFFFFFFFFFFFFFFFFFFFFFFFFF");
  l.crumbles(143, 146, 13).plat(149, 13, 155, 13).crumbles(159, 162, 12).o("firebar", 160, 8).plat(164, 12, 167, 14);
  l.ground(171, 209);
  l.enemy(176, 14);
  l.o("gear", 179, 14, { toX: 186, toY: 14 });
  l.finish(190, 15);
  L.push(l);
}
{
  const l = new Lvl("4-2: Assembly Line", 220, 17, "factory", "w4-2-assembly-line",
    "Where the robots are built: crushers stamp in rows, oil slicks, robots come off the line in squads, and halfway through the power fails.");
  l.o("spawn", 3, 14);
  l.ground(0, 219);
  l.box(10, 0, 219, 5, "B");
  l.o("crusher", 16, 6).o("crusher", 20, 6).o("crusher", 24, 6).o("crusher", 28, 6);
  l.enemy(33, 14).enemy(35, 14).enemy(37, 14);
  l.cp(42, 14);
  l.box(46, 15, 60, 15, "I"); // oil slick
  l.jet(52, 14, "up").jet(57, 14, "up");
  l.clear(62, 15, 65, 16).row(62, 16, "FFFF");
  l.serv(70, 14).o("gputhrower", 76, 14).serv(80, 14);
  l.cp(85, 14).o("lightsout", 88, 14); // the power fails...
  l.o("crusher", 90, 6).o("firebar", 96, 10).o("crusher", 99, 6).o("firebar", 105, 10);
  l.clear(110, 15, 114, 16).row(110, 16, "FFFFF");
  l.cp(118, 14);
  l.box(122, 15, 135, 15, "I");
  l.o("crusher", 125, 6).o("crusher", 131, 6);
  l.clear(137, 15, 140, 16).row(137, 16, "FFFF");
  l.box(144, 12, 147, 14, "B").o("firebar", 145, 11);
  l.box(145, 11, 145, 11, ".");
  l.cp(151, 14).o("lightson", 150, 14); // ...and comes back
  l.serv(156, 14).enemy(159, 14).serv(162, 14).enemy(165, 14);
  l.jet(170, 6, "down").jet(173, 6, "down").jet(176, 6, "down");
  l.clear(180, 15, 184, 16).crumbles(180, 184, 15).row(180, 16, "FFFFF");
  l.clear(190, 0, 219, 5);
  l.finish(198, 15);
  L.push(l);
}
{
  const l = new Lvl("4-3: Furnace Core", 220, 20, "forge", "w4-3-furnace-core",
    "The forge at the heart of the factory: crucibles pour molten metal, and the floor is lava. Fall in and no heart will save you.");
  const F = 18;
  l.o("spawn", 3, F - 1);
  l.ground(0, 14, F);
  l.ground(15, 219, F + 1).row(15, F, "L".repeat(205)); // the whole floor is lava
  l.ground(18, 20, 15).ground(24, 26, 13).ground(30, 32, 11);
  l.o("firebar", 25, 8);
  l.ground(36, 50, 11).cp(38, 10);
  l.jet(42, 10, "up").enemy(46, 10).enemy(48, 10);
  l.plat(52, 11, 58, 7).row(62, 7, "----").o("firebar", 68, 4).row(66, 9, "--").plat(70, 9, 76, 12);
  l.ground(80, 95, 12).cp(82, 11);
  l.serv(88, 11).enemy(91, 11);
  l.crumbles(97, 100, 12).crumbles(104, 107, 11).crumbles(111, 114, 12);
  l.jet(102, F - 1, "up").jet(109, F - 1, "up");
  l.ground(117, 130, 12).cp(119, 11);
  l.o("crusher", 123, 4);
  l.box(122, 0, 130, 3, "B");
  l.o("firebar", 134, 12).ground(133, 135, 15);
  l.o("firebar", 140, 9).ground(139, 141, 12);
  l.ground(145, 160, 12).cp(147, 11);
  l.jet(150, 11, "up").jet(153, 11, "up").jet(156, 11, "up");
  l.plat(162, 12, 170, 12).o("firebar", 173, 8).plat(175, 12, 184, 12);
  l.ground(190, 219, 12);
  l.enemy(195, 11);
  l.finish(203, 12);
  L.push(l);
}
{
  // The Machine King: wreck 8 minions while dodging missiles (low ones: jump; high ones: stay down),
  // then stomp him 3 times while he runs around.
  const l = arenaLevel("4-4: Boss - The Machine King", "factory", "w4-4-boss-machine-king",
    "The Machine King: his minions drop in while missiles fly from the right (jump the low ones, stay down for the high ones). Wreck 8 minions and he comes down off his throne: stomp him 3 times as he runs around.");
  l.jet(9, 9, "up").o("firebar", 16, 6).serv(22, 9);
  l.row(33, 12, "-----").row(46, 12, "-----").row(39, 9, "-----");
  l.o("boss", 56, 13);
  l.o("datacenter", 52, 11);
  L.push(l);
}

// =====================================================================
// WORLD 5: MACHINE PARADISE  (everything at once: chrome ice, tight jumps, long gauntlets)
// =====================================================================
{
  const l = new Lvl("5-1: Chrome Gardens", 220, 18, "machine", "w5-1-chrome-gardens",
    "Behind the AI's gleaming gardens are the tanks: people asleep, wired up to power the machines. Slippery chrome floors, bounce pads and fire bars.");
  const F = 16;
  l.o("spawn", 3, F - 1);
  l.ground(0, 30, F, "I").box(0, F + 1, 30, F + 1, "#");
  l.enemy(14, F - 1).enemy(20, F - 1).enemy(26, F - 1);
  l.ground(35, 50, F, "I").box(35, F + 1, 50, F + 1); // gap 31-34
  l.o("firebar", 42, 12);
  l.ground(51, 54, F + 1).row(51, F, "^^^^");
  l.ground(55, 70, F).cp(57, F - 1);
  l.set(69, F - 1, "J");
  l.row(73, 9, "----").coins(73, 8, 4);
  l.ground(71, 92, F + 1).row(71, F, "^".repeat(22));
  l.row(79, 11, "----").enemy(80, 10).row(85, 9, "---").row(89, 12, "---");
  l.ground(93, 115, F, "I").box(93, F + 1, 115, F + 1).cp(95, F - 1);
  l.serv(102, F - 1).enemy(106, F - 1).o("gputhrower", 112, F - 1);
  l.ground(120, 125, 13, "I").box(120, 14, 125, F + 1); // gap 116-119
  l.ground(130, 150, F); // gap 126-129
  l.o("firebar", 135, 12).o("firebar", 143, 12);
  l.cp(132, F - 1);
  l.ground(151, 154, F + 1).row(151, F, "^^^^");
  l.ground(155, 170, F, "I").box(155, F + 1, 170, F + 1);
  l.jet(160, F - 1, "up").jet(165, F - 1, "up");
  l.set(170, F - 1, "J");
  l.ground(171, 187, F + 1).row(171, F, "^".repeat(17));
  l.row(175, 9, "-----").plat(182, 9, 182, 13);
  l.ground(188, 219, F).cp(193, F - 1);
  l.o("stomper", 198, F - 1);
  l.finish(204, F);
  L.push(l);
}
{
  const H = 48;
  const l = new Lvl("5-2: The Server Spires", 44, H, "machinedeep", "w5-2-server-spires",
    "A climb up the AI's tallest server tower over a floor of spikes: moving platforms, crumbling ledges and fire bars.");
  const B = H - 2; // floor row
  l.o("spawn", 3, B - 1);
  l.ground(0, 43, B);
  l.box(0, 0, 0, H - 1).box(43, 0, 43, H - 1);
  l.row(9, B - 1, "^".repeat(34)); // spikes everywhere but the start
  l.row(9, B - 3, "-----");
  l.row(16, B - 6, "-----").enemy(18, B - 7);
  l.row(24, B - 9, "-----");
  l.row(31, B - 12, "-----").cp(34, B - 13);
  l.row(38, B - 15, "-----");
  l.plat(32, B - 18, 24, B - 18);
  l.row(19, B - 21, "----");
  l.row(13, B - 24, "----").enemy(14, B - 25);
  l.row(6, B - 27, "-----").cp(7, B - 28);
  l.plat(12, B - 29, 12, B - 36);
  l.crumbles(16, 20, B - 36);
  l.row(21, B - 39, "-----").enemy(23, B - 40).o("firebar", 23, B - 45);
  l.box(28, B - 42, 42, B - 42, "B");
  l.o("goal", 30, B - 43).o("datacenter", 36, B - 46);
  L.push(l);
}
{
  const l = new Lvl("5-3: Paradise Gate", 240, 18, "machinecore", "w5-3-paradise-gate",
    "The last stretch before The Network: every trap the machines have, one after another.");
  const F = 16;
  l.o("spawn", 3, F - 1);
  l.ground(0, 20, F);
  l.serv(10, F - 1).enemy(14, F - 1).enemy(16, F - 1).enemy(18, F - 1);
  l.ground(21, 24, F + 1).row(21, F, "^^^^");
  l.ground(25, 40, F, "I").box(25, F + 1, 40, F + 1);
  l.jet(30, F - 1, "up").jet(34, F - 1, "up").o("firebar", 32, 10);
  l.ground(41, 60, F + 1).row(41, F, "F".repeat(20));
  l.plat(42, 13, 48, 13).crumbles(52, 54, 12).plat(56, 12, 56, 14);
  l.ground(61, 75, F).cp(63, F - 1);
  l.box(64, 0, 75, 9, "B").o("crusher", 67, 10).o("crusher", 71, 10);
  l.ground(76, 80, F + 1).row(76, F, "^^^^^");
  l.ground(81, 100, F).o("firebar", 86, 12).o("firebar", 94, 12);
  l.serv(90, F - 1).enemy(97, F - 1);
  l.ground(101, 130, F + 1).row(101, F, "F".repeat(30));
  l.cp(98, F - 1);
  l.plat(102, 13, 109, 10).row(113, 10, "--").row(117, 10, "--").o("firebar", 117, 4).row(121, 10, "--").plat(124, 10, 127, 13);
  l.ground(131, 150, F, "I").box(131, F + 1, 150, F + 1).cp(133, F - 1);
  l.enemy(138, F - 1).o("gputhrower", 143, F - 1).serv(147, F - 1);
  l.ground(151, 155, F + 1).row(151, F, "^^^^^");
  l.ground(156, 175, F);
  l.box(160, 14, 161, 15, "B").set(159, 14, "<").set(159, 15, "<").jet(160, 13, "up");
  l.box(168, 0, 175, 9, "B").o("crusher", 169, 10).o("crusher", 172, 10);
  l.cp(164, F - 1);
  l.ground(176, 200, F + 1).row(176, F, "F".repeat(25));
  l.crumbles(177, 179, 13).crumbles(183, 185, 12).o("firebar", 188, 8).crumbles(191, 193, 12).crumbles(196, 198, 13);
  l.ground(201, 239, F).cp(203, F - 1);
  l.o("stomper", 210, F - 1).serv(214, F - 1);
  l.finish(224, F);
  L.push(l);
}
{
  // The Network: a tall tower. Climb it (phase 1), step on the four switches in the arena at the top
  // (phase 2), then stomp its core 3 times through rings of orbs (phase 3).
  const H = 64;
  const l = new Lvl("5-4: Boss - The Network", 32, H, "machinecore", "w5-4-boss-the-network",
    "The Network: climb its tower while tentacles strike from the walls and drones chase you, step on all four switches at the top, then dodge rings of energy orbs and stomp its core 3 times.");
  l.box(0, 0, 0, H - 1).box(31, 0, 31, H - 1);
  l.ground(0, 31, H - 2);
  l.o("spawn", 3, H - 3);
  const L_ = [3, 8], M = [10, 15], R = [17, 22];
  const order = [L_, M, R, M];
  let i = 0;
  for (let row = H - 5; row >= 23; row -= 3) {
    const [a, b] = order[i++ % order.length];
    l.row(a, row, "-".repeat(b - a + 1));
    if (row === 41) l.cp(a + 1, row - 1);
  }
  l.row(1, 20, "-".repeat(30)); // the arena floor (jump up through it)
  l.cp(15, 19);
  l.row(3, 17, "------").row(21, 17, "-----");
  l.row(10, 14, "-----").row(17, 14, "-----");
  l.row(3, 11, "--------").row(21, 11, "-----");
  l.row(13, 8, "------"); // a high perch for reaching the core
  l.o("switch", 5, 16).o("switch", 23, 16).o("switch", 5, 10).o("switch", 23, 10);
  l.o("boss", 15, 2);
  l.o("datacenter", 27, 16);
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
  l.row(28, 30, "------").cp(30, 29);
  l.row(32, 27, "-----");
  l.row(26, 24, "-----").enemy(28, 23);
  l.row(19, 21, "-----");
  l.plat(13, 21, 13, 15); // rising platform
  l.row(5, 15, "-----").cp(6, 14).coins(5, 13, 3);
  l.crumbles(11, 16, 12);
  l.row(19, 9, "-------").enemy(23, 8);
  l.row(27, 6, "----").o("firebar", 33, 3);
  l.box(1, 3, 22, 3, "B"); // the top branch, back to the left
  l.row(24, 3, "----");
  l.o("goal", 13, 2).o("datacenter", 5, 0);
  L.push(l);
}
module.exports = L;
