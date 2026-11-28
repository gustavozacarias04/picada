// Cálculos astronómicos (sol e lua) — baseado nas fórmulas de SunCalc (V. Agafonkin, BSD)
// e em "Astronomy Answers" (aa.quae.nl). Precisão típica: 1–3 minutos.

const PI = Math.PI, rad = PI / 180, dayMs = 864e5, J1970 = 2440588, J2000 = 2451545;
const e = rad * 23.4397; // obliquidade da eclíptica

const toDays = (ms) => ms / dayMs - 0.5 + J1970 - J2000;
const rightAscension = (l, b) => Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
const altitude = (H, phi, dec) => Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
const siderealTime = (d, lw) => rad * (280.16 + 360.9856235 * d) - lw;

function sunCoords(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  const L = M + C + rad * 102.9372 + PI;
  return { dec: declination(L, 0), ra: rightAscension(L, 0) };
}

// Lua: elementos orbitais + 12 perturbações principais (P. Schlyter), erro ~1–2'.
function moonEcliptic(d0) {
  const d = d0 + 1.5; // Schlyter usa d = JD - 2451543.5
  const sn = (x) => Math.sin(x * rad), cs = (x) => Math.cos(x * rad);
  const N = 125.1228 - 0.0529538083 * d, i = 5.1454, w = 318.0634 + 0.1643573223 * d;
  const a = 60.2666, ec = 0.0549, M = (115.3654 + 13.0649929509 * d) % 360;
  let E = M + (ec / rad) * sn(M) * (1 + ec * cs(M));
  for (let k = 0; k < 5; k++) E = E - (E - (ec / rad) * sn(E) - M) / (1 - ec * cs(E));
  const xv = a * (cs(E) - ec), yv = a * Math.sqrt(1 - ec * ec) * sn(E);
  const v = Math.atan2(yv, xv) / rad; let r = Math.hypot(xv, yv);
  const xh = r * (cs(N) * cs(v + w) - sn(N) * sn(v + w) * cs(i));
  const yh = r * (sn(N) * cs(v + w) + cs(N) * sn(v + w) * cs(i));
  const zh = r * sn(v + w) * sn(i);
  let lon = Math.atan2(yh, xh) / rad, lat = Math.atan2(zh, Math.hypot(xh, yh)) / rad;
  const Ms = 356.047 + 0.9856002585 * d, ws = 282.9404 + 4.70935e-5 * d;
  const Ls = Ms + ws, Lm = M + w + N, D = Lm - Ls, F = Lm - N;
  lon += -1.274 * sn(M - 2 * D) + 0.658 * sn(2 * D) - 0.186 * sn(Ms) - 0.059 * sn(2 * M - 2 * D)
    - 0.057 * sn(M - 2 * D + Ms) + 0.053 * sn(M + 2 * D) + 0.046 * sn(2 * D - Ms) + 0.041 * sn(M - Ms)
    - 0.035 * sn(D) - 0.031 * sn(M + Ms) - 0.015 * sn(2 * F - 2 * D) + 0.011 * sn(M - 4 * D);
  lat += -0.173 * sn(F - 2 * D) - 0.055 * sn(M - F - 2 * D) - 0.046 * sn(M + F - 2 * D)
    + 0.033 * sn(F + 2 * D) + 0.017 * sn(2 * M + F);
  r += -0.58 * cs(M - 2 * D) - 0.46 * cs(2 * D);
  return { lon: lon * rad, lat: lat * rad, dist: r * 6378.14 };
}

function moonCoords(d) {
  const m = moonEcliptic(d);
  return { ra: rightAscension(m.lon, m.lat), dec: declination(m.lon, m.lat), dist: m.dist, lon: m.lon, lat: m.lat };
}

function sunLongitude(d) {
  const M = rad * (357.5291 + 0.98560028 * d);
  const C = rad * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M));
  return M + C + rad * 102.9372 + PI;
}

const norm = (a) => { a = a % (2 * PI); if (a > PI) a -= 2 * PI; if (a <= -PI) a += 2 * PI; return a; };

/** Altitude (graus) e ângulo horário (rad, -π..π) de um astro. */
function body(ms, lat, lng, which) {
  const d = toDays(ms), lw = rad * -lng, phi = rad * lat;
  const c = which === 'moon' ? moonCoords(d) : sunCoords(d);
  const H = norm(siderealTime(d, lw) - c.ra);
  let h = altitude(H, phi, c.dec);
  if (which === 'moon') {
    // paralaxe lunar + refração aproximada
    h -= Math.asin(6378.14 / c.dist) * Math.cos(h);
  }
  return { alt: h / rad, H, dist: c.dist };
}

export function moonIllumination(ms) {
  const d = toDays(ms), m = moonEcliptic(d), ls = sunLongitude(d);
  let el = (m.lon - ls) % (2 * PI); if (el < 0) el += 2 * PI; // elongação 0..2π
  const phase = el / (2 * PI); // 0 nova, 0.25 QC, 0.5 cheia, 0.75 QM
  const cosPsi = Math.cos(m.lat) * Math.cos(m.lon - ls);
  return { fraction: (1 - cosPsi) / 2, phase, age: phase * 29.530589, dist: m.dist };
}

export function phaseName(phase) {
  const p = phase;
  if (p < 0.0339 || p >= 0.9661) return { name: 'Lua Nova', icon: '🌑' };
  if (p < 0.2161) return { name: 'Crescente', icon: '🌒' };
  if (p < 0.2839) return { name: 'Quarto Crescente', icon: '🌓' };
  if (p < 0.4661) return { name: 'Gibosa Crescente', icon: '🌔' };
  if (p < 0.5339) return { name: 'Lua Cheia', icon: '🌕' };
  if (p < 0.7161) return { name: 'Gibosa Minguante', icon: '🌖' };
  if (p < 0.7839) return { name: 'Quarto Minguante', icon: '🌗' };
  return { name: 'Minguante', icon: '🌘' };
}

/**
 * Eventos de um astro entre start e end (ms): nascimento, ocaso, trânsito superior e inferior.
 * Amostragem a cada 5 min + interpolação linear.
 */
function events(start, end, lat, lng, which) {
  const step = 5 * 60e3;
  const h0 = which === 'moon' ? 0.133 : -0.833;
  const out = { rise: [], set: [], transit: [], under: [] };
  let prev = body(start, lat, lng, which);
  for (let t = start + step; t <= end + 1; t += step) {
    const cur = body(t, lat, lng, which);
    const a = prev.alt - h0, b = cur.alt - h0;
    if (a < 0 && b >= 0) out.rise.push(t - step + step * (-a / (b - a)));
    if (a >= 0 && b < 0) out.set.push(t - step + step * (a / (a - b)));
    // trânsito superior: H passa de negativo para positivo (perto de 0)
    if (prev.H < 0 && cur.H >= 0 && Math.abs(prev.H) < 1) out.transit.push(t - step + step * (-prev.H / (cur.H - prev.H)));
    // trânsito inferior: H salta de +π para -π
    if (prev.H > 2 && cur.H < -2) {
      const p = prev.H - PI, c = cur.H + PI; // ambos perto de 0
      out.under.push(t - step + step * (-p / (c - p)));
    }
    prev = cur;
  }
  return out;
}

/** Sol e lua para um dia local [dayStart, dayStart+24h). */
export function astroDay(dayStart, lat, lng) {
  const end = dayStart + dayMs;
  const sun = events(dayStart, end, lat, lng, 'sun');
  const moon = events(dayStart, end, lat, lng, 'moon');
  const ill = moonIllumination(dayStart + dayMs / 2);
  return {
    sunrise: sun.rise[0] ?? null,
    sunset: sun.set[0] ?? null,
    solarNoon: sun.transit[0] ?? null,
    moonrise: moon.rise[0] ?? null,
    moonset: moon.set[0] ?? null,
    moonTransit: moon.transit[0] ?? null,
    moonUnder: moon.under[0] ?? null,
    moonDistance: ill.dist,
    illumination: ill.fraction,
    phase: ill.phase,
    age: ill.age,
    ...phaseName(ill.phase),
  };
}

/** Altitude do sol (graus) num instante — usado para crepúsculos. */
export const sunAltitude = (ms, lat, lng) => body(ms, lat, lng, 'sun').alt;

/** Próximas fases principais a partir de ms (procura até 35 dias). */
export function nextPhases(ms) {
  const targets = [
    { p: 0, name: 'Lua Nova', icon: '🌑' }, { p: 0.25, name: 'Quarto Crescente', icon: '🌓' },
    { p: 0.5, name: 'Lua Cheia', icon: '🌕' }, { p: 0.75, name: 'Quarto Minguante', icon: '🌗' },
  ];
  const res = [];
  const step = 3 * 3600e3;
  let prev = moonIllumination(ms).phase;
  for (let t = ms + step; t < ms + 35 * dayMs && res.length < 4; t += step) {
    const cur = moonIllumination(t).phase;
    for (const tg of targets) {
      const a = norm((prev - tg.p) * 2 * PI), b = norm((cur - tg.p) * 2 * PI);
      if (a < 0 && b >= 0 && Math.abs(a) < 1) {
        // refina por bisseção
        let lo = t - step, hi = t;
        for (let k = 0; k < 20; k++) {
          const mid = (lo + hi) / 2;
          if (norm((moonIllumination(mid).phase - tg.p) * 2 * PI) < 0) lo = mid; else hi = mid;
        }
        res.push({ ...tg, time: (lo + hi) / 2 });
      }
    }
    prev = cur;
  }
  return res;
}
