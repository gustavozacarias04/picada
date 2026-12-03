// Página /entrar/: entrar (Google ou link por email) e, na primeira vez, criar o perfil.
import { REGIONS } from '../config.js';
import { I, googleLogo } from '../ui/icons.js';
import { initPicker } from '../ui/picker.js';
import { api, communityOn, MOCK } from './backend.js';
import { mountHeader } from './header.js';
import { $, esc, shrink, cacheMe, niceError, avatar } from './ui.js';

initPicker(null);
mountHeader();
const box = $('#entrar');
const q = new URLSearchParams(location.search);
// só destinos dentro do site (nada de "//outro-site" nem "https:")
const next = /^[a-z0-9][\w\-/.?=&%]*$/i.test(q.get('next') || '') && !/\/\/|:/.test(q.get('next')) ? q.get('next') : '';

const fail = (t) => `<div class="warnbox lv2">${I.alert()}<div>${t}</div></div>`;

async function start() {
  if (!communityOn()) { box.innerHTML = '<h1>Comunidade</h1><p class="muted">A comunidade ainda não abriu. Volta em breve!</p>'; return; }
  box.innerHTML = '<div class="skeleton" style="height:240px"></div>';
  let A;
  try { A = await api(); } catch (e) { box.innerHTML = fail('Não foi possível ligar ao servidor. ' + esc(niceError(e))); return; }
  const user = await A.user();
  if (!user) return loginForm(A);
  const me = await A.me();
  if (me) { cacheMe(me); location.replace(next || `perfil/?u=${encodeURIComponent(me.nome_utilizador)}`); return; }
  onboarding(A, user);
}

function loginForm(A) {
  const err = q.get('error_description');
  box.innerHTML = `
    <h1>Entra na Picada</h1>
    <p class="lead">Publica as tuas capturas, guarda o teu histórico e vê o que se apanha em cada pesqueiro.</p>
    ${err ? fail('Não foi possível entrar: ' + esc(err)) : ''}
    ${MOCK ? `<div class="warnbox lv1">${I.info()}<div><b>Modo de teste.</b> Nada sai deste browser; o "link por email" entra logo.</div></div>` : ''}
    <button class="btn-google" type="button" id="google">${googleLogo}<span>Continuar com Google</span></button>
    <div class="or"><span>ou</span></div>
    <form id="mailForm" class="cform">
      <label>Email<input type="email" name="email" required autocomplete="email" placeholder="o.teu@email.pt"></label>
      <button class="btn" type="submit">${I.mail()} Enviar link de entrada</button>
      <p class="small muted" style="margin:0">Sem palavra-passe: mandamos-te um link que entra logo.</p>
      <p id="mailMsg" class="small" role="status"></p>
    </form>
    ${privacy()}`;
  $('#google').onclick = async () => {
    try { await A.signInGoogle(next); } catch (e) { $('#mailMsg').textContent = niceError(e); }
  };
  $('#mailForm').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'), msg = $('#mailMsg');
    btn.disabled = true; msg.textContent = 'A enviar…';
    try {
      const r = await A.signInEmail(e.target.email.value.trim(), next);
      if (r.mock) return start();
      e.target.innerHTML = `<div class="sent">${I.mail()}<div><b>Vê o teu email.</b><br><span class="muted">Mandámos um link para <b>${esc(e.target.email.value)}</b>. Abre-o neste aparelho para entrar. Se não aparecer, vê no spam.</span></div></div>`;
    } catch (err) { msg.textContent = niceError(err); btn.disabled = false; }
  };
}

function onboarding(A, user) {
  const guess = (user.email || '').split('@')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9_.]/g, '').slice(0, 20);
  let foto = null;
  box.innerHTML = `
    <h1>Cria o teu perfil</h1>
    <p class="lead">É assim que os outros pescadores te vão ver.</p>
    <form id="profForm" class="cform" novalidate>
      <div class="pf-photo"><span id="pfAv">${avatar({ nome_utilizador: guess }, 72)}</span>
        <label class="btn ghost">${I.camera()} Foto <span class="muted">(opcional)</span><input type="file" accept="image/*" id="pfFile" hidden></label></div>
      <label>Nome de utilizador
        <span class="at-input"><span>@</span><input name="u" required minlength="3" maxlength="20" value="${esc(guess.length >= 3 ? guess : '')}" autocomplete="username" autocapitalize="none" spellcheck="false"></span>
        <small id="uMsg" class="muted">3 a 20 letras minúsculas, números, _ ou .</small></label>
      <label><span>Nome <span class="muted">(opcional)</span></span><input name="nome" maxlength="40" autocomplete="name" placeholder="Como queres aparecer"></label>
      <label>Onde costumas pescar<select name="regiao"><option value="">—</option>${REGIONS.map((r) => `<option>${esc(r)}</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" name="ok" required><span>Tenho 16 anos ou mais e aceito as <a href="comunidade/#regras" target="_blank">regras da comunidade</a>.</span></label>
      <div class="dlg-row"><button class="btn" type="submit">Criar perfil</button><span id="pfMsg" class="small" role="status"></span></div>
      <p class="small muted">Entraste como ${esc(user.email)}. <button type="button" class="link-btn" id="out">Não és tu?</button></p>
    </form>`;
  const f = $('#profForm'), uMsg = $('#uMsg');
  let t, free = false;
  const check = () => {
    const v = f.u.value = f.u.value.toLowerCase().replace(/[^a-z0-9_.]/g, '');
    clearTimeout(t); free = false;
    if (!/^[a-z0-9_.]{3,20}$/.test(v)) { uMsg.textContent = '3 a 20 letras minúsculas, números, _ ou .'; uMsg.className = 'muted'; return; }
    uMsg.textContent = 'A verificar…'; uMsg.className = 'muted';
    t = setTimeout(async () => {
      free = await A.nameFree(v).catch(() => true);
      uMsg.textContent = free ? `@${v} está livre` : `@${v} já está ocupado`;
      uMsg.className = free ? 'ok-t' : 'bad-t';
    }, 350);
  };
  f.u.oninput = check; check();
  $('#pfFile').onchange = async (e) => {
    const fl = e.target.files[0]; if (!fl) return;
    foto = await shrink(fl, 400, true);
    $('#pfAv').innerHTML = `<img class="av" src="${URL.createObjectURL(foto)}" alt="" style="--s:72px">`;
  };
  $('#out').onclick = async () => { await A.signOut(); cacheMe(null); start(); };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#pfMsg');
    if (!/^[a-z0-9_.]{3,20}$/.test(f.u.value)) { msg.textContent = 'Escolhe um nome de utilizador válido.'; f.u.focus(); return; }
    if (!f.ok.checked) { msg.textContent = 'Tens de aceitar as regras.'; return; }
    const btn = f.querySelector('[type=submit]'); btn.disabled = true; msg.textContent = 'A guardar…';
    try {
      const path = foto ? await A.uploadPhoto(foto, 'avatar') : null;
      const me = await A.saveProfile({ nome_utilizador: f.u.value, nome: f.nome.value.trim(), regiao: f.regiao.value, foto: path });
      cacheMe(me);
      location.replace(next || `perfil/?u=${encodeURIComponent(me.nome_utilizador)}`);
    } catch (err) { msg.textContent = niceError(err); btn.disabled = false; }
  };
}

const privacy = () => `<details class="more priv"><summary>O que guardamos</summary>
  <p class="small">O teu email (só para entrares — nunca aparece), o perfil que criares e o que publicares. As fotos são reduzidas no teu telemóvel e a localização GPS é apagada antes de sair. Podes apagar a conta e tudo o que publicaste a qualquer momento, no teu perfil.</p></details>`;

start();
