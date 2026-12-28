import { html, $, $$, draw, call, money, cost, hours, isoDate, clockOf, addDays, monday, parseDate, day, time12, shiftMinutes, toast, busy } from '/shared.js';

const app = $('#app'), dialog = $('#dialog');
const today = () => isoDate(new Date());
const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
const cents = (dollars) => Math.round(Number(dollars) * 100);
const localDay = (iso) => day(isoDate(new Date(iso)));

const view = { period: 'recent', from: '', to: '', worker: 0, site: 0, showEntries: false, showPayouts: false };
let data, lastJson = '', timer;

function range() {
  const t = today(), d = parseDate(t);
  if (view.period === 'recent') return [addDays(t, -29), t];
  if (view.period === 'week') return [monday(t), addDays(monday(t), 6)];
  if (view.period === 'lastweek') return [addDays(monday(t), -7), addDays(monday(t), -1)];
  if (view.period === 'month') return [isoDate(new Date(d.getFullYear(), d.getMonth(), 1)), isoDate(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
  if (view.period === 'lastmonth') return [isoDate(new Date(d.getFullYear(), d.getMonth() - 1, 1)), isoDate(new Date(d.getFullYear(), d.getMonth(), 0))];
  return [view.from, view.to];
}

const worker = (id) => data.workers.find((w) => w.id === id);
const site = (id) => data.sites.find((s) => s.id === id);
const client = (id) => data.clients.find((c) => c.id === id);
const entry = (id) => data.pending.find((e) => e.id === id) || data.entries.find((e) => e.id === id);

/* ---------- Loading, and staying live ---------- */

let loadSeq = 0;
async function load({ announce = false } = {}) {
  const seq = ++loadSeq;
  const [from, to] = range();
  const next = await call('GET', `/api/admin/state?from=${from}&to=${to}`);
  if (seq !== loadSeq) return; // a newer request is already on its way
  const text = JSON.stringify([next, from, today()]);
  if (text === lastJson) return;
  if (announce && data) {
    const known = new Set(data.pending.map((e) => e.id));
    const fresh = next.pending.filter((e) => !known.has(e.id));
    data = next;
    if (fresh.length === 1) toast(`${worker(fresh[0].worker_id).name} sent ${hours(fresh[0].minutes)} at ${site(fresh[0].site_id).name}`);
    else if (fresh.length) toast(`${fresh.length} new time entries came in`);
  }
  data = next; lastJson = text;
  render();
}
function poll() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    if (!document.hidden) {
      try { await load({ announce: true }); $('#offline')?.setAttribute('hidden', ''); }
      catch (e) { if (e.status === 401) return signIn(); $('#offline')?.removeAttribute('hidden'); }
    }
    poll();
  }, 5000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && data) load({ announce: true }).catch(() => {}); });

function signIn() {
  clearTimeout(timer); data = null; lastJson = ''; dialog.close();
  draw(app, html`<main class="center"><h1>Crew hours</h1><form class="form"><label>Owner password<input type="password" name="password" autocomplete="current-password" required autofocus></label><button class="primary">Sign in</button></form><p class="soft small">Working on a crew? Open the private link you were sent instead.</p></main>`);
  $('form', app).onsubmit = (ev) => {
    ev.preventDefault();
    busy($('button', ev.target), async () => {
      await call('POST', '/api/login', { password: ev.target.elements.password.value });
      await load(); poll();
    });
  };
}

// Save, then show the result straight away.
const act = (button, work, done) => busy(button, async () => {
  try { await work(); } catch (e) {
    if (e.status === 401) signIn();
    if (e.status === 409) load().catch(() => {});
    throw e;
  }
  await load();
  if (done) toast(done);
  return true;
});

/* ---------- The page ---------- */

function render() {
  const open = data.workers.length && data.sites.length;
  draw(app, html`
    <header class="bar"><div><h1>${data.settings.business || 'Crew hours'}</h1>
      <nav aria-label="Sections"><a href="#totals">Totals</a><a href="#hours">Hours</a><a href="#approve">To approve${data.pending.length > 0 && ` (${data.pending.length})`}</a><a href="#crew">Crew${noRate().length > 0 && html` ${flag}<span class="count">${noRate().length}</span>`}</a><a href="#sites">Job sites</a><a href="#billing">Client bills</a></nav>
      <button data-do="settings">Settings</button><button data-do="logout">Sign out</button></div></header>
    <main class="panel"><p id="offline" class="tag alert" hidden>No connection. The numbers below may be out of date.</p>
      ${open ? html`${totals()}${attention()}${onSite()}${hoursSection()}${approve()}` : setup()}
      ${crew()}${sites()}${billing()}</main>`);
}

const setup = () => html`<section><div class="sheet pad"><h2>Set up in three steps</h2><ol class="steps">
  <li>${data.sites.length ? 'Job site added.' : html`Add a <a href="#sites">job site</a> and the client it is for.`}</li>
  <li>${data.workers.length ? 'Crew member added.' : html`Add each <a href="#crew">crew member</a> with what you pay them and what you charge for them.`}</li>
  <li>Text each person their private link. Their hours show up here within seconds.</li></ol></div></section>`;

/* ---------- Red flags for anything missing ---------- */

const flag = html`<svg class="flag" viewBox="0 0 16 16" role="img" aria-label="Missing"><path d="M3 1v14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 2h10l-3 3.5L14 9H4z" fill="currentColor"/></svg>`;
const noRate = () => data.workers.filter((w) => w.active && (!w.pay_cents || !w.bill_cents));
const missing = (w) => (!w.pay_cents && !w.bill_cents ? 'Rates missing' : !w.pay_cents ? 'Pay missing' : 'Client rate missing');
const unnamed = (x) => x.name.includes('(change name)');

function attention() {
  const fix = (action, id, label) => html`<button data-do="${action}" data-id="${id}">${label}</button>`;
  const rows = [];
  const w = noRate(), s = data.sites.filter((x) => x.active && unnamed(x)), c = data.clients.filter(unnamed);
  if (w.length) rows.push(html`<b>Hourly rate missing</b><span>Tap a name to add it.</span><div class="row">${w.map((x) => fix('edit-worker', x.id, x.name))}</div>`);
  if (s.length) rows.push(html`<b>Job site has no name</b><span>Your crew sees this name when they start work.</span><div class="row">${s.map((x) => fix('edit-site', x.id, 'Name the job site'))}</div>`);
  if (c.length) rows.push(html`<b>Client has no name</b><span>This name goes on their bill.</span><div class="row">${c.map((x) => fix('edit-client', x.id, 'Name the client'))}</div>`);
  if (!data.settings.business) rows.push(html`<b>Your business name is missing</b><span>It goes on client bills and crew pages.</span><div class="row">${fix('settings', '', 'Add business name')}</div>`);
  return rows.length > 0 && html`<section aria-label="Missing information"><div class="sheet missing">${rows.map((r) => html`<div>${flag}<div>${r}</div></div>`)}</div></section>`;
}

function onSite() {
  return html`<section aria-label="Working now"><div class="sheet live-list">${data.timers.length ? html`<b>Working now</b>${data.timers.map((t) =>
    html`<span><i></i><b>${worker(t.worker_id)?.name}</b> ${site(t.site_id)?.name} <span class="soft">since ${isoDate(new Date(t.started_at)) !== today() && `${localDay(t.started_at)}, `}${time12(clockOf(new Date(t.started_at)))}</span></span>`)}`
    : html`<span class="soft">Nobody is clocked in right now.</span>`}</div></section>`;
}

// Things worth a second look before approving.
function warnings(e) {
  const all = [...new Map([...data.entries, ...data.pending].map((x) => [x.id, x])).values()]
    .filter((x) => x.worker_id === e.worker_id && x.work_date === e.work_date);
  const out = [];
  if (!e.pay_cents || !e.bill_cents) out.push('No rate yet');
  if (sum(all, (x) => x.minutes) > 720) out.push('Over 12 hours that day');
  const span = (x) => [x.start_time, x.end_time < x.start_time ? '99:99' : x.end_time];
  const [a, b] = span(e);
  if (all.some((x) => { const [c, d] = span(x); return x.id !== e.id && a < d && c < b; })) out.push('Overlaps other hours');
  return out;
}

function approve() {
  const list = data.pending;
  return html`<section id="approve"><div class="row between"><h2>Hours to approve</h2>${list.length > 1 && html`<button class="primary" data-do="approve-all">Approve all ${list.length}</button>`}</div>
    <div class="sheet">${list.length ? html`<table class="stack"><thead><tr><th>Who</th><th>Where</th><th>When</th><th class="num">Hours</th><th class="num">You pay</th><th class="num">Client pays</th><th></th></tr></thead><tbody>
    ${list.map((e) => html`<tr><td><b>${worker(e.worker_id).name}</b>${warnings(e).map((w) => html`<br><span class="tag alert">${w}</span>`)}</td>
      <td>${site(e.site_id).name}${e.note && html`<br><span class="soft small">${e.note}</span>`}</td><td>${day(e.work_date)}<br><span class="soft small">${times(e)}</span></td>
      <td class="num" data-l="Hours">${hours(e.minutes)}</td><td class="num" data-l="You pay">${money(cost(e.minutes, e.pay_cents))}</td><td class="num" data-l="Client pays">${money(cost(e.minutes, e.bill_cents))}</td>
      <td class="actions"><button class="quiet" data-do="edit-entry" data-id="${e.id}">Change</button> <button data-do="approve" data-id="${e.id}">Approve</button></td></tr>`)}</tbody></table>`
    : html`<p class="empty">Nothing is waiting for you.</p>`}</div></section>`;
}
const times = (e) => `${time12(e.start_time)} to ${time12(e.end_time)}${e.break_min ? `, ${e.break_min} min break` : ''}`;

const shown = () => data.entries.filter((e) => (!view.worker || e.worker_id === view.worker) && (!view.site || e.site_id === view.site));

const PERIODS = { recent: 'Last 30 days', week: 'This week', lastweek: 'Last week', month: 'This month', lastmonth: 'Last month', custom: 'Pick dates' };

function totals() {
  const list = shown(), [from, to] = range();
  const mins = sum(list, (e) => e.minutes), pay = sum(list, (e) => cost(e.minutes, e.pay_cents)), bill = sum(list, (e) => cost(e.minutes, e.bill_cents));
  const label = [view.period === 'custom' ? `${day(from)} to ${day(to)}` : PERIODS[view.period], view.site && site(view.site).name, view.worker && worker(view.worker).name].filter(Boolean).join(', ');
  return html`<section id="totals"><div class="row between"><h2>Totals</h2><p><span class="soft">${label}</span> <a href="#hours">Change</a></p></div>
    <div class="sheet figures"><div><p class="soft">Hours worked</p><p class="big">${hours(mins)}</p></div><div><p class="soft">Client pays</p><p class="big">${money(bill)}</p></div>
      <div><p class="soft">You pay the crew</p><p class="big">${money(pay)}</p></div><div><p class="soft">Left for you</p><p class="big">${money(bill - pay)}</p></div></div>
    ${noCost(list)}</section>`;
}

function hoursSection() {
  const list = shown(), [from, to] = range();
  return html`<section id="hours"><div class="row between"><h2>Hours by job site</h2><p class="soft">${day(from)} to ${day(to)}</p></div>
    <div class="filters"><label>Period<select data-view="period">${Object.entries(PERIODS).map(([k, v]) => html`<option value="${k}" ${view.period === k && 'selected'}>${v}</option>`)}</select></label>
      ${view.period === 'custom' && html`<label class="date">From<input type="date" data-view="from" value="${view.from}"></label><label class="date">To<input type="date" data-view="to" value="${view.to}"></label>`}
      <label>Job site<select data-view="site"><option value="0">All job sites</option>${data.sites.map((s) => html`<option value="${s.id}" ${view.site === s.id && 'selected'}>${s.name}</option>`)}</select></label>
      <label>Crew member<select data-view="worker"><option value="0">Everyone</option>${data.workers.map((w) => html`<option value="${w.id}" ${view.worker === w.id && 'selected'}>${w.name}</option>`)}</select></label>
      <button data-do="add-entry">Add hours</button><button data-do="csv" ${!list.length && 'disabled'}>Download for Excel</button></div>
    <div class="sheet">${list.length ? bySite(list) : html`<p class="empty">No hours in this period.</p>`}
    ${list.length > 0 && html`<details data-entries ${view.showEntries && 'open'}><summary>See every entry (${list.length})</summary>${entriesTable(list)}</details>`}</div></section>`;
}

function noCost(list) {
  const zero = list.filter((e) => !e.pay_cents || !e.bill_cents);
  return zero.length > 0 && html`<p class="short">${flag}<span><b>These totals are too low.</b> ${zero.length} of ${list.length} shifts have no rate yet (${[...new Set(zero.map((e) => worker(e.worker_id).name))].join(', ')}).</span></p>`;
}

function bySite(list) {
  return html`<table class="stack"><thead><tr><th>Job site and crew</th><th class="num">Hours</th><th class="num">Client rate</th><th class="num">Client pays</th><th class="num">You pay</th><th class="num">Left for you</th></tr></thead><tbody>
  ${data.sites.filter((s) => list.some((e) => e.site_id === s.id)).map((s) => {
    const here = list.filter((e) => e.site_id === s.id);
    // One line per person and rate, since a rate can change part-way through a period.
    const groups = Object.values(Object.groupBy(here, (e) => `${e.worker_id}:${e.bill_cents}`));
    const cells = (es, rate) => {
      const b = sum(es, (e) => cost(e.minutes, e.bill_cents)), p = sum(es, (e) => cost(e.minutes, e.pay_cents));
      return html`<td class="num" data-l="Hours">${hours(sum(es, (e) => e.minutes))}</td>${rate == null ? html`<td></td>` : html`<td class="num" data-l="Client rate">${money(rate)}/h</td>`}
        <td class="num" data-l="Client pays">${money(b)}</td><td class="num" data-l="You pay">${money(p)}</td><td class="num" data-l="Left for you">${money(b - p)}</td>`;
    };
    return html`<tr class="group"><td>${s.name} <span class="soft">${client(s.client_id).name}</span></td>${cells(here, null)}</tr>
      ${groups.map((g) => html`<tr><td class="indent">${worker(g[0].worker_id).name} ${(!g[0].bill_cents || g.some((e) => !e.pay_cents)) && html`<button class="tag alert" data-do="edit-worker" data-id="${g[0].worker_id}">${flag}No rate</button>`}</td>${cells(g, g[0].bill_cents)}</tr>`)}`;
  })}</tbody></table>`;
}

const locked = (e) => e.statement_id || e.payout_id;
const entriesTable = (list) => html`<table class="stack"><thead><tr><th>Date</th><th>Who</th><th>Where</th><th class="num">Hours</th><th>Status</th><th></th></tr></thead><tbody>
  ${list.map((e) => html`<tr><td>${day(e.work_date)}<br><span class="soft small">${times(e)}</span></td><td>${worker(e.worker_id).name}</td><td>${site(e.site_id).name}${e.note && html`<br><span class="soft small">${e.note}</span>`}</td>
    <td class="num" data-l="Hours">${hours(e.minutes)}</td><td>${e.status === 'pending' ? html`<span class="tag wait">To approve</span>` : html`<span class="tag">Approved</span>`} ${e.statement_id && html`<span class="tag">Bill ${e.statement_id}</span>`} ${e.payout_id && html`<span class="tag">Paid out</span>`}</td>
    <td class="actions">${!locked(e) && html`<button class="quiet" data-do="edit-entry" data-id="${e.id}">Change</button>`}</td></tr>`)}</tbody></table>`;

function crew() {
  return html`<section id="crew"><div class="row between"><h2>Crew</h2><button class="primary" data-do="edit-worker">Add crew member</button></div>
    <div class="sheet">${data.workers.length ? html`<table class="stack"><thead><tr><th>Name and skills</th><th class="num">You pay</th><th class="num">Client pays</th><th class="num">You owe</th><th></th></tr></thead><tbody>
    ${data.workers.map((w) => {
      const owed = data.owed.find((o) => o.worker_id === w.id);
      return html`<tr><td><b>${w.name}</b> ${w.active === 1 && noRate().includes(w) && html`<button class="tag alert" data-do="edit-worker" data-id="${w.id}">${flag}${missing(w)}</button>`} ${!w.active && html`<span class="tag">Not working now</span>`}<br><span class="soft small">${w.skills}</span></td>
        <td class="num" data-l="You pay">${money(w.pay_cents)}/h</td><td class="num" data-l="Client pays">${money(w.bill_cents)}/h</td>
        <td class="num" data-l="You owe">${owed ? html`<span><b>${money(owed.cents)}</b> <span class="soft">for ${hours(owed.minutes)}</span></span>` : money(0)}</td>
        <td class="actions">${owed && html`<button data-do="payout" data-id="${w.id}">Mark paid</button>`} ${w.active === 1 && html`<button data-do="link" data-id="${w.id}">Send link</button>`} <button class="quiet" data-do="edit-worker" data-id="${w.id}">Change</button></td></tr>`;
    })}</tbody></table>` : html`<p class="empty">Add the people who work for you. Each one gets a private link to report hours.</p>`}
    ${data.payouts.length > 0 && html`<details data-payouts ${view.showPayouts && 'open'}><summary>Past payments to crew</summary><table class="stack"><tbody>${data.payouts.map((p) => html`<tr><td>${localDay(p.created_at)}</td><td>${worker(p.worker_id).name}</td><td class="num" data-l="Hours">${hours(p.minutes)}</td><td class="num" data-l="Paid">${money(p.total_cents)}</td><td class="actions"><button class="quiet" data-do="undo-payout" data-id="${p.id}">Undo</button></td></tr>`)}</tbody></table></details>`}</div></section>`;
}

function sites() {
  return html`<section id="sites"><div class="row between"><h2>Job sites and clients</h2><button class="primary" data-do="edit-site">Add job site</button></div>
    <div class="sheet">${data.sites.length ? html`<table class="stack"><thead><tr><th>Job site</th><th>Client</th><th></th></tr></thead><tbody>${data.sites.map((s) => html`<tr><td><b>${s.name}</b> ${!s.active && html`<span class="tag">Closed</span>`}<br><span class="soft small">${s.address}</span></td>
      <td>${client(s.client_id).name}<br><span class="soft small">${client(s.client_id).email}</span></td><td class="actions"><button class="quiet" data-do="edit-client" data-id="${s.client_id}">Change client</button> <button class="quiet" data-do="edit-site" data-id="${s.id}">Change site</button></td></tr>`)}</tbody></table>`
    : html`<p class="empty">Add the places your crew works. You can add the client at the same time.</p>`}</div></section>`;
}

function billing() {
  return html`<section id="billing"><div class="row between"><h2>Client bills</h2>${data.clients.length > 0 && html`<button class="primary" data-do="new-bill">Make a client bill</button>`}</div>
    ${data.unbilled.length > 0 && html`<div class="sheet live-list"><b>Approved, not billed yet</b>${data.unbilled.map((u) => html`<span>${client(u.client_id).name} <b>${money(u.cents)}</b><button class="quiet" data-do="new-bill" data-id="${u.client_id}">Bill now</button></span>`)}</div>`}
    <div class="sheet">${data.statements.length ? html`<table class="stack"><thead><tr><th>Bill</th><th>Client</th><th class="num">Total</th><th>Status</th><th></th></tr></thead><tbody>${data.statements.map((s) => html`<tr><td><b>${s.id}</b> <span class="soft">${localDay(s.created_at)}</span></td><td>${client(s.client_id).name}</td><td class="num" data-l="Total">${money(s.total_cents)}</td>
      <td>${s.paid_at ? html`<span class="tag">Paid</span>` : html`<span class="tag wait">Not paid yet</span>`}</td>
      <td class="actions"><button data-do="send-bill" data-id="${s.id}">Send</button> <button class="quiet" data-do="toggle-paid" data-id="${s.id}">${s.paid_at ? 'Mark unpaid' : 'Mark paid'}</button> <button class="quiet danger" data-do="void" data-id="${s.id}">Cancel bill</button></td></tr>`)}</tbody></table>`
    : html`<p class="empty">A bill lists every approved hour, the rate and the cost for each job site. Your client opens it from a link.</p>`}</div></section>`;
}

/* ---------- Dialogs ---------- */

function openDialog(content, { wide = false } = {}) {
  dialog.className = wide ? 'wide' : '';
  draw(dialog, content);
  if (!dialog.open) dialog.showModal();
  $$('[data-close]', dialog).forEach((b) => { b.onclick = () => dialog.close(); });
}
function formDialog(content, submit, done) {
  openDialog(html`<form class="form">${content}</form>`);
  const form = $('form', dialog);
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    if (await act($('.primary', form), () => submit(f), done)) dialog.close();
  };
  return form;
}
const buttons = (label, extra) => html`<div class="row between"><div class="row"><button class="primary">${label}</button><button type="button" data-close>Close</button></div>${extra}</div>`;
const rates = (pay, bill, need) => html`<div class="pair"><label>You pay them, per hour ($)<input type="number" inputmode="decimal" name="pay" min="0" max="1000" step="0.01" ${need && 'required'} value="${pay == null ? '' : pay / 100}"></label>
  <label>Client pays, per hour ($)<input type="number" inputmode="decimal" name="bill" min="0" max="1000" step="0.01" ${need && 'required'} value="${bill == null ? '' : bill / 100}"></label></div>`;

function workerDialog(w) {
  const form = formDialog(html`<h2>${w ? `Change ${w.name}` : 'Add crew member'}</h2>
    <label>Name<input name="name" required maxlength="80" value="${w?.name}"></label><label>Skills <span class="soft">For example framing, tiling, painting</span><input name="skills" maxlength="200" value="${w?.skills}"></label>
    <label>Mobile number <span class="soft">Optional, for texting the link</span><input name="phone" type="tel" maxlength="40" value="${w?.phone}"></label>${rates(w?.pay_cents || null, w?.bill_cents || null)}
    ${w && html`<p class="soft small">New rates apply to hours you have not approved yet, and to approved hours that had no rate. Other approved hours keep their old rate.</p><label class="check"><input type="checkbox" name="active" ${w.active && 'checked'}>Working for me now. When this is off, their link stops working.</label>`}
    ${buttons('Save', w && html`<button type="button" class="quiet danger" id="relink">Replace link</button>`)}`,
  (f) => call(w ? 'PUT' : 'POST', `/api/admin/workers${w ? `/${w.id}` : ''}`, { ...f, pay_cents: cents(f.pay), bill_cents: cents(f.bill), active: !!f.active }), 'Saved');
  if (w && !w.pay_cents) form.elements.pay.focus(); else if (w && !w.bill_cents) form.elements.bill.focus();
  const relink = $('#relink', form);
  if (relink) relink.onclick = async () => {
    if (confirm(`Make a new link for ${w.name}? The old one stops working straight away.`)
      && await act(relink, () => call('POST', `/api/admin/workers/${w.id}/link`), 'New link made')) dialog.close();
  };
}

function siteDialog(s) {
  const form = formDialog(html`<h2>${s ? 'Change job site' : 'Add job site'}</h2><label>Job site name<input name="name" required maxlength="100" value="${s?.name}"></label><label>Address<input name="address" maxlength="200" value="${s?.address}"></label>
    <label>Client<select name="client_id">${data.clients.map((c) => html`<option value="${c.id}" ${s?.client_id === c.id && 'selected'}>${c.name}</option>`)}<option value="new">New client</option></select></label>
    <div class="pair" id="newclient"><label>Client name<input name="cname" maxlength="100"></label><label>Client email<input name="cemail" type="email" maxlength="200"></label></div>
    ${s && html`<label class="check"><input type="checkbox" name="active" ${s.active && 'checked'}>Open. Crew can only report hours at open job sites.</label>`}${buttons('Save')}`,
  async (f) => {
    let client_id = Number(f.client_id);
    if (f.client_id === 'new') {
      client_id = (await call('POST', '/api/admin/clients', { name: f.cname, email: f.cemail })).id;
      // Keep the new client chosen, so a retry after an error does not add it twice.
      form.elements.client_id.add(new Option(f.cname, client_id, true, true)); sync();
    }
    await call(s ? 'PUT' : 'POST', `/api/admin/sites${s ? `/${s.id}` : ''}`, { name: f.name, address: f.address, client_id, active: !!f.active });
  }, 'Saved');
  const sync = () => {
    const isNew = form.elements.client_id.value === 'new';
    $('#newclient').hidden = !isNew; form.elements.cname.required = isNew;
  };
  form.elements.client_id.onchange = sync; sync();
}

const clientDialog = (c) => formDialog(html`<h2>Change client</h2><label>Name<input name="name" required maxlength="100" value="${c.name}"></label><label>Email<input name="email" type="email" maxlength="200" value="${c.email}"></label>${buttons('Save')}`,
  (f) => call('PUT', `/api/admin/clients/${c.id}`, f), 'Saved');

const settingsDialog = () => formDialog(html`<h2>Settings</h2><label>Your business name <span class="soft">Shown to crew and on client bills</span><input name="business" maxlength="100" value="${data.settings.business}"></label>
  <div class="pair"><label>Tax name <span class="soft">For example GST</span><input name="tax_name" maxlength="20" value="${data.settings.tax_name}"></label><label>Tax added to client bills (%)<input name="tax" type="number" inputmode="decimal" min="0" max="50" step="0.01" required value="${data.settings.tax_bp / 100}"></label></div>${buttons('Save')}`,
(f) => call('PUT', '/api/admin/settings', { ...f, tax_bp: Math.round(Number(f.tax) * 100) }), 'Saved');

function entryDialog(e) {
  const id = e?.id ?? crypto.randomUUID();
  const w0 = e ? worker(e.worker_id) : data.workers.find((w) => w.active) ?? data.workers[0];
  const form = formDialog(html`<h2>${e ? 'Change hours' : 'Add hours'}</h2>
    <div class="pair"><label>Crew member<select name="worker_id">${data.workers.map((w) => html`<option value="${w.id}" ${w.id === w0.id && 'selected'}>${w.name}</option>`)}</select></label><label>Job site<select name="site_id">${data.sites.map((s) => html`<option value="${s.id}" ${s.id === e?.site_id && 'selected'}>${s.name}</option>`)}</select></label></div>
    <div class="pair"><label>Date<input type="date" name="work_date" required value="${e?.work_date ?? today()}"></label><label>Unpaid break (minutes)<input type="number" name="break_min" min="0" max="600" step="1" value="${e?.break_min ?? 0}"></label></div>
    <div class="pair"><label>Started<input type="time" name="start_time" required value="${e?.start_time}"></label><label>Finished<input type="time" name="end_time" required value="${e?.end_time}"></label></div>
    ${rates(e ? e.pay_cents : w0.pay_cents, e ? e.bill_cents : w0.bill_cents, true)}<label>Note<textarea name="note" rows="2" maxlength="500">${e?.note}</textarea></label><p id="sum" aria-live="polite"></p>
    ${buttons('Save and approve', e && html`<div class="row">${e.status === 'approved' && html`<button type="button" class="quiet" id="unapprove">Undo approval</button>`}<button type="button" class="quiet danger" id="remove">Delete</button></div>`)}`,
  (f) => call('PUT', `/api/admin/entries/${id}`, { ...f, worker_id: Number(f.worker_id), site_id: Number(f.site_id), break_min: Number(f.break_min || 0), pay_cents: cents(f.pay), bill_cents: cents(f.bill) }), 'Hours saved');
  const f = form.elements;
  const total = () => {
    const m = f.start_time.value && f.end_time.value ? shiftMinutes(f.start_time.value, f.end_time.value, Number(f.break_min.value || 0)) : 0;
    $('#sum').textContent = m > 0 ? `${hours(m)}. You pay ${money(cost(m, cents(f.pay.value)))}, client pays ${money(cost(m, cents(f.bill.value)))}.` : '';
  };
  f.worker_id.onchange = () => { const w = worker(Number(f.worker_id.value)); f.pay.value = w.pay_cents / 100; f.bill.value = w.bill_cents / 100; total(); };
  form.oninput = total; total();
  const rm = $('#remove', form), un = $('#unapprove', form);
  if (rm) rm.onclick = async () => { if (confirm('Delete these hours?') && await act(rm, () => call('DELETE', `/api/admin/entries/${id}`), 'Hours deleted')) dialog.close(); };
  if (un) un.onclick = async () => { if (await act(un, () => call('POST', `/api/admin/entries/${id}/unapprove`), 'Back to waiting for approval')) dialog.close(); };
}

const copyRow = (link) => html`<label>Link<input readonly value="${link}" id="link"></label>`;
function wireCopy(link) {
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(link); toast('Link copied'); } catch { $('#link').select(); toast('Press and hold the link to copy it'); }
  };
}
function linkDialog(w) {
  const link = `${location.origin}/w/${w.token}`;
  const message = `Hi ${w.name.split(' ')[0]}, this is your private page for reporting your hours. Save it on your phone: ${link}`;
  openDialog(html`<div class="form"><h2>${w.name}'s private link</h2><p>Anyone with this link can report hours as ${w.name}, so send it only to them.</p>${copyRow(link)}
    <div class="row"><button class="primary" id="copy">Copy link</button>${w.phone && html`<a class="button" href="sms:${w.phone.replace(/[^\d+]/g, '')}?&body=${encodeURIComponent(message)}">Text it</a>`}<a class="button" href="https://wa.me/?text=${encodeURIComponent(message)}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button data-close>Close</button></div></div>`);
  wireCopy(link);
}
function sendBill(s) {
  const c = client(s.client_id), link = `${location.origin}/s/${s.token}`, from = data.settings.business;
  const subject = `Statement ${s.id}${from ? ` from ${from}` : ''}`;
  const message = `Hi ${c.name},\n\nHere are the hours and costs for each job site:\n${link}\n\nTotal: ${money(s.total_cents)}\n\nThank you${from ? `,\n${from}` : ''}`;
  openDialog(html`<div class="form"><h2>Send bill ${s.id} to ${c.name}</h2><p>The link shows the hours, rates and costs for each job site. It never shows what you pay your crew.</p>${copyRow(link)}
    <div class="row"><a class="button primary" href="mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}">Email it</a><button id="copy">Copy link</button><a class="button" href="${link}" target="_blank" rel="noopener noreferrer">Open it</a><button data-close>Close</button></div>
    <p class="soft small">Email opens in your own mail app, ready for you to send.</p></div>`);
  wireCopy(link);
}

function billDialog(clientId) {
  const start = clientId ?? data.unbilled[0]?.client_id ?? data.clients[0].id;
  const dates = (id) => { const u = data.unbilled.find((x) => x.client_id === id); return u ? [u.first, u.last] : range(); };
  const [from, to] = dates(start);
  openDialog(html`<form class="form"><h2>Make a client bill</h2>
    <div class="pair"><label>Client<select name="client_id">${data.clients.map((c) => html`<option value="${c.id}" ${c.id === start && 'selected'}>${c.name}</option>`)}</select></label><label>Job site<select name="site_id"></select></label></div>
    <div class="pair"><label>From<input type="date" name="from" required value="${from}"></label><label>To<input type="date" name="to" required value="${to}"></label></div>
    <label class="check"><input type="checkbox" name="include_notes">Show the crew's notes to the client</label><div id="preview" aria-live="polite"></div>${buttons('Make bill')}</form>`, { wide: true });
  const form = $('form', dialog), f = form.elements;
  let preview, seq = 0;
  const body = () => ({ client_id: Number(f.client_id.value), site_id: Number(f.site_id.value) || null, from: f.from.value, to: f.to.value, include_notes: f.include_notes.checked, today: today() });
  const siteList = () => draw(f.site_id, html`<option value="0">All their job sites</option>${data.sites.filter((s) => s.client_id === Number(f.client_id.value)).map((s) => html`<option value="${s.id}">${s.name}</option>`)}`);
  const refresh = async () => {
    const mine = ++seq; preview = null; $('.primary', form).disabled = true;
    try {
      const p = await call('POST', '/api/admin/statements/preview', body());
      if (mine !== seq) return;
      preview = p;
      const free = p.sites.some((s) => s.lines.some((l) => !l.rate_cents));
      draw($('#preview'), html`<div class="form">${p.sites.length ? html`<table class="stack"><thead><tr><th>Job site</th><th class="num">Hours</th><th class="num">Amount</th></tr></thead><tbody>${p.sites.map((s) => html`<tr><td>${s.name}</td><td class="num" data-l="Hours">${hours(s.minutes)}</td><td class="num" data-l="Amount">${money(s.cents)}</td></tr>`)}
        ${p.tax_bp > 0 && html`<tr><td>${p.tax_name || 'Tax'} ${p.tax_bp / 100}%</td><td></td><td class="num" data-l="Amount">${money(p.tax_cents)}</td></tr>`}<tr class="total"><td>Total</td><td class="num" data-l="Hours">${hours(p.minutes)}</td><td class="num" data-l="Amount">${money(p.total_cents)}</td></tr></tbody></table>`
        : html`<p class="soft">No approved, unbilled hours in these dates.</p>`}
        ${p.pending > 0 && html`<p><span class="tag wait">${p.pending} not approved</span> These entries are left out until you approve them.</p>`}${free && html`<p><span class="tag alert">$0 rate</span> Some hours have no client rate, so they are free on this bill.</p>`}</div>`);
      $('.primary', form).disabled = !p.sites.length;
    } catch (e) { if (mine === seq) draw($('#preview'), html`<p>${e.message}</p>`); }
  };
  form.onchange = (ev) => {
    if (ev.target === f.client_id) { siteList(); [f.from.value, f.to.value] = dates(Number(f.client_id.value)); }
    refresh();
  };
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    if (!preview) return;
    let made;
    if (await act($('.primary', form), async () => { made = await call('POST', '/api/admin/statements', { ...body(), expected_cents: preview.total_cents }); })) sendBill(data.statements.find((s) => s.id === made.id));
    else refresh();
  };
  siteList(); refresh();
}

function downloadCsv() {
  // A leading = + - @ would run as a formula in Excel, so it is made plain text.
  const cell = (v) => { let s = String(v ?? ''); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
  const d = (c) => (c / 100).toFixed(2);
  const rows = [['Date', 'Crew member', 'Job site', 'Client', 'Start', 'Finish', 'Break (min)', 'Hours', 'Pay rate', 'You pay', 'Client rate', 'Client pays', 'Status', 'Note'],
    ...shown().map((e) => [e.work_date, worker(e.worker_id).name, site(e.site_id).name, client(site(e.site_id).client_id).name, e.start_time, e.end_time, e.break_min, (e.minutes / 60).toFixed(2), d(e.pay_cents), d(cost(e.minutes, e.pay_cents)), d(e.bill_cents), d(cost(e.minutes, e.bill_cents)), e.status, e.note])];
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }));
  a.download = `hours-${range().join('-to-')}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ---------- Clicks ---------- */

const stamp = (e) => ({ id: e.id, updated_at: e.updated_at });
const approveThese = (button, all) => {
  const list = all.filter((e) => e.pay_cents && e.bill_cents), left = all.length - list.length;
  if (!list.length) { workerDialog(worker(all[0].worker_id)); toast(`Add a rate for ${worker(all[0].worker_id).name} first, then approve.`, true); return; }
  let r;
  return act(button, async () => { r = await call('POST', '/api/admin/entries/approve', { entries: list.map(stamp) }); })
    .then((ok) => ok && (r.approved === list.length ? toast(all.length === 1 ? 'Approved' : `${r.approved} approved${left ? `. ${left} left: no rate yet` : ''}`) : toast('Some hours were just changed by the crew. Check them again.', true)));
};
const actions = {
  settings: () => settingsDialog(),
  logout: async (b) => { if (await busy(b, () => call('POST', '/api/admin/logout'))) signIn(); },
  approve: (b, id) => approveThese(b, [entry(id)]),
  'approve-all': (b) => { const flagged = data.pending.filter((e) => e.pay_cents && e.bill_cents && warnings(e).length).length; if (!flagged || confirm(`${flagged} of these have a warning. Approve all anyway?`)) approveThese(b, data.pending); },
  'edit-entry': (b, id) => entryDialog(entry(id)),
  'add-entry': () => entryDialog(),
  csv: downloadCsv,
  'edit-worker': (b, id) => workerDialog(worker(Number(id))),
  link: (b, id) => linkDialog(worker(Number(id))),
  payout: (b, id) => {
    const o = data.owed.find((x) => x.worker_id === Number(id));
    if (confirm(`Mark ${money(o.cents)} for ${hours(o.minutes)} as paid to ${worker(o.worker_id).name}? This only records it. No money is sent.`)) act(b, () => call('POST', '/api/admin/payouts', { worker_id: o.worker_id, expected_cents: o.cents }), 'Recorded as paid');
  },
  'undo-payout': (b, id) => confirm('Undo this payment record? The hours go back to what you owe.') && act(b, () => call('DELETE', `/api/admin/payouts/${id}`), 'Undone'),
  'edit-site': (b, id) => siteDialog(site(Number(id))),
  'edit-client': (b, id) => clientDialog(client(Number(id))),
  'new-bill': (b, id) => billDialog(id ? Number(id) : undefined),
  'send-bill': (b, id) => sendBill(data.statements.find((s) => s.id === Number(id))),
  'toggle-paid': (b, id) => { const s = data.statements.find((x) => x.id === Number(id)); act(b, () => call('PUT', `/api/admin/statements/${id}`, { paid: !s.paid_at }), s.paid_at ? 'Marked unpaid' : 'Marked paid'); },
  void: (b, id) => confirm(`Cancel bill ${id}? The client's link stops working and the hours can be billed again.`) && act(b, () => call('DELETE', `/api/admin/statements/${id}`), 'Bill cancelled'),
};
app.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-do]');
  if (b) actions[b.dataset.do]?.(b, b.dataset.id);
});
app.addEventListener('change', (ev) => {
  const key = ev.target.dataset.view;
  if (!key) return;
  if (key === 'period' && ev.target.value === 'custom') [view.from, view.to] = range();
  if ((key === 'from' || key === 'to') && !ev.target.value) return;
  view[key] = key === 'worker' || key === 'site' ? Number(ev.target.value) : ev.target.value;
  if (view.period === 'custom' && view.from > view.to) view[key === 'from' ? 'to' : 'from'] = ev.target.value;
  render();
  $(`[data-view=${key}]`)?.focus();
  load().catch((e) => toast(e.message, true));
});
app.addEventListener('toggle', (ev) => { if (ev.target.matches('[data-entries]')) view.showEntries = ev.target.open; if (ev.target.matches('[data-payouts]')) view.showPayouts = ev.target.open; }, true);

load().then(poll).catch((e) => (e.status === 401 ? signIn() : draw(app, html`<main class="center"><h1>Could not load</h1><p>${e.message}</p><a class="button primary" href="/">Try again</a></main>`)));
