// H-4: Boss - SatAIn
// SatAIn: he can't be stomped. Collect the glowing Humanity lights to charge the laser: every 3 lights it fires. Each hit makes him faster. Dodge his pitchforks, and get off his row when he breathes fire.
// To edit it: open editor.html, choose it under "Open built-in level", change it,
// then click "Export for game folder (.js)" and replace this file with the download.
// Then run "npm run solve" to check it can still be beaten (see README).

Jumper.registerLevel({
  "format": "jumper-level",
  "version": 1,
  "name": "H-4: Boss - SatAIn",
  "theme": "heavengate",
  "train": false,
  "width": 32,
  "height": 17,
  "tiles": [
    "B..............................B",
    "B..............................B",
    "B..............................B",
    "B..............................B",
    "B..............................B",
    "B............------............B",
    "B..............................B",
    "B..............................B",
    "B....-----............-----....B",
    "B..............................B",
    "B..............................B",
    "B...........--------...........B",
    "B..-----................-----..B",
    "B..............................B",
    "B..............................B",
    "################################",
    "################################"
  ],
  "objects": [
    {"type":"spawn","x":4,"y":14},
    {"type":"boss","x":15,"y":1}
  ]
});
