// Publica no canal de Telegram as melhores oportunidades de pesca do país.
// Corre no GitHub Actions depois da construção, só na execução da manhã (05:20 UTC)
// e só se existirem os segredos TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID no repositório.
// Para testar à mão: TELEGRAM_FORCE=1 node scripts/telegram.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../js/config.js';
import { tm, wdShort, dm, cap } from '../js/ui/format.js';

const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
if (!token || !chat) { console.log('Telegram não configurado — nada a fazer.'); process.exit(0); }
const hourUTC = new Date().getUTCHours();
if (!process.env.TELEGRAM_FORCE && (hourUTC < 5 || hourUTC > 7)) { console.log('Só publica na execução da manhã.'); process.exit(0); }

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const idx = JSON.parse(await fs.readFile(path.join(ROOT, '_site', 'data', 'index.json'), 'utf8'));
const H = 3600e3, now = Date.now();
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const pick = (dayIdx, n) => idx.spots
  .map((s) => ({ s, d: s.days[dayIdx] }))
  .filter(({ d }) => d && d.win && d.win + 2 * H > now && !d.danger)
  .sort((a, b) => b.d.score - a.d.score).slice(0, n);
const line = ({ s, d }) => `• <a href="${SITE.url}${s.id}/">${esc(s.name)}</a> — <b>${d.score}</b> · ${tm(d.win)}–${tm(d.win + 2 * H)}`;

// melhores da semana: um dia por pesqueiro
const week = [];
for (const s of idx.spots) {
  const days = s.days.filter((d) => !d.past && d.win);
  if (!days.length) continue;
  const d = days.reduce((a, b) => (b.score > a.score ? b : a));
  week.push({ s, d });
}
week.sort((a, b) => b.d.score - a.d.score);

const today = idx.spots[0]?.days[0];
const msg = [
  `🎣 <b>${SITE.name}</b> — ${today ? cap(wdShort(today.ds)) + ' ' + dm(today.ds) : ''}`,
  '', '<b>Hoje</b>', ...pick(0, 5).map(line),
  '', '<b>Amanhã</b>', ...pick(1, 5).map(line),
  '', '<b>Melhores dias da semana</b>', ...week.slice(0, 5).map(({ s, d }) => `• <a href="${SITE.url}${s.id}/">${esc(s.name)}</a> — <b>${d.score}</b> · ${cap(wdShort(d.ds))} ${dm(d.ds)}, ${tm(d.win)}`),
  '', `<a href="${SITE.url}">Ver os ${idx.spots.length} pesqueiros</a> · previsões indicativas, não servem para navegação.`,
].join('\n');

const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ chat_id: chat, text: msg, parse_mode: 'HTML', disable_web_page_preview: true }),
});
const j = await r.json();
if (!j.ok) { console.error('Telegram recusou:', j.description); process.exit(1); }
console.log('Publicado no Telegram.');
