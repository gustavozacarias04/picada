// Modelo de pontuação da pesca (0–100).
// Atividade do peixe = solunar + movimento da maré + luz (alvorada/ocaso) + tendência da pressão.
// Condições = vento, rajadas, ondulação e chuva (multiplicam a atividade: mau tempo baixa a nota).

const H = 3600e3, MIN = 60e3;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (x, x0, x1, y0, y1) => y0 + (y1 - y0) * clamp((x - x0) / (x1 - x0));

/** Lista de períodos solunares a partir de dias astronómicos (inclui dias vizinhos). */
export function solunarPeriods(astroDays) {
  const p = [];
  for (const a of astroDays) {
    if (a.moonTransit) p.push({ kind: 'major', label: 'Trânsito lunar (lua por cima)', c: a.moonTransit, half: 60 * MIN });
    if (a.moonUnder) p.push({ kind: 'major', label: 'Trânsito oposto (lua por baixo)', c: a.moonUnder, half: 60 * MIN });
    if (a.moonrise) p.push({ kind: 'minor', label: 'Nascer da lua', c: a.moonrise, half: 30 * MIN });
    if (a.moonset) p.push({ kind: 'minor', label: 'Ocaso da lua', c: a.moonset, half: 30 * MIN });
  }
  return p.map((x) => ({ ...x, start: x.c - x.half, end: x.c + x.half })).sort((a, b) => a.c - b.c);
}

export function solunarFactor(t, periods) {
  let f = 0.15;
  for (const p of periods) {
    const d = Math.abs(t - p.c);
    if (p.kind === 'major') f = Math.max(f, d <= p.half ? 1 : lerp(d, p.half, p.half + 45 * MIN, 0.7, 0.15));
    else f = Math.max(f, d <= p.half ? 0.7 : lerp(d, p.half, p.half + 30 * MIN, 0.5, 0.15));
  }
  return f;
}

export function lightFactor(t, sunrise, sunset, mode) {
  const near = (x) => x && Math.abs(t - x) <= 60 * MIN;
  if (near(sunrise) || near(sunset)) return 1;
  const day = sunrise && sunset && t > sunrise && t < sunset;
  if (mode === 'barco') return day ? 0.7 : 0.35;
  return day ? 0.5 : 0.7; // de costa, a noite costuma render mais que o pino do dia
}

export function tideFactor(t, tide) {
  const r = tide.rate(t);
  const flow = clamp(Math.abs(r) / 0.6);
  const rising = r > 0;
  const nextHW = tide.ext.find((e) => e.type === 'HW' && Math.abs(e.time - t) <= 90 * MIN);
  const f = 0.2 + 0.6 * flow * (rising ? 1 : 0.85) + (nextHW ? 0.15 : 0);
  return { f: clamp(f), rate: r, rising };
}

export function pressureFactor(dp3) {
  if (dp3 == null) return 0.85;
  if (dp3 <= -2.5) return 0.6; // frente a entrar depressa
  if (dp3 <= -0.5) return 1; // a descer devagar: peixe ativo
  if (dp3 < 0.5) return 0.85; // estável
  if (dp3 < 2) return 0.75;
  return 0.6; // a subir depressa (pós-frente)
}

export function conditions(w, mode) {
  const wind = w.wind ?? 0, gust = w.gust ?? wind, hs = w.hs ?? 0, pr = w.rain ?? 0;
  let windF, waveF, gustF;
  if (mode === 'barco') {
    windF = wind <= 10 ? 1 : wind <= 18 ? lerp(wind, 10, 18, 1, 0.85) : wind <= 25 ? lerp(wind, 18, 25, 0.85, 0.55) : wind <= 32 ? lerp(wind, 25, 32, 0.55, 0.25) : 0.05;
    waveF = hs <= 0.8 ? 1 : hs <= 1.3 ? lerp(hs, 0.8, 1.3, 1, 0.85) : hs <= 1.8 ? lerp(hs, 1.3, 1.8, 0.85, 0.55) : hs <= 2.5 ? lerp(hs, 1.8, 2.5, 0.55, 0.25) : 0.05;
    gustF = gust > 40 ? 0.6 : 1;
  } else {
    windF = wind <= 12 ? 1 : wind <= 20 ? lerp(wind, 12, 20, 1, 0.9) : wind <= 28 ? lerp(wind, 20, 28, 0.9, 0.7) : wind <= 38 ? lerp(wind, 28, 38, 0.7, 0.4) : 0.15;
    if (mode === 'estuario') waveF = hs <= 2.5 ? 1 : 0.85;
    else waveF = hs < 0.3 ? 0.8 : hs <= 1.5 ? 1 : hs <= 2.2 ? lerp(hs, 1.5, 2.2, 1, 0.75) : hs <= 3 ? lerp(hs, 2.2, 3, 0.75, 0.45) : 0.15;
    gustF = gust > 55 ? 0.6 : 1;
  }
  const rainF = pr <= 30 ? 1 : pr <= 60 ? 0.85 : 0.7;
  return { f: windF * waveF * gustF * rainF, windF, waveF, gustF, rainF };
}

/** Proximidade da lua nova/cheia (1 até ±1,5 dias, 0.25 nos quartos). */
export function moonFactor(phase) {
  const x = Math.min(phase, Math.abs(phase - 0.5), 1 - phase); // 0..0.25 do ciclo
  return x <= 0.05 ? 1 : 1 - ((x - 0.05) / 0.2) * 0.75;
}

export function label(score) {
  if (score >= 80) return { txt: 'Excelente', cls: 's-exc' };
  if (score >= 65) return { txt: 'Bom', cls: 's-good' };
  if (score >= 50) return { txt: 'Razoável', cls: 's-ok' };
  if (score >= 35) return { txt: 'Fraco', cls: 's-low' };
  return { txt: 'Mau', cls: 's-bad' };
}
