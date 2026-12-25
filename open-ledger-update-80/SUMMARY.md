# Open Ledger: Update 80 summary

**Where to play it:** the beta link only (https://claude.ai/artifact/1rZio5Ebvv3gb2prZpamqv).
The main link and itch.io still have Update 76 and Update 79. Nothing has been pushed there.

## Files in this folder

- `OpenLedger-html5_Update80.zip`: the itch HTML5 upload (one `index.html`).
- `open-ledger-update-80.html`: the single-file version. It works offline.
- `Open-Ledger-Update-80.pdf`: 5 pages of release notes with screenshots.
- The backup from before these changes is in `../open-ledger-update-79/`.

## What was built

1. **Phone top bar.** On phones a slim strip shows the bread price with a ▲/▼/■ trend, plus wood, food, money and people. The ▾ tab folds the full bar away or opens it again. The choice is remembered.
2. **Historical scenarios** (📜 on the start screen). Five 15-minute crises:
   - Germany 1923
   - Zimbabwe 2000–2009
   - Cyprus 2012–2013
   - El Salvador 2021–2025
   - USA 1971

   Each has a briefing, 3–4 real decisions and 2 events, then a "you vs history" result with the true story. Beating history gives +1,000 points and a medal. All text is in English, Persian and Spanish.
3. **Album** (📖 on the start screen and in Menu → More). It has 11 endings and 5 history medals. Locked pages show hints.
4. **Choices that come back.** 14 story choices return about 4 minutes later. A window shows what happened next and exactly what changed.
5. **The village shows its mood on the map.**
   - Price tags over markets turn red when prices rise fast.
   - Protest signs appear when happiness is low.
   - Shops are boarded up when inflation runs away.
   - A queue forms at the bank when trust is low.
   - Bunting goes up when people are happy.

   Obol explains each sign once.
6. **Sound.**
   - A music loop for each age.
   - A drum during raids.
   - A sting for bank runs and crises.
   - A fanfare for new ages and wins.
   - **🎵 Music & sound** in Menu → More turns all of it off.

## What was tested

- Each scenario was played start to finish twice by a test robot. Copying history's choices lost all 5. Careful choices beat history in all 5. It was tested in English on desktop, Persian on a phone and Spanish on a phone.
- The album was tested with:
  - losing the town centre
  - each 2026 door
  - quick-run and scenario unlocks
  - the start-screen and Menu buttons
  - Persian right-to-left layout
- For comebacks, the test played a story, picked a choice and checked that it came back after 4 minutes with the right changes and the 90-second gap between comebacks. Story titles are translated in Persian.
- The map signs were checked in screenshots. The sound test counted the notes played: effects play, music plays while the game runs, and the switch silences everything and saves the setting.
- The full regression ran all 28 earlier and new test suites. 26 passed on the first run.
  - The other 2 found one real problem: on phones, the folded strip covered the tutorial's "next task" bar. This is fixed, and the run timer was moved below that bar.
  - The second failure was a test-order mistake, which is corrected.
  - All the affected suites were run again and passed. Errors: none.

## Things I'm not sure about (worth trying yourself)

- **Music** is generated in the browser, not recorded. It's quiet and simple. You may want it louder, softer or off by default (for classrooms, for example).
- **Scenario difficulty** comes from the robot's tests, not from real players. A person playing well might beat Germany or Zimbabwe more easily than a historian would expect, or find El Salvador's goal unclear.
- **The map signs** are small pixel drawings. On a small phone screen the price tag numbers are tiny.
- Normal game events (raiders, outbreaks, neighbours' offers) still happen during scenarios, which can feel busy. I can switch them off inside scenarios if you prefer.
- Scenario text simplifies real history. Each one ends with a factual "What really happened" paragraph, but a teacher may want to check the wording.

## Next step

Try it on the beta link. When you're happy, tell me and I'll put Update 80 on the main link and push it to itch.
