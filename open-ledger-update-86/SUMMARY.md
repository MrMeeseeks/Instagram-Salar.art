# Open Ledger: Update 86 ("Faster")

An optimization pass. Nothing about the rules or the look changed; the same game runs more smoothly and appears sooner.

## Results
Measured on a late-game village (517 things on the map: 97 people, 190 buildings), with a fixed random seed so both versions see the same events.

| | Update 85 | Update 86 |
|---|---|---|
| Phone (CPU slowed 4×): frames per second | 11–14 | about 25 |
| Phone: stuttering frames (over 50 ms) in 12 s | 135–164 | 60–69 |
| Computer: simulation time for 40 game-seconds | 2.1 s | 1.3 s (40% less) |
| Time to first paint (phone) | 336–420 ms | 212–248 ms |

## What changed
- **Finding things by id.** Every lookup of a person or building by id used to search the whole map list, thousands of times a second. It now uses an index, rebuilt only when something is added or removed.
- **Wild animals.** Each animal rebuilt the list of villagers every frame, about 50,000 checks per frame in a big village. They now share one list per step. Gates, canals and beehives use per-step lists too.
- **Speech bubbles.** They forced the page to re-measure itself every frame. Now they measure once, every 6th frame, and only when a bubble changes.
- **Fonts.** The page no longer waits for Google Fonts before drawing. It starts with fallback fonts and swaps the pixel fonts in when they arrive.

## Checked
- Full regression: 62 of 62 pass.
- UI robot (phone) and gameplay robot (careful, printer and random players): no errors, and the game state matches the old version.
- Speech bubbles: same positions, no overlaps, no drifting.

Not changed: the autosave takes about 30 ms on a slow phone every 15 seconds (one small hitch).
