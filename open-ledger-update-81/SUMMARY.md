# Open Ledger: Update 81 summary ("Who Do We Owe?")

**Where to play it:** the beta link only (https://claude.ai/artifact/1rZio5Ebvv3gb2prZpamqv).
The main link still has Update 76 and itch.io still has Update 79. Nothing has been pushed there.

## Files in this folder

- `OpenLedger-html5_Update81.zip`: the itch HTML5 upload (one `index.html`).
- `open-ledger-update-81.html`: the single-file version. It works offline.
- `Open-Ledger-Update-81.pdf`: 7 pages of release notes with screenshots.
- The backup from before these changes is in `../open-ledger-update-80/`.

## What was built

1. **National debt.** A 🏦 number in the top bar (and in the phone strip) shows what the village owes.
   - Its colour follows the debt compared with the size of the economy: yellow above 60%, red above 100%.
   - Tapping it opens a panel with every lender, what is owed, the interest, the next payment and what was pledged.
   - Payments come every minute. Each missed payment adds interest and costs trust. After three misses the lender takes what was pledged (a building, wood or food) until the loan is paid off.
   - Four ways out:
     - repay
     - raise taxes (people get unhappier)
     - print money (it halves the debt but prices rise and trust drops)
     - default (a big loss of trust, and no new loans for 5 minutes)
   - The old scenario debts (war loans, foreign banks, rescue loans) now use this same system.
2. **Foreign Builders.** Once per age, builders from abroad offer a package for that age:
   - walls and lookouts
   - a market
   - a bank with stone towers
   - a trade post and central bank
   - a commons and barracks
   - a package for your path in 2026

   The choices are to pay in full, take their loan (10 payments at 6%, with something pledged) or say no.
   - An emergency offer (10% interest) appears when raiders outnumber your guards two to one.
   - A "What really happened" note covers the Mombasa–Nairobi railway, Hambantota port and the debt-trap debate.
3. **Sacred shapes for the walls.** Every walled package can be built in one of six shapes:

   | Shape | Based on | Bonus | Hum | Price |
   |---|---|---|---|---|
   | Plain | an ordinary palisade | none | none | ×1 |
   | ⭕ Stone Circle | Stonehenge, Newgrange | more food from farms | 110 Hz | ×1.05 |
   | ⬡ Honeycomb | bee cells | cheapest; extra wood | 123 Hz | ×0.85 |
   | ✳ Octagon | Dome of the Rock | happiness | 147 Hz | ×1.08 |
   | ✴ Star Fort | Bourtange, Goryōkaku | walls 50% stronger | 98 Hz | ×1.3 |
   | ☸ Mandala | Borobudur | two rings, 8 gates, trust | 131 Hz | ×1.4 |

   - Each shape shows **"What people say"** next to **"What we know"**.
   - A short "Why do some temples hum?" note explains the real stone-chamber resonance (about 110 Hz). It also says there is no evidence sound lifted stones, and that the 432 Hz story has no basis in the ancient record.
   - The shape's pattern is drawn faintly in gold on the ground. A top-bar chip shows whether its bonus is working (it needs 70% of the ring standing).
   - On rainforest maps the builders clear the jungle in their way and say how much they cut.
4. **A cleaner screen.**
   - The bottom panel only slides up while something is selected or being built.
   - Prices moved into a tab beside Goals.
   - The menu has three tabs: Game, Learn and Settings.
   - The build list shows goal buildings first (★) and folds rarely used ones under "More buildings".
   - Steering, Bread, Race, decisions, puzzles and News sit in one dock on the left.
   - Background news goes to the village log with an unread count. Danger messages and Obol still pop up.
5. **Beta only: tap counting.** The beta counts which buttons are tapped. It records button names only, nothing personal. Players get a notice and an On/Off switch in Settings. The counts are saved to the beta's database, which only the owner can read.
6. **Fixes:**
   - The phone build drawer covered pop-up windows.
   - Tab labels were cut off on phones and in Spanish.
   - Several menu labels were untranslated in Persian and Spanish.

## Measured (desktop 1280×800, Update 80 → 81)

| Measure | Update 80 | Update 81 |
|---|---|---|
| Map share of the screen | 49% | 68% |
| Pop-ups in 10 minutes | 36 | 12 |
| Buttons on screen | 15 | 17 |

Speed is unchanged: about 61 frames per second, with game logic, drawing and the top bar each well under 1 ms.

## Testing

- The full regression passed: about 45 suites in English, Persian and Spanish, on desktop, a 1920-pixel screen, and phones held upright and sideways.
- New tests cover:
  - debt
  - Foreign Builders
  - sacred shapes:
    - every shape fully closes the town
    - prices
    - bonuses
    - Star Fort wall strength
    - jungle maps
    - save and load
  - the layout
  - menu tabs
  - tap counting
  - saves
  - translations
- No page errors were found in any run.

## Not yet known

- **Balance needs real players.** Prices, interest and the shape bonuses are first guesses.
- **Tap counts only exist once testers play the beta.** Ask Claude to read the `reports` collection of the beta.
