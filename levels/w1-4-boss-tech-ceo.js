// 1-4: Boss - The Tech CEO
// The Tech CEO: stands on his pedestal sending out drones and minions. Ride the moving platform (or bounce on a drone) to land on him. Each hit makes him put up a 3-second bubble shield, throw you back and fire more drones. 3 hits.
// To edit it: open editor.html, choose it under "Open built-in level", change it,
// then click "Export for game folder (.js)" and replace this file with the download.
// Then run "npm run solve" to check it can still be beaten (see README).

Jumper.registerLevel({
  "format": "jumper-level",
  "version": 1,
  "name": "1-4: Boss - The Tech CEO",
  "theme": "desert",
  "train": false,
  "width": 64,
  "height": 17,
  "tiles": [
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "....................................................BBBBBBBBBB##",
    "##############################......................BBBBBBBBBB##",
    "##############################......................BBBBBBBBBB##",
    "##############################...................BBBBBBBBBBBBB##",
    "##############################...................BBBBBBBBBBBBB##",
    "##############################...................BBBBBBBBBBBBB##",
    "################################################################",
    "################################################################"
  ],
  "objects": [
    {"type":"spawn","x":2,"y":9},
    {"type":"checkpoint","x":27,"y":9},
    {"type":"mainframe","x":31,"y":8},
    {"type":"coin","x":8,"y":8},
    {"type":"coin","x":9,"y":8},
    {"type":"coin","x":10,"y":8},
    {"type":"coin","x":11,"y":8},
    {"type":"enemy","x":14,"y":9},
    {"type":"boss","x":49,"y":10},
    {"type":"platform","x":37,"y":12,"toX":43,"toY":12}
  ]
});
