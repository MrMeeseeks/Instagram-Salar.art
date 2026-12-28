import { html, $, draw, call, money, cost, hours, isoDate, clockOf, monday, day, time12, shiftMinutes, toast, busy } from '/shared.js';

const base = `/api/w/${location.pathname.split('/')[2]}`;
const app = $('#app'), dialog = $('#dialog');
let data;

async function load() {
  data = await call('GET', base);
  render();
}

const lastSite = () => {
  const recent = data.entries[0]?.site_id;
  return data.sites.some((s) => s.id === recent) ? recent : null;
};
const siteOptions = (chosen) => html`<option value="">Pick a job site</option>${data.sites.map((s) =>
  html`<option value="${s.id}" ${s.id === chosen && 'selected'}>${s.name}${s.address && `, ${s.address}`}</option>`)}`;

function render() {
  const weeks = [];
  for (const e of data.entries) {
    const start = monday(e.work_date);
    let w = weeks.find((x) => x.start === start);
    if (!w) weeks.push(w = { start, minutes: 0, cents: 0, entries: [] });
    w.entries.push(e); w.minutes += e.minutes; w.cents += cost(e.minutes, e.pay_cents);
  }
  const thisWeek = monday(isoDate(new Date()));
  const onSite = data.timer && data.sites.find((s) => s.id === data.timer.site_id);
  draw(app, html`
    <div><h1>Hi ${data.name.split(' ')[0]}</h1><p class="soft">${data.business && `Hours for ${data.business}`}</p></div>
    ${data.timer ? html`<div class="card on">
        <div><p><b>${onSite ? onSite.name : 'On the clock'}</b></p><p class="big" id="elapsed"></p><p>Started ${day(isoDate(new Date(data.timer.started_at)))} at ${time12(clockOf(new Date(data.timer.started_at)))}</p></div>
        <button class="primary tall" data-do="stop">Finish work</button>
        <button class="quiet" data-do="cancel">Cancel, I did not work</button></div>`
      : data.sites.length ? html`<form class="card" id="start">
        <label>Where are you working?<select name="site_id" required>${siteOptions(lastSite())}</select></label>
        <button class="primary tall">Start work</button></form>`
      : html`<div class="card"><p>No job sites are set up yet. They will show here as soon as one is added.</p></div>`}
    ${data.sites.length > 0 && html`<button data-do="add">Add hours by hand</button>`}
    ${weeks.map((w) => html`<section><div class="week"><h2>${w.start === thisWeek ? 'This week' : `Week of ${day(w.start)}`}</h2><p><b>${hours(w.minutes)}</b> <span class="soft">${money(w.cents)}</span></p></div>
      ${w.entries.map((e) => html`<div class="entry"><div><p><b>${day(e.work_date)}</b></p><p>${e.site}</p><p class="soft small">${time12(e.start_time)} to ${time12(e.end_time)}${e.break_min > 0 && `, ${e.break_min} min break`}</p><p class="small">${e.note}</p></div>
        <div><b>${hours(e.minutes)}</b>${e.paid ? html`<span class="tag">Paid</span>` : e.status === 'approved' ? html`<span class="tag">Approved</span>`
          : html`<span class="tag wait">Waiting for approval</span><button class="quiet" data-edit="${e.id}">Change</button>`}</div></div>`)}</section>`)}
    ${!data.entries.length && html`<p class="soft">Your hours will be listed here once you add some.</p>`}`);
  tick();
}

function tick() {
  const el = $('#elapsed');
  if (el) el.textContent = hours(Math.max(0, Math.floor((Date.now() - new Date(data.timer.started_at)) / 60000)));
}

function openForm({ entry, title, values, clearTimer = false }) {
  const id = entry?.id ?? crypto.randomUUID();
  draw(dialog, html`<form class="form"><h2>${title}</h2>
    <label>Job site<select name="site_id" required>${siteOptions(values.site_id)}</select></label>
    <label>Date<input type="date" name="work_date" required value="${values.work_date}"></label>
    <div class="pair"><label>Started<input type="time" name="start_time" required value="${values.start_time}"></label>
      <label>Finished<input type="time" name="end_time" required value="${values.end_time}"></label></div>
    <label>Unpaid break, in minutes<input type="number" inputmode="numeric" name="break_min" min="0" max="600" step="1" value="${values.break_min}"></label>
    <label>What did you do? <span class="soft">Optional</span><textarea name="note" rows="2" maxlength="500">${values.note}</textarea></label>
    <p id="sum" aria-live="polite"></p>
    <div class="row between"><div class="row"><button class="primary">Send hours</button><button type="button" data-do="close">Close</button></div>
      ${entry && html`<button type="button" class="quiet danger" data-do="delete">Delete</button>`}</div></form>`);
  const form = $('form', dialog);
  const sum = () => {
    const f = form.elements;
    if (!f.start_time.value || !f.end_time.value) { $('#sum').textContent = ''; return; }
    const m = shiftMinutes(f.start_time.value, f.end_time.value, Number(f.break_min.value || 0));
    const overnight = f.end_time.value < f.start_time.value ? ' You finished the next day.' : '';
    draw($('#sum'), m > 0 ? html`Total: <b>${hours(m)}</b>.${overnight}` : 'Check the times: the total is zero or less.');
  };
  form.oninput = sum; sum();
  form.onsubmit = (ev) => {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    busy($('.primary', form), async () => {
      await call('PUT', `${base}/entries/${id}`, { ...f, site_id: Number(f.site_id), break_min: Number(f.break_min || 0), clear_timer: clearTimer });
      dialog.close(); await load(); toast('Hours sent');
    });
  };
  const del = $('[data-do=delete]', form);
  if (del) del.onclick = () => confirm('Delete these hours?') && busy(del, async () => {
    await call('DELETE', `${base}/entries/${id}`); dialog.close(); await load(); toast('Hours deleted');
  });
  $('[data-do=close]', form).onclick = () => dialog.close();
  dialog.showModal();
}

app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  busy($('button', ev.target), async () => {
    await call('POST', `${base}/timer`, { site_id: Number(new FormData(ev.target).get('site_id')) });
    await load();
  });
});
app.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  if (b.dataset.edit) {
    const entry = data.entries.find((e) => e.id === b.dataset.edit);
    openForm({ entry, title: 'Change hours', values: entry });
  } else if (b.dataset.do === 'add') {
    openForm({ title: 'Add hours', values: { site_id: lastSite(), work_date: isoDate(new Date()), start_time: '', end_time: '', break_min: 0, note: '' } });
  } else if (b.dataset.do === 'stop') {
    const s = new Date(data.timer.started_at);
    openForm({ title: 'Check your hours', clearTimer: true, values: { site_id: data.timer.site_id, work_date: isoDate(s), start_time: clockOf(s), // After 16 hours the clock was probably forgotten, so ask for the real finish time.
      end_time: Date.now() - s > 16 * 36e5 ? '' : clockOf(new Date()), break_min: 0, note: '' } });
  } else if (b.dataset.do === 'cancel' && confirm('Stop the clock without saving any hours?')) {
    busy(b, async () => { await call('DELETE', `${base}/timer`); await load(); });
  }
});

const refresh = () => load().catch((e) => {
  if (e.status === 404 || !data) draw(app, html`<h1>${e.status === 404 ? 'This link has stopped working' : 'Could not load your hours'}</h1><p>${e.message}</p>${e.status !== 404 && html`<button class="primary" id="again">Try again</button>`}`);
  const again = $('#again');
  if (again) again.onclick = refresh;
});
setInterval(tick, 15000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !dialog.open) refresh(); });
refresh();
