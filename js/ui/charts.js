// Gráficos SVG de um dia (24 h). Todos partilham a mesma escala horizontal.
// Fundo simples: só a noite fica mais escura; o resto são faixas com uma função cada.
import { scoreColor } from './format.js';

export const CW = 720, L = 44, R = 10;
const H = 3600e3, MIN = 60e3;

function frame(d, VH, top, bottom, { yTicks = [], yFmt = String, axisTop = bottom } = {}) {
  const span = d.de - d.ds;
  const x = (t) => L + ((Math.max(d.ds, Math.min(d.de, t)) - d.ds) / span) * (CW - L - R);
  let s = '';
  // noite: antes do nascer e depois do pôr do sol
  if (d.sunrise > d.ds) s += `<rect x="${L}" y="${top}" width="${x(d.sunrise) - L}" height="${bottom - top}" class="c-night"/>`;
  if (d.sunset < d.de) s += `<rect x="${x(d.sunset)}" y="${top}" width="${CW - R - x(d.sunset)}" height="${bottom - top}" class="c-night"/>`;
  for (let k = 0; k <= 24; k += 3) {
    const t = d.ds + k * H;
    s += `<line x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${bottom}" class="c-vgrid"/><text x="${x(t)}" y="${VH - 4}" text-anchor="${k === 0 ? 'start' : k === 24 ? 'end' : 'middle'}">${String(k).padStart(2, '0')}h</text>`;
  }
  for (const [v, y] of yTicks) s += `<line x1="${L}" x2="${CW - R}" y1="${y}" y2="${y}" class="c-grid"/><text x="${L - 7}" y="${y + 4}" text-anchor="end">${yFmt(v)}</text>`;
  s += `<line x1="${L}" x2="${CW - R}" y1="${axisTop}" y2="${axisTop}" class="c-axis"/>`;
  return { x, s };
}

function nowLine(d, x, top, bottom, labelY) {
  const now = Date.now();
  if (now < d.ds || now >= d.de) return '';
  const nx = x(now), right = nx < L + 50;
  return `<line x1="${nx}" x2="${nx}" y1="${top}" y2="${bottom}" class="c-now"/><text x="${right ? nx + 5 : nx - 5}" y="${labelY}" text-anchor="${right ? 'start' : 'end'}" class="c-now-t">agora</text>`;
}

// coluna da hora escolhida (liga a curva às barras)
const selCol = (d, x, sel, top, bottom) => {
  if (!sel || sel < d.ds || sel >= d.de) return '';
  return `<rect x="${x(sel)}" y="${top}" width="${x(sel + H) - x(sel)}" height="${bottom - top}" class="c-selcol"/>`;
};

const overlay = (top, bottom) => `<line class="cross" x1="0" x2="0" y1="${top}" y2="${bottom}" visibility="hidden"/><rect class="hit" x="${L}" y="${top}" width="${CW - L - R}" height="${bottom - top}" fill="transparent"/>`;

const path = (pts) => pts.map(([px, py], k) => `${k ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`).join('');
const band = (lo, hi) => path(lo) + 'L' + hi.slice().reverse().map(([a, b]) => `${a.toFixed(1)},${b.toFixed(1)}`).join('L') + 'Z';
// etiqueta "pílula" numa faixa, com texto só se couber
const pill = (x0, x1, y, h, cls, txt, title) => {
  const w = Math.max(3, x1 - x0);
  return `<g class="${cls}"><rect x="${x0}" y="${y}" width="${w}" height="${h}" rx="${h / 2}"><title>${title}</title></rect>${txt && w > txt.length * 6.4 + 12 ? `<text x="${x0 + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle">${txt}</text>` : ''}</g>`;
};

/** O dia num só gráfico: melhores horas, lua a favor, maré e nota de cada hora. */
export function tideChart(d, tide, sel, tm, n1) {
  const VH = 312;
  const B0 = 4, B1 = 22;      // faixa "melhores horas"
  const M0 = 27, M1 = 41;     // faixa "lua a favor"
  const PT = 62, PB = 196;    // maré
  const ST = 214, SB = 282;   // nota de cada hora (barras)
  const pts = tide.pts.filter(([t]) => t >= d.ds - 15 * MIN && t <= d.de + 15 * MIN);
  const maxH = Math.max(4, Math.ceil(Math.max(...pts.map((p) => p[1])) + 0.3));
  const y = (h) => PT + ((maxH - h) / maxH) * (PB - PT);
  const ticks = []; for (let h = 0; h <= maxH; h += maxH > 4 ? 2 : 1) ticks.push([h, y(h)]);
  const { x, s: base } = frame(d, VH, PT - 10, SB, { yTicks: ticks, yFmt: (v) => v + ' m', axisTop: SB });
  let s = `<svg class="chart chart-day" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="O dia hora a hora: melhores horas, lua, maré e nota">
    <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4cc0f0" stop-opacity=".45"/><stop offset="1" stop-color="#4cc0f0" stop-opacity="0"/></linearGradient></defs>${base}`;
  // melhores horas: faixa verde suave a atravessar tudo + pílula em cima
  d.best.forEach((b, k) => {
    s += `<rect x="${x(b.t)}" y="${B1 + 2}" width="${x(b.t + 2 * H) - x(b.t)}" height="${SB - B1 - 2}" class="c-best"/>`;
    s += pill(x(b.t), x(b.t + 2 * H), B0, B1 - B0, 'c-bestp', k === 0 ? 'melhor' : '2.ª', `Melhores horas: ${tm(b.t)}–${tm(b.t + 2 * H)}`);
  });
  // lua a favor (períodos solunares)
  for (const p of d.periods) s += pill(x(p.start), x(p.end), M0, M1 - M0, p.kind === 'major' ? 'c-moon' : 'c-moon2', p.kind === 'major' ? 'lua' : '', `${p.label}: ${tm(p.start)}–${tm(p.end)}`);
  s += `<text x="${L - 7}" y="${B1 - 5}" text-anchor="end" class="c-lane">melhor</text><text x="${L - 7}" y="${M1 - 3}" text-anchor="end" class="c-lane">lua</text>`;
  s += selCol(d, x, sel, PT - 10, SB);
  // maré
  const tp = pts.map(([t, h]) => [x(t), y(h)]);
  if (tp.length) s += `<path d="${path(tp)}L${tp.at(-1)[0]},${PB}L${tp[0][0]},${PB}Z" fill="url(#tg)"/><path d="${path(tp)}" class="c-tide"/>`;
  for (const e of d.ext) {
    const ex = x(e.time), hw = e.type === 'HW', ty = hw ? y(e.h) - 11 : y(e.h) + 20;
    const anc = ex < L + 48 ? 'start' : ex > CW - R - 48 ? 'end' : 'middle';
    s += `<circle cx="${ex}" cy="${y(e.h)}" r="4.5" class="${hw ? 'c-hw' : 'c-lw'}"/><text x="${ex}" y="${ty}" text-anchor="${anc}" class="c-ext">${hw ? '▲' : '▼'} ${tm(e.time)} · ${n1(e.h)} m</text>`;
  }
  // nascer e pôr do sol, discretos no topo da zona da maré
  if (d.sunrise > d.ds) s += `<text x="${x(d.sunrise) + 4}" y="${PT - 14 + 12}" class="c-sun">☀ ${tm(d.sunrise)}</text>`;
  if (d.sunset < d.de) s += `<text x="${x(d.sunset) - 4}" y="${PT - 14 + 12}" text-anchor="end" class="c-sun">${tm(d.sunset)} ☾</text>`;
  // nota de cada hora
  s += `<text x="${L - 7}" y="${ST + 10}" text-anchor="end" class="c-lane">nota</text><line x1="${L}" x2="${CW - R}" y1="${ST + (SB - ST) / 2}" y2="${ST + (SB - ST) / 2}" class="c-grid"/>`;
  for (const h of d.hours) {
    const w = x(h.t + H) - x(h.t), bh = Math.max(3, (h.score / 100) * (SB - ST)), on = h.t === sel;
    s += `<rect class="hcell ${on ? 'on' : ''}" data-t="${h.t}" x="${x(h.t) + 1.5}" y="${SB - bh}" width="${w - 3}" height="${bh}" rx="3" fill="${scoreColor(h.score)}"><title>${tm(h.t)} · nota ${h.score}</title></rect>`;
    if (on) s += `<text x="${x(h.t) + w / 2}" y="${SB - bh - 5}" text-anchor="middle" class="c-selv">${h.score}</text>`;
  }
  s += nowLine(d, x, PT - 10, SB, PT + 2);
  return s + overlay(PT - 10, SB) + '</svg>';
}

/** Vento: mediana, intervalo entre modelos, intervalo do ensemble, rajadas e chuva. */
export function windChart(d, sel) {
  const VH = 268, T0 = 10, PB = 182, RT = 196, RB = 246;
  const hs = d.hours;
  const maxV = Math.max(30, ...hs.map((h) => Math.max(h.c.windHi ?? 0, h.c.gust ?? 0, h.c.ensHi ?? 0))) * 1.08;
  const y = (v) => PB - (v / maxV) * (PB - T0);
  const step = maxV > 60 ? 20 : 10;
  const ticks = []; for (let v = 0; v <= maxV; v += step) ticks.push([v, y(v)]);
  const { x, s: base } = frame(d, VH, T0, RB, { yTicks: ticks, yFmt: (v) => v, axisTop: RB });
  const cx = (h) => x(h.t + 30 * MIN);
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Vento e chuva por hora">${base}`;
  s += selCol(d, x, sel, T0, RB);
  // zonas: até 20 bom, 20–30 moderado, acima de 30 forte
  if (30 < maxV) s += `<rect x="${L}" y="${T0}" width="${CW - L - R}" height="${y(30) - T0}" class="c-zone-bad"/>`;
  for (const [v, txt] of [[20, 'moderado'], [30, 'forte']]) if (v < maxV) s += `<line x1="${L}" x2="${CW - R}" y1="${y(v)}" y2="${y(v)}" class="c-thr"/><text x="${CW - R - 4}" y="${y(v) - 5}" text-anchor="end" class="c-thr-t">${txt}</text>`;
  s += `<path d="${band(hs.map((h) => [cx(h), y(h.c.windLo)]), hs.map((h) => [cx(h), y(h.c.windHi)]))}" class="c-band-models"/>`;
  const he = hs.filter((h) => h.c.ensLo != null);
  if (he.length > 1) s += `<path d="${band(he.map((h) => [cx(h), y(h.c.ensLo)]), he.map((h) => [cx(h), y(h.c.ensHi)]))}" class="c-band-ens"/>`;
  s += `<path d="${path(hs.filter((h) => h.c.gust != null).map((h) => [cx(h), y(h.c.gust)]))}" class="c-gust"/>`;
  s += `<path d="${path(hs.map((h) => [cx(h), y(h.c.wind)]))}" class="c-wind"/>`;
  { const h = hs.find((q) => q.t === sel); if (h) s += `<circle cx="${cx(h)}" cy="${y(h.c.wind)}" r="4.5" class="c-sel"/>`; }
  // chuva (probabilidade)
  s += `<text x="${L - 7}" y="${RT + 10}" text-anchor="end" class="c-lane">chuva</text>`;
  for (const h of hs) {
    const w = x(h.t + H) - x(h.t), bh = Math.max(((h.c.rain ?? 0) / 100) * (RB - RT), 0);
    if (bh > 0.5) s += `<rect x="${x(h.t) + 2}" y="${RB - bh}" width="${w - 4}" height="${bh}" rx="2" class="c-rain ${h.t === sel ? 'on' : ''}"/>`;
  }
  s += nowLine(d, x, T0, RB, T0 + 12);
  return s + overlay(T0, RB) + '</svg>';
}

/** Ondulação: consenso + intervalo entre modelos + previsão oficial do IPMA. */
export function waveChart(d, sel, ipmaSea) {
  const VH = 232, T0 = 10, PB = 206;
  const hs = d.hours.filter((h) => h.c.hs != null);
  const maxV = Math.max(2, ...hs.map((h) => h.c.hsHi ?? 0), ipmaSea?.hsMax ?? 0) * 1.12;
  const y = (v) => PB - (v / maxV) * (PB - T0);
  const ticks = []; for (let v = 0; v <= maxV; v += maxV > 4 ? 1 : 0.5) ticks.push([v, y(v)]);
  const { x, s: base } = frame(d, VH, T0, PB, { yTicks: ticks, yFmt: (v) => v.toLocaleString('pt-PT') + ' m', axisTop: PB });
  const cx = (h) => x(h.t + 30 * MIN);
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Ondulação por hora">
    <defs><linearGradient id="wg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4cc0f0" stop-opacity=".35"/><stop offset="1" stop-color="#4cc0f0" stop-opacity="0"/></linearGradient></defs>${base}`;
  s += selCol(d, x, sel, T0, PB);
  if (ipmaSea) s += `<rect x="${L}" y="${y(ipmaSea.hsMax)}" width="${CW - L - R}" height="${Math.max(2, y(ipmaSea.hsMin) - y(ipmaSea.hsMax))}" class="c-ipma"/><text x="${L + 6}" y="${y(ipmaSea.hsMax) - 5}" class="c-ipma-t">IPMA ${ipmaSea.hsMin.toLocaleString('pt-PT')}–${ipmaSea.hsMax.toLocaleString('pt-PT')} m</text>`;
  if (hs.length > 1) {
    const line = hs.map((h) => [cx(h), y(h.c.hs)]);
    s += `<path d="${path(line)}L${line.at(-1)[0]},${PB}L${line[0][0]},${PB}Z" fill="url(#wg)"/>`;
    s += `<path d="${band(hs.map((h) => [cx(h), y(h.c.hsLo)]), hs.map((h) => [cx(h), y(h.c.hsHi)]))}" class="c-band-models"/>`;
    s += `<path d="${path(line)}" class="c-wave"/>`;
    for (const h of hs) if (h.h % 6 === 3 && h.c.tp) s += `<text x="${cx(h)}" y="${y(h.c.hs) - 9}" text-anchor="middle" class="c-small">${Math.round(h.c.tp)} s</text>`;
  }
  if (sel) { const h = hs.find((q) => q.t === sel); if (h) s += `<circle cx="${cx(h)}" cy="${y(h.c.hs)}" r="4.5" class="c-sel"/>`; }
  s += nowLine(d, x, T0, PB, T0 + 12);
  return s + overlay(T0, PB) + '</svg>';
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
