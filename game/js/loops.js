/* What ties the farm together: food on the plate, scraps, compost, pond water, animal health, curing and packing.
   No drawing code here, so it can be tested in Node. */
(function () {
const G = globalThis.G, clamp = G.clamp, R = () => Math.random(), I = G.ITEMS;
const add = (S, k, q) => G.add(S, k, q), loc = S => G.LOC[S.loc];
const say = (S, t, k) => S.msgs.push({ t, k: k || 'info' });
const up = (S, t) => S.b.some(b => b.done && b.t === t && !b.dmg);

/* ---------- a week of food for one person ----------
   Five groups. The number is the most one person sensibly eats of it in a week. Staples have no limit, because that is what fills you. */
G.GROUPS = {
  staple: { n: 'Staples', d: 'Energy: rice, corn, cassava, sweet potato', f: { rice: 2.4, sweetc: 3, sweetp: 3, yuca: 4, corn: 1.6, flour: 1.5 } },
  protein: { n: 'Protein', d: 'Eggs, fish, rabbit, beans, milk', f: { egg: 10, tilapia: 1.6, smoked: .5, rabbit: 1.1, beans: 1, milk: 3.5, yogurt: 1.2, spir: .07 } },
  veg: { n: 'Vegetables', d: 'Greens, tomatoes, squash, herbs', f: { greens: 1.6, tomato: 2, squash: 2, sauce: 1.5, herbs: 4 } },
  fruit: { n: 'Fruit', d: 'Bananas and coconuts', f: { banana: 2.4, coconut: 2 } },
  extra: { n: 'Fats and treats', d: 'Oil, honey, chips, chocolate', f: { oil: .25, honey: .25, chips: 2, choco: 2 } }
};
const CAP = {}, GRP = {}; for (const g in G.GROUPS) for (const k in G.GROUPS[g].f) { CAP[k] = G.GROUPS[g].f[k]; GRP[k] = g; }
G.foodCap = CAP; G.groupOf = k => GRP[k];
/* food in store, counting no more than a month of anything you can only eat a little of. Fifty boxes of eggs are not a larder. */
G.kcalStore = S => { let k = 0; for (const i in S.inv) if (CAP[i]) k += (GRP[i] === 'staple' ? S.inv[i] : Math.min(S.inv[i], CAP[i] * 4)) * I[i].kcal; return k; };

/* plan a pot from what is in the pantry, without eating it yet */
G.meal = S => {
  const want = (100 - S.need.food) / 100 * 21000, W = want / 14000, ate = S.ate || {}, used = {}; let kcal = 0, prot = 0, veg = 0;
  const whole = k => ['', 'bunch', 'jar', 'bag'].includes(I[k].u), left = k => Math.max(0, Math.min(S.inv[k] || 0, CAP[k] * Math.max(1, W) - (ate[k] || 0)) - (used[k] || 0)), stock = k => (S.inv[k] || 0) - (used[k] || 0);
  const take = (k, q) => { if (whole(k)) q = Math.round(q - .2); if (!(q > .004)) return 0; used[k] = (used[k] || 0) + q; kcal += q * I[k].kcal; prot += q * (I[k].prot || 0); veg += q * (I[k].veg || 0); return q; };
  /* share a target out over everything of that kind in store, so the week is varied */
  const spread = (l, lack, per, lim, most) => { for (let r = 0; r < 4; r++) { const a = l.filter(k => lim(k) > (whole(k) ? .9 : .02)); if (!a.length || lack() <= 0 || kcal > want * most) return; let n = a.length; for (const k of a) take(k, Math.min(lim(k), lack() / n-- / per(k))); } };
  const F = g => Object.keys(G.GROUPS[g].f);
  spread(F('protein'), () => 480 * W - prot, k => I[k].prot, left, .55);
  spread(F('veg'), () => 2.6 * W - veg, k => I[k].veg, left, .75);
  { let f = 0; for (const k of F('fruit')) if (kcal < want * .8) f += take(k, Math.min(left(k), CAP[k] * W * .6)); }
  for (const k of F('extra')) if (kcal < want * .85) take(k, Math.min(left(k), CAP[k] * W * .5));
  spread(F('staple'), () => want - kcal, k => I[k].kcal, k => stock(k), .97);
  for (const g of ['protein', 'veg', 'fruit', 'extra']) spread(F(g), () => want - kcal, k => I[k].kcal, left, .97);
  return { used, kcal, prot, veg, want, W };
};
G.cook = S => {
  if ((100 - S.need.food) * 210 < 1500) return { full: 1 };
  const m = G.meal(S); if (m.kcal < 100) return { none: 1, dull: Object.keys(S.inv).some(k => CAP[k] && S.inv[k] > 1) };
  let own = 0; S.ate = S.ate || {}; for (const k in m.used) { const q = m.used[k], bt = Math.min(q, S.bought[k] || 0); if (bt) S.bought[k] -= bt; own += (q - bt) * I[k].kcal; add(S, k, -q); S.ate[k] = (S.ate[k] || 0) + q; }
  const n = S.need, kcal = m.kcal; n.food = Math.min(100, n.food + kcal / 210); S.led.own += own; S.led.tot += kcal; if (own > 0) S.f.ownFood += own;
  const s = Math.max(.15, kcal / 14000), a = clamp(s * .6), T = S.nut; T.prot += (clamp(m.prot / s / 420, 0, 1.2) - T.prot) * a; T.veg += (clamp(m.veg / s / 2.2, 0, 1.2) - T.veg) * a; const gr = new Set(Object.keys(S.ate).filter(k => S.ate[k] >= CAP[k] * .08).map(k => GRP[k])); T.div += (gr.size / 5 - T.div) * a;
  const sc = kcal / 14000 * 2; add(S, 'scraps', sc);
  return { ...m, own, scraps: sc, groups: [...gr], short: kcal < m.want * .8 };
};
/* what your plate is missing, in one sentence */
G.dietTip = S => { const T = S.nut, has = g => Object.keys(G.GROUPS[g].f).some(k => (S.inv[k] || 0) > .3); if (T.veg < .5) return has('veg') ? 'More vegetables: cook again when you are hungry, there are some in the pantry.' : 'You are short of vegetables. Leafy greens grow in five weeks.'; if (T.prot < .55) return has('protein') ? 'Low on protein so far this week.' : 'You are short of protein. Eggs, beans, fish or rabbit will fix it.'; if (T.div < .6) return !has('fruit') ? 'Same food every day. Bananas, coconuts or milk would round it out.' : 'Try to eat from all five groups each week.'; return 'A good, mixed plate. This is what keeps you healthy.'; };

/* ---------- how long food keeps ---------- */
G.spoilK = S => { let k = 1; const p = S.b.find(b => b.done && !b.dmg && b.t === 'pantry'); if (p) k *= p.ups.cool ? .4 : .62; if (S.b.some(b => b.done && !b.dmg && b.ups && b.ups.fridge) && S.pow.on) k *= .4; return k; };
G.keeps = (S, k) => { const sp = I[k].spoil; return sp ? .69 / (sp * G.spoilK(S)) : Infinity; };       // weeks until half of it is gone
/* spoiled food is not lost: it goes to the scrap bucket */
G.rot = (S, w) => { const f = G.spoilK(S) * w; for (const k in S.inv) { const sp = I[k] && I[k].spoil; if (!sp) continue; const q = S.inv[k], l = q * sp * f; S.inv[k] = q - l; if (l > 0 && k !== 'whey') add(S, 'scraps', l * ({ egg: .06, coconut: .7, herbs: .1, eggbox: .7, salad: .25, bagsp: 2 }[k] || 1)); if (S.inv[k] < .02) delete S.inv[k]; } if ((S.inv.scraps || 0) > 200) S.inv.scraps = 200; if (S.inv.scraps) add(S, 'scraps', -S.inv.scraps * .06 * w); };

/* ---------- fertiliser: five kinds, all made on the farm ---------- */
G.FERT = { castings: 1, sludge: .8, compost: .6, slurry: .5, manure: .3 };
G.fertName = { castings: 'worm castings', sludge: 'pond sludge', compost: 'compost', slurry: 'biogas slurry', manure: 'old manure' };
/* the best one in store. Manure is left for the worms and the compost unless you ask for it. */
G.fertBest = S => ['castings', 'sludge', 'compost', 'slurry'].find(k => (S.inv[k] || 0) >= 3) || null;
G.fertKg = S => ['castings', 'sludge', 'compost', 'slurry'].reduce((s, k) => s + (S.inv[k] || 0), 0);
const crops = S => S.b.filter(b => b.done && (b.t === 'beds' || G.PLOT[b.t]));
const nearCrops = (S, b, n) => crops(S).map(c => [Math.hypot(c.x - b.x, c.z - b.z), c]).sort((a, c) => a[0] - c[0]).slice(0, n).map(c => c[1]);

/* ---------- animals ---------- */
/* dirt: how fast the house gets dirty in a week. */
G.ANIMAL = { coop: { dirt: .05, n: 'hens', sick: 'Some hens are sneezing', cure: 'Garlic water, dry litter and a dust bath' }, hutch: { dirt: .05, n: 'rabbits', sick: 'A rabbit has sore feet and a runny nose', cure: 'Dry floor, fresh leaves, and keep it apart' }, goats: { dirt: .055, n: 'goats', sick: 'A goat is off its feed', cure: 'Worm treatment and a dry bed' }, pond: { n: 'fish', sick: 'Fish are rubbing their sides and gasping', cure: 'Salt bath, fresh water, less feed for a week' }, aqua: { n: 'fish', sick: 'Fish are rubbing their sides and gasping', cure: 'Salt bath, fresh water, less feed for a week' } };
/* fields that older saves do not have */
G.fix = b => { if (!b.done) return b; const d = (k, v) => { if (b[k] == null) b[k] = v; }; if (G.ANIMAL[b.t]) d('sick', 0); if (['coop', 'hutch', 'goats'].includes(b.t)) d('dirt', .15);
  if (b.t === 'pond') { d('n', b.fish > 3.1 ? Math.round(clamp(b.fish / .28, 45, 120)) : 120); d('wq', .85); d('sludge', b.fish > 5 ? 8 : 0); } if (b.t === 'aqua') { d('n', b.fish > 2.1 ? Math.round(clamp(b.fish / .3, 20, 40)) : 40); d('wq', .9); d('sludge', 0); }
  if (b.t === 'compost') { d('heap', 0); d('ripeC', 0); } if (b.t === 'biogas') d('slurry', 0); return b; };
G.pondCap = b => b.t === 'aqua' ? 22 : 43 * (b.ups.air ? 1.25 : 1);
const hot = S => clamp((loc(S).temp[G.month(S)] - 26) / 8);
G.pondNow = (S, b) => { const cap = G.pondCap(b), load = b.fish / cap, avg = b.fish / Math.max(1, b.n), air = b.t === 'aqua' ? (S.pow.on ? .35 : -.45) : b.ups.air && S.pow.on ? .3 : 0, o2 = clamp(1 - .45 * load - .15 * hot(S) - .3 * (1 - b.wq) + air); return { cap, load, avg, o2, mg: 1.5 + 6 * o2, size: avg >= .2, min: b.t === 'aqua' ? 6 : 10 }; };
G.netable = (S, b) => { const q = G.pondNow(S, b); return q.size && b.fish > q.min ? Math.min(6, b.fish - q.min) : 0; };
G.simFish = (S, b, w, eat, on) => { G.fix(b); const aq = b.t === 'aqua', q = G.pondNow(S, b), f = eat((aq ? 1.6 : 1.5 * (b.ups.weed ? .7 : 1)) * w, 1); b.fed = f; const lim = Math.min(q.cap, b.n * .55);
  const g = .32 * w * b.fish * (1 - b.fish / Math.max(.5, lim)) * loc(S).fit.tilapia * (.35 + .65 * f) * (.3 + .7 * clamp(b.wq * 1.3)) * (1 - .7 * b.sick) * (q.o2 < .3 ? .4 : 1); b.fish = Math.max(.3, b.fish + (g < 0 ? g * .3 : g));
  if (q.avg > .12 && b.n < (aq ? 45 : 140)) b.n += (aq ? 2.2 : 7) * w * clamp(b.n / 50, .15, 1) * (1 - b.sick);     // tilapia breed in the pond
  if (aq) { b.wq = clamp(b.wq + (on > .5 ? .12 : -.6) * w, .1, .95); b.sludge = Math.min(20, b.sludge + .07 * b.fish * w); }
  else { b.wq = clamp(b.wq + w * (-.05 - .11 * q.load - (b.sludge > 25 ? .03 : 0) + (b.ups.weed ? .055 : 0) + (b.ups.air && S.pow.on ? .03 : 0)) + S.wx.rain / 900, .12, 1); b.sludge = Math.min(60, b.sludge + (.6 + .13 * b.fish) * w);
    if (b.ups.link) { b.wq = clamp(b.wq + .11 * w * (1 - b.wq) * 2); const l = nearCrops(S, b, 2); for (const c of l) { c.fert = clamp(c.fert + (c.t === 'beds' ? 2.6 : 1.3) * w * clamp(b.fish / 15, .2, 1.2), 5, 100); c.moist = clamp(c.moist + (c.t === 'beds' ? .5 : .18) * w); } b.sludge = Math.max(0, b.sludge - b.sludge * .1 * w); } }
  sicken(S, b, w); if (b.sick > .25) { const k = 1 - .3 * b.sick * w; b.n *= k; b.fish *= k; } b.n = Math.max(1, b.n); };
const sicken = (S, b, w) => { if (!b.sick) return; const care = b.wq != null ? b.wq : 1 - b.dirt; b.sick = clamp(b.sick + w * (care > .78 ? -.1 : .22 * (1.15 - care))); if (b.sick < .01) { b.sick = 0; b.sickSaid = 0; } if (b.sick > .5 && b.sickSaid < 2) { b.sickSaid = 2; say(S, `${b.wq != null ? 'You are losing fish' : 'Your ' + G.ANIMAL[b.t].n + ' are getting worse'}. Look closer and treat ${b.wq != null ? 'the water' : 'them'}.`, 'bad'); } };
G.simHerd = (S, b, w) => { G.fix(b); b.dirt = clamp(b.dirt + G.ANIMAL[b.t].dirt * w * (b.t === 'coop' ? b.n / 6 : 1)); sicken(S, b, w); if (b.t === 'coop' && b.sick > .85) { b.sick = .4; if (b.n > 1) { b.n--; say(S, 'You lost a hen to sickness.', 'bad'); } } };
/* once a week, dirty houses and tired water invite sickness */
G.ill = S => { for (const b of S.b) { if (!b.done || !G.ANIMAL[b.t] || S.day < 6) continue; G.fix(b); if (b.sick) continue; const q = b.wq != null ? b.wq : 1 - b.dirt, low = b.wq != null && b.t === 'pond' && G.pondNow(S, b).o2 < .3 ? .06 : 0; if (R() < .006 + .3 * Math.max(0, .5 - q) + low) { b.sick = .12; b.sickSaid = 1; say(S, `${G.ANIMAL[b.t].sick}. Look closer and treat it early.`, 'info'); } } };

/* ---------- compost ---------- */
G.simCompost = (S, b, w) => { G.fix(b); const room = (b.ups.bay ? 160 : 80) - b.heap - b.ripeC; if (room > 0) { const s = Math.min(26 * w, S.inv.scraps || 0), m = Math.min((s ? 8 : 12) * w, Math.max(0, (S.inv.manure || 0) - 6)); add(S, 'scraps', -s); add(S, 'manure', -m); b.heap += s + m + s * .8 + 3 * w; b.eats = (b.eats || 0) + ((s + m) / w - (b.eats || 0)) * .04; }
  const d = b.heap * w / (b.ups.turn ? 4.5 : 9) * clamp((loc(S).temp[G.month(S)] + 6) / 30, .5, 1.1); b.heap -= d; b.ripeC += d * .62; };
G.heapTemp = (S, b) => Math.round(loc(S).temp[G.month(S)] + 34 * clamp(b.heap / 30) * (b.ups.turn ? 1 : .75));

/* ---------- jobs ---------- */
const J = G.jobs;
/* how far a kilo goes depends on the size of the ground: a 625 m2 plot, fed along its rows, needs over five times what the 32 m2 beds do */
G.area = b => { const f = G.BUILD[b.t].foot; return Math.round(f[0] * f[1]); };
G.fertGain = (b, k) => G.FERT[k] * (b.t === 'beds' ? 2.2 : .4);
G.fertNeed = (b, k, to = 100) => Math.max(0, (to - b.fert) / G.fertGain(b, k));
G.crops = S => S.b.filter(b => b.done && (b.t === 'beds' || G.PLOT[b.t]));
/* a fair split: every plot gets the same share of what it lacks to be well fed */
G.fertShare = (S, k, only) => { const l = only ? [only] : G.crops(S), want = l.map(b => G.fertNeed(b, k, 90)), sum = want.reduce((a, v) => a + v, 0), f = sum ? Math.min(1, (S.inv[k] || 0) / sum) : 0, o = {}; l.forEach((b, i) => { o[b.id] = Math.floor(want[i] * f); }); return o; };
J.feedSoil = (S, b, k, kg) => { k = k || G.fertBest(S); if (!k) return 0; const q = Math.min(kg || (b.t === 'beds' ? 10 : 40), G.fertNeed(b, k), S.inv[k] || 0); if (q < (kg ? .1 : 1)) return 0; add(S, k, -q); b.fert = clamp(b.fert + q * G.fertGain(b, k), 0, 100); if (k !== 'manure') S.f.cast += q; S.f.fed = k; return .4 + q * .03; };
/* a third of the pond goes to the crops, and clean water comes in */
J.freshen = (S, b) => { if (b.wq > .93) return 0; const l = nearCrops(S, b, 3), rich = clamp(b.fish / 18, .25, 1.3); for (const c of l) { c.fert = clamp(c.fert + (c.t === 'beds' ? 8 : 4) * rich, 0, 100); c.moist = clamp(c.moist + (c.t === 'beds' ? .35 : .12)); } b.wq = clamp(b.wq + .38); b.sludge *= .85; b.fed3 = l.length; if (l.length) S.f.pondfed = 1; return 1.3; };
J.muck = (S, b) => { if (b.wq != null) { const q = b.sludge; if (q < 2) return 0; add(S, 'sludge', q); b.sludge = 0; b.wq = clamp(b.wq + .08); return { h: .8, got: { sludge: q } }; } if (b.dirt < .1) return 0; const q = 4 + b.dirt * (b.t === 'coop' ? 1.6 * b.n : 14); add(S, 'manure', q); b.dirt = 0; return { h: .9, got: { manure: q } }; };
J.heal = (S, b) => { if (!b.sick) return 0; const c = 7 * loc(S).price; if (c > S.money) return 0; G.pay(S, c); b.sick = 0; b.sickSaid = 0; if (b.wq != null) b.wq = clamp(b.wq + .25); else b.dirt *= .4; S.f.healed = (S.f.healed || 0) + 1; return 1; };
J.restock = (S, b) => { const c = 40 * .18 * loc(S).price; if (c > S.money || b.n > (b.t === 'aqua' ? 45 : 130)) return 0; G.pay(S, c); b.n += 40; b.fish += 1; return .4; };

/* ---------- making and packing ---------- */
G.canMake = (S, r) => { if (r.at === 'pantry') return up(S, 'pantry'); const s = S.b.filter(b => b.t === 'shed' && b.done && !b.dmg); return s.length && (!r.up || s.some(b => b.ups[r.up])); };
G.make = (S, id, times) => { const r = G.RECIPES.find(x => x.id === id), k = Object.keys(r.from)[0], o = Object.keys(r.to)[0]; let n = Math.min(times, (S.inv[k] || 0) / r.from[k], r.cost ? S.money / r.cost : 1e9); if (I[k].u === '') n = Math.floor(n + 1e-6); if (n < .1) return 0; let q = n * r.to[o]; if (['', 'bag', 'jar', 'box'].includes(I[o].u)) { q = Math.floor(q + 1e-6); if (q < 1) return 0; n = q / r.to[o]; }
  add(S, k, -n * r.from[k]); if (S.bought[k]) S.bought[k] = Math.min(S.bought[k], S.inv[k] || 0); if (r.cost) G.pay(S, n * r.cost); if (r.days) S.batch.push({ id, k: o, q, d: S.day + r.days }); else add(S, o, q); if (r.by) for (const k in r.by) add(S, k, n * r.by[k]);
  S.f.made += q; (S.f.madeK = S.f.madeK || {})[o] = 1; if (G.xp) G.xp(S, 'build', 4); return { h: n * r.h, o, q, n, days: r.days }; };
G.batches = S => { for (const b of S.batch.filter(b => b.d <= S.day)) { add(S, b.k, b.q); say(S, `${Math.round(b.q)} ${I[b.k].u} of ${I[b.k].n.toLowerCase()} is ready in the pantry.`, 'good'); } S.batch = S.batch.filter(b => b.d > S.day); };
/* what you can do next with something, for the harvest card and the pantry */
G.nextFor = k => G.RECIPES.filter(r => r.from[k]);

/* ---------- who feeds whom ---------- */
const LK = (S, n, to, ok, need) => ({ n, to, ok: !!ok, need });
G.links = (S, b) => { const h = t => up(S, t), cr = crops(S).length, L = { gets: [], gives: [] }, get = (...a) => L.gets.push(LK(S, ...a)), give = (...a) => L.gives.push(LK(S, ...a)), kg = k => `${Math.round(S.inv[k] || 0)} kg in store`;
  const soil = () => { get(`Compost, castings, pond sludge (${Math.round(G.fertKg(S))} kg in store)`, 'feeds the soil', G.fertKg(S) > 3, 'Build a compost bin'); get('Pond water', 'waters and feeds', h('pond') || h('aqua'), 'Dig a pond'); get('Water from the hill', 'drip lines', b.ups.drip, 'Fit drip lines'); };
  switch (b.t) {
    case 'coop': get('Animal feed', kg('feed'), S.inv.feed > 0, 'Order feed'); get('Kitchen scraps', kg('scraps'), 1); get('Whey from yogurt', 'protein', S.inv.whey > 0, 'Make yogurt'); get('Fly larvae', 'half the feed', S.b.some(x => x.ups && x.ups.bsf), 'Fly bin on the worm farm'); give('Eggs', 'pantry', 1); give('Manure', 'compost and worms', h('compost') || h('worms'), 'Build a compost bin'); give('Pest control', 'crops', cr); break;
    case 'hutch': get(b.ups.hedge ? 'Mulberry hedge' : 'Cut forage or feed', '', b.fed > .4, 'Cut tall grass'); give('Meat', 'pantry', 1); give('Manure', 'compost, worms, biogas', h('compost') || h('worms') || h('biogas'), 'Build a compost bin'); break;
    case 'goats': get(b.ups.hedge ? 'Living fence' : 'Feed', '', 1); give('Milk', 'pantry, then yogurt', h('shed'), 'Yogurt needs the shed'); give('Manure', 'compost and worms', h('compost') || h('worms'), 'Build a compost bin'); break;
    case 'pond': case 'aqua': get('Feed', kg('feed'), S.inv.feed > 0, 'Order feed'); get('Kitchen scraps and larvae', 'part of the feed', 1); give('Fish', 'pantry', 1); if (b.t === 'aqua') give('Greens, grown on fish water', 'pantry', 1); else give('Green water', b.ups.link ? 'piped to the nearest crops' : 'crops, when you change it', cr, 'Plant beds'); give('Sludge, strong fertiliser', 'any crop', cr, 'Plant beds'); break;
    case 'worms': get('Kitchen scraps', kg('scraps'), S.inv.scraps > 0, 'Cook and harvest'); get('Manure', kg('manure'), S.inv.manure > 1, 'Keep animals'); give('Castings, the best fertiliser', 'any crop', cr); if (b.ups.bsf) give('Larvae', 'hens and fish', h('coop') || h('pond')); break;
    case 'compost': get('Kitchen scraps and spoiled food', kg('scraps'), S.inv.scraps > 0, 'Cook and harvest'); get('Weeds, stalks and leaves', 'from weeding and harvests', cr, 'Plant beds'); get('Manure', kg('manure'), S.inv.manure > 6, 'Keep animals'); give('Compost', 'any crop', cr, 'Plant beds'); break;
    case 'biogas': get('Manure and scraps', kg('manure'), S.inv.manure > 1, 'Keep animals'); give('Cooking gas', 'kitchen', 1); give('Slurry, liquid fertiliser', 'any crop', cr); break;
    case 'bees': give('Honey', 'pantry', 1); give('Pollination', 'coffee, tomatoes, squash', h('coffee') || h('milpa') || S.b.some(x => x.crop === 'tomato'), 'Plant something that flowers'); break;
    case 'pantry': get('Everything you harvest', 'arrives by itself', 1); give('Scraps', 'compost, worms, hens', h('compost') || h('worms'), 'Build a compost bin'); give('Packed goods', 'market', 1); break;
    case 'shed': get('Cacao, coffee, milk, coconuts', '', h('cacao') || h('coffee') || h('goats') || h('coconut'), 'Plant a cash crop'); give('Bars, roast coffee, yogurt, oil', 'pantry and market', 1); give('Whey', 'hens and fish', b.ups.dairy, 'Dairy corner'); break;
    case 'weir': give('Falling water', 'ram pump and turbine', h('ram') || h('hydro'), 'Build a ram pump'); break; case 'ram': get('Falling water', 'dam', h('weir'), 'Build a dam'); give('Water', 'the tank', h('tank') || h('tankbig'), 'Build a tank'); break; case 'tank': case 'tankbig': get('Water', 'ram pump or roof', S.wat.ram + S.wat.rain > 0, 'Build a ram pump'); give('Pressure', 'drip lines and tap', S.b.some(x => x.ups && (x.ups.drip || x.ups.tap)), 'Fit drip lines'); break;
    default: if (b.t === 'beds' || G.PLOT[b.t]) { soil(); if (b.t === 'milpa' || b.t === 'coffee' || b.crop === 'tomato') get('Pollination', 'bees', h('bees'), 'Keep bees'); give('Harvest', 'pantry', 1); give('Stalks and weeds', 'compost', h('compost'), 'Build a compost bin'); } }
  return L.gets.length + L.gives.length ? L : null; };
/* the whole farm's nutrient loop as numbers, for the Farm page */
G.loopRows = S => { const h = t => S.b.find(b => b.done && b.t === t), k = x => Math.round(S.inv[x] || 0), c = h('compost'), w = h('worms'), p = h('pond') || h('aqua'), g = h('biogas'), l = crops(S), soil = l.length ? l.reduce((s, b) => s + b.fert, 0) / l.length : null; return { rows: [
  ['Kitchen scraps', `${k('scraps')} kg`, 'Peels, spoiled food, stalks and weeds. You make them by cooking, harvesting and weeding.', 1], ['Manure', `${k('manure')} kg`, 'From hens, rabbits and goats.', !!(h('coop') || h('hutch') || h('goats')), 'coop'],
  ['Compost', `${k('compost')} kg`, c ? `Bin: ${Math.round(c.heap || 0)} kg cooking, ${Math.round(c.ripeC || 0)} kg ready` : 'A bin of old pallets turns scraps into fertiliser in about two months.', !!c, 'compost'], ['Worm castings', `${k('castings')} kg`, w ? `${Math.round(w.cast)} kg ready in the bin` : 'The strongest. Worms eat the same scraps.', !!w, 'worms'],
  ['Pond sludge', `${k('sludge')} kg`, p ? `${Math.round(p.sludge || 0)} kg on the bottom, ready to scoop` : 'Fish waste is rich in nitrogen.', !!p, 'pond'], ['Biogas slurry', `${k('slurry')} kg`, g ? `${Math.round(g.slurry || 0)} kg ready` : 'What is left after the gas is made.', !!g, 'biogas'] ], soil }; };

/* ---------- the week's care, done by you when time passes ---------- */
G.careWeek = (S, use, left) => { for (const b of S.b) { if (!b.done || b.dmg || left() <= 0 || !G.ANIMAL[b.t]) continue; G.fix(b); if (b.sick) use(J.heal(S, b)); if (b.wq != null) { if (b.t === 'pond' && b.wq < .55) use(J.freshen(S, b)); if (b.sludge > 14) { const r = J.muck(S, b); if (r) use(r.h); } if (b.n < 25 && S.money > 150) use(J.restock(S, b)); } else if (b.dirt > .45) { const r = J.muck(S, b); if (r) use(r.h); } } };
})();
