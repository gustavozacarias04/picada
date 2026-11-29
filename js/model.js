// Junta tudo num modelo por dia/hora com nota, confiança e razões.
import { DAYS } from './config.js';
import { buildTide, coefficient } from './data.js';
import { astroDay } from './astro.js';
import { buildHourly, confidence, ipmaForDay, LEVELS } from './consensus.js';
import { WEATHER_MODELS, WAVE_MODELS } from './sources.js';
import { solunarPeriods, solunarFactor, lightFactor, tideFactor, pressureFactor, conditions, moonFactor } from './score.js';
import { hourOf, n0, n1, label } from './ui/format.js';
import { speciesDay } from './species.js';
import { activeRestrictions } from './rules.js';

const H = 3600e3, MIN = 60e3;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const avg = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const max = (a) => { const v = a.filter((x) => x != null); return v.length ? Math.max(...v) : null; };
const RELEVANT_WARN = ['Agitação Marítima', 'Vento', 'Trovoada', 'Precipitação', 'Nevoeiro'];

export function buildModel(src, spot, mode) {
  const { rows, waveOk } = buildHourly(src);
  const tide = buildTide(src.tide, spot.tide);
  const D = src.base.daily;
  const now = Date.now();
  const starts = D.time.map((t) => t * 1000);
  const ends = starts.map((s, i) => starts[i + 1] ?? s + 24 * H);
  const astros = starts.map((s) => astroDay(s, spot.lat, spot.lng));
  astros.push(astroDay(ends[ends.length - 1], spot.lat, spot.lng));
  const periods = solunarPeriods(astros);
  const todayStart = starts.filter((s) => s <= now).pop() ?? starts[0];

  const days = [];
  for (let i = 0; i < starts.length && days.length < DAYS; i++) {
    const ds = starts[i], de = ends[i];
    if (ds < todayStart || de - 3 * H > tide.end) continue;
    const lead = days.length;
    const a = astros[i];
    const sunrise = D.sunrise[i] * 1000, sunset = D.sunset[i] * 1000;

    const hours = [];
    for (let t = ds; t < de; t += H) {
      const c = rows.get(t); if (!c) continue;
      const tc = t + 30 * MIN;
      if (tc > tide.end) continue;
      const sol = solunarFactor(tc, periods);
      const li = lightFactor(tc, sunrise, sunset, mode);
      const td = tideFactor(tc, tide);
      const p3 = rows.get(t - 3 * H)?.press;
      const dp3 = p3 != null && c.press != null ? c.press - p3 : null;
      const pr = pressureFactor(dp3);
      const cond = conditions({ wind: c.wind, gust: c.gust, hs: c.hs, rain: c.rain, pGust50: c.pGust50 }, mode);
      const activity = 0.35 * sol + 0.35 * td.f + 0.15 * li + 0.15 * pr;
      hours.push({ t, h: hourOf(t), score: Math.round(100 * activity * cond.f), activity, sol, li, td, pr, dp3, cond, c, level: tide.at(tc) });
    }

    // melhores janelas de 2 h ainda por vir
    const wins = [];
    for (let k = 0; k < hours.length - 1; k++) {
      if (hours[k + 1].t + H <= now) continue;
      wins.push({ t: hours[k].t, s: (hours[k].score + hours[k + 1].score) / 2 });
    }
    const past = wins.length === 0;
    wins.sort((x, y) => y.s - x.s);
    const best = [];
    for (const w of wins) { if (best.every((b) => Math.abs(b.t - w.t) >= 3 * H)) best.push(w); if (best.length === 2) break; }

    const dayH = hours.filter((x) => x.h >= 6 && x.h <= 21);
    const dayCond = avg(dayH.map((x) => x.cond.f)) ?? 0.5;
    const co = coefficient(tide.ext, ds, de);
    const moonF = moonFactor(a.phase);
    const ampF = co ? clamp((co.coef - 30) / 70) : 0.5;
    const bestN = clamp((best[0]?.s ?? 0) / 90);
    const ip = ipmaForDay(src, ds, de, spot.ipmaSea);
    const warnRel = ip.warnings.filter((w) => RELEVANT_WARN.includes(w.awarenessTypeName));
    const warnLevel = Math.max(0, ...warnRel.map((w) => LEVELS[w.awarenessLevelID] ?? 0));

    const maxWind = max(dayH.map((x) => x.c.wind)) ?? 0;
    const maxGust = max(dayH.map((x) => x.c.gust)) ?? 0;
    const maxHs = max(dayH.map((x) => x.c.hs)) ?? 0;
    const pGust = max(dayH.map((x) => x.c.pGust50));
    const pWind = max(dayH.map((x) => x.c.pWind25));
    const pRain = avg(dayH.map((x) => x.c.pRain));
    const dayPeriods = periods.filter((p) => p.end > ds && p.start < de)
      .map((p) => ({ ...p, boost: [sunrise, sunset].some((s) => s >= p.start - 30 * MIN && s <= p.end + 30 * MIN) }));
    const boosted = dayPeriods.some((p) => p.kind === 'major' && p.boost);

    let score = 100 * (0.40 * bestN + 0.35 * moonF + 0.25 * ampF) * (0.5 + 0.5 * dayCond) + (boosted ? 3 : 0);
    // regras do dia (defesos, parques, zonas interditas)
    const noon = new Date(ds + 12 * H);
    const month = noon.getUTCMonth() + 1, weekday = noon.getUTCDay();
    const restrictions = activeRestrictions(spot.id, month, weekday);
    const boatBan = mode === 'barco' && restrictions.some((r) => r.level === 'boat');
    const spotBan = restrictions.some((r) => r.level === 'ban');
    if (boatBan || spotBan) score = 0;
    const danger = maxWind > 45 || maxGust > 70 || (mode !== 'estuario' && maxHs > 3.5)
      || (mode === 'barco' && (maxHs > 2.5 || maxWind > 30)) || warnLevel >= 2 || (pGust ?? 0) > 0.5;
    if (warnLevel === 1) score *= 0.85;
    if (dayCond < 0.3 || warnLevel >= 2) score = Math.min(score, 30);
    score = Math.round(clamp(score, 0, 100));
    const conf = confidence(hours, lead);

    // razões
    const chips = [];
    if (spotBan) chips.push(['warn', 'Pesca lúdica proibida nesta zona']);
    if (boatBan) chips.push(['warn', 'Pesca de barco não permitida neste dia (parque natural)']);
    const nearWhat = a.phase > 0.25 && a.phase < 0.75 ? 'Lua Cheia' : 'Lua Nova';
    if (moonF >= 0.85) chips.push(['pos', `${nearWhat === 'Lua Nova' ? 'Lua nova' : 'Lua cheia'}: peixe mais ativo`]);
    else if (moonF <= 0.55) chips.push(['neg', `${a.name}: peixe menos ativo`]);
    if (co) {
      if (co.coef >= 80) chips.push(['pos', 'Marés vivas: boa corrente']);
      else if (co.coef < 50) chips.push(['neg', 'Marés mortas: pouca corrente']);
    }
    if (boosted) chips.push(['pos', 'Lua a favor ao nascer ou pôr do sol']);
    for (const w of warnRel) chips.push(['warn', `Aviso ${({ 1: 'amarelo', 2: 'laranja', 3: 'vermelho' })[LEVELS[w.awarenessLevelID]]} · ${w.awarenessTypeName}`]);
    if (danger && !warnRel.length) chips.push(['warn', 'Tempo ou mar perigosos']);
    if (maxWind <= 15) chips.push(['pos', `Pouco vento (até ${n0(maxWind)} km/h)`]);
    else if (maxWind > 28) chips.push(['neg', `Vento forte (até ${n0(maxWind)} km/h)`]);
    if ((pGust ?? 0) >= 0.2) chips.push(['neg', `Risco de rajadas fortes (${Math.round(pGust * 100)}%)`]);
    if (mode !== 'estuario') {
      if (maxHs > (mode === 'barco' ? 1.5 : 2.2)) chips.push(['neg', `Mar grosso (ondas até ${n1(maxHs)} m)`]);
      else if (mode === 'costa' && maxHs >= 0.5) chips.push(['pos', `Mar com alguma ondulação (${n1(maxHs)} m): bom da costa`]);
    }
    const dpDay = (dayH.at(-1)?.c.press ?? 0) - (dayH[0]?.c.press ?? 0);
    if (dpDay <= -3 && dpDay > -10) chips.push(['pos', 'Pressão a descer: peixe costuma comer mais']);
    if (dpDay >= 4) chips.push(['neg', 'Pressão a subir depressa']);
    if (avg(dayH.map((x) => x.c.rain)) >= 60) chips.push(['neg', 'Chuva provável']);

    // resumo por fonte (separador "Fontes")
    const perModel = WEATHER_MODELS.map((m) => {
      const v = dayH.map((x) => x.c.models[m.id]).filter(Boolean);
      if (!v.length) return { ...m, ok: false };
      return { ...m, ok: true, wind: avg(v.map((o) => o.wind)), gust: max(v.map((o) => o.gust)), precip: hours.reduce((s, x) => s + (x.c.models[m.id]?.precip ?? 0), 0), prob: max(v.map((o) => o.prob)), dir: v[Math.floor(v.length / 2)].dir };
    });
    const perWave = WAVE_MODELS.map((m) => {
      if (!waveOk.includes(m)) return { ...m, ok: false, reason: 'célula em terra' };
      const v = dayH.map((x) => x.c.waveModels[m.id]).filter(Boolean);
      if (!v.length) return { ...m, ok: false, reason: 'sem dados para este dia' };
      return { ...m, ok: true, hs: max(v.map((o) => o.hs)), tp: avg(v.map((o) => o.tp)) };
    });

    const dayObj = { hours, sunrise, sunset, maxHs, sst: avg(hours.map((x) => x.c.sst)) ?? ip.sea?.sst ?? null };
    const species = speciesDay(dayObj, spot, mode, month, weekday);
    if (!spotBan && !boatBan && species[0]?.score >= 40) chips.splice(1, 0, ['pos', `Boa altura para ${species[0].name.toLowerCase()}`]);

    days.push({
      i, lead, ds, de, a, sunrise, sunset, hours, best, score, past, danger,
      lab: spotBan ? { txt: 'Interdito', cls: 's-bad' } : boatBan ? { txt: 'Barco proibido', cls: 's-bad' } : label(score), chips, co, conf, ip, warnLevel,
      species, restrictions, month, weekday,
      parts: { best: bestN, cond: dayCond, moon: moonF, amp: ampF },
      ext: tide.ext.filter((e) => e.time >= ds && e.time < de),
      periods: dayPeriods,
      daily: {
        code: D.weather_code[i], tmax: D.temperature_2m_max[i], tmin: D.temperature_2m_min[i],
        rain: avg(dayH.map((x) => x.c.rain)), rainSum: D.precipitation_sum[i], uv: D.uv_index_max[i],
      },
      maxWind, maxGust, maxHs, pGust, pWind, pRain, perModel, perWave,
      midDir: dayH.find((x) => x.h === 13)?.c.dir,
      nModels: max(dayH.map((x) => x.c.nModels)) ?? 0,
      nWave: max(dayH.map((x) => x.c.nWave)) ?? 0,
      sst: avg(hours.map((x) => x.c.sst)) ?? ip.sea?.sst ?? null,
    });
  }
  const okCount = Object.values(src.status).filter((s) => s.ok).length;
  return { days, tide, rows, now, fetchedAt: src.fetchedAt, spot, mode, status: src.status, okCount };
}

export const bestIndex = (days) => days.reduce((b, d, i) => (!d.past && (days[b].past || d.score > days[b].score) ? i : b), 0);
