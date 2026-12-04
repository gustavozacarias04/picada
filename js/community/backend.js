// Comunidade: contas, perfis, publicações, gostos, comentários, fórum, notificações e denúncias.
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
const TOPIC_COLS = POST_COLS;
const COMMENT_COLS = 'id,autor,criado_em,publicacao,topico,texto,editado_em,oculto,perfil:perfis(nome_utilizador,nome,foto)';
const REPORT_TO = { topic: 'topico', comment: 'comentario' };
const NOTIF_COLS = 'id,tipo,criado_em,lida,publicacao,topico,comentario,ator:perfis!ator(nome_utilizador,nome,foto),pub:publicacoes(id,especie,maior_cm,quantidade),top:topicos(id,titulo),com:comentarios(id,texto)';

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
    async report(id, motivo, kind = 'post') {
      must(kind === 'post' ? await sb.from('denuncias').insert({ publicacao: id, motivo })
        : await sb.from('denuncias_forum').insert({ [REPORT_TO[kind]]: id, motivo }));
    },
    // fórum
    async topics({ seccao, regiao, pesqueiro, especie, author, offset = 0, limit = 20 } = {}) {
      let q = sb.from('topicos').select(TOPIC_COLS);
      if (seccao) q = q.eq('seccao', seccao);
      if (regiao) q = q.eq('regiao', regiao);
      if (pesqueiro) q = q.eq('pesqueiro', pesqueiro);
      if (especie) q = q.eq('especie', especie);
      if (author) q = q.eq('autor', author);
      q = author ? q.order('id', { ascending: false }) : q.order('fixo', { ascending: false }).order('ultima_atividade', { ascending: false }).order('id', { ascending: false });
      return must(await q.range(offset, offset + limit - 1));
    },
    async topic(id) { return must(await sb.from('topicos').select(TOPIC_COLS).eq('id', id).maybeSingle()); },
    async createTopic(row) { const autor = await uid(); return must(await sb.from('topicos').insert({ ...row, autor }).select(TOPIC_COLS).single()); },
    async updateTopic(id, { titulo, texto }) { return must(await sb.from('topicos').update({ titulo, texto }).eq('id', id).select(TOPIC_COLS).single()); },
    async deleteTopic(t) { must(await sb.from('topicos').delete().eq('id', t.id)); await this.removePhotos(t.fotos || []); },
    // comentários (nas capturas e respostas no fórum)
    async comments({ post, topic, limit = 300 }) {
      let q = sb.from('comentarios').select(COMMENT_COLS).order('id', { ascending: true }).limit(limit);
      q = post ? q.eq('publicacao', post) : q.eq('topico', topic);
      return must(await q);
    },
    async addComment({ post, topic, texto }) {
      const autor = await uid();
      return must(await sb.from('comentarios').insert({ autor, texto, ...(post ? { publicacao: post } : { topico: topic }) }).select(COMMENT_COLS).single());
    },
    async editComment(id, texto) { return must(await sb.from('comentarios').update({ texto }).eq('id', id).select(COMMENT_COLS).single()); },
    async deleteComment(id) { must(await sb.from('comentarios').delete().eq('id', id)); },
    // notificações (só as minhas; o servidor cria-as)
    async notifications({ limit = 30 } = {}) {
      if (!(await uid())) return [];
      return must(await sb.from('notificacoes').select(NOTIF_COLS).order('id', { ascending: false }).limit(limit));
    },
    async unreadCount() {
      if (!(await uid())) return 0;
      const { count, error } = await sb.from('notificacoes').select('id', { count: 'exact', head: true }).eq('lida', false);
      if (error) throw new Error(error.message);
      return count || 0;
    },
    async markRead(ids = null) {
      let q = sb.from('notificacoes').update({ lida: true }).eq('lida', false);
      if (ids) q = q.in('id', ids);
      must(await q);
    },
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
  const db = () => {
    const d = load() || seed();
    if (!d.topicos) { seedForum(d); save(d); }
    if (!d.notificacoes) { d.notificacoes = []; d.comentarios.forEach((c) => notifyComment(d, c)); save(d); }
    return d;
  };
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
      const p = { ...row, id: (d.seq = (d.seq || 100) + 1), autor: s.id, criado_em: new Date().toISOString(), gostos: 0, comentarios: 0, denuncias: 0, oculto: false };
      d.publicacoes.push(p); save(d); return withProfile(d, p);
    },
    async deletePost(p) { const d = db(); d.publicacoes = d.publicacoes.filter((x) => x.id !== p.id); d.comentarios = d.comentarios.filter((c) => c.publicacao !== p.id); d.notificacoes = (d.notificacoes || []).filter((n) => n.publicacao !== p.id); d.gostos = d.gostos.filter((g) => g.publicacao !== p.id); save(d); this.removePhotos(p.fotos || []); },
    async myLikes(ids) { const s = sess(); return new Set(s ? db().gostos.filter((g) => g.utilizador === s.id && ids.includes(g.publicacao)).map((g) => g.publicacao) : []); },
    async like(id) { const s = sess(); const d = db(); if (d.gostos.some((g) => g.publicacao === id && g.utilizador === s.id)) return; d.gostos.push({ publicacao: id, utilizador: s.id }); const p = d.publicacoes.find((x) => x.id === id); p.gostos++; notify(d, p.autor, s.id, 'gosto', { publicacao: id }); save(d); },
    async unlike(id) { const s = sess(); const d = db(); const n = d.gostos.length; d.gostos = d.gostos.filter((g) => !(g.publicacao === id && g.utilizador === s.id)); if (d.gostos.length < n) d.publicacoes.find((p) => p.id === id).gostos--; save(d); },
    async report(id, motivo, kind = 'post') {
      await wait(); const s = sess(); const d = db();
      const p = (kind === 'post' ? d.publicacoes : kind === 'topic' ? d.topicos : d.comentarios).find((x) => x.id === id);
      if (p.autor === s.id) throw new Error(kind === 'post' ? 'Não podes denunciar a tua própria publicação.' : 'Não podes denunciar o que tu escreveste.');
      const key = `${kind}:${id}:${s.id}`;
      if ((d.reports ||= []).includes(key)) throw new Error(kind === 'post' ? 'duplicate key denuncias_pkey' : 'duplicate key denuncias_forum');
      d.reports.push(key);
      p.denuncias++;
      if (p.denuncias >= 3 && !p.oculto) { p.oculto = true; if (kind === 'comment') bump(d, p, -1); }
      save(d);
    },
    // fórum
    async topics({ seccao, regiao, pesqueiro, especie, author, offset = 0, limit = 20 } = {}) {
      await wait(); const d = db();
      return d.topicos.filter((t) => visible(d, t) && (!seccao || t.seccao === seccao) && (!regiao || t.regiao === regiao)
        && (!pesqueiro || t.pesqueiro === pesqueiro) && (!especie || t.especie === especie) && (!author || t.autor === author))
        .sort((a, b) => (author ? b.id - a.id : (b.fixo - a.fixo) || b.ultima_atividade.localeCompare(a.ultima_atividade) || b.id - a.id))
        .slice(offset, offset + limit).map((t) => withProfile(d, t));
    },
    async topic(id) { await wait(); const d = db(); const t = d.topicos.find((x) => x.id === +id && visible(d, x)); return t ? withProfile(d, t) : null; },
    async createTopic(row) {
      await wait(); const s = sess(); const d = db();
      if (!d.perfis.some((p) => p.id === s?.id)) throw new Error('Sem perfil.');
      if (!row.titulo || row.titulo.length < 5) throw new Error('topicos_titulo_check');
      const now = new Date().toISOString();
      const t = { ...row, id: (d.seq = (d.seq || 100) + 1), autor: s.id, criado_em: now, ultima_atividade: now, respostas: 0, denuncias: 0, oculto: false, fixo: false, fechado: false, editado_em: null };
      d.topicos.push(t); mentions(d, t.texto).forEach((m) => notify(d, m, s.id, 'mencao', { topico: t.id })); save(d); return withProfile(d, t);
    },
    async updateTopic(id, { titulo, texto }) {
      await wait(); const s = sess(); const d = db(); const t = d.topicos.find((x) => x.id === id && x.autor === s?.id);
      if (!t) throw new Error('Sem permissão.');
      Object.assign(t, { titulo, texto, editado_em: new Date().toISOString() }); save(d); return withProfile(d, t);
    },
    async deleteTopic(t) { const d = db(); d.topicos = d.topicos.filter((x) => x.id !== t.id); d.comentarios = d.comentarios.filter((c) => c.topico !== t.id); d.notificacoes = d.notificacoes.filter((n) => n.topico !== t.id); save(d); this.removePhotos(t.fotos || []); },
    // comentários
    async comments({ post, topic }) {
      await wait(); const d = db();
      return d.comentarios.filter((c) => visible(d, c) && (post ? c.publicacao === post : c.topico === topic)).sort((a, b) => a.id - b.id).map((c) => withProfile(d, c));
    },
    async addComment({ post, topic, texto }) {
      await wait(); const s = sess(); const d = db();
      if (!d.perfis.some((p) => p.id === s?.id)) throw new Error('Sem perfil.');
      const parent = post ? d.publicacoes.find((p) => p.id === post) : d.topicos.find((t) => t.id === topic);
      if (!parent || parent.oculto) throw new Error(post ? 'Esta publicação já não aceita comentários.' : 'Este tópico já não aceita respostas.');
      if (parent.fechado) throw new Error('Este tópico está fechado.');
      const c = { id: (d.seq = (d.seq || 100) + 1), autor: s.id, criado_em: new Date().toISOString(), publicacao: post || null, topico: topic || null, texto, editado_em: null, denuncias: 0, oculto: false };
      d.comentarios.push(c); bump(d, c, 1); notifyComment(d, c); save(d); return withProfile(d, c);
    },
    async editComment(id, texto) {
      await wait(); const s = sess(); const d = db(); const c = d.comentarios.find((x) => x.id === id && x.autor === s?.id);
      if (!c) throw new Error('Sem permissão.');
      Object.assign(c, { texto, editado_em: new Date().toISOString() }); save(d); return withProfile(d, c);
    },
    async deleteComment(id) { const d = db(); const c = d.comentarios.find((x) => x.id === id); if (!c) return; d.comentarios = d.comentarios.filter((x) => x !== c); d.notificacoes = d.notificacoes.filter((n) => n.comentario !== id); if (!c.oculto) bump(d, c, -1, false); save(d); },
    // notificações
    async notifications({ limit = 30 } = {}) {
      await wait(); const s = sess(); if (!s) return []; const d = db();
      const prof = (id) => (({ nome_utilizador, nome, foto }) => ({ nome_utilizador, nome, foto }))(d.perfis.find((p) => p.id === id) || {});
      return d.notificacoes.filter((n) => n.destinatario === s.id).sort((a, b) => b.id - a.id).slice(0, limit).map((n) => {
        const p = d.publicacoes.find((x) => x.id === n.publicacao && !x.oculto), t = d.topicos.find((x) => x.id === n.topico && !x.oculto), c = d.comentarios.find((x) => x.id === n.comentario && !x.oculto);
        return { ...n, ator: prof(n.ator), pub: p ? { id: p.id, especie: p.especie, maior_cm: p.maior_cm, quantidade: p.quantidade } : null, top: t ? { id: t.id, titulo: t.titulo } : null, com: c ? { id: c.id, texto: c.texto } : null };
      });
    },
    async unreadCount() { const s = sess(); return s ? db().notificacoes.filter((n) => n.destinatario === s.id && !n.lida).length : 0; },
    async markRead(ids = null) { const s = sess(); const d = db(); d.notificacoes.forEach((n) => { if (n.destinatario === s?.id && (!ids || ids.includes(n.id))) n.lida = true; }); save(d); },
    async deleteAccount() {
      const s = sess(); const d = db();
      d.publicacoes.filter((p) => p.autor === s.id).forEach((p) => this.removePhotos(p.fotos));
      d.topicos.filter((t) => t.autor === s.id).forEach((t) => this.removePhotos(t.fotos || []));
      d.comentarios.filter((c) => c.autor === s.id && !c.oculto).forEach((c) => bump(d, c, -1, false));
      d.perfis = d.perfis.filter((p) => p.id !== s.id);
      d.publicacoes = d.publicacoes.filter((p) => p.autor !== s.id);
      d.topicos = d.topicos.filter((t) => t.autor !== s.id);
      const alive = new Set([...d.publicacoes, ...d.topicos].map((x) => x.id));
      d.comentarios = d.comentarios.filter((c) => c.autor !== s.id && alive.has(c.publicacao || c.topico));
      d.gostos = d.gostos.filter((g) => g.utilizador !== s.id);
      d.notificacoes = d.notificacoes.filter((n) => n.destinatario !== s.id && n.ator !== s.id);
      save(d); await this.signOut();
    },
  };

  // notificações, como os gatilhos do servidor
  function notify(d, dest, ator, tipo, ref = {}) {
    if (!dest || dest === ator) return;
    if (tipo === 'gosto' && d.notificacoes.some((n) => n.tipo === 'gosto' && n.destinatario === dest && n.ator === ator && n.publicacao === ref.publicacao)) return;
    d.notificacoes.push({ id: (d.seq = (d.seq || 100) + 1), destinatario: dest, ator, tipo, publicacao: ref.publicacao || null, topico: ref.topico || null, comentario: ref.comentario || null, criado_em: ref.at || new Date().toISOString(), lida: false });
  }
  function mentions(d, t) {
    const names = new Set();
    for (const m of String(t).matchAll(/(?:^|[\s(])@([a-z0-9_.]{3,20})/g)) { names.add(m[1]); names.add(m[1].replace(/\.+$/, '')); }
    return d.perfis.filter((p) => names.has(p.nome_utilizador)).slice(0, 5).map((p) => p.id);
  }
  function notifyComment(d, c) {
    const owner = c.publicacao ? d.publicacoes.find((p) => p.id === c.publicacao)?.autor : d.topicos.find((t) => t.id === c.topico)?.autor;
    const ref = { publicacao: c.publicacao, topico: c.topico, comentario: c.id, at: c.criado_em };
    notify(d, owner, c.autor, c.publicacao ? 'comentario' : 'resposta', ref);
    mentions(d, c.texto).filter((m) => m !== owner).forEach((m) => notify(d, m, c.autor, 'mencao', ref));
  }

  // contadores, como os do servidor
  function bump(d, c, k, touch = k > 0) {
    if (c.publicacao) { const p = d.publicacoes.find((x) => x.id === c.publicacao); if (p) p.comentarios = Math.max(0, (p.comentarios || 0) + k); }
    else { const t = d.topicos.find((x) => x.id === c.topico); if (t) { t.respostas = Math.max(0, t.respostas + k); if (touch) t.ultima_atividade = new Date().toISOString(); } }
  }

  function seedForum(d) {
    const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
    const T = [
      ['u-demo1', 'tecnicas', 'Que isco para robalo no Sado em dezembro?', 'Com a água mais fria tenho tido pouca sorte com minhoca. Alguém anda a dar-se bem com lula ou choco? Maré a encher ou a vazar?', 'setubal', 'Robalo', 'Península de Setúbal', 30, 2],
      ['u-demo2', 'pesqueiros', 'Caparica com ondulação de 2 m — vale a pena?', 'A previsão dá 2 m de ondulação para sábado. Costumo ir à praia da Mata. Alguém já pescou lá com mar assim?', 'costa-da-caparica', null, 'Lisboa e Cascais', 9, 1],
      ['u-demo3', 'saidas', 'Saída de sargos no Algarve, sábado à noite', 'Quem quer juntar-se? Vamos 3, entre Albufeira e Armação de Pêra. Partilhamos boleia.', null, 'Sargo', 'Algarve', 4, 0],
      ['u-demo2', 'material', 'Cana de surfcasting até 100 €', 'Ando à procura da primeira cana de surfcasting a sério. 4,20 m chega? Que carreto recomendam?', null, null, null, 50, 0],
    ];
    const C = [
      [0, 'u-demo2', 'Lula fresca, maré a encher ao fim da tarde. Na semana passada tirei dois assim.'],
      [0, 'u-demo3', 'Concordo com a @marta.surfcasting. E experimenta uma amostra de superfície logo de manhã.'],
      [1, 'u-demo1', 'Com 2 m a Mata fica difícil. Tenta mais para sul, onde a praia é mais abrigada.'],
    ];
    d.topicos = T.map(([autor, seccao, titulo, texto, pesqueiro, especie, regiao, h], i) => ({ id: ++d.seq, autor, seccao, titulo, texto, pesqueiro, especie, regiao, fotos: [], respostas: 0, criado_em: ago(h), ultima_atividade: ago(h), editado_em: null, denuncias: 0, oculto: false, fixo: false, fechado: false }));
    d.comentarios = []; d.notificacoes = [];
    C.forEach(([k, autor, texto], i) => {
      const t = d.topicos[k], c = { id: ++d.seq, autor, criado_em: ago(T[k][7] - 1 - i), publicacao: null, topico: t.id, texto, editado_em: null, denuncias: 0, oculto: false };
      d.comentarios.push(c); t.respostas++; t.ultima_atividade = c.criado_em; notifyComment(d, c);
    });
    const p = d.publicacoes.find((x) => x.especie === 'Robalo');
    if (p) {
      const c = { id: ++d.seq, autor: 'u-demo2', criado_em: ago(2), publicacao: p.id, topico: null, texto: 'Grande robalo! Foi com lula?', editado_em: null, denuncias: 0, oculto: false };
      d.comentarios.push(c); p.comentarios = 1; notifyComment(d, c);
      notify(d, p.autor, 'u-demo3', 'gosto', { publicacao: p.id, at: ago(5) });
    }
  }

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
      d.publicacoes.push({ id: ++d.seq, autor, pesqueiro, regiao, data: day(k), hora, modalidade: 'costa', especie, quantidade, maior_cm, isco, nota_prevista: nota, texto, fotos, gostos: (i * 3) % 7, comentarios: 0, denuncias: 0, oculto: false, criado_em: new Date(Date.now() - k * 864e5 - (24 - hora) * 36e5).toISOString() });
    });
    seedForum(d); save(d); return d;
  }
}

let apiP = null;
/** A interface da comunidade (carrega o cliente só quando é preciso). */
export function api() {
  if (!communityOn()) return Promise.reject(new Error('Comunidade desligada.'));
  return (apiP ||= MOCK ? Promise.resolve(mockApi()) : supabaseApi());
}
