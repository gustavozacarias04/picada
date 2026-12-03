// Comunidade: contas, perfis, publicações, gostos e denúncias.
// Duas implementações com a mesma interface:
//  - Supabase (a real), ativa quando SITE.supabase tem URL e chave pública;
//  - teste, só em localhost com ?mock (guarda tudo no browser), para experimentar sem servidor.
// As regras de segurança a sério estão no servidor: supabase/comunidade.sql.
import { SITE } from '../config.js';

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
try {
  const q = new URLSearchParams(location.search);
  if (LOCAL && q.has('mock')) localStorage.setItem('mockCommunity', q.get('mock') === '0' ? '0' : '1');
} catch { /* sem localStorage */ }
export const MOCK = LOCAL && (() => { try { return localStorage.getItem('mockCommunity') === '1'; } catch { return false; } })();
export const communityOn = () => MOCK || !!(SITE.supabase?.url && SITE.supabase?.anonKey);

const SB_KEY = () => `sb-${new URL(SITE.supabase.url).hostname.split('.')[0]}-auth-token`;
/** Há sessão guardada? (sem carregar nada; serve para o cabeçalho decidir o botão) */
export function hasSession() {
  try {
    if (MOCK) return !!localStorage.getItem('mock.sess');
    return SITE.supabase?.url ? !!localStorage.getItem(SB_KEY()) : false;
  } catch { return false; }
}

/** Endereço público de uma foto guardada (não precisa do cliente carregado). */
export const photoUrl = (p) => (!p ? '' : MOCK ? (localStorage.getItem('mock.img.' + p) || '') : `${SITE.supabase.url}/storage/v1/object/public/fotos/${p}`);

const rand = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const backUrl = (next) => { const u = new URL('entrar/', document.baseURI); if (next) u.searchParams.set('next', next); return u.href; };
const PROFILE_COLS = 'id,nome_utilizador,nome,bio,regiao,foto,criado_em';
const POST_COLS = '*,perfil:perfis(nome_utilizador,nome,foto)';

// ------------------------------------------------------------------ Supabase
async function supabaseApi() {
  const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
  const sb = createClient(SITE.supabase.url, SITE.supabase.anonKey, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
  const uid = async () => (await sb.auth.getSession()).data.session?.user?.id || null;
  return {
    kind: 'supabase',
    async user() { const s = (await sb.auth.getSession()).data.session; return s ? { id: s.user.id, email: s.user.email } : null; },
    onAuth(cb) { sb.auth.onAuthStateChange((_e, s) => cb(s ? { id: s.user.id, email: s.user.email } : null)); },
    async signInEmail(email, next) { must(await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: backUrl(next) } })); return { sent: true }; },
    async signInGoogle(next) { must(await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: backUrl(next) } })); },
    async signOut() { await sb.auth.signOut(); },
    async me() { const id = await uid(); if (!id) return null; return must(await sb.from('perfis').select(PROFILE_COLS).eq('id', id).maybeSingle()); },
    async profileByName(u) { return must(await sb.from('perfis').select(PROFILE_COLS).eq('nome_utilizador', u.toLowerCase()).maybeSingle()); },
    async nameFree(u) { return !(await this.profileByName(u)); },
    async saveProfile(f) {
      const id = await uid(); if (!id) throw new Error('Sem sessão.');
      const exists = must(await sb.from('perfis').select('id').eq('id', id).maybeSingle());
      const row = { nome_utilizador: f.nome_utilizador, nome: f.nome || null, bio: f.bio || null, regiao: f.regiao || null, foto: f.foto || null };
      return must(exists
        ? await sb.from('perfis').update(row).eq('id', id).select(PROFILE_COLS).single()
        : await sb.from('perfis').insert({ id, ...row }).select(PROFILE_COLS).single());
    },
    async uploadPhoto(blob, kind = 'foto') {
      const id = await uid(); if (!id) throw new Error('Sem sessão.');
      const p = `${id}/${kind}-${rand()}.jpg`;
      must(await sb.storage.from('fotos').upload(p, blob, { contentType: 'image/jpeg', cacheControl: '31536000', upsert: false }));
      return p;
    },
    async removePhotos(paths) { if (paths.length) await sb.storage.from('fotos').remove(paths); },
    photoUrl,
    async posts({ spot, author, especie, regiao, before, limit = 12 } = {}) {
      let q = sb.from('publicacoes').select(POST_COLS).order('id', { ascending: false }).limit(limit);
      if (spot) q = q.eq('pesqueiro', spot);
      if (author) q = q.eq('autor', author);
      if (especie) q = q.eq('especie', especie);
      if (regiao) q = q.eq('regiao', regiao);
      if (before) q = q.lt('id', before);
      return must(await q);
    },
    async post(id) { return must(await sb.from('publicacoes').select(POST_COLS).eq('id', id).maybeSingle()); },
    async createPost(row) { const id = await uid(); return must(await sb.from('publicacoes').insert({ ...row, autor: id }).select(POST_COLS).single()); },
    async deletePost(p) { must(await sb.from('publicacoes').delete().eq('id', p.id)); await this.removePhotos(p.fotos || []); },
    async myLikes(ids) {
      if (!ids.length || !(await uid())) return new Set();
      return new Set(must(await sb.from('gostos').select('publicacao').in('publicacao', ids)).map((r) => r.publicacao));
    },
    async like(id) { must(await sb.from('gostos').insert({ publicacao: id })); },
    async unlike(id) { const u = await uid(); must(await sb.from('gostos').delete().eq('publicacao', id).eq('utilizador', u)); },
    async report(id, motivo) { must(await sb.from('denuncias').insert({ publicacao: id, motivo })); },
    async deleteAccount() {
      const id = await uid(); if (!id) return;
      const files = must(await sb.storage.from('fotos').list(id, { limit: 1000 }));
      await this.removePhotos(files.map((f) => `${id}/${f.name}`));
      must(await sb.rpc('apagar_conta'));
      await sb.auth.signOut();
    },
  };
}

// ------------------------------------------------------------------ teste (localhost)
function mockApi() {
  const K = 'mock.db';
  const load = () => { try { return JSON.parse(localStorage.getItem(K)); } catch { return null; } };
  const save = (db) => localStorage.setItem(K, JSON.stringify(db));
  const db = () => load() || seed();
  const sess = () => { try { return JSON.parse(localStorage.getItem('mock.sess')); } catch { return null; } };
  const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
  const listeners = [];
  const withProfile = (d, p) => ({ ...p, perfil: (({ nome_utilizador, nome, foto }) => ({ nome_utilizador, nome, foto }))(d.perfis.find((x) => x.id === p.autor) || {}) });
  const visible = (d, p) => !p.oculto || p.autor === sess()?.id;
  const signIn = (email) => {
    const id = 'u-' + [...email].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(16).padStart(8, '0');
    localStorage.setItem('mock.sess', JSON.stringify({ id, email }));
    listeners.forEach((cb) => cb({ id, email }));
  };
  return {
    kind: 'mock',
    async user() { await wait(30); return sess(); },
    onAuth(cb) { listeners.push(cb); },
    async signInEmail(email) { await wait(); signIn(email); return { sent: false, mock: true }; },
    async signInGoogle(next) { await wait(); signIn('teste.google@exemplo.pt'); location.href = backUrl(next); },
    async signOut() { localStorage.removeItem('mock.sess'); listeners.forEach((cb) => cb(null)); },
    async me() { await wait(30); const s = sess(); return s ? db().perfis.find((p) => p.id === s.id) || null : null; },
    async profileByName(u) { await wait(30); return db().perfis.find((p) => p.nome_utilizador === u.toLowerCase()) || null; },
    async nameFree(u) { return !(await this.profileByName(u)); },
    async saveProfile(f) {
      await wait(); const s = sess(); if (!s) throw new Error('Sem sessão.');
      if (!/^[a-z0-9_.]{3,20}$/.test(f.nome_utilizador)) throw new Error('nome de utilizador inválido');
      const d = db();
      if (d.perfis.some((p) => p.nome_utilizador === f.nome_utilizador && p.id !== s.id)) throw new Error('duplicate key value violates unique constraint');
      const old = d.perfis.find((p) => p.id === s.id);
      const row = { ...(old || { id: s.id, criado_em: new Date().toISOString() }), nome_utilizador: f.nome_utilizador, nome: f.nome || null, bio: f.bio || null, regiao: f.regiao || null, foto: f.foto || null };
      d.perfis = d.perfis.filter((p) => p.id !== s.id).concat(row); save(d); return row;
    },
    async uploadPhoto(blob, kind = 'foto') {
      const s = sess(); if (!s) throw new Error('Sem sessão.');
      const url = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); });
      const p = `${s.id}/${kind}-${rand()}.jpg`;
      localStorage.setItem('mock.img.' + p, url); await wait(250); return p;
    },
    async removePhotos(paths) { paths.forEach((p) => localStorage.removeItem('mock.img.' + p)); },
    photoUrl,
    async posts({ spot, author, especie, regiao, before, limit = 12 } = {}) {
      await wait(); const d = db();
      return d.publicacoes.filter((p) => visible(d, p) && (!spot || p.pesqueiro === spot) && (!author || p.autor === author)
        && (!especie || p.especie === especie) && (!regiao || p.regiao === regiao) && (!before || p.id < before))
        .sort((a, b) => b.id - a.id).slice(0, limit).map((p) => withProfile(d, p));
    },
    async post(id) { await wait(); const d = db(); const p = d.publicacoes.find((x) => x.id === +id && visible(d, x)); return p ? withProfile(d, p) : null; },
    async createPost(row) {
      await wait(); const s = sess(); const d = db();
      if (!d.perfis.some((p) => p.id === s?.id)) throw new Error('Sem perfil.');
      if (row.quantidade > 0 && !row.especie) throw new Error('com_peixe_tem_especie');
      const p = { ...row, id: (d.seq = (d.seq || 100) + 1), autor: s.id, criado_em: new Date().toISOString(), gostos: 0, denuncias: 0, oculto: false };
      d.publicacoes.push(p); save(d); return withProfile(d, p);
    },
    async deletePost(p) { const d = db(); d.publicacoes = d.publicacoes.filter((x) => x.id !== p.id); d.gostos = d.gostos.filter((g) => g.publicacao !== p.id); save(d); this.removePhotos(p.fotos || []); },
    async myLikes(ids) { const s = sess(); return new Set(s ? db().gostos.filter((g) => g.utilizador === s.id && ids.includes(g.publicacao)).map((g) => g.publicacao) : []); },
    async like(id) { const s = sess(); const d = db(); if (d.gostos.some((g) => g.publicacao === id && g.utilizador === s.id)) return; d.gostos.push({ publicacao: id, utilizador: s.id }); d.publicacoes.find((p) => p.id === id).gostos++; save(d); },
    async unlike(id) { const s = sess(); const d = db(); const n = d.gostos.length; d.gostos = d.gostos.filter((g) => !(g.publicacao === id && g.utilizador === s.id)); if (d.gostos.length < n) d.publicacoes.find((p) => p.id === id).gostos--; save(d); },
    async report(id) { await wait(); const s = sess(); const d = db(); const p = d.publicacoes.find((x) => x.id === id); if (p.autor === s.id) throw new Error('Não podes denunciar a tua própria publicação.'); p.denuncias++; if (p.denuncias >= 3) p.oculto = true; save(d); },
    async deleteAccount() { const s = sess(); const d = db(); d.publicacoes.filter((p) => p.autor === s.id).forEach((p) => this.removePhotos(p.fotos)); d.perfis = d.perfis.filter((p) => p.id !== s.id); d.publicacoes = d.publicacoes.filter((p) => p.autor !== s.id); d.gostos = d.gostos.filter((g) => g.utilizador !== s.id); save(d); await this.signOut(); },
  };

  // dados de exemplo, com fotos desenhadas na hora (só no modo de teste)
  function seed() {
    const pic = (h1, h2, label) => {
      const c = document.createElement('canvas'); c.width = 800; c.height = 600; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 0, 600); gr.addColorStop(0, h1); gr.addColorStop(1, h2); g.fillStyle = gr; g.fillRect(0, 0, 800, 600);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(400, 320, 210, 80, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(180, 320); g.lineTo(90, 250); g.lineTo(90, 390); g.fill();
      g.fillStyle = '#0c1a2a'; g.beginPath(); g.arc(540, 300, 12, 0, Math.PI * 2); g.fill();
      g.font = 'bold 44px sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(label, 400, 520);
      return c.toDataURL('image/jpeg', 0.7);
    };
    const users = [
      { id: 'u-demo1', nome_utilizador: 'ze_do_sado', nome: 'Zé Ferreira', regiao: 'Península de Setúbal', bio: 'Robalo ao fim da tarde, sempre que a maré deixa.' },
      { id: 'u-demo2', nome_utilizador: 'marta.surfcasting', nome: 'Marta', regiao: 'Lisboa e Cascais', bio: 'Surfcasting na Caparica e no Guincho.' },
      { id: 'u-demo3', nome_utilizador: 'algarvio', nome: 'Rui', regiao: 'Algarve', bio: '' },
    ].map((u) => ({ ...u, foto: null, criado_em: '2026-11-01T10:00:00Z' }));
    const day = (k) => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10);
    const posts = [
      ['u-demo1', 'setubal', 'Península de Setúbal', 0, 7, 'Robalo', 1, 48, 'Lula / choco', 82, 'Robalo de 48 com a maré a encher, logo de manhã.', ['#1d4e6b', '#0b2236', 'Robalo 48 cm']],
      ['u-demo2', 'costa-da-caparica', 'Lisboa e Cascais', 1, 18, 'Dourada', 2, 31, 'Caranguejo', 71, 'Duas douradas ao pôr do sol. Mar mexido q.b.', ['#6b4a1d', '#2a1a0b', 'Dourada 31 cm']],
      ['u-demo3', null, 'Algarve', 1, 21, 'Sargo', 3, 27, 'Casulo', 64, 'Noite de sargos num sítio que não digo 😄', ['#1d6b5a', '#0b2a24', 'Sargo 27 cm']],
      ['u-demo1', 'setubal', 'Península de Setúbal', 2, 6, null, 0, null, 'Minhoca', 58, 'Nada hoje. Água muito suja depois da chuva.', null],
      ['u-demo2', 'costa-da-caparica', 'Lisboa e Cascais', 3, 8, 'Robalo', 1, 39, 'Amostra / vinil', 77, '', ['#2d3f6b', '#0b1236', 'Robalo 39 cm']],
    ];
    const d = { perfis: users, publicacoes: [], gostos: [], seq: 100 };
    posts.forEach(([autor, pesqueiro, regiao, k, hora, especie, quantidade, maior_cm, isco, nota, texto, img], i) => {
      const fotos = [];
      if (img) { const p = `${autor}/foto-demo${i}.jpg`; localStorage.setItem('mock.img.' + p, pic(...img)); fotos.push(p); }
      d.publicacoes.push({ id: ++d.seq, autor, pesqueiro, regiao, data: day(k), hora, modalidade: 'costa', especie, quantidade, maior_cm, isco, nota_prevista: nota, texto, fotos, gostos: (i * 3) % 7, denuncias: 0, oculto: false, criado_em: new Date(Date.now() - k * 864e5 - (24 - hora) * 36e5).toISOString() });
    });
    save(d); return d;
  }
}

let apiP = null;
/** A interface da comunidade (carrega o cliente só quando é preciso). */
export function api() {
  if (!communityOn()) return Promise.reject(new Error('Comunidade desligada.'));
  return (apiP ||= MOCK ? Promise.resolve(mockApi()) : supabaseApi());
}
