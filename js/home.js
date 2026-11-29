// Página inicial: o conteúdo vem já gerado no servidor; aqui só a interação.
import { SPOTS, ALIASES } from './config.js';
import { I } from './ui/icons.js';
import { scoreColor, wdShort, dm, cap } from './ui/format.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// endereços antigos: .../?spot=sesimbra -> .../sesimbra/
const q = new URLSearchParams(location.search).get('spot');
if (q) {
  const id = ALIASES[q] || q;
  if (SPOTS.some((s) => s.id === id)) location.replace(`${id}/` + (location.search.includes('mode=') ? `?mode=${new URLSearchParams(location.search).get('mode')}` : ''));
}

$('#pinIc').innerHTML = I.pin();
$('#spot').onchange = (e) => { if (e.target.value) location.href = `${e.target.value}/`; };

// continuar no último pesqueiro visto
try {
  const last = JSON.parse(localStorage.getItem('spot'));
  const s = SPOTS.find((x) => x.id === last);
  if (s) { const b = $('#continue'); b.href = `${s.id}/`; b.textContent = `Continuar em ${s.name}`; b.hidden = false; }
} catch { /* sem localStorage */ }

// pesqueiros guardados (estrela na página de cada pesqueiro)
(async () => {
  let favs = [];
  try { favs = JSON.parse(localStorage.getItem('favs')) || []; } catch { /* sem localStorage */ }
  if (!favs.length) return;
  try {
    const idx = await (await fetch('data/index.json', { cache: 'no-cache' })).json();
    const rows = favs.map((id) => idx.spots.find((s) => s.id === id)).filter(Boolean);
    if (!rows.length) return;
    $('#favList').innerHTML = rows.map((s) => {
      const days = s.days;
      const bi = days.reduce((b, d, i) => (!d.past && (days[b].past || d.score > days[b].score) ? i : b), 0);
      const b = days[bi];
      return `<a class="rrow" href="${s.id}/"><span class="rname">${s.name} <small>${s.region}</small></span>
        <span class="rcells">${days.map((d) => `<i style="background:${scoreColor(d.score)};opacity:${0.35 + 0.65 * d.score / 100}" title="${cap(wdShort(d.ds))} ${dm(d.ds)}: ${d.score}"></i>`).join('')}</span>
        <span class="rbest"><b style="color:${scoreColor(b.score)}">${b.score}</b> ${cap(wdShort(b.ds))} ${dm(b.ds)}</span></a>`;
    }).join('');
    $('#favs').hidden = false;
  } catch { /* sem rede */ }
})();

// pesquisa
if ($('#search')) $('#search').oninput = (e) => {
  const t = e.target.value.trim().normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  $$('.rrow').forEach((r) => { r.hidden = !!t && !r.dataset.name.normalize('NFD').replace(/[̀-ͯ]/g, '').includes(t); });
  $$('.region').forEach((s) => { s.hidden = !s.querySelector('.rrow:not([hidden])'); });
};

// mapa: melhor nota da semana ou um dia concreto
$$('#mapDay button').forEach((b) => {
  b.onclick = () => {
    $$('#mapDay button').forEach((x) => x.setAttribute('aria-checked', x === b));
    $$('.pt-map .dot').forEach((a) => {
      const sc = a.dataset.scores.split(',').map(Number);
      const v = b.dataset.v === 'best' ? Math.max(...sc) : sc[+b.dataset.v];
      const c = a.querySelector('circle');
      c.setAttribute('fill', scoreColor(v ?? 0));
      a.querySelector('title').textContent = `${a.dataset.name}: ${v ?? '—'}`;
    });
  };
});

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
