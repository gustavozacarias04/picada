import { TZ } from '../config.js';

const MIN = 60e3;
const fTime = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const fHour = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' });
const fWdS = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, weekday: 'short' });
const fWdL = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, weekday: 'long' });
const fDm = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: 'numeric', month: 'short' });
const fDml = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: 'numeric', month: 'long' });
const fDT = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const tm = (ms) => (ms ? fTime.format(ms) : '—');
export const hourOf = (ms) => +fHour.format(ms);
export const wdShort = (ms) => cap(fWdS.format(ms).replace('.', ''));
export const wdLong = (ms) => cap(fWdL.format(ms));
export const dm = (ms) => fDm.format(ms).replace('.', '');
export const dml = (ms) => fDml.format(ms);
export const dt = (ms) => fDT.format(ms);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const n1 = (x) => (x == null || Number.isNaN(x) ? '—' : x.toLocaleString('pt-PT', { maximumFractionDigits: 1, minimumFractionDigits: 1 }));
export const n0 = (x) => (x == null || Number.isNaN(x) ? '—' : Math.round(x).toString());
export const pct = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
export const dur = (ms) => { const m = Math.round(ms / MIN); return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; };

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
export const compass = (d) => (d == null ? '' : COMPASS[Math.round(d / 22.5) % 16]);

export function label(score) {
  if (score >= 80) return { txt: 'Excelente', cls: 's-exc' };
  if (score >= 65) return { txt: 'Bom', cls: 's-good' };
  if (score >= 50) return { txt: 'Razoável', cls: 's-ok' };
  if (score >= 35) return { txt: 'Fraco', cls: 's-low' };
  return { txt: 'Mau', cls: 's-bad' };
}

const COLORS = { 's-exc': '#3fd68a', 's-good': '#a9d651', 's-ok': '#f2c94c', 's-low': '#f59a4a', 's-bad': '#ef5f5f' };
export const scoreColor = (s) => COLORS[label(s).cls];

export function confLabel(c) {
  if (c >= 0.7) return { txt: 'alta', cls: 'c-hi', dots: 3, long: 'Previsão segura' };
  if (c >= 0.5) return { txt: 'média', cls: 'c-mid', dots: 2, long: 'Pode mudar um pouco' };
  return { txt: 'baixa', cls: 'c-lo', dots: 1, long: 'Ainda incerta — volta a ver perto do dia' };
}

export const WMO_PT = {
  0: 'Céu limpo', 1: 'Pouco nublado', 2: 'Parcialmente nublado', 3: 'Nublado', 45: 'Nevoeiro', 48: 'Nevoeiro',
  51: 'Chuvisco fraco', 53: 'Chuvisco', 55: 'Chuvisco forte', 56: 'Chuvisco gelado', 57: 'Chuvisco gelado',
  61: 'Chuva fraca', 63: 'Chuva', 65: 'Chuva forte', 66: 'Chuva gelada', 67: 'Chuva gelada',
  71: 'Neve fraca', 73: 'Neve', 75: 'Neve forte', 77: 'Grãos de neve', 80: 'Aguaceiros fracos', 81: 'Aguaceiros',
  82: 'Aguaceiros fortes', 85: 'Aguaceiros de neve', 86: 'Aguaceiros de neve', 95: 'Trovoada', 96: 'Trovoada c/ granizo', 99: 'Trovoada c/ granizo',
};
