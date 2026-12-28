import { html, $, draw, call, money, hours, day, longDate, time12 } from '/shared.js';

const app = $('#app');
try {
  const s = await call('GET', `/api/s/${location.pathname.split('/')[2]}`);
  document.title = `Statement ${s.number}${s.business ? `, ${s.business}` : ''}`;
  draw(app, html`
    <div class="row between no-print"><span class="soft">Private statement for ${s.client}</span><button id="print">Print or save as PDF</button></div>
    <div class="head">
      <div><h1>${s.business || 'Statement of hours'}</h1><p>${s.business && 'Statement of hours'}</p></div>
      <div><p><b>Statement ${s.number}</b> ${s.paid && html`<span class="tag live">Paid</span>`}</p><p>${longDate(s.issued)}</p></div>
    </div>
    <div><p>For <b>${s.client}</b></p><p>Work from ${longDate(s.from)} to ${longDate(s.to)}</p></div>
    ${sitesTables(s)}
    <div class="sum">
      <div><span>Total hours</span><span>${hours(s.minutes)}</span></div>
      ${s.tax_bp > 0 && html`<div><span>Subtotal</span><span>${money(s.subtotal_cents)}</span></div>
      <div><span>${s.tax_name || 'Tax'} ${s.tax_bp / 100}%</span><span>${money(s.tax_cents)}</span></div>`}
      <div class="due big"><span>Total</span><span>${money(s.total_cents)}</span></div>
    </div>`);
  $('#print').onclick = () => print();
} catch (e) {
  draw(app, html`<h1>Statement not found</h1><p>${e.message}</p>`);
}

function sitesTables(s) {
  return s.sites.map((site) => html`<section>
    <div class="row between"><h2>${site.name}</h2></div><p class="soft">${site.address}</p>
    <table class="stack"><thead><tr><th>Date</th><th>Worker</th><th>Time</th><th class="num">Hours</th><th class="num">Rate per hour</th><th class="num">Amount</th></tr></thead><tbody>
    ${site.lines.map((l) => html`<tr>
      <td>${day(l.date)}</td>
      <td>${l.worker}${l.note && html`<br><span class="soft small">${l.note}</span>`}</td>
      <td class="small soft">${time12(l.start)} to ${time12(l.end)}${l.break_min > 0 && `, ${l.break_min} min break`}</td>
      <td class="num" data-l="Hours">${hours(l.minutes)}</td><td class="num" data-l="Rate per hour">${money(l.rate_cents)}</td><td class="num" data-l="Amount">${money(l.cents)}</td></tr>`)}
    <tr class="total"><td colspan="3">Total for ${site.name}</td><td class="num" data-l="Hours">${hours(site.minutes)}</td><td></td><td class="num" data-l="Amount">${money(site.cents)}</td></tr>
    </tbody></table></section>`);
}
