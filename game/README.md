# Tierra Propia

A first-person homestead survival game. You arrive on raw land in Panama, the Dominican Republic or Costa Rica and learn to feed, water, power and pay for yourself.

## Run it

Open `index.html` in a browser. There is no build step and no server. It works on a computer (WASD, mouse, E, B, N) and on a phone (two thumbs).

## How it plays

- One played day stands for one week of farm work, and a year has 48 weeks. Water and power are counted by the day.
- Every build has an itemised price ticket. Anything you gather or salvage comes off it.
- A path of 41 steps shows one thing to do next, why it matters, and which real book it comes from. Nothing is locked.
- Eleven levels run from Arrival to a farm that runs itself, lifts its valley, and hosts its own festival.
- Community: a yoga platform, dance floor, fire circle, long table, welcome gate and guest cabins. Plan events, set ticket prices, see what each one needs, join in, and invite guests for a week, a month or a season. Costs and prices are the game's own estimates.
- The game saves by itself, and has four save slots, a save file and a save code.
- You cannot get stuck without money: your neighbour always has a day's work.

## Files

| File | What it holds |
| --- | --- |
| `js/data.js` | Places, prices, builds, crops, recipes and levels. Change numbers here. |
| `js/sim.js` | Water, power, biology, weather and money. No drawing code. |
| `js/loops.js` | Meals and food groups, scraps, compost and fertiliser, pond and animal health, curing and packing, who feeds whom. |
| `js/events.js` | Events, tickets, reputation and guests who stay. No drawing code. |
| `js/venues.js` | Event places, the guest cabin and the crowd in 3D |
| `js/gather.js` | Community page, event planner, joining in, party music, community guide |
| `js/guide.js` | Field guide articles, diagrams, calculators and source links |
| `js/story.js` | Books, the path, neighbours' stories, letters, skills, keepsakes, wild animals |
| `js/paint.js`, `js/maps.js` | Hand-painted textures and surface maps, made in code |
| `js/world.js` | Terrain, water, sky, grass and trees |
| `js/models.js` | Buildings, animals, tools |
| `js/solar.js` | Solarpunk builds, goats, garden robot, living roofs |
| `js/live.js` | Way-marker, wildlife, floating gauges, the last table |
| `js/flat.js` | Basic 3D, and the drawn map that needs no WebGL |
| `js/game.js` | Movement, placing, working, saving, the frame loop |
| `js/ui.js`, `css/style.css` | Screens and styling |
| `js/pages.js` | Hint card, path, bookshelf, journal, saves, settings |
| `js/audio.js` | Synthesised sound and music |
| `vendor/three.min.js` | three.js 0.188 (MIT licence) |

Test the simulation with `node test/sim.test.js`. It plays six years in each place.

`node test/bots.js` sends 216 players with twelve different habits through the whole game and reports crashes, broken numbers, pacing and where anyone gets stuck. `node test/bots.js 3` runs 324.

## Speed

Four graphics settings live at the top of `js/game.js`. Phones start on Light. Only plants in view are drawn, in three levels of detail chosen by size on screen. The ground is cut into tiles with three levels of their own, and building parts smaller than about two pixels are skipped. Buildings in the distance are folded into one shape each. There are three ways to see the land: Full 3D, Basic 3D (plain materials, no shadows) and a drawn map that uses no WebGL at all. If 3D is blocked or keeps crashing, the game moves to the drawn map by itself, with the same farm. On Automatic, the game steps to lighter graphics if it stays slow for a few seconds. If the browser drops the 3D view, the game opens a new, lighter one in the same spot without reloading.

## The formulas

- Ram pump, litres a day = drive flow × fall ÷ lift × 0.5 × 1440, never more than 30% of the drive flow
- Micro-hydro, watts = 9.81 × flow in L/s × head in m × 0.5
- Solar uses average peak sun hours for each place, less losses and cloud
- Pulleys lose about 8% at each wheel

## What is estimated

Prices, yields and wages are planning estimates, scaled for each country. They are not quotes. Get local prices, check water-use and tilapia rules, and ask a local builder about foundations and storms before you copy anything. Source links are inside the field guide.
