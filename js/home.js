// Página inicial: o conteúdo vem já gerado no servidor; aqui só a interação.
import { SPOTS, ALIASES } from './config.js';
import { initPicker } from './ui/picker.js';
import { scoreColor, wdShort, dm, cap } from './ui/format.js';
import { communityOn, api, photoUrl } from './community/backend.js';
import { mountHeader } from './community/header.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// endereços antigos: .../?spot=sesimbra -> .../sesimbra/
const q = new URLSearchParams(location.search).get('spot');
if (q) {
  const id = ALIASES[q] || q;
  if (SPOTS.some((s) => s.id === id)) location.replace(`${id}/` + (location.search.includes('mode=') ? `?mode=${new URLSearchParams(location.search).get('mode')}` : ''));
}

initPicker(null);
mountHeader();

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
      const b = days[bi], t = days[0];
      const hhmm = (ms) => new Date(ms).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Lisbon' });
      return `<a class="opp" href="${s.id}/" style="--c:${scoreColor(b.score)}">
        <span class="o-score">${b.score}</span>
        <span class="o-main"><b>${s.name}</b><small>Hoje: ${t.past ? '—' : t.score}</small></span>
        <span class="o-when"><b>Melhor: ${bi === 0 ? 'hoje' : cap(wdShort(b.ds)) + ' ' + dm(b.ds)}</b>${b.win ? `<small>${hhmm(b.win)}–${hhmm(b.win + 7200e3)}</small>` : ''}</span></a>`;
    }).join('');
    $('#favs').hidden = false;
  } catch { /* sem rede */ }
})();

// zona técnica: fechada por defeito, lembra-se se ficou aberta; abre sozinha em links para uma região (#regiao)
const tech = $('#techHome');
if (tech) {
  let want = false;
  try { want = JSON.parse(localStorage.getItem('techHome')) === true; } catch { /* sem localStorage */ }
  const openForHash = () => {
    const el = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (el && tech.contains(el)) { tech.open = true; el.scrollIntoView(); return true; }
    return false;
  };
  if (!openForHash() && want) tech.open = true;
  tech.addEventListener('toggle', () => { try { localStorage.setItem('techHome', tech.open); } catch { /* privado */ } });
  addEventListener('hashchange', openForHash);
}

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

// da comunidade: as últimas capturas com foto
if (communityOn() && $('#comHome')) (async () => {
  try {
    const rows = (await (await api()).posts({ limit: 24 })).filter((p) => p.fotos?.length).slice(0, 6);
    if (!rows.length) return;
    const e = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
    $('#comList').innerHTML = rows.map((p) => {
      const sp = SPOTS.find((s) => s.id === p.pesqueiro);
      return `<a class="ch-tile" href="comunidade/?p=${p.id}"><img src="${e(photoUrl(p.fotos[0]))}" alt="" loading="lazy">
        <span><b>${e(p.especie)}${p.maior_cm ? ` · ${p.maior_cm} cm` : ''}</b><small>${e(sp ? sp.name : p.regiao)} · @${e(p.perfil?.nome_utilizador)}</small></span></a>`;
    }).join('');
    $('#comHome').hidden = false;
  } catch { /* sem rede ou sem servidor */ }
})();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
