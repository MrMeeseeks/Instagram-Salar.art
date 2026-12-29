/* node test/sim.test.js : plays the farm without graphics and checks the numbers stay sane. */
require('../js/data.js'); const G = globalThis.G; require('../js/sim.js'); require('../js/loops.js'); require('../js/story.js');
const assert = require('assert');
const put = (S, t, x, y, z, above) => { const q = G.buy(S, t, { d1: 12, d2: 80 }); assert(q, 'cannot afford ' + t); const b = { id: S.id++, t, x, y, z, r: 0, above: above ?? y - 2 }; S.b.push(b); G.finish(S, b); return b; };
for (const l in G.LOC) {
  const S = G.newState(l, 'easy'); S.auto.sell = 'feria';
  const w = put(S, 'weir', 0, 12, 0); const r = put(S, 'ram', 0, 9, 14); put(S, 'tankbig', 40, 25, 0);
  const R = G.ram(S, r); assert(R.lday > 200 && R.lday < 20000, 'ram ' + JSON.stringify(R));
  const h = put(S, 'hydro', 0, 5, 40); const H = G.hydro(S, h); assert(H.w > 20 && H.w < 600, JSON.stringify(H));
  put(S, 'solar', 30, 14, 0); put(S, 'coop', 30, 14, 9).ups.guard = 1; put(S, 'hutch', 30, 14, 9); for (let i = 0; i < 2; i++) { const b = put(S, 'beds', 30, 14, 9); b.ups.drip = 1; G.jobs.plant(S, b, i ? 'tomato' : 'greens'); }
  put(S, 'yuca', 60, 14, 9); put(S, 'milpa', 60, 14, 9); put(S, 'cacao', 60, 14, 9).ups.drip = 1; put(S, 'coffee', 60, 14, 9); put(S, 'banana', 60, 14, 9).ups.drip = 1; put(S, 'coconut', 60, 14, 9);
  put(S, 'worms', 1, 14, 1).ups.bsf = 1; put(S, 'aqua', 1, 14, 1); put(S, 'spir', 1, 14, 1); put(S, 'shed', 1, 14, 1).ups = { choco: 1, roaster: 1, press: 1 }; put(S, 'pond', 1, 14, 1); put(S, 'filter', 1, 14, 1); put(S, 'biogas', 1, 14, 1); put(S, 'bees', 1, 14, 1); put(S, 'toilet', 1, 14, 1);
  const hs = put(S, 'quincha', 1, 14, 1); hs.ups = { gutter: 1, tap: 1, lights: 1, fridge: 1, net: 1, straps: 1 };
  console.log('\n' + l, 'built, left $' + Math.round(S.money), 'ram', Math.round(R.lday) + ' L/day', 'hydro', Math.round(H.w) + ' W');
  for (let y = 0; y < 6; y++) { let sold = 0, wk = 0, guard = 0, hr = 0, n = 0; const m0 = S.money; while (wk < 48 && guard++ < 200) { const p = G.passWeeks(S, 4); wk += p.weeks; sold += p.sold; hr += p.hours; n++; for (const b of S.b) if (b.dmg) G.jobs.repair(S, b); if (S.money < 100) S.money = 100; }
    for (const k in S.need) assert(isFinite(S.need[k]), k); assert(isFinite(S.money));
    console.log(` year ${y + 1}: net $${Math.round(S.money - m0)} sold $${Math.round(sold)} own food ${(G.foodShare(S) * 100) | 0}% health ${S.need.health | 0} hrs/wk ${(hr / n).toFixed(0)} kWh ${S.pow.genDay.toFixed(1)}/${S.pow.load.toFixed(1)} served ${S.pow.served.toFixed(2)} tank ${S.tankL | 0} streak ${S.f.streak}`); }
}
/* a beginner with nothing but rice must survive half a year of doing little */
{ const S = G.newState('samana', 'tight'); let g = 0; while (S.day < 24 && g++ < 60) G.passWeeks(S, 4); console.log('\nidle beginner after', S.day, 'weeks: $' + Math.round(S.money), 'health', S.need.health | 0); assert(S.money > 2000); }
{ const S = G.newState('boquete', 'tight'); for (let i = 0; i < 300; i++) { G.advance(S, .37); } assert(S.day === Math.floor((7.5 + 300 * .37) / 24), 'clock ' + S.day); }
{ const S = G.newState('samana', 'tight'); const q0 = G.quote(S, 'weir').total; S.inv.drum = 1; S.inv.stone = 40; assert(G.quote(S, 'weir').total < q0 - 60); }
/* a pantry full of eggs is not a diet */
{ const S = G.newState('samana', 'easy'); S.inv = { egg: 300 }; S.need.food = 20; const r = G.cook(S); assert(r.used.egg <= 13, 'ate ' + r.used.egg + ' eggs'); const r2 = G.cook(S); assert(r2.none || r2.used.egg < 3, 'second pot ' + JSON.stringify(r2.used)); assert(G.kcalStore(S) < 4000);
  S.inv = { egg: 300, rice: 20, greens: 9, banana: 9, beans: 5, oil: 1 }; S.ate = {}; S.need.food = 25; const r3 = G.cook(S); console.log('\nmixed plate', Object.entries(r3.used).map(([k, q]) => q.toFixed(1) + ' ' + k).join(', ')); assert(r3.groups.length === 5 && S.need.food > 95 && r3.scraps > 1); }
/* sweet potato: grow, harvest, cure, bag, sell */
{ const S = G.newState('samana', 'easy'), b = put(S, 'beds', 30, 14, 9); put(S, 'pantry', 34, 14, 9); G.jobs.plant(S, b, 'sweetp'); S.auto.sell = 'none'; let g = 0; while (b.g < 1 && g++ < 900) { b.moist = .8; b.weeds = 0; b.pest = 0; G.simHour(S); if (g % 24 === 0) { G.cook(S); S.need.water = 100; } } assert(b.g >= 1, 'never ripe'); assert(G.next(S).some(o => o.harvest && o.at === b), 'no harvest hint');
  const r = G.jobs.harvest(S, b); assert(r.got.sweetp > 20, 'harvest ' + JSON.stringify(r)); assert(S.inv.sweetp >= r.got.sweetp && !b.crop && S.inv.scraps > 5); const q = S.inv.sweetp, raw = G.value(S, 'sweetp', q, 'feria'); const c = G.make(S, 'cure', 1e6); assert(c.days === 1 && S.batch.length === 1); for (let i = 0; i < 25; i++) G.simHour(S); assert(S.inv.sweetc > 20); const p = G.make(S, 'bagsp', 1e6); assert(p.q >= 10); const v = G.value(S, 'bagsp', p.q, 'feria'); console.log('sweet potato', r.got.sweetp.toFixed(0) + ' kg, raw $' + raw.toFixed(0) + ', bagged $' + v.toFixed(0)); assert(v > raw * 1.2); assert(G.sell(S, 'bagsp', p.q, 'feria') > 0); }
/* the pond: looked after against left alone */
{ for (const care of [1, 0]) { const S = G.newState('samana', 'easy'), b = put(S, 'pond', 30, 14, 9), c = put(S, 'beds', 34, 14, 9); let kg = 0, out = [], sick = 0; for (let w = 0; w < 48; w++) { S.inv.feed = 20; S.money = 5000; for (let h = 0; h < 24; h++) G.simHour(S); if (b.sick) sick++; if (care) { if (b.sick) G.jobs.heal(S, b); if (b.wq < .5) G.jobs.freshen(S, b); if (b.sludge > 12) G.jobs.muck(S, b); } const r = G.jobs.harvest(S, b); if (r.h) { kg += r.got.tilapia; if (!out.length) out.push('first net week ' + w); } if (w % 12 === 11) out.push(`${b.n | 0} fish ${b.fish.toFixed(0)} kg wq ${b.wq.toFixed(2)}`); } console.log(care ? 'pond cared for' : 'pond ignored  ', kg.toFixed(0) + ' kg a year,', sick, 'sick weeks,', out.join(' | ')); for (const k of ['n', 'fish', 'wq', 'sludge', 'sick']) assert(isFinite(b[k]), k); } }
/* scraps become soil */
{ const S = G.newState('boquete', 'easy'), b = put(S, 'compost', 30, 14, 9); let kg = 0; for (let w = 0; w < 48; w++) { G.add(S, 'scraps', 4); G.add(S, 'rice', 3); G.cook(S); S.need.water = 100; for (let h = 0; h < 24; h++) G.simHour(S); const r = G.jobs.harvest(S, b); kg += r.got.compost || 0; } console.log('compost bin', kg.toFixed(0) + ' kg a year'); assert(kg > 80); }
/* an old save gets the new readings */
{ const S = G.newState('samana', 'easy'), b = put(S, 'pond', 30, 14, 9); for (const k of ['n', 'wq', 'sludge', 'sick']) delete b[k]; b.fish = 30; delete S.ate; delete S.batch; delete S.nut.div; G.migrate(S); for (let h = 0; h < 48; h++) G.simHour(S); assert(b.n > 60 && isFinite(b.fish) && isFinite(S.need.health)); }
/* every link and every building explains itself */
{ const S = G.newState('samana', 'easy'); S.money = 1e5; for (const t in G.BUILD) { const b = { id: S.id++, t, x: 1, y: 14, z: 1, r: 0, above: 3 }; S.b.push(b); G.finish(S, b); const l = G.links(S, b); if (l) for (const q of [...l.gets, ...l.gives]) assert(q.n && !/undefined|NaN/.test(q.n + q.to), t); } G.loopRows(S); }
console.log('\nall checks passed');
