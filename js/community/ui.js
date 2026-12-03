// Comunidade: peças de interface partilhadas (cartão de publicação, formulário, fotos, avisos).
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
export const MOTIVOS = { spam: 'Publicidade ou spam', ofensivo: 'Ofensivo ou insultuoso', ilegal: 'Pesca ilegal (tamanho, defeso, zona proibida)', falso: 'Foto que não é desta pessoa', outro: 'Outro motivo' };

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
  if (/duplicate key.*denuncias/i.test(m) || /denuncias_pkey/.test(m)) return 'Já tinhas denunciado esta publicação.';
  if (/limite de 20/i.test(m)) return 'Chegaste ao limite de 20 publicações por dia.';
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
    if (act === 'report') { if (!me) { location.href = loginUrl(); return; } reportDialog(p, A); }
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

function reportDialog(p, A) {
  const d = dlg('reportDlg');
  d.innerHTML = `${closeBtn}<form class="dlg-body cform" id="repForm">
    <h3>${I.flag()} Denunciar publicação</h3>
    <p class="small muted">Com 3 denúncias de pessoas diferentes a publicação fica escondida até ser revista.</p>
    <div class="radios">${Object.entries(MOTIVOS).map(([k, t], i) => `<label class="radio"><input type="radio" name="m" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</div>
    <div class="dlg-row"><button class="btn" type="submit">Enviar denúncia</button></div></form>`;
  $('#repForm', d).onsubmit = async (e) => {
    e.preventDefault();
    try { await A.report(p.id, e.target.m.value); d.close(); toast('Obrigado. A denúncia foi registada.'); }
    catch (err) { toast(niceError(err), 'bad'); }
  };
  d.showModal();
}

/** Abre uma publicação numa janela (perfil, página do pesqueiro). */
export async function openPostDialog(p) {
  const d = dlg('postDlg');
  d.classList.add('wide');
  d.innerHTML = `${closeBtn}<div class="dlg-body"><div id="postOne"></div></div>`;
  d.showModal();
  await showPosts($('#postOne', d), [p], { onDeleted: () => { d.close(); location.reload(); } });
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
  const files = [];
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
  const f = $('#cmpForm', d), box = $('#cmPhotos', d);
  let fish = true;
  const drawPhotos = () => {
    $$('.cm-th', box).forEach((x) => x.remove());
    files.forEach((fl, k) => box.insertAdjacentHTML('beforeend', `<div class="cm-th"><img src="${fl.url}" alt=""><button type="button" data-k="${k}" aria-label="Tirar foto">${I.x()}</button></div>`));
    $('.cm-add', box).hidden = files.length >= 4;
    $$('.cm-th button', box).forEach((b) => { b.onclick = () => { URL.revokeObjectURL(files[+b.dataset.k].url); files.splice(+b.dataset.k, 1); drawPhotos(); }; });
  };
  $('#cmFile', d).onchange = (e) => {
    for (const fl of [...e.target.files].slice(0, 4 - files.length)) files.push({ file: fl, url: URL.createObjectURL(fl) });
    e.target.value = ''; drawPhotos();
  };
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
  drawPhotos();
  d.showModal();
}
