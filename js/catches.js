// Registo de capturas da comunidade (Supabase, via REST).
// Sem login: qualquer pessoa pode registar e ler capturas visíveis. As regras de segurança
// (o que se pode escrever e ler) estão no servidor, em supabase/schema.sql.
import { SITE } from './config.js';

export const catchesEnabled = () => !!(SITE.supabase?.url && SITE.supabase?.anonKey);

const headers = () => ({
  apikey: SITE.supabase.anonKey,
  Authorization: `Bearer ${SITE.supabase.anonKey}`,
  'Content-Type': 'application/json',
});

export const BAITS = ['Minhoca', 'Casulo', 'Ganso', 'Sardinha', 'Lula / choco', 'Camarão', 'Caranguejo', 'Mexilhão', 'Amostra / vinil', 'Toneira', 'Pão / massa', 'Outro'];

export async function submitCatch(row) {
  const r = await fetch(`${SITE.supabase.url}/rest/v1/capturas`, {
    method: 'POST', headers: { ...headers(), Prefer: 'return=minimal' }, body: JSON.stringify(row),
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200) || 'HTTP ' + r.status);
}

export async function fetchCatches(spotId, days = 30) {
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = new URLSearchParams({
    select: 'data,hora,modalidade,especie,quantidade,maior_cm,isco,nota_prevista',
    data: `gte.${since}`, order: 'data.desc,hora.desc', limit: '200',
  });
  if (spotId) q.set('pesqueiro', `eq.${spotId}`);
  const r = await fetch(`${SITE.supabase.url}/rest/v1/capturas?${q}`, { headers: headers() });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

/** Resumo: saídas, % com peixe, espécies mais apanhadas e nota prevista com/sem peixe. */
export function summarize(rows) {
  const n = rows.length, withFish = rows.filter((r) => r.quantidade > 0);
  const bySp = new Map();
  for (const r of withFish) bySp.set(r.especie, (bySp.get(r.especie) || 0) + r.quantidade);
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const scored = (a) => a.filter((r) => r.nota_prevista != null).map((r) => r.nota_prevista);
  return {
    n, success: n ? withFish.length / n : null,
    species: [...bySp.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5),
    scoreWith: avg(scored(withFish)), scoreWithout: avg(scored(rows.filter((r) => r.quantidade === 0))),
  };
}
