// Gráficos SVG de um dia (24 h). Todos partilham a mesma escala horizontal.
import { scoreColor } from './format.js';

export const CW = 720, L = 38, R = 10;
const H = 3600e3, MIN = 60e3;

function frame(d, VH, top, bottom, { yTicks, yFmt, dayNight = true }) {
  const span = d.de - d.ds;
  const x = (t) => L + ((Math.max(d.ds, Math.min(d.de, t)) - d.ds) / span) * (CW - L - R);
  let s = '';
  if (dayNight) {
    s += `<rect x="${L}" y="${top}" width="${CW - L - R}" height="${bottom - top}" class="c-night"/>`;
    s += `<rect x="${x(d.sunrise)}" y="${top}" width="${x(d.sunset) - x(d.sunrise)}" height="${bottom - top}" class="c-day"/>`;
    // alvorada e ocaso
    for (const t of [d.sunrise, d.sunset]) s += `<rect x="${x(t - H)}" y="${top}" width="${x(t + H) - x(t - H)}" height="${bottom - top}" class="c-golden"/>`;
  }
  for (const [v, y] of yTicks) s += `<line x1="${L}" x2="${CW - R}" y1="${y}" y2="${y}" class="c-grid"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${yFmt(v)}</text>`;
  for (let k = 0; k <= 24; k += 3) {
    const t = d.ds + k * H;
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${bottom}" class="c-vgrid"/><text x="${x(t)}" y="${VH - 4}" text-anchor="${k === 0 ? 'start' : k === 24 ? 'end' : 'middle'}">${String(k).padStart(2, '0')}h</text>`;
  }
  return { x, s };
}

function nowLine(d, x, top, bottom) {
  const now = Date.now();
  if (now < d.ds || now >= d.de) return '';
  return `<line x1="${x(now)}" x2="${x(now)}" y1="${top}" y2="${bottom}" class="c-now"/><text x="${x(now) - 4}" y="${top + 26}" text-anchor="end" class="c-now-t">agora</text>`;
}

const overlay = (VH, top, bottom) => `<line class="cross" x1="0" x2="0" y1="${top}" y2="${bottom}" visibility="hidden"/><rect class="hit" x="${L}" y="${top}" width="${CW - L - R}" height="${bottom - top}" fill="transparent"/>`;

const path = (pts) => pts.map(([px, py], k) => `${k ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
const band = (lo, hi) => path(lo) + 'L' + hi.slice().reverse().map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L') + 'Z';

/** Maré + períodos solunares + nota por hora. */
export function tideChart(d, tide, sel, tm, n1) {
  const VH = 276, T0 = 6, PT = 46, PB = 212, HS = 222, HE = 252;
  const pts = tide.pts.filter(([t]) => t >= d.ds - 15 * MIN && t <= d.de + 15 * MIN);
  const maxH = Math.max(4, Math.ceil(Math.max(...pts.map((p) => p[1])) + 0.3));
  const y = (h) => PT + ((maxH - h) / maxH) * (PB - PT);
  const ticks = []; for (let h = 0; h <= maxH; h++) ticks.push([h, y(h)]);
  const { x, s: base } = frame(d, VH, T0, PB, { yTicks: ticks, yFmt: (v) => v + ' m' });
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Maré, períodos solunares e nota por hora">
    <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3aa8e0" stop-opacity=".7"/><stop offset="1" stop-color="#3aa8e0" stop-opacity=".04"/></linearGradient></defs>${base}`;
  for (const p of d.periods) {
    const cls = p.kind === 'major' ? (p.boost ? 'c-boost' : 'c-major') : 'c-minor';
    const x0 = x(p.start), w = Math.max(0, x(p.end) - x0);
    s += `<rect x="${x0}" y="${T0}" width="${w}" height="16" rx="4" class="${cls}"><title>${p.label}: ${tm(p.start)}–${tm(p.end)}</title></rect>`;
    if (w > 40) s += `<text x="${x0 + w / 2}" y="${T0 + 12}" text-anchor="middle" class="c-ptxt">${p.kind === 'major' ? 'maior' : 'menor'}</text>`;
    s += `<rect x="${x0}" y="${T0 + 16}" width="${w}" height="${PB - T0 - 16}" class="${cls}" opacity=".13"/>`;
  }
  const tp = pts.map(([t, h]) => [x(t), y(h)]);
  if (tp.length) {
    s += `<path d="${path(tp)}L${tp.at(-1)[0]},${PB}L${tp[0][0]},${PB}Z" fill="url(#tg)"/><path d="${path(tp)}" class="c-tide"/>`;
  }
  for (const e of d.ext) {
    const ex = x(e.time), ty = e.type === 'HW' ? y(e.h) - 10 : y(e.h) + 19;
    const anc = ex < L + 44 ? 'start' : ex > CW - R - 44 ? 'end' : 'middle';
    s += `<circle cx="${ex}" cy="${y(e.h)}" r="4.5" class="${e.type === 'HW' ? 'c-hw' : 'c-lw'}"/><text x="${ex}" y="${ty}" text-anchor="${anc}" class="c-ext">${tm(e.time)} · ${n1(e.h)} m</text>`;
  }
  s += nowLine(d, x, T0, HE);
  for (const h of d.hours) {
    const w = x(h.t + H) - x(h.t);
    s += `<rect class="hcell ${h.t === sel ? 'on' : ''}" data-t="${h.t}" x="${x(h.t) + 1}" y="${HS}" width="${w - 2}" height="${HE - HS}" rx="4" fill="${scoreColor(h.score)}" fill-opacity="${0.3 + 0.7 * h.score / 100}"><title>${tm(h.t)} · nota ${h.score}</title></rect>`;
  }
  return s + overlay(VH, T0, PB) + '</svg>';
}

/** Vento: mediana, intervalo entre modelos, intervalo do ensemble, rajadas e chuva. */
export function windChart(d, sel) {
  const VH = 262, T0 = 8, PB = 178, RT = 188, RB = 238;
  const hs = d.hours;
  const maxV = Math.max(30, ...hs.map((h) => Math.max(h.c.windHi ?? 0, h.c.gust ?? 0, h.c.ensHi ?? 0))) * 1.08;
  const y = (v) => PB - (v / maxV) * (PB - T0);
  const step = maxV > 60 ? 20 : 10;
  const ticks = []; for (let v = 0; v <= maxV; v += step) ticks.push([v, y(v)]);
  const { x, s: base } = frame(d, VH, T0, PB, { yTicks: ticks, yFmt: (v) => v });
  const cx = (h) => x(h.t + 30 * MIN);
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Vento e chuva por hora">${base}`;
  for (const [v, txt] of [[20, 'moderado'], [30, 'forte']]) if (v < maxV) s += `<line x1="${L}" x2="${CW - R}" y1="${y(v)}" y2="${y(v)}" class="c-thr"/><text x="${CW - R - 4}" y="${y(v) - 4}" text-anchor="end" class="c-thr-t">${txt}</text>`;
  s += `<path d="${band(hs.map((h) => [cx(h), y(h.c.windLo)]), hs.map((h) => [cx(h), y(h.c.windHi)]))}" class="c-band-models"/>`;
  const he = hs.filter((h) => h.c.ensLo != null);
  if (he.length > 1) s += `<path d="${band(he.map((h) => [cx(h), y(h.c.ensLo)]), he.map((h) => [cx(h), y(h.c.ensHi)]))}" class="c-band-ens"/>`;
  s += `<path d="${path(hs.filter((h) => h.c.gust != null).map((h) => [cx(h), y(h.c.gust)]))}" class="c-gust"/>`;
  s += `<path d="${path(hs.map((h) => [cx(h), y(h.c.wind)]))}" class="c-wind"/>`;
  // chuva (probabilidade)
  s += `<text x="${L - 6}" y="${RT + 10}" text-anchor="end">%</text><line x1="${L}" x2="${CW - R}" y1="${RB}" y2="${RB}" class="c-grid"/>`;
  for (const h of hs) {
    const w = x(h.t + H) - x(h.t), bh = ((h.c.rain ?? 0) / 100) * (RB - RT);
    s += `<rect x="${x(h.t) + 2}" y="${RB - bh}" width="${w - 4}" height="${bh}" rx="2" class="c-rain ${h.t === sel ? 'on' : ''}"/>`;
  }
  s += nowLine(d, x, T0, RB);
  return s + overlay(VH, T0, RB) + '</svg>';
}

/** Ondulação: consenso + intervalo entre modelos + previsão oficial do IPMA. */
export function waveChart(d, sel, ipmaSea) {
  const VH = 220, T0 = 8, PB = 196;
  const hs = d.hours.filter((h) => h.c.hs != null);
  const maxV = Math.max(2, ...hs.map((h) => h.c.hsHi ?? 0), ipmaSea?.hsMax ?? 0) * 1.12;
  const y = (v) => PB - (v / maxV) * (PB - T0);
  const ticks = []; for (let v = 0; v <= maxV; v += maxV > 4 ? 1 : 0.5) ticks.push([v, y(v)]);
  const { x, s: base } = frame(d, VH, T0, PB, { yTicks: ticks, yFmt: (v) => v.toLocaleString('pt-PT') + ' m' });
  const cx = (h) => x(h.t + 30 * MIN);
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Ondulação por hora">${base}`;
  if (ipmaSea) s += `<rect x="${L}" y="${y(ipmaSea.hsMax)}" width="${CW - L - R}" height="${Math.max(2, y(ipmaSea.hsMin) - y(ipmaSea.hsMax))}" class="c-ipma"/><text x="${L + 6}" y="${y(ipmaSea.hsMax) - 5}" class="c-ipma-t">IPMA ${ipmaSea.hsMin.toLocaleString('pt-PT')}–${ipmaSea.hsMax.toLocaleString('pt-PT')} m</text>`;
  if (hs.length > 1) {
    s += `<path d="${band(hs.map((h) => [cx(h), y(h.c.hsLo)]), hs.map((h) => [cx(h), y(h.c.hsHi)]))}" class="c-band-models"/>`;
    s += `<path d="${path(hs.map((h) => [cx(h), y(h.c.hs)]))}" class="c-wave"/>`;
    for (const h of hs) if (h.h % 6 === 3 && h.c.tp) s += `<text x="${cx(h)}" y="${y(h.c.hs) - 8}" text-anchor="middle" class="c-small">${Math.round(h.c.tp)}s</text>`;
  }
  if (sel) { const h = hs.find((q) => q.t === sel); if (h) s += `<circle cx="${cx(h)}" cy="${y(h.c.hs)}" r="4.5" class="c-sel"/>`; }
  s += nowLine(d, x, T0, PB);
  return s + overlay(VH, T0, PB) + '</svg>';
}

/** Barras dos 10 dias (para o destaque). */
export function daysBars(days, selIdx, bestIdx, fmtWd) {
  const W = 420, VH = 150, top = 24, bot = 116, gap = 8;
  const bw = (W - gap * (days.length - 1)) / days.length;
  let s = `<svg class="bars" viewBox="0 0 ${W} ${VH}" role="img" aria-label="Nota dos próximos dias">`;
  days.forEach((d, i) => {
    const x0 = i * (bw + gap), h = Math.max(4, (d.score / 100) * (bot - top));
    s += `<g class="bar-g ${i === selIdx ? 'on' : ''}" data-i="${i}" tabindex="0" role="button" aria-label="${fmtWd(d, i)}: nota ${d.score}">
      <rect x="${x0}" y="${top - 18}" width="${bw}" height="${VH - top + 18}" fill="transparent"/>
      <rect x="${x0}" y="${bot - h}" width="${bw}" height="${h}" rx="5" fill="${scoreColor(d.score)}" fill-opacity="${i === selIdx ? 1 : 0.75}"/>
      <text x="${x0 + bw / 2}" y="${bot - h - 6}" text-anchor="middle" class="b-val">${d.score}</text>
      <text x="${x0 + bw / 2}" y="${bot + 16}" text-anchor="middle" class="b-wd">${fmtWd(d, i)}</text>
      <text x="${x0 + bw / 2}" y="${bot + 31}" text-anchor="middle" class="b-dm">${new Date(d.ds + 12 * H).getUTCDate()}</text>
      ${i === bestIdx ? `<text x="${x0 + bw / 2}" y="${VH - 2}" text-anchor="middle" class="b-best">★</text>` : ''}
      ${d.danger ? `<text x="${x0 + bw / 2}" y="${bot - 6}" text-anchor="middle" class="b-warn">!</text>` : ''}
    </g>`;
  });
  return s + '</svg>';
}
