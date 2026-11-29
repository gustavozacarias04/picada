// Processamento das marés (nível do mar do modelo -> curva do porto).
const H = 3600e3;

/** Converte a série do modelo numa curva de maré do porto (ms, metros acima do ZH). */
export function buildTide(marine, cal) {
  const t = marine.minutely_15.time, v = marine.minutely_15.sea_level_height_msl;
  const pts = [];
  for (let i = 0; i < t.length; i++) {
    if (v[i] == null) continue;
    pts.push([t[i] * 1000 + cal.shiftMin * 60e3, (cal.scale ?? 1) * v[i] + cal.offset]);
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
    const off = den === 0 ? 0 : (a - c) / (2 * den);
    const step = pts[i + 1][0] - pts[i][0];
    const h = b - ((a - c) * off) / 4;
    const last = ext[ext.length - 1];
    if (last && last.type === (hi ? 'HW' : 'LW')) continue;
    const extra = ((hi ? cal.hwExtra : cal.lwExtra) ?? 0) * 60e3;
    ext.push({ time: pts[i][0] + off * step + extra, h, type: hi ? 'HW' : 'LW' });
  }
  // atraso extra que depende da amplitude (rias e estuários): min por metro acima/abaixo de 2,5 m
  // de amplitude no modelo (antes da escala), medida contra o extremo anterior
  if (cal.hwSlope || cal.lwSlope) {
    const sc = cal.scale ?? 1;
    const amp = ext.map((e, i) => { const o = ext[i - 1] ?? ext[i + 1]; return o ? Math.abs(e.h - o.h) / sc : 2.5; });
    ext.forEach((e, i) => { e.time += ((e.type === 'HW' ? cal.hwSlope : cal.lwSlope) || 0) * (amp[i] - 2.5) * 60e3; });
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

/** Coeficiente estimado pela amplitude média do dia (escala ~20–120). */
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
