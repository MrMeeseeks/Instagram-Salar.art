{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('toneform.' + k)) ?? d; } catch { return d; } }, save = (k, v) => { try { localStorage.setItem('toneform.' + k, JSON.stringify(v)); } catch {} };
const icon = d => `<svg class="i" aria-hidden="true">${d}</svg>`;

/* ---------- Content: edit organs, notes, taglines and affirmations here ---------- */
// notes: five note+octave names, the leading one first. ck: chakras to light up.
const ORGANS = [
  { id: 'liver', name: 'Liver', el: 'Wood', solid: 'Dodecahedron', ch: 'LV', rgb: [196, 62, 48], a: '#1f6b46', pts: [['LV-14', .055, .31], ['LV-8', .036, .68], ['LV-3', .043, .95]], aff: ['I AM at ease with letting go', 'I AM giving my body a quiet hour', 'I AM soft where I was tight', 'I AM growing at my own pace'],
    tr: [['B4 C5 C#5 D5 F6', 'Five close tones, like light through leaves.', ['Sacral', 'Solar plexus']], ['B4 E5 F5 G5 A5', 'A wider, brighter spread to breathe into.', ['Root', 'Solar plexus']], ['B3 F#4 B4 D5 E5', 'Low and settled, for the end of the day.', ['Solar plexus', 'Heart']]] },
  { id: 'heart', name: 'Heart', el: 'Fire', solid: 'Tetrahedron', ch: 'HT', rgb: [205, 44, 62], a: '#a3263f', pts: [['HT-1', .092, .232], ['HT-3', .13, .37], ['HT-7', .16, .49]], aff: ['I AM open and I AM steady', 'I AM warm company to myself', 'I AM listening before I answer', 'I AM lit from the inside'],
    tr: [['F4 A4 C5 E5 F5', 'A warm chord that opens slowly.', ['Heart']], ['F4 C5 D5 G5 A5', 'Bright on top, calm underneath.', ['Heart', 'Throat']], ['F3 C4 F4 G4 A4', 'Slow embers for late evening.', ['Heart', 'Root']]] },
  { id: 'stomach', name: 'Stomach', el: 'Earth', solid: 'Cube', ch: 'ST', rgb: [222, 128, 104], a: '#9a6418', pts: [['ST-25', .03, .4], ['ST-36', .069, .74], ['ST-41', .058, .9]], aff: ['I AM taking in only what I need', 'I AM grounded and unhurried', 'I AM full of enough', 'I AM home in this body'],
    tr: [['E4 G4 B4 D5 E5', 'Round, even tones close to the ground.', ['Solar plexus']], ['E4 A4 B4 E5 F#5', 'Open fifths with room between them.', ['Sacral', 'Solar plexus']], ['E3 B3 E4 G4 A4', 'Deep and plain, like warm stone.', ['Root']]] },
  { id: 'lungs', name: 'Lungs', el: 'Metal', solid: 'Octahedron', ch: 'LU', rgb: [226, 140, 150], a: '#5a6d8f', pts: [['LU-1', .075, .2], ['LU-5', .126, .315], ['LU-9', .152, .47]], aff: ['I AM making room for one more breath', 'I AM clear as cold air', 'I AM letting this one go', 'I AM light on the exhale'],
    tr: [['A4 C5 E5 G5 A5', 'Clear, high air.', ['Throat', 'Heart']], ['A4 B4 E5 F#5 A5', 'Thin silver lines that cross and part.', ['Throat']], ['A3 E4 A4 B4 C5', 'A long, low exhale.', ['Heart', 'Crown']]] },
  { id: 'kidneys', name: 'Kidneys', el: 'Water', solid: 'Icosahedron', ch: 'KI', rgb: [158, 50, 52], a: '#1d4fa8', pts: [['KI-27', .03, .185], ['KI-10', .034, .67], ['KI-3', .036, .92]], aff: ['I AM still water', 'I AM rested all the way down', 'I AM patient and I AM deep', 'I AM safe to slow down'],
    tr: [['D4 F4 A4 C5 D5', 'Dark water with a little light on it.', ['Root', 'Sacral']], ['D4 G4 A4 D5 E5', 'A slow current moving outward.', ['Sacral']], ['D3 A3 D4 E4 F4', 'The deepest set. Best in the dark.', ['Root', 'Crown']]] },
];
const hz = s => { const n = s.slice(0, -1), o = +s.slice(-1); return 440 * 2 ** ((NOTES.indexOf(n) - 9) / 12 + o - 4); };
const TRACKS = ORGANS.flatMap(o => o.tr.map(([n, tag, ck], v) => { const l = n.split(' '); return { id: o.id + v, o, v, tag, ck, title: `${o.name} ${'ABC'[v]}`, notes: l.map(x => x.slice(0, -1)), hz: l.map(hz) }; }));
const byId = id => TRACKS.find(t => t.id === id), LEN = 600;

/* ---------- State ---------- */
let saved = load('saved', []).filter(byId), list = { name: 'Liver flow', ids: ['liver0', 'liver1', 'liver2'] }, idx = 0, pos = 0, playing = false, loop = false, night = false, sleepAt = 0, view = 'Forming', map = 'Chakras', phones = false;
let vol = load('vol', 60), beat = load('beat', 10);
const S = { solo: -1, level: (i, t) => .5 + .5 * Math.sin(t * (.35 + i * .07) + i * 1.7) }, cur = () => byId(list.ids[idx]);

/* ---------- Sound: five tones, a left and a right oscillator each ---------- */
let ac, master, volts = [];
const now = () => performance.now() / 1000;
function voices() {
  volts.forEach(v => { v.g.gain.setTargetAtTime(0, ac.currentTime, .25); v.o.forEach(o => o.stop(ac.currentTime + 2)); });
  volts = cur().hz.map((f, i) => { const g = ac.createGain(), m = ac.createChannelMerger(2); g.gain.value = 0; m.connect(g).connect(master); return { g, f, o: [0, 1].map(s => { const o = ac.createOscillator(); o.frequency.value = f + (s && phones ? beat : 0); o.connect(m, 0, s); o.start(); return o; }) }; });
}
function mix() { if (!ac) return; const t = now(); volts.forEach((v, i) => v.g.gain.setTargetAtTime((S.solo < 0 || S.solo === i) ? .2 * Math.min(1, 380 / v.f) * (.45 + .55 * S.level(i, t)) * (S.solo < 0 ? 1 : 1.8) : 0, ac.currentTime, .25)); master.gain.setTargetAtTime(playing ? (vol / 100) ** 1.6 : 0, ac.currentTime, .2); }
function retune() { volts.forEach(v => v.o[1].frequency.setTargetAtTime(v.f + (phones ? beat : 0), ac.currentTime, .1)); }
function setPlay(p) {
  playing = p;
  if (p) { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; const c = ac.createDynamicsCompressor(); master.connect(c).connect(ac.destination); } ac.resume(); voices(); }
  mix(); if (!p && ac) setTimeout(() => { if (!playing) ac.suspend(); }, 900); paintPlay();
}
function go(i, keep) { const n = list.ids.length; idx = (i + n) % n; pos = 0; S.solo = -1; if (playing) voices(); mix(); paint(); if (!keep) seqT0 = now(); }
let last = now();
setInterval(() => {
  const t = now(), d = t - last; last = t; if (!playing) return; pos += d; mix();
  if (sleepAt && t > sleepAt) { sleepAt = 0; $('slp').value = '0'; setPlay(false); }
  if (pos >= LEN) { if (loop) pos = 0; else if (idx === list.ids.length - 1 && !night) { pos = 0; setPlay(false); } else go(idx + 1); }
  paintSeek();
}, 400);

/* ---------- Screen ---------- */
const VIEWS = { Forming: 0, Chladni: chladni, Sphere: sphere, Ripple: ripple, Energy: energy, 'Under the skin': skin };
const VCAP = { Chladni: ['Chladni', 'Sand gathers where a vibrating plate stays still. The pattern follows the leading note.'], Sphere: ['Sphere', 'Each ring is one of the five tones. Pick a tone below to hear it alone.'], Ripple: ['Ripple', 'Each note sends out its own rings, coloured by its place on the note wheel.'], Energy: ['Energy', 'The organ as light, with its main parts labelled.'], 'Under the skin': ['Under the skin', 'From the surface down to the deep fascia.'] };
const MAPS = { Chakras: chakras, Geometry: 0, Meridian: meridian, Feet: limb('Feet'), Hands: limb('Hands') };
const long = sequence(10), short = sequence(4); let seqT0 = now() - 14, afN = 0, stage = -1;
const chips = (el, o, c, f) => { el.innerHTML = Object.keys(o).map(k => `<button aria-pressed="${k === c}">${k}</button>`).join(''); [...el.children].forEach(b => b.onclick = () => f(b.textContent)); };
const fmt = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function paintSeek() { $('t0').textContent = fmt(pos); if (document.activeElement !== $('sk') || playing) $('sk').value = pos; }
function paintPlay() { $('pp').innerHTML = icon(playing ? '<path d="M7 4v14M15 4v14" stroke-width="4"/>' : '<path d="M6 3l13 8-13 8z" fill="currentColor"/>'); $('pp').setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
const press = (i, v) => $(i).setAttribute('aria-pressed', v);
function paintAff() { const o = cur().o, s = o.aff[afN % o.aff.length]; $('aff').textContent = $('ov').textContent = s; }
function paintTones() { const T = cur(); $('tones').innerHTML = T.hz.map((f, i) => `<button style="--c:${hsl(noteHue(T.notes[i]))}" aria-pressed="${S.solo === i}" aria-label="Tone ${i + 1}, ${T.notes[i]}, ${Math.round(f)} hertz. Solo">${T.notes[i]}<b>${Math.round(f)}</b>Hz<i></i></button>`).join(''); [...$('tones').children].forEach((b, i) => b.onclick = () => { S.solo = S.solo === i ? -1 : i; mix(); paintTones(); $('tones').children[i].focus(); once(); }); }
function mapCap() {
  const T = cur(), o = T.o, M = LIMB[map]?.p[o.ch], names = { LV: 'Liver', HT: 'Heart', ST: 'Stomach', LU: 'Lung', KI: 'Kidney' };
  $('mc').textContent = map === 'Chakras' ? `Lit for this track: ${T.ck.join(' and ')}.` : map === 'Geometry' ? 'From sand pattern to solid, on a loop.' : map === 'Meridian' ? `${names[o.ch]} meridian, highlighted among the twelve main channels.` : M ? `${names[o.ch]} meridian points on the ${map.toLowerCase()}: ${M.pts.map(p => p[0]).join(', ')}.` : `The ${names[o.ch].toLowerCase()} meridian does not reach the ${map.toLowerCase()}. Try ${map === 'Feet' ? 'Hands' : 'Feet'}.`;
}
function paint() {
  const T = cur(); $('pl').textContent = `${list.name} · Track ${idx + 1} of ${list.ids.length}`; $('tt').textContent = T.title; $('tg').textContent = T.tag; $('on').textContent = T.o.name; $('vn').textContent = view;
  $('ck').textContent = T.ck.join(' and ') + (T.ck.length > 1 ? ' chakras' : ' chakra'); $('bt').textContent = phones ? `${beat} Hz between ears` : 'Same pitch in both ears';
  chips($('views'), VIEWS, view, v => { view = v; stage = -1; if (v === 'Forming') seqT0 = now(); paint(); $('views').querySelector('[aria-pressed=true]').focus(); }); chips($('maps'), MAPS, map, v => { map = v; paint(); $('maps').querySelector('[aria-pressed=true]').focus(); });
  $('steps').hidden = view !== 'Forming'; stage = -1;
  if (view !== 'Forming') { cap(VCAP[view]); $('b1').textContent = $('b2').textContent = ''; } document.querySelector('.badge').hidden = view !== 'Forming';
  paintAff(); paintTones(); mapCap(); paintSeek(); once();
}
const cap = ([a, b]) => { $('cap').innerHTML = `<b>${esc(a)}.</b> ${esc(b)}`; };
$('steps').innerHTML = STAGES.map(s => `<button aria-label="Go to ${esc(s[3](TRACKS[0])[0])}"><i></i></button>`).join('');
[...$('steps').children].forEach((b, i) => b.onclick = () => { seqT0 = now() - long.start(i) - (still ? STAGES[i][0] * .8 : 0); once(); });

const row = (t, f) => `<div class="row"><button data-p="${t.id}">${t.title}<small>${t.notes.join('  ')}</small></button><button class="sv" data-s="${t.id}" aria-label="Save ${t.title}" aria-pressed="${saved.includes(t.id)}">${icon('<path d="M11 19C-3 10 5 0 11 6c6-6 14 4 0 13z"/>')}</button></div>`;
function lists() {
  $('fl').innerHTML = ORGANS.map(o => `<div class="org" style="--a:${o.a}"><h2>${o.name}</h2><p>${o.el} element, ${o.solid.toLowerCase()}</p>${TRACKS.filter(t => t.o === o).map(row).join('')}</div>`).join('');
  const L = [...ORGANS.map(o => ({ n: `${o.name} flow`, a: o.a, d: `Three ${o.el.toLowerCase()} tracks, 30 minutes`, ids: TRACKS.filter(t => t.o === o).map(t => t.id) })), { n: 'Five elements', a: '#5b2f94', d: 'One track per element, 50 minutes', ids: ORGANS.map(o => o.id + 0) }, { n: 'Night set', a: '#123a5e', d: 'The five lowest tracks, 50 minutes', ids: ORGANS.map(o => o.id + 2) }];
  $('ll').innerHTML = `<div class="org" style="--a:#8a1f52"><h2>Saved</h2><p>${saved.length ? `${saved.length} saved` : 'Tap the heart on any track to keep it here.'}</p>${saved.map(i => row(byId(i))).join('')}${saved.length ? '<button class="big" data-l="saved">Play saved</button>' : ''}</div>` + L.map((l, i) => `<div class="org" style="--a:${l.a}"><h2>${l.n}</h2><p>${l.d}</p><button class="big" data-l="${i}">Play</button></div>`).join('');
  document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const i = b.dataset.s, sec = b.closest('section').id; saved = saved.includes(i) ? saved.filter(x => x !== i) : [...saved, i]; save('saved', saved); lists(); $(sec).querySelector(`[data-s="${i}"]`)?.focus(); });
  const start = (l, i) => { list = l; pos = 0; go(i); setPlay(true); location.hash = 'home'; };
  document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const o = byId(b.dataset.p).o; start({ name: `${o.name} flow`, ids: TRACKS.filter(t => t.o === o).map(t => t.id) }, byId(b.dataset.p).v); });
  document.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const l = L[b.dataset.l]; start(l ? { name: l.n, ids: l.ids } : { name: 'Saved', ids: [...saved] }, 0); });
}
const PAGES = { home: ['Home', '<path d="M3 10l8-7 8 7v9h-5v-6H8v6H3z"/>'], frequencies: ['Frequencies', '<path d="M3 3h6v6H3zM13 3h6v6h-6zM3 13h6v6H3zM13 13h6v6h-6z"/>'], playlists: ['Playlists', '<path d="M3 5h8M3 10h6M12 16V4l7 2"/><circle cx="9.5" cy="16" r="2.5"/>'], menu: ['Menu', '<path d="M3 5h16M3 11h16M3 17h16"/>'] };
$('nav').innerHTML = Object.entries(PAGES).map(([k, [n, d]]) => `<a href="#${k}">${icon(d)}${n}</a>`).join('');
function route() { const p = PAGES[location.hash.slice(1)] ? location.hash.slice(1) : 'home'; Object.keys(PAGES).forEach((k, i) => { $(k).hidden = k !== p; $('nav').children[i].toggleAttribute('aria-current', k === p); }); scrollTo(0, 0); lists(); once(); }
addEventListener('hashchange', route);

$('pp').onclick = () => setPlay(!playing); $('pv').onclick = () => pos > 5 ? go(idx) : go(idx - 1); $('nx').onclick = () => go(idx + 1);
$('sk').oninput = e => { pos = +e.target.value; paintSeek(); };
$('lp').onclick = () => press('lp', loop = !loop); $('nt').onclick = () => press('nt', night = !night);
$('hp').onclick = () => { press('hp', phones = !phones); retune(); paint(); };
$('oa').onclick = () => { $('ov').hidden = !$('ov').hidden; press('oa', !$('ov').hidden); };
const full = f => { $('st').classList.toggle('full', f); document.body.style.overflow = f ? 'hidden' : ''; (f ? $('cl') : $('fs')).focus(); once(); };
$('fs').onclick = () => full(true); $('cl').onclick = () => full(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && $('st').classList.contains('full')) full(false); if (e.key === ' ' && e.target === document.body) { e.preventDefault(); setPlay(!playing); } });
$('vol').value = vol; $('vol').oninput = e => { save('vol', vol = +e.target.value); mix(); };
$('beat').value = beat; $('beat').onchange = e => { save('beat', beat = +e.target.value); retune(); paint(); };
$('slp').onchange = e => { sleepAt = +e.target.value ? now() + e.target.value * 60 : 0; };

/* ---------- Drawing loop: only canvases on screen, at most 40 frames a second ---------- */
const mq = matchMedia('(prefers-reduced-motion: reduce)'); let still = mq.matches, dirty = true, prev = 0; mq.onchange = () => { still = mq.matches; once(); };
function once() { dirty = true; }
const seen = new Map(), io = new IntersectionObserver(es => es.forEach(e => { seen.set(e.target, e.isIntersecting); once(); })); [$('c1'), $('c2')].forEach(c => io.observe(c));
const ro = new ResizeObserver(once); [$('c1'), $('c2')].forEach(c => ro.observe(c));
function size(c) { const d = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = g.base = 1; return [g, w, h]; }
let frozen = now();
function tick() {
  requestAnimationFrame(tick); const t = now(); if (still ? !dirty : t - prev < 1 / 40) return; prev = t; dirty = false; if (still) frozen = t; const T = cur();
  if (seen.get($('c1')) && !$('home').hidden) {
    const [g, w, h] = size($('c1')), q = t - seqT0;
    if (view === 'Forming') {
      long.draw(g, w, h, q, 0, T, S); const a = long.at(q), kids = $('steps').children;
      for (let i = 0; i < kids.length; i++) kids[i].style.setProperty('--p', (i < a.i ? 100 : i > a.i ? 0 : a.u * 100) + '%');
      if (a.i !== stage) { stage = a.i; const b = STAGES[stage][2](T); $('b1').textContent = b[0]; $('b2').textContent = b[1]; cap(STAGES[stage][3](T)); }
    } else VIEWS[view](g, w, h, t, 1, T, S);
  }
  if (seen.get($('c2')) && !$('home').hidden) { const [g, w, h] = size($('c2')); if (map === 'Geometry') short.draw(g, w, h, still ? 14 : t + 9, 0, T, S); else MAPS[map](g, w, h, t, 1, T, S); }
}
setInterval(() => { afN++; paintAff(); }, 14000);
paintPlay(); paint(); route(); tick(); document.fonts?.ready.then(once);
}
