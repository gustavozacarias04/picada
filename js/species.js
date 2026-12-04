// Nota por espécie. Cada espécie tem época, luz, maré, ondulação e temperatura preferidas.
// São regras práticas da pesca desportiva portuguesa (não ciência exata): servem para
// ordenar as espécies do dia e sugerir técnica e isco.
import { activeRestrictions } from './rules.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const H = 3600e3, MIN = 60e3;

// season: 12 valores (jan..dez) 0–1 · light: peso para noite / alvorada-ocaso / dia
// waves: [ideal mín, ideal máx] em metros (pesqueiros de costa) · tide: 'mov' corrente, 'enchente', 'any'
// temp: [mín, máx] confortável da água · habitat: onde rende (costa, estuario)
export const SPECIES = [
  { id: 'robalo', name: 'Robalo', sci: 'Dicentrarchus labrax', min: '36 cm',
    season: [1, .9, .8, .7, .55, .45, .4, .45, .6, .85, 1, 1], light: { night: .85, twilight: 1, day: .45 },
    waves: [0.7, 2.0], tide: 'mov', temp: [11, 20], habitat: { costa: 1, estuario: 1 },
    how: 'Spinning com amostras de superfície ou vinis ao amanhecer/anoitecer; surfcasting com minhoca, casulo ou sardinha. Gosta de espuma, água turva e zonas de rebentação junto a rochas e fozes.' },
  { id: 'sargo', name: 'Sargo', sci: 'Diplodus sargus', min: '17 cm',
    season: [1, .9, .8, .7, .6, .5, .5, .55, .7, .9, 1, 1], light: { night: .9, twilight: 1, day: .55 },
    waves: [0.6, 1.8], tide: 'mov', temp: [12, 22], habitat: { costa: 1, estuario: .6 },
    how: 'Pesca à boia ou ao fundo junto às pedras, com mar mexido e espuma. Iscos: casulo, mexilhão, camarão, ganso, caranguejo.' },
  { id: 'dourada', name: 'Dourada', sci: 'Sparus aurata', min: '19 cm',
    season: [.35, .35, .45, .65, .85, 1, 1, 1, 1, .85, .6, .4], light: { night: .55, twilight: .9, day: 1 },
    waves: [0, 1.0], tide: 'enchente', temp: [15, 26], habitat: { costa: .7, estuario: 1 },
    how: 'Fundo com linha fina em rias, estuários e praias calmas, sobretudo na enchente. Iscos: caranguejo, mexilhão, casulo, ganso, berbigão.' },
  { id: 'corvina', name: 'Corvina', sci: 'Argyrosomus regius', min: '42 cm',
    season: [.15, .15, .25, .5, .85, 1, 1, .9, .7, .45, .25, .15], light: { night: 1, twilight: .8, day: .35 },
    waves: [0.3, 1.5], tide: 'mov', temp: [16, 26], habitat: { costa: .7, estuario: 1 },
    how: 'Fundo pesado à noite junto a fozes e canais (Sado, Tejo, Guadiana, Mira), em marés vivas. Iscos: lula, choco, cabeça de sardinha, camarão vivo, cavala.' },
  { id: 'linguado', name: 'Linguado', sci: 'Solea spp.', min: '24 cm',
    season: [.5, .5, .6, .75, .9, 1, 1, 1, .9, .75, .6, .5], light: { night: 1, twilight: .8, day: .35 },
    waves: [0.3, 1.3], tide: 'any', temp: [12, 24], habitat: { costa: 1, estuario: .8 },
    how: 'Surfcasting à noite em praias de areia com mar calmo a moderado, anzóis pequenos e iscos finos: minhoca, casulo, ganso.' },
  { id: 'choco', name: 'Choco', sci: 'Sepia officinalis', min: '10 cm (manto)',
    season: [.4, .8, 1, 1, 1, .8, .5, .35, .3, .3, .3, .3], light: { night: .4, twilight: .8, day: 1 },
    waves: [0, 0.8], tide: 'any', temp: [12, 22], habitat: { costa: .5, estuario: 1 },
    how: 'Toneira (amostra de choco) puxada devagar junto ao fundo em águas calmas e claras de estuários, portos e baías, de dia.' },
  { id: 'lula', name: 'Lula', sci: 'Loligo vulgaris', min: '10 cm (manto)',
    season: [1, .9, .7, .5, .35, .25, .25, .3, .5, .8, 1, 1], light: { night: 1, twilight: .85, day: .3 },
    waves: [0, 1.0], tide: 'any', temp: [12, 20], habitat: { costa: .9, estuario: .7 },
    how: 'Toneiras à noite em molhes, portos e embarcados, de preferência com luz. Mar calmo e água limpa.' },
  { id: 'cavala', name: 'Cavala e carapau', sci: 'Scomber spp. / Trachurus spp.', min: '20 cm / 15 cm',
    season: [.3, .25, .25, .35, .55, .8, 1, 1, 1, .8, .5, .35], light: { night: .4, twilight: 1, day: .85 },
    waves: [0, 1.2], tide: 'any', temp: [15, 24], habitat: { costa: 1, estuario: .6 },
    how: 'Sabiki ou chumbinho com tiras de peixe a partir de molhes, portos e embarcados, quando os cardumes entram junto à costa.' },
  { id: 'safio', name: 'Safio (congro)', sci: 'Conger conger', min: '58 cm',
    season: [1, 1, .9, .8, .7, .6, .6, .6, .7, .8, .9, 1], light: { night: 1, twilight: .6, day: .2 },
    waves: [0, 1.5], tide: 'any', temp: [10, 22], habitat: { costa: 1, estuario: .5 },
    how: 'Fundo à noite entre pedras, molhes e portos, com linha forte. Iscos: sardinha, cavala, lula.' },
  { id: 'tainha', name: 'Tainha', sci: 'Mugil spp.', min: '20 cm',
    season: [.7, .7, .8, .9, 1, 1, 1, 1, 1, .9, .8, .7], light: { night: .3, twilight: .8, day: 1 },
    waves: [0, 0.8], tide: 'enchente', temp: [10, 26], habitat: { costa: .6, estuario: 1 },
    how: 'À boia com engodo em portos, estuários e rias calmas. Iscos: pão, massa, sardinha moída.' },
];

/** Endereço da página de dicas da espécie (dicas/<slug>/). */
export const guideSlug = (id) => (id === 'cavala' ? 'como-pescar-cavala-e-carapau' : `como-pescar-${id}`);

const fitRange = (x, [lo, hi], soft) => (x == null ? 0.8 : x < lo ? clamp(1 - (lo - x) / soft) : x > hi ? clamp(1 - (x - hi) / soft) : 1);

/** Nota (0–100) de cada espécie num dia, com a melhor janela de 2 h e o porquê. */
export function speciesDay(d, spot, mode, month, weekday) {
  const restr = activeRestrictions(spot.id, month, weekday);
  const habitatKey = mode === 'estuario' || spot.mode === 'estuario' ? 'estuario' : 'costa';
  const res = SPECIES.map((sp) => {
    const defeso = restr.find((r) => r.level === 'defeso' && r.sp === sp.id);
    const season = sp.season[month - 1];
    const hab = sp.habitat[habitatKey] ?? .7;
    const hourly = d.hours.map((h) => {
      const tw = Math.abs(h.t + 30 * MIN - d.sunrise) <= H || Math.abs(h.t + 30 * MIN - d.sunset) <= H;
      const isDay = h.t + 30 * MIN > d.sunrise && h.t + 30 * MIN < d.sunset;
      const light = tw ? sp.light.twilight : isDay ? sp.light.day : sp.light.night;
      const flow = clamp(Math.abs(h.td.rate) / 0.6);
      const tide = sp.tide === 'mov' ? 0.35 + 0.65 * flow : sp.tide === 'enchente' ? (h.td.rising ? 0.6 + 0.4 * flow : 0.4) : 0.75 + 0.25 * flow;
      const waves = habitatKey === 'estuario' ? 1 : fitRange(h.c.hs, sp.waves, 1.0);
      const temp = fitRange(h.c.sst, sp.temp, 4);
      const act = 0.3 * h.sol + 0.25 * tide + 0.25 * light + 0.2 * waves;
      return Math.round(100 * act * temp * h.cond.f);
    });
    let best = null;
    for (let k = 0; k < hourly.length - 1; k++) {
      const s = (hourly[k] + hourly[k + 1]) / 2;
      if (!best || s > best.s) best = { t: d.hours[k].t, s };
    }
    const score = defeso ? 0 : Math.round((best?.s ?? 0) * (0.35 + 0.65 * season) * (0.6 + 0.4 * hab));
    const why = [];
    if (season >= 0.85) why.push('época alta');
    else if (season <= 0.4) why.push('fora de época');
    const hs = d.maxHs;
    if (habitatKey === 'costa' && hs != null) {
      if (hs >= sp.waves[0] && hs <= sp.waves[1]) why.push('mar a jeito');
      else if (hs > sp.waves[1]) why.push('mar forte demais');
      else why.push('mar calmo demais');
    }
    if (d.sst != null && (d.sst < sp.temp[0] || d.sst > sp.temp[1])) why.push(`água a ${d.sst.toFixed(0)}°`);
    return { ...sp, score, best, why, defeso, hourly };
  });
  return res.sort((a, b) => b.score - a.score);
}
