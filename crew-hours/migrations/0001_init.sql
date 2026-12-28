-- Money is whole cents, time is whole minutes, dates are YYYY-MM-DD as the worker saw them.
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);

CREATE TABLE clients (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT ''
);

CREATE TABLE workers (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, skills TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '', pay_cents INTEGER NOT NULL, bill_cents INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1, token TEXT NOT NULL UNIQUE
);

CREATE TABLE sites (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL DEFAULT '',
  client_id INTEGER NOT NULL REFERENCES clients(id), active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE timers (
  worker_id INTEGER PRIMARY KEY REFERENCES workers(id),
  site_id INTEGER NOT NULL REFERENCES sites(id), started_at TEXT NOT NULL
);

-- What the client was sent, frozen at the moment it was made.
CREATE TABLE statements (
  id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER NOT NULL REFERENCES clients(id),
  token TEXT NOT NULL UNIQUE, snapshot TEXT NOT NULL, total_cents INTEGER NOT NULL,
  created_at TEXT NOT NULL, paid_at TEXT
);

CREATE TABLE payouts (
  id INTEGER PRIMARY KEY AUTOINCREMENT, worker_id INTEGER NOT NULL REFERENCES workers(id),
  minutes INTEGER NOT NULL, total_cents INTEGER NOT NULL, created_at TEXT NOT NULL
);

-- pay_cents / bill_cents stay NULL (= the worker's current rate) until approval locks them.
CREATE TABLE entries (
  id TEXT PRIMARY KEY, worker_id INTEGER NOT NULL REFERENCES workers(id),
  site_id INTEGER NOT NULL REFERENCES sites(id), work_date TEXT NOT NULL,
  start_time TEXT NOT NULL, end_time TEXT NOT NULL, break_min INTEGER NOT NULL DEFAULT 0,
  minutes INTEGER NOT NULL, note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved')),
  pay_cents INTEGER, bill_cents INTEGER,
  statement_id INTEGER REFERENCES statements(id), payout_id INTEGER REFERENCES payouts(id),
  updated_at TEXT NOT NULL
);
CREATE INDEX entries_date ON entries(work_date);
CREATE INDEX entries_worker ON entries(worker_id, work_date);
CREATE INDEX entries_status ON entries(status);

CREATE TABLE sessions (id TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL);
