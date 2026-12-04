// Página /comunidade/: últimas capturas de toda a gente, com filtros por região e espécie.
import { REGIONS } from '../config.js';
import { SPECIES } from '../species.js';
import { I } from '../ui/icons.js';
import { initPicker } from '../ui/picker.js';
import { api, communityOn } from './backend.js';
import { mountHeader } from './header.js';
import { $, esc, showPosts, openComposer, spotById, niceError, cacheMe, commentsBlock } from './ui.js';

initPicker(null);
mountHeader();
const PAGE = 12;
const q = new URLSearchParams(location.search);
const filt = { regiao: q.get('regiao') || '', especie: q.get('especie') || '' };
let A, last = null, all = [];

async function start() {
  const feed = $('#feed');
  if (!communityOn()) { feed.innerHTML = '<p class="muted">A comunidade ainda não abriu. Volta em breve!</p>'; $('#cmBar').hidden = true; return; }
  A = await api();
  if (await A.user()) A.me().then(cacheMe).catch(() => {});
  $('#fRegiao').innerHTML = `<option value="">Todas as regiões</option>${REGIONS.map((r) => `<option ${r === filt.regiao ? 'selected' : ''}>${esc(r)}</option>`).join('')}`;
  $('#fEspecie').innerHTML = `<option value="">Todas as espécies</option>${SPECIES.map((x) => `<option ${x.name === filt.especie ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}`;
  $('#fRegiao').onchange = (e) => setFilter('regiao', e.target.value);
  $('#fEspecie').onchange = (e) => setFilter('especie', e.target.value);
  $('#publish').onclick = () => openComposer({ onDone: () => load() });
  $('#more').onclick = () => load(true);

  // ligação direta para uma publicação (?p=123)
  const pid = +q.get('p');
  if (pid) {
    const p = await A.post(pid).catch(() => null);
    const one = $('#one');
    one.hidden = false;
    if (p) {
      one.classList.add('with-cmts');
      await showPosts($('#oneBox'), [p]);
      $('#oneBox').insertAdjacentHTML('afterend', '<div class="card" id="oneCmts"></div>');
      commentsBlock($('#oneCmts'), { post: p.id }).then(toHash);
    } else $('#oneBox').innerHTML = '<p class="muted">Esta publicação já não existe ou foi escondida.</p>';
  }
  sideForum();
  await load();
}

// coluna ao lado: conversas no fórum (da mesma espécie ou região, se houver filtro)
async function sideForum() {
  const box = $('#sideForum');
  try {
    const by = filt.especie ? { especie: filt.especie } : filt.regiao ? { regiao: filt.regiao } : {};
    let rows = await A.topics({ ...by, limit: 5 });
    if (!rows.length && Object.keys(by).length) rows = await A.topics({ limit: 5 });
    box.innerHTML = `<h3>${I.forum()} No fórum</h3>
      ${rows.length ? `<div class="side-list">${rows.map((t) => `<a href="forum/?t=${t.id}"><span>${esc(t.titulo)}</span><b>${t.respostas}</b></a>`).join('')}</div>` : '<p class="small muted">Ainda sem tópicos.</p>'}
      <p class="small" style="margin:8px 0 0"><a href="forum/${filt.especie ? '?especie=' + encodeURIComponent(filt.especie) : ''}">Ir ao fórum →</a></p>`;
  } catch { box.innerHTML = ''; }
}

function setFilter(k, v) {
  filt[k] = v;
  const u = new URL(location.href);
  ['regiao', 'especie', 'p'].forEach((x) => u.searchParams.delete(x));
  for (const [a, b] of Object.entries(filt)) if (b) u.searchParams.set(a, b);
  history.replaceState(null, '', u);
  $('#one').hidden = true;
  sideForum();
  load();
}

async function load(more = false) {
  const feed = $('#feed'), btn = $('#more');
  if (!more) { last = null; all = []; feed.innerHTML = '<div class="skeleton" style="height:320px"></div>'; }
  btn.disabled = true;
  try {
    const rows = await A.posts({ ...filt, before: last, limit: PAGE });
    all = all.concat(rows);
    if (!more && !rows.length) {
      feed.innerHTML = `<div class="empty">${I.fish()}<p><b>Ainda sem capturas${filt.especie ? ' de ' + esc(filt.especie.toLowerCase()) : ''}${filt.regiao ? ' em ' + esc(filt.regiao) : ''}.</b><br><span class="muted">Sê o primeiro a publicar.</span></p></div>`;
    } else await showPosts(feed, rows, { append: more, onDeleted: (p) => { all = all.filter((x) => x.id !== p.id); side(); } });
    last = rows.at(-1)?.id ?? last;
    btn.hidden = rows.length < PAGE;
    side();
  } catch (e) { feed.innerHTML = `<div class="warnbox lv2">${I.alert()}<div>Não foi possível carregar: ${esc(niceError(e))}</div></div>`; }
  btn.disabled = false;
}

// coluna ao lado: o que se está a apanhar e onde (a partir do que está carregado)
function side() {
  const fish = all.filter((p) => p.quantidade > 0);
  const sp = {}, spots = {};
  for (const p of fish) sp[p.especie] = (sp[p.especie] || 0) + p.quantidade;
  for (const p of all) if (p.pesqueiro) spots[p.pesqueiro] = (spots[p.pesqueiro] || 0) + 1;
  const top = Object.entries(sp).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const hot = Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => [spotById(id), n]).filter(([s]) => s);
  $('#sideStats').innerHTML = all.length ? `
    ${top.length ? `<h3>${I.fish()} O que se está a apanhar</h3><div class="side-list">${top.map(([n, c]) => `<a href="comunidade/?especie=${encodeURIComponent(n)}"><span>${esc(n)}</span><b>${c}</b></a>`).join('')}</div>` : ''}
    ${hot.length ? `<h3>${I.pin()} Pesqueiros com mais saídas</h3><div class="side-list">${hot.map(([s, n]) => `<a href="${s.id}/"><span>${esc(s.name)}</span><b>${n}</b></a>`).join('')}</div>` : ''}` : '';
}

// ligação direta a um comentário (#c123), por exemplo a partir de uma notificação
function toHash() {
  const el = /^#c\d+$/.test(location.hash) && $(location.hash);
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
}
addEventListener('hashchange', toHash);

start().catch((e) => { $('#feed').innerHTML = `<div class="warnbox lv2">${I.alert()}<div>${esc(niceError(e))}</div></div>`; });
