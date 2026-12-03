// Ícones SVG desenhados à mão: grelha de 24, traço 1.75, cantos redondos, herdam a cor do texto.
const s = (body, vb = 24) => (cls = '') => `<svg class="ic ${cls}" viewBox="0 0 ${vb} ${vb}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const I = {
  // natureza
  wind: s('<path d="M3 8.5h10a2.75 2.75 0 1 0-2.75-2.75"/><path d="M3 12.5h15a3 3 0 1 1-3 3"/><path d="M3 16.5h6.5"/>'),
  wave: s('<path d="M2 19c1.8 0 2.7-1.4 4.5-1.4s2.7 1.4 4.5 1.4 2.7-1.4 4.5-1.4 2.7 1.4 4.5 1.4"/><path d="M3.5 14.5C4.3 8.8 8 5 12.6 5c3 0 5 1.9 5 4.3 0 1.8-1.3 3.1-3 3.1-1.5 0-2.5-1-2.5-2.3"/>'),
  tide: s('<path d="M2 18c1.8 0 2.7-1.5 4.5-1.5S9.2 18 11 18s2.7-1.5 4.5-1.5S18.2 18 20 18h2"/><path d="M8 3.5v8M5.5 9 8 11.5 10.5 9"/><path d="M16 11.5v-8M13.5 6 16 3.5 18.5 6"/>'),
  drop: s('<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>'),
  thermo: s('<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/><path d="M12 9v7"/>'),
  sun: s('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  cloudSun: s('<path d="M10 2.5v1.5M3.5 9H5M4.9 3.9 6 5M15.1 3.9 14 5"/><path d="M6.6 11.6a3.6 3.6 0 0 1 6.5-3.4"/><path d="M8.5 20.5h8.8a3.6 3.6 0 0 0 .5-7.2 5 5 0 0 0-9.5.9 3.2 3.2 0 0 0 .2 6.3z"/>'),
  sunrise: s('<path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v4M5.6 10.6l1.4 1.4M18.4 10.6 17 12"/>'),
  sunset: s('<path d="M4 18h16"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 10V6M10 8l2 2 2-2"/>'),
  // pesca
  fish: s('<path d="M21.5 12c-1.9-3.7-5-5.6-8.4-5.6-3.1 0-5.6 1.5-7.5 4L2.5 8v8l3.1-2.4c1.9 2.5 4.4 4 7.5 4 3.4 0 6.5-1.9 8.4-5.6z"/><path d="M10.5 9.6c.9 1.5.9 3.3 0 4.8"/><circle cx="16.6" cy="11" r=".6" fill="currentColor"/>'),
  hook: s('<circle cx="14.5" cy="4" r="1.75"/><path d="M14.5 5.75v9a4.75 4.75 0 0 1-9.5 0V11"/><path d="M5 11 7.6 13.6"/>'),
  scale: s('<path d="M12 3v18M5 21h14M6 7h12"/><path d="m6 7-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>'),
  // estado
  alert: s('<path d="M10.3 4.4 2.7 17.6a2 2 0 0 0 1.7 3h15.2a2 2 0 0 0 1.7-3L13.7 4.4a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4.2M12 17h.01"/>'),
  info: s('<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'),
  check: s('<path d="m5 12.5 4.5 4.5L19 7.5"/>'),
  x: s('<path d="M6 6l12 12M18 6 6 18"/>'),
  shield: s('<path d="M12 3 4.5 6v6c0 4.5 3.2 7.7 7.5 9 4.3-1.3 7.5-4.5 7.5-9V6L12 3z"/><path d="m9 12 2 2 4-4"/>'),
  star: s('<path d="M11.1 3.9a1 1 0 0 1 1.8 0l2.1 4.3 4.7.7a1 1 0 0 1 .6 1.7l-3.4 3.3.8 4.7a1 1 0 0 1-1.5 1l-4.2-2.2-4.2 2.2a1 1 0 0 1-1.5-1l.8-4.7-3.4-3.3a1 1 0 0 1 .6-1.7l4.7-.7z"/>'),
  // tempo e dados
  clock: s('<circle cx="12" cy="12" r="8.75"/><path d="M12 7.5V12l3 2"/>'),
  chart: s('<path d="M3.5 3.5v15a2 2 0 0 0 2 2h15"/><path d="m7.5 15 3.5-4.5 3 2.5 5-6.5"/>'),
  layers: s('<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 13 9 5 9-5"/>'),
  gauge: s('<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>'),
  refresh: s('<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 16"/><path d="M20 20v-4h-4"/>'),
  // navegação e ações
  left: s('<path d="m15 6-6 6 6 6"/>'),
  right: s('<path d="m9 6 6 6-6 6"/>'),
  down: s('<path d="m6 9 6 6 6-6"/>'),
  up: s('<path d="M12 19V5M6 11l6-6 6 6"/>'),
  dn: s('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  pin: s('<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>'),
  search: s('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  bell: s('<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>'),
  share: s('<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>'),
  code: s('<path d="m8 7-5 5 5 5M16 7l5 5-5 5"/>'),
  // comunidade
  user: s('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
  users: s('<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14.2a6.5 6.5 0 0 1 3.5 5.8"/>'),
  camera: s('<path d="M4 7.5h3l1.6-2.5h6.8L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5V9A1.5 1.5 0 0 1 4 7.5z"/><circle cx="12" cy="13.5" r="3.75"/>'),
  heart: s('<path d="M12 20s-7.5-4.6-7.5-10.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z"/>'),
  flag: s('<path d="M5 21V4"/><path d="M5 4.5h11.5l-2 4 2 4H5"/>'),
  more: s('<circle cx="5.5" cy="12" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="18.5" cy="12" r="1.2" fill="currentColor"/>'),
  plus: s('<path d="M12 5v14M5 12h14"/>'),
  trash: s('<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>'),
  logout: s('<path d="M14 4.5H6.5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2H14"/><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5"/>'),
  image: s('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 3.5 3.5L15 14l5.5 5"/>'),
  mail: s('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6 8.5-6"/>'),
  edit: s('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
  ruler: s('<path d="M3.5 15.5 15.5 3.5l5 5-12 12z"/><path d="m7.5 11.5 2 2M10.5 8.5l2 2M13.5 5.5l2 2"/>'),
  chat: s('<path d="M20 12a7.5 7.5 0 0 1-11 6.6L4 20l1.4-4.5A7.5 7.5 0 1 1 20 12z"/>'),
  forum: s('<path d="M15.5 9.5a6 6 0 0 1-8.6 5.4L3 16l1.1-3.5a6 6 0 1 1 11.4-3z"/><path d="M10.5 17.6a6 6 0 0 0 7.6 1.3L21 20l-.9-3a6 6 0 0 0-2.6-8.3"/>'),
  thumbtack: s('<path d="M9 3.5h6l-1 5 3.5 3.5h-11L10 8.5z"/><path d="M12 12v8.5"/>'),
  lock: s('<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  reply: s('<path d="M9.5 6 4 11.5 9.5 17"/><path d="M4 11.5h10a6 6 0 0 1 6 6V19"/>'),
  send: s('<path d="M21 3 10.5 13.5"/><path d="M21 3 14.5 21l-4-7.5L3 9.5z"/>'),
};

/** Logótipo da Google (obrigatório no botão "Continuar com Google"). */
export const googleLogo = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z"/><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z"/></svg>';

/** Seta de vento: aponta para onde o vento sopra (a seta base aponta para sul = vento de norte). */
export function windArrow(dir, size = 18) {
  if (dir == null) return '';
  return `<svg class="warrow" width="${size}" height="${size}" viewBox="0 0 24 24" style="transform:rotate(${Math.round(dir)}deg)" aria-hidden="true"><path d="M12 3.5v14" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.5 13.5 12 20l5.5-6.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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

/** Ícone do tempo a partir do código WMO (a cores, todos na mesma caixa 24×24). */
export function weatherIcon(code, size = 28, night = false) {
  const SUN = '#ffc542', CLOUD = '#d3dee9', DARK = '#93a4b6', RAIN = '#5cc3ff';
  const sun = (x = 0, y = 0, r = 4.2) => night
    ? `<path transform="translate(${x} ${y})" d="M14.5 3.5a6 6 0 1 0 5 9.2 5 5 0 0 1-5-9.2z" fill="#cfd8ff"/>`
    : `<g transform="translate(${x} ${y})"><circle cx="12" cy="10" r="${r}" fill="${SUN}"/><g stroke="${SUN}" stroke-width="1.6" stroke-linecap="round"><path d="M12 2.6v1.4M4.6 10H3.2M20.8 10h-1.4M6.8 4.8l1 1M17.2 4.8l-1 1"/></g></g>`;
  const cloud = (x = 0, y = 0, fill = CLOUD) => `<path transform="translate(${x} ${y})" d="M7.3 19.5h9.5a3.6 3.6 0 0 0 .5-7.2 5.2 5.2 0 0 0-10 1.1 3.1 3.1 0 0 0 0 6.1z" fill="${fill}"/>`;
  const drops = (n = 3) => `<g stroke="${RAIN}" stroke-width="1.7" stroke-linecap="round">${['M9 19.5l-.9 2.4', 'M13 19.5l-.9 2.4', 'M17 19.5l-.9 2.4'].slice(0, n).map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const flakes = `<g fill="#e8f1fa">${[9, 13, 17].map((x) => `<circle cx="${x - .5}" cy="21" r="1.1"/>`).join('')}</g>`;
  const bolt = '<path d="M13.4 16.2 11 20h3l-2.2 3.6" stroke="#ffd166" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  const fog = `<g stroke="${DARK}" stroke-width="1.7" stroke-linecap="round"><path d="M4 19.5h11M8.5 22.5H20"/></g>`;
  let body;
  if (code === 0) body = sun(0, 2, 4.6);
  else if (code <= 2) body = sun(-2.5, -1, 3.8) + cloud(1.5, 1);
  else if (code === 3) body = cloud(2.5, -3.5, DARK) + cloud(-1, 0);
  else if (code === 45 || code === 48) body = cloud(0, -4.5, '#b3c1cf') + fog;
  else if (code >= 95) body = cloud(0, -4.5, DARK) + bolt;
  else if (code >= 71 && code <= 77 || code === 85 || code === 86) body = cloud(0, -4.5) + flakes;
  else if (code >= 51) {
    const shower = code >= 80 && code <= 82;
    body = (shower ? sun(-3, -3, 3.4) : '') + cloud(0, -4.5, code >= 63 && !shower ? DARK : CLOUD) + drops(code <= 57 ? 2 : 3);
  } else body = cloud(0, -1);
  return `<svg class="wicon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}
