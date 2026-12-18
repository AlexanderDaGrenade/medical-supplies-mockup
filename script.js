const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

/* Enquiry list, shared by both pages: { "Standard syringe, 5 ml": "200", ... } */
let picked = {};
try { picked = JSON.parse(localStorage.getItem('enquiry')) || {}; } catch {}
const save = () => { try { localStorage.setItem('enquiry', JSON.stringify(picked)); } catch {} };
const toggle = (name) => { if (name in picked) delete picked[name]; else picked[name] = ''; save(); render(); };

const buttons = $$('[data-item]');
buttons.forEach((b) => { b.onclick = () => toggle(b.dataset.item); });

let formVisible = false;
function render() {
  const n = Object.keys(picked).length;
  buttons.forEach((b) => {
    const on = b.dataset.item in picked;
    b.setAttribute('aria-pressed', on);
    if (!b.dataset.size) b.textContent = on ? 'Added' : 'Add to enquiry';
  });
  $$('#lines .row').forEach((r) => { r.querySelector('[type=checkbox]').checked = r.dataset.name in picked; });
  $('#tray').hidden = !n || formVisible;
  $('#tray').textContent = `${n} ${n === 1 ? 'item' : 'items'} in your enquiry`;
}

/* Home page: syringe */
if ($('#syringe')) {
  let ticks = '';
  for (let i = 0; i <= 50; i++) {
    const x = 862 - i * 10;
    ticks += `<path class="tick${x > 588 ? ' dark' : ''}" d="M${x} 52v${i % 5 ? 14 : 28}"/>`;
    if (i % 10 === 0 && i) ticks += `<text class="${i === 30 ? '' : 'dark'}" x="${x}" y="102">${i / 5}</text>`;
  }
  $('#ticks').innerHTML = ticks;

  // ISO 6009 needle hub colours.
  [
    ['18G', 'pink', '#e88bb0', 1.2],
    ['21G', 'green', '#2f8f5b', 0.8],
    ['22G', 'black', '#1b1f22', 0.7],
    ['23G', 'blue', '#1673c4', 0.6],
    ['25G', 'orange', '#f07f3c', 0.5],
  ].forEach(([g, name, colour, mm]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = g;
    b.style.setProperty('--c', colour);
    b.setAttribute('aria-pressed', g === '25G');
    b.onclick = () => {
      $$('#gauge-btns button').forEach((o) => o.setAttribute('aria-pressed', o === b));
      $('#syringe').style.setProperty('--hub', colour);
      $('#needle').style.strokeWidth = mm * 10;
      $('#gauge-text').innerHTML = `<strong>${g}</strong> ${name} hub, ${mm} mm needle`;
    };
    $('#gauge-btns').append(b);
  });
}

/* Home page: quote form. Sizes chosen on the products page appear as extra rows. */
if ($('#form')) {
  const groups = buttons.map((b) => b.dataset.item);
  [...new Set([...groups, ...Object.keys(picked)])].forEach((name) => {
    const row = document.createElement('div');
    row.className = 'row';
    row.dataset.name = name;
    const label = document.createElement('label');
    const box = document.createElement('input');
    const qty = document.createElement('input');
    box.type = 'checkbox';
    qty.type = 'text';
    qty.placeholder = 'Quantity';
    qty.setAttribute('aria-label', `Quantity of ${name}`);
    qty.value = picked[name] || '';
    label.append(box, name);
    row.append(label, qty);
    $('#lines').append(row);
    box.onchange = () => { toggle(name); if (name in picked) { picked[name] = qty.value.trim(); save(); } $('#pick-error').textContent = ''; };
    qty.oninput = () => { if (qty.value.trim() || name in picked) { picked[name] = qty.value.trim(); save(); render(); } };
  });

  new IntersectionObserver(([e]) => { formVisible = e.isIntersecting; render(); }).observe($('#enquiry'));

  $('#form').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const lines = Object.entries(picked).map(([name, q]) => `- ${name}: ${q || 'quantity to be confirmed'}`);
    if (!lines.length) { $('#pick-error').textContent = 'Choose at least one product.'; $('#lines input').focus(); return; }
    const notes = f.get('notes').trim();
    $('#out').value = `Quote request\nHospital: ${f.get('hospital')}\nCity: ${f.get('city')}\n\n${lines.join('\n')}${notes ? `\n\nNotes: ${notes}` : ''}`;
    $('#result').hidden = false;
    $('#copied').textContent = '';
    $('#copy').focus();
  };
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText($('#out').value); $('#copied').textContent = 'Copied'; }
    catch { $('#out').select(); $('#copied').textContent = 'Press Ctrl+C to copy'; }
  };
}

render();
// Following "Request a quote" from the products page: rows were added after the browser jumped.
if (location.hash === '#enquiry' && $('#enquiry')) $('#enquiry').scrollIntoView({ behavior: 'instant' });
