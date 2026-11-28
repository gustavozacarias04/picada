// Obtenção de dados (Open-Meteo, CC BY 4.0) e processamento das marés.
import { TZ, DAYS } from './config.js';

const H = 3600e3;

export async function fetchAll(spot) {
  const w = new URL('https://api.open-meteo.com/v1/forecast');
  w.search = new URLSearchParams({
    latitude: spot.lat, longitude: spot.lng, timezone: TZ, timeformat: 'unixtime',
    past_days: 1, forecast_days: DAYS + 1, wind_speed_unit: 'kmh',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,wind_gusts_10m_max,uv_index_max',
  });
  const m = new URL('https://marine-api.open-meteo.com/v1/marine');
  m.search = new URLSearchParams({
    latitude: spot.marine.lat, longitude: spot.marine.lng, timezone: TZ, timeformat: 'unixtime',
    past_days: 1, forecast_days: DAYS + 1,
    hourly: 'wave_height,wave_direction,wave_period,swell_wave_height,swell_wave_period,sea_surface_temperature',
    minutely_15: 'sea_level_height_msl',
  });
  const [wr, mr] = await Promise.all([fetch(w), fetch(m)]);
  if (!wr.ok) throw new Error('Tempo: HTTP ' + wr.status);
  if (!mr.ok) throw new Error('Mar: HTTP ' + mr.status);
  return { weather: await wr.json(), marine: await mr.json(), fetchedAt: Date.now() };
}

/** Converte a série do modelo numa curva de maré do porto (ms, metros acima do ZH). */
export function buildTide(marine, cal) {
  const t = marine.minutely_15.time, v = marine.minutely_15.sea_level_height_msl;
  const pts = [];
  for (let i = 0; i < t.length; i++) {
    if (v[i] == null) continue;
    pts.push([t[i] * 1000 + cal.shiftMin * 60e3, v[i] + cal.offset]);
  }
  // a última hora e meia do modelo "achata" (artefacto do fim da previsão): descartar
  pts.splice(Math.max(2, pts.length - 6));
  // extremos com interpolação parabólica
  const ext = [];
  for (let i = 4; i < pts.length - 4; i++) { // exige 1 h de dados de cada lado
    const a = pts[i - 1][1], b = pts[i][1], c = pts[i + 1][1];
    const hi = b > a && b >= c, lo = b < a && b <= c;
    if (!hi && !lo) continue;
    const den = a - 2 * b + c;
    const off = den === 0 ? 0 : (a - c) / (2 * den); // em passos
    const step = pts[i + 1][0] - pts[i][0];
    const h = b - ((a - c) * off) / 4;
    const last = ext[ext.length - 1];
    if (last && last.type === (hi ? 'HW' : 'LW')) continue; // ignora planaltos duplicados
    ext.push({ time: pts[i][0] + off * step, h, type: hi ? 'HW' : 'LW' });
  }
  const start = pts[0]?.[0] ?? 0, end = pts[pts.length - 1]?.[0] ?? 0;
  const at = (ms) => {
    if (ms <= start) return pts[0][1];
    if (ms >= end) return pts[pts.length - 1][1];
    const step = pts[1][0] - pts[0][0];
    const i = Math.floor((ms - start) / step), f = (ms - pts[i][0]) / step;
    return pts[i][1] * (1 - f) + pts[i + 1][1] * f;
  };
  const rate = (ms) => (at(ms + 0.25 * H) - at(ms - 0.25 * H)) / 0.5; // m/h
  return { pts, ext, at, rate, start, end };
}

/** Coeficiente estimado a partir da amplitude média do dia (escala ~20–120, como o coeficiente francês). */
export function coefficient(ext, dayStart, dayEnd) {
  const inDay = ext.filter((e) => e.time >= dayStart - 3 * H && e.time < dayEnd + 3 * H);
  const ranges = [];
  for (let i = 1; i < inDay.length; i++) {
    const mid = (inDay[i].time + inDay[i - 1].time) / 2;
    if (mid >= dayStart && mid < dayEnd) ranges.push(Math.abs(inDay[i].h - inDay[i - 1].h));
  }
  if (!ranges.length) return null;
  const r = ranges.reduce((s, x) => s + x, 0) / ranges.length;
  return { range: r, coef: Math.max(20, Math.min(120, Math.round(r * 33))) };
}

/** Indexa séries horárias por timestamp (ms). */
export function hourlyIndex(block) {
  const map = new Map();
  block.time.forEach((t, i) => {
    const row = {};
    for (const k of Object.keys(block)) if (k !== 'time') row[k] = block[k][i];
    map.set(t * 1000, row);
  });
  return map;
}
