/* node test/sim.test.js : plays the farm without graphics and checks the numbers stay sane. */
require('../js/data.js'); const G = globalThis.G; require('../js/sim.js'); require('../js/story.js');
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
console.log('\nall checks passed');
