// Página /perfil/?u=nome: perfil, números e capturas de uma pessoa (e editar o meu).
import { REGIONS } from '../config.js';
import { I } from '../ui/icons.js';
import { initPicker } from '../ui/picker.js';
import { api, communityOn, photoUrl } from './backend.js';
import { mountHeader } from './header.js';
import { $, $$, esc, avatar, nameOf, cacheMe, niceError, toast, shrink, spotById, openComposer, openPostDialog, loginUrl, topicRow } from './ui.js';

initPicker(null);
mountHeader();
const box = $('#perfil');
const u = new URLSearchParams(location.search).get('u');
let A, me, prof, posts = [], topics = [];

async function start() {
  if (!communityOn()) { box.innerHTML = '<p class="muted">A comunidade ainda não abriu.</p>'; return; }
  A = await api();
  const user = await A.user();
  me = user ? await A.me() : null;
  if (me) cacheMe(me);
  if (!u) { location.replace(me ? `perfil/?u=${encodeURIComponent(me.nome_utilizador)}` : loginUrl('perfil/')); return; }
  prof = await A.profileByName(u);
  if (!prof) { box.innerHTML = `<section class="card"><h1>Perfil não encontrado</h1><p class="muted">Não existe ninguém com o nome @${esc(u)}.</p><a class="btn" href="comunidade/">Ver a comunidade</a></section>`; return; }
  document.title = `${nameOf(prof)} (@${prof.nome_utilizador}) | Picada`;
  [posts, topics] = await Promise.all([A.posts({ author: prof.id, limit: 60 }), A.topics({ author: prof.id, limit: 10 }).catch(() => [])]);
  render();
}

function stats() {
  const fish = posts.filter((p) => p.quantidade > 0);
  const big = fish.filter((p) => p.maior_cm).sort((a, b) => b.maior_cm - a.maior_cm)[0];
  const spots = {};
  for (const p of posts) if (p.pesqueiro) spots[p.pesqueiro] = (spots[p.pesqueiro] || 0) + 1;
  const sp = {};
  for (const p of fish) sp[p.especie] = (sp[p.especie] || 0) + p.quantidade;
  return {
    n: posts.length, peixes: fish.reduce((s, p) => s + p.quantidade, 0), especies: Object.keys(sp).length, big,
    spots: Object.entries(spots).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => spotById(id)).filter(Boolean),
    top: Object.entries(sp).sort((a, b) => b[1] - a[1]).slice(0, 4),
  };
}

function render() {
  const mine = me?.id === prof.id, s = stats();
  const since = new Date(prof.criado_em).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  box.innerHTML = `
    <section class="card pf-head">
      <div class="pf-id">${avatar(prof, 88)}
        <div><h1>${esc(nameOf(prof))}</h1><p class="muted">@${esc(prof.nome_utilizador)}${prof.regiao ? ` · ${I.pin()} ${esc(prof.regiao)}` : ''}</p>
          ${prof.bio ? `<p class="pf-bio">${esc(prof.bio)}</p>` : ''}
          <p class="small muted">Na Picada desde ${since}</p></div></div>
      ${mine ? `<div class="pf-btns"><button class="btn" type="button" id="pub">${I.camera()} Publicar captura</button><button class="btn ghost" type="button" id="edit">${I.edit()} Editar perfil</button><button class="btn ghost" type="button" id="out">${I.logout()} Sair</button></div>` : ''}
      <div class="pf-stats">
        <div><b>${s.n}</b><span>${s.n === 1 ? 'publicação' : 'publicações'}</span></div>
        <div><b>${topics.length}${topics.length >= 10 ? '+' : ''}</b><span>${topics.length === 1 ? 'tópico' : 'tópicos'}</span></div>
        <div><b>${s.peixes}</b><span>${s.peixes === 1 ? 'peixe' : 'peixes'}</span></div>
        <div><b>${s.especies}</b><span>${s.especies === 1 ? 'espécie' : 'espécies'}</span></div>
        <div><b>${s.big ? s.big.maior_cm + ' cm' : '—'}</b><span>${s.big ? 'maior: ' + esc(s.big.especie.toLowerCase()) : 'maior captura'}</span></div>
      </div>
      ${s.spots.length || s.top.length ? `<div class="pf-links">
        ${s.spots.length ? `<div><span class="k">Onde mais pesca</span>${s.spots.map((x) => `<a class="chip-l" href="${x.id}/">${I.pin()} ${esc(x.name)}</a>`).join('')}</div>` : ''}
        ${s.top.length ? `<div><span class="k">O que mais apanha</span>${s.top.map(([n, c]) => `<a class="chip-l" href="comunidade/?especie=${encodeURIComponent(n)}">${I.fish()} ${esc(n)} <b>${c}</b></a>`).join('')}</div>` : ''}
      </div>` : ''}
    </section>
    <section class="card">
      <div class="sec-head"><h2>Capturas</h2></div>
      ${posts.length ? `<div class="pf-grid">${posts.map((p) => tile(p)).join('')}</div>`
        : `<p class="muted">${mine ? 'Ainda não publicaste nada. A primeira captura fica aqui.' : 'Ainda sem publicações.'}</p>`}
    </section>
    ${topics.length || mine ? `<section class="card">
      <div class="sec-head"><h2>No fórum</h2>${mine ? '<a class="small" href="forum/">Ir ao fórum →</a>' : ''}</div>
      ${topics.length ? `<div class="tp-list">${topics.map(topicRow).join('')}</div>` : '<p class="muted">Ainda não abriste nenhum tópico. Tens uma dúvida? Pergunta no <a href="forum/">fórum</a>.</p>'}
    </section>` : ''}`;
  $$('.pf-tile', box).forEach((t) => { t.onclick = () => openPostDialog(posts.find((p) => p.id === +t.dataset.id)); });
  if (mine) {
    $('#pub').onclick = () => openComposer({ onDone: (p) => { posts.unshift(p); render(); } });
    $('#edit').onclick = editDialog;
    $('#out').onclick = async () => { await A.signOut(); cacheMe(null); location.href = './'; };
  }
}

const tile = (p) => {
  const fish = p.quantidade > 0;
  const txt = fish ? `${esc(p.especie)}${p.maior_cm ? ` · ${p.maior_cm} cm` : ''}` : 'Sem peixe';
  return `<button class="pf-tile ${p.fotos?.length ? '' : 'txt'}" type="button" data-id="${p.id}" aria-label="${txt}">
    ${p.fotos?.length ? `<img src="${esc(photoUrl(p.fotos[0]))}" alt="" loading="lazy">` : `${fish ? I.fish() : I.hook()}`}
    <span>${txt}</span>${p.fotos?.length > 1 ? `<i class="pf-n">${I.image()}${p.fotos.length}</i>` : ''}</button>`;
};

function editDialog() {
  let d = $('#editDlg');
  if (!d) { d = document.createElement('dialog'); d.id = 'editDlg'; d.className = 'cdlg'; document.body.appendChild(d); }
  d.onclick = (e) => { if (e.target === d) d.close(); };
  let foto;
  d.innerHTML = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form>
    <form class="dlg-body cform" id="edForm" novalidate>
      <h3>${I.edit()} Editar perfil</h3>
      <div class="pf-photo"><span id="edAv">${avatar(prof, 72)}</span><label class="btn ghost">${I.camera()} Mudar foto<input type="file" accept="image/*" id="edFile" hidden></label></div>
      <label>Nome de utilizador<span class="at-input"><span>@</span><input name="u" value="${esc(prof.nome_utilizador)}" maxlength="20" autocapitalize="none" spellcheck="false"></span></label>
      <label>Nome<input name="nome" maxlength="40" value="${esc(prof.nome || '')}"></label>
      <label>Onde costumas pescar<select name="regiao"><option value="">—</option>${REGIONS.map((r) => `<option ${r === prof.regiao ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></label>
      <label>Sobre ti<textarea name="bio" rows="3" maxlength="300" placeholder="O que gostas de pescar, onde, como…">${esc(prof.bio || '')}</textarea></label>
      <div class="dlg-row"><button class="btn" type="submit">Guardar</button><span id="edMsg" class="small" role="status"></span></div>
      <details class="more danger"><summary>Apagar a conta</summary>
        <p class="small">Apaga o perfil, todas as publicações e fotos, e os teus gostos. Não dá para desfazer.</p>
        <button class="btn bad" type="button" id="del">${I.trash()} Apagar a minha conta</button></details>
    </form>`;
  const f = $('#edForm', d);
  f.u.oninput = () => { f.u.value = f.u.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''); };
  $('#edFile', d).onchange = async (e) => {
    const fl = e.target.files[0]; if (!fl) return;
    foto = await shrink(fl, 400, true);
    $('#edAv', d).innerHTML = `<img class="av" src="${URL.createObjectURL(foto)}" alt="" style="--s:72px">`;
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#edMsg', d);
    if (!/^[a-z0-9_.]{3,20}$/.test(f.u.value)) { msg.textContent = 'Nome de utilizador: 3 a 20 letras minúsculas, números, _ ou .'; return; }
    msg.textContent = 'A guardar…';
    try {
      const old = prof.foto;
      const path = foto ? await A.uploadPhoto(foto, 'avatar') : old;
      prof = await A.saveProfile({ nome_utilizador: f.u.value, nome: f.nome.value.trim(), bio: f.bio.value.trim(), regiao: f.regiao.value, foto: path });
      if (foto && old) A.removePhotos([old]).catch(() => {});
      me = prof; cacheMe(prof); d.close(); toast('Perfil guardado.');
      if (prof.nome_utilizador !== u) history.replaceState(null, '', `perfil/?u=${encodeURIComponent(prof.nome_utilizador)}`);
      render();
    } catch (err) { msg.textContent = niceError(err); }
  };
  $('#del', d).onclick = async () => {
    const typed = prompt(`Para confirmar, escreve o teu nome de utilizador (${prof.nome_utilizador}). Isto apaga tudo e não dá para desfazer.`);
    if (typed !== prof.nome_utilizador) { if (typed != null) toast('O nome não coincide. Nada foi apagado.', 'bad'); return; }
    try { await A.deleteAccount(); cacheMe(null); alert('A tua conta foi apagada.'); location.href = './'; }
    catch (err) { toast(niceError(err), 'bad'); }
  };
  d.showModal();
}

start().catch((e) => { box.innerHTML = `<div class="warnbox lv2">${I.alert()}<div>Não foi possível carregar: ${esc(niceError(e))}</div></div>`; });
