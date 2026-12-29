/* The farm as a place where people meet: event places, tickets, and guests who stay for a week, a month or a season.
   Rules only, no drawing, so bots can play it in Node. Prices are our own rounded planning estimates. */
(function () {
const G = globalThis.G, clamp = G.clamp, R = () => Math.random(), P = S => G.LOC[S.loc].price;
const has = G.has, say = (S, t, k) => S.msgs.push({ t, k: k || 'info' }), cnt = G.count, first = (S, ...t) => S.b.find(b => b.done && !b.dmg && t.includes(b.t));
const L = (n, q, u, p, k) => ({ n, q, u, p, k }), plural = (n, a) => `${n} ${a}${n === 1 ? '' : 's'}`;

/* ---------- places to build ---------- */
G.CATS.meet = 'Community';
Object.assign(G.BUILD, {
  shala: { n:'Yoga and meditation platform', cat:'meet', place:'ground', hours:96, h:4.4, foot:[9.4,7.4], room:48,
    d:'A raised wooden floor under a wide bamboo roof, open on all sides. 48 m²: about 13 yoga mats, or 20 people sitting.',
    lines:[ L('Bamboo, treated',70,'pole',2.5,'bamboo'), L('Hardwood floor boards',48,'m²',11), L('Log posts and joists',16,'',10,'log'), L('Stone footings',30,'bucket',.8,'stone'), L('Palm thatch roof',60,'bundle',3,'thatch'), L('Mats, cushions, blankets',14,'set',16), L('Bolts, oil, borax',1,'set',120) ],
    ups:{ bowls:{ n:'Singing bowls and a gong', p:260, h:1, d:'Opens sound baths. Your meditation mornings get better too.' }, lights:{ n:'Warm solar lights', p:48, h:2, d:'For evenings. Without them you rent lanterns each time.' } },
    tip:'Face it east for the sunrise, and leave the view open.', learn:'venue' },
  dance: { n:'Dance floor and small stage', cat:'meet', place:'ground', hours:110, h:4, foot:[11.4,9.4], room:82,
    d:'A round, smooth floor for bare feet, with a low stage. 82 m²: about 40 dancers with room to move.',
    lines:[ L('Levelled ground, gravel and sand',40,'bucket',.8,'stone'), L('Smooth floor boards',82,'m²',9), L('Log beams',22,'',10,'log'), L('Bamboo stage and arches',40,'pole',2.5,'bamboo'), L('Bolts, screws, natural oil',1,'set',150) ],
    ups:{ sound:{ n:'Speakers, mixer and a volume limiter', p:890, h:3, d:'Saves the rental at every dance. The limiter keeps you friends with the valley.' }, lights:{ n:'String lights', p:62, h:2, d:'Warm light, low power.' }, roof:{ n:'Sail roof', p:340, h:8, d:'Rain no longer stops the dance.' } },
    tip:'No splinters, no stones, no shoes. Point the speakers into the hill, never at the neighbours.', learn:'venue' },
  firepit: { n:'Fire circle', cat:'meet', place:'ground', hours:16, h:1, foot:[7.4,7.4], seats:36,
    d:'A stone ring with log benches around it. Room for 36. Every good day ends here.',
    lines:[ L('River stone',26,'bucket',.8,'stone'), L('Log benches',10,'',10,'log'), L('Sand and two fire buckets',1,'set',18) ],
    tip:'Clear dry grass for three metres around, and keep water next to it.', learn:'host' },
  table: { n:'Long table and open kitchen', cat:'meet', place:'ground', hours:42, h:3, foot:[10.4,4.8], seats:20,
    d:'One table for 20, a wood oven and a wash place. People who eat together stop being strangers.',
    lines:[ L('Table and benches from planks',26,'',7), L('Clay oven',24,'bucket',.5,'clay'), L('Stone base',14,'bucket',.8,'stone'), L('Bamboo shade frame',24,'pole',2.5,'bamboo'), L('Pots, plates, cloths for 20',1,'set',150), L('Hand-wash place with soap',1,'set',28) ],
    ups:{ lights:{ n:'Lanterns over the table', p:36, h:1, d:'Dinner until late.' }, cold:{ n:'Cold box and food covers', p:85, h:2, d:'Safe food for a crowd. More of your own harvest is used.' } },
    tip:'One long table, never many small ones.', learn:'host' },
  welcome: { n:'Welcome gate and parking', cat:'meet', place:'ground', hours:30, h:3, foot:[6.4,4.4],
    d:'Where people arrive: a flower arch, a ticket desk, a place for cars and bikes, a map and a jug of cold water.',
    lines:[ L('Bamboo arch and desk',26,'pole',2.5,'bamboo'), L('Gravel for parking',40,'bucket',.8,'stone'), L('Signs, map, painted posts',1,'set',45), L('Roofing',5,'sheet',9,'sheet') ],
    ups:{ aid:{ n:'First-aid corner', p:75, h:2, d:'A full kit, a stretcher, a phone list and a course for you. No more renting one.' } },
    tip:'Someone should say hello by name within the first minute.', learn:'host' },
  cabin: { n:'Guest cabin', cat:'meet', place:'ground', hours:120, h:3.9, foot:[5.4,5.4],
    d:'A comfortable small home for one or two people who stay a week, a month or a season.',
    lines:[ L('Bamboo frame',50,'pole',2.5,'bamboo'), L('Log posts',8,'',10,'log'), L('Clay and lime walls',60,'bucket',.5,'clay'), L('Wooden floor',18,'m²',11), L('Roofing',14,'sheet',9,'sheet'), L('Bed, desk, shelf, linen',1,'set',290), L('Door, two windows, wiring',1,'set',170) ],
    ups:{ lights:{ n:'Lights, sockets and good internet', p:120, h:3, kwh:.25, d:'Many guests work in the mornings.' }, bath:{ n:'Outdoor shower, warmed by the sun', p:95, h:6, d:'Warm water without a flame. The grey water feeds bananas.' }, net:{ n:'Screens and a big bed net', p:40, h:2, d:'People sleep, so people stay.' } },
    tip:'Good bed, warm shower, quiet door. The rest is the valley’s work.', learn:'stay' }
});

/* ---------- kinds of event ----------
   ref: a fair ticket here. room: m² each person needs. h: from, to. fee: the person who leads it. */
G.EVENTS = {
  calm:  { n:'Morning meditation', at:['shala','firepit'], ref:8, room:2.3, base:11, h:[7,8], fee:0, who:'You lead it', role:'yoga', d:'Forty quiet minutes, then tea. The easiest first event there is.' },
  yoga:  { n:'Sunrise yoga', at:['shala'], ref:12, room:3.6, base:13, h:[6,8], fee:45, who:'Yoga teacher', role:'yoga', d:'Slow yoga as the light arrives, then fruit from your trees.' },
  bath:  { n:'Sound bath', at:['shala'], up:'bowls', ref:20, room:2.4, base:14, h:[18,20], fee:80, who:'Sound healer', role:'music', d:'Everyone lies down. Bowls and a gong do the rest.' },
  shop:  { n:'Hands-on farm workshop', at:['table'], ref:30, base:11, h:[9,13], fee:0, who:'You teach it', role:'grow', d:'Ram pumps, compost, bamboo joints. People pay to learn what you now know.' },
  feast: { n:'Long-table dinner', at:['table'], ref:30, base:15, h:[17,21], fee:50, who:'Cook’s help', role:'cook', food:1, d:'One table, your own harvest, and nobody sits next to the person they came with.' },
  dance: { n:'Ecstatic dance', at:['dance'], ref:20, room:2, base:24, h:[16,19], fee:150, who:'DJ', role:'music', amp:1, kwh:2.5, d:'Barefoot, no talking, no phones, no alcohol. It starts slow, builds, peaks, and lands in silence.' },
  moon:  { n:'Full-moon fire night', at:['firepit'], ref:14, base:22, h:[19,22], fee:110, who:'Two musicians', role:'music', d:'Fire, guitar, stories, cacao. The oldest kind of party.' },
  fest:  { n:'Harvest festival', at:['dance','table','firepit'], all:1, ref:48, base:58, h:[10,22], fee:480, who:'Bands, teachers and crew', role:'music', amp:1, kwh:8, food:1, lead:6, per:11, gap:24, d:'A whole day: yoga, workshops, a market, the long table, live music and the fire at night.' }
};
G.PROMO = [['Word of mouth', 0, 1], ['Posters and local radio', 25, 1.35], ['Posters, radio and online', 80, 1.8]];

/* ---------- people who may stay ---------- */
G.ROLES = {
  yoga: { n:'a yoga teacher', does:'leads yoga and meditation for free' }, music: { n:'a musician', does:'halves what you pay for music' }, cook: { n:'a cook', does:'cooks for your dinners and wastes nothing' }, grow: { n:'a grower', does:'helps you 6 hours a week on the land' },
  build: { n:'a carpenter', does:'makes your building work a sixth faster' }, care: { n:'a nurse', does:'brings first aid to every event' }, story: { n:'a photographer', does:'brings more people to your events' }, remote: { n:'a programmer', does:'pays a little more and works in the mornings' } };
const NAMES = ['Ximena','Tomás','Aiyana','Joaquín','Noor','Mateus','Ingrid','Kwame','Lucero','Bruno','Hana','Emiliano','Sol','Farida','Anselmo','Greta','Yusuf','Paloma','Teo','Marisol'], FROM = ['Oaxaca','Medellín','Montréal','Recife','Lisbon','Quito','Berlin','Accra','Mendoza','Santiago','Nairobi','Mérida'];
const HOPES = ['“I want to eat dinner with people and not with a screen.”', '“I need a quiet month to finish something, and noise at the end of the day.”', '“I have lived in one city for nine years and I know two neighbours.”', '“I would like to be useful to somebody before noon.”', '“My children should see where food comes from. I should too.”', '“I am not looking for a hotel. I am looking for a Sunday.”'];
G.STAYS = { 1:'a week', 4:'a month', 12:'a season' };
const cabins = S => S.b.filter(b => b.t === 'cabin' && b.done && !b.dmg);
G.guests = S => cabins(S).map(b => b.guest).filter(Boolean);
G.helps = (S, role) => G.guests(S).some(q => q.role === role);
/* 0..1: how good life is for a guest */
G.comfort = (S, b) => clamp(.34 + (b.ups.lights ? .13 : 0) + (b.ups.bath ? .16 : 0) + (b.ups.net ? .11 : 0) + (has(S, 'toilet') ? .06 : -.08) + (has(S, 'table') ? .07 : 0) + (has(S, 'shala') ? .05 : 0) + (has(S, 'firepit') ? .03 : 0) + G.life(S) / 100 * .1);
G.rateRef = (S, b) => (95 + 130 * G.comfort(S, b)) * P(S);

const blank = () => ({ rep: 0, list: [], past: [], n: 0, sold: 0, by: {}, last: {}, met: 0, mem: 0, asks: [], rate: 170, wish: null, show: null, id: 1, lastAny: -99 });
G.evFix = S => { const d = blank(); S.ev = S.ev || {}; for (const k in d) if (S.ev[k] == null) S.ev[k] = d[k]; return S.ev; };
const old = G.migrate; G.migrate = S => { const fresh = !S.ev; old(S); G.evFix(S); if (fresh && S.level >= 10) S.f.table = 1; return S; };
const born = G.newState; G.newState = (...a) => { const S = born(...a); G.evFix(S); return S; };

/* ---------- planning ---------- */
G.evPlace = (S, k) => { const E = G.EVENTS[k], l = E.at.filter(t => first(S, t)); return E.all ? l.length === E.at.length : l.length && (!E.up || S.b.some(b => b.done && b.ups && b.ups[E.up])); };
G.evMiss = (S, k) => { const E = G.EVENTS[k]; if (G.evPlace(S, k)) return ''; const t = E.at.filter(t => !first(S, t)); return t.length ? (E.all ? t : t.slice(0, 1)).map(t => G.BUILD[t].n.toLowerCase()).join(', ') : G.upsOf({ t: E.at[0] })[E.up].n.toLowerCase(); };
G.evCap = (S, k) => { const E = G.EVENTS[k]; if (k === 'fest') return Math.min(200, 60 + 40 * cnt(S, 'dance') + 20 * cnt(S, 'table') + 20 * cnt(S, 'shala') + 20 * cnt(S, 'firepit')); let n = 0; for (const b of S.b) if (b.done && !b.dmg && E.at.includes(b.t)) { const B = G.BUILD[b.t]; n += B.room && E.room ? Math.floor(B.room / E.room) : B.seats || 0; } return n; };
G.evLead = k => G.EVENTS[k].lead || (G.EVENTS[k].amp ? 2 : 1);
/* everything a real event needs. What you do not own is rented, and the price is shown. */
G.evNeeds = (S, p) => { const E = G.EVENTS[p.k], n = p.qty, c = P(S), o = [], add = (id, n, ok, why, cost, b) => o.push({ id, n, ok: !!ok, why, cost: ok ? 0 : Math.round(cost * c), b }), hrs = E.h[1] - E.h[0], ups = (t, u) => S.b.some(b => b.done && !b.dmg && b.t === t && b.ups[u]);
  const fee = E.fee * (G.helps(S, E.role) ? (E.role === 'music' ? .5 : 0) : 1); o.push({ id: 'lead', n: E.who, ok: !fee, why: fee ? 'Paid the same day' : E.fee ? 'Your guest does it, with pleasure' : 'It costs you a morning', cost: Math.round(fee * c) });
  const tn = Math.ceil(n / (hrs > 6 ? 20 : 30)), tl = cnt(S, 'toilet'); add('toilet', `${plural(tn, 'toilet')} for ${n} people`, tl >= tn, tl >= tn ? `You have ${tl}` : `You have ${tl}. ${plural(tn - tl, 'toilet')} rented`, 38 * Math.max(0, tn - tl), 'toilet');
  const lit = Math.ceil(n * (.5 + hrs * .3 + (E.amp ? 1 : 0))); add('water', `${lit} L of drinking water`, has(S, 'filter') && S.tankL >= lit, has(S, 'filter') ? S.tankL >= lit ? 'From your filter and tank' : 'Your tank is too low' : 'You have no water filter', 4 + lit * .16, 'filter');
  if (E.h[1] > 18) { const pl = E.at.filter(t => first(S, t)), dark = pl.filter(t => t !== 'firepit' && !ups(t, 'lights')); add('light', 'Light on every path and step', !dark.length && pl.length, dark.length ? `Lanterns rented for the ${G.BUILD[dark[0]].n.toLowerCase()}` : 'Your own lights', 28); }
  if (E.amp) { add('sound', 'Sound system with a limiter', ups('dance', 'sound'), ups('dance', 'sound') ? 'Your own' : 'Rented, with a technician', p.k === 'fest' ? 160 : 110); const pw = S.pow.cap >= E.kwh; add('power', `${E.kwh} kWh for the music`, pw, pw ? 'Sunshine in your battery' : `Your battery holds ${S.pow.cap.toFixed(1)} kWh. A petrol generator is rented, and people will hear it`, p.k === 'fest' ? 80 : 45, 'battery'); }
  if (E.amp || n > 60) add('permit', E.amp ? 'Event and music permit' : 'Event permit', 0, 'From the town hall. Neighbours are asked first', p.k === 'fest' ? 90 : 35);
  if (n > 20 || E.amp) { const na = G.helps(S, 'care') || ups('welcome', 'aid'); add('aid', n > 80 ? 'Two first-aiders and a kit' : 'First-aid kit and someone who can use it', na && n <= 80 || na && ups('welcome', 'aid'), G.helps(S, 'care') ? 'Your guest is a nurse' : na ? 'Your own corner at the gate' : 'Red Cross volunteers', n > 80 ? 90 : 25, 'welcome'); }
  if (n > 14) add('gate', 'Parking and a welcome desk', first(S, 'welcome'), first(S, 'welcome') ? 'At your gate' : 'A neighbour with a torch and a rope', n > 80 ? 70 : 22, 'welcome');
  if (n > 14) o.push({ id: 'ins', n: 'Insurance for the day', ok: false, why: 'If someone falls', cost: Math.round((10 + n * .8) * c) });
  if (p.promo) o.push({ id: 'ad', n: G.PROMO[p.promo][0], ok: false, why: G.helps(S, 'story') ? 'With photographs by your guest' : 'So that people hear about it', cost: Math.round(G.PROMO[p.promo][1] * c) });
  return o; };
G.evOpen = (S, k) => !G.EVENTS[k].at.some(t => t === 'shala' && first(S, 'shala')) || k === 'fest';
const roofed = (S, k) => k === 'fest' ? S.b.some(b => b.t === 'dance' && b.done && b.ups.roof) : G.EVENTS[k].at.some(t => t === 'shala' && first(S, 'shala')) || (k === 'dance' && S.b.some(b => b.t === 'dance' && b.done && b.ups.roof)) || k === 'feast' || k === 'shop';
G.evRoof = roofed;
G.evRef = (S, k) => G.EVENTS[k].ref * P(S) * (1 + S.ev.rep / 220);
/* how many people would like to come */
G.evWant = (S, p) => { const E = G.EVENTS[p.k], e = S.ev, m = (G.month(S) + (p.lead > 2 ? 1 : 0)) % 12, wet = G.LOC[S.loc].rain[m] > 180 && !roofed(S, p.k), gone = S.day + p.lead - (e.last[p.k] == null ? -99 : e.last[p.k]), gap = E.gap || 8;
  return E.base * (1 + e.rep / 100 * 1.8) * Math.exp(-1.05 * (p.price / G.evRef(S, p.k) - 1)) * G.PROMO[p.promo][2] * (G.helps(S, 'story') ? 1.15 : 1) * (1 - Math.exp(-p.lead / 1.6)) * (gone < gap / 2 ? .45 : gone < gap ? .75 : 1) * (S.day + p.lead - e.lastAny < 2 ? .8 : 1) * (e.wish === p.k ? 1.3 : 1) * (wet ? .8 : 1) * ({ boquete: 1, samana: .95, guanacaste: 1.15 }[S.loc]) * (.85 + S.trust / 400) + e.mem * .35 + G.guests(S).length; };
G.evSum = (S, p) => { const E = G.EVENTS[p.k], need = G.evNeeds(S, p), up = need.reduce((s, x) => s + x.cost, 0), w = G.evWant(S, p), lo = Math.min(p.qty, Math.round(w * .75)), hi = Math.min(p.qty, Math.round(w * 1.2)), nt = p.price * (p.fair ? .8 : 1) - (E.per || (E.food ? 5 : 1)) * P(S), f = n => Math.round(n * nt - up); return { need, up, lo, hi, net: nt, min: Math.min(f(lo), f(hi)), max: Math.max(f(lo), f(hi)), even: nt > 0 ? Math.ceil(up / nt) : Infinity }; };
G.evDraft = (S, k) => { const cap = G.evCap(S, k), p = { k, lead: Math.max(G.evLead(k), k === 'fest' ? 8 : 3), price: Math.round(G.evRef(S, k)), promo: G.EVENTS[k].amp ? 1 : 0, fair: 1, qty: cap, again: 0 }; p.qty = Math.max(4, Math.min(cap, Math.ceil(G.evWant(S, p) * 1.25))); return p; };
/* up to four events can be planned, one a week */
G.evNext = S => S.ev && S.ev.list[0] || null;
G.evToday = S => S.ev && S.ev.list.find(p => p.on === S.day) || null;
G.evFree = (S, on) => S.ev.list.length < 4 && !S.ev.list.some(p => p.on === on);
const off = (S, p) => { S.ev.list = S.ev.list.filter(x => x !== p); }, line = S => S.ev.list.sort((a, b) => a.on - b.on);
G.evBook = (S, p) => { if (!G.evFree(S, S.day + p.lead) || !G.evPlace(S, p.k)) return false; const s = G.evSum(S, p); if (s.up > S.money) return false; G.pay(S, s.up); S.ev.list.push({ ...p, id: S.ev.id++, on: S.day + p.lead, up: s.up, sold: 0, want: G.evWant(S, p) * (.75 + R() * .45), own: s.need.filter(x => x.ok).length / s.need.length, gen: s.need.some(x => x.id === 'power' && !x.ok) ? 1 : 0, wet: 0, join: 0 }); line(S); return true; };
G.evCancel = (S, p, late) => { if (!p) return 0; const back = Math.round(p.up * (late ? .4 : .6)); G.earn(S, back); off(S, p); S.log.push({ d: S.day, t: `${G.EVENTS[p.k].n} was called off. ${plural(p.sold, 'ticket')} refunded.` }); return back; };
G.evMove = (S, p) => { if (!p || p.run) return; p.on = Math.max(p.on, S.day) + 1; while (S.ev.list.some(q => q !== p && q.on === p.on)) p.on++; line(S); p.want = Math.max(0, p.want * .92); p.sold = Math.floor(p.sold * .92); p.moved = 1; };
const at = (S, h, p) => !!p && p.on === S.day && h >= G.EVENTS[p.k].h[0] && h < G.EVENTS[p.k].h[1];
/* what is going on right now at this kind of building: { k, n } or null */
G.evNow = (S, t) => { const p = G.evToday(S); if (!p || !at(S, S.hour, p) || (!p.run && (S.wx.storm || (S.storm && S.storm.d <= 0)))) return null; const E = G.EVENTS[p.k]; if (!E.at.includes(t) && !(p.k === 'fest' && t === 'shala') && t !== 'welcome') return null; if (!E.all && t !== 'welcome' && E.at.find(x => first(S, x)) !== t) return null; return { k: p.k, n: t === 'welcome' ? Math.min(3, p.sold) : E.all ? Math.ceil(p.sold / 3) : p.sold, wet: p.wet }; };

/* food for guests: your pantry first, the shop for the rest */
const feed = (S, n, own) => { let need = n * .5, got = 0; const g = {}, l = Object.keys(S.inv).filter(k => S.inv[k] > .5 && G.ITEMS[k] && G.ITEMS[k].kcal && !G.ITEMS[k].pack && G.groupOf(k) && !['rice', 'beans', 'corn'].includes(k)), kg = k => ({ egg: .055, coconut: .4 }[k] || 1), tot = l.reduce((s, k) => s + S.inv[k] * kg(k), 0); for (const k of l) { const t = Math.min(S.inv[k] * own, need * S.inv[k] / Math.max(tot, .01)); if (t <= 0) continue; G.add(S, k, -t); got += t * kg(k); g[G.groupOf(k)] = 1; } G.add(S, 'scraps', n * .18); return { f: clamp(got / need), v: Object.keys(g).length / 4 }; };
/* the farm stand: packed goods and honey, at full price */
const stand = (S, n) => { let left = n * .4, m = 0; const l = {}; for (const k of ['choco', 'roast', 'honey', 'sauce', 'chips', 'yogurt', 'salad', 'eggbox', 'bagsp', 'smoked', 'flour', 'oil']) { const I = G.ITEMS[k]; if (!I || left < 1 || !(S.inv[k] >= 1)) continue; const q = Math.floor(Math.min(S.inv[k], left, n * .15 + 1)); if (q < 1) continue; G.add(S, k, -q); left -= q; m += q * (I.retail || I.coop || I.farm) * P(S); l[k] = q; } return { m, l }; };
G.evFoodReady = S => { let kg = 0; for (const k in S.inv) if (S.inv[k] > .5 && G.ITEMS[k] && G.ITEMS[k].kcal && !G.ITEMS[k].pack && G.groupOf(k) && !['rice', 'beans', 'corn'].includes(k)) kg += S.inv[k] * ({ egg: .055, coconut: .4 }[k] || 1); return kg; };

const LINES = { good: ['“I came for one hour and I helped with the dishes.”', '“I put my phone away and forgot where.”', '“Nobody asked what I do for work until dessert.”', '“My mother danced. My mother does not dance.”', '“I know four of my neighbours now.”'], ok: ['“Lovely people. A bit of a queue.”', '“A good start. I would come again when it is drier.”', '“The view did a lot of the work.”'], bad: ['“I think they were not ready for us.”', '“Sweet idea. I was hungry and my feet were wet.”', '“Too many people for that floor.”'] };
function settle(S, p) { const E = G.EVENTS[p.k], e = S.ev, c = P(S), open = !roofed(S, p.k), rain = p.wet && open, n = Math.max(0, Math.round(p.sold * (rain ? .8 : .97))), cap = G.evCap(S, p.k) || p.qty, r = { k: p.k, n, sold: p.sold, d: S.day, on: p.on, why: [] };
  const plus = (v, t) => { r.q += v; if (t) r.why.push([v > 0 ? 1 : 0, t]); }; r.q = 54 + p.own * 14 + (R() - .5) * 8;
  r.tix = Math.round(p.sold * p.price * (p.fair ? .8 : 1)); let cost = n * (E.per ? E.per * .35 : 1) * c; if (E.food) { const f = feed(S, n, has(S, 'table') && S.b.some(b => b.t === 'table' && b.ups.cold) ? .9 : .6), cook = G.helps(S, 'cook'); r.food = f.f; cost += n * (E.per ? 8 : 6) * (1 - f.f * .85) * (cook ? .7 : 1) * c; plus(12 * f.f * (.4 + .6 * f.v) + (cook ? 5 : 0), f.f > .5 ? 'They ate what grew here' : ''); if (f.f < .3) plus(-6, 'Most of the food came from a shop'); }
  if (rain) { r.back = Math.round((p.sold - n) * p.price * .5); r.tix -= r.back; plus(-14, 'It rained and there was no roof'); }
  if (G.helps(S, E.role)) plus(6, 'Your guest led it with heart'); if (p.join) plus(7, 'You were there, not only working'); if (p.gen) plus(-5, 'The generator growled all evening'); if (p.k === 'calm' && S.b.some(b => b.ups && b.ups.bowls)) plus(4, 'The bowls opened and closed the silence');
  if (n > cap * .95 && n > 8) plus(-5, 'It was a tight fit'); else if (n < 5) plus(-3, 'Very few came, and that is a quiet kind of nice'); plus((G.life(S) - 40) / 9, G.life(S) > 60 ? 'Birds, flowers and shade everywhere' : ''); const dear = p.price / G.evRef(S, p.k); if (dear > 1.25) plus(-(dear - 1.25) * 22, 'Some felt it was expensive'); if (dear < .7) plus(4, 'Everyone could afford it'); if (S.b.some(b => b.t === 'toilet')) plus(2); if (first(S, 'welcome')) plus(3, 'Somebody greeted them at the gate');
  let tr = 1 + (p.fair ? 1.5 : 0); if (E.amp && S.trust < 15) { plus(-6, 'A neighbour came to complain about the noise'); tr -= 7; } r.q = Math.round(clamp(r.q, 5, 99));
  const s = stand(S, n); r.stand = Math.round(s.m); r.stood = s.l; r.cost = Math.round(cost); r.up = p.up; G.earn(S, r.tix + r.stand); G.pay(S, r.cost); S.f.sold += r.stand;
  r.net = r.tix + r.stand - r.cost - r.up; const was = e.rep; e.rep = clamp(e.rep + clamp((r.q - 45) / 100 * 13 * Math.sqrt(Math.max(1, n) / 18), -6, 12) * (1 - e.rep / 135), 0, 100); r.rep = Math.round(e.rep) - Math.round(was); S.trust = clamp((S.trust || 0) + tr, 0, 100); r.trust = tr; if (e.wish === p.k) { e.wish = null; r.trust += 2; S.trust = clamp(S.trust + 2, 0, 100); }
  r.line = (l => l[R() * l.length | 0])(LINES[r.q >= 66 ? 'good' : r.q >= 48 ? 'ok' : 'bad']); S.need.rest = Math.max(8, S.need.rest - (p.k === 'fest' ? 30 : E.amp ? 14 : 7)); G.xp(S, 'trade', 10 + n * .4);
  e.n++; e.sold += n; e.by[p.k] = (e.by[p.k] || 0) + 1; e.last[p.k] = S.day; e.lastAny = S.day; e.past.unshift({ k: r.k, d: r.d, n: r.n, net: r.net, q: r.q, line: r.line }); e.past.length = Math.min(e.past.length, 16); e.show = r; off(S, p); S.log.push({ d: S.day, t: `${E.n}: ${plural(n, 'guest')}, ${r.net >= 0 ? '$' + r.net + ' kept' : '$' + -r.net + ' lost'}. ${r.line}` }); say(S, `${E.n} is over: ${plural(n, 'guest')} and ${r.net >= 0 ? `$${r.net} for the farm` : `a loss of $${-r.net}`}.`, r.net >= 0 ? 'good' : 'info');
  if (p.again) { const q = { k: p.k, lead: Math.max(p.again, G.evLead(p.k)), price: p.price, promo: p.promo, fair: p.fair, qty: Math.min(p.qty, G.evCap(S, p.k)), again: p.again }; for (let i = 0; i < 3 && !G.evFree(S, S.day + q.lead); i++) q.lead++; if (S.money > G.evSum(S, q).up * 1.5) G.evBook(S, q); } }
/* called once for every hour of the day, before the clock moves */
G.evHour = (S, h) => { if (!S.ev || !S.ev.list.length) return; const p = G.evToday(S); if (!p) { const o = S.ev.list[0]; if (o.on < S.day) { o.run = 0; G.evMove(S, o); } return; } const E = G.EVENTS[p.k]; if (h < E.h[0] || h >= E.h[1]) return;
  if (!p.run) { if (!G.evPlace(S, p.k)) { const hurt = S.b.some(b => b.dmg && E.at.includes(b.t)) && (p.late = (p.late || 0) + 1) < 4; if (hurt) { G.evMove(S, p); say(S, `${E.n} moved to next week: repair the storm damage first.`, 'bad'); } else { G.evCancel(S, p, 1); say(S, `${E.n} had to be called off: the place is not ready. All tickets refunded.`, 'info'); } return; } if (S.wx.storm || (S.storm && S.storm.d <= 0)) { G.evMove(S, p); say(S, `Storm: ${E.n.toLowerCase()} moved to next week. Most people kept their tickets.`, 'info'); return; } p.run = 1; }
  if (S.wx.rain > 1.2) p.wet++; if (h === E.h[1] - 1) settle(S, p); };

/* ---------- guests ---------- */
const ask = S => { const e = S.ev, roles = Object.keys(G.ROLES).filter(r => !G.helps(S, r) && !e.asks.some(a => a.role === r)), pick = l => l[R() * l.length | 0]; return { id: e.id++, n: pick(NAMES), from: pick(FROM), role: pick(roles.length ? roles : Object.keys(G.ROLES)), w: pick([1, 1, 4, 4, 12]), t: pick(HOPES), till: S.day + 3, two: R() < .25 ? 1 : 0 }; };
G.fitOf = (S, b) => clamp(.62 + G.comfort(S, b) * .3 + S.trust / 700, 0, .97);
/* the first week is always a trial: if it does not feel right, they get every cent back */
G.invite = (S, id, trial) => { const a = S.ev.asks.find(x => x.id === id), b = cabins(S).find(b => !b.guest); if (!a || !b) return null; S.ev.asks = S.ev.asks.filter(x => x !== a); b.guest = { n: a.n, from: a.from, role: a.role, w: a.w, left: a.w, two: a.two, rate: Math.round(S.ev.rate * (a.role === 'remote' ? 1.15 : 1) * (a.w === 12 ? .85 : a.w === 4 ? .93 : 1)), wk: 0, fit: R() < G.fitOf(S, b) + (trial ? .06 : 0) ? 1 : 0, paid: 0 }; S.ev.met++; S.trust = clamp(S.trust + 1, 0, 100); return b; };
G.decline = (S, id) => { S.ev.asks = S.ev.asks.filter(x => x.id !== id); };
G.evDay = S => { const e = S.ev; if (!e) return; const c = P(S);
  for (const p of e.list) if (p.on >= S.day) { const r = p.on - S.day, w = Math.min(p.qty, p.want); p.sold = r <= 0 ? Math.round(w) : Math.min(p.qty, Math.max(p.sold, Math.round(p.sold + (w - p.sold) / (r + 1) * (.7 + R() * .6)))); if (r === 0) say(S, `${G.EVENTS[p.k].n} is today at ${G.EVENTS[p.k].h[0]}:00. ${plural(p.sold, 'ticket')} sold.`, 'good'); else if (S.storm && r <= 2) say(S, `A storm may hit on the day of your ${G.EVENTS[p.k].n.toLowerCase()}. You can move it a week.`, 'info'); }
  for (const b of cabins(S)) { const q = b.guest; if (!q) continue; q.wk++; G.earn(S, q.rate); G.pay(S, 34 * c * (q.two ? 1.5 : 1) * (has(S, 'table') ? .8 : 1)); q.paid += q.rate; G.add(S, 'scraps', 1.5);
    if (q.wk === 1 && !q.fit) { G.pay(S, q.rate); b.guest = null; e.bye = e.bye || []; say(S, `${q.n} left after the first week. It was not the right place, and you gave back every dollar, as promised.`, 'info'); S.log.push({ d: S.day, t: `${q.n} from ${q.from} tried a week. Not a match. Refunded, with a hug.` }); continue; }
    if (--q.left <= 0) { b.guest = null; e.mem++; e.rep = clamp(e.rep + 1.5 * (1 - e.rep / 135), 0, 100); S.trust = clamp(S.trust + 1.5, 0, 100); say(S, `${q.n} went home after ${G.STAYS[q.w]}, and left a book and a promise to come back.`, 'good'); S.log.push({ d: S.day, t: `${q.n}, ${G.ROLES[q.role].n} from ${q.from}, stayed ${G.STAYS[q.w]}. A friend of the farm now.` }); } }
  e.asks = e.asks.filter(a => a.till >= S.day); const free = cabins(S).filter(b => !b.guest); if (free.length && e.asks.length < 3) { const b = free[0], x = (.34 + e.rep / 160 + e.mem * .01) * Math.exp(-1.5 * (e.rate / G.rateRef(S, b) - 1)); if (e.met === 0 || R() < x) { const a = ask(S); e.asks.push(a); if (e.asks.length === 1) say(S, `${a.n}, ${G.ROLES[a.role].n} from ${a.from}, asks to stay ${G.STAYS[a.w]}. Look in the notebook under Community.`, 'info'); if (S.auto.guests && G.invite(S, a.id, 1)) say(S, `${a.n} has moved into the guest cabin.`, 'good'); } }
  if (!e.wish && e.mem >= 2 && S.day % 6 === 0) { const l = Object.keys(G.EVENTS).filter(k => k !== 'fest' && G.evPlace(S, k)); if (l.length) e.wish = l[R() * l.length | 0]; } };
/* hours that hosting takes out of a week of chores, and what a grower gives back */
G.evHours = S => { const p = G.evToday(S); return (p ? p.k === 'fest' ? 24 : 7 : 0) - (G.helps(S, 'grow') ? 6 : 0) + G.guests(S).length; };
const pace = G.pace; G.pace = (S, k) => pace(S, k) * (k === 'build' && G.helps(S, 'build') ? 1.17 : 1);
const daily = G.daily; G.daily = S => { daily(S); G.evDay(S); };

/* ---------- links on the building sheets ---------- */
const links = G.links; G.links = (S, b) => { const h = t => has(S, t), lk = (n, to, ok, need) => ({ n, to, ok: !!ok, need }), T = {
  shala: [[['Drinking water', 'filter and tank', h('filter'), 'Build a water filter'], ['Toilets', '1 for 30 people', h('toilet'), 'Build a composting toilet']], [['Rest and good company', 'the valley', 1], ['Ticket money', 'the farm', S.ev.n]]],
  dance: [[['Power for the music', `${S.pow.cap.toFixed(1)} kWh battery`, S.pow.cap >= 2.5, 'Add a battery'], ['Drinking water', 'filter and tank', h('filter'), 'Build a water filter'], ['Toilets', '1 for 30 people', h('toilet'), 'Build a composting toilet']], [['Ticket money', 'the farm', S.ev.n], ['Buyers for your packed goods', 'farm stand', h('pantry'), 'Build a pantry room']]],
  firepit: [[['Firewood', 'pruned branches', 1]], [['Evenings that end well', 'every guest', S.ev.n]]],
  table: [[['Fresh food', `${Math.round(G.evFoodReady(S))} kg in the pantry`, G.evFoodReady(S) > 5, 'Harvest something'], ['Honey, sauce, chocolate', 'farm stand', h('pantry'), 'Build a pantry room']], [['Kitchen scraps', 'compost and hens', h('compost') || h('coop'), 'Build a compost bin'], ['Dinners', 'guests and neighbours', 1]]],
  welcome: [[['Visitors', 'your events', S.ev.n, 'Plan an event']], [['A calm arrival', 'better events', 1]]],
  cabin: [[['Power', 'lights and internet', b.ups && b.ups.lights, 'Fit lights'], ['Dinner', 'the long table', h('table'), 'Build a long table']], [['A weekly income', 'the farm', b.guest], ['Skilled hands', b.guest ? G.ROLES[b.guest.role].does : '', b.guest], ['Kitchen scraps', 'compost', h('compost'), 'Build a compost bin']]] }[b.t];
  return T ? { gets: T[0].map(a => lk(...a)), gives: T[1].map(a => lk(...a)) } : links(S, b); };

/* ---------- the path, the level, books and keepsakes ---------- */
Object.assign(G.BOOKS, {
  parker: { t:'The Art of Gathering', a:'Priya Parker', y:2018, st:9, c:'#b2486a', idea:'A gathering needs a purpose, not only a category. Decide why you are meeting, protect your guests from each other’s phones and speeches, and open and close it properly.', game:'Your event places take 15% less work.', home:'Before your next dinner, finish this sentence: we are meeting because…', fast:['shala','dance','firepit','table'], u:'https://en.wikipedia.org/wiki/Priya_Parker' },
  christian: { t:'Creating a Life Together', a:'Diana Leafe Christian', y:2003, st:9, c:'#4a7a6a', idea:'Most new communities fail for the same few reasons: no shared purpose, no written agreements, no clear way in and no clear way out. Write those down while everybody is still friends.', game:'Guest cabins and the welcome gate take 15% less work.', home:'Write down one agreement your household has never said aloud.', fast:['cabin','welcome'], u:'https://en.wikipedia.org/wiki/Diana_Leafe_Christian' } });
G.STAGES.push('Community');
const step = (id, n, why, bk, b, done, at, o) => G.PATH.push({ id, st: 9, n, why: () => why, bk, ...(b ? { b: () => b } : {}), at: () => at, done: done || (S => has(S, b)), ...o });
const ev = S => S.ev || blank(), soon = (S, k) => { const p = ev(S).list.find(x => !k || x.k === k); return p ? `${G.EVENTS[p.k].n} is ${p.on <= S.day ? 'today' : 'in ' + plural(p.on - S.day, 'week')}. ${plural(p.sold, 'ticket')} sold.` : ''; };
step('shala', 'Build a yoga and meditation platform', 'You have enough. Now make room for people. A floor and a roof are all it takes to begin.', 'parker', 'shala');
step('host', 'Host your first event', 'Start with a morning meditation. It costs almost nothing, and you will learn what is missing.', 'parker', undefined, S => ev(S).n >= 1, 'shala', { need: S => has(S, 'shala'), now: S => soon(S) || 'Open the notebook, page Community, and choose one.', go: 1 });
step('table', 'Build a long table', 'Strangers become neighbours somewhere between the soup and the fruit.', 'parker', 'table');
step('cabin', 'Build a guest cabin', 'Some people should stay longer than an evening: a week, a month, a season.', 'christian', 'cabin');
step('guest', 'Welcome your first guest', 'Meet them at the gate, show them the farm, introduce them to two people. Then leave them in peace.', 'christian', undefined, S => ev(S).met >= 1, 'cabin', { need: S => has(S, 'cabin'), now: S => ev(S).asks.length ? `${S.ev.asks[0].n} would like to come. Open Community in the notebook.` : 'Requests arrive each week. Look in the notebook under Community.', go: 1 });
step('floor', 'Build a dance floor', 'Bare feet, good sound, no talking, no alcohol. It looks strange until you try it.', 'parker', 'dance');
step('fire', 'Lay a fire circle', 'Every good day ends here.', 'parker', 'firepit');
step('evdance', 'Hold an ecstatic dance', 'It needs music, power, water, toilets and neighbours who said yes.', 'parker', undefined, S => !!ev(S).by.dance, 'dance', { need: S => has(S, 'dance'), now: S => soon(S, 'dance') || 'Plan it on the Community page.', go: 1 });
step('fest', 'Hold a harvest festival', 'A whole day, from breakfast to the fire at night. Everything you built has a job in it.', 'parker', undefined, S => !!ev(S).by.fest, 'dance', { need: S => has(S, 'dance') && has(S, 'table') && has(S, 'firepit'), now: S => soon(S, 'fest') || 'Plan it on the Community page, six weeks ahead or more.', go: 1 });
G.LEVELS.push({ n:'A village where nobody is a stranger', d:'The farm can feed you. Now let it feed a community: evenings, guests, a festival.', goals:[
  ['Host four different kinds of event', S => Object.keys(ev(S).by).length >= 4], ['Welcome three people to stay', S => ev(S).met >= 3], ['Sell 100 tickets in total', S => ev(S).sold >= 100], ['Hold a harvest festival', S => !!ev(S).by.fest] ],
  r:1500, rt:'The valley votes to do it every year, and puts in' });
G.FEATS.splice(G.FEATS.length - 1, 0, ['ev1','Open gate','Host your first event', S => ev(S).n >= 1], ['quiet','Forty minutes of nothing','Host three meditations', S => ev(S).by.calm >= 3], ['barefoot','Barefoot','Hold an ecstatic dance', S => ev(S).by.dance >= 1], ['fest','From breakfast to the fire','Hold a harvest festival', S => ev(S).by.fest >= 1], ['guest5','Nobody is a stranger','Welcome five people to stay', S => ev(S).met >= 5], ['tix','Sold out','Sell 500 tickets', S => ev(S).sold >= 500]);
G.FEATS[G.FEATS.length - 1][2] = 'Finish every level';
G.LETTERS.splice(10, 0, ['Who is it for', 'So you have more than enough. My father had a floor like that behind the house, only boards on stones. On Saturdays he swept it, and people came. No one was ever invited. It was swept, so they knew. Sweep a floor, my child.']);
})();
