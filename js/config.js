// Configuração geral. Os pesqueiros e a calibração das marés estão em spots.js.
export { SPOTS, REGIONS, ALIASES, DEFAULT_SPOT, TIDE_ACC } from './spots.js';

export const SITE = {
  name: 'Dia de Pesca',
  tagline: 'Previsão de pesca e marés para a costa portuguesa',
  // endereço público (canonical e sitemap). Ao ligar o domínio .pt, mudar só aqui.
  url: 'https://gustavozacarias04.github.io/pesca-setubal/',
  // canal público de Telegram (ex.: 'https://t.me/diadepesca'); vazio = escondido
  telegram: '',
  // registo de capturas (Supabase): URL do projeto e chave pública "anon".
  // A chave anon é pública por natureza (fica no browser); a segurança está nas regras RLS
  // de supabase/schema.sql. Vazio = funcionalidade escondida.
  supabase: { url: '', anonKey: '' },
  // app Android (Trusted Web Activity): nome do pacote e impressão digital SHA-256 do
  // certificado de assinatura, para gerar .well-known/assetlinks.json. Só funciona com domínio próprio.
  android: { package: '', sha256: '' },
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
