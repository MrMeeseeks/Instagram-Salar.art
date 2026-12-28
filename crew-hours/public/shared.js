// Small helpers used by all three pages.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }
const put = (v) => {
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(put).join('');
  if (v == null || v === false) return '';
  return String(v).replace(/[&<>"']/g, (c) => ESC[c]);
};
// Everything placed in a template is escaped unless it came from html`` itself.
export const html = (parts, ...values) => new Safe(parts.reduce((out, p, i) => out + p + (i < values.length ? put(values[i]) : ''), ''));

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const draw = (el, content) => { el.innerHTML = put(content); };

export async function call(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: method === 'GET' ? {} : { 'content-type': 'application/json' },
      body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw Object.assign(new Error('No connection. Nothing was saved. Try again when you have signal.'), { status: 0 });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status });
  return data;
}

const nf = new Intl.NumberFormat('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money = (cents) => (cents < 0 ? '-$' : '$') + nf.format(Math.abs(cents) / 100);
export const cost = (minutes, cents) => Math.round((minutes * cents) / 60);
export const hours = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return m ? (h ? `${h}h ${m}m` : `${m}m`) : `${h}h`;
};

const pad = (n) => String(n).padStart(2, '0');
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const clockOf = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); };
export const monday = (s) => addDays(s, -((parseDate(s).getDay() + 6) % 7));
export const day = (s) => parseDate(s).toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
export const longDate = (s) => parseDate(s).toLocaleDateString('en-CA', { year: 'numeric', month: 'long', day: 'numeric' });
export const time12 = (t) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
};
export const shiftMinutes = (start, end, brk) => {
  const t = (x) => Number(x.slice(0, 2)) * 60 + Number(x.slice(3));
  let span = t(end) - t(start);
  if (span < 0) span += 1440;
  return span - brk;
};

let toastTimer;
export function toast(message, bad = false) {
  let el = $('#toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
  }
  // An open dialog covers the page, so show the message inside it.
  ($('dialog[open]') || document.body).append(el);
  el.textContent = message;
  el.className = bad ? 'show bad' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = ''; }, bad ? 7000 : 3500);
}

// Runs a save with its button disabled, and reports a failure in plain words.
export async function busy(button, work) {
  if (button) button.disabled = true;
  try { return await work(); } catch (e) { toast(e.message, true); } finally { if (button) button.disabled = false; }
}
