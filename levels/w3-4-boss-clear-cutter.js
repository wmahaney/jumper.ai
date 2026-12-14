// 3-4: Boss - The Clear-Cutter
// The Clear-Cutter: races round the edge of the arena throwing rolling logs, and stops on the floor to use its flamethrower, while saw drones patrol, volleys of saw blades fly across the arena (a buzzsaw bullet hell) and it keeps popping out more buzz drones. It can't be hurt until its fuel runs out (60 seconds); then stomp it.
// To edit it: open editor.html, choose it under "Open built-in level", change it,
// then click "Export for game folder (.js)" and replace this file with the download.
// Then run "npm run solve" to check it can still be beaten (see README).

Jumper.registerLevel({
  "format": "jumper-level",
  "version": 1,
  "name": "3-4: Boss - The Clear-Cutter",
  "theme": "junglecleared",
  "train": false,
  "width": 64,
  "height": 17,
  "tiles": [
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "..............................................................##",
    "............................................------............##",
    "##############################................................##",
    "##############################................................##",
    "##############################.......-----..........-----.....##",
    "##############################................................##",
    "##############################................................##",
    "################################################################",
    "################################################################"
  ],
  "objects": [
    {"type":"spawn","x":2,"y":9},
    {"type":"checkpoint","x":27,"y":9},
    {"type":"mainframe","x":31,"y":8},
    {"type":"crusher","x":10,"y":5},
    {"type":"enemy","x":18,"y":9},
    {"type":"servitor","x":22,"y":9},
    {"type":"buzzbit","x":37,"y":7,"toX":41,"toY":7},
    {"type":"buzzbit","x":56,"y":7,"toX":52,"toY":7},
    {"type":"buzzbit","x":46,"y":11,"toX":46,"toY":14},
    {"type":"boss","x":58,"y":13}
  ]
});
