const $ = (s) => document.querySelector(s);

// Syringe graduations: 0 at the needle end, 10 ml at the far end.
let ticks = '';
for (let i = 0; i <= 50; i++) {
  const x = 862 - i * 10;
  const len = i % 5 ? 14 : 28;
  ticks += `<path class="tick${x > 588 ? ' dark' : ''}" d="M${x} 52v${len}"/>`;
  if (i % 10 === 0 && i) ticks += `<text class="${i === 30 ? '' : 'dark'}" x="${x}" y="102">${i / 5}</text>`;
}
$('#ticks').innerHTML = ticks;

// ISO 6009 needle hub colours.
const gauges = [
  ['18G', 'pink', '#e88bb0', 1.2],
  ['21G', 'green', '#2f8f5b', 0.8],
  ['22G', 'black', '#1b1f22', 0.7],
  ['23G', 'blue', '#1673c4', 0.6],
  ['25G', 'orange', '#e8732a', 0.5],
];
gauges.forEach(([g, name, colour, mm]) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = g;
  b.style.setProperty('--c', colour);
  b.setAttribute('aria-pressed', g === '25G');
  b.onclick = () => {
    document.querySelectorAll('#gauge-btns button').forEach((o) => o.setAttribute('aria-pressed', o === b));
    $('#syringe').style.setProperty('--hub', colour);
    $('#needle').style.strokeWidth = mm * 10;
    $('#gauge-text').innerHTML = `<strong>${g}</strong> ${name} hub, ${mm} mm needle`;
  };
  $('#gauge-btns').append(b);
});

// Product buttons and the form's checkboxes stay in sync.
const items = [...document.querySelectorAll('[data-item]')];
items.forEach((btn, i) => {
  const name = btn.dataset.item;
  const row = document.createElement('div');
  row.className = 'row';
  row.innerHTML = `<label><input type="checkbox" id="c${i}">${name}</label><input type="text" id="q${i}" placeholder="Quantity" aria-label="Quantity of ${name}">`;
  $('#lines').append(row);
  const box = row.querySelector('input');
  btn.setAttribute('aria-pressed', 'false');
  btn.onclick = () => { box.checked = !box.checked; sync(); };
  box.onchange = sync;
  $(`#q${i}`).oninput = (e) => { if (e.target.value.trim()) { box.checked = true; sync(); } };
});

let formVisible = false;
function sync() {
  let n = 0;
  items.forEach((btn, i) => {
    const on = $(`#c${i}`).checked;
    n += on;
    btn.setAttribute('aria-pressed', on);
    btn.textContent = on ? 'Added' : 'Add to enquiry';
  });
  if (n) $('#pick-error').textContent = '';
  $('#tray').hidden = !n || formVisible;
  $('#tray').textContent = `${n} ${n === 1 ? 'product' : 'products'} in your enquiry`;
}
new IntersectionObserver(([e]) => { formVisible = e.isIntersecting; sync(); }).observe($('#enquiry'));

$('#form').onsubmit = (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const lines = items.flatMap((btn, i) =>
    $(`#c${i}`).checked ? [`- ${btn.dataset.item}: ${$(`#q${i}`).value.trim() || 'quantity to be confirmed'}`] : []);
  if (!lines.length) { $('#pick-error').textContent = 'Choose at least one product.'; $('#c0').focus(); return; }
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
