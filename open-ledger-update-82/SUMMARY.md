# Open Ledger — Update 82 “Built on Credit”

Date: 25 December 2026 · Languages: English, فارسی, Español
Backup of the previous version: `open-ledger-update-81/`

## Files
- `open-ledger-update-82.html`: the whole game in one file; it also works offline.
- `OpenLedger-html5_Update82.zip`: upload this to itch.io as the HTML5 file.
- `Open-Ledger-Update-82.pdf`: release notes, 5 pages.

## What changed
- **Fixed: disaster-proof walls.** Click any wall, gate or tower, then 🛡 Make walls disaster-proof. One click protects every wall against all of the land's disasters, floods included. It costs at most 200 wood, and food covers any shortfall. Protected walls show a coloured band.
  - Before the fix it cost 10 wood per wall piece, and the "not enough" message was hidden a moment later.
- **Fixed: messages from your own clicks.** They now appear at once and stay for 4 seconds.
- **New: the foundation loan.** At the start of every age, builders offer a disaster-proof wall ring with homes and a farm inside, built on credit.
  - You pay 2% interest a minute, and the whole amount falls due at the next age.
  - When it falls due you pay it off or roll it over. Several loans due at once share one window.
  - The ring grows by two tiles each age.
  - It is never offered during the tutorial or in challenge runs.
- **New: debt panel additions.**
  - the interest you have paid so far
  - a Growth vs interest meter
  - a section on how countries live with debt for ever: rollover, growth beating interest, borrowing in your own currency, safe bonds, who earns the interest, and when it breaks
- **Changed: earthquakes.** Buildings inside disaster-proof walls are braced and take about a third of the damage.
- **Changed: Foreign Builders.** Their wall rings now come disaster-proof, included in the price.
- **Fixed: the debt panel's debt-ratio bar** was squeezed to nothing.

## Testing
- Every earlier test suite passes.
- New tests cover:
  - the foundation loan over four ages, in English, Persian on a phone, and Spanish
  - saving and loading
  - each disaster, with and without protection
  - the button, with real clicks and phone taps
  - 100 random maps
- Known gap: on about 2 maps in 100 the ring keeps a small opening where a tile can't be built on.

## Where it is
- Beta link: updated to Update 82.
- Main link: still Update 76. itch.io: still Update 79.
