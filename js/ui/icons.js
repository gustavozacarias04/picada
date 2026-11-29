// Ícones SVG desenhados à mão (traço 1.8, herdam a cor do texto).
const s = (body, vb = 24) => (cls = '') => `<svg class="ic ${cls}" viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const I = {
  wind: s('<path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h16a3 3 0 1 1-3 3"/><path d="M3 16h7"/>'),
  wave: s('<path d="M2 9c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/><path d="M2 15c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>'),
  drop: s('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  thermo: s('<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>'),
  gauge: s('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>'),
  sunrise: s('<path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v4M5.6 10.6l1.4 1.4M18.4 10.6 17 12"/>'),
  sunset: s('<path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 10V6M10 8l2 2 2-2"/>'),
  fish: s('<path d="M3 12c3-5 10-7 15-3l3-3v12l-3-3c-5 4-12 2-15-3z"/><circle cx="8" cy="11" r=".9" fill="currentColor"/>'),
  alert: s('<path d="M12 4 2.8 19h18.4L12 4z"/><path d="M12 10v4M12 17h.01"/>'),
  tide: s('<path d="M3 15c3 0 3-6 6-6s3 6 6 6 3-6 6-6"/><path d="M3 20h18"/>'),
  clock: s('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  layers: s('<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>'),
  shield: s('<path d="M12 3 4.5 6v6c0 4.5 3.2 7.7 7.5 9 4.3-1.3 7.5-4.5 7.5-9V6L12 3z"/><path d="m9 12 2 2 4-4"/>'),
  refresh: s('<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>'),
  left: s('<path d="m15 6-6 6 6 6"/>'),
  right: s('<path d="m9 6 6 6-6 6"/>'),
  pin: s('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  sun: s('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  check: s('<path d="m5 12 5 5 9-10"/>'),
  x: s('<path d="M6 6l12 12M18 6 6 18"/>'),
  hook: s('<path d="M12 3v10a4 4 0 1 1-8 0v-1.5"/><path d="M4 11.5 2.5 13"/><circle cx="12" cy="3" r="1"/>'),
  star: s('<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'),
  bell: s('<path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  share: s('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>'),
  code: s('<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>'),
  scale: s('<path d="M12 3v18M5 21h14M6 7h12"/><path d="m6 7-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>'),
  down: s('<path d="m6 9 6 6 6-6"/>'),
  search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
};

/** Seta de vento: aponta para onde o vento sopra (a seta base aponta para sul = vento de norte). */
export function windArrow(dir, size = 18) {
  if (dir == null) return '';
  return `<svg class="warrow" width="${size}" height="${size}" viewBox="0 0 24 24" style="transform:rotate(${Math.round(dir)}deg)" aria-hidden="true"><path d="M12 3v15" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.5 13.5 12 20l5.5-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

/** Lua com a fase real: fraction iluminada (0–1) e phase (0 nova → 0.5 cheia → 1). */
export function moonSvg(phase, fraction, size = 22) {
  const r = 10, c = 12;
  const waxing = phase < 0.5;
  const rx = r * Math.abs(1 - 2 * fraction);
  const a1 = waxing ? 1 : 0;
  const a2 = waxing ? (fraction < 0.5 ? 0 : 1) : (fraction < 0.5 ? 1 : 0);
  const lit = fraction < 0.01 ? '' : fraction > 0.99
    ? `<circle cx="${c}" cy="${c}" r="${r}" fill="#f4ecd2"/>`
    : `<path d="M${c} ${c - r} A${r} ${r} 0 0 ${a1} ${c} ${c + r} A${rx.toFixed(2)} ${r} 0 0 ${a2} ${c} ${c - r}Z" fill="#f4ecd2"/>`;
  return `<svg class="moon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="${c}" cy="${c}" r="${r}" fill="#24384f"/>${lit}<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#8fa9c0" stroke-opacity=".35"/></svg>`;
}

/** Ícone do tempo a partir do código WMO (com cores). */
export function weatherIcon(code, size = 28, night = false) {
  const sun = night
    ? '<path d="M15.5 4.5a6 6 0 1 0 4 9.6 5 5 0 0 1-4-9.6z" fill="#cfd8ff"/>'
    : '<circle cx="12" cy="10" r="4.2" fill="#ffc542"/><g stroke="#ffc542" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.5v1.6M4.5 10H2.9M21.1 10h-1.6M6.7 4.7l1.1 1.1M17.3 4.7l-1.1 1.1"/></g>';
  const cloud = (x = 0, y = 0, fill = '#c9d6e3') => `<path transform="translate(${x} ${y})" d="M7.5 20h9.2a3.8 3.8 0 0 0 .4-7.6 5.3 5.3 0 0 0-10.2 1.1A3.3 3.3 0 0 0 7.5 20z" fill="${fill}"/>`;
  const drops = '<g stroke="#5cc3ff" stroke-width="1.7" stroke-linecap="round"><path d="M9 21.5l-.8 2M13 21.5l-.8 2M17 21.5l-.8 2"/></g>';
  const bolt = '<path d="M13 17.5l-2.5 4h3l-2 4" stroke="#ffd166" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const fog = '<g stroke="#9fb3c6" stroke-width="1.7" stroke-linecap="round"><path d="M4 14h16M6 18h12M8 22h8"/></g>';
  let body;
  if (code === 0) body = sun;
  else if (code <= 2) body = sun + cloud(1, 1);
  else if (code === 3) body = cloud(0, -2, '#aebccb') + cloud(-3, 0);
  else if (code === 45 || code === 48) body = fog;
  else if (code >= 95) body = cloud(0, -4, '#8d9cad') + bolt;
  else if (code >= 51) body = (code >= 80 && code <= 82 ? sun : '') + cloud(0, -4, code >= 63 && code !== 80 ? '#8d9cad' : '#c9d6e3') + drops;
  else body = cloud();
  return `<svg class="wicon" width="${size}" height="${size}" viewBox="0 0 24 26" aria-hidden="true">${body}</svg>`;
}
