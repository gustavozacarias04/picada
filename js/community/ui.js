// Comunidade: peças de interface partilhadas (publicações, comentários, fórum, formulários, fotos, avisos).
import { SPOTS, REGIONS } from '../config.js';
import { SPECIES } from '../species.js';
import { BAITS } from '../catches.js';
import { I } from '../ui/icons.js';
import { scoreColor, label } from '../ui/format.js';
import { api, photoUrl } from './backend.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const H = 3600e3;

export const MODOS = { costa: 'Costa', barco: 'Barco', estuario: 'Estuário', submarina: 'Submarina' };
export const MOTIVOS = { spam: 'Publicidade ou spam', ofensivo: 'Ofensivo ou insultuoso', ilegal: 'Pesca ilegal (tamanho, defeso, zona proibida)', falso: 'Falso (por ex. foto que não é desta pessoa)', outro: 'Outro motivo' };

export const SECCOES = {
  conversa: { t: 'Conversa geral', d: 'De tudo um pouco.' },
  tecnicas: { t: 'Técnicas e iscos', d: 'Como, quando e com quê.' },
  pesqueiros: { t: 'Pesqueiros e condições', d: 'Como está o mar, acessos, onde ir.' },
  material: { t: 'Material', d: 'Canas, carretos, linhas, amostras.' },
  saidas: { t: 'Combinar saídas', d: 'Junta-te a outros para ir pescar.' },
  regras: { t: 'Leis e licenças', d: 'Licenças, tamanhos mínimos, defesos.' },
};

// ---------- utilitários ----------
export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) { const d = Math.floor(s / 86400); return d === 1 ? 'ontem' : `há ${d} dias`; }
  return new Date(iso).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short', year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' });
}
const dayTxt = (ds) => new Date(ds + 'T12:00:00').toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '');
export const spotById = (id) => SPOTS.find((s) => s.id === id);

/** Texto escrito por pessoas: escapado, com ligações e @menções a perfis. */
export function richText(s) {
  return esc(s)
    .replace(/\bhttps?:\/\/[^\s<]+?(?=[.,;:!?)]*(?:\s|<|&quot;|$))/g, (u) => `<a href="${u}" target="_blank" rel="nofollow ugc noopener">${u.replace(/^https?:\/\//, '').slice(0, 60)}</a>`)
    .replace(/(^|[\s(])@([a-z0-9_.]{3,20})/g, (_m, a, u) => {
      const n = u.replace(/\.+$/, '').length >= 3 ? u.replace(/\.+$/, '') : u; // "@duarte." no fim da frase
      return `${a}<a class="mention" href="perfil/?u=${n}">@${n}</a>${u.slice(n.length)}`;
    });
}
export const nameOf = (p) => p?.nome || p?.nome_utilizador || '';

export function avatar(p, size = 40) {
  const url = p?.foto ? photoUrl(p.foto) : '';
  const ini = (nameOf(p) || '?').trim().charAt(0).toUpperCase();
  return url ? `<img class="av" src="${esc(url)}" alt="" width="${size}" height="${size}" loading="lazy" style="--s:${size}px">`
    : `<span class="av av-ini" style="--s:${size}px" aria-hidden="true">${esc(ini)}</span>`;
}

/** Guarda o meu perfil (nome e foto) para o cabeçalho mostrar sem carregar nada. */
export function cacheMe(p) {
  try { if (p) localStorage.setItem('me', JSON.stringify({ u: p.nome_utilizador, n: p.nome, f: p.foto })); else localStorage.removeItem('me'); } catch { /* privado */ }
  document.dispatchEvent(new CustomEvent('me-changed'));
}
export const cachedMe = () => { try { return JSON.parse(localStorage.getItem('me')); } catch { return null; } };

export const loginUrl = (next = location.pathname.replace(new URL('.', document.baseURI).pathname, '') + location.search) => `entrar/?next=${encodeURIComponent(next)}`;

let toastT;
export function toast(msg, kind = '') {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.className = 'toast show ' + kind; el.textContent = msg;
  clearTimeout(toastT); toastT = setTimeout(() => { el.className = 'toast ' + kind; }, 3200);
}

/** Mensagens do servidor em português simples. */
export function niceError(e) {
  const m = String(e?.message || e);
  if (/duplicate key.*(nome_utilizador|perfis)/i.test(m) || /perfis_nome_utilizador_key/.test(m)) return 'Esse nome de utilizador já está ocupado.';
  if (/duplicate key.*denuncias/i.test(m) || /denuncias_(pkey|forum)/.test(m)) return 'Já tinhas feito esta denúncia.';
  if (/limite de 20/i.test(m)) return 'Chegaste ao limite de 20 publicações por dia.';
  if (/topicos_titulo_check/.test(m)) return 'O título tem de ter entre 5 e 120 letras.';
  if (/topicos_texto_check|comentarios_texto_check/.test(m)) return 'Escreve alguma coisa.';
  if (/data_recente/.test(m)) return 'Só dá para publicar saídas dos últimos 30 dias.';
  if (/com_peixe_tem_especie/.test(m)) return 'Escolhe a espécie.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Sem ligação. Tenta outra vez.';
  if (/rate limit|too many/i.test(m)) return 'Demasiados pedidos seguidos. Espera um minuto.';
  return m.replace(/^.*?exception:?\s*/i, '');
}

// ---------- fotos: reduzir no telemóvel (e tirar a localização GPS) ----------
/** Devolve um JPEG reduzido. Redesenhar numa tela deita fora os metadados (EXIF/GPS). */
export async function shrink(file, max = 1600, square = false) {
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch {
    src = await new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ko(new Error('Formato de imagem não suportado.')); im.src = URL.createObjectURL(file); });
  }
  const w0 = src.width, h0 = src.height;
  let sx = 0, sy = 0, sw = w0, sh = h0;
  if (square) { const m = Math.min(w0, h0); sx = (w0 - m) / 2; sy = (h0 - m) / 2; sw = sh = m; }
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas'); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.82));
}

// ---------- nota da Picada para o dia/hora da saída ----------
let idxP;
export async function dayScore(spot, ds) {
  if (!spot) return null;
  try {
    idxP ||= fetch('data/index.json').then((r) => r.json());
    const s = (await idxP).spots.find((x) => x.id === spot);
    const d = s?.days.find((x) => new Date(x.ds + 12 * H).toISOString().slice(0, 10) === ds);
    return d && !d.past ? d.score : (d?.score ?? null);
  } catch { return null; }
}

// ---------- cartão de publicação ----------
export function postCard(p, { liked = false, mine = false, compact = false } = {}) {
  const u = p.perfil || {}, sp = spotById(p.pesqueiro);
  const fish = p.quantidade > 0;
  const where = sp ? `<a href="${sp.id}/">${I.pin()} ${esc(sp.name)}</a>` : `<span>${I.pin()} ${esc(p.regiao)}</span>`;
  const catchTxt = fish ? `${esc(p.especie)}${p.maior_cm ? ` · ${p.maior_cm} cm` : ''}${p.quantidade > 1 ? ` · ${p.quantidade} peixes` : ''}` : 'Saída sem peixe';
  const score = p.nota_prevista != null ? `<span class="po-score" style="--c:${scoreColor(p.nota_prevista)}" title="Nota que a Picada dava para esse dia: ${label(p.nota_prevista).txt}">Nota Picada <b>${p.nota_prevista}</b></span>` : '';
  return `<article class="post ${fish ? '' : 'no-fish'} ${compact ? 'compact' : ''}" data-id="${p.id}" id="p${p.id}">
    <header class="po-head">
      <a class="po-user" href="perfil/?u=${esc(u.nome_utilizador)}">${avatar(u, 40)}<span><b>${esc(nameOf(u))}</b><small>@${esc(u.nome_utilizador)} · ${timeAgo(p.criado_em)}</small></span></a>
      <button class="icon-btn po-more" type="button" aria-label="Mais opções" aria-haspopup="menu">${I.more()}</button>
    </header>
    ${p.fotos?.length ? `<div class="po-photos n${Math.min(p.fotos.length, 4)}">${p.fotos.map((f, k) => `<img src="${esc(photoUrl(f))}" alt="${esc(fish ? p.especie : 'Foto da saída')}${p.fotos.length > 1 ? ` (${k + 1} de ${p.fotos.length})` : ''}" loading="lazy" decoding="async">`).join('')}</div>` : ''}
    <div class="po-body">
      <div class="po-catch">${fish ? I.fish() : I.hook()}<b>${catchTxt}</b>${score}</div>
      <div class="po-meta">${where}<span>${I.clock()} ${dayTxt(p.data)}${p.hora != null ? `, ${String(p.hora).padStart(2, '0')}h` : ''}</span>${p.isco ? `<span>${I.hook()} ${esc(p.isco)}</span>` : ''}${p.modalidade ? `<span>${esc(MODOS[p.modalidade] || p.modalidade)}</span>` : ''}</div>
      ${p.texto ? `<p class="po-text">${esc(p.texto)}</p>` : ''}
    </div>
    <footer class="po-act">
      <button class="po-like ${liked ? 'on' : ''}" type="button" aria-pressed="${liked}" aria-label="Gosto">${I.heart()}<span>${p.gostos || 0}</span></button>
      <button class="po-com" type="button" aria-label="Comentários">${I.chat()}<span>${p.comentarios || 0}</span></button>
      <button class="po-share" type="button" aria-label="Partilhar">${I.share()}<span>Partilhar</span></button>
      ${p.oculto ? '<span class="po-hidden">Escondida após denúncias — só tu a vês</span>' : ''}
    </footer>
    <div class="po-menu" role="menu" hidden>
      ${mine ? `<button type="button" role="menuitem" data-act="delete">${I.trash()} Apagar publicação</button>`
        : `<button type="button" role="menuitem" data-act="report">${I.flag()} Denunciar</button>`}
      <button type="button" role="menuitem" data-act="link">${I.share()} Copiar ligação</button>
    </div>
  </article>`;
}

const postLink = (id) => new URL(`comunidade/?p=${id}`, document.baseURI).href;

/** Mostra publicações num contentor e liga os botões. Devolve uma função para acrescentar mais. */
export async function showPosts(box, posts, { append = false, compact = false, onDeleted } = {}) {
  const A = await api();
  const me = await A.user();
  const liked = await A.myLikes(posts.map((p) => p.id)).catch(() => new Set());
  const html = posts.map((p) => postCard(p, { liked: liked.has(p.id), mine: me?.id === p.autor, compact })).join('');
  if (append) box.insertAdjacentHTML('beforeend', html); else box.innerHTML = html;
  posts.forEach((p) => bindPost($(`.post[data-id="${p.id}"]`, box), p, A, me, onDeleted));
}

function bindPost(el, p, A, me, onDeleted) {
  if (!el || el.dataset.bound) return;
  el.dataset.bound = '1';
  const like = $('.po-like', el), menu = $('.po-menu', el);
  like.onclick = async () => {
    if (!me) { location.href = loginUrl(); return; }
    const on = like.classList.toggle('on'), n = $('span', like);
    like.setAttribute('aria-pressed', on); n.textContent = +n.textContent + (on ? 1 : -1);
    if (on) like.classList.add('pop'), setTimeout(() => like.classList.remove('pop'), 400);
    try { await (on ? A.like(p.id) : A.unlike(p.id)); }
    catch (e) { like.classList.toggle('on'); n.textContent = +n.textContent + (on ? -1 : 1); toast(niceError(e), 'bad'); }
  };
  $('.po-com', el).onclick = () => {
    const wrap = el.closest('.with-cmts');
    if (!wrap) { openPostDialog(p); return; }
    const t = $('.cmt-form textarea', wrap);
    if (t) t.focus(); else $('.cmts', wrap)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  $('.po-share', el).onclick = async () => {
    const url = postLink(p.id), title = p.quantidade > 0 ? `${p.especie}${p.maior_cm ? ` de ${p.maior_cm} cm` : ''} — Picada` : 'Picada';
    if (navigator.share) { try { await navigator.share({ title, url }); } catch { /* cancelado */ } return; }
    await navigator.clipboard?.writeText(url); toast('Ligação copiada.');
  };
  $('.po-more', el).onclick = (e) => {
    e.stopPropagation();
    const open = menu.hidden;
    $$('.po-menu').forEach((m) => { m.hidden = true; });
    menu.hidden = !open;
  };
  menu.onclick = async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    menu.hidden = true;
    if (act === 'link') { await navigator.clipboard?.writeText(postLink(p.id)); toast('Ligação copiada.'); }
    if (act === 'delete') {
      if (!confirm('Apagar esta publicação e as fotos? Não dá para desfazer.')) return;
      try { await A.deletePost(p); el.remove(); toast('Publicação apagada.'); onDeleted?.(p); } catch (err) { toast(niceError(err), 'bad'); }
    }
    if (act === 'report') { if (!me) { location.href = loginUrl(); return; } reportDialog(p.id, A, 'post'); }
  };
}
document.addEventListener('click', (e) => { if (!e.target.closest('.po-menu, .po-more')) $$('.po-menu').forEach((m) => { m.hidden = true; }); });

function dlg(id) {
  let d = $('#' + id);
  if (!d) { d = document.createElement('dialog'); d.id = id; d.className = 'cdlg'; document.body.appendChild(d); }
  d.onclick = (e) => { if (e.target === d) d.close(); };
  return d;
}
const closeBtn = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form>`;

export function reportDialog(id, A, kind = 'post') {
  const d = dlg('reportDlg');
  const what = { post: 'publicação', topic: 'tópico', comment: 'comentário' }[kind];
  d.innerHTML = `${closeBtn}<form class="dlg-body cform" id="repForm">
    <h3>${I.flag()} Denunciar ${what}</h3>
    <p class="small muted">Com 3 denúncias de pessoas diferentes, deixa de aparecer até alguém rever.</p>
    <div class="radios">${Object.entries(MOTIVOS).map(([k, t], i) => `<label class="radio"><input type="radio" name="m" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</div>
    <div class="dlg-row"><button class="btn" type="submit">Enviar denúncia</button></div></form>`;
  $('#repForm', d).onsubmit = async (e) => {
    e.preventDefault();
    try { await A.report(id, e.target.m.value, kind); d.close(); toast('Obrigado. A denúncia foi registada.'); }
    catch (err) { toast(niceError(err), 'bad'); }
  };
  d.showModal();
}

/** Abre uma publicação numa janela (perfil, página do pesqueiro). */
export async function openPostDialog(p) {
  const d = dlg('postDlg');
  d.classList.add('wide');
  d.innerHTML = `${closeBtn}<div class="dlg-body with-cmts"><div id="postOne"></div><div id="postCmts"></div></div>`;
  d.showModal();
  await showPosts($('#postOne', d), [p], { onDeleted: () => { d.close(); location.reload(); } });
  commentsBlock($('#postCmts', d), { post: p.id });
}

/** Atualiza o número de comentários de uma publicação em todo o lado onde aparece. */
const setPostCount = (id, n) => $$(`.post[data-id="${id}"] .po-com span`).forEach((x) => { x.textContent = n; });

// ---------- comentários (nas capturas) e respostas (no fórum) ----------
function commentHtml(c, mine, canReply) {
  const u = c.perfil || {};
  return `<div class="cmt ${c.oculto ? 'is-hidden' : ''}" data-id="${c.id}" id="c${c.id}">
    <a class="cmt-av" href="perfil/?u=${esc(u.nome_utilizador)}" tabindex="-1" aria-hidden="true">${avatar(u, 34)}</a>
    <div class="cmt-b">
      <div class="cmt-h"><a href="perfil/?u=${esc(u.nome_utilizador)}"><b>${esc(nameOf(u))}</b></a><small>@${esc(u.nome_utilizador)} · ${timeAgo(c.criado_em)}${c.editado_em ? ' · editado' : ''}</small></div>
      <p class="cmt-t">${richText(c.texto)}</p>
      <div class="cmt-a">
        ${canReply ? `<button type="button" data-act="reply">${I.reply()} Responder</button>` : ''}
        ${mine ? `<button type="button" data-act="edit">${I.edit()} Editar</button><button type="button" data-act="delete">${I.trash()} Apagar</button>`
          : `<button type="button" data-act="report" aria-label="Denunciar comentário">${I.flag()}</button>`}
        ${c.oculto ? '<span class="po-hidden">Escondido após denúncias — só tu o vês</span>' : ''}
      </div>
    </div>
  </div>`;
}

/** Lista de comentários de uma captura (post) ou respostas de um tópico (topic), com o formulário. */
export async function commentsBlock(box, { post = null, topic = null, closed = false, onCount = null } = {}) {
  const A = await api();
  const user = await A.user();
  const me = user ? await A.me().catch(() => null) : null;
  const word = topic ? { many: 'Respostas', none: 'Ainda sem respostas. Sê o primeiro a ajudar.', verb: 'responder', ph: 'Escreve a tua resposta…' }
    : { many: 'Comentários', none: 'Ainda sem comentários.', verb: 'comentar', ph: 'Escreve um comentário…' };
  box.classList.add('cmts');
  box.innerHTML = `<h3 class="cmts-h">${I.chat()} ${word.many} <b class="cmts-n"></b></h3>
    <div class="cmts-list"><div class="skeleton" style="height:64px"></div></div><div class="cmts-form"></div>`;
  const list = $('.cmts-list', box), form = $('.cmts-form', box);
  let rows = [];
  try { rows = await A.comments({ post, topic }); } catch (e) { list.innerHTML = `<p class="muted small">Não foi possível carregar (${esc(niceError(e))}).</p>`; return; }
  const draw = () => {
    list.innerHTML = rows.length ? rows.map((c) => commentHtml(c, me?.id === c.autor, !!me && !closed)).join('') : `<p class="muted small cmts-empty">${word.none}</p>`;
    const n = rows.filter((c) => !c.oculto).length;
    $('.cmts-n', box).textContent = n || '';
    if (post) setPostCount(post, n);
    onCount?.(n);
  };
  draw();

  if (closed) form.innerHTML = `<p class="cmts-closed">${I.lock()} Este tópico está fechado a novas respostas.</p>`;
  else if (!me) form.innerHTML = `<a class="btn ghost" href="${loginUrl()}">${I.user()} ${user ? 'Cria o teu perfil' : 'Entra'} para ${word.verb}</a>`;
  else {
    form.innerHTML = `<form class="cmt-form">${avatar(me, 34)}
      <textarea name="t" rows="1" maxlength="2000" placeholder="${word.ph}" aria-label="${word.ph}"></textarea>
      <button class="btn" type="submit" aria-label="Enviar">${I.send()}<span>Enviar</span></button></form>`;
    const f = $('form', form), ta = f.t;
    const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight + 2, 240) + 'px'; ta.style.overflowY = ta.scrollHeight > 240 ? 'auto' : 'hidden'; };
    ta.oninput = grow;
    ta.onkeydown = (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) f.requestSubmit(); };
    f.onsubmit = async (e) => {
      e.preventDefault();
      const texto = ta.value.trim(); if (!texto) { ta.focus(); return; }
      const btn = $('button', f); btn.disabled = true;
      try {
        const c = await A.addComment({ post, topic, texto });
        rows.push(c); draw(); ta.value = ''; grow();
        $(`#c${c.id}`, list)?.classList.add('new');
      } catch (err) { toast(niceError(err), 'bad'); }
      btn.disabled = false;
    };
  }

  list.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const el = b.closest('.cmt'), c = rows.find((x) => x.id === +el.dataset.id);
    const act = b.dataset.act;
    if (act === 'reply') {
      const ta = $('.cmt-form textarea', box); if (!ta) return;
      const tag = `@${c.perfil?.nome_utilizador} `;
      if (!ta.value.includes(tag)) ta.value = tag + ta.value;
      ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); ta.dispatchEvent(new Event('input'));
    }
    if (act === 'report') { if (!me) { location.href = loginUrl(); return; } reportDialog(c.id, A, 'comment'); }
    if (act === 'delete') {
      if (!confirm('Apagar este comentário?')) return;
      try { await A.deleteComment(c.id); rows = rows.filter((x) => x !== c); draw(); toast('Comentário apagado.'); } catch (err) { toast(niceError(err), 'bad'); }
    }
    if (act === 'edit') {
      const t = $('.cmt-t', el);
      t.outerHTML = `<form class="cmt-edit"><textarea rows="3" maxlength="2000">${esc(c.texto)}</textarea>
        <div class="dlg-row"><button class="btn small" type="submit">Guardar</button><button class="btn ghost small" type="button" data-x>Cancelar</button></div></form>`;
      const ef = $('.cmt-edit', el);
      $('textarea', ef).focus();
      $('[data-x]', ef).onclick = draw;
      ef.onsubmit = async (ev) => {
        ev.preventDefault();
        const texto = $('textarea', ef).value.trim(); if (!texto) return;
        try { Object.assign(c, await A.editComment(c.id, texto)); draw(); } catch (err) { toast(niceError(err), 'bad'); }
      };
    }
  };
}

// ---------- fórum ----------
/** Uma linha da lista de tópicos. */
export function topicRow(t) {
  const u = t.perfil || {}, sp = spotById(t.pesqueiro);
  const where = sp ? `<span>${I.pin()} ${esc(sp.name)}</span>` : t.regiao ? `<span>${I.pin()} ${esc(t.regiao)}</span>` : '';
  return `<a class="tp-row ${t.fixo ? 'fixo' : ''}" href="forum/?t=${t.id}">
    ${avatar(u, 40)}
    <span class="tp-main">
      <b class="tp-title">${t.fixo ? I.thumbtack() : ''}${t.fechado ? I.lock() : ''}${esc(t.titulo)}</b>
      <span class="tp-tags"><span class="tp-sec">${esc(SECCOES[t.seccao]?.t || '')}</span>${where}${t.especie ? `<span>${I.fish()} ${esc(t.especie)}</span>` : ''}</span>
      <small>@${esc(u.nome_utilizador)} · ${t.respostas ? `última resposta ${timeAgo(t.ultima_atividade)}` : timeAgo(t.criado_em)}</small>
    </span>
    <span class="tp-n" title="${t.respostas} ${t.respostas === 1 ? 'resposta' : 'respostas'}">${I.chat()}<b>${t.respostas}</b></span>
  </a>`;
}

/** Abrir um tópico novo (ou editar o título e o texto de um meu, com edit). */
export async function openTopicComposer({ spot = null, especie = null, seccao = null, edit = null, onDone = null } = {}) {
  const A = await api();
  if (!(await A.user()) || !(await A.me())) { location.href = loginUrl(); return; }
  const d = dlg('topicDlg');
  d.classList.add('wide');
  const sp = spotById(spot);
  d.innerHTML = `${closeBtn}<form class="dlg-body cform" id="tpForm" novalidate>
    <h3>${I.forum()} ${edit ? 'Editar tópico' : 'Novo tópico'}</h3>
    ${edit ? '' : `<label>Secção<select name="seccao">${Object.entries(SECCOES).map(([k, x]) => `<option value="${k}" ${k === (seccao || (sp ? 'pesqueiros' : especie ? 'tecnicas' : 'conversa')) ? 'selected' : ''}>${esc(x.t)} — ${esc(x.d)}</option>`).join('')}</select></label>`}
    <label>Título<input name="titulo" maxlength="120" required value="${esc(edit?.titulo || '')}" placeholder="${sp ? `Ex.: Como está ${esc(sp.name)} esta semana?` : 'Ex.: Que isco para robalo no inverno?'}"></label>
    <label>Texto<textarea name="texto" rows="6" maxlength="5000" required placeholder="Conta mais. Para chamar alguém, escreve @ e o nome de utilizador.">${esc(edit?.texto || '')}</textarea></label>
    ${edit ? '' : `<fieldset class="tp-about"><legend>Sobre <span class="muted">(opcional — liga o tópico à página do pesqueiro ou da espécie)</span></legend>
      <div class="fgrid">
        <label class="span2">Pesqueiro<select name="pesqueiro"><option value="">— nenhum em especial —</option>${REGIONS.map((r) => `<optgroup label="${esc(r)}">${SPOTS.filter((x) => x.region === r).map((x) => `<option value="${x.id}" ${x.id === spot ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
        <label>Espécie<select name="especie"><option value="">—</option>${SPECIES.map((x) => `<option ${x.name === especie ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <label>Região<select name="regiao"><option value="">Todas</option>${REGIONS.map((r) => `<option ${r === sp?.region ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
      </div></fieldset>
    <div class="cm-photos" id="tpPhotos">
      <label class="cm-add"><input type="file" accept="image/*" multiple id="tpFile" hidden>${I.image()}<b>Juntar fotos</b><small>opcional, até 4</small></label>
    </div>`}
    <div class="dlg-row"><button class="btn" type="submit" id="tpSend">${edit ? 'Guardar' : 'Publicar tópico'}</button><span id="tpMsg" class="small" role="status"></span></div>
  </form>`;
  const f = $('#tpForm', d);
  const files = edit ? [] : photoPicker($('#tpPhotos', d), $('#tpFile', d));
  if (!edit) f.pesqueiro.onchange = () => { const x = spotById(f.pesqueiro.value); if (x) f.regiao.value = x.region; f.regiao.disabled = !!x; };
  if (!edit) f.pesqueiro.onchange();
  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#tpMsg', d), btn = $('#tpSend', d);
    const titulo = f.titulo.value.trim(), texto = f.texto.value.trim();
    if (titulo.length < 5) { msg.textContent = 'O título tem de ter pelo menos 5 letras.'; f.titulo.focus(); return; }
    if (!texto) { msg.textContent = 'Escreve o texto do tópico.'; f.texto.focus(); return; }
    btn.disabled = true;
    const paths = [];
    try {
      let t;
      if (edit) t = await A.updateTopic(edit.id, { titulo, texto });
      else {
        for (let k = 0; k < files.length; k++) { msg.textContent = `A preparar foto ${k + 1} de ${files.length}…`; paths.push(await A.uploadPhoto(await shrink(files[k].file), 'forum')); }
        msg.textContent = 'A publicar…';
        const x = spotById(f.pesqueiro.value);
        t = await A.createTopic({ seccao: f.seccao.value, titulo, texto, pesqueiro: x?.id || null, regiao: x?.region || f.regiao.value || null, especie: f.especie.value || null, fotos: paths });
      }
      files.forEach((x) => URL.revokeObjectURL(x.url));
      d.close(); toast(edit ? 'Tópico guardado.' : 'Tópico publicado!');
      onDone ? onDone(t) : (location.href = `forum/?t=${t.id}`);
    } catch (err) {
      msg.textContent = niceError(err); btn.disabled = false;
      A.removePhotos(paths.splice(0)).catch(() => {});
    }
  };
  d.showModal();
}

/** Escolher fotos (até max) num contentor .cm-photos; devolve a lista viva de ficheiros. */
function photoPicker(box, input, max = 4) {
  const files = [];
  const draw = () => {
    $$('.cm-th', box).forEach((x) => x.remove());
    files.forEach((fl, k) => box.insertAdjacentHTML('beforeend', `<div class="cm-th"><img src="${fl.url}" alt=""><button type="button" data-k="${k}" aria-label="Tirar foto">${I.x()}</button></div>`));
    $('.cm-add', box).hidden = files.length >= max;
    $$('.cm-th button', box).forEach((b) => { b.onclick = () => { URL.revokeObjectURL(files[+b.dataset.k].url); files.splice(+b.dataset.k, 1); draw(); }; });
  };
  input.onchange = (e) => {
    for (const fl of [...e.target.files].slice(0, max - files.length)) files.push({ file: fl, url: URL.createObjectURL(fl) });
    e.target.value = ''; draw();
  };
  draw();
  return files;
}

// ---------- publicar uma captura ----------
const pad = (n) => String(n).padStart(2, '0');
const isoDay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/**
 * Formulário para publicar. spot = pesqueiro sugerido; scoreFor(spot, data, hora) dá a nota da
 * Picada para essa saída (a página do pesqueiro tem a nota hora a hora; nas outras usa-se a do dia).
 */
export async function openComposer({ spot = null, mode = null, scoreFor = null, onDone = null } = {}) {
  const A = await api();
  if (!(await A.user())) { location.href = loginUrl(); return; }
  const me = await A.me();
  if (!me) { location.href = loginUrl(); return; }
  const last = (() => { try { return JSON.parse(localStorage.getItem('lastPost')) || {}; } catch { return {}; } })();
  const sel = spot || last.spot || SPOTS[0].id;
  const now = new Date(), d = dlg('composer');
  d.classList.add('wide');
  d.innerHTML = `${closeBtn}<form class="dlg-body cform composer" id="cmpForm" novalidate>
    <h3>${I.camera()} Publicar captura</h3>
    <div class="cm-photos" id="cmPhotos">
      <label class="cm-add"><input type="file" accept="image/*" multiple id="cmFile" hidden>${I.camera()}<b>Adicionar fotos</b><small>até 4 · a localização GPS das fotos é apagada</small></label>
    </div>
    <div class="seg cm-res" role="radiogroup" aria-label="Resultado">
      <button type="button" role="radio" aria-checked="true" data-res="1">${I.fish()} Apanhei peixe</button>
      <button type="button" role="radio" aria-checked="false" data-res="0">Não apanhei nada</button>
    </div>
    <div class="fgrid">
      <label class="fish">Espécie<select name="especie"><option value="">Escolhe…</option>${SPECIES.map((x) => `<option ${x.name === last.especie ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option>Outra</option></select></label>
      <label class="fish">Quantidade<input type="number" name="quantidade" min="1" max="50" value="1" inputmode="numeric"></label>
      <label class="fish">Maior (cm)<input type="number" name="maior_cm" min="1" max="300" placeholder="opcional" inputmode="numeric"></label>
      <label>Isco<select name="isco"><option value="">—</option>${BAITS.map((b) => `<option ${b === last.isco ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
    </div>
    <p class="cm-size small" id="cmSize" hidden></p>
    <div class="fgrid">
      <label class="span2">Pesqueiro<select name="pesqueiro">${REGIONS.map((r) => `<optgroup label="${esc(r)}">${SPOTS.filter((s) => s.region === r).map((s) => `<option value="${s.id}" ${s.id === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <label>Dia<input type="date" name="data" required value="${isoDay(now)}" min="${isoDay(now - 30 * 864e5)}" max="${isoDay(now)}"></label>
      <label>Hora<select name="hora">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === now.getHours() ? 'selected' : ''}>${pad(h)}h</option>`).join('')}</select></label>
      <label class="span2">Como pescaste<select name="modalidade">${Object.entries(MODOS).map(([k, t]) => `<option value="${k}" ${k === (mode || last.modalidade || 'costa') ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    </div>
    <label class="check"><input type="checkbox" name="mostrar" ${last.hide ? '' : 'checked'}><span><b>Mostrar o pesqueiro</b><small>Desliga para guardar segredo: só aparece a região.</small></span></label>
    <label><span>Conta como foi <span class="muted">(opcional)</span></span><textarea name="texto" rows="3" maxlength="1000" placeholder="Maré, isco, como estava o mar…"></textarea></label>
    <div class="dlg-row"><button class="btn" type="submit" id="cmSend">Publicar</button><span id="cmMsg" class="small" role="status"></span></div>
  </form>`;
  const f = $('#cmpForm', d);
  const files = photoPicker($('#cmPhotos', d), $('#cmFile', d));
  let fish = true;
  $$('.cm-res button', d).forEach((b) => {
    b.onclick = () => {
      fish = b.dataset.res === '1';
      $$('.cm-res button', d).forEach((x) => x.setAttribute('aria-checked', x === b));
      $$('.fish', f).forEach((x) => { x.hidden = !fish; });
      sizeCheck();
    };
  });
  // aviso de tamanho mínimo legal
  const sizeCheck = () => {
    const sp = SPECIES.find((x) => x.name === f.especie.value), cm = +f.maior_cm.value, min = parseFloat(sp?.min);
    const el = $('#cmSize', d);
    el.hidden = !(fish && sp && min && cm && cm < min);
    if (!el.hidden) el.innerHTML = `${I.alert()} Abaixo do tamanho mínimo legal para ${esc(sp.name.toLowerCase())} (${esc(sp.min)}). Tem de voltar à água.`;
  };
  f.especie.onchange = sizeCheck; f.maior_cm.oninput = sizeCheck;

  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#cmMsg', d), btn = $('#cmSend', d);
    if (fish && !f.especie.value) { msg.textContent = 'Escolhe a espécie.'; f.especie.focus(); return; }
    btn.disabled = true;
    const sp = spotById(f.pesqueiro.value), show = f.mostrar.checked;
    const hora = +f.hora.value, data = f.data.value;
    const paths = [];
    try {
      for (let k = 0; k < files.length; k++) {
        msg.textContent = `A preparar foto ${k + 1} de ${files.length}…`;
        paths.push(await A.uploadPhoto(await shrink(files[k].file), 'foto'));
      }
      msg.textContent = 'A publicar…';
      const nota = await (scoreFor ? scoreFor(sp.id, data, hora) : dayScore(sp.id, data));
      const row = {
        texto: f.texto.value.trim() || null, fotos: paths,
        pesqueiro: show ? sp.id : null, regiao: sp.region, data, hora, modalidade: f.modalidade.value,
        especie: fish ? f.especie.value : null, quantidade: fish ? Math.max(1, +f.quantidade.value || 1) : 0,
        maior_cm: fish && f.maior_cm.value ? +f.maior_cm.value : null, isco: f.isco.value || null,
        nota_prevista: nota ?? null,
      };
      const post = await A.createPost(row);
      try { localStorage.setItem('lastPost', JSON.stringify({ spot: sp.id, especie: row.especie || last.especie, isco: row.isco, modalidade: row.modalidade, hide: !show })); } catch { /* privado */ }
      files.forEach((x) => URL.revokeObjectURL(x.url));
      d.close(); toast('Publicado!');
      onDone?.(post);
    } catch (err) {
      msg.textContent = niceError(err); btn.disabled = false;
      A.removePhotos(paths.splice(0)).catch(() => {}); // não deixar fotos soltas no servidor
    }
  };
  d.showModal();
}
