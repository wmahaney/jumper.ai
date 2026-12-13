# Level generator

The main game's levels are written as short scripts in `levels.js` (using the helpers in `lib.js`)
instead of being drawn by hand in the editor. To change one:

1. Edit it in `levels.js`.
2. Run `node tools/levelgen/build.js` to rewrite the files in `levels/` (and the `<script>` lines).
3. Run `npm run solve -- 3-2` (for example) to check it can still be beaten and save the new solution.

`node tools/levelgen/view.js 3-2` prints a level as text, handy for checking a layout.
