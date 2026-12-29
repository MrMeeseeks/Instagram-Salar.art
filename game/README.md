# Tierra Propia

A first-person homestead survival game. You arrive on raw land in Panama, the Dominican Republic or Costa Rica and learn to feed, water, power and pay for yourself.

## Run it

Open `index.html` in a browser. There is no build step and no server. It works on a computer (WASD, mouse, E, B, N) and on a phone (two thumbs).

## How it plays

- One played day stands for one week of farm work, and a year has 48 weeks. Water and power are counted by the day.
- Every build has an itemised price ticket. Anything you gather or salvage comes off it.
- Eight levels run from Arrival to self-reliance. None is locked.
- The game saves in the browser. Settings has a save code for moving to another device.

## Files

| File | What it holds |
| --- | --- |
| `js/data.js` | Places, prices, builds, crops, recipes and levels. Change numbers here. |
| `js/sim.js` | Water, power, biology, weather and money. No drawing code. |
| `js/guide.js` | Field guide articles, diagrams, calculators and source links |
| `js/world.js` | Terrain, water, sky, grass and trees |
| `js/models.js` | Buildings, animals, tools |
| `js/game.js` | Movement, placing, working, saving, the frame loop |
| `js/ui.js`, `css/style.css` | Screens and styling |
| `js/audio.js` | Synthesised sound |
| `vendor/three.min.js` | three.js 0.188 (MIT licence) |

Test the simulation with `node test/sim.test.js`. It plays six years in each place.

## Speed

Four graphics settings live at the top of `js/game.js`. Phones start on Light. Only plants in view are drawn, in three levels of detail chosen by size on screen. The ground is cut into tiles with three levels of their own, and building parts smaller than about two pixels are skipped. The frame rate moves the detail up or down while you play. If the browser drops the 3D view, the game saves and offers to restart one setting lower.

## The formulas

- Ram pump, litres a day = drive flow × fall ÷ lift × 0.5 × 1440, never more than 30% of the drive flow
- Micro-hydro, watts = 9.81 × flow in L/s × head in m × 0.5
- Solar uses average peak sun hours for each place, less losses and cloud
- Pulleys lose about 8% at each wheel

## What is estimated

Prices, yields and wages are planning estimates, scaled for each country. They are not quotes. Get local prices, check water-use and tilapia rules, and ask a local builder about foundations and storms before you copy anything. Source links are inside the field guide.
