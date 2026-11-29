// Configuração geral. Os pesqueiros e a calibração das marés estão em spots.js.
export { SPOTS, REGIONS, ALIASES, DEFAULT_SPOT } from './spots.js';

export const SITE = {
  name: 'Dia de Pesca',
  tagline: 'Previsão de pesca e marés para a costa portuguesa',
  // endereço público (canonical e sitemap). Ao ligar o domínio .pt, mudar só aqui.
  url: 'https://gustavozacarias04.github.io/pesca-setubal/',
  // canal público de Telegram (ex.: 'https://t.me/diadepesca'); vazio = escondido
  telegram: '',
};

export const MODES = {
  costa: { label: 'Costa', hint: 'Pesca de praia / rocha' },
  barco: { label: 'Barco', hint: 'Embarcação no mar' },
  estuario: { label: 'Estuário', hint: 'Rios, rias e zonas abrigadas' },
};

export const TZ = 'Europe/Lisbon';
export const DAYS = 10;
// dados pré-calculados mais velhos do que isto são ignorados e a app pede às APIs
export const MAX_DATA_AGE_H = 12;
