/* Everything the game knows about the real world: places, prices, yields, tickets.
   Prices are US dollars, rounded planning estimates. Change them here and the whole game follows.
   One played day stands for one week of farm time. 4 weeks = 1 month, 48 weeks = 1 year. */
var G = globalThis.G = globalThis.G || {};
(function () {
G.MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* ---------- places ---------- */
G.LOC = {
  boquete: {
    name: 'Boquete highlands', country: 'Panama', elev: 1200, sea: false,
    line: 'Cool, green and very wet. Coffee country under a volcano.',
    temp: [19,19,20,21,21,21,21,21,20,20,20,19],
    rain: [45,25,25,110,330,330,250,340,450,520,330,110],
    psh:  [5.6,6.0,6.2,5.5,4.4,4.1,4.3,4.2,4.0,3.9,4.2,4.9],
    flow: [30,22,18,24,48,60,50,60,75,85,65,42],
    storm: [0,0,0,0,0,0,0,0,.02,.03,.03,0],
    price: 1.0, wage: 25, neighbour: 'Doña Chela', wageWord: 'peón',
    helpWord: 'junta de embarra', permit: 'Water use and any dam need a permit from MiAmbiente. Ask whether the land is titled or only has possession rights (derechos posesorios).',
    fit: { banana:.7, cacao:.2, coffee:1.0, coconut:0, grove:1, milpa:.9, yuca:.7, veg:1.1, tilapia:.5, spirulina:.4, rabbit:1.0, hen:1.0, bees:1.0 },
    best: 'Arabica coffee', bestWhy: 'Altitude is the thing money cannot buy. Sell it roasted, never as cherry.',
    sky: { haze: 0xa6e0f0, top: 0x0a74de }, grass: [0x2f7f3f, 0x82bd48], seed: 11
  },
  samana: {
    name: 'Samaná peninsula', country: 'Dominican Republic', elev: 60, sea: true,
    line: 'Warm rain all year, cacao shade and coconut coast. Hurricanes from August.',
    temp: [24,24,25,26,27,28,28,28,28,27,26,25],
    rain: [160,120,120,150,260,190,200,220,200,230,260,200],
    psh:  [4.2,4.9,5.5,5.8,5.7,6.0,6.1,5.9,5.5,4.9,4.3,4.0],
    flow: [34,30,28,30,46,40,40,42,40,46,48,40],
    storm: [0,0,0,0,0,.02,.05,.13,.16,.10,.03,0],
    price: .92, wage: 17, neighbour: 'Don Rafa', wageWord: 'jornalero',
    helpWord: 'convite', permit: 'Rivers are public. Ask Medio Ambiente and INDRHI before you dam or divert, and insist on a deslinde (surveyed, individual title) before you buy.',
    fit: { banana:1.0, cacao:1.0, coffee:.35, coconut:.95, grove:1, milpa:.85, yuca:1.0, veg:.85, tilapia:1.0, spirulina:.7, rabbit:.75, hen:.95, bees:.9 },
    best: 'Cacao under banana shade', bestWhy: 'Bananas pay from month ten while the cacao grows up. Then make your own bars.',
    sky: { haze: 0xa0e6f2, top: 0x0672e6 }, grass: [0x268449, 0x86c44c], seed: 27
  },
  guanacaste: {
    name: 'Guanacaste coast', country: 'Costa Rica', elev: 25, sea: true,
    line: 'Six months of blazing sun, then the rains. Water is everything.',
    temp: [27,28,29,30,29,28,28,28,27,27,27,27],
    rain: [3,3,6,25,210,250,165,210,330,310,110,15],
    psh:  [6.2,6.6,6.9,6.5,5.3,5.0,5.2,5.1,4.8,4.8,5.3,5.8],
    flow: [14,10,8,7,18,30,24,30,45,48,32,20],
    storm: [0,0,0,0,0,0,0,.01,.03,.04,.02,0],
    price: 1.18, wage: 28, neighbour: 'Doña Mayra', wageWord: 'peón',
    helpWord: 'mano vuelta', permit: 'A stream needs a water concession from the Dirección de Agua (MINAE). The first 50 m of beach is public, and the next 150 m is usually concession land, not titled land.',
    fit: { banana:.7, cacao:.45, coffee:.15, coconut:1.0, grove:.85, milpa:1.0, yuca:.95, veg:.9, tilapia:1.0, spirulina:1.0, rabbit:.6, hen:.9, bees:1.0 },
    best: 'Coconut and spirulina', bestWhy: 'Sun and heat suit both. Spirulina pays in weeks and coconuts pay for decades.',
    sky: { haze: 0xcdeaec, top: 0x107ae4 }, grass: [0x64983f, 0xd6bb55], seed: 43
  }
};
G.BUDGET = {
  tight: { name: 'Shoestring', money: 4000, note: 'Salvage first, buy second.' },
  saver: { name: 'Saver', money: 10000, note: 'Enough for a house and a few mistakes.' },
  easy:  { name: 'Comfortable', money: 25000, note: 'Room to try everything.' }
};

/* ---------- things you can carry, eat or sell ----------
   kcal, prot (g) and veg (kg) are per unit. farm = truck buyer, retail = town market, demand = units a town buys per week at full price. */
G.ITEMS = {
  rice:     { n:'Rice', u:'kg', kcal:3600, prot:70, buy:1.3 },
  beans:    { n:'Beans', u:'kg', kcal:3400, prot:220, buy:2.2, farm:1.4, retail:2.4, demand:25 },
  corn:     { n:'Dry corn', u:'kg', kcal:3600, prot:90, farm:.45, retail:.9, demand:40 },
  yuca:     { n:'Cassava (yuca)', u:'kg', kcal:1330, prot:10, spoil:.1, farm:.35, retail:.9, demand:50 },
  sweetp:   { n:'Sweet potato', u:'kg', kcal:860, prot:16, veg:.5, spoil:.04, farm:.6, retail:1.3, demand:30 },
  squash:   { n:'Squash', u:'kg', kcal:260, prot:10, veg:1, spoil:.05, farm:.4, retail:.9, demand:25 },
  egg:      { n:'Eggs', u:'', kcal:72, prot:6.3, spoil:.08, farm:.16, retail:.28, hotel:.32, demand:90 },
  rabbit:   { n:'Rabbit meat', u:'kg', kcal:1400, prot:210, spoil:.6, farm:5.5, retail:8, hotel:10, demand:6 },
  tilapia:  { n:'Tilapia', u:'kg', kcal:480, prot:95, spoil:.7, farm:3, retail:5, hotel:6, demand:18 },
  greens:   { n:'Leafy greens', u:'kg', kcal:230, prot:20, veg:1, spoil:.5, farm:1.6, retail:3.2, hotel:4, demand:14 },
  tomato:   { n:'Tomatoes & peppers', u:'kg', kcal:180, prot:9, veg:1, spoil:.3, farm:.9, retail:1.9, hotel:2.3, demand:25 },
  herbs:    { n:'Culantro & herbs', u:'bunch', kcal:10, prot:.5, veg:.05, spoil:.4, farm:.5, retail:1, hotel:1.3, demand:40 },
  banana:   { n:'Bananas & plantain', u:'kg', kcal:890, prot:11, veg:.2, spoil:.25, farm:.3, retail:.8, demand:60 },
  coconut:  { n:'Coconuts', u:'', kcal:1000, prot:10, spoil:.02, farm:.4, retail:1.25, hotel:1.5, demand:45 },
  oil:      { n:'Coconut oil', u:'L', kcal:8600, prot:0, farm:7, retail:13, hotel:14, demand:6 },
  cacaowet: { n:'Wet cacao', u:'kg', spoil:.5, farm:1.1 },
  cacaodry: { n:'Fermented dry cacao', u:'kg', farm:3.4, coop:4.6 },
  choco:    { n:'Chocolate bars', u:'', kcal:380, prot:5, farm:2.4, retail:4.2, hotel:4, demand:30 },
  cherry:   { n:'Coffee cherry', u:'kg', spoil:.8, farm:.85 },
  green:    { n:'Green coffee', u:'kg', farm:5, coop:7 },
  roast:    { n:'Roasted coffee', u:'kg', farm:13, retail:26, hotel:22, demand:4 },
  spir:     { n:'Dried spirulina', u:'kg', kcal:2900, prot:580, veg:4, farm:20, retail:38, hotel:30, demand:1.5 },
  honey:    { n:'Honey', u:'kg', kcal:3040, prot:3, farm:6, retail:10, hotel:11, demand:5 },
  milk:     { n:'Goat milk', u:'L', kcal:690, prot:36, spoil:.9, farm:.6, retail:1.2, demand:14 },
  yogurt:   { n:'Strained yogurt', u:'kg', kcal:1150, prot:90, spoil:.18, farm:3.4, retail:7.2, hotel:8.5, demand:9 },
  whey:     { n:'Whey', u:'L', spoil:.6 },
  /* made and packed in the pantry room */
  sweetc:   { n:'Cured sweet potato', u:'kg', kcal:880, prot:16, veg:.5, spoil:.012, farm:.8, retail:1.7, hotel:2, demand:30 },
  bagsp:    { n:'Sweet potato in 2 kg bags', u:'bag', pack:1, spoil:.012, farm:2.1, retail:4.4, hotel:5, demand:20 },
  salad:    { n:'Washed salad', u:'bag', pack:1, spoil:.3, farm:.6, retail:1.45, hotel:1.8, demand:36 },
  eggbox:   { n:'Eggs by the dozen', u:'box', pack:1, spoil:.07, farm:2.3, retail:4.5, hotel:5, demand:9 },
  sauce:    { n:'Tomato sauce', u:'jar', pack:1, kcal:270, prot:12, veg:1.3, farm:2.4, retail:5, hotel:5.6, demand:12 },
  flour:    { n:'Cassava flour', u:'kg', pack:1, kcal:3400, prot:14, farm:1.6, retail:3.6, demand:15 },
  smoked:   { n:'Smoked tilapia', u:'kg', pack:1, kcal:830, prot:165, spoil:.06, farm:7, retail:13, hotel:15, demand:6 },
  chips:    { n:'Plantain chips', u:'bag', pack:1, kcal:950, prot:4, farm:.55, retail:1.3, hotel:1.4, demand:40 },
  /* plant food, all of it made here */
  castings: { n:'Worm castings', u:'kg', soil:1, farm:.25, retail:.6, demand:60 },
  compost:  { n:'Compost', u:'kg', soil:1, farm:.1, retail:.3, demand:80 },
  sludge:   { n:'Pond sludge', u:'kg', soil:1 },
  slurry:   { n:'Biogas slurry', u:'kg', soil:1 },
  scraps:   { n:'Kitchen & garden scraps', u:'kg', soil:1 },
  feed:     { n:'Animal feed', u:'kg', buy:.62 },
  forage:   { n:'Cut forage', u:'kg' },
  manure:   { n:'Manure', u:'kg', soil:1 },
  /* building materials */
  bamboo:   { n:'Bamboo poles', u:'', mat:1 }, log:{ n:'Logs', u:'', mat:1 }, stone:{ n:'Stone', u:'bucket', mat:1 },
  clay:     { n:'Clay soil', u:'bucket', mat:1 }, thatch:{ n:'Palm thatch', u:'bundle', mat:1 },
  /* salvage */
  washer:   { n:'Dead washing machine', u:'', salv:1, buy:15 }, ibc:{ n:'Used 1,000 L IBC tote', u:'', salv:1, buy:60 },
  barrel:   { n:'Food-grade barrel', u:'', salv:1, buy:10 }, pallet:{ n:'Pallet', u:'', salv:1, buy:1.5 },
  sheet:    { n:'Used roofing sheet', u:'', salv:1, buy:4 }, tyre:{ n:'Bicycle tyre & tube', u:'', salv:1, buy:1 },
  glass:    { n:'Old window', u:'', salv:1, buy:9 },
  motor:    { n:'Washer motor', u:'', salv:1 }, drum:{ n:'Steel washer drum', u:'', salv:1 }, pulley:{ n:'Washer pulley & belt', u:'', salv:1 }
};
G.SALVAGE = {
  washer: 'Take it apart at a workbench: the motor makes electricity, the drum screens your dam intake, roasts coffee or houses worms, the pulley works on a ropeway, the glass door becomes a window.',
  ibc: 'Fish tank, grow bed or water tank. Only buy totes that held food: check the label.',
  barrel: 'Sand filter, rain barrel, feed store.', pallet: 'Rabbit hutches, benches, tank stands. Look for the HT stamp (heat treated, not fumigated).',
  sheet: 'Coop and shed roofs. Seal the old nail holes.', tyre: 'A sealed inner tube inside a ram pump keeps the air cushion from dissolving.',
  glass: 'House windows at a quarter of the price.'
};

/* ---------- vegetables for the raised beds (20 m²) ---------- */
G.VEG = {
  greens: { n:'Leafy greens', weeks:5, out:{ greens:22 }, seed:2 },
  beans:  { n:'Bush beans', weeks:10, out:{ beans:9 }, seed:2, fix:12 },
  herbs:  { n:'Culantro & herbs', weeks:8, out:{ herbs:80 }, seed:3 },
  tomato: { n:'Tomatoes & peppers', weeks:12, out:{ tomato:55 }, seed:3 },
  sweetp: { n:'Sweet potato', weeks:16, out:{ sweetp:45 }, seed:1 }
};

/* ---------- plots of one tarea: 629 m², about 25 × 25 m, the Dominican land unit ---------- */
G.PLOT = {
  milpa:   { n:'Milpa: corn, beans, squash', weeks:14, out:{ corn:95, beans:25, squash:40 }, water:3, thirst:.7 },
  yuca:    { n:'Cassava', weeks:40, out:{ yuca:700 }, water:2, thirst:.3 },
  banana:  { n:'Bananas & plantain', first:40, full:60, out:{ banana:29 }, perennial:1, water:4, thirst:.9 },
  cacao:   { n:'Cacao under banana shade', first:144, full:240, out:{ cacaowet:3.65 }, nurse:{ banana:9, from:40, to:170 }, perennial:1, water:3, thirst:.8, season:[.4,.4,.8,1.5,2,1.6,.6,.4,.6,1.4,1.4,.9] },
  coffee:  { n:'Shade coffee', first:120, full:190, out:{ cherry:7.8 }, perennial:1, water:2.5, thirst:.6, season:[2.6,1.6,.6,0,0,0,0,0,.4,1.6,2.4,2.8] },
  coconut: { n:'Coconut palms', first:216, full:336, out:{ coconut:17 }, perennial:1, water:3, thirst:.6 },
  grove:   { n:'Food forest', first:36, full:260, out:{ banana:12, cacaowet:1.1, coconut:3, herbs:5 }, perennial:1, water:2, thirst:.35, soil:.95 }
};

/* ---------- the catalogue ----------
   lines: [text, quantity, unit, unit price, key]. A key means you can supply it yourself (gathered or salvaged). */
const L = (n, q, u, p, k) => ({ n, q, u, p, k });
G.CATS = { water:'Water', food:'Food', loop:'Closed loops', power:'Power', house:'Shelter', cash:'Cash crops', work:'Workshop', auto:'Automation' };
G.BUILD = {
  /* water */
  weir: { n:'Small dam (weir)', cat:'water', place:'stream', hours:30, h:2, foot:[9,2.4],
    d:'A knee-high wall of stone and sandbags. It gives your pump and turbine a steady pool to drink from.',
    lines:[ L('River stone',40,'bucket',.8,'stone'), L('Sandbags',60,'',.5), L('Cement',4,'bag',9), L('Clay to seal the upstream face',10,'bucket',.5,'clay'), L('Intake screen (a washer drum fits)',1,'',45,'drum'), L('Outlet pipe and valve',1,'set',22) ],
    tip:'Build it just above a rapid: every metre the stream falls below the dam is free power.', learn:'dam',
    ups:{ coanda:{ n:'Self-cleaning intake', p:65, h:4, auto:1, d:'A curved steel screen. The water falls through and the leaves slide off.' } } },
  ram: { n:'Ram pump', cat:'water', place:'bank', hours:12, h:1, foot:[1.4,1], pipe:{ text:'Steel drive pipe', p:7, to:'weir' }, pipe2:{ text:'Delivery pipe, 20 mm poly', p:.6, to:'tank' },
    d:'Lifts water uphill day and night with no fuel and no electricity. The falling water does the work.',
    lines:[ L('Brass check valve',1,'',34), L('Waste valve',1,'',30), L('Tees, nipples, gauge',1,'set',38), L('Air chamber, 4 in PVC',1,'',24), L('Sealed inner tube for the air cushion',1,'',5,'tyre'), L('Cement for the base',1,'bag',9) ],
    tip:'Place it downstream of the dam and as low as you can. More fall means more water.', learn:'ram' },
  tank: { n:'IBC water tank, 1,000 L', cat:'water', place:'ground', hours:4, h:2, foot:[1.6,1.4], cap:1000,
    d:'A used tote on a stand. Paint it dark or algae will move in.',
    lines:[ L('IBC tote',1,'',70,'ibc'), L('Stand from pallets',2,'',4,'pallet'), L('Valve and fittings',1,'set',14), L('Dark paint',1,'tin',10) ],
    tip:'Put it uphill of everything. Ten metres of height gives one bar of pressure.', learn:'gravity' },
  tankbig: { n:'Water tank, 2,500 L', cat:'water', place:'ground', hours:8, h:2.4, foot:[2.2,2.2], cap:2500,
    d:'The black tank you see on every roof in Latin America, on a stone pad.',
    lines:[ L('Poly tank',1,'',340), L('Stone for the pad',10,'bucket',.8,'stone'), L('Cement',2,'bag',9), L('Valve and fittings',1,'set',25) ],
    tip:'In a six-month dry season, storage matters more than flow.', learn:'gravity' },
  filter: { n:'Sand water filter', cat:'water', place:'ground', hours:4, h:1.4, foot:[1,1],
    d:'A barrel of clean sand with a living layer on top. Turns stream water into drinking water.',
    lines:[ L('Barrel',1,'',18,'barrel'), L('Washed sand and gravel',8,'bucket',1.5), L('Diffuser plate and tap',1,'set',16) ],
    tip:'Boil your water for the first month while the living layer grows.', learn:'filter' },
  /* food */
  beds: { n:'Raised vegetable beds', cat:'food', place:'ground', hours:14, h:.8, foot:[6.4,5],
    d:'Four beds, 20 m². The fastest food you can grow, and the best use of worm castings.',
    lines:[ L('Bamboo edging',8,'pole',2.5,'bamboo'), L('Compost to start',10,'bag',3), L('Seeds',1,'set',8) ],
    tip:'Pick a crop once it is built. Keep it below a water tank and you can add drip lines.', learn:'veg',
    ups:{ drip:{ n:'Drip lines', p:38, h:4, d:'Waters itself from any tank that stands higher than the beds.' }, mulch:{ n:'Straw mulch', p:6, h:2, d:'Halves weeds and evaporation.' }, valve:{ n:'Smart valve and soil probe', p:52, h:2, auto:1, need:'brain', d:'Waters only when the soil asks for it. Needs drip lines and the farm computer. About a third less water.' }, bot:{ n:'Garden robot', p:2650, h:16, auto:1, need:'brain', kwh:.5, d:'An open-source gantry rides over the beds. It sows, waters and weeds. You still pick.' } } },
  coop: { n:'Hen house, 6 hens', cat:'food', place:'ground', hours:22, h:2.4, foot:[4.4,3.4], animals:6,
    d:'About four eggs a hen each week, manure for the worms, and pest control.',
    lines:[ L('Bamboo frame',14,'pole',2.5,'bamboo'), L('Hardware cloth',12,'m',4.5), L('Roofing',4,'sheet',8,'sheet'), L('Hinges, nails, latch',1,'set',12), L('Feeder and drinker',1,'set',10), L('Laying hens',6,'',12) ],
    tip:'Hens need a little protein. Fly larvae and worms can replace half the bought feed.', learn:'hens',
    ups:{ guard:{ n:'Predator apron and night door', p:28, h:4, d:'Buried mesh keeps opossums and dogs out.' }, more:{ n:'Six more hens', p:72, h:1, d:'Doubles eggs, feed and manure.' }, door:{ n:'Automatic door and feeder', p:135, h:4, auto:1, d:'Opens at dawn, closes at dusk, feeds twice a day. It has its own small solar cell.' } } },
  hutch: { n:'Rabbit hutches', cat:'food', place:'ground', hours:16, h:2, foot:[4,2], animals:4,
    d:'One buck and three does. Quiet, small, and they eat leaves instead of bought grain.',
    lines:[ L('Pallet wood',8,'',4,'pallet'), L('Wire mesh floor',1,'roll',30), L('Roofing',2,'sheet',8,'sheet'), L('Drinkers',1,'set',12), L('Breeding rabbits',4,'',16) ],
    tip:'Rabbits suffer above 30 °C. On the coast, give them shade and moving air.', learn:'rabbits',
    ups:{ shade:{ n:'Shade roof and cross-breeze', p:32, h:6, d:'Removes most of the heat penalty.' }, hedge:{ n:'Mulberry forage hedge', p:25, h:10, d:'Feeds them for free after planting.' } } },
  goats: { n:'Two milk goats and a kid', cat:'food', place:'ground', hours:24, h:2.4, foot:[6.4,5.2], animals:3,
    d:'They eat what you would rather not: weeds, hedge, banana leaves. About 26 litres of milk a week.',
    lines:[ L('Bamboo fence and frame',26,'pole',2.5,'bamboo'), L('Roofing',3,'sheet',8,'sheet'), L('Raised floor from pallets',3,'',4,'pallet'), L('Milking pail, strainer, bell',1,'set',34), L('Milk does',2,'',95), L('Kid',1,'',30) ],
    tip:'Goats hate rain and wet feet. Give them a dry raised floor and they stay healthy.', learn:'goats',
    ups:{ hedge:{ n:'Living fence of leucaena and mulberry', p:28, h:10, d:'Feeds them for free after ten weeks.' } } },
  pond: { n:'Tilapia pond, 60 m²', cat:'food', place:'ground', hours:60, h:.8, foot:[11,7],
    d:'Dug by hand, sealed with clay. 120 fingerlings become plate-size in about six months.',
    lines:[ L('Clay to seal',20,'bucket',.5,'clay'), L('Overflow pipe and screen',1,'set',33), L('Lime and starter manure',1,'set',10), L('Fingerlings',120,'',.18) ],
    tip:'Tilapia are an invader. Screen the outlet so none reach the river.', learn:'pond',
    ups:{ air:{ n:'Solar aerator', p:55, h:2, d:'More oxygen: a quarter more fish and less sickness, using 0.3 kWh a day.', kwh:.3 }, link:{ n:'Overflow pipe to the crops', p:42, h:5, d:'Rich pond water runs to your two nearest crops all week. It feeds them, waters them and keeps the pond fresh.' }, weed:{ n:'Floating plants', p:12, h:1, d:'Duckweed and water lettuce clean the water, and the fish eat a third less bought feed.' } } },
  aqua: { n:'Aquaponics, two IBC totes', cat:'food', place:'ground', hours:26, h:2, foot:[5.4,3], kwh:1.1,
    d:'Fish feed the plants, plants clean the water. Uses about a tenth of the water of a garden bed.',
    lines:[ L('IBC totes, cut',2,'',70,'ibc'), L('Gravel for grow beds',30,'bucket',.8,'stone'), L('45 W pump',1,'',38), L('Air pump with battery backup',1,'',32), L('Bell siphon plumbing',1,'set',30), L('Fingerlings',40,'',.18), L('Seedlings',1,'tray',8), L('Water test kit',1,'',25) ],
    tip:'It needs power around the clock. Without air, the fish are in trouble within hours.', learn:'aqua' },
  bees: { n:'Two beehives', cat:'food', place:'ground', hours:8, h:1.2, foot:[2.4,1.2],
    d:'Honey, wax, and up to a fifth more coffee cherries nearby.',
    lines:[ L('Hive boxes',2,'',45), L('Colonies',2,'',42), L('Suit and smoker',1,'set',60) ],
    tip:'Keep them well away from the house. Honeybees here are Africanised and defensive.', learn:'bees' },
  pantry: { n:'Pantry room', cat:'food', place:'ground', hours:18, h:2.9, foot:[4.8,3.8],
    d:'A cool, shaded room for everything you harvest. Shelves, crates, a scale and a packing table: cure it, pack it, sell it.',
    lines:[ L('Bamboo frame',10,'pole',2.5,'bamboo'), L('Roofing',4,'sheet',8,'sheet'), L('Shelves from pallets',6,'',4,'pallet'), L('Crates, jars and sacks',1,'set',28), L('Scale, bags and labels',1,'set',32) ],
    tip:'Fresh food keeps more than half as long again in here. Pack what you will not eat.', learn:'pantry',
    ups:{ cool:{ n:'Clay-pot coolers', p:24, h:3, d:'A pot in a pot with wet sand between. Drying water carries the heat away, so greens and fish keep longer. No power.' }, label:{ n:'Your own label and stamp', p:38, h:2, d:'People remember a name. Packed goods sell for a tenth more.' } } },
  /* loops */
  compost: { n:'Compost bin', cat:'loop', place:'ground', hours:4, h:1.2, foot:[2.8,1.4],
    d:'Kitchen scraps, weeds, stalks and manure go in. Fertiliser for every plant comes out, for free.',
    lines:[ L('Pallets, stood on edge',5,'',4,'pallet'), L('Wire and a lid',1,'set',6) ],
    tip:'One part green and wet, two parts brown and dry. If it smells, add leaves.', learn:'compost',
    ups:{ turn:{ n:'Turning fork and thermometer', p:22, h:1, d:'Air makes it hot. Ready in half the time.' }, bay:{ n:'Second bay', p:20, h:3, d:'Room for twice as much: one fills while the other ripens.' } } },
  worms: { n:'Worm farm', cat:'loop', place:'ground', hours:6, h:1.2, foot:[2.6,1.4],
    d:'Red wigglers turn manure and scraps into the best fertiliser on the farm.',
    lines:[ L('Bin (a washer drum drains perfectly)',1,'',30,'drum'), L('Red wigglers',1,'kg',30), L('Roof',1,'sheet',8,'sheet') ],
    tip:'Feed it manure and scraps. Spread the castings on any crop.', learn:'worms',
    ups:{ bsf:{ n:'Black soldier fly bin', p:18, h:3, d:'Larvae climb out by themselves and replace half your bought feed.' } } },
  spir: { n:'Spirulina pond, 20 m²', cat:'loop', place:'ground', hours:30, h:.8, foot:[9,3.6], kwh:.5,
    d:'A shallow, salty, green raceway. The most protein per square metre of anything here.',
    lines:[ L('Pond liner',30,'m²',2.6), L('Bamboo frame',10,'pole',2.5,'bamboo'), L('Paddle motor (a washer motor works)',1,'',65,'motor'), L('Baking soda, salt, nutrients',1,'set',48), L('Live starter culture',1,'',60), L('Harvest cloth and press',1,'set',25), L('Rain cover',1,'',45) ],
    tip:'Loves heat and sun. Keep rain out and keep the pH near 10.', learn:'spirulina' },
  biogas: { n:'Biogas digester', cat:'loop', place:'ground', hours:20, h:1.2, foot:[5,2],
    d:'Manure in, cooking gas and liquid fertiliser out.',
    lines:[ L('Tubular digester bag, 4 m³',1,'',120), L('Pipe, valves, water trap',1,'set',35), L('Burner',1,'',22) ],
    tip:'Needs about 40 kg of manure and scraps a week to cook for one person.', learn:'biogas' },
  toilet: { n:'Composting toilet', cat:'loop', place:'ground', hours:18, h:2.6, foot:[1.8,1.8],
    d:'No water, no smell if you add sawdust. Keeps sickness out of your stream.',
    lines:[ L('Bamboo frame',10,'pole',2.5,'bamboo'), L('Roofing',2,'sheet',8,'sheet'), L('Seat, vent, buckets',1,'set',34) ],
    tip:'Keep it 30 m from the stream. Rest the compost a full year and use it only on trees.', learn:'toilet' },
  /* power */
  solar: { n:'Solar kit, 800 W + battery', cat:'power', place:'ground', hours:10, h:2, foot:[3.4,2.2], kwp:.8, batt:2.5,
    d:'Two panels, a charge controller, an inverter and a 2.5 kWh lithium battery.',
    lines:[ L('400 W panels',2,'',110), L('MPPT charge controller',1,'',95), L('1,000 W inverter',1,'',140), L('LiFePO4 battery, 2.5 kWh',1,'',420), L('Cable, fuses, earthing',1,'set',65), L('Bamboo rack',6,'pole',2.5,'bamboo') ],
    tip:'Face the equator and keep it out of tree shade.', learn:'solar',
    ups:{ more:{ n:'Two more panels', p:255, h:3, d:'Another 800 W.', kwp:.8 }, straps:{ n:'Storm anchors', p:24, h:2, d:'Survives most storms.' } } },
  hydro: { n:'Washing-machine turbine', cat:'power', place:'bank', hours:26, h:1.4, foot:[1.8,1.6], pipe:{ text:'Penstock, 3 in PVC', p:3.2, to:'weir' },
    d:'A washer motor spun by a water jet. Runs all night, in the rain, for years.',
    lines:[ L('Permanent-magnet motor',1,'',120,'motor'), L('Pelton runner',1,'',130), L('Nozzles and housing',1,'set',45), L('Rectifier and cable',1,'set',30), L('Charge controller and dump load',1,'',95), L('Inverter',1,'',140) ],
    tip:'Go as far below the dam as you can. Power is flow × fall.', learn:'hydro' },
  battery: { n:'Extra battery, 2.5 kWh', cat:'power', place:'ground', hours:2, h:1, foot:[1.2,.8], batt:2.5,
    d:'Carries the farm through the night and cloudy days.',
    lines:[ L('LiFePO4 battery, 2.5 kWh',1,'',420), L('Ventilated box and fuse',1,'set',30) ], tip:'Lithium iron phosphate lasts about 10 years. Lead-acid costs half and lasts three.', learn:'solar' },
  /* shelter */
  quincha: { n:'Bamboo and earth house', cat:'house', house:1, place:'ground', hours:240, h:5, foot:[8.6,7.6], roof:60,
    d:'Quincha, also called bahareque. Cool, earthquake-friendly and mostly made from your own land. 36 m².',
    lines:[ L('Bamboo',120,'pole',2.5,'bamboo'), L('Log posts and ridge',14,'',10,'log'), L('Clay for daub',160,'bucket',.5,'clay'), L('Stone footing',60,'bucket',.8,'stone'), L('Palm thatch roof',70,'bundle',3,'thatch'), L('Cement',14,'bag',9), L('Borax-boric treatment',1,'set',35), L('Lime plaster',1,'set',90), L('Windows',4,'',35,'glass'), L('Door',1,'',90), L('Nails, ties, bolts',1,'set',120), L('Wiring and plumbing',1,'set',340) ],
    storm:.55, cool:.95, tip:'Good boots and a good hat: stone footing below, wide eaves above.', learn:'house' },
  ceb: { n:'Compressed earth block house', cat:'house', house:1, place:'ground', hours:310, h:5, foot:[8.6,7.6], roof:60,
    d:'Blocks pressed from your own subsoil with a little cement. Solid, cool and quiet. 36 m².',
    lines:[ L('Block press rental',1,'',180), L('Subsoil',300,'bucket',.5,'clay'), L('Cement',45,'bag',9), L('Stone footing',60,'bucket',.8,'stone'), L('Rebar and ring beam',1,'set',190), L('Roof timbers',14,'',10,'log'), L('Roofing',24,'sheet',9,'sheet'), L('Windows',4,'',35,'glass'), L('Door',1,'',90), L('Hardware',1,'set',110), L('Wiring and plumbing',1,'set',340) ],
    storm:.8, cool:.9, tip:'Test the soil: you want roughly 70% sand and 30% clay and silt.', learn:'house' },
  block: { n:'Concrete block house', cat:'house', house:1, place:'ground', hours:290, h:5, foot:[8.6,7.6], roof:60,
    d:'What most neighbours build. Strong in a hurricane, hot in the afternoon, and nearly all of it is bought. 36 m².',
    lines:[ L('Concrete blocks',1100,'',.9), L('Cement',90,'bag',9), L('Rebar',1,'set',420), L('Sand and gravel',1,'load',260), L('Roof timbers',14,'',10,'log'), L('Roofing',24,'sheet',9,'sheet'), L('Windows',4,'',35,'glass'), L('Door',1,'',90), L('Hardware',1,'set',110), L('Wiring and plumbing',1,'set',340) ],
    storm:.92, cool:.5, tip:'Fill the corners and ring beam with rebar or it is only a pile of blocks.', learn:'house' },
  stilt: { n:'Timber house on stilts', cat:'house', house:1, place:'ground', hours:230, h:6.2, foot:[8.6,7.6], roof:60,
    d:'The Caribbean answer: air under the floor, dry feet in a flood, breeze through the walls. 36 m².',
    lines:[ L('Sawn lumber',3.2,'m³',420), L('Log posts',12,'',18,'log'), L('Concrete feet',10,'bag',9), L('Roofing',24,'sheet',9,'sheet'), L('Windows',4,'',35,'glass'), L('Door',1,'',90), L('Bolts, screws, straps',1,'set',260), L('Termite treatment',1,'set',60), L('Wiring and plumbing',1,'set',340) ],
    storm:.65, cool:1, tip:'Use rot-proof species and keep the posts off bare soil.', learn:'house' },
  container: { n:'Shipping container home', cat:'house', house:1, place:'ground', hours:90, h:4.2, foot:[7.6,4.4], roof:28,
    d:'Fast and secure, but a steel box in the tropics is an oven until you shade and insulate it. 15 m².',
    lines:[ L('Used 20 ft container',1,'',2600), L('Truck and crane',1,'',650), L('Insulation',1,'set',420), L('Second roof for shade',10,'sheet',9,'sheet'), L('Windows cut in',3,'',45,'glass'), L('Door',1,'',90), L('Cement feet',6,'bag',9), L('Wiring and plumbing',1,'set',340) ],
    storm:.95, cool:.25, tip:'Never bury it, and never skip the second roof.', learn:'house' },
  /* cash crops */
  milpa: { n:'Milpa plot', cat:'cash', plot:'milpa', place:'plot', hours:26, h:2, foot:[25,25],
    d:'Corn, beans and squash together. Your calories for months from one plot.',
    lines:[ L('Seed corn, beans, squash',1,'set',14) ], tip:'Best sown at the start of the rains.', learn:'staples' },
  yuca: { n:'Cassava plot', cat:'cash', plot:'yuca', place:'plot', hours:24, h:2, foot:[25,25],
    d:'Plant sticks, wait ten months, dig up most of a year of calories. Shrugs off drought.',
    lines:[ L('Stem cuttings',1,'bundle',10) ], tip:'Leave it in the ground until you need it. Always cook it.', learn:'staples' },
  banana: { n:'Banana plot', cat:'cash', plot:'banana', place:'plot', hours:32, h:3, foot:[25,25],
    d:'64 plants. First bunches in ten months, then fruit every week.',
    lines:[ L('Clean suckers',64,'',.9), L('Compost',16,'bag',3) ], tip:'Leave one follower per plant and chop the old stems for mulch.', learn:'cash' },
  cacao: { n:'Cacao plot with banana shade', cat:'cash', plot:'cacao', place:'plot', hours:40, h:3, foot:[25,25],
    d:'64 grafted trees. Three years to the first pods, then decades of chocolate.',
    lines:[ L('Grafted seedlings',64,'',1.1), L('Banana suckers for shade',20,'',.9), L('Compost',12,'bag',3) ], tip:'The bananas feed and pay you while the cacao grows.', learn:'cacao' },
  coffee: { n:'Shade coffee plot', cat:'cash', plot:'coffee', place:'plot', hours:44, h:2, foot:[25,25],
    d:'168 arabica plants under light shade. First real harvest in the third year.',
    lines:[ L('Seedlings',168,'',.55), L('Shade trees',9,'',1.5), L('Compost',12,'bag',3) ], tip:'Below about 800 m, arabica struggles with heat and rust.', learn:'coffee' },
  coconut: { n:'Coconut plot', cat:'cash', plot:'coconut', place:'plot', hours:14, h:4, foot:[25,25],
    d:'Nine hybrid palms. Four and a half years to the first nuts, then 60 years of them.',
    lines:[ L('Hybrid seedlings',9,'',4), L('Compost and salt',8,'bag',3) ], tip:'Graze or plant between the rows while you wait.', learn:'cash' },
  /* workshop */
  bench: { n:'Workbench', cat:'work', place:'ground', hours:4, h:1.2, foot:[2.4,1.2],
    d:'Where dead appliances become parts. Take washing machines apart here.',
    lines:[ L('Pallets',4,'',4,'pallet'), L('Hand tools',1,'set',60) ], tip:'Buy a dead washer from the scrap pile by the road.', learn:'upcycle' },
  tackle: { n:'Hoist with block and tackle', cat:'work', place:'ground', hours:6, h:3.4, foot:[2.6,2.2],
    d:'Three poles and some pulleys. Lets one person move what used to take six.',
    lines:[ L('Poles',3,'',2.5,'bamboo'), L('Pulley blocks',2,'',19), L('Rope, 60 m of 12 mm',1,'',32) ], tip:'With it you can shift the big boulders and drag whole trunks.', learn:'pulley' },
  shed: { n:'Processing shed', cat:'work', place:'ground', hours:34, h:3, foot:[6,4.4],
    d:'Ferment, dry, roast, grind. The place where a crop doubles in price.',
    lines:[ L('Bamboo frame',12,'pole',2.5,'bamboo'), L('Roofing',10,'sheet',8,'sheet'), L('Fermenting boxes',3,'',18), L('Drying beds',1,'set',30), L('Tables and scale',1,'set',40) ], tip:'Sell fermented and dry cacao, not wet. Sell roasted coffee, not cherry.', learn:'value',
    ups:{ choco:{ n:'Chocolate kit: small grinder, moulds', p:620, h:4, d:'Turns 1 kg of dry cacao into about 14 bars.' }, roaster:{ n:'Pulper and drum roaster', p:340, h:8, k:'drum', kp:160, d:'A washer drum over a gas ring roasts 3 kg at a time.' }, dairy:{ n:'Yogurt corner: pot, thermometer, cloth', p:46, h:2, d:'Turns 4 L of milk into 1 kg of thick strained yogurt. The whey feeds your hens.' }, press:{ n:'Coconut oil press', p:140, h:3, d:'Ten nuts make about one litre.' } } },
  ropeway: { n:'Gravity ropeway', cat:'work', place:'ground', hours:24, h:4, foot:[2.4,2.4], pipe:{ text:'Steel cable, 6 mm', p:1.4, to:'stall' },
    d:'A full crate rolls downhill and pulls the empty one back up. Mountain farms have used them for a century.',
    lines:[ L('Posts',4,'',10,'log'), L('Cable pulleys',4,'',22,'pulley'), L('Crates',2,'',12), L('Brake and rope',1,'set',38) ], tip:'Place it on the hill, at least 6 m above the road. Halves harvest work.', learn:'pulley' },
  /* automation: one helper at a time, each one takes a real chore off your list */
  brain: { n:'Farm computer', cat:'auto', place:'ground', hours:8, h:3.4, foot:[1.6,1.4], kwh:.15,
    d:'A small computer in a dry box with a radio mast. It reads every sensor on the farm and tells you each morning what matters. It works without internet.',
    lines:[ L('Single-board computer, case and card',1,'set',95), L('LoRa radio gateway',1,'',70), L('Weather sensors',1,'set',48), L('Weatherproof box and fuse',1,'set',32), L('Mast',2,'pole',2.5,'bamboo') ],
    tip:'Automate a job only after you have done it by hand. Then you know what good looks like.', learn:'auto' },
  scout: { n:'Crop scout', cat:'auto', place:'ground', hours:5, h:2.6, foot:[1.4,1.4], kwh:.1, need:'brain',
    d:'A camera on a pole and a phone app that knows sick leaves from healthy ones. It finds pests while they are still few.',
    lines:[ L('Outdoor cameras',2,'',38), L('Used phone for close-ups',1,'',55), L('Pole',1,'',2.5,'bamboo'), L('Cable and housing',1,'set',22) ],
    tip:'The app points. You look closer and decide.', learn:'auto' },
  trike: { n:'Electric cargo trike', cat:'auto', place:'ground', hours:10, h:1.6, foot:[2.8,1.6], kwh:.35,
    d:'Carries 150 kg to town on sunshine. No more waiting for a ride.',
    lines:[ L('Used cargo trike frame',1,'',260), L('Hub motor kit',1,'',290), L('Battery, 1 kWh',1,'',240), L('Crates',2,'',12), L('Brakes, lights, tyres',1,'set',75) ],
    tip:'Charge it at midday, when the panels make more than you can use.', learn:'auto' },
  pergola: { n:'Solar pergola', cat:'auto', place:'ground', hours:36, h:3.2, foot:[6.4,4.6], kwp:1.6,
    d:'Panels as a roof over a green, shady place to sit. Power above, vines and cool air below.',
    lines:[ L('400 W panels',4,'',110), L('Log posts',6,'',10,'log'), L('Bamboo rafters',14,'pole',2.5,'bamboo'), L('Charge controller',1,'',95), L('Cable, fuses, earthing',1,'set',70), L('Climbing beans and passion fruit',1,'set',12) ],
    tip:'It has no battery of its own. Pair it with one.', learn:'solar' },
  grove: { n:'Food forest plot', cat:'cash', plot:'grove', place:'plot', hours:46, h:4, foot:[25,25],
    d:'Tall trees, fruit trees, bananas, cacao, herbs and roots in one plot, planted in layers like a young forest. The soil gets better each year.',
    lines:[ L('Native timber seedlings',24,'',.8), L('Fruit and cacao seedlings',30,'',1.4), L('Banana suckers',20,'',.9), L('Seeds for ground cover',1,'set',9), L('Compost',10,'bag',3) ],
    tip:'Plant thickly, then prune hard and leave the cuttings on the ground.', learn:'forest' },
  kite: { n:'Floating wind turbine', cat:'auto', place:'ground', hours:28, h:2, foot:[3,3], kite:1, need:'brain',
    d:'A ring of helium holds a small turbine up where the wind is steady. The farm computer reels it in before a storm. Real ones are still prototypes.',
    lines:[ L('Helium ring and fins',1,'',620), L('Light generator and blades',1,'set',410), L('Tether with power core, 40 m',1,'',190), L('Winch and controller',1,'set',260), L('Cement for the anchor',4,'bag',9) ],
    tip:'It makes power at night and on cloudy days, exactly when the panels do not.', learn:'solarpunk' },
  hub: { n:'Village workshop and seed library', cat:'auto', house2:1, place:'ground', hours:130, h:4.6, foot:[8,6],
    d:'An open room by your land: shared tools, shared seed, a repair bench, and a class every week.',
    lines:[ L('Bamboo frame',60,'pole',2.5,'bamboo'), L('Log posts',12,'',10,'log'), L('Roofing',22,'sheet',9,'sheet'), L('Benches and shelves from pallets',14,'',4,'pallet'), L('Shared tools',1,'set',380), L('Seed jars and dry store',1,'set',90), L('Solar lights and sockets',1,'set',160) ],
    tip:'Agree the rules together, write them on the wall, and let the group change them.', learn:'commons' }
};
/* Upgrades every house can take */
G.HOUSEUPS = {
  gutter:{ n:'Gutters and downpipe', p:85, h:8, d:'Every millimetre of rain on the roof becomes water in your tanks.' },
  lights:{ n:'LED lights and sockets', p:35, h:3, d:'0.25 kWh a day. Work and read after dark.', kwh:.25 },
  fridge:{ n:'Efficient fridge', p:240, h:1, d:'0.8 kWh a day. Fresh food lasts four times longer.', kwh:.8 },
  tap:{ n:'Kitchen tap from the tank', p:40, h:4, d:'Tank water at the sink. Add a sand filter to drink it.' },
  net:{ n:'Window screens and bed net', p:48, h:3, d:'Fewer mosquitoes, less dengue.' },
  moss:{ n:'Living roof', p:140, h:22, d:'Moss, ferns and flowers over a membrane. Cooler rooms, softer rain, more wild visitors.' },
  straps:{ n:'Hurricane straps and shutters', p:95, h:10, d:'Ties the roof to the ground.' }
};

/* ---------- processing ---------- */
G.RECIPES = [
  { id:'dry', n:'Ferment and dry cacao', from:{ cacaowet:3 }, to:{ cacaodry:1 }, h:.35, note:'5–6 days in the box, 7 on the beds' },
  { id:'choco', n:'Make chocolate', from:{ cacaodry:1 }, cost:.9, to:{ choco:14 }, h:1.2, up:'choco', note:'Roast, crack, grind 24 h, temper. Sugar and wrappers cost $0.90' },
  { id:'green', n:'Pulp, wash and dry coffee', from:{ cherry:5 }, to:{ green:1 }, h:.3, up:'roaster', note:'Ferment overnight, dry for 10 days' },
  { id:'roast', n:'Roast and bag coffee', from:{ green:1 }, cost:.6, to:{ roast:.82 }, h:.25, up:'roaster', note:'Loses about 18% of its weight' },
  { id:'yog', n:'Culture and strain yogurt', from:{ milk:4 }, to:{ yogurt:1 }, by:{ whey:3 }, h:.35, up:'dairy', note:'Heat to 85 °C, cool to 43 °C, stir in a spoon of the last batch, keep warm overnight, strain' },
  { id:'oil', n:'Press coconut oil', from:{ coconut:10 }, to:{ oil:1 }, h:.6, up:'press', note:'Dry the grated meat first' },
  { id:'cure', at:'pantry', n:'Cure sweet potatoes', from:{ sweetp:1 }, to:{ sweetc:.95 }, h:.012, days:1, note:'A week in a warm, damp corner. Cuts heal, starch turns to sugar, and they keep for months' },
  { id:'bagsp', at:'pantry', n:'Bag cured sweet potatoes', from:{ sweetc:2 }, cost:.08, to:{ bagsp:1 }, h:.03, note:'Brush off the soil, sort by size, weigh 2 kg, tie' },
  { id:'salad', at:'pantry', n:'Wash and bag salad', from:{ greens:.25 }, cost:.06, to:{ salad:1 }, h:.03, note:'Pick at dawn, rinse in cold clean water, spin dry in a cloth' },
  { id:'eggbox', at:'pantry', n:'Box the eggs', from:{ egg:12 }, cost:.1, to:{ eggbox:1 }, h:.03, note:'Wipe dry, never wash. Pointed end down' },
  { id:'sauce', at:'pantry', n:'Cook and jar tomato sauce', from:{ tomato:1.5 }, cost:.35, to:{ sauce:1 }, h:.12, note:'Simmer an hour, a spoon of lime juice in each jar, boil the closed jars' },
  { id:'flour', at:'pantry', n:'Grate, press and dry cassava', from:{ yuca:3.2 }, to:{ flour:1 }, h:.12, days:1, note:'Peel, grate, press the water out, then toast it dry. Never use it raw' },
  { id:'smoke', at:'pantry', n:'Salt and smoke fish', from:{ tilapia:1.8 }, cost:.3, to:{ smoked:1 }, h:.2, note:'An hour in salt, six hours in warm hardwood smoke' },
  { id:'chips', at:'pantry', n:'Fry and bag plantain chips', from:{ banana:.6 }, cost:.18, to:{ chips:1 }, h:.05, note:'Slice thin while green, fry, salt, seal when cold' }
];

/* ---------- levels ---------- */
G.LEVELS = [
  { n:'Arrival', d:'Shelter, clean water, a fire. The first week is about not getting sick.', goals:[
    ['Say hello to your neighbour at the roadside stall', S => S.f.met], ['Boil water at the campfire and drink it', S => S.f.boiled],
    ['Gather 5 bamboo poles and 5 buckets of stone', S => S.f.bam >= 5 && S.f.sto >= 5], ['Sleep one night in the tent', S => S.day >= 1 ] ],
    r:60, rt:'Your neighbour lends you a hand and sells you a hen on credit.' },
  { n:'First food', d:'Hens, rabbits, vegetables or tilapia? Compare them in the notebook, then commit.', goals:[
    ['Build one: hen house, hutches, vegetable beds or pond', S => G.has(S,'coop','hutch','beds','pond','aqua')], ['Plant a crop in raised beds or a plot', S => S.f.planted], ['Eat something you produced', S => S.f.ownFood > 0 ] ],
    r:80, rt:'Neighbours trade you seed worth' },
  { n:'Water that climbs', d:'No grid, no fuel. Make the stream lift itself to the top of the hill.', goals:[
    ['Build a small dam above a rapid', S => G.has(S,'weir')], ['Set a tank at least 8 m above the stream', S => S.b.some(b => b.done && G.BUILD[b.t].cap && b.above >= 8)], ['Build a ram pump and store 800 L', S => G.has(S,'ram') && S.tankL >= 800 ] ],
    r:120, rt:'The next farm pays you to look at their pump' },
  { n:'Light without a bill', d:'Solar by day, or a washing machine in the stream day and night.', goals:[
    ['Take apart a dead washing machine', S => S.f.washers >= 1], ['Build a power source', S => G.has(S,'solar','hydro')], ['Generate 2 kWh in one day', S => S.pow.genDay >= 2 || S.f.gen2 ] ],
    r:120, rt:'You charge phones for the village:' },
  { n:'Closed loops', d:'On a good farm, one system’s waste is the next one’s lunch.', goals:[
    ['Start a worm farm', S => G.has(S,'worms')], ['Feed your crops 20 kg of compost, castings or sludge', S => S.f.cast >= 20], ['Run aquaponics, a pond or spirulina', S => G.has(S,'aqua','spir','pond')], ['Fit drip lines below a tank', S => S.b.some(b => b.ups && b.ups.drip) ] ],
    r:150, rt:'An agronomy class visits and pays' },
  { n:'A real house', d:'Build with what the place gives you, for the weather the place gives you.', goals:[
    ['Finish a house', S => S.b.some(b => b.done && G.BUILD[b.t].house)], ['Catch rain from the roof', S => S.b.some(b => b.ups && b.ups.gutter)], ['Have a sand filter and a composting toilet', S => G.has(S,'filter') && G.has(S,'toilet') ] ],
    r:200, rt:'Housewarming gifts worth' },
  { n:'First money', d:'Raw crops pay badly. Process, brand, and sell direct.', goals:[
    ['Plant cacao, coffee, bananas or coconut', S => G.has(S,'cacao','coffee','banana','coconut')], ['Earn $500 from sales', S => S.f.sold >= 500], ['Sell at the town market', S => S.f.feria >= 1], ['Make something: bars, roast coffee, oil or dried cacao', S => S.f.made > 0 ] ],
    r:250, rt:'A hotel pays a deposit of' },
  { n:'Self-reliant', d:'Food, water, power and money, all from your own land.', goals:[
    ['80% of your food is your own (last 8 weeks)', S => G.foodShare(S) >= .8], ['Water arrives without carrying it', S => S.wat.auto >= .95], ['Your power covers your needs', S => S.pow.load > .3 && S.pow.served >= .95], ['Six weeks in a row, earn more than you spend', S => S.f.streak >= 6 ] ],
    r:500, rt:'The village asks you to teach. First course fee:' },
  { n:'The farm that runs itself', d:'Hand the dull jobs to small, repairable machines, one at a time. Keep the decisions.', goals:[
    ['Build the farm computer', S => G.has(S,'brain')], ['Hand over four daily chores', S => G.autoDone && G.autoDone(S) >= 4], ['Hand over seven daily chores', S => G.autoDone && G.autoDone(S) >= 7], ['Keep the power on for four weeks', S => (S.f.lit || 0) >= 4 ] ],
    r:600, rt:'A solar co-op pays to copy your plans' },
  { n:'Solarpunk valley', d:'Technology that serves living things, and a farm that lifts its neighbours too.', goals:[
    ['Plant a food forest', S => G.has(S,'grove')], ['Sit under a solar pergola', S => G.has(S,'pergola')], ['Open the village workshop', S => G.has(S,'hub')], ['Meet five wild neighbours', S => Object.keys(S.seen || {}).length >= 5 ] ],
    r:1000, rt:'The valley’s new energy commons elects you treasurer. Seed fund:' }
];
G.has = (S, ...ts) => S.b.some(b => b.done && ts.includes(b.t));
G.count = (S, t) => S.b.filter(b => b.done && b.t === t).length;
})();
if (typeof module !== 'undefined') module.exports = G;
