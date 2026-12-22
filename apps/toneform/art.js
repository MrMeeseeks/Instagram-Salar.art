// Everything that is drawn. Each view is a function (g, w, h, t, u, T): canvas, size, seconds, 0-1 progress, track.
const TAU = Math.PI * 2, PHI = (1 + Math.sqrt(5)) / 2;
const NOTES = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const HUES = [0, 28, 50, 80, 115, 145, 170, 195, 218, 262, 288, 330];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const hsl = (h, s = 90, l = 62, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const noteHue = n => HUES[NOTES.indexOf(n)];
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const label = (g, s, x, y, size, color = '#fff', align = 'center') => { g.font = `700 ${size}px Inter,sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(s, x, y); };

function backdrop(g, w, h, a = '#0c3f97', b = '#04103a') {
  const r = g.createRadialGradient(w / 2, h * .5, 0, w / 2, h * .5, Math.hypot(w, h) * .55);
  r.addColorStop(0, a); r.addColorStop(1, b); g.fillStyle = r; g.fillRect(0, 0, w, h);
}
function grid(g, w, h) {
  g.strokeStyle = 'rgba(120,170,255,.1)'; g.lineWidth = 1; const s = w / 14;
  for (let i = 1; i < 14; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); }
}

/* ---------- Chladni sand ---------- */
const MODES = [[1,4],[2,5],[3,5],[1,6],[2,7],[3,7],[4,7],[1,8],[3,8],[5,8],[2,9],[4,9]];
const modeOf = T => MODES[(NOTES.indexOf(T.notes[0]) + T.v * 3) % 12];
const plate = (x, y, n, m) => { const a = Math.PI / 2; return Math.cos(n * a * x) * Math.cos(m * a * y) + Math.cos(m * a * x) * Math.cos(n * a * y); };
const sandCache = {};
function sand(T) {
  const [n, m] = modeOf(T), k = n + '-' + m;
  if (sandCache[k]) return sandCache[k];
  const N = 360, c = cv(N, N), x = c.getContext('2d'), im = x.createImageData(N, N), hue = noteHue(T.notes[0]);
  const tmp = cv(1, 256), tg = tmp.getContext('2d'), gr = tg.createLinearGradient(0, 0, 0, 256);
  for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, hsl(hue + i * 42, 90, 62));
  tg.fillStyle = gr; tg.fillRect(0, 0, 1, 256); const pal = tg.getImageData(0, 0, 1, 256).data;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const X = i / N * 2 - 1, Y = j / N * 2 - 1, r = Math.hypot(X, Y); if (r > 1) continue;
    const f = Math.abs(plate(X, Y, n, m)), v = Math.exp(-f * 11), q = Math.min(255, r * 255 | 0) * 4, o = (j * N + i) * 4;
    im.data[o] = pal[q]; im.data[o + 1] = pal[q + 1]; im.data[o + 2] = pal[q + 2]; im.data[o + 3] = 40 + v * 200;
  }
  x.putImageData(im, 0, 0);
  // Grains: random starts, settled onto the still lines of the plate.
  const R = rng(7 + n * 31 + m), g = [];
  for (let i = 0; i < 1500; i++) {
    const a = R() * TAU, r = Math.sqrt(R()) * .97; let X = Math.cos(a) * r, Y = Math.sin(a) * r; const X0 = X, Y0 = Y;
    for (let s = 0; s < 40; s++) {
      const e = .004, f = plate(X, Y, n, m), dx = (plate(X + e, Y, n, m) - f) / e, dy = (plate(X, Y + e, n, m) - f) / e, d = dx * dx + dy * dy + .6;
      X -= f * dx / d * .5; Y -= f * dy / d * .5;
    }
    if (Math.hypot(X, Y) < .98) g.push([X0, Y0, X, Y, R()]);
  }
  return sandCache[k] = { img: c, g };
}
function chladni(g, w, h, t, u, T) {
  const s = sand(T), cx = w / 2, cy = h / 2, R = Math.min(w, h) * .34, k = u == null ? 1 : ease(u * 2.6), hue = noteHue(T.notes[0]);
  backdrop(g, w, h);
  const halo = g.createRadialGradient(cx, cy, R * .96, cx, cy, R * 1.34);
  [330, 20, 50, 130, 210].forEach((q, i) => halo.addColorStop(i / 5, hsl(q, 85, 55, .75 * k * (1 - i / 6)))); halo.addColorStop(1, 'rgba(10,60,200,0)');
  g.fillStyle = halo; dot(g, cx, cy, R * 1.34); g.fillStyle = '#070818'; dot(g, cx, cy, R);
  g.save(); g.globalAlpha = k * (.85 + .15 * Math.sin(t * 2)); g.drawImage(s.img, cx - R, cy - R, R * 2, R * 2); g.restore();
  g.strokeStyle = hsl(hue, 60, 85, .8); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
  const z = Math.max(1.3, R / 150);
  for (const p of s.g) {
    const q = ease(k * 1.5 - p[4] * .5), j = .006 + (1 - q) * .02, x = p[0] * (1 + (1 - q) * .3) * (1 - q) + p[2] * q + Math.sin(t * 9 + p[4] * 99) * j, y = p[1] * (1 + (1 - q) * .3) * (1 - q) + p[3] * q + Math.cos(t * 8 + p[4] * 77) * j;
    g.fillStyle = p[4] > .6 ? '#fff' : hsl(hue + p[4] * 300, 90, 78); g.fillRect(cx + x * R, cy + y * R, z, z);
  }
}

/* ---------- Note wheel and solids ---------- */
const S4 = [-1, 1];
const VERT = {
  Tetrahedron: [[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]],
  Cube: S4.flatMap(a => S4.flatMap(b => S4.map(c => [a, b, c]))),
  Octahedron: [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]],
  Icosahedron: S4.flatMap(a => S4.flatMap(b => [[0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]])),
};
VERT.Dodecahedron = [...VERT.Cube, ...S4.flatMap(a => S4.flatMap(b => [[0, a / PHI, b * PHI], [a / PHI, b * PHI, 0], [b * PHI, 0, a / PHI]]))];
const SOLID = Object.fromEntries(Object.entries(VERT).map(([k, v]) => {
  const L = Math.hypot(...v[0]), p = v.map(q => q.map(x => x / L)), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  let min = 9; p.forEach((a, i) => p.forEach((b, j) => { if (i < j) min = Math.min(min, D(a, b)); }));
  const e = []; p.forEach((a, i) => p.forEach((b, j) => { if (i < j && D(a, b) < min * 1.05) e.push([i, j]); }));
  return [k, { p, e }];
}));
function rot([x, y, z], a, b) {
  const X = x * Math.cos(a) + z * Math.sin(a), Z = z * Math.cos(a) - x * Math.sin(a);
  return [X, y * Math.cos(b) - Z * Math.sin(b), y * Math.sin(b) + Z * Math.cos(b)];
}
function hull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = q => { const o = []; for (const c of q) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (c[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (c[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(c); } o.pop(); return o; };
  return [...half(p), ...half([...p].reverse())];
}
function solid(g, name, x, y, r, a, b, u = 1, hue = 150) {
  const { p, e } = SOLID[name], q = p.map(v => { const [X, Y, Z] = rot(v, a, b), k = 1 / (1.0 - Z * .18); return [x + X * r * k, y + Y * r * k, Z]; });
  g.fillStyle = hsl(hue, 80, 55, .2 * u); g.beginPath(); hull(q).forEach(v => g.lineTo(v[0], v[1])); g.closePath(); g.fill();
  g.lineCap = 'round';
  e.forEach(([i, j], n) => {
    const k = clamp(u * e.length * 1.1 - n); if (!k) return; const A = q[i], B = q[j], z = (A[2] + B[2]) / 4 + .5;
    for (const [lw, al] of [[r * .09, .22], [r * .03, .45 + z * .5]]) {
      g.strokeStyle = hsl(hue, 85, 78, al); g.lineWidth = Math.max(1, lw); g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k); g.stroke();
    }
  });
  return q;
}
function wheel(g, w, h, t, u, T, R) {
  const cx = w / 2, cy = h / 2, P = NOTES.map((n, i) => { const a = i / 12 * TAU - TAU / 4; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a]; });
  g.lineWidth = 1; g.strokeStyle = 'rgba(170,205,255,.32)';
  P.forEach((p, i) => { g.beginPath(); g.arc(p[0], p[1], R * .24, 0, TAU); g.stroke(); for (let j = i + 2; j < 12; j++) if (u * 60 > i * 3 + j) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(P[j][0], P[j][1]); g.stroke(); } });
  g.strokeStyle = '#7ff0c8'; g.lineWidth = Math.max(2, R * .022); g.setLineDash([R * .09, R * .03]); g.beginPath(); g.arc(cx, cy, R, -TAU / 4, -TAU / 4 + TAU * ease(u * 3)); g.stroke(); g.setLineDash([]);
  P.forEach((p, i) => {
    const on = T.notes.indexOf(NOTES[i]), r = R * (on < 0 ? .024 : .05 + .012 * Math.sin(t * 3 + on));
    g.fillStyle = hsl(HUES[i]); dot(g, p[0], p[1], r);
    if (on === 0) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(p[0], p[1], r * 1.5, 0, TAU); g.stroke(); }
    label(g, NOTES[i], cx + Math.cos(p[2]) * R * 1.2, cy + Math.sin(p[2]) * R * 1.2, Math.max(12, R * (on === 0 ? .14 : .105)));
  });
  return P;
}
function axes(g, w, h, t) {
  const o = [w * .88, h * .88], L = w * .055;
  [[1,0,0,'x','#ff7d7d'],[0,-1,0,'y','#7dffb0'],[0,0,1,'z','#7db8ff']].forEach(([x, y, z, s, c]) => { const q = rot([x, y, z], .5 + Math.sin(t * .3) * .3, .5); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(...o); g.lineTo(o[0] + q[0] * L, o[1] + q[1] * L); g.stroke(); label(g, s, o[0] + q[0] * L * 1.4, o[1] + q[1] * L * 1.4, 12, c); });
}
function notes(g, w, h, t, u, T) {
  backdrop(g, w, h); grid(g, w, h); const R = Math.min(w, h) * .33, P = wheel(g, w, h, t, u, T, R), k = clamp((u - .25) * 1.8) * 12;
  g.strokeStyle = '#ffe9a8'; g.lineWidth = 2; g.beginPath(); // step round in fifths, joining all twelve
  for (let i = 0; i < k; i++) { const A = P[(11 + i * 7) % 12], B = P[(18 + i * 7) % 12], q = clamp(k - i); g.moveTo(A[0], A[1]); g.lineTo(A[0] + (B[0] - A[0]) * q, A[1] + (B[1] - A[1]) * q); } g.stroke();
  g.fillStyle = '#a9ffe2'; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU + t * .15 * (i % 2 ? 1 : -1), r = R * (.3 + .16 * Math.abs(Math.sin(i * 1.5))); dot(g, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 1.6); }
  axes(g, w, h, t);
}
function form(g, w, h, t, u, T) {
  backdrop(g, w, h); grid(g, w, h); const R = Math.min(w, h) * .33; wheel(g, w, h, t, 1, T, R);
  const q = solid(g, T.o.solid, w / 2, h / 2, R * .62, t * .5, .5 + Math.sin(t * .3) * .3, ease(u * 1.8));
  T.notes.forEach((n, i) => { const p = q[i % q.length]; g.fillStyle = hsl(noteHue(n)); dot(g, p[0], p[1], R * .035); }); axes(g, w, h, t);
}
function blocks(g, w, h, t, u, T) {
  backdrop(g, w, h); grid(g, w, h); const R = Math.min(w, h) * .33, k = ease(u * 2); wheel(g, w, h, t, 1, T, R);
  solid(g, T.o.solid, w / 2, h / 2, R * (.62 - .24 * k), t * .5, .5);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU - TAU / 4 + Math.sin(t * .2) * .2; solid(g, T.o.solid, w / 2 + Math.cos(a) * R * .6 * k, h / 2 + Math.sin(a) * R * .6 * k, R * .2 * k, -t * .7 + i, .5, k, 160); }
}

/* ---------- Lattice, fascia, cells: one mesh that relaxes from hexagons to tissue ---------- */
const mesh = (() => {
  const R = rng(42), d = .17, p = [];
  for (let r = -11; r <= 11; r++) for (let c = -13; c <= 13; c++) { const x = (c + (r & 1) / 2) * d, y = r * d * .866; if ((x / 1.35) ** 2 + (y / 1.05) ** 2 < 2.6) p.push({ x, y, a: R() * TAU, m: .25 + R() * .3, s: R(), in: (x / 1.3) ** 2 + (y / .88) ** 2 < 1 }); }
  p.forEach(q => q.nb = p.filter(o => o !== q && Math.hypot(o.x - q.x, o.y - q.y) < d * 2.1)); return p.map(q => (q.d = d, q));
})();
function cells(j, t) {
  const P = mesh.map(q => { const a = q.a + Math.sin(t * .4 + q.s * 9) * .3; return q.now = [q.x + Math.cos(a) * q.m * q.d * j, q.y + Math.sin(a) * q.m * q.d * j]; });
  return mesh.filter(q => q.in).map(q => {
    const [x, y] = q.now, d = q.d; let poly = [[x - d, y - d], [x + d, y - d], [x + d, y + d], [x - d, y + d]];
    for (const o of q.nb) {
      const nx = o.now[0] - x, ny = o.now[1] - y, c = (nx * (x + o.now[0]) + ny * (y + o.now[1])) / 2, out = [];
      poly.forEach((A, i) => { const B = poly[(i + 1) % poly.length], a = A[0] * nx + A[1] * ny - c, b = B[0] * nx + B[1] * ny - c; if (a <= 0) out.push(A); if (a * b < 0) { const k = a / (a - b); out.push([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]); } });
      poly = out;
    }
    return { q, poly, c: [x, y] };
  });
}
function trace(g, poly, c, k, S, cx, cy, round) {
  const p = poly.map(v => [cx + (c[0] + (v[0] - c[0]) * k) * S, cy + (c[1] + (v[1] - c[1]) * k) * S]), n = p.length; g.beginPath();
  if (!round) p.forEach(v => g.lineTo(...v)); else p.forEach((v, i) => { const b = p[(i + 1) % n], m = [(v[0] + b[0]) / 2, (v[1] + b[1]) / 2]; if (!i) { const z = p[n - 1]; g.moveTo((v[0] + z[0]) / 2, (v[1] + z[1]) / 2); } g.quadraticCurveTo(v[0], v[1], m[0], m[1]); });
  g.closePath();
}
const meshView = (j0, j1, kind) => (g, w, h, t, u, T) => {
  backdrop(g, w, h); const S = Math.min(w, h) * .36, cx = w / 2, cy = h * .53, grow = kind ? 1 : ease(u * 3), C = cells(j0 + (j1 - j0) * ease(u * 1.6), t);
  for (const { q, poly, c } of C) {
    const glow = .5 + .5 * Math.sin(t * 1.6 - Math.hypot(...c) * 5), a = clamp(grow * 2.2 - Math.hypot(...c) * .9); g.globalAlpha = a * g.base;
    trace(g, poly, c, 1, S, cx, cy); g.fillStyle = `rgba(${30 + glow * 30},${125 + glow * 50},${205 + glow * 30},${.35 + glow * .35})`; g.fill();
    g.strokeStyle = kind ? 'rgba(195,238,255,.92)' : 'rgba(120,215,250,.7)'; g.lineWidth = S * (kind ? .013 : .008); g.stroke();
    if (!kind) { trace(g, poly, c, .55, S, cx, cy); g.stroke(); g.fillStyle = '#c9f6ff'; poly.forEach(v => dot(g, cx + v[0] * S, cy + v[1] * S, S * .014)); }
    if (kind === 1) { g.strokeStyle = 'rgba(200,240,255,.35)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < 2; i++) { const A = poly[i], B = poly[(i + 3) % poly.length]; g.moveTo(cx + A[0] * S, cy + A[1] * S); g.quadraticCurveTo(cx + c[0] * S, cy + (c[1] + .03) * S, cx + B[0] * S, cy + B[1] * S); } g.stroke(); }
    if (kind === 2) {
      const k = ease(u * 3 - q.s), warm = ease(u * 2 - .6); trace(g, poly, c, .86 * k, S, cx, cy, true);
      const m = i => Math.round([[125, 140, 185], T.o.rgb][0][i] * (1 - warm * .8) + T.o.rgb[i] * warm * .8 + q.s * 18), x = cx + c[0] * S, y = cy + c[1] * S;
      const gr = g.createRadialGradient(x, y, 0, x, y, S * .1); gr.addColorStop(0, `rgb(${m(0) + 35},${m(1) + 35},${m(2) + 35})`); gr.addColorStop(1, `rgb(${m(0) - 25},${m(1) - 25},${m(2) - 15})`);
      g.fillStyle = gr; g.fill(); g.strokeStyle = 'rgba(245,235,250,.75)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#6d4a94'; dot(g, x, y, S * .02 * k); g.fillStyle = '#e9c9ff'; dot(g, x - S * .004, y - S * .004, S * .01 * k);
    }
  }
  g.globalAlpha = g.base;
};

/* ---------- Organs: silhouettes in a 200 x 200 box ---------- */
const mirror = 'mirror';
const ORG = {
  liver: { d: ['M-82 32C-94 0-88-48-56-60C-30-68-12-44 14-40C40-37 66-46 84-26C98-8 82 10 64 18C44 28 38 48 14 56C-2 60-12 50-18 38C-26 28-32 36-36 50C-42 64-72 66-82 32Z'], v: ['M-10 40C-6 14-34-4-50-28M-8 20C16 8 40 0 66-10M-24 4C-44 8-60 14-68 30M20 4C26-10 34-20 40-26'], tail: 'M-8 44C-6 62 6 66 18 72M20 40C32 64 58 56 84 64', lab: [['Right lobe', -52, -20], ['Left lobe', 48, -8], ['Ducts', -8, 34]] },
  heart: { d: ['M4 76C-28 62-66 26-64-14C-62-46-34-56-12-44C-4-58 28-60 48-42C72-18 58 26 34 54C24 66 14 74 4 76Z', 'M-30-42C-34-62-30-80-24-88L-8-88C-10-74-10-60-8-44Z', 'M-4-46C-8-84 34-96 44-66L46-44L28-48C28-66 14-68 14-50Z'], v: ['M-10-40C0-8 2 30 8 66M-4-8C16 0 30 14 38 34M-2 8C-18 16-30 30-34 42M-6-20C-26-14-40-4-50 8'], tail: '', lab: [['Aorta', 30, -76], ['Atrium', -44, -26], ['Ventricle', 26, 24]] },
  stomach: { d: ['M-6-88C-6-62-10-52 0-46C10-78 62-76 68-32C74 18 44 60 2 62C-26 64-40 48-58 56C-68 60-76 50-68 42C-48 24-30 34-14 22C6 6-8-18-18-38C-24-54-22-70-22-88Z'], v: ['M44-52C58-14 40 32 2 48M30-50C44-14 26 22-8 40M16-44C30-10 14 12-20 34'], tail: '', lab: [['Fundus', 38, -50], ['Body', 38, 8], ['Outlet', -52, 48]] },
  lungs: { d: ['M-14-52C-40-84-68-20-78 24C-86 62-78 74-56 64C-40 56-24 58-14 48C-8 20-10-20-14-52Z', 'M14-52C40-84 68-20 78 24C86 62 78 74 56 64C40 56 30 60 22 46C14 36 24 26 16 14C10-10 10-26 14-52Z', 'M-6-90H6V-44L18-26L12-20L0-32L-12-20L-18-26L-6-44Z'], v: ['M-14-22C-28-14-40 4-48 30M-30-10C-44-12-52-4-60 8M-38 8C-34 24-30 34-32 46M14-22C28-14 40 4 48 30M30-10C44-12 52-4 60 8M38 8C34 24 36 34 38 46'], tail: '', lab: [['Windpipe', 0, -72], ['Right lung', -48, 14], ['Left lung', 48, 14]] },
  kidneys: { d: ['M-46-60C-82-62-92-10-78 28C-68 58-34 62-26 36C-22 18-38 12-38-4C-38-20-20-24-22-42C-24-54-34-60-46-60Z', 'M46-60C82-62 92-10 78 28C68 58 34 62 26 36C22 18 38 12 38-4C38-20 20-24 22-42C24-54 34-60 46-60Z'], v: ['M-38-4C-52-6-60-26-54-40M-38-4C-56 0-66 0-72-6M-38-4C-52 8-58 24-52 38M38-4C52-6 60-26 54-40M38-4C56 0 66 0 72-6M38-4C52 8 58 24 52 38'], tail: 'M-36-2C-14 0-12 30-8 84M36-2C14 0 12 30 8 84', lab: [['Cortex', -70, -28], ['Pelvis', 40, -4], ['Ureter', -10, 62]] },
};
const pathOf = o => { const p = new Path2D(); ORG[o].d.forEach(d => p.addPath(new Path2D(d))); return p; };
const organCache = {};
function organ(T) {
  const o = T.o.id; if (organCache[o]) return organCache[o];
  const N = 800, make = f => { const c = cv(N, N), g = c.getContext('2d'); g.translate(N / 2, N / 2); g.scale(N / 200, N / 200); f(g); return c; }, P = pathOf(o), [r, gg, b] = T.o.rgb, R = rng(5), rgb = (k, a = 1) => `rgba(${r * k | 0},${gg * k | 0},${b * k | 0},${a})`;
  const real = make(g => {
    g.lineCap = 'round'; if (ORG[o].tail) { g.strokeStyle = '#c9cf9c'; g.lineWidth = 2.4; g.stroke(new Path2D(ORG[o].tail)); }
    ORG[o].d.forEach(d => {
      const p = new Path2D(d); g.save(); g.clip(p); g.fillStyle = rgb(.82); g.fillRect(-100, -100, 200, 200);
      for (let i = 0; i < 240; i++) { const x = R() * 200 - 100, y = R() * 200 - 100, s = 3 + R() * 11, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, rgb(R() > .5 ? 1.15 : .55, .28)); q.addColorStop(1, rgb(.8, 0)); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); }
      // Shade the rim, then a soft offset light so the form reads as round.
      for (let i = 14; i > 0; i--) { g.strokeStyle = `rgba(45,0,18,${.055})`; g.lineWidth = i * 2.6; g.stroke(p); }
      g.save(); g.translate(-3, -4); g.filter = 'blur(14px)'; g.strokeStyle = 'rgba(255,225,215,.0)'; g.restore(); g.restore();
    });
    g.strokeStyle = rgb(.4, .55); g.lineWidth = 1.6; g.stroke(new Path2D(ORG[o].v[0]));
    g.save(); g.clip(P);
    ({ liver: [[-54, -30, 24, 11, -.9], [8, -20, 30, 6, .15], [56, -20, 16, 5, 0]], heart: [[-36, -20, 14, 8, -.9], [26, -18, 12, 20, .4]], stomach: [[44, -34, 9, 20, -.3], [38, 14, 7, 18, .5]], lungs: [[-50, -4, 7, 24, .3], [44, -10, 7, 22, -.3]], kidneys: [[-68, -14, 6, 22, .1], [60, -30, 6, 17, -.3]] })[o].forEach(([x, y, a, b2, q]) => { g.save(); g.translate(x, y); g.rotate(q); g.scale(a, b2); const s = g.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, 'rgba(255,250,245,.88)'); s.addColorStop(.35, 'rgba(255,235,225,.4)'); s.addColorStop(1, 'rgba(255,220,210,0)'); g.fillStyle = s; g.fillRect(-1, -1, 2, 2); g.restore(); });
    g.restore();
  });
  const energy = make(g => {
    const q = g.createLinearGradient(0, -80, 0, 80); [35, 10, 325, 275, 225, 195].forEach((h, i) => q.addColorStop(i / 5, hsl(h, 95, 60, .62)));
    if (ORG[o].tail) { g.strokeStyle = '#7fd8ff'; g.lineWidth = 2; g.stroke(new Path2D(ORG[o].tail)); }
    g.fillStyle = q; g.fill(P); g.save(); g.clip(P); for (let i = 8; i > 0; i--) { g.strokeStyle = 'rgba(255,235,255,.07)'; g.lineWidth = i * 2.4; g.stroke(P); } g.restore();
    g.strokeStyle = 'rgba(255,240,255,.7)'; g.lineWidth = 1; g.stroke(P);
  });
  // Points packed inside the outline, for tissue and for the sphere's core.
  const hit = cv(1, 1).getContext('2d'), pts = [], d = 6.4;
  for (let y = -92, k = 0; y < 92; y += d * .866, k++) for (let x = -98 + (k & 1) * d / 2; x < 98; x += d) if (hit.isPointInPath(P, x, y)) pts.push([x, y, R()]);
  const s = cv(48, 48), sg = s.getContext('2d'), q = sg.createRadialGradient(17, 15, 1, 24, 24, 23); q.addColorStop(0, '#ffe9de'); q.addColorStop(.3, rgb(1.3)); q.addColorStop(1, rgb(.72)); sg.fillStyle = q; dot(sg, 24, 24, 22);
  return organCache[o] = { real, energy, pts, ball: s, P, veins: new Path2D(ORG[o].v[0]) };
}
function put(g, img, w, h, k = 1, sx = 1) { const S = Math.min(w, h) * .86 * k; g.drawImage(img, w / 2 - S * sx / 2, h * .53 - S / 2, S * sx, S); }
function tissue(g, w, h, t, u, T) {
  backdrop(g, w, h); const O = organ(T), k = Math.min(w, h) * .86 / 200;
  O.pts.forEach(([x, y, s], i) => { const q = ease(u * 2.4 - s * 1.2); if (!q) return; const r = 4.4 * q * k, f = 1 + (1 - ease(u * 1.6)) * .22, X = w / 2 + (x + Math.sin(i * 7) * (1 - q) * 6) * f * k, Y = h * .53 + (y + Math.cos(i * 5) * (1 - q) * 6) * f * k; g.drawImage(O.ball, X - r, Y - r, r * 2, r * 2); });
}
function whole(g, w, h, t, u, T) { backdrop(g, w, h, '#1259c4'); g.save(); g.shadowColor = 'rgba(0,10,50,.7)'; g.shadowBlur = 30; g.shadowOffsetY = 14; put(g, organ(T).real, w, h, 1 + Math.sin(t * 2.2) * .012, 1 - .03 * Math.sin(t * .7)); g.restore(); }
function energy(g, w, h, t, u, T) {
  backdrop(g, w, h, '#1c1a78', '#050327'); const O = organ(T), S = Math.min(w, h) * .86, k = S / 200, breathe = 1 + Math.sin(t * 1.3) * .015;
  g.save(); g.shadowColor = '#b45cff'; g.shadowBlur = 40 + 16 * Math.sin(t * 1.3); put(g, O.energy, w, h, breathe); g.restore();
  g.save(); g.translate(w / 2, h * .53); g.scale(k * breathe, k * breathe); g.lineCap = 'round';
  g.strokeStyle = 'rgba(230,215,255,.5)'; g.lineWidth = 1.4; g.stroke(O.veins); g.setLineDash([5, 24]); g.lineDashOffset = -t * 18; g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(O.veins); g.setLineDash([]); g.restore();
  for (let i = 0; i < 60; i++) { const s = (i * .618) % 1, q = (t * (.05 + s * .05) + i * .37) % 1; g.fillStyle = `rgba(255,255,255,${Math.sin(q * Math.PI) * .8})`; dot(g, w * ((i * .7549) % 1) + Math.sin(t + i) * 8, h * (1 - q), 1 + s * 1.6); }
  ORG[T.o.id].lab.forEach(([s, x, y], i) => { const X = w / 2 + x * k, Y = h * .53 + y * k, ex = i === 1 ? w - 14 : 14, ey = h * (.3 + i * .27); g.strokeStyle = 'rgba(210,230,255,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X, Y); g.lineTo(ex, ey + 11); g.stroke(); g.fillStyle = '#fff'; dot(g, X, Y, 3.5); g.lineWidth = 4; g.strokeStyle = '#0a0635'; g.font = '700 14px Inter'; g.textAlign = i === 1 ? 'right' : 'left'; g.textBaseline = 'middle'; g.strokeText(s, ex, ey); g.fillStyle = '#fff'; g.fillText(s, ex, ey); });
}

/* ---------- Skin block ---------- */
const LAYERS = [['Epidermis', 'The thin outer layer you can touch.', .14], ['Dermis', 'Collagen, small vessels, nerves and hair roots.', .42], ['Superficial fascia', 'Loose tissue and fat that let skin glide.', .74], ['Deep fascia', 'A tough sheet wrapped around muscle.', .97]];
function skin(g, w, h, t, u, T) {
  backdrop(g, w, h, '#0c2459', '#030a24'); const S = Math.min(w, h) * .235 * (.9 + .1 * ease((u ?? 1) * 2)), cx = w / 2, cy = h * .29, R = rng(3), H = S * 1.5;
  const L = (a, b) => [cx - S * (1 - a), cy + S * .5 * a + b * H], Q = (a, b) => [cx + S * a, cy + S * .5 * (1 - a) + b * H], quad = (f, b0, b1, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 12; i++) g.lineTo(...f(i / 12, b0 + Math.sin(i * 1.3) * .012 * (b0 > 0))); for (let i = 12; i >= 0; i--) g.lineTo(...f(i / 12, b1 + Math.sin(i * 1.3 + 1) * .012 * (b1 < 1))); g.fill(); };
  [L, Q].forEach((f, s) => { const c = s ? ['#f0c3a2', '#e79a8c', '#eebf55', '#cfdcec'] : ['#ffdcc0', '#f5b0a0', '#ffd873', '#eaf3ff']; quad(f, 0, .12, c[0]); quad(f, .1, .5, c[1]); quad(f, .48, .92, c[2]); quad(f, .9, 1, c[3]); });
  [L, Q].forEach((f, s) => {
    for (let i = 0; i < 46; i++) { const p = f(.05 + R() * .9, .54 + R() * .34), r = S * (.05 + R() * .045); g.fillStyle = s ? '#e2ab3f' : '#ffe391'; dot(g, ...p, r); g.strokeStyle = 'rgba(150,95,20,.55)'; g.lineWidth = 1; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; dot(g, p[0] - r * .3, p[1] - r * .3, r * .25); }
    for (const [c, o] of [['#d1263c', 0], ['#3a68d8', .05]]) { g.strokeStyle = c; g.lineWidth = S * .024; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(...f(i / 24, .44 + o + Math.sin(i * .5 + s) * .03)); for (const a of [.22, .5, .78]) { g.moveTo(...f(a + o, .44 + o)); g.quadraticCurveTo(...f(a + o + .07, .3), ...f(a + o, .17)); } g.stroke(); }
    for (const a of [.3, .66]) { g.strokeStyle = '#573222'; g.lineWidth = S * .026; g.beginPath(); g.moveTo(...f(a, .38)); g.lineTo(...f(a + .03, 0)); g.stroke(); g.fillStyle = '#7d4632'; dot(g, ...f(a, .39), S * .032); }
    g.fillStyle = 'rgba(140,60,50,.45)'; for (let i = 0; i < 60; i++) dot(g, ...f(R(), .02 + R() * .08), S * .006);
  });
  g.fillStyle = '#ffe9d6'; g.beginPath(); [[-1, 0], [0, -.5], [1, 0], [0, .5]].forEach(([x, y]) => g.lineTo(cx + x * S, cy + y * S)); g.fill();
  g.strokeStyle = 'rgba(190,130,100,.35)'; g.lineWidth = 1; for (let i = 1; i < 9; i++) { const a = i / 9; g.beginPath(); g.moveTo(cx - S * (1 - a), cy + S * .5 * a); g.lineTo(cx + S * a, cy - S * .5 * (1 - a)); g.moveTo(cx - S * a, cy - S * .5 * (1 - a)); g.lineTo(cx + S * (1 - a), cy + S * .5 * a); g.stroke(); }
  g.strokeStyle = '#40241a'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = .12 + (i % 3) * .36, b = .14 + (i / 3 | 0) * .34, x = cx + (a - b) * S, y = cy + (a + b - 1) * S * .5, s = Math.sin(t * 1.4 + i) * S * .03; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - S * .16, x + S * .09 + s, y - S * .3); g.stroke(); }
  const n = Math.floor(t / 2.6) % 4, [nm, tx, b] = LAYERS[n], p = L(.5, b - .06); g.strokeStyle = '#fff'; g.lineWidth = 2; g.fillStyle = '#ffe08a'; dot(g, ...p, 5); g.beginPath(); g.moveTo(...p); g.lineTo(w * .1, h * .8); g.stroke();
  label(g, nm, w * .05, h * .85, 17, '#ffe08a', 'left'); g.font = '600 14px Inter'; g.fillStyle = '#fff'; g.fillText(tx, w * .05, h * .91);
}

/* ---------- Sphere and ripple ---------- */
function sphere(g, w, h, t, u, T, S) {
  g.fillStyle = '#000308'; g.fillRect(0, 0, w, h); const R = Math.min(w, h) * .29, cx = w / 2, cy = h * .51, O = organ(T);
  NOTES.forEach((n, i) => { const a = i / 12 * TAU - TAU / 4, on = T.notes.includes(n); g.strokeStyle = hsl(HUES[i], 95, on ? 62 : 48, on ? 1 : .6); g.lineWidth = R * (on ? .1 : .06); g.lineCap = 'butt'; g.beginPath(); g.arc(cx, cy, R * 1.48, a - .21, a + .21); g.stroke(); label(g, n, cx + Math.cos(a) * R * 1.3, cy + Math.sin(a) * R * 1.3, 12, hsl(HUES[i], 90, 75)); });
  const gl = g.createRadialGradient(cx, cy, R * .5, cx, cy, R * 1.12); gl.addColorStop(0, 'rgba(60,255,150,.02)'); gl.addColorStop(.86, 'rgba(90,255,170,.28)'); gl.addColorStop(1, 'rgba(90,255,170,0)'); g.fillStyle = gl; dot(g, cx, cy, R * 1.12);
  const line = (f, c, lw) => { let was = 0; for (let i = 0; i <= 48; i++) { const p = f(i / 48), q = rot(p, t * .3, .35), x = cx + q[0] * R, y = cy + q[1] * R; if (was) { g.strokeStyle = c(q[2] > 0 ? .9 : .28); g.lineWidth = lw; g.beginPath(); g.moveTo(...was); g.lineTo(x, y); g.stroke(); } was = [x, y]; } };
  for (let k = 0; k < 6; k++) line(s => { const a = s * TAU, b = k / 6 * Math.PI; return [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)]; }, a => `rgba(200,255,215,${a})`, 2.2);
  for (let k = 1; k < 6; k++) line(s => { const a = s * TAU, b = k / 6 * Math.PI; return [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)]; }, a => `rgba(60,230,120,${a * .8})`, 1.6);
  O.pts.forEach(([x, y, s], i) => { const q = rot([x / 175, y / 175, (s - .5) * .25], Math.sin(t * .4) * .6, 0); g.fillStyle = (i % 9) ? '#e9fff2' : hsl(noteHue(T.notes[i % 5])); g.fillRect(cx + q[0] * R + Math.sin(t * 3 + i), cy + q[1] * R, 3, 1.8); });
  T.notes.forEach((n, i) => {
    const hot = S.solo === i || S.solo < 0, a0 = i * .63 + .3, r = R * (1.1 + .035 * i); g.save(); g.translate(cx, cy); g.rotate(a0); const am = S.level(i, t), c = hsl(noteHue(n), 95, 62, hot ? .95 : .25);
    g.strokeStyle = c; g.lineWidth = S.solo === i ? 4 : 2.5; g.beginPath(); for (let k = 0; k <= 90; k++) { const a = k / 90 * TAU, q = 1 + .035 * am * Math.sin(a * (5 + i * 2) + t * 3); g.lineTo(Math.cos(a) * r * q, Math.sin(a) * r * .42 * q); } g.stroke();
    const a = t * (.5 + i * .09) + i, x = Math.cos(a) * r, y = Math.sin(a) * r * .42; g.fillStyle = c; dot(g, x, y, 11); g.translate(x, y); g.rotate(-a0); label(g, i + 1, 0, 0, 13, '#000'); g.restore();
  });
}
function ripple(g, w, h, t, u, T, S) {
  backdrop(g, w, h, '#0b3a86', '#020a2a'); const R = Math.hypot(w, h) * .55; g.globalCompositeOperation = 'lighter';
  T.notes.forEach((n, i) => { const a = i / 5 * TAU - TAU / 4, m = Math.min(w, h) * .24, x = w / 2 + Math.cos(a) * m, y = h / 2 + Math.sin(a) * m, hot = S.solo < 0 || S.solo === i; for (let k = 0; k < 9; k++) { const q = ((t * (.09 + i * .008) + k / 9) % 1); g.strokeStyle = hsl(noteHue(n), 90, 62, (1 - q) * (hot ? .75 : .12)); g.lineWidth = 1 + (1 - q) * 5; g.beginPath(); g.ellipse(x, y, q * R, q * R, 0, 0, TAU); g.stroke(); } });
  g.globalCompositeOperation = 'source-over'; T.notes.forEach((n, i) => { const a = i / 5 * TAU - TAU / 4, m = Math.min(w, h) * .24, x = w / 2 + Math.cos(a) * m, y = h / 2 + Math.sin(a) * m; g.fillStyle = '#03092a'; dot(g, x, y, 19); label(g, n, x, y, 15, hsl(noteHue(n), 90, 75)); });
}

/* ---------- Body map ---------- */
const BODY = [[.022,.12],[.03,.15],[.105,.172],[.135,.21],[.148,.3],[.165,.4],[.182,.48],[.188,.525],[.172,.55],[.154,.5],[.133,.4],[.108,.3],[.098,.245],[.09,.32],[.083,.38],[.1,.46],[.1,.55],[.086,.68],[.084,.78],[.062,.92],[.08,.975],[.034,.98],[.032,.92],[.036,.78],[.03,.68],[.008,.52]];
const CH = {
  LV: [[.045,.97],[.04,.9],[.042,.78],[.036,.68],[.03,.56],[.05,.47],[.07,.38],[.055,.31]], KI: [[.04,.977],[.036,.9],[.038,.76],[.034,.66],[.015,.52],[.015,.4],[.02,.3],[.03,.185]],
  ST: [[.02,.06],[.022,.12],[.045,.18],[.045,.28],[.03,.4],[.055,.52],[.068,.68],[.07,.78],[.058,.9],[.062,.97]], GB: [[.04,.04],[.026,.13],[.1,.18],[.082,.32],[.092,.48],[.082,.68],[.078,.8],[.066,.95]],
  BL: [[.008,.02],[.012,.12],[.022,.2],[.024,.45],[.05,.6],[.055,.8],[.05,.95]], SP: [[.05,.97],[.046,.85],[.05,.7],[.045,.55],[.055,.42],[.078,.26]],
  LU: [[.075,.2],[.11,.225],[.128,.32],[.146,.42],[.158,.5]], HT: [[.092,.232],[.112,.29],[.138,.4],[.16,.49],[.174,.545]], PC: [[.06,.25],[.112,.24],[.134,.36],[.168,.53]], LI: [[.158,.5],[.15,.4],[.135,.28],[.12,.19],[.03,.13],[.012,.075]], TE: [[.18,.53],[.162,.42],[.142,.28],[.11,.18],[.038,.09]], SI: [[.184,.53],[.17,.42],[.146,.3],[.09,.2],[.04,.1]],
};
const CHUE = { LV: 338, KI: 215, ST: 48, GB: 120, BL: 190, SP: 35, LU: 165, HT: 5, PC: 300, LI: 80, TE: 25, SI: 270 };
function curve(g, p, close) { g.beginPath(); const n = p.length; if (close) g.moveTo((p[0][0] + p[n - 1][0]) / 2, (p[0][1] + p[n - 1][1]) / 2); else g.moveTo(...p[0]); for (let i = close ? 0 : 1; i < (close ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n]; g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } if (!close) g.lineTo(...p[n - 1]); }
function tagPoint(g, s, x, y, side) { g.font = '700 13px Inter'; const W = g.measureText(s).width + 16, X = side > 0 ? x + 12 : x - 12 - W; g.fillStyle = '#fff'; dot(g, x, y, 5); g.fillStyle = '#2b0716'; g.strokeStyle = '#ff5c93'; g.lineWidth = 2; g.beginPath(); g.roundRect(X, y - 12, W, 24, 12); g.fill(); g.stroke(); label(g, s, X + W / 2, y + 1, 13); }
function flow(g, p, hue, t) { g.lineJoin = g.lineCap = 'round'; for (const [lw, a] of [[9, .25], [3.5, 1]]) { curve(g, p); g.strokeStyle = hsl(hue, 95, 66, a); g.lineWidth = lw; g.stroke(); } curve(g, p); g.setLineDash([2, 26]); g.lineDashOffset = -t * 34; g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); g.setLineDash([]); }
function meridian(g, w, h, t, u, T) {
  g.fillStyle = '#01030d'; g.fillRect(0, 0, w, h); const H = h * .92, X = (x, s = 1) => w / 2 + x * s * H, Y = y => h * .04 + y * H;
  g.strokeStyle = hsl(noteHue(T.notes[0]), 90, 60); g.lineWidth = 2.5; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * .485, 0, TAU); g.stroke();
  curve(g, [...BODY.map(p => [X(p[0]), Y(p[1])]), ...[...BODY].reverse().map(p => [X(p[0], -1), Y(p[1])])], true); g.fillStyle = 'rgba(110,150,220,.13)'; g.fill(); g.strokeStyle = 'rgba(235,245,255,.85)'; g.lineWidth = 1.8; g.stroke();
  g.beginPath(); g.ellipse(X(0), Y(.063), H * .042, H * .06, 0, 0, TAU); g.fill(); g.stroke();
  const m = T.o.ch; for (const s of [-1, 1]) for (const k in CH) if (k !== m) { curve(g, CH[k].map(p => [X(p[0], s), Y(p[1])])); g.strokeStyle = hsl(CHUE[k], 85, 62, .5); g.lineWidth = 1.4; g.stroke(); }
  for (const s of [-1, 1]) flow(g, CH[m].map(p => [X(p[0], s), Y(p[1])]), CHUE[m], t);
  T.o.pts.forEach(([n, x, y]) => { g.fillStyle = '#fff'; dot(g, X(x, -1), Y(y), 4); tagPoint(g, n, X(x), Y(y), 1); });
}
const CHAK = [['Root', .8, 0], ['Sacral', .7, 28], ['Solar plexus', .59, 50], ['Heart', .48, 130], ['Throat', .36, 195], ['Brow', .225, 235], ['Crown', .1, 285]];
function chakras(g, w, h, t, u, T) {
  g.fillStyle = '#01030d'; g.fillRect(0, 0, w, h); const S = h, X = x => w / 2 + x * S, Y = y => y * S;
  for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(70,170,255,${.95 - i * .24})`; g.lineWidth = i ? 1.5 : 4; g.setLineDash(i ? [6, 8] : [20, 9]); g.lineDashOffset = t * (i % 2 ? 8 : -8); g.beginPath(); g.ellipse(X(0), Y(.5), S * (.37 + i * .025), S * (.45 + i * .013), 0, 0, TAU); g.stroke(); } g.setLineDash([]);
  // Seated figure
  const sk = g.createLinearGradient(0, Y(.1), 0, Y(.9)); sk.addColorStop(0, '#3a55b0'); sk.addColorStop(1, '#14235e'); g.fillStyle = sk; g.strokeStyle = '#9fc4ff'; g.lineWidth = 2;
  const half = [[.035,.31],[.05,.365],[.14,.4],[.165,.47],[.2,.6],[.245,.715],[.31,.79],[.3,.86],[.16,.885]]; curve(g, [...half.map(p => [X(p[0]), Y(p[1])]), ...[...half].reverse().map(p => [X(-p[0]), Y(p[1])])], true); g.fill(); g.stroke();
  g.beginPath(); g.ellipse(X(0), Y(.225), S * .068, S * .09, 0, 0, TAU); g.fill(); g.stroke(); g.beginPath(); g.arc(X(0), Y(.125), S * .03, 0, TAU); g.fill(); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(s * .105), Y(.47)); g.quadraticCurveTo(X(s * .1), Y(.6), X(s * .12), Y(.7)); g.moveTo(X(s * .28), Y(.83)); g.quadraticCurveTo(X(s * .1), Y(.77), X(-s * .08), Y(.86)); g.stroke(); g.beginPath(); g.arc(X(s * .027), Y(.222), S * .012, .2, Math.PI - .2); g.stroke(); } g.beginPath(); g.arc(X(0), Y(.255), S * .016, .3, Math.PI - .3); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.moveTo(X(0), Y(.1)); g.lineTo(X(0), Y(.8)); g.stroke();
  CHAK.forEach(([n, y, hue]) => { const on = T.ck.includes(n), r = S * (on ? .04 + .006 * Math.sin(t * 2.5) : .013); if (on) { const q = g.createRadialGradient(X(0), Y(y), 0, X(0), Y(y), r * 2.4); q.addColorStop(0, hsl(hue, 100, 65, .9)); q.addColorStop(1, hsl(hue, 100, 55, 0)); g.fillStyle = q; dot(g, X(0), Y(y), r * 2.4); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * .4; g.strokeStyle = hsl(hue, 100, 78); g.beginPath(); g.ellipse(X(0) + Math.cos(a) * r * .6, Y(y) + Math.sin(a) * r * .6, r * .5, r * .22, a, 0, TAU); g.stroke(); } label(g, n, X(.105), Y(y), 15, hsl(hue, 100, 80), 'left'); } g.fillStyle = on ? '#fff' : hsl(hue, 90, 62); dot(g, X(0), Y(y), on ? 5 : r); });
}
const bone = (g, x0, y0, x1, y1, r) => { const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); g.save(); g.translate(x0, y0); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(L / 2, -r * .45, L, -r); g.arc(L, 0, r, -TAU / 4, TAU / 4); g.quadraticCurveTo(L / 2, r * .45, 0, r); g.arc(0, 0, r, TAU / 4, -TAU / 4); g.fill(); g.stroke(); g.restore(); };
// Each digit runs base -> tip as [x, y] joints; units are fractions of the limb's height, big toe or thumb on the inner side.
const LIMB = {
  Feet: { out: [[-.13,.04],[-.06,.02],[.02,.05],[.09,.1],[.16,.18],[.175,.35],[.15,.6],[.13,.8],[.12,1.02],[-.09,1.02],[-.1,.8],[-.12,.6],[-.15,.36],[-.165,.15]], d: [[[-.075,.56],[-.105,.3],[-.11,.18],[-.105,.09]], [[-.03,.55],[-.042,.27],[-.043,.16],[-.04,.07]], [[.015,.56],[.015,.3],[.017,.2],[.018,.12]], [[.055,.58],[.07,.33],[.072,.25],[.07,.17]], [[.09,.61],[.12,.37],[.125,.3],[.12,.23]]], blobs: [[-.055,.61,.035],[.0,.61,.03],[.05,.64,.032],[-.03,.7,.045],[.045,.73,.05],[-.005,.82,.06],[-.09,.9,.026],[.09,.9,.026]],
    p: { LV: { line: [[-.085,.1],[-.075,.25],[-.07,.42],[-.055,.62],[-.05,.8],[-.045,1]], pts: [['LV-1', -.085, .1], ['LV-2', -.074, .27], ['LV-3', -.068, .46]] }, ST: { line: [[-.02,.08],[-.013,.25],[-.01,.45],[-.005,.65],[.01,.82],[.015,1]], pts: [['ST-45', -.02, .08], ['ST-44', -.013, .26], ['ST-41', .008, .8]] }, KI: { line: [[-.01,.38],[-.08,.55],[-.115,.72],[-.1,.86],[-.08,1]], pts: [['KI-1 (sole)', -.01, .38], ['KI-3', -.1, .87]] } } },
  Hands: { out: [[-.2,.42],[-.165,.4],[-.12,.5],[-.1,.32],[-.1,.1],[-.065,.07],[-.05,.28],[-.03,.04],[.01,.03],[.018,.27],[.045,.07],[.08,.08],[.075,.3],[.12,.18],[.148,.21],[.125,.45],[.12,.66],[.085,.8],[.08,1.02],[-.08,1.02],[-.09,.82],[-.15,.66]], d: [[[-.075,.7],[-.125,.58],[-.155,.5],[-.178,.445]], [[-.05,.66],[-.075,.42],[-.077,.27],[-.08,.12]], [[-.005,.65],[-.012,.4],[-.01,.23],[-.01,.08]], [[.035,.66],[.05,.42],[.055,.27],[.06,.12]], [[.07,.68],[.1,.47],[.115,.35],[.128,.23]]], blobs: [[-.055,.73,.024],[-.015,.71,.024],[.025,.72,.024],[.06,.74,.022],[-.04,.78,.024],[.0,.77,.024],[.04,.79,.022]],
    p: { LU: { line: [[-.19,.45],[-.15,.56],[-.11,.67],[-.075,.8],[-.07,1]], pts: [['LU-11', -.19, .45], ['LU-10', -.12, .645], ['LU-9', -.075, .8]] }, HT: { line: [[.12,.23],[.095,.4],[.082,.55],[.075,.8],[.07,1]], pts: [['HT-9', .12, .23], ['HT-8', .082, .55], ['HT-7', .075, .81]] } } },
};
const limb = kind => (g, w, h, t, u, T) => {
  g.fillStyle = '#020c1c'; g.fillRect(0, 0, w, h); const L = LIMB[kind], M = L.p[T.o.ch], H = Math.min(h * .94, w * 1.15);
  for (const s of [-1, 1]) {
    // Inner side of each foot or hand faces the middle.
    const X = x => w / 2 + s * H * .215 + s * x * H, Y = y => h * .03 + y * H, P = p => [X(p[0]), Y(p[1])];
    curve(g, L.out.map(P), true); const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, 'rgba(90,170,220,.42)'); q.addColorStop(1, 'rgba(30,80,130,.25)'); g.fillStyle = q; g.fill(); g.strokeStyle = '#7cc7ee'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(214,230,244,.8)'; g.strokeStyle = '#fff'; g.lineWidth = 1.2;
    L.blobs.forEach(b => { g.beginPath(); g.ellipse(X(b[0]), Y(b[1]), b[2] * H, b[2] * H * .85, 0, 0, TAU); g.fill(); g.stroke(); });
    L.d.forEach((d, k) => { for (let i = 0; i < 3; i++) { const A = P(d[i]), B = P(d[i + 1]), m = .06; bone(g, A[0] + (B[0] - A[0]) * m, A[1] + (B[1] - A[1]) * m, B[0] - (B[0] - A[0]) * m, B[1] - (B[1] - A[1]) * m, H * (.0135 - i * .002) * (k ? 1 : 1.3)); } });
    if (M) { flow(g, M.line.map(P), CHUE[T.o.ch], t); M.pts.forEach(p => tagPoint(g, p[0], X(p[1]), Y(p[2]), T.o.ch === 'LU' || T.o.ch === 'KI' ? s : -s)); }
    label(g, s < 0 ? 'Left' : 'Right', s < 0 ? 14 : w - 14, h - 16, 14, '#cfe6ff', s < 0 ? 'left' : 'right');
  }
};

/* ---------- Sequences ---------- */
const STAGES = [
  [7, chladni, T => ['CHLADNI SAND', 'NOTE: ' + T.notes[0]], () => ['Sand', 'Grains settle on the lines of a vibrating plate that stay still.']],
  [5, notes, T => ['THE 12 NOTES', 'THIS ONE: ' + T.notes[0]], () => ['Notes', 'All twelve notes, joined in fifths. The larger dots are the five you hear.']],
  [5, form, T => [T.o.solid.toUpperCase(), T.o.el.toUpperCase() + ' ELEMENT'], T => [T.o.solid, `The solid paired here with ${T.o.el.toLowerCase()}, the element of the ${T.o.id} in Chinese tradition.`]],
  [5, blocks, T => ['BUILDING BLOCKS', ''], () => ['Building blocks', 'The same shape repeats at a smaller scale.']],
  [4, meshView(0, 0, 0), T => ['WATER LATTICE', ''], () => ['Lattice', 'Hexagons, the pattern water makes when it freezes.']],
  [5, meshView(0, 1, 1), T => ['FASCIA', ''], () => ['Fascia', 'The grid relaxes into a web, like the connective tissue around muscles and organs.']],
  [5, meshView(1, 1, 2), T => ['CELLS', ''], () => ['Cells', 'Cells fill the spaces in the web.']],
  [5, tissue, T => ['TISSUE', ''], () => ['Tissue', 'Cells gather into the outline of the organ.']],
  [5, whole, T => [T.o.name.toUpperCase(), ''], T => [T.o.name, 'The finished form.']],
  [8, skin, T => ['UNDER THE SKIN', ''], () => ['Under the skin', 'Back out through the layers above it.']],
];
function sequence(n) {
  const L = STAGES.slice(0, n), tot = L.reduce((a, s) => a + s[0], 0);
  const at = t => { t = ((t % tot) + tot) % tot; let i = 0; while (t >= L[i][0]) t -= L[i++][0]; return { i, s: t, u: t / L[i][0] }; };
  const start = i => L.slice(0, i).reduce((a, s) => a + s[0], 0);
  const draw = (g, w, h, t, u0, T, S) => { const { i, s, u } = at(t), D = L[i][0], soft = i > 3 && i < 7; L[i][1](g, w, h, t, u, T, S); const f = Math.max((i > 4 && i < 7) ? 0 : 1 - s / .5, (i === 4 || i === 5) ? 0 : 1 - (D - s) / .5); if (f > 0) { g.globalAlpha = clamp(f); backdrop(g, w, h); g.globalAlpha = 1; } };
  return { at, start, draw, L };
}
