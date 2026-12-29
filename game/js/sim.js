/* The farm itself: water, power, biology, money. No drawing code here, so it can be tested in Node. */
(function () {
const G = globalThis.G;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
G.clamp = clamp;
const R = () => Math.random();

G.newState = (loc, budget) => {
  const S = { v: 1, loc, budget, money: G.BUDGET[budget].money, day: 0, hour: 7.5,
    inv: { rice: 10, beans: 3, stone: 0, bamboo: 0 }, bought: { rice: 10, beans: 3 },
    need: { food: 72, water: 55, rest: 90, health: 88 }, nut: { prot: .6, veg: .4 },
    b: [], id: 1, tankL: 0, level: 0, lvDone: [], flowMul: 1,
    f: { met: 0, boiled: 0, bam: 0, sto: 0, planted: 0, ownFood: 0, washers: 0, cast: 0, sold: 0, feria: 0, made: 0, streak: 0, gen2: 0, spent: 0 },
    pow: { gen: 0, load: 0, batt: 0, cap: 0, genDay: 0, served: 0, _g: 0 }, wat: { ram: 0, use: 0, auto: 0, rain: 0 },
    led: { in: 0, out: 0, own: 0, tot: 0 }, hist: [], sat: {}, coop: 0, auto: { sell: 'none', rice: 1, feed: 1, replant: 1 },
    wx: { rain: 0, cloud: .3 }, plan: null, storm: null, felled: [], picked: [], msgs: [], receipts: [], reads: {} };
  if (G.migrate) G.migrate(S); planDay(S); return S;
};
G.month = S => Math.floor(S.day / 4) % 12;
G.year = S => Math.floor(S.day / 48) + 1;
G.dateText = S => `Week ${S.day % 4 + 1}, ${G.MONTHS[G.month(S)]}, year ${G.year(S)}`;
const loc = S => G.LOC[S.loc];
const say = (S, t, k) => S.msgs.push({ t, k: k || 'info' });
const add = (S, k, q) => { S.inv[k] = Math.max(0, (S.inv[k] || 0) + q); if (S.inv[k] < 1e-6) delete S.inv[k]; };
G.add = add;
const done = (S, t) => S.b.filter(b => b.done && !b.dmg && (!t || b.t === t));
G.earn = (S, x) => { S.money += x; S.led.in += x; };
G.pay = (S, x, capital) => { x = Math.min(x, Math.max(0, S.money)); S.money -= x; if (capital) S.f.spent += x; else S.led.out += x; };

/* ---------- price tickets ---------- */
G.quote = (S, type, ctx = {}) => {
  const B = G.BUILD[type], m = loc(S).price, rows = [];
  for (const l of B.lines) {
    const have = l.k ? Math.min(l.q, Math.floor(S.inv[l.k] || 0)) : 0;
    rows.push({ ...l, have, sum: (l.q - have) * l.p * m, full: l.q * l.p * m });
  }
  for (const [p, d] of [[B.pipe, ctx.d1], [B.pipe2, ctx.d2]]) if (p) {
    const q = Math.ceil(d ?? (p.to === 'weir' ? 12 : 60));
    rows.push({ n: p.text, q, u: 'm', p: p.p, have: 0, sum: q * p.p * m, full: q * p.p * m, est: d == null });
  }
  const total = rows.reduce((s, r) => s + r.sum, 0), hours = Math.round(G.hoursOf(S, type)), full = rows.reduce((s, r) => s + r.full, 0);
  return { rows, total, full, saved: full - total, hours };
};
/* a book you have read makes its kind of work go faster */
G.know = (S, id) => !!(S.lib && S.lib[id] === 2);
G.hoursOf = (S, type) => G.BUILD[type].hours * (G.BOOKS && Object.entries(G.BOOKS).some(([k, B]) => B.fast && B.fast.includes(type) && G.know(S, k)) ? .85 : 1);
G.buy = (S, type, ctx) => {
  const q = G.quote(S, type, ctx);
  if (G.BUILD[type].need && !G.has(S, G.BUILD[type].need)) return null;
  if (q.total > S.money + .01) return null;
  for (const r of q.rows) if (r.have) add(S, r.k, -r.have);
  G.pay(S, q.total, true);
  S.receipts.push({ t: type, total: Math.round(q.total), saved: Math.round(q.saved), day: S.day });
  return q;
};
G.upCost = (S, u) => Math.max(0, (u.p - (u.k && S.inv[u.k] >= 1 ? u.kp : 0))) * loc(S).price * (G.HOUSEUPS && Object.values(G.HOUSEUPS).includes(u) && G.know(S, 'lancaster') ? .9 : 1);
G.upsOf = b => { const B = G.BUILD[b.t]; if (B.house) return G.HOUSEUPS;
  if (B.plot) return { drip: { n: 'Drip lines', p: 120, h: 14, d: 'Waters the whole plot from any tank that stands higher.' }, valve: { n: 'Smart valve and soil probe', p: 85, h: 4, auto: 1, need: 'brain', d: 'Waters only when the roots are dry. Needs drip lines and the farm computer. About a third less water.' }, mulch: { n: 'Mulch and chop-and-drop', p: 12, h: 8, d: 'Halves weeds, keeps moisture, feeds the soil.' } };
  return B.ups || {}; };
G.addUp = (S, b, id) => {
  const u = G.upsOf(b)[id], c = G.upCost(S, u);
  if (!u || (b.ups && b.ups[id]) || c > S.money || (u.need && !G.has(S, u.need)) || (id === 'valve' && !b.ups.drip)) return false;
  if (u.k && S.inv[u.k] >= 1) add(S, u.k, -1);
  G.pay(S, c, true); (b.ups = b.ups || {})[id] = 1; G.peekPower(S);
  if (id === 'more') b.n += 6; if (id === 'hedge') b.hedge = S.day; if (id === 'moss') S.wildK = (S.wildK || 0) + 1;
  return true;
};

/* ---------- what a finished building starts with ---------- */
G.finish = (S, b) => {
  b.done = true; b.ups = b.ups || {}; if (G.xp) G.xp(S, ['weir','ram','tank','tankbig','filter','pond'].includes(b.t) ? 'water' : G.BUILD[b.t].plot || b.t === 'beds' ? 'grow' : 'build', 8 + G.BUILD[b.t].hours * .35); const B = G.BUILD[b.t];
  if (b.t === 'beds') Object.assign(b, { crop: null, g: 0, q: 0, moist: .6, fert: 62, weeds: 0 });
  if (B.plot) { Object.assign(b, { age: 0, g: 0, q: 0, moist: .6, fert: 60, weeds: 0, ripe: {} }); S.f.planted = 1; }
  if (b.t === 'coop') Object.assign(b, { n: 6, eggs: 3 });
  if (b.t === 'hutch') Object.assign(b, { age: 0, meat: 0 });
  if (b.t === 'goats') Object.assign(b, { age: 0, milk: 0 }); if (b.t === 'pond') b.fish = 3; if (b.t === 'aqua') Object.assign(b, { fish: 2, greens: 0, off: 0, age: 0 });
  if (b.t === 'spir') Object.assign(b, { age: 0, ripe: 0 });
  if (b.t === 'bees') Object.assign(b, { age: 0, honey: 0 });
  if (b.t === 'worms') Object.assign(b, { pop: .25, cast: 0 });
  if (b.t === 'biogas') b.gas = 0;
  if (B.batt) S.pow.batt += B.batt * .5; G.peekPower(S);
  if (b.t === 'weir') b.clog = 0;
};

/* ---------- moving water: the real formulas ---------- */
G.flow = S => loc(S).flow[G.month(S)] * S.flowMul;                       // litres per second in the stream
G.damFor = (S, b, max) => { let best = null, bd = max; for (const w of S.b) if (w.t === 'weir' && w.done && !w.dmg) {
  const d = Math.hypot(w.x - b.x, w.z - b.z); if (w.z < b.z && d < bd) { bd = d; best = w; } } return best && { w: best, d: bd }; };
G.topTank = S => { let t = null; for (const b of S.b) if (b.done && !b.dmg && G.BUILD[b.t].cap && (!t || b.y > t.y)) t = b; return t; };
G.tankCap = S => S.b.reduce((s, b) => s + (b.done && !b.dmg ? G.BUILD[b.t].cap || 0 : 0), 0);
G.ram = (S, b) => {
  const src = G.damFor(S, b, 50); if (!src) return { why: 'No dam upstream within 50 m.', lday: 0 };
  const fall = src.w.y + .9 - b.y - .3, avail = G.flow(S) * 60 * .35, drive = Math.min(45, avail) * (1 - .9 * (src.w.clog || 0));
  if (fall < .5) return { why: 'Needs at least 0.5 m of fall below the dam.', fall, lday: 0 };
  const t = G.topTank(S); if (!t) return { why: 'Pumping, but there is no tank to fill.', fall, drive, lday: 0 };
  const lift = Math.max(1, t.y + 1.6 - b.y);
  if (lift / fall > 20) return { why: 'The tank is too high for this much fall. Move the pump lower or the dam higher.', fall, lift, drive, lday: 0 };
  return { fall, lift, drive, lday: Math.min(drive * .3, drive * fall / lift * .5) * 1440, d: src.d };
};
G.hydro = (S, b) => {
  const src = G.damFor(S, b, 130); if (!src) return { why: 'No dam upstream within 130 m.', w: 0 };
  const head = src.w.y + .9 - b.y - .4, q = Math.min(6, G.flow(S) * .3) * (1 - .9 * (src.w.clog || 0));
  if (head < 1) return { why: 'Needs at least 1 m of fall below the dam.', head, w: 0 };
  return { head, q, d: src.d, w: Math.min(600, 9.81 * q * head * .5) };
};
G.canDrip = (S, b) => { const t = G.topTank(S); return !!t && t.y > b.y + 1; };

/* ---------- weather ---------- */
function planDay(S) {
  const L = loc(S), m = G.month(S), mm = L.rain[m] * (.7 + R() * .6) / 30, p = clamp(L.rain[m] / 300, .05, .92), wet = R() < p;
  S.plan = { mm: wet ? mm / p * (.4 + R() * 1.2) : 0, start: 13 + Math.floor(R() * 3), dur: 2 + Math.floor(R() * 4), cloud: wet ? .55 + R() * .3 : .1 + R() * .3 };
  if (S.storm && S.storm.d <= 0) S.plan = { mm: 140 + 90 * S.storm.k, start: 8, dur: 14, cloud: 1, storm: S.storm.k };
}
function strike(S, k) {
  const strapped = {}; let hurt = 0;
  for (const b of S.b) { if (!b.done) continue; const B = G.BUILD[b.t];
    let s = B.house ? B.storm + (b.ups.straps ? .15 : 0) : { solar: b.ups.straps ? .9 : .45, coop: .6, hutch: .65, beds: .7, spir: .5, shed: .6, weir: .7, tank: .85, tankbig: .9, banana: .35, cacao: .75, coffee: .85, coconut: .85, milpa: .4, yuca: .8, grove: .9, brain: .8, scout: .8, trike: .8, pergola: .75, hub: .8, kite: .95, goats: .75, ropeway: .75, toilet: .65 }[b.t] ?? .85;
    if (R() * k > s * .75) { b.dmg = true; hurt++; }
    if (B.plot && b.dmg) { b.dmg = false; b.g *= .5; b.fert -= 8; for (const i in b.ripe) b.ripe[i] *= .3; if (b.t === 'banana') b.age = Math.max(0, b.age - 24); hurt--; b.hit = S.day; } }
  if (!S.b.some(b => b.done && G.BUILD[b.t].house && !b.dmg)) S.need.health -= 15;
  say(S, hurt ? `The storm damaged ${hurt} thing${hurt > 1 ? 's' : ''}. Walk around and repair them.` : 'The storm passed. Your buildings held.', hurt ? 'bad' : 'good'); if (!hurt && S.b.length > 4) S.f.stood = 1;
}

/* ---------- one hour of farm life. Biology runs at a week per day, so an hour is 1/24 of a week. ---------- */
G.simHour = S => {
  const L = loc(S), m = G.month(S), h = Math.floor(S.hour) % 24, w = 1 / 24, T = L.temp[m], P = S.plan;
  /* weather */
  const raining = P.mm > .3 && h >= P.start && h < P.start + P.dur;
  S.wx.rain = raining ? P.mm / P.dur : 0; S.wx.cloud = clamp(P.cloud + (raining ? .3 : 0)); S.wx.storm = P.storm && raining ? P.storm : 0;
  S.flowMul += ((1 + S.wx.rain / 6) - S.flowMul) * .12;
  if (P.storm && h === P.start + 6 && !P.hit) { P.hit = 1; strike(S, P.storm); }
  /* power */
  const { gen, load, cap } = powerAt(S, h, raining);
  const pw = S.pow; pw.cap = cap; pw.gen = gen; pw.loadW = load; pw._g += gen / 1000;
  let need = load / 1000, got = Math.min(need, gen / 1000); const spare = gen / 1000 - got;
  if (need > got && pw.batt > 0) { const t = Math.min(need - got, pw.batt); pw.batt -= t; got += t; }
  pw.batt = clamp(pw.batt + spare * .94, 0, cap);
  const on = need > 0 ? got / need : 1; pw.on = need > 0 ? on > .95 : pw.batt > .05 || gen > 20;
  pw.served += ((need > 0 ? on : pw.served) - pw.served) / 24; pw.load += (load * 24 / 1000 - pw.load) / 12;
  /* water */
  const tc = G.tankCap(S); let ram = 0, rain = 0;
  for (const b of done(S, 'ram')) ram += G.ram(S, b).lday;
  for (const b of done(S)) if (b.ups && b.ups.gutter) rain += S.wx.rain * G.BUILD[b.t].roof * .8;
  S.wat.ram = ram; S.wat.rain = rain; S.tankL = clamp(S.tankL + ram / 24 + rain, 0, tc);
  const take = l => { const t = Math.min(l, S.tankL); S.tankL -= t; S.wat._u = (S.wat._u || 0) + t; return l ? t / l : 1; };
  const tap = done(S).some(b => b.ups && b.ups.tap), filt = G.has(S, 'filter'); let auto = 0;
  if (tc) auto = take((tap ? 80 : 25) / 24 + S.b.length * .4);
  S.wat.auto += (auto * (tc ? 1 : 0) - S.wat.auto) / 24;
  if (tap && filt && auto > .9) S.need.water = Math.min(100, S.need.water + 14);
  for (const b of done(S, 'weir')) { b.clog = clamp((b.clog || 0) + (b.ups && b.ups.coanda ? .0002 : .005) * (1 + S.wx.rain)); if (S.wx.rain > 16 && R() < .012) { b.dmg = true; say(S, 'The flood tore a hole in your dam. Repair it to get water again.', 'bad'); } }
  const smart = G.has(S, 'brain') && pw.on;
  const heat = clamp((T + (h > 11 && h < 16 ? 4 : 0) - 28) / 6);
  /* crops */
  const grow = b => { const pl = G.PLOT[b.t], V = b.t === 'beds' ? G.VEG[b.crop] : pl;
    const full = b.t === 'beds' ? 500 : pl.water * 900, thirst = b.t === 'beds' ? 1 : pl.thirst;
    b.moist = clamp(b.moist - .3 / 24 * (.6 + thirst * .6) * (b.ups.mulch ? .55 : 1) * (1 + heat * .4) + S.wx.rain / 25);
    if (b.ups.drip && b.moist < (b.ups.valve && smart ? .78 : .7) && G.canDrip(S, b)) { const want = Math.min(.12, .84 - b.moist); b.moist += want * take(want * full * (b.ups.valve && smart ? .65 : 1)); } else if (b.ups.bot && smart && b.moist < .7) { const want = Math.min(.1, .82 - b.moist); b.moist += want * take(want * full * .7); }
    if (b.pest) { b.pest = Math.min(1, b.pest + w * .3 * (1.05 - b.pest) * (G.has(S, 'coop') ? .55 : 1)); if (b.pest > .35 && !b.pestSaid) { b.pestSaid = 1; say(S, `Something is eating the ${(b.t === 'beds' ? 'vegetables' : pl.n.toLowerCase().split(':')[0])}. Look closer and treat it.`, 'bad'); } }
    b.weeds = clamp(b.weeds + (b.t === 'beds' ? .07 : .05) * w * (b.ups.mulch ? .5 : 1) * (pl && pl.perennial && b.age > 60 ? .5 : 1) * (G.know(S, 'fukuoka') ? .75 : 1)); if (b.ups.bot && smart) b.weeds = Math.min(b.weeds, .04);
    b.fert = clamp(b.fert + (.25 + (b.ups.mulch ? .3 : 0) + (pl && pl.soil || 0) + (G.know(S, 'primavesi') ? .15 : 0) - (pl && pl.perennial ? .55 : 0)) * w, 5, 100);
    const wf = clamp(b.moist * 1.7 + (1 - thirst) * .5, .12, 1), key = b.t === 'beds' ? 'veg' : b.t;
    const pol = b.t === 'coffee' && G.has(S, 'bees') ? 1.18 : 1;
    return { V, wf, y: L.fit[key] * wf * (.35 + .65 * b.fert / 100) * (1 - .6 * b.weeds) * (1 - .5 * (b.pest || 0)) * pol }; };
  for (const b of done(S)) { const B = G.BUILD[b.t];
    if (b.t === 'beds') { if (!b.crop) { b.weeds = clamp(b.weeds + .05 * w); continue; } const g = grow(b); if (b.g < 1) { const s = w / g.V.weeks * (.4 + .6 * g.wf); b.g += s; b.q += g.y * s; if (b.g >= 1) { b.g = 1; b.over = 0; say(S, `${g.V.n} are ready to pick.`, 'good'); } } else { b.over = (b.over || 0) + w; if (b.over > 3) b.q *= 1 - .15 * w; } }
    if (B.plot) { const g = grow(b), pl = g.V;
      if (!pl.perennial) { if (b.g < 1) { const s = w / pl.weeks * (.4 + .6 * g.wf); b.g += s; b.q += g.y * s; if (b.g >= 1) { b.g = 1; b.over = 0; say(S, `${pl.n}: ready to harvest.`, 'good'); } } else if (b.t === 'milpa') { b.over = (b.over || 0) + w; if (b.over > 6) b.q *= 1 - .08 * w; } }
      else { b.age += w * (.5 + .5 * g.wf); b.g = clamp(b.age / pl.full);
        const ramp = clamp((b.age - pl.first) / (pl.full - pl.first) * .75 + .25) * (b.age >= pl.first ? 1 : 0), se = pl.season ? pl.season[m] : 1;
        const put = (k, q) => { const c = q * 5; b.ripe[k] = Math.min((b.ripe[k] || 0) + q * w * g.y, Math.max(c, b.ripe[k] || 0)); };
        for (const k in pl.out) if (ramp) put(k, pl.out[k] * ramp * se);
        if (pl.nurse && b.age > pl.nurse.from && b.age < pl.nurse.to) for (const k in pl.nurse) if (G.ITEMS[k]) put(k, pl.nurse[k]); } }
    /* animals */
    const eat = (kg, bsfOk) => { if (bsfOk && done(S, 'worms').some(x => x.ups.bsf)) kg *= .5; const wh = bsfOk ? Math.min(kg * .4, (S.inv.whey || 0) / 10) : 0; if (wh) add(S, 'whey', -wh * 10); const t = Math.min(kg - wh, S.inv.feed || 0); add(S, 'feed', -t); return kg ? (t + wh) / kg : 1; };
    if (b.t === 'coop') { const f = eat(b.n * .8 * w, 1); b.fed = f; b.eggs = Math.min(b.n * 9, b.eggs + b.n * 4.3 * w * (.3 + .7 * f) * (1 - heat * .25) * L.fit.hen); add(S, 'manure', b.n * .6 * w);
      if (h === 2 && !b.ups.guard && !b.ups.door && b.n > 0 && R() < .07) { b.n--; say(S, 'An opossum got into the hen house and took a hen. A buried mesh apron would stop it.', 'bad'); } }
    if (b.t === 'hutch') { b.age += w; let f = 0; if (b.ups.hedge && S.day - b.hedge > 10) f = 1; else if ((S.inv.forage || 0) > 1) { add(S, 'forage', -25 * w); f = 1; } else f = eat(7 * w);
      b.fed = f; const hs = b.ups.shade ? heat * .25 : heat; if (b.age > 16) b.meat = Math.min(18, b.meat + 2.2 * w * (.2 + .8 * f) * (1 - .7 * hs)); add(S, 'manure', 13 * w * (b.age > 12 ? 1 : .4)); }
    if (b.t === 'goats') { b.age += w; const own = b.ups.hedge && S.day - b.hedge > 10; b.fed = own ? 1 : .45 + .55 * eat(4 * w); if (b.age > 3) b.milk = Math.min(40, b.milk + 26 * w * (.3 + .7 * b.fed) * (1 - heat * .2)); add(S, 'manure', 9 * w); }
    if (b.t === 'pond' || b.t === 'aqua') { const aq = b.t === 'aqua', cap = aq ? 22 : 43 * (b.ups.air ? 1.25 : 1), f = eat((aq ? 1.6 : 1.4) * w, 1); b.fed = f;
      b.fish += .26 * w * b.fish * (1 - b.fish / cap) * L.fit.tilapia * (.35 + .65 * f); b.fish = Math.max(b.fish, .6);
      if (aq) { b.age += w; b.off = on < .5 ? b.off + 1 : 0; if (b.off > 7) { b.fish = Math.max(.6, b.fish * .8); if (b.off === 8) say(S, 'The aquaponics pump has no power and the fish are gasping. Fix your power now.', 'bad'); } else if (b.age > 5) b.greens = Math.min(10, b.greens + 2.2 * w * clamp(b.fish / 8, .3, 1)); } }
    if (b.t === 'spir') { b.age += w; if (b.age > 3) b.ripe = Math.min(2.5, b.ripe + .84 * w * L.fit.spirulina * L.psh[m] / 5.5 * (h > 6 && h < 18 ? 2 : 0) * (on > .5 ? 1 : .25)); if (h === 12) G.pay(S, 3); }
    if (b.t === 'bees') { b.age += w; if (b.age > 16) b.honey = Math.min(12, b.honey + .8 * w * L.fit.bees); }
    if (b.t === 'worms') { b.pop = Math.min(1, b.pop * (1 + .08 * w)); const t = Math.min(20 * b.pop * w, S.inv.manure || 0); add(S, 'manure', -t); b.cast = Math.min(80, b.cast + (t + 7 * b.pop * w) * .5); if (!t) b.pop = Math.max(.4, b.pop * (1 - .05 * w)); }
    if (b.t === 'biogas') { const t = Math.min(40 * w, S.inv.manure || 0); add(S, 'manure', -t); b.gas += (t / (40 * w) * clamp((T - 12) / 12) - b.gas) / 30; } }
  add(S, 'manure', 3 * w); if ((S.inv.manure || 0) > 250) S.inv.manure = 250;
  /* spoilage */
  const cold = done(S).some(b => b.ups && b.ups.fridge) && pw.on;
  for (const k in S.inv) { const sp = G.ITEMS[k] && G.ITEMS[k].spoil; if (sp) { S.inv[k] *= 1 - sp * w * (cold ? .25 : 1); if (S.inv[k] < .02) delete S.inv[k]; } }
  /* you */
  const n = S.need; n.food = Math.max(0, n.food - 66 * w); n.water = Math.max(0, n.water - 80 * w);
  if (n.food <= 0) n.health -= 2.2; if (n.water <= 0) n.health -= 3.5; if (n.rest <= 0) n.health -= 1;
  const house = S.b.find(b => b.done && !b.dmg && G.BUILD[b.t].house), aim = 45 + 25 * clamp(S.nut.prot) + 20 * clamp(S.nut.veg) + (house ? 10 : 0);
  if (n.food > 5 && n.water > 5) n.health += clamp(aim - n.health, -.25, .7);
  n.health = clamp(n.health, 0, 100);
  if (n.health <= 0 && !S.clinic) S.clinic = 1;
  /* ends of days */
  S.hour += 1; if (S.hour >= 24) { S.hour -= 24; newDay(S); }
};
function newDay(S) {
  const L = loc(S), pw = S.pow; S.day++; pw.genDay = pw._g; pw._g = 0; if (pw.genDay >= 2) S.f.gen2 = 1;
  S.wat.use = S.wat._u || 0; S.wat._u = 0;
  if (pw.on && pw.load > .3 && pw.served > .9) S.f.lit = (S.f.lit || 0) + 1; else S.f.lit = 0; if (G.has(S, 'hub')) { G.earn(S, 45 * L.price); S.trust = Math.min(100, (S.trust || 0) + .5); }
  const gas = Math.max(0, ...done(S, 'biogas').map(b => b.gas), 0);
  G.pay(S, (14 + 5 * (1 - gas)) * L.price);
  const l = S.led; S.hist.push({ d: S.day, in: Math.round(l.in), out: Math.round(l.out), own: Math.round(l.own), tot: Math.round(l.tot), m: Math.round(S.money) }); if (S.hist.length > 240) S.hist.shift();
  S.f.streak = l.in >= l.out && l.in > 0 ? S.f.streak + 1 : 0; S.led = { in: 0, out: 0, own: 0, tot: 0 }; S.sat = {};
  if (S.storm) { S.storm.d--; if (S.storm.d < 0) S.storm = null; }
  else if (S.day > 6 && R() < L.storm[G.month(S)]) { S.storm = { d: 2, k: .55 + R() * .45 }; say(S, 'Radio: a tropical storm is two days out. Tie down roofs and panels, pick what is ripe.', 'bad'); }
  for (const b of S.b) if (b.done && !b.dmg && !b.pest && S.day > 12 && (b.crop || (G.PLOT[b.t] && (b.age > 4 || b.g > .15))) && R() < .022 * (b.t === 'grove' ? .3 : 1) * (b.ups.mulch ? .8 : 1)) { b.pest = .06; b.pestSaid = 0; if (G.has(S, 'scout') && pw.on) { b.pestSaid = 1; b.pestSeen = 1; say(S, `Crop scout: first pests on the ${G.BUILD[b.t].n.toLowerCase()}. Treat it now and you lose almost nothing.`, 'info'); } }
  let p = .03; if (G.know(S, 'wtnd')) p *= .6; if (!G.has(S, 'toilet')) p += .015; const hs = S.b.find(b => b.done && G.BUILD[b.t].house); if (!hs) p += .02; else if (!hs.ups.net) p += .012;
  if (S.day > 2 && R() < p * (L.rain[G.month(S)] > 150 ? 1.4 : .7)) { S.need.health -= 18; S.need.rest -= 25; say(S, hs && hs.ups.net ? 'You caught a fever this week. Rest and drink.' : 'Mosquitoes gave you a fever this week. Screens and a bed net would help.', 'bad'); }
  if (S.money < 40 && kcalStore(S) < 6000) { add(S, 'rice', 5); add(S, 'beans', 1.5); say(S, 'Your neighbour left a pot of rice and beans at your door, and did not mention it.', 'good'); }
  planDay(S); if (G.daily) G.daily(S);
}
G.advance = (S, hours) => { let next = Math.floor(S.hour) + 1; S._frac = 0; let left = hours;
  while (left > 0) { const step = next - S.hour; if (left < step) { S.hour += left; break; } left -= step; const at = next - 1; S.hour = at; G.simHour(S); next = Math.floor(S.hour) + 1; } };

/* what the panels, turbine and appliances are doing in a given hour */
const powerAt = (S, h, raining) => { const L = loc(S), m = G.month(S);
  let gen = 0, load = 0, cap = 0;
  const sunCurve = h > 5 && h < 19 ? Math.sin((h - 5.5) / 13 * Math.PI) : 0, cl = 1 - .55 * (S.wx.cloud - .35) - (raining ? .25 : 0);
  for (const b of done(S)) { const B = G.BUILD[b.t];
    if (B.kwp) gen += (B.kwp + (b.ups.more ? .8 : 0)) * 1000 * L.psh[m] * .8 * Math.max(0, sunCurve) / 8.2 * clamp(cl, .15, 1.15);
    if (b.t === 'hydro') gen += G.hydro(S, b).w; if (B.kite) gen += S.wx.storm ? 0 : 230 * (.75 + .45 * Math.sin(S.day * 1.7 + h * .4)) * (S.wx.cloud > .5 ? 1.15 : 1);
    if (B.batt) cap += B.batt;
    if (B.kwh) load += b.t === 'spir' ? (h > 6 && h < 18 ? B.kwh * 1000 / 11 : 0) : B.kwh * 1000 / 24;
    const U = G.upsOf(b); for (const u in b.ups) if (U[u] && U[u].kwh) load += u === 'lights' ? (h >= 18 && h < 23 ? U[u].kwh * 200 : 0) : U[u].kwh * 1000 / 24; }
  return { gen, load, cap }; };
G.peekPower = S => { const h = Math.floor(S.hour) % 24, p = powerAt(S, h, S.wx.rain > 0); S.pow.gen = p.gen; S.pow.cap = p.cap; S.pow.batt = Math.min(S.pow.batt, p.cap); let d = 0; for (let i = 0; i < 24; i++) d += powerAt(S, i, false).load / 1000; S.pow.load = d; };

/* ---------- food ---------- */
G.cook = S => {
  const n = S.need, want = (100 - n.food) / 100 * 21000; if (want < 1500) return { full: 1 };
  const used = {}; let kcal = 0, prot = 0, veg = 0, own = 0; const share = want / 14000;
  const eat = (k, q) => { q = Math.min(q, S.inv[k] || 0); if (G.ITEMS[k].u === '' || G.ITEMS[k].u === 'bunch') q = Math.floor(q); if (q <= 0) return; const I = G.ITEMS[k]; const bt = Math.min(q, S.bought[k] || 0);
    if (bt) S.bought[k] -= bt; used[k] = (used[k] || 0) + q; add(S, k, -q); kcal += q * I.kcal; prot += q * (I.prot || 0); veg += q * (I.veg || 0); own += (q - bt) * I.kcal; };
  for (const k of ['yogurt','tilapia','rabbit','egg','beans','spir']) { if (prot >= 480 * share || kcal > want * .8) break; eat(k, Math.min((480 * share - prot) / G.ITEMS[k].prot, k === 'egg' ? 45 * share : k === 'spir' ? .1 : k === 'yogurt' ? 1.5 : 3 * share)); }
  for (const k of ['greens','tomato','squash','sweetp','herbs']) { if (veg >= 2.6 * share || kcal > want * .9) break; eat(k, Math.min((2.6 * share - veg) / G.ITEMS[k].veg, 6)); }
  for (const k of ['milk','banana','yuca','sweetp','squash','corn','coconut','oil','honey','rice','beans','egg','tilapia','rabbit']) { if (kcal >= want * .97) break; const lim = { milk: 5, banana: 5, coconut: 4, oil: .3, honey: .5, squash: 5 }[k]; eat(k, Math.min((want - kcal) / G.ITEMS[k].kcal + (G.ITEMS[k].u === '' ? .99 : 0), lim ? lim * share : 1e9)); }
  if (kcal < 100) return { none: 1 };
  n.food = Math.min(100, n.food + kcal / 210); S.led.own += own; S.led.tot += kcal; if (own > 0) S.f.ownFood += own;
  const s = Math.max(.15, kcal / 14000), a = clamp(s * .6); S.nut.prot += (clamp(prot / s / 420, 0, 1.2) - S.nut.prot) * a; S.nut.veg += (clamp(veg / s / 2.2, 0, 1.2) - S.nut.veg) * a;
  return { used, kcal, prot, veg, own };
};
G.foodShare = S => { const h = S.hist.slice(-8); const t = h.reduce((s, x) => s + x.tot, 0); return t && S.hist.length >= 6 ? h.reduce((s, x) => s + x.own, 0) / t : 0; };
G.buyItem = (S, k, q) => { const c = G.ITEMS[k].buy * q * loc(S).price; if (c > S.money + .01) return false; G.pay(S, c, G.ITEMS[k].salv); add(S, k, q); if (G.ITEMS[k].kcal) S.bought[k] = (S.bought[k] || 0) + q; return true; };

/* ---------- jobs around the farm. Each returns the hours it took, or 0 if there was nothing to do. ---------- */
const rope = S => (G.has(S, 'ropeway') ? .5 : 1) * (G.has(S, 'trike') ? .8 : 1);
G.jobs = {
  harvest(S, b) { const t = b.t; let h = 0, got = {}; const put = (k, q) => { if (G.ITEMS[k].u === '' || G.ITEMS[k].u === 'bunch') q = Math.floor(q + .001); if (q > .04) { add(S, k, q); got[k] = (got[k] || 0) + q; } };
    if (t === 'coop') { const e = Math.floor(b.eggs); put('egg', e); b.eggs -= e; h = .3; }
    if (t === 'goats' && b.milk >= 1) { put('milk', b.milk); b.milk = 0; h = 1; }
    if (t === 'hutch') { if (b.meat >= 1) { put('rabbit', b.meat); b.meat = 0; h = 1; } }
    if (t === 'pond' || t === 'aqua') { const min = t === 'pond' ? 14 : 8; if (b.fish > min) { const q = Math.min(6, b.fish - min); put('tilapia', q); b.fish -= q; h = .7; } if (t === 'aqua' && b.greens > .3) { put('greens', b.greens); b.greens = 0; h += .5; } }
    if (t === 'spir' && b.ripe > .05) { put('spir', b.ripe); b.ripe = 0; h = 2.5; }
    if (t === 'bees' && b.honey > 1) { put('honey', b.honey); b.honey = 0; h = 1.5; }
    if (t === 'worms' && b.cast > 1) { put('castings', b.cast); b.cast = 0; h = .5; }
    if (t === 'beds' && b.crop && b.g >= 1) { const V = G.VEG[b.crop]; for (const k in V.out) put(k, V.out[k] * b.q); b.fert = clamp(b.fert - 14 + (V.fix || 0), 5, 100); const c = b.crop; b.crop = null; b.g = 0; b.q = 0; b.last = c; h = 3; if (S.auto.replant) G.jobs.plant(S, b, c); }
    const pl = G.PLOT[t]; if (pl) { if (!pl.perennial) { if (b.g >= 1) { for (const k in pl.out) put(k, pl.out[k] * b.q); b.g = 0; b.q = 0; b.fert = clamp(b.fert - 12, 5, 100); h = t === 'yuca' ? 16 : 12; if (t === 'milpa') G.pay(S, 6); } }
      else { let kg = 0; for (const k in b.ripe) if (b.ripe[k] >= (G.ITEMS[k].u ? .3 : 1)) { kg += b.ripe[k]; put(k, b.ripe[k]); b.ripe[k] = G.ITEMS[k].u ? 0 : b.ripe[k] % 1; } if (kg) h = .4 + kg * (t === 'coffee' ? .14 : t === 'cacao' ? .06 : .025); } h *= rope(S); }
    if (Object.keys(got).length && G.xp) G.xp(S, 'grow', 3 + h); return { h: Object.keys(got).length ? h : 0, got }; },
  plant(S, b, crop) { const V = G.VEG[crop], c = (S.auto.replant && b.last === crop ? .5 : 1) * V.seed; if (b.crop || c > S.money) return 0; G.pay(S, c); b.crop = crop; b.g = 0; b.q = 0; b.over = 0; b.weeds *= .3; S.f.planted = 1; return 1.5; },
  weed(S, b) { if (!(b.weeds > .04)) return 0; const h = (b.t === 'beds' ? 2 : 9) * b.weeds; b.weeds = 0; return Math.max(.3, h); },
  water(S, b) { if (b.moist > .85) return 0; const l = b.t === 'beds' ? 300 : 900; const near = S.tankL > l; if (near) S.tankL -= l; b.moist = Math.min(1, b.moist + (b.t === 'beds' ? .6 : .3)); return (b.t === 'beds' ? 1 : 5) * (near ? .5 : 1); },
  feedSoil(S, b) { const q = Math.min(b.t === 'beds' ? 10 : 30, S.inv.castings || 0); if (q < 1) return 0; add(S, 'castings', -q); b.fert = clamp(b.fert + q * (b.t === 'beds' ? 2.2 : .8), 0, 100); S.f.cast += q; return .4 + q * .03; },
  treat(S, b) { if (!b.pest) return 0; const c = 4 * loc(S).price; if (c > S.money) return 0; G.pay(S, c); const h = .6 + b.pest * (b.t === 'beds' ? 1.5 : 6); b.pest = 0; b.pestSaid = 0; b.pestSeen = 0; S.f.treated = (S.f.treated || 0) + 1; return h; },
  clean(S, b) { if (b.clog < .05) return 0; b.clog = 0; return .4; },
  repair(S, b) { const c = Math.round(G.BUILD[b.t].lines.reduce((s, l) => s + l.q * l.p, 0) * .15 * loc(S).price); if (c > S.money) return -c; G.pay(S, c); b.dmg = false; if (b.t === 'weir') b.clog = 0; return Math.min(30, G.BUILD[b.t].hours * .25); }
};
G.make = (S, id, times) => { const r = G.RECIPES.find(x => x.id === id), k = Object.keys(r.from)[0], o = Object.keys(r.to)[0]; const n = Math.min(times, (S.inv[k] || 0) / r.from[k], r.cost ? S.money / r.cost : 1e9); if (n < .1) return 0;
  add(S, k, -n * r.from[k]); if (r.cost) G.pay(S, n * r.cost); let q = n * r.to[o]; if (G.ITEMS[o].u === '') q = Math.floor(q); add(S, o, q); if (r.by) for (const k in r.by) add(S, k, n * r.by[k]); S.f.made += q; (S.f.madeK = S.f.madeK || {})[o] = 1; if (G.xp) G.xp(S, 'build', 4); return { h: n * r.h, o, q, n }; };
G.canMake = (S, r) => { const s = S.b.filter(b => b.t === 'shed' && b.done && !b.dmg); return s.length && (!r.up || s.some(b => b.ups[r.up])); };

/* ---------- selling ---------- */
G.demand = (S, k) => (G.ITEMS[k].demand || 10) * Math.min(2.2, 1 + S.f.feria * .05);
G.value = (S, k, q, ch) => { const I = G.ITEMS[k], P = loc(S).price; if (ch === 'gate') return q * (I.farm || 0) * P; if (ch === 'coop') return q * (I.coop || 0) * P;
  const d = G.demand(S, k) * (ch === 'hotel' ? .4 : 1), s0 = S.sat[ch + k] || 0, unit = ((ch === 'hotel' ? I.hotel : I.retail) || 0) * (S.trust >= 50 ? 1.08 : 1) * (G.know(S, 'fortier') ? 1.06 : 1) * (1 + (G.lv ? G.lv(S, 'trade') : 0) * .01); let v = 0;
  for (let i = 0; i < 20; i++) { const s = s0 + q * (i + .5) / 20; v += q / 20 * unit * (s <= d ? 1 : s <= 2 * d ? .5 : 0); } return v * P; };
G.sell = (S, k, q, ch) => { q = Math.min(q, S.inv[k] || 0); if (q <= 0) return 0; if (S.bought[k]) S.bought[k] = Math.min(S.bought[k], Math.max(0, (S.inv[k] || 0) - q)); const v = G.value(S, k, q, ch); add(S, k, -q); S.sat[ch + k] = (S.sat[ch + k] || 0) + q; G.earn(S, v); S.f.sold += v; if (G.xp) G.xp(S, 'trade', Math.min(30, v * .12)); return v; };
G.feriaTrip = S => (G.has(S, 'trike') && S.pow.on ? 2 : 12) * loc(S).price;
/* what the household keeps back before selling: about four weeks of food */
G.keep = k => ({ milk: 4, yogurt: 1.5, egg: 60, tilapia: 4, rabbit: 4, greens: 3, tomato: 4, squash: 8, sweetp: 12, beans: 14, corn: 30, yuca: 45, banana: 14, coconut: 8, honey: 1, herbs: 5, oil: 1, spir: .2, castings: 40, cherry: 0, cacaowet: 0 }[k] || 0);

/* a day of paid work next door: never a lot, always there. Nobody gets stuck without money. */
G.dayWork = S => { const w = Math.round(loc(S).wage * 1.15); G.earn(S, w); S.f.dayWork = (S.f.dayWork || 0) + 1; return w; };

/* ---------- let a week pass: you do the chores yourself, 45 hours of them ---------- */
G.chores = S => {
  const L = loc(S); let h = 45 * clamp(S.need.health / 70, .3, 1) - 8; const log = { got: {}, sold: 0, short: 0, hours: 0 }; if (G.know(S, 'lean')) h *= 1.1; const cap = h;
  const use = x => { h -= x; };
  if (S.wat.auto < .8) use(5); if (S.money < 180) for (let i = 0; i < 3 && (h > 14 || i === 0); i++) { log.job = (log.job || 0) + G.dayWork(S); use(8); }
  if (S.auto.feed) { const an = S.b.filter(b => b.done && ['coop','hutch','pond','aqua','goats'].includes(b.t)); let kg = 0; for (const b of an) kg += b.t === 'coop' ? b.n * .8 : b.t === 'hutch' || b.t === 'goats' ? (b.ups.hedge ? 0 : b.t === 'goats' ? 4 : 7) : 1.5; const lack = kg * 1.3 - (S.inv.feed || 0); if (lack > 0) G.buyItem(S, 'feed', Math.min(Math.ceil(lack), Math.max(0, Math.floor(S.money / (G.ITEMS.feed.buy * L.price))))); }
  for (const b of S.b) if (b.done && b.t === 'weir' && !b.dmg && b.clog > .15 && h > 0) use(G.jobs.clean(S, b));
  const farm = S.b.filter(b => b.done && !b.dmg);
  for (const b of farm) if (h > 0) { const r = G.jobs.harvest(S, b); if (r.h) { use(r.h); for (const k in r.got) log.got[k] = (log.got[k] || 0) + r.got[k]; } }
  for (const b of farm) if ((b.t === 'beds' || G.PLOT[b.t]) && h > 0) { if (b.t === 'beds' && !b.crop && S.auto.replant && b.last) use(G.jobs.plant(S, b, b.last)); if (b.weeds > .25) use(G.jobs.weed(S, b)); if (b.pest > (G.has(S, 'scout') ? .04 : .35)) use(G.jobs.treat(S, b)); if (b.fert < 70 && (S.inv.castings || 0) > 5) use(G.jobs.feedSoil(S, b)); if (b.moist < .25 && !(b.ups.drip && G.canDrip(S, b))) use(G.jobs.water(S, b)); }
  for (const r of G.RECIPES) if (h > 1 && G.canMake(S, r) && !(r.id === 'oil')) { const k = Object.keys(r.from)[0], n = Math.min((S.inv[k] || 0) / r.from[k], h / r.h); if (n > .5) { const o = G.make(S, r.id, n); if (o) use(o.h); } }
  if (S.auto.rice) { const k = kcalStore(S); if (k < 16000) { const q = Math.ceil((22000 - k) / 3600); if (G.buyItem(S, 'rice', q)) log.rice = q; if ((S.inv.beans || 0) < 1) G.buyItem(S, 'beans', 1); } }
  G.cook(S); S.need.water = Math.max(S.need.water, 85); S.need.rest = 100;
  if (S.auto.sell !== 'none') { const ch = S.auto.sell, goods = Object.keys(S.inv).filter(k => G.ITEMS[k] && (G.ITEMS[k].farm || G.ITEMS[k].coop)); let sold = 0, trip = 0;
    const est = goods.reduce((s, k) => s + (G.ITEMS[k].retail ? G.value(S, k, Math.max(0, S.inv[k] - G.keep(k)), 'feria') : 0), 0);
    for (const k of goods) { let q = S.inv[k] - G.keep(k); if (G.ITEMS[k].u === '') q = Math.floor(q); if (q <= .1) continue; const I = G.ITEMS[k];
      if (I.coop && S.coop) { sold += G.sell(S, k, q, 'coop'); continue; }
      if (G.canMake(S, { up: k === 'cacaodry' ? 'choco' : k === 'cherry' || k === 'green' ? 'roaster' : k === 'milk' ? 'dairy' : 0 }) && ['cacaowet','cacaodry','cherry','green','milk'].includes(k)) continue;
      if (I.hotel && S.f.feria >= 3) { const a = Math.min(q, G.demand(S, k) * .4); sold += G.sell(S, k, a, 'hotel'); q -= a; }
      if (ch === 'feria' && I.retail && est > 30 && h > 6 && q > .1) { if (!trip) { trip = 1; G.pay(S, G.feriaTrip(S)); use(G.has(S, 'trike') && S.pow.on ? 4.5 : 7); S.f.feria++; } const a = Math.min(q, G.demand(S, k)); sold += G.sell(S, k, a, 'feria'); q -= a; }
      const cash = ['choco','yogurt','roast','spir','honey','oil'].includes(k); if (q > .1 && !cash) sold += G.sell(S, k, q, 'gate'); }
    log.sold = sold; }
  log.hours = cap - h; log.short = h < 0 ? -h : 0; return log;
};
function kcalStore(S) { let k = 0; for (const i in S.inv) if (G.ITEMS[i] && G.ITEMS[i].kcal && i !== 'choco') k += S.inv[i] * G.ITEMS[i].kcal; return k; }
G.kcalStore = kcalStore;
G.passWeeks = (S, n) => { const sum = { weeks: 0, got: {}, sold: 0, rice: 0, hours: 0, m0: S.money, stop: null };
  for (let i = 0; i < n; i++) { const c = G.chores(S); for (const k in c.got) sum.got[k] = (sum.got[k] || 0) + c.got[k]; sum.sold += c.sold; sum.rice += c.rice || 0; sum.job = (sum.job || 0) + (c.job || 0); sum.hours += c.hours; sum.weeks++;
    const m = S.msgs.length;
    for (let h = 0; h < 24; h++) { G.simHour(S); if (h === 12) { G.cook(S); S.need.water = Math.max(S.need.water, 80); } }
    S.need.rest = 100; const bad = S.msgs.slice(m).find(x => x.k === 'bad');
    if (c.short > 4) sum.stop = sum.stop || 'There was more work than one person can do. Things are getting behind.';
    if (bad) { sum.stop = bad.t; break; } if (S.need.health < 35) { sum.stop = 'You are not well. Eat better, rest, and check your water.'; break; } if (S.money < 5) { sum.stop = 'You are nearly out of money.'; break; } }
  sum.hours /= sum.weeks; sum.net = S.money - sum.m0; return sum; };

/* ---------- levels ---------- */
G.checkLevel = S => { const L = G.LEVELS[S.level]; if (!L) return null; const ok = L.goals.map(g => !!g[1](S)); if (!ok.every(Boolean)) return null;
  S.level++; S.lvDone.push(S.day); const r = L.r; S.money += r; return { L, r }; };

/* ---------- the cash crop board: what one tarea earns in a steady year ---------- */
G.cropBoard = S => { const P = loc(S).price, f = loc(S).fit, Y = 48; const rows = [
  { t: 'banana', n: 'Bananas', first: '10 months', raw: 29 * Y * .3, best: 29 * Y * .8 * .75, how: 'Town market', h: 60 },
  { t: 'cacao', n: 'Cacao', first: '3 years', raw: 175 * 1.1, mid: 58 * 4.6, best: 58 * 14 * 4.2 * .92, how: 'Your own chocolate bars', h: 150, note: 'Bananas between the rows earn from month 10' },
  { t: 'coffee', n: 'Coffee', first: '2½ years', raw: 375 * .85, mid: 75 * 7, best: 61 * 26, how: 'Roasted and bagged', h: 140 },
  { t: 'coconut', n: 'Coconuts', first: '4½ years', raw: 17 * Y * .4, best: 17 * Y * 1.25, how: 'Cold and opened, at the roadside', h: 45 },
  { t: 'spir', n: 'Spirulina (20 m² only)', first: '4 weeks', raw: 38 * 20, best: 38 * 38 * .9, how: 'Dried, direct to customers', h: 150, k: 'spirulina' },
  { t: 'beds', n: 'Herbs & greens (20 m² only)', first: '5 weeks', raw: 150, best: 420, how: 'Restaurant order', h: 90, k: 'veg' } ];
  return rows.map(r => ({ ...r, fit: f[r.k || r.t], raw: r.raw * f[r.k || r.t] * P, mid: r.mid && r.mid * f[r.t] * P, best: r.best * f[r.k || r.t] * P })).sort((a, b) => b.best - a.best); };
})();
