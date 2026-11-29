// Cruza as fontes: consenso ponderado por hora, intervalo entre modelos e confiança.
import { WEATHER_MODELS, WAVE_MODELS, IPMA_SEA } from './sources.js';
import { TZ } from './config.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

/** Mediana ponderada de pares [valor, peso]. */
export function wMedian(pairs) {
  const p = pairs.filter(([v]) => v != null && !Number.isNaN(v)).sort((a, b) => a[0] - b[0]);
  if (!p.length) return null;
  const tot = p.reduce((s, [, w]) => s + w, 0);
  let acc = 0;
  for (const [v, w] of p) { acc += w; if (acc >= tot / 2) return v; }
  return p[p.length - 1][0];
}

/** Média circular ponderada (direções em graus). */
export function circMean(pairs) {
  let x = 0, y = 0;
  for (const [d, w] of pairs) { if (d == null) continue; x += w * Math.cos(d * Math.PI / 180); y += w * Math.sin(d * Math.PI / 180); }
  if (!x && !y) return null;
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
}

const idx = (block) => { const m = new Map(); block?.time?.forEach((t, i) => m.set(t * 1000, i)); return m; };

/** Linhas horárias com o consenso de todas as fontes. */
export function buildHourly(src) {
  const B = src.base.hourly, bI = idx(B);
  const M = src.models?.hourly, mI = idx(M);
  const V = src.waves?.hourly, vI = idx(V);
  const E = src.ens, eI = idx(E);
  const S = src.tide.hourly, sI = idx(S);

  // modelos de ondas cuja célula é terra (sempre ~0) ficam de fora
  const waveOk = WAVE_MODELS.filter((m) => {
    const a = V?.[`wave_height_${m.id}`]; if (!a) return false;
    return Math.max(...a.filter((x) => x != null), 0) > 0.05;
  });

  const rows = new Map();
  for (const [t, i] of bI) {
    const r = { t, temp: B.temperature_2m[i], code: B.weather_code[i], cloud: B.cloud_cover[i], models: {}, waveModels: {} };
    const k = mI.get(t);
    if (k != null) {
      for (const m of WEATHER_MODELS) {
        const g = (v) => M[`${v}_${m.id}`]?.[k] ?? null;
        const o = { wind: g('wind_speed_10m'), gust: g('wind_gusts_10m'), dir: g('wind_direction_10m'), precip: g('precipitation'), prob: g('precipitation_probability'), press: g('pressure_msl') };
        if (o.wind != null) r.models[m.id] = o;
      }
    }
    const ms = WEATHER_MODELS.filter((m) => r.models[m.id]);
    const pick = (f) => ms.map((m) => [r.models[m.id][f], m.w]);
    const winds = ms.map((m) => r.models[m.id].wind);
    r.nModels = ms.length;
    r.wind = wMedian(pick('wind')) ?? B.wind_speed_10m[i];
    r.windLo = winds.length ? Math.min(...winds) : r.wind;
    r.windHi = winds.length ? Math.max(...winds) : r.wind;
    r.gust = wMedian(pick('gust')) ?? B.wind_gusts_10m[i];
    r.dir = circMean(pick('dir')) ?? B.wind_direction_10m[i];
    r.press = wMedian(pick('press')) ?? B.pressure_msl[i];
    r.precip = wMedian(pick('precip'));

    const e = eI.get(t);
    if (e != null) {
      r.pWind25 = E.pWind25[e]; r.pGust50 = E.pGust50[e]; r.pRain = E.pRain[e];
      r.ensLo = E.w10[e]; r.ensHi = E.w90[e]; r.gust90 = E.g90[e];
    }
    // probabilidade de chuva: modelos que a dão + ensemble + base
    const probs = pick('prob').filter(([v]) => v != null);
    if (r.pRain != null) probs.push([r.pRain * 100, 2]);
    r.rain = wMedian(probs) ?? B.precipitation_probability[i] ?? 0;

    const v = vI.get(t);
    if (v != null) {
      for (const m of waveOk) {
        const hs = V[`wave_height_${m.id}`]?.[v];
        if (hs != null) r.waveModels[m.id] = { hs, tp: V[`wave_period_${m.id}`]?.[v], dir: V[`wave_direction_${m.id}`]?.[v] };
      }
    }
    const wm = waveOk.filter((m) => r.waveModels[m.id]);
    r.nWave = wm.length;
    r.hs = wMedian(wm.map((m) => [r.waveModels[m.id].hs, m.w]));
    r.hsLo = wm.length ? Math.min(...wm.map((m) => r.waveModels[m.id].hs)) : null;
    r.hsHi = wm.length ? Math.max(...wm.map((m) => r.waveModels[m.id].hs)) : null;
    r.tp = wMedian(wm.map((m) => [r.waveModels[m.id].tp, m.w]));
    r.wdir = circMean(wm.map((m) => [r.waveModels[m.id].dir, m.w]));
    const s = sI.get(t);
    r.sst = s != null ? S.sea_surface_temperature[s] : null;
    rows.set(t, r);
  }
  return { rows, waveOk };
}

/** Confiança 0–1 de um dia: concordância entre modelos + ensemble + distância temporal. */
export function confidence(hours, leadDays) {
  const dayH = hours.filter((x) => x.h >= 6 && x.h <= 21);
  if (!dayH.length) return { c: 0.5, windSpread: null, hsSpread: null };
  const mean = (a) => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const windSpread = mean(dayH.map((x) => x.c.windHi - x.c.windLo));
  const ensSpread = mean(dayH.filter((x) => x.c.ensHi != null).map((x) => x.c.ensHi - x.c.ensLo));
  const hsSpread = mean(dayH.filter((x) => x.c.hsHi != null).map((x) => x.c.hsHi - x.c.hsLo));
  const rainAgree = mean(dayH.map((x) => { const r = x.c.rain / 100; return 1 - 4 * r * (1 - r); })); // 0% ou 100% = certeza
  const c = 0.35 * clamp(1 - windSpread / 18) + 0.2 * clamp(1 - (ensSpread || 0) / 18)
    + 0.2 * clamp(1 - (hsSpread || 0) / 1.5) + 0.25 * rainAgree;
  return { c: clamp(c * (1 - 0.025 * leadDays)), windSpread, ensSpread, hsSpread };
}

// ---------- IPMA ----------
const fDate = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const dateKey = (ms) => fDate.format(ms);

/** Converte "2026-11-28T21:59:00" (hora de Lisboa) em ms. */
export function lisbonWall(str) {
  const guess = Date.parse(str + 'Z');
  const off = new Intl.DateTimeFormat('en-US', { timeZone: TZ, timeZoneName: 'shortOffset' }).formatToParts(guess)
    .find((p) => p.type === 'timeZoneName')?.value.match(/GMT([+-]\d+)?/);
  return guess - (off?.[1] ? +off[1] * 3600e3 : 0);
}

export const IPMA_WEATHER = {
  1: 'Céu limpo', 2: 'Pouco nublado', 3: 'Parcialmente nublado', 4: 'Muito nublado', 5: 'Nuvens altas',
  6: 'Aguaceiros', 7: 'Aguaceiros fracos', 8: 'Aguaceiros fortes', 9: 'Chuva', 10: 'Chuva fraca',
  11: 'Chuva forte', 12: 'Períodos de chuva', 13: 'Períodos de chuva fraca', 14: 'Períodos de chuva forte',
  15: 'Chuvisco', 16: 'Neblina', 17: 'Nevoeiro', 18: 'Neve', 19: 'Trovoada', 20: 'Aguaceiros e trovoada',
  21: 'Granizo', 22: 'Geada', 23: 'Chuva e trovoada', 24: 'Nebulosidade convectiva', 25: 'Períodos de muito nublado',
  26: 'Nevoeiro', 27: 'Nublado', 28: 'Aguaceiros de neve', 29: 'Chuva e neve', 30: 'Chuva e neve',
};
export const IPMA_WIND = { 1: 'fraco', 2: 'moderado', 3: 'forte', 4: 'muito forte' };
export const LEVELS = { green: 0, yellow: 1, orange: 2, red: 3 };
export const LEVEL_PT = { yellow: 'amarelo', orange: 'laranja', red: 'vermelho' };

export function ipmaForDay(src, ds, de, seaIds = IPMA_SEA) {
  const key = dateKey(ds + 12 * 3600e3);
  const city = src.ipmaCity?.find((d) => d.forecastDate === key) || null;
  const seaDay = src.ipmaSea?.find((d) => d.forecastDate === key);
  const sea = seaDay ? seaDay.data.filter((x) => seaIds.includes(x.globalIdLocal)) : [];
  const avgf = (f) => (sea.length ? sea.reduce((s, x) => s + +x[f], 0) / sea.length : null);
  const warnings = (src.ipmaWarn || []).filter((w) => w.awarenessLevelID !== 'green')
    .map((w) => ({ ...w, start: lisbonWall(w.startTime), end: lisbonWall(w.endTime) }))
    .filter((w) => w.start < de && w.end > ds);
  return {
    city,
    sea: sea.length ? { hsMin: avgf('waveHighMin'), hsMax: avgf('waveHighMax'), tpMin: avgf('wavePeriodMin'), tpMax: avgf('wavePeriodMax'), sst: avgf('sstMax'), dir: sea[0].predWaveDir } : null,
    warnings,
    maxLevel: Math.max(0, ...warnings.map((w) => LEVELS[w.awarenessLevelID] ?? 0)),
  };
}
