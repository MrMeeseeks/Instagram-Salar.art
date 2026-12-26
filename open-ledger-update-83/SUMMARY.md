# Open Ledger — Update 83 “Rebuilt in the Shape”

Date: 26 December 2026 · Languages: English, فارسی, Español
Backup of the previous version: `open-ledger-update-82/`

## Files
- `open-ledger-update-83.html`: the whole game in one file; it also works offline.
- `OpenLedger-html5_Update83.zip`: upload this to itch.io as the HTML5 file.
- `Open-Ledger-Update-83.pdf`: release notes, 5 pages.

## What changed
- **New: Keep playing.** When a 25-minute run ends, Keep playing is the first button. Your score is kept, the clock goes away, and the same village carries on to the Bitcoin age. The foundation offer waits a minute after you continue.
- **New: templates rebuild the village** (foundations and Foreign Builders).
  - Workers take down everything in the shape's area, raise the full ring, and put the same buildings back up.
  - Buildings the template needs come from your village first, so nothing is duplicated and you pay only for what's missing.
  - One-of-a-kind buildings go inside; extra copies go just outside the wall.
  - Old walls inside the area come down.
  - Mines, canals, levees and plantations stay where they are.
  - The offer window says, with numbers, what will happen to your village.
- **Changed: Foreign Builders rings** now hold 2 homes and a farm inside (yours first).
- **Fixed: the left chips flickered.** In 90 seconds of play they replayed their pop-in animation 285 times; now it's 1.
- **Fixed: the screen filling up.**
  - The left column shows at most 3 chips; the rest fold into one "⋯ +N" chip.
  - Rings show only under villagers you select.
  - The geometry lines are faint except just after building, or while you select that wall.
  - The arrows above villagers you've ordered show for 6 seconds.
  - Confetti is rarer.
  - Flowers are capped at 180, with none in the village centre.

## Testing
- All 58 test suites pass. They include new tests for:
  - keep playing
  - templates on every kind of land, for foundations and Foreign Builders
  - the folding chips on a phone
  - the flicker count

## Where it is
- Beta link: updated to Update 83.
- Main link: still Update 76. itch.io: still Update 79.
