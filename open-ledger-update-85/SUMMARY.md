# Open Ledger: Update 85 ("Seasons, tested")

Fixes for Seasons mode, found by test robots that played the game on phone, tablet and computer in English, Persian and Spanish.

## Navigation and windows
- The map can be dragged at any time, even while the council is open. A big drag folds the council; "▴ Council" brings it back.
- Every window in Seasons mode has a ✕ (and Esc). Closing returns you to the village; closed stories wait in Cards.
- Neighbour offers wait in Cards instead of covering the screen. Notices no longer sit on top of open windows.
- The phone council is more compact, and "▶ Play the season" is always visible.

## Gameplay bugs the robots found
- After a trade offer the council could stay folded, which hid the Build list and the Advance button, so a careful player never left the Age of Coins. Fixed: each season opens the council fresh.
- Raiders took most of the village with no warning. Now the council warns when raiders are due, suggests Barracks, offers Watch Towers and "Train a guard", and the Ledger says how many people raiders took.
- A season could get stuck with a frozen clock. Fixed.

## Testing
- UI robot: 8 runs, no problems.
- Gameplay robot: careful player reaches the last age in 40 seasons; the money printer ends with bread at about 27× its starting price.
- Regression: 62 of 62 pass.

## Files
- `open-ledger-update-85.html`: the whole game, one file.
- `OpenLedger-html5_Update85.zip`: itch.io HTML5 upload.
- `Open-Ledger-Update-85.pdf`: release notes (4 pages).
