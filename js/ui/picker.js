// Escolher pesqueiro: lista com pesquisa, "perto de mim", guardados e recentes.
// A lista completa (links) vem já na página, gerada no servidor; aqui só a interação.
import { SPOTS } from '../config.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const norm = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const km = (a, b) => {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
const item = (s, extra = '') => `<a class="pk-item" href="${s.id}/"><span>${s.name}</span><small>${extra || s.region}</small></a>`;

/** Guarda o pesqueiro aberto na lista de recentes. */
export function rememberSpot(id) {
  const r = read('recent').filter((x) => x !== id);
  r.unshift(id);
  try { localStorage.setItem('recent', JSON.stringify(r.slice(0, 5))); } catch { /* privado */ }
}

export function initPicker(current) {
  const dlg = $('#picker');
  if (!dlg) return;
  const open = () => {
    const favs = read('favs').map((id) => SPOTS.find((s) => s.id === id)).filter(Boolean);
    const rec = read('recent').filter((id) => id !== current && !read('favs').includes(id)).map((id) => SPOTS.find((s) => s.id === id)).filter(Boolean).slice(0, 3);
    $('#pkMine').innerHTML = (favs.length ? `<div class="pk-h">Guardados</div>${favs.map((s) => item(s, '★ ' + s.region)).join('')}` : '')
      + (rec.length ? `<div class="pk-h">Vistos recentemente</div>${rec.map((s) => item(s)).join('')}` : '');
    $('#pkSearch').value = '';
    filter('');
    dlg.showModal();
    if (matchMedia('(pointer: fine)').matches) $('#pkSearch').focus();
  };
  const filter = (q) => {
    const t = norm(q.trim());
    $$('.pk-all .pk-item', dlg).forEach((a) => { a.hidden = !!t && !norm(a.textContent).includes(t); });
    $$('.pk-all .pk-group', dlg).forEach((g) => { g.hidden = !g.querySelector('.pk-item:not([hidden])'); });
    $('#pkMine').hidden = !!t;
    $('#pkEmpty').hidden = !t || !!$('.pk-all .pk-item:not([hidden])', dlg);
  };
  $('#pkSearch').oninput = (e) => filter(e.target.value);
  $('#pkSearch').onkeydown = (e) => {
    if (e.key === 'Enter') { const a = $('.pk-all .pk-item:not([hidden])', dlg); if (a) location.href = a.href; }
  };
  $('#pkNear').onclick = () => {
    const b = $('#pkNear');
    if (!navigator.geolocation) { b.textContent = 'Localização indisponível neste browser'; return; }
    b.textContent = 'A procurar…';
    navigator.geolocation.getCurrentPosition((pos) => {
      const me = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const near = SPOTS.map((s) => ({ s, d: km(me, s) })).sort((x, y) => x.d - y.d).slice(0, 4);
      $('#pkMine').hidden = false;
      $('#pkMine').innerHTML = `<div class="pk-h">Mais perto de ti</div>${near.map(({ s, d }) => item(s, `${Math.round(d)} km · ${s.region}`)).join('')}` + $('#pkMine').innerHTML.replace(/<div class="pk-h">Mais perto de ti<\/div>.*?(?=<div class="pk-h">|$)/s, '');
      b.textContent = 'Perto de mim ✓';
    }, () => { b.textContent = 'Não foi possível saber a localização'; }, { timeout: 10000, maximumAge: 600000 });
  };
  $$('[data-pick]').forEach((b) => { b.onclick = open; });
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  $('#pkClose').onclick = () => dlg.close();
}
