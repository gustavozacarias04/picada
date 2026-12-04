// Página /forum/: lista de tópicos (por secção, região, pesqueiro ou espécie) e cada tópico (?t=123).
import { REGIONS } from '../config.js';
import { I } from '../ui/icons.js';
import { initPicker } from '../ui/picker.js';
import { api, communityOn, photoUrl } from './backend.js';
import { mountHeader } from './header.js';
import { $, $$, esc, avatar, nameOf, timeAgo, richText, spotById, niceError, toast, cacheMe, loginUrl,
  SECCOES, topicRow, openTopicComposer, commentsBlock, reportDialog } from './ui.js';

initPicker(null);
mountHeader();
const PAGE = 20;
const q = new URLSearchParams(location.search);
const filt = { seccao: q.get('seccao') || '', regiao: q.get('regiao') || '', pesqueiro: q.get('pesqueiro') || '', especie: q.get('especie') || '' };
if (!SECCOES[filt.seccao]) filt.seccao = '';
let A, me = null, offset = 0;
const main = $('#forum');
const fail = (e) => `<div class="warnbox lv2">${I.alert()}<div>Não foi possível carregar: ${esc(niceError(e))}</div></div>`;

async function start() {
  if (!communityOn()) { main.innerHTML = '<p class="muted">A comunidade ainda não abriu. Volta em breve!</p>'; $('#newTopic').hidden = true; return; }
  A = await api();
  if (await A.user()) { me = await A.me().catch(() => null); if (me) cacheMe(me); }
  $('#newTopic').onclick = () => openTopicComposer({ spot: filt.pesqueiro || null, especie: filt.especie || null, seccao: filt.seccao || null });
  sideSections();
  const t = +q.get('t');
  if (t) return thread(t);
  list();
}

// ---------------------------------------------------------------- lista
function list() {
  const sp = spotById(filt.pesqueiro);
  main.innerHTML = `
    <div class="fm-secs" role="group" aria-label="Secções">
      <button type="button" data-s="" aria-pressed="${!filt.seccao}">Tudo</button>
      ${Object.entries(SECCOES).map(([k, x]) => `<button type="button" data-s="${k}" aria-pressed="${filt.seccao === k}">${esc(x.t)}</button>`).join('')}
    </div>
    <div class="cm-bar">
      <select id="fRegiao" aria-label="Região"><option value="">Todas as regiões</option>${REGIONS.map((r) => `<option ${r === filt.regiao ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
      ${sp ? `<button class="fchip" type="button" data-x="pesqueiro">${I.pin()} ${esc(sp.name)} ${I.x()}</button>` : ''}
      ${filt.especie ? `<button class="fchip" type="button" data-x="especie">${I.fish()} ${esc(filt.especie)} ${I.x()}</button>` : ''}
    </div>
    ${sp ? `<p class="small fm-note">Conversas sobre ${esc(sp.name)}. <a href="${sp.id}/">Ver a previsão para ${esc(sp.name)} →</a></p>` : ''}
    <div class="tp-list" id="tpList"><div class="skeleton" style="height:300px"></div></div>
    <button class="btn ghost cm-more" type="button" id="more" hidden>Ver mais</button>`;
  $$('.fm-secs button').forEach((b) => { b.onclick = () => setFilter('seccao', b.dataset.s); });
  $('#fRegiao').onchange = (e) => setFilter('regiao', e.target.value);
  $$('.fchip').forEach((b) => { b.onclick = () => setFilter(b.dataset.x, ''); });
  $('#more').onclick = () => load(true);
  load();
}

function setFilter(k, v) {
  filt[k] = v;
  const u = new URL(location.href);
  ['seccao', 'regiao', 'pesqueiro', 'especie', 't'].forEach((x) => u.searchParams.delete(x));
  for (const [a, b] of Object.entries(filt)) if (b) u.searchParams.set(a, b);
  history.replaceState(null, '', u);
  list();
}

async function load(more = false) {
  const box = $('#tpList'), btn = $('#more');
  if (!more) offset = 0;
  btn.disabled = true;
  try {
    const rows = await A.topics({ ...filt, offset, limit: PAGE });
    offset += rows.length;
    if (!more && !rows.length) {
      const what = [filt.seccao && SECCOES[filt.seccao].t.toLowerCase(), filt.especie && filt.especie.toLowerCase(), spotById(filt.pesqueiro)?.name, filt.regiao].filter(Boolean);
      box.innerHTML = `<div class="empty">${I.forum()}<p><b>Ainda sem tópicos${what.length ? ' sobre ' + esc(what.join(', ')) : ''}.</b><br><span class="muted">Abre o primeiro: pergunta, partilha uma dica ou combina uma saída.</span></p>
        <button class="btn" type="button" id="firstTopic">${I.plus()} Novo tópico</button></div>`;
      $('#firstTopic').onclick = () => $('#newTopic').click();
    } else {
      if (!more) box.innerHTML = '';
      box.insertAdjacentHTML('beforeend', rows.map(topicRow).join(''));
    }
    btn.hidden = rows.length < PAGE;
  } catch (e) { box.innerHTML = fail(e); }
  btn.disabled = false;
}

function sideSections() {
  $('#secs').innerHTML = `<h3>${I.forum()} Secções</h3><div class="side-list sec-list">${Object.entries(SECCOES).map(([k, x]) =>
    `<a href="forum/?seccao=${k}"><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></a>`).join('')}</div>`;
}

// ---------------------------------------------------------------- um tópico
async function thread(id) {
  main.innerHTML = '<div class="skeleton" style="height:320px"></div>';
  let t;
  try { t = await A.topic(id); } catch (e) { main.innerHTML = fail(e); return; }
  if (!t) {
    main.innerHTML = `<section class="card"><h1>Tópico não encontrado</h1><p class="muted">Foi apagado ou escondido depois de denúncias.</p><a class="btn" href="forum/">Ver o fórum</a></section>`;
    return;
  }
  document.title = `${t.titulo} | Fórum | Picada`;
  const u = t.perfil || {}, sp = spotById(t.pesqueiro), mine = me?.id === t.autor;
  main.innerHTML = `
    <a class="back-link" href="forum/${t.seccao ? '?seccao=' + t.seccao : ''}">${I.left()} ${esc(SECCOES[t.seccao]?.t || 'Fórum')}</a>
    <article class="card tp-full" id="tp">
      <header class="tp-head">
        <h1>${t.fixo ? I.thumbtack() : ''}${t.fechado ? I.lock() : ''}${esc(t.titulo)}</h1>
        <div class="tp-by">
          <a class="po-user" href="perfil/?u=${esc(u.nome_utilizador)}">${avatar(u, 40)}<span><b>${esc(nameOf(u))}</b><small>@${esc(u.nome_utilizador)} · ${timeAgo(t.criado_em)}${t.editado_em ? ' · editado' : ''}</small></span></a>
        </div>
      </header>
      <div class="tp-text">${richText(t.texto)}</div>
      ${t.fotos?.length ? `<div class="po-photos tp-photos n${Math.min(t.fotos.length, 4)}">${t.fotos.map((f, k) => `<img src="${esc(photoUrl(f))}" alt="Foto ${k + 1} de ${t.fotos.length}" loading="lazy">`).join('')}</div>` : ''}
      ${sp || t.especie || t.regiao ? `<div class="tp-links">
        ${sp ? `<a class="chip-l" href="${sp.id}/">${I.pin()} ${esc(sp.name)} <small>previsão</small></a>` : t.regiao ? `<a class="chip-l" href="forum/?regiao=${encodeURIComponent(t.regiao)}">${I.pin()} ${esc(t.regiao)}</a>` : ''}
        ${t.especie ? `<a class="chip-l" href="comunidade/?especie=${encodeURIComponent(t.especie)}">${I.fish()} ${esc(t.especie)} <small>capturas</small></a>` : ''}
      </div>` : ''}
      <footer class="po-act">
        <button type="button" id="tpShare">${I.share()}<span>Partilhar</span></button>
        ${mine ? `<button type="button" id="tpEdit">${I.edit()}<span>Editar</span></button><button type="button" id="tpDel">${I.trash()}<span>Apagar</span></button>`
          : `<button type="button" id="tpRep">${I.flag()}<span>Denunciar</span></button>`}
        ${t.oculto ? '<span class="po-hidden">Escondido após denúncias — só tu o vês</span>' : ''}
      </footer>
    </article>
    <section class="card" id="replies"></section>`;
  $('#tpShare').onclick = async () => {
    const url = new URL(`forum/?t=${t.id}`, document.baseURI).href;
    if (navigator.share) { try { await navigator.share({ title: t.titulo, url }); } catch { /* cancelado */ } return; }
    await navigator.clipboard?.writeText(url); toast('Ligação copiada.');
  };
  if (mine) {
    $('#tpEdit').onclick = () => openTopicComposer({ edit: t, onDone: () => thread(id) });
    $('#tpDel').onclick = async () => {
      if (!confirm('Apagar este tópico e todas as respostas? Não dá para desfazer.')) return;
      try { await A.deleteTopic(t); toast('Tópico apagado.'); location.href = 'forum/'; } catch (e) { toast(niceError(e), 'bad'); }
    };
  } else $('#tpRep').onclick = () => (me ? reportDialog(t.id, A, 'topic') : (location.href = loginUrl()));
  commentsBlock($('#replies'), { topic: t.id, closed: t.fechado }).then(toHash);
  related(t);
}

// ao lado: outros tópicos do mesmo pesqueiro, espécie ou secção
async function related(t) {
  const by = t.pesqueiro ? { pesqueiro: t.pesqueiro } : t.especie ? { especie: t.especie } : { seccao: t.seccao };
  const label = t.pesqueiro ? `Mais sobre ${spotById(t.pesqueiro)?.name}` : t.especie ? `Mais sobre ${t.especie.toLowerCase()}` : `Mais em ${SECCOES[t.seccao]?.t}`;
  try {
    const rows = (await A.topics({ ...by, limit: 6 })).filter((x) => x.id !== t.id).slice(0, 5);
    if (!rows.length) return;
    $('#secs').innerHTML = `<h3>${I.forum()} ${esc(label)}</h3><div class="side-list">${rows.map((x) => `<a href="forum/?t=${x.id}"><span>${esc(x.titulo)}</span><b>${x.respostas}</b></a>`).join('')}</div>`;
  } catch { /* fica a lista de secções */ }
}

// ligação direta a uma resposta (#c123), por exemplo a partir de uma notificação
function toHash() {
  const el = /^#c\d+$/.test(location.hash) && $(location.hash);
  if (el) { el.scrollIntoView({ block: 'center' }); el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
}
addEventListener('hashchange', toHash);

start().catch((e) => { main.innerHTML = fail(e); });
