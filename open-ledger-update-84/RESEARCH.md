# Which gameplay fits Open Ledger best? — Research

Date: 26 December 2026
Question: Open Ledger teaches money, governance, debt, CBDCs and Bitcoin. Today it plays as a real-time strategy (RTS) game. Which style of gameplay would teach these ideas best while keeping what has already been built?

## 1. Short answer

**A turn-based council game set in a living village: "Seasons".**

Each turn is one season:
1. **Council.** You decide with no clock running: taxes, money, loans, buildings and the waiting decision cards. Before you start the season, you say what you think will happen to prices.
2. **The season.** You watch the village live out your decisions for about 20–30 seconds.
3. **The ledger.** A one-page report shows what changed, who won and who lost, and how real history went the same way. It also tells you whether your prediction was right.

This mixes four proven designs:
- **Policy-and-consequence turns.** You make a decision, then see its effects ripple through society.
- **Visible moral trade-offs.** Each choice shows who gains and who pays.
- **A few meters to keep in balance.**
- **A season rhythm.** Building phases and danger phases alternate.

Two parts come from learning research: **a debrief after every turn**, and **many short sessions instead of one long one**.

The current RTS mode stays as it is. Seasons is added next to it, first in the beta.

## 2. What the evidence says about learning

| Finding | Source | What it means for Open Ledger |
|---|---|---|
| Serious games beat ordinary teaching for learning (d = 0.29) and for remembering (d = 0.36). The gain was larger when the game had **several sessions**, was **paired with other teaching**, and was played **in groups**. They were **not** found to be more motivating than ordinary teaching. | Wouters et al. 2013, *Journal of Educational Psychology*, a meta-analysis of 77 comparisons | Short, repeatable turns (seasons) work better than one long session. Group and classroom play should be easy. Fun alone isn't enough: the learning has to be built into the loop. |
| A debrief (reflecting after the action) improves learning in simulations. Most methods only debrief at the end; newer work argues for reflection **during** play too. | Debriefing reviews in simulation-based education (nursing meta-analysis 2020; team-debrief meta-analysis 2013; simulation-game debriefing studies, TU Delft) | A short ledger after **every** season gives a small debrief each turn, not only at the end of the game. |
| Games already load working memory with several tasks at once. Negative feelings such as stress add "extraneous" load, which uses up the attention needed for learning. Too much help can also add load. | Cognitive-load studies of educational games (e.g. Springer EPR 2021 review; affect and load study, 2024) | Real-time pressure (raids, clicking villagers, alerts) competes with the money lessons. A pause for deciding, then a calm period of watching, lowers that load. The evidence for time pressure *specifically* is indirect. |
| Classroom monetary-policy games (central-bank role-play, "Fed Chair" games, Econland) are popular with students and help them grasp **delays**: a policy works seasons later. Evidence of learning gains is mostly small-scale or self-reported. | Economics Network, SERC Carleton, MPRA working papers, IATED 2025 | Show effects with a delay (print now, prices rise next season) and point out that delay in the ledger. Be honest that results are modest: the game supports teaching rather than replacing it. |

## 3. What successful games do (design patterns)

| Game | Pattern | Fit for Open Ledger |
|---|---|---|
| **Democracy** (political simulation, used in civic education by Germany's federal agency, the bpb) | Every policy changes several voter groups and indicators at once. Effects take time and you see them as connections. Critics say it simplifies democracy, so it works best with teaching alongside it. | The council tab: each policy shows **who gains and who loses**. The ledger traces cause and effect. |
| **Frostpunk** (survival city-builder with a "book of laws") | Laws you can't undo; small laws add up into something troubling ("creeping normality"); the city lives out your decisions while you watch. | Money decisions that stack across ages: debasing coins, then printing, then QE, then CBDC controls. "Choices that come back later" already exists in Open Ledger. |
| **Reigns** (card-based reign) | Each card moves a few meters. Too high or too low on any meter ends the reign. The card shows *which* meters move, not by how much. Balance is the skill. | Decision cards in the council show which gauges move. Four gauges: **prices, savings, debt, trust**. |
| **Against the Storm** (roguelite city-builder) | A season cycle (calm, then storm), and each run is different. | Spring to winter in a year, with danger seasons. Quick 12-season games for replay, scores and challenge codes. |
| **Tropico** (city-builder with edicts) | Edicts as quick policy levers. Commentators say it shows the limits of central planning, but it is opaque in places. | Policies are buttons with clear previews, and the ledger explains what happened, which keeps things from feeling opaque. |

## 4. Options compared

| Option | Learning fit | Keeps what's built | Phone and classroom | Effort |
|---|---|---|---|---|
| Today's RTS, made calmer | Low–medium: speed competes with thinking | Everything | Medium | Low |
| Pure card game (Reigns-like) | Medium: clear, but abstract | Little (the village disappears) | High | Medium |
| Civilization-like turns on a big map | High, but heavy | Some | Low | Very high |
| **Seasons: council + watch + ledger** | **High**: decide, see the cause, reflect | **Almost all**: art, ages, debt, templates, disasters, stories, scenarios, endings | **High**: one season fits a lesson step | **Medium** |

## 5. The Seasons design (what is being built)

- **One season** = 60 game-seconds (one loan payment). **One year** = 4 seasons (spring, summer, autumn, winter).
- **Council** (game paused), in three tabs:
  - **Treasury:** taxes up or down; the money actions your buildings allow (loans, coin debasing, printing, gold standard, QE, CBDC tools…); the debt panel.
  - **Build:** choose up to 2 projects. They are placed by the town centre and your villagers build them during the season. Foundation and Foreign Builders offers also appear here.
  - **Cards:** the decisions and news that waited for you.
  - Also: **Advance to the next age** when you're ready.
  - **Predict:** before playing, say whether bread will get dearer, stay the same or get cheaper. Correct guesses score points. (The *predict–observe–explain* teaching technique.)
- **The season:** about 20 seconds at ×3, with a skip button. Stories wait for the next council instead of interrupting.
- **The ledger:**
  - a headline tied to *your* decisions
  - changes in four gauges (prices, savings, debt, trust)
  - winners and losers
  - Obol's link to real history
  - whether your prediction was right
- **Quick game:** 12 seasons with a score and a "Keep playing" button. **Full game:** no limit, all the way to the Bitcoin age.
- **Three languages:** English, Persian, Spanish. Works on phones.

## 6. Limits of this research

- Most evidence for economics games is small-scale or based on what students say. The one large meta-analysis (Wouters et al.) covers serious games in general.
- No study directly compares turn-based and real-time versions of the same educational game. The recommendation combines indirect evidence (cognitive load, debriefing, multiple sessions) with design patterns from successful games.
- The Seasons mode should be tested with real players before it replaces anything. That's why it ships in the beta beside the current mode.

## Sources
- Wouters, van Nimwegen, van Oostendorp & van der Spek (2013), *A meta-analysis of the cognitive and motivational effects of serious games*, J. Educational Psychology 105: https://research.tue.nl/p/en/research-outputs/a-meta-analysis-of-the-cognitive-and-motivational-effects-of-seri
- Debriefing methods in nursing simulation, meta-analysis (2020): https://doi.org/10.1016%2Fj.nedt.2020.104345
- Do team and individual debriefs enhance performance? A meta-analysis (2013): https://pubmed.ncbi.nlm.nih.gov/23516804/
- Debriefing as reflection in simulation games (UGA thesis): https://openscholar.uga.edu/record/9201
- Impulse-Debriefing-Spiral for simulation game facilitation (TU Delft): https://repository.tudelft.nl/record/uuid:dea6c3be-7d3a-4557-a93a-e4c169e986a1
- Cognitive load and digital learning, review (Skulmowski & Xu 2021): https://link.springer.com/article/10.1007/s10648-021-09624-7
- Affect and cognitive load in an adaptive educational game (2024): https://doi.org/10.1145/3613904.3642150
- Monetary-policy role-play game (IATED 2025): https://library.iated.org/view/SOTO2025INF
- Econland simulation (MPRA): https://mpra.ub.uni-muenchen.de/115283/3/MPRA_paper_115283.pdf
- Games in economics teaching (Economics Network): https://economicsnetwork.ac.uk/showcase/rodriguez_gil_games
- Fed Chair classroom activities (SERC Carleton): https://serc.carleton.edu/73766 and https://serc.carleton.edu/74835
- Democracy 4, bpb review for civic education: https://www.bpb.de/lernen/games/546072/democracy-4
- Democracy 4 (developer page): https://positech.co.uk/democracy4
- Frostpunk developers on the book of laws (PC Gamer): https://www.pcgamer.com/frostpunk-developers-on-hope-misery-and-the-ultimately-terrifying-book-of-laws/
- How Reigns makes its decisions work (PC Gamer): https://pcgamer.com/how-reigns-and-its-forthcoming-sequel-make-their-tinderocracy-work
- Reigns design notes (Emily Short): https://emshort.blog/2016/08/20/reigns/
- How Against the Storm mixed city-building and roguelite play (Game Developer): https://www.gamedeveloper.com/road-to-igf-2023/how-against-the-storm-managed-to-mix-city-building-and-roguelite-play
- Tropico (overview): https://en.wikipedia.org/wiki/Tropico_(video_game)
- Teaching with SimCity in American government courses (PS, Cambridge): https://www.cambridge.org/core/services/aop-cambridge-core/content/view/762C8068A6686704C32B51A563E19FA7/S104909651400211Xa.pdf/teaching-with-simcity-using-sophisticated-gaming-simulations-to-teach-concepts-in-introductory-american-government.pdf
