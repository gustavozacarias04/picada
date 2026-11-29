// Todas as fontes de dados. Cada uma é pedida em paralelo e pode falhar sozinha:
// a app continua com as restantes e mostra o estado de cada fonte.
import { TZ, DAYS } from './config.js';

export const WEATHER_MODELS = [
  { id: 'ecmwf_ifs025', name: 'ECMWF IFS', org: 'Centro Europeu (ECMWF)', w: 1.5 },
  { id: 'meteofrance_seamless', name: 'ARPEGE/AROME', org: 'Météo-France', w: 1.5 },
  { id: 'icon_seamless', name: 'ICON', org: 'DWD (Alemanha)', w: 1.2 },
  { id: 'ukmo_seamless', name: 'UKMO', org: 'Met Office (Reino Unido)', w: 1.2 },
  { id: 'gfs_seamless', name: 'GFS', org: 'NOAA (EUA)', w: 1 },
  { id: 'gem_seamless', name: 'GEM', org: 'Environnement Canada', w: 0.8 },
  { id: 'jma_seamless', name: 'GSM', org: 'JMA (Japão)', w: 0.7 },
];

// peso maior = malha mais fina junto à costa
export const WAVE_MODELS = [
  { id: 'meteofrance_wave', name: 'MFWAM', org: 'Météo-France', w: 3 },
  { id: 'ewam', name: 'EWAM', org: 'DWD (Europa)', w: 2 },
  { id: 'ecmwf_wam025', name: 'WAM', org: 'ECMWF', w: 1.5 },
  { id: 'gwam', name: 'GWAM', org: 'DWD (global)', w: 1 },
  { id: 'ncep_gfswave025', name: 'GFS Wave', org: 'NOAA', w: 1 },
];

const IPMA = 'https://api.ipma.pt/open-data';
export const IPMA_CITY = 1151200; // Setúbal
export const IPMA_SEA = [1111026, 1151326]; // Lisboa costa, Sines costa
export const IPMA_AREA = 'STB';

function om(base, params) {
  const u = new URL(base);
  u.search = new URLSearchParams({ timezone: TZ, timeformat: 'unixtime', ...params });
  return u;
}

async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json();
  if (j && j.error) throw new Error(j.reason || 'erro');
  return j;
}

export const SOURCE_LIST = [
  { id: 'base', name: 'Open-Meteo (base)', what: 'Tempo, nascer/pôr do sol, ícones' },
  { id: 'models', name: '7 modelos meteorológicos', what: 'Vento, rajadas, chuva, pressão' },
  { id: 'ens', name: 'Ensemble ECMWF (51 cenários)', what: 'Probabilidade de vento forte e chuva' },
  { id: 'tide', name: 'Open-Meteo Marine', what: 'Nível do mar (maré) e temperatura da água' },
  { id: 'waves', name: '5 modelos de ondulação', what: 'Altura, período e direção das ondas' },
  { id: 'ipmaCity', name: 'IPMA — previsão Setúbal', what: 'Previsão oficial 5 dias' },
  { id: 'ipmaWarn', name: 'IPMA — avisos', what: 'Avisos meteorológicos do distrito' },
  { id: 'ipmaSea', name: 'IPMA — estado do mar', what: 'Ondulação e temp. da água oficiais (3 dias)' },
];

export async function fetchSources(spot) {
  const days = DAYS + 1;
  const jobs = {
    base: () => getJSON(om('https://api.open-meteo.com/v1/forecast', {
      latitude: spot.lat, longitude: spot.lng, past_days: 1, forecast_days: days,
      hourly: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability,pressure_msl',
      daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,uv_index_max',
    })),
    models: () => getJSON(om('https://api.open-meteo.com/v1/forecast', {
      latitude: spot.lat, longitude: spot.lng, past_days: 1, forecast_days: days,
      models: WEATHER_MODELS.map((m) => m.id).join(','),
      hourly: 'wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,precipitation_probability,pressure_msl',
    })),
    ens: () => getJSON(om('https://ensemble-api.open-meteo.com/v1/ensemble', {
      latitude: spot.lat, longitude: spot.lng, forecast_days: days, models: 'ecmwf_ifs025',
      hourly: 'wind_speed_10m,wind_gusts_10m,precipitation',
    })),
    tide: () => getJSON(om('https://marine-api.open-meteo.com/v1/marine', {
      latitude: spot.marine.lat, longitude: spot.marine.lng, past_days: 1, forecast_days: days,
      hourly: 'sea_surface_temperature', minutely_15: 'sea_level_height_msl',
    })),
    waves: () => getJSON(om('https://marine-api.open-meteo.com/v1/marine', {
      latitude: spot.marine.lat, longitude: spot.marine.lng, past_days: 1, forecast_days: days,
      models: WAVE_MODELS.map((m) => m.id).join(','),
      hourly: 'wave_height,wave_period,wave_direction',
    })),
    ipmaCity: () => getJSON(`${IPMA}/forecast/meteorology/cities/daily/${IPMA_CITY}.json`),
    ipmaWarn: () => getJSON(`${IPMA}/forecast/warnings/warnings_www.json`),
    ipmaSea: () => Promise.all([0, 1, 2].map((d) => getJSON(`${IPMA}/forecast/oceanography/daily/hp-daily-sea-forecast-day${d}.json`))),
  };
  const ids = Object.keys(jobs);
  const res = await Promise.allSettled(ids.map((k) => jobs[k]()));
  const out = { fetchedAt: Date.now(), status: {} };
  ids.forEach((k, i) => {
    if (res[i].status === 'fulfilled') { out[k] = slim(k, res[i].value); out.status[k] = { ok: true }; }
    else out.status[k] = { ok: false, error: String(res[i].reason?.message || res[i].reason) };
  });
  if (!out.base || !out.tide) throw new Error('fontes principais indisponíveis');
  return out;
}

// reduz o que se guarda em cache (avisos e mar do IPMA trazem o país inteiro)
function slim(k, v) {
  if (k === 'ipmaWarn') return v.filter((w) => w.idAreaAviso === IPMA_AREA);
  if (k === 'ipmaSea') return v.map((d) => ({ forecastDate: d.forecastDate, data: d.data.filter((x) => IPMA_SEA.includes(x.globalIdLocal)) }));
  if (k === 'ipmaCity') return v.data;
  if (k === 'ens') return ensStats(v.hourly);
  return v;
}

// 51 cenários -> probabilidades e percentis por hora
function ensStats(h) {
  const group = (p) => Object.keys(h).filter((k) => k === p || k.startsWith(p + '_member'));
  const W = group('wind_speed_10m'), G = group('wind_gusts_10m'), P = group('precipitation');
  const pct = (arr, q) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(q * (arr.length - 1))))];
  const out = { time: h.time, pWind25: [], pGust50: [], pRain: [], w10: [], w50: [], w90: [], g90: [], n: W.length };
  h.time.forEach((_, i) => {
    const w = W.map((k) => h[k][i]).filter((x) => x != null).sort((a, b) => a - b);
    const g = G.map((k) => h[k][i]).filter((x) => x != null).sort((a, b) => a - b);
    const p = P.map((k) => h[k][i]).filter((x) => x != null);
    const frac = (a, f) => (a.length ? a.filter(f).length / a.length : null);
    out.pWind25.push(frac(w, (x) => x > 25));
    out.pGust50.push(frac(g, (x) => x > 50));
    out.pRain.push(frac(p, (x) => x >= 0.2));
    out.w10.push(w.length ? pct(w, 0.1) : null);
    out.w50.push(w.length ? pct(w, 0.5) : null);
    out.w90.push(w.length ? pct(w, 0.9) : null);
    out.g90.push(g.length ? pct(g, 0.9) : null);
  });
  return out;
}
