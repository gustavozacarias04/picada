// Cabeçalho: ligação à Comunidade e botão da conta. Não carrega o cliente do servidor:
// decide pelo que está guardado no browser (sessão e o meu perfil em cache).
import { I } from '../ui/icons.js';
import { communityOn, hasSession, photoUrl } from './backend.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function mountHeader() {
  if (!communityOn()) return;
  const top = document.querySelector('.top-in');
  if (!top || top.querySelector('.acct')) return;
  const here = location.pathname;
  top.querySelector('.pick')?.insertAdjacentHTML('beforebegin', `<a class="top-link ${/\/(comunidade|forum)\/$/.test(here) ? 'on' : ''}" href="comunidade/">${I.users()}<span>Comunidade</span></a>`);
  top.insertAdjacentHTML('beforeend', '<a class="acct" href="entrar/"></a>');
  const draw = () => {
    const a = top.querySelector('.acct');
    let me = null; try { me = JSON.parse(localStorage.getItem('me')); } catch { /* privado */ }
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
  };
  draw();
  document.addEventListener('me-changed', draw);
  addEventListener('storage', draw);
}
