// Crew Hours: one Worker serves the control panel, each worker's page and client statements.
import files from './files.gen.js';

const SESSION_DAYS = 30;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX = 10;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const fail = (status, message) => { throw new HttpError(status, message); };

const now = () => new Date().toISOString();
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers },
  });

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const newToken = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const digest = (text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(request, env, url);
      return page(request, url);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Something went wrong on the server. Try again in a minute.' }, 500);
    }
  },
};

function page(request, url) {
  let path = url.pathname;
  if (path === '/') path = '/index.html';
  else if (/^\/w\/[0-9a-f]{32}$/.test(path)) path = '/worker.html';
  else if (/^\/s\/[0-9a-f]{32}$/.test(path)) path = '/statement.html';
  const file = Object.hasOwn(files, path) ? files[path] : null;
  if (!file) return new Response('Page not found', { status: 404 });
  const headers = {
    'content-type': file.type,
    etag: file.etag,
    'cache-control': path.startsWith('/fonts/') ? 'public, max-age=31536000' : 'no-cache',
    // Links carry the access token, so never leak them to other sites or search engines.
    'referrer-policy': 'no-referrer',
    'x-robots-tag': 'noindex, nofollow',
    'x-content-type-options': 'nosniff',
    'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  };
  // Cloudflare may weaken the tag to W/"..." when it compresses the page.
  if ((request.headers.get('if-none-match') || '').includes(file.etag)) return new Response(null, { status: 304, headers });
  return new Response(Uint8Array.from(atob(file.body), (c) => c.charCodeAt(0)), { headers });
}

async function api(request, env, url) {
  const method = request.method;
  const parts = url.pathname.split('/').slice(2);
  let body = {};
  if (method !== 'GET') {
    // Requiring JSON also stops other websites from posting forms at us.
    if (!(request.headers.get('content-type') || '').includes('application/json')) fail(415, 'Send JSON.');
    body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) fail(400, 'That request was not readable.');
  }
  if (parts[0] === 'login' && method === 'POST') return login(request, env, body);
  if (parts[0] === 'w') return workerApi(env.DB, method, parts, body);
  if (parts[0] === 's' && method === 'GET') return statementApi(env.DB, parts[1]);
  if (parts[0] === 'admin') {
    await requireAdmin(request, env);
    return adminApi(request, env, url, method, parts.slice(1), body);
  }
  return fail(404, 'Not found.');
}

/* ---------- Owner sign-in ---------- */

// The password is part of the stored id, so changing the password signs everyone out.
const sessionId = async (env, token) => hex(await digest(`${token}:${env.ADMIN_PASSWORD}`));

const cookie = (request, value, maxAge) =>
  `session=${value}; Path=/api; HttpOnly; SameSite=Strict; Max-Age=${maxAge}` +
  (new URL(request.url).protocol === 'https:' ? '; Secure' : '');

const readCookie = (request) =>
  /(?:^|;\s*)session=([0-9a-f]{32})/.exec(request.headers.get('cookie') || '')?.[1];

async function login(request, env, body) {
  if (!env.ADMIN_PASSWORD) fail(503, 'No owner password is set yet. Add the ADMIN_PASSWORD secret in Cloudflare.');
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const t = Date.now();
  // Record first and count after, so parallel guesses cannot slip past the limit.
  const [, , tries] = await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE at < ?').bind(t - LOGIN_WINDOW_MS),
    env.DB.prepare('INSERT INTO login_attempts (ip, at) VALUES (?, ?)').bind(ip, t),
    env.DB.prepare('SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ?').bind(ip),
  ]);
  if (tries.results[0].n > LOGIN_MAX) fail(429, 'Too many tries. Wait 15 minutes, then try again.');
  const [a, b] = await Promise.all([digest(String(body.password ?? '')), digest(env.ADMIN_PASSWORD)]);
  if (!crypto.subtle.timingSafeEqual(a, b)) fail(401, 'That password is not right.');
  const token = newToken();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM login_attempts WHERE ip = ?').bind(ip),
    env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(t),
    env.DB.prepare('INSERT INTO sessions (id, expires_at) VALUES (?, ?)')
      .bind(await sessionId(env, token), t + SESSION_DAYS * 864e5),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': cookie(request, token, SESSION_DAYS * 86400) });
}

async function requireAdmin(request, env) {
  const token = readCookie(request);
  if (!token || !env.ADMIN_PASSWORD) fail(401, 'Sign in first.');
  const row = await env.DB.prepare('SELECT 1 FROM sessions WHERE id = ? AND expires_at > ?')
    .bind(await sessionId(env, token), Date.now()).first();
  if (!row) fail(401, 'Sign in first.');
}

/* ---------- Checking what people type ---------- */

function text(value, label, { max = 200, required = false } = {}) {
  const s = String(value ?? '').trim();
  if (required && !s) fail(400, `${label} is missing.`);
  if (s.length > max) fail(400, `${label} is too long (${max} characters at most).`);
  return s;
}
function int(value, label, min, max) {
  if (!Number.isInteger(value) || value < min || value > max) fail(400, `${label} is not valid.`);
  return value;
}
function date(value, label = 'The date') {
  const s = String(value ?? '');
  const d = new Date(`${s}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(d) || d.toISOString().slice(0, 10) !== s) fail(400, `${label} is not valid.`);
  return s;
}
function clock(value, label) {
  const s = String(value ?? '');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) fail(400, `${label} is not valid.`);
  return s;
}
const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

function entryFields(body) {
  const work_date = date(body.work_date);
  // One day of slack covers workers whose local date is ahead of UTC.
  if (work_date > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) fail(400, 'That date is in the future.');
  const start_time = clock(body.start_time, 'The start time');
  const end_time = clock(body.end_time, 'The finish time');
  const break_min = int(body.break_min ?? 0, 'The break', 0, 600);
  let span = toMin(end_time) - toMin(start_time);
  if (span === 0) fail(400, 'Start and finish are the same time.');
  if (span < 0) span += 1440; // finished after midnight
  const minutes = span - break_min;
  if (minutes <= 0) fail(400, 'The break is longer than the shift.');
  return { work_date, start_time, end_time, break_min, minutes, note: text(body.note, 'The note', { max: 500 }) };
}
const uuid = (value) =>
  /^[0-9a-f-]{36}$/.test(String(value)) ? String(value) : fail(400, 'That entry id is not valid.');

/* ---------- Worker's own page (private link, no password) ---------- */

// Workers get their own pay only. Client rates never leave through this route.
async function workerApi(db, method, parts, body) {
  const worker = await db.prepare('SELECT * FROM workers WHERE token = ? AND active = 1').bind(parts[1] ?? '').first();
  if (!worker) fail(404, 'This link is not active any more. Ask for a new one.');
  const action = parts[2];

  if (method === 'GET' && !action) {
    const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    const [sites, entries, timer] = await db.batch([
      db.prepare('SELECT id, name, address FROM sites WHERE active = 1 ORDER BY name'),
      db.prepare(`SELECT e.id, e.site_id, s.name AS site, e.work_date, e.start_time, e.end_time, e.break_min,
          e.minutes, e.note, e.status, e.payout_id IS NOT NULL AS paid, COALESCE(e.pay_cents, ?1) AS pay_cents
        FROM entries e JOIN sites s ON s.id = e.site_id
        WHERE e.worker_id = ?2 AND e.work_date >= ?3 ORDER BY e.work_date DESC, e.start_time DESC`)
        .bind(worker.pay_cents, worker.id, since),
      db.prepare('SELECT site_id, started_at FROM timers WHERE worker_id = ?').bind(worker.id),
    ]);
    const business = await db.prepare("SELECT value FROM settings WHERE key = 'business'").first('value');
    return json({
      name: worker.name, pay_cents: worker.pay_cents, business: business || '',
      sites: sites.results, entries: entries.results, timer: timer.results[0] ?? null,
    });
  }

  const activeSite = async () => {
    const id = int(body.site_id, 'The job site', 1, 1e9);
    if (!await db.prepare('SELECT 1 FROM sites WHERE id = ? AND active = 1').bind(id).first()) fail(400, 'That job site is closed. Pick another one.');
    return id;
  };

  if (action === 'timer' && method === 'POST') {
    await db.prepare('INSERT INTO timers (worker_id, site_id, started_at) VALUES (?, ?, ?) ON CONFLICT (worker_id) DO NOTHING')
      .bind(worker.id, await activeSite(), now()).run();
    return json({ ok: true });
  }
  if (action === 'timer' && method === 'DELETE') {
    await db.prepare('DELETE FROM timers WHERE worker_id = ?').bind(worker.id).run();
    return json({ ok: true });
  }
  if (action === 'entries' && method === 'PUT') {
    const id = uuid(parts[3]);
    const f = entryFields(body);
    const site = await activeSite();
    // The phone picks the id, so a retry on bad signal updates the entry and never doubles it.
    const save = db.prepare(`INSERT INTO entries (id, worker_id, site_id, work_date, start_time, end_time, break_min, minutes, note, updated_at)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)
        ON CONFLICT (id) DO UPDATE SET site_id = ?3, work_date = ?4, start_time = ?5, end_time = ?6, break_min = ?7,
          minutes = ?8, note = ?9, updated_at = ?10
        WHERE entries.worker_id = ?2 AND entries.status = 'pending'`)
      .bind(id, worker.id, site, f.work_date, f.start_time, f.end_time, f.break_min, f.minutes, f.note, now());
    const saved = await save.run();
    if (!saved.meta.changes) fail(409, 'These hours are already approved, so they are locked. Ask the office to change them.');
    if (body.clear_timer === true) await db.prepare('DELETE FROM timers WHERE worker_id = ?').bind(worker.id).run();
    return json({ ok: true });
  }
  if (action === 'entries' && method === 'DELETE') {
    const r = await db.prepare("DELETE FROM entries WHERE id = ? AND worker_id = ? AND status = 'pending'")
      .bind(uuid(parts[3]), worker.id).run();
    if (!r.meta.changes) fail(409, 'These hours are already approved, so they are locked.');
    return json({ ok: true });
  }
  return fail(404, 'Not found.');
}

/* ---------- Client statement (private link) ---------- */

async function statementApi(db, token) {
  const row = await db.prepare('SELECT id, snapshot, paid_at FROM statements WHERE token = ?').bind(token ?? '').first();
  if (!row) fail(404, 'This statement is no longer available. Ask for an up-to-date link.');
  return json({ ...JSON.parse(row.snapshot), number: row.id, paid: !!row.paid_at });
}

/* ---------- Control panel ---------- */

const ENTRY_SELECT = `SELECT e.id, e.worker_id, e.site_id, e.work_date, e.start_time, e.end_time, e.break_min, e.minutes,
    e.note, e.status, e.statement_id, e.payout_id, e.updated_at,
    COALESCE(e.pay_cents, w.pay_cents) AS pay_cents, COALESCE(e.bill_cents, w.bill_cents) AS bill_cents
  FROM entries e JOIN workers w ON w.id = e.worker_id`;

const LOCKED = 'These hours are already on a statement or paid out. Undo that first.';
const cost = (minutes, cents) => Math.round((minutes * cents) / 60);

async function adminApi(request, env, url, method, parts, body) {
  const db = env.DB;
  const [kind, id, sub] = parts;
  const rowId = () => int(Number(id), 'The id', 1, 1e9);
  const RATE_MAX = 100000;

  if (kind === 'state' && method === 'GET') {
    return json(await state(db, date(url.searchParams.get('from')), date(url.searchParams.get('to'))));
  }
  if (kind === 'logout' && method === 'POST') {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(await sessionId(env, readCookie(request))).run();
    return json({ ok: true }, 200, { 'set-cookie': cookie(request, '', 0) });
  }
  if (kind === 'settings' && method === 'PUT') {
    const values = {
      business: text(body.business, 'The business name', { max: 100 }),
      tax_name: text(body.tax_name, 'The tax name', { max: 20 }),
      tax_bp: String(int(body.tax_bp, 'The tax rate', 0, 5000)),
    };
    await db.batch(Object.entries(values).map(([k, v]) =>
      db.prepare('INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT (key) DO UPDATE SET value = ?2').bind(k, v)));
    return json({ ok: true });
  }

  if (kind === 'workers') {
    if (method === 'POST' && sub === 'link') {
      await db.prepare('UPDATE workers SET token = ? WHERE id = ?').bind(newToken(), rowId()).run();
      return json({ ok: true });
    }
    const v = [
      text(body.name, 'The name', { max: 80, required: true }), text(body.skills, 'Skills'),
      text(body.phone, 'The phone number', { max: 40 }),
      int(body.pay_cents, 'The pay rate', 0, RATE_MAX), int(body.bill_cents, 'The client rate', 0, RATE_MAX),
    ];
    if (method === 'POST') {
      await db.prepare('INSERT INTO workers (name, skills, phone, pay_cents, bill_cents, token) VALUES (?, ?, ?, ?, ?, ?)').bind(...v, newToken()).run();
      return json({ ok: true });
    }
    if (method === 'PUT') {
      const worker = rowId();
      const active = body.active ? 1 : 0;
      const [, , , pay, bill] = v;
      // A rate that was missing until now also fills in that person's approved shifts that stand at $0.
      const fill = (col, rate, taken) => db.prepare(`UPDATE entries SET ${col} = ?1, updated_at = ?2
        WHERE worker_id = ?3 AND status = 'approved' AND ${col} = 0 AND ${taken} IS NULL
          AND ?1 > 0 AND (SELECT ${col} FROM workers WHERE id = ?3) = 0`).bind(rate, now(), worker);
      const steps = [fill('pay_cents', pay, 'payout_id'), fill('bill_cents', bill, 'statement_id'), db.prepare('UPDATE workers SET name = ?, skills = ?, phone = ?, pay_cents = ?, bill_cents = ?, active = ? WHERE id = ?').bind(...v, active, worker)];
      if (!active) steps.push(db.prepare('DELETE FROM timers WHERE worker_id = ?').bind(worker));
      await db.batch(steps);
      return json({ ok: true });
    }
  }

  if (kind === 'clients') {
    const v = [text(body.name, 'The client name', { max: 100, required: true }), text(body.email, 'The email')];
    if (method === 'POST') {
      const r = await db.prepare('INSERT INTO clients (name, email) VALUES (?, ?)').bind(...v).run();
      return json({ id: r.meta.last_row_id });
    }
    if (method === 'PUT') {
      await db.prepare('UPDATE clients SET name = ?, email = ? WHERE id = ?').bind(...v, rowId()).run();
      return json({ ok: true });
    }
  }

  if (kind === 'sites') {
    const v = [
      text(body.name, 'The job site name', { max: 100, required: true }), text(body.address, 'The address'),
      int(body.client_id, 'The client', 1, 1e9),
    ];
    if (method === 'POST') {
      await db.prepare('INSERT INTO sites (name, address, client_id) VALUES (?, ?, ?)').bind(...v).run();
      return json({ ok: true });
    }
    if (method === 'PUT') {
      await db.prepare('UPDATE sites SET name = ?, address = ?, client_id = ?, active = ? WHERE id = ?').bind(...v, body.active ? 1 : 0, rowId()).run();
      return json({ ok: true });
    }
  }

  if (kind === 'entries') {
    if (method === 'POST' && id === 'approve') {
      if (!Array.isArray(body.entries) || body.entries.length > 1000) fail(400, 'Nothing to approve.');
      // Shifts without a rate are skipped: approving them would lock in $0.
      // updated_at must match what was on screen, so an edit made meanwhile is not approved unseen.
      const r = await db.prepare(`UPDATE entries SET status = 'approved', updated_at = ?1,
          pay_cents = COALESCE(pay_cents, (SELECT pay_cents FROM workers WHERE id = entries.worker_id)),
          bill_cents = COALESCE(bill_cents, (SELECT bill_cents FROM workers WHERE id = entries.worker_id))
        WHERE status = 'pending' AND EXISTS (SELECT 1 FROM json_each(?2) j
          WHERE j.value ->> '$.id' = entries.id AND j.value ->> '$.updated_at' = entries.updated_at)
        AND EXISTS (SELECT 1 FROM workers w WHERE w.id = entries.worker_id
          AND COALESCE(entries.pay_cents, w.pay_cents) > 0 AND COALESCE(entries.bill_cents, w.bill_cents) > 0)`)
        .bind(now(), JSON.stringify(body.entries)).run();
      return json({ approved: r.meta.changes });
    }
    if (method === 'POST' && sub === 'unapprove') {
      const r = await db.prepare(`UPDATE entries SET status = 'pending', pay_cents = NULL, bill_cents = NULL, updated_at = ?
        WHERE id = ? AND statement_id IS NULL AND payout_id IS NULL`).bind(now(), uuid(id)).run();
      if (!r.meta.changes) fail(409, LOCKED);
      return json({ ok: true });
    }
    if (method === 'DELETE') {
      const r = await db.prepare('DELETE FROM entries WHERE id = ? AND statement_id IS NULL AND payout_id IS NULL').bind(uuid(id)).run();
      if (!r.meta.changes) fail(409, LOCKED);
      return json({ ok: true });
    }
    if (method === 'PUT') {
      // The owner's own entries and corrections need no second approval.
      const f = entryFields(body);
      const r = await db.prepare(`INSERT INTO entries (id, worker_id, site_id, work_date, start_time, end_time, break_min, minutes, note, pay_cents, bill_cents, updated_at, status)
          VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, 'approved')
          ON CONFLICT (id) DO UPDATE SET worker_id = ?2, site_id = ?3, work_date = ?4, start_time = ?5, end_time = ?6, break_min = ?7,
            minutes = ?8, note = ?9, pay_cents = ?10, bill_cents = ?11, updated_at = ?12, status = 'approved'
          WHERE entries.statement_id IS NULL AND entries.payout_id IS NULL`)
        .bind(uuid(id), int(body.worker_id, 'The worker', 1, 1e9), int(body.site_id, 'The job site', 1, 1e9), f.work_date, f.start_time, f.end_time,
          f.break_min, f.minutes, f.note, int(body.pay_cents, 'The pay rate', 0, RATE_MAX), int(body.bill_cents, 'The client rate', 0, RATE_MAX), now()).run();
      if (!r.meta.changes) fail(409, LOCKED);
      return json({ ok: true });
    }
  }

  if (kind === 'payouts') {
    if (method === 'POST') {
      const worker = int(body.worker_id, 'The worker', 1, 1e9);
      const { results } = await db.prepare(`${ENTRY_SELECT} WHERE e.worker_id = ? AND e.status = 'approved' AND e.payout_id IS NULL`).bind(worker).all();
      const total = results.reduce((n, e) => n + cost(e.minutes, e.pay_cents), 0);
      if (!results.length || total !== body.expected_cents) fail(409, 'The amount has just changed. Check it and try again.');
      const made = await db.prepare('INSERT INTO payouts (worker_id, minutes, total_cents, created_at) VALUES (?, ?, ?, ?)')
        .bind(worker, results.reduce((n, e) => n + e.minutes, 0), total, now()).run();
      await claim(db, 'payout', made.meta.last_row_id, results);
      return json({ ok: true });
    }
    if (method === 'DELETE') return release(db, 'payout', rowId());
  }

  if (kind === 'statements') {
    if (method === 'POST') {
      const { snapshot, entries, pending } = await buildStatement(db, body);
      snapshot.issued = date(body.today); // the owner's date, the same for every reader
      if (id === 'preview') return json({ ...snapshot, pending });
      if (!entries.length) fail(400, 'There are no approved, unbilled hours in those dates.');
      if (snapshot.total_cents !== body.expected_cents) fail(409, 'The hours have just changed. Check the preview again.');
      const made = await db.prepare('INSERT INTO statements (client_id, token, snapshot, total_cents, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(body.client_id, newToken(), JSON.stringify(snapshot), snapshot.total_cents, now()).run();
      await claim(db, 'statement', made.meta.last_row_id, entries);
      return json({ id: made.meta.last_row_id });
    }
    if (method === 'PUT') {
      await db.prepare('UPDATE statements SET paid_at = ? WHERE id = ?').bind(body.paid ? now() : null, rowId()).run();
      return json({ ok: true });
    }
    if (method === 'DELETE') return release(db, 'statement', rowId());
  }
  return fail(404, 'Not found.');
}

// Ties entries to a new statement or payout. If any was taken meanwhile, everything is undone,
// so the same hours can never be billed or paid twice.
async function claim(db, kind, id, entries) {
  const list = JSON.stringify(entries.map((e) => ({ id: e.id, u: e.updated_at })));
  const r = await db.prepare(`UPDATE entries SET ${kind}_id = ?1 WHERE ${kind}_id IS NULL AND status = 'approved'
    AND EXISTS (SELECT 1 FROM json_each(?2) j WHERE j.value ->> '$.id' = entries.id AND j.value ->> '$.u' = entries.updated_at)`)
    .bind(id, list).run();
  if (r.meta.changes !== entries.length) {
    await release(db, kind, id);
    fail(409, 'The hours have just changed. Check them and try again.');
  }
}
async function release(db, kind, id) {
  await db.batch([
    db.prepare(`UPDATE entries SET ${kind}_id = NULL WHERE ${kind}_id = ?`).bind(id),
    db.prepare(`DELETE FROM ${kind}s WHERE id = ?`).bind(id),
  ]);
  return json({ ok: true });
}

async function buildStatement(db, body) {
  const client = await db.prepare('SELECT name FROM clients WHERE id = ?').bind(int(body.client_id, 'The client', 1, 1e9)).first();
  if (!client) fail(400, 'Pick a client.');
  const from = date(body.from), to = date(body.to);
  if (from > to) fail(400, 'The first date is after the last date.');
  const siteId = body.site_id ? int(body.site_id, 'The job site', 1, 1e9) : null;
  const { results } = await db.prepare(`SELECT e.id, e.updated_at, e.status, e.work_date, e.start_time, e.end_time, e.break_min, e.minutes, e.note,
      e.bill_cents, w.name AS worker, s.id AS site_id, s.name AS site, s.address
    FROM entries e JOIN workers w ON w.id = e.worker_id JOIN sites s ON s.id = e.site_id
    WHERE s.client_id = ?1 AND e.work_date BETWEEN ?2 AND ?3 AND e.statement_id IS NULL AND (?4 IS NULL OR s.id = ?4)
    ORDER BY s.name, s.id, e.work_date, w.name, e.start_time`).bind(body.client_id, from, to, siteId).all();
  const entries = results.filter((e) => e.status === 'approved');
  const settings = await getSettings(db);
  const sites = [];
  for (const e of entries) {
    let site = sites.find((s) => s.id === e.site_id);
    if (!site) sites.push(site = { id: e.site_id, name: e.site, address: e.address, minutes: 0, cents: 0, lines: [] });
    const cents = cost(e.minutes, e.bill_cents);
    site.minutes += e.minutes;
    site.cents += cents;
    // Only what the client may see: no pay rates here, notes only when asked for.
    site.lines.push({
      date: e.work_date, worker: e.worker, start: e.start_time, end: e.end_time, break_min: e.break_min,
      minutes: e.minutes, rate_cents: e.bill_cents, cents, note: body.include_notes === true ? e.note : '',
    });
  }
  const subtotal = sites.reduce((n, s) => n + s.cents, 0);
  const tax = Math.round((subtotal * settings.tax_bp) / 10000);
  return {
    entries,
    pending: results.length - entries.length,
    snapshot: {
      business: settings.business, client: client.name, from, to, sites,
      minutes: sites.reduce((n, s) => n + s.minutes, 0), subtotal_cents: subtotal,
      tax_name: settings.tax_name, tax_bp: settings.tax_bp, tax_cents: tax, total_cents: subtotal + tax,
    },
  };
}

async function getSettings(db) {
  const { results } = await db.prepare('SELECT key, value FROM settings').all();
  const s = Object.fromEntries(results.map((r) => [r.key, r.value]));
  return { business: s.business || '', tax_name: s.tax_name || '', tax_bp: Number(s.tax_bp || 0) };
}

async function state(db, from, to) {
  const [workers, clients, sites, timers, entries, pending, owed, unbilled, statements, payouts] = (await db.batch([
    db.prepare('SELECT * FROM workers ORDER BY active DESC, name'),
    db.prepare('SELECT * FROM clients ORDER BY name'),
    db.prepare('SELECT * FROM sites ORDER BY active DESC, name'),
    db.prepare('SELECT * FROM timers ORDER BY started_at'),
    db.prepare(`${ENTRY_SELECT} WHERE e.work_date BETWEEN ? AND ? ORDER BY e.work_date DESC, e.start_time DESC`).bind(from, to),
    db.prepare(`${ENTRY_SELECT} WHERE e.status = 'pending' ORDER BY e.work_date, e.start_time LIMIT 1000`),
    db.prepare(`SELECT worker_id, SUM(minutes) AS minutes, SUM(CAST(ROUND(minutes * pay_cents / 60.0) AS INTEGER)) AS cents
      FROM entries WHERE status = 'approved' AND payout_id IS NULL GROUP BY worker_id`),
    db.prepare(`SELECT s.client_id, MIN(e.work_date) AS first, MAX(e.work_date) AS last, SUM(CAST(ROUND(e.minutes * e.bill_cents / 60.0) AS INTEGER)) AS cents
      FROM entries e JOIN sites s ON s.id = e.site_id WHERE e.status = 'approved' AND e.statement_id IS NULL GROUP BY s.client_id`),
    db.prepare('SELECT id, client_id, token, total_cents, created_at, paid_at FROM statements ORDER BY id DESC LIMIT 100'),
    db.prepare('SELECT * FROM payouts ORDER BY id DESC LIMIT 100'),
  ])).map((r) => r.results);
  return { settings: await getSettings(db), workers, clients, sites, timers, entries, pending, owed, unbilled, statements, payouts };
}
