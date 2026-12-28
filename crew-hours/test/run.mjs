// Starts the real Worker against a throwaway local database and checks the rules that protect money.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir = mkdtempSync(join(tmpdir(), 'crew-')), port = 8799, base = `http://localhost:${port}`;
execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', dir], { stdio: 'ignore', env: { ...process.env, CI: '1' } });
const server = spawn('npx', ['wrangler', 'dev', '--port', port, '--persist-to', dir, '--var', 'ADMIN_PASSWORD:test-pass'], { stdio: 'ignore', detached: true });
let cookie = '';
const req = async (method, path, body, headers = {}) => {
  const res = await fetch(base + path, { method, headers: { 'content-type': 'application/json', cookie, ...headers }, body: method === 'GET' ? undefined : JSON.stringify(body ?? {}) });
  return { status: res.status, headers: res.headers, data: await res.json().catch(() => null) };
};
const ok = async (...a) => { const r = await req(...a); assert.equal(r.status, 200, `${a[0]} ${a[1]}: ${JSON.stringify(r.data)}`); return r.data; };
const code = async (status, ...a) => assert.equal((await req(...a)).status, status, `${a[0]} ${a[1]}`);
const state = () => ok('GET', '/api/admin/state?from=2026-01-01&to=2026-12-31');
const shift = (o = {}) => ({ site_id: 1, work_date: '2026-06-01', start_time: '08:00', end_time: '16:30', break_min: 30, note: 'private note', ...o });

try {
  for (let i = 0; ; i++) { try { await fetch(base); break; } catch { if (i > 60) throw new Error('server did not start'); await new Promise((r) => setTimeout(r, 500)); } }

  await code(401, 'GET', '/api/admin/state?from=2026-01-01&to=2026-12-31');
  await code(401, 'POST', '/api/login', { password: 'wrong' });
  const login = await req('POST', '/api/login', { password: 'test-pass' });
  assert.match(login.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  cookie = login.headers.get('set-cookie').split(';')[0];
  await code(415, 'POST', '/api/admin/clients', { name: 'x' }, { 'content-type': 'text/plain' });

  await ok('POST', '/api/admin/clients', { name: 'Client A' });
  await ok('POST', '/api/admin/sites', { name: 'Site 1', client_id: 1 });
  for (const name of ['Ann', 'Bob']) await ok('POST', '/api/admin/workers', { name, pay_cents: 3000, bill_cents: 5550 });
  await ok('PUT', '/api/admin/settings', { business: 'Biz', tax_name: 'GST', tax_bp: 500 });
  const [ann, bob] = (await state()).workers.map((w) => `/api/w/${w.token}`);

  // A worker reports; a retry with the same id must not double it.
  const id = crypto.randomUUID();
  await ok('PUT', `${ann}/entries/${id}`, shift());
  await ok('PUT', `${ann}/entries/${id}`, shift());
  let s = await state();
  assert.equal(s.pending.length, 1); assert.equal(s.pending[0].minutes, 480);
  assert.ok(!JSON.stringify(await ok('GET', ann)).includes('5550'), 'workers never see the client rate');

  // Workers cannot touch each other's hours.
  await code(409, 'PUT', `${bob}/entries/${id}`, shift());
  await code(409, 'DELETE', `${bob}/entries/${id}`);

  // Bad input.
  await code(400, 'PUT', `${ann}/entries/${crypto.randomUUID()}`, shift({ work_date: '2026-02-30' }));
  await code(400, 'PUT', `${ann}/entries/${crypto.randomUUID()}`, shift({ work_date: '2099-01-01' }));
  await code(400, 'PUT', `${ann}/entries/${crypto.randomUUID()}`, shift({ end_time: '08:20' }));
  await code(400, 'PUT', `${ann}/entries/${crypto.randomUUID()}`, shift({ site_id: 99 }));

  // An edit made after the owner looked is not approved unseen.
  const seen = { id, updated_at: s.pending[0].updated_at };
  await new Promise((r) => setTimeout(r, 5));
  await ok('PUT', `${ann}/entries/${id}`, shift({ end_time: '18:30' }));
  assert.equal((await ok('POST', '/api/admin/entries/approve', { entries: [seen] })).approved, 0);
  s = await state();
  assert.equal((await ok('POST', '/api/admin/entries/approve', { entries: s.pending })).approved, 1);
  await code(409, 'PUT', `${ann}/entries/${id}`, shift());
  await code(409, 'DELETE', `${ann}/entries/${id}`);

  // Raising a rate leaves approved hours alone.
  await ok('PUT', '/api/admin/workers/1', { name: 'Ann', pay_cents: 9000, bill_cents: 9900, active: true });
  s = await state();
  assert.equal(s.entries[0].pay_cents, 3000); assert.equal(s.owed[0].cents, 30000);

  // Overnight shift for Bob, left pending so it must stay off the bill.
  await ok('PUT', `${bob}/entries/${crypto.randomUUID()}`, shift({ start_time: '22:00', end_time: '02:20', break_min: 0 }));
  assert.equal((await state()).pending[0].minutes, 260);

  // Billing: 10 h at 55.50 = 555.00, plus 5% = 582.75.
  const bill = { client_id: 1, from: '2026-06-01', to: '2026-06-30', today: '2026-07-01' };
  const p = await ok('POST', '/api/admin/statements/preview', bill);
  assert.equal(p.total_cents, 58275); assert.equal(p.pending, 1);
  await code(409, 'POST', '/api/admin/statements', { ...bill, expected_cents: 1 });
  const both = await Promise.all([1, 2].map(() => req('POST', '/api/admin/statements', { ...bill, expected_cents: 58275 })));
  assert.equal(both.filter((r) => r.status === 200).length, 1, 'the same hours are billed once');
  s = await state();
  assert.equal(s.statements.length, 1);
  await code(409, 'DELETE', `/api/admin/entries/${id}`);
  const link = `/api/s/${s.statements[0].token}`;
  const seenByClient = JSON.stringify((await req('GET', link, null, { cookie: '' })).data);
  assert.ok(!/3000|pay|private note/.test(seenByClient), 'the client never sees pay or notes');
  await ok('DELETE', `/api/admin/statements/${s.statements[0].id}`);
  await code(404, 'GET', link);
  assert.equal((await state()).entries.find((e) => e.id === id).statement_id, null);

  // Paying the crew.
  await code(409, 'POST', '/api/admin/payouts', { worker_id: 1, expected_cents: 5 });
  await ok('POST', '/api/admin/payouts', { worker_id: 1, expected_cents: 30000 });
  assert.equal((await state()).owed.length, 0);
  await ok('DELETE', '/api/admin/payouts/1');
  assert.equal((await state()).owed[0].cents, 30000);

  // A missing rate cannot be locked in, and adding it later repairs shifts standing at $0.
  await ok('POST', '/api/admin/workers', { name: 'Cy', pay_cents: 0, bill_cents: 0 });
  s = await state();
  const cy = s.workers.find((w) => w.name === 'Cy'), cyId = crypto.randomUUID();
  const cyNow = async () => (await state()).entries.find((e) => e.id === cyId);
  await ok('PUT', `/api/w/${cy.token}/entries/${cyId}`, shift());
  assert.equal((await ok('POST', '/api/admin/entries/approve', { entries: [await cyNow()] })).approved, 0);
  await ok('PUT', `/api/admin/entries/${cyId}`, shift({ worker_id: cy.id, pay_cents: 0, bill_cents: 0 }));
  await ok('PUT', `/api/admin/workers/${cy.id}`, { name: 'Cy', pay_cents: 2000, bill_cents: 4000, active: true });
  let c = await cyNow();
  assert.deepEqual([c.status, c.pay_cents, c.bill_cents], ['approved', 2000, 4000]);
  await ok('PUT', `/api/admin/workers/${cy.id}`, { name: 'Cy', pay_cents: 2500, bill_cents: 4500, active: true });
  c = await cyNow();
  assert.deepEqual([c.pay_cents, c.bill_cents], [2000, 4000], 'a real rate stays locked');
  await ok('DELETE', `/api/admin/entries/${cyId}`);

  // Clocking in, and links that stop working.
  await ok('POST', `${bob}/timer`, { site_id: 1 });
  assert.equal((await state()).timers.length, 1);
  await ok('PUT', '/api/admin/workers/2', { name: 'Bob', pay_cents: 1, bill_cents: 1, active: false });
  await code(404, 'GET', bob);
  assert.equal((await state()).timers.length, 0);
  await ok('POST', '/api/admin/workers/1/link');
  await code(404, 'GET', ann);

  await ok('POST', '/api/admin/logout');
  await code(401, 'GET', '/api/admin/state?from=2026-01-01&to=2026-12-31');
  for (let i = 0; i < 10; i++) await req('POST', '/api/login', { password: 'nope' });
  await code(429, 'POST', '/api/login', { password: 'test-pass' });
  console.log('All checks passed.');
} finally {
  process.kill(-server.pid);
  rmSync(dir, { recursive: true, force: true });
}
