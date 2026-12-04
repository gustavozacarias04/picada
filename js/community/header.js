// Cabeçalho: ligação à Comunidade, sino das notificações e botão da conta.
// O botão da conta decide pelo que está guardado no browser (sessão e o meu perfil em cache).
// O sino mostra logo o último número guardado e só depois, com a página já carregada,
// pergunta ao servidor quantas há por ler.
import { I } from '../ui/icons.js';
import { communityOn, hasSession, photoUrl, api } from './backend.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const cached = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const N_KEY = 'notif.n';

export function mountHeader() {
  const top = document.querySelector('.top-in');
  if (!top || top.querySelector('.top-link')) return;
  const here = location.pathname;
  if (!communityOn()) { // ainda sem servidor: só a ligação para a página "em breve"
    top.querySelector('.pick')?.insertAdjacentHTML('beforebegin', `<a class="top-link ${/\/(comunidade|forum)\/$/.test(here) ? 'on' : ''}" href="comunidade/">${I.users()}<span>Comunidade</span><em class="soon-pill">em breve</em></a>`);
    return;
  }
  top.querySelector('.pick')?.insertAdjacentHTML('beforebegin', `<a class="top-link ${/\/(comunidade|forum)\/$/.test(here) ? 'on' : ''}" href="comunidade/">${I.users()}<span>Comunidade</span></a>`);
  top.insertAdjacentHTML('beforeend', `<div class="bell-w" hidden>
      <button class="bell" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Notificações">${I.bell()}<b class="bell-n" hidden></b></button>
      <div class="notif-panel" hidden></div>
    </div><a class="acct" href="entrar/"></a>`);
  const bellW = top.querySelector('.bell-w'), bell = top.querySelector('.bell'), panel = top.querySelector('.notif-panel');
  const signedIn = () => hasSession() && !!cached('me')?.u;

  const draw = () => {
    const a = top.querySelector('.acct');
    const me = cached('me');
    if (hasSession() && me?.u) {
      a.href = `perfil/?u=${encodeURIComponent(me.u)}`;
      a.setAttribute('aria-label', 'O meu perfil');
      a.innerHTML = me.f ? `<img src="${esc(photoUrl(me.f))}" alt="">` : `<span>${esc((me.n || me.u).charAt(0).toUpperCase())}</span>`;
      a.className = 'acct in';
    } else if (hasSession()) {
      a.href = 'entrar/'; a.setAttribute('aria-label', 'Acabar de criar o perfil'); a.innerHTML = I.user(); a.className = 'acct';
    } else {
      a.href = 'entrar/'; a.setAttribute('aria-label', 'Entrar'); a.innerHTML = `${I.user()}<b>Entrar</b>`; a.className = 'acct out';
    }
    bellW.hidden = !signedIn();
    if (bellW.hidden) closePanel();
    setBadge(signedIn() ? +cached(N_KEY) || 0 : 0, false);
  };

  // ---------- número por ler ----------
  function setBadge(n, store = true) {
    const b = bell.querySelector('.bell-n');
    b.hidden = !n; b.textContent = n > 9 ? '9+' : n;
    bell.setAttribute('aria-label', n ? `Notificações, ${n} por ler` : 'Notificações');
    if (store) try { localStorage.setItem(N_KEY, n); } catch { /* privado */ }
  }
  let last = 0;
  async function refresh(force = false) {
    if (!signedIn() || (!force && Date.now() - last < 60e3)) return;
    last = Date.now();
    try { setBadge(await (await api()).unreadCount()); } catch { /* sem ligação: fica o número guardado */ }
  }

  // ---------- lista ----------
  function closePanel() { panel.hidden = true; bell.setAttribute('aria-expanded', 'false'); }
  bell.onclick = async (e) => {
    e.stopPropagation();
    if (!panel.hidden) { closePanel(); return; }
    panel.hidden = false; bell.setAttribute('aria-expanded', 'true');
    panel.innerHTML = '<div class="np-head"><b>Notificações</b></div><div class="np-list"><div class="skeleton" style="height:140px"></div></div>';
    try {
      const [A, U] = await Promise.all([api(), import('./ui.js')]);
      const rows = await A.notifications({ limit: 30 });
      const unread = rows.filter((n) => !n.lida).length;
      panel.innerHTML = `<div class="np-head"><b>Notificações</b>${unread ? `<small>${unread} ${unread === 1 ? 'nova' : 'novas'}</small>` : ''}</div>
        ${rows.length ? `<div class="np-list">${rows.map((n) => item(n, U)).join('')}</div>`
          : `<p class="np-empty">${I.bell()}<span>Ainda sem notificações. Quando alguém comentar as tuas capturas, responder aos teus tópicos ou te mencionar com @, aparece aqui.</span></p>`}`;
      if (unread) { await A.markRead(); setBadge(0); }
    } catch (err) {
      panel.innerHTML = `<div class="np-head"><b>Notificações</b></div><p class="np-empty"><span>Não foi possível carregar. Tenta outra vez.</span></p>`;
    }
  };
  document.addEventListener('click', (e) => { if (!panel.hidden && !e.target.closest('.bell-w')) closePanel(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !panel.hidden) { closePanel(); bell.focus(); } });

  draw();
  document.addEventListener('me-changed', () => { draw(); refresh(true); });
  addEventListener('storage', (e) => { if (e.key === N_KEY) setBadge(+e.newValue || 0, false); else draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => refresh(true), { timeout: 4000 });
}

// uma linha da lista: quem, o quê, um bocado do texto e há quanto tempo
function item(n, U) {
  const who = `<b>${U.esc(U.nameOf(n.ator) || 'Alguém')}</b>`;
  const peixe = n.pub ? (n.pub.quantidade > 0 ? `${n.pub.especie}${n.pub.maior_cm ? ` de ${n.pub.maior_cm} cm` : ''}` : 'saída sem peixe') : '';
  const tit = n.top ? ` «${U.esc(n.top.titulo)}»` : '';
  const toC = n.comentario ? `#c${n.comentario}` : '';
  const at = {
    comentario: { t: `${who} comentou a tua captura${peixe ? ` (${U.esc(peixe.toLowerCase())})` : ''}`, href: `comunidade/?p=${n.publicacao}${toC}`, ic: I.chat() },
    resposta: { t: `${who} respondeu ao teu tópico${tit}`, href: `forum/?t=${n.topico}${toC}`, ic: I.reply() },
    mencao: { t: `${who} mencionou-te ${n.comentario ? 'num comentário' : 'num tópico'}${n.topico && n.comentario ? ` em${tit}` : n.topico ? tit : ''}`,
      href: n.topico ? `forum/?t=${n.topico}${toC}` : `comunidade/?p=${n.publicacao}${toC}`, ic: '<span class="np-at">@</span>' },
    gosto: { t: `${who} gostou da tua captura${peixe ? ` (${U.esc(peixe.toLowerCase())})` : ''}`, href: `comunidade/?p=${n.publicacao}`, ic: I.heart() },
  }[n.tipo] || { t: who, href: 'comunidade/', ic: I.bell() };
  const q = n.com?.texto && n.tipo !== 'gosto' ? `<span class="np-q">“${U.esc(n.com.texto.slice(0, 90))}${n.com.texto.length > 90 ? '…' : ''}”</span>` : '';
  return `<a class="np-item ${n.lida ? '' : 'unread'} t-${n.tipo}" href="${at.href}">
    <span class="np-av">${U.avatar(n.ator, 38)}<span class="np-ic">${at.ic}</span></span>
    <span class="np-b"><span class="np-t">${at.t}</span>${q}<small>${U.timeAgo(n.criado_em)}</small></span></a>`;
}
