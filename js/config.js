// Pesqueiros e calibração de marés.
// O nível do mar vem do modelo Open-Meteo Marine (ponto "marine"), que fica adiantado
// em relação à costa. A curva do porto é: altura = offset + scale × nível do modelo,
// atrasada "shiftMin" minutos. "hwExtra"/"lwExtra" corrigem só a hora das preia-mares
// e baixa-mares quando o atraso local não é igual nas duas.
// Calibrado em nov/2026 contra as tabelas publicadas (erro típico ±10 min, ±0,1 m).
// "ipmaSea": zonas de previsão do mar do IPMA (1111026 Lisboa costa, 1151326 Sines costa).

export const SPOTS = [
  {
    id: 'caparica',
    name: 'Costa da Caparica',
    lat: 38.640, lng: -9.237,
    marine: { lat: 38.63, lng: -9.26 },
    tide: { shiftMin: 54, hwExtra: 6, lwExtra: -7, scale: 1.12, offset: 2.46, ref: 'Costa da Caparica' },
    ipmaSea: [1111026],
    mode: 'costa',
  },
  {
    id: 'setubal',
    name: 'Setúbal (cidade / Sado)',
    lat: 38.5244, lng: -8.8882,
    marine: { lat: 38.48, lng: -8.90 },
    tide: { shiftMin: 65, offset: 2.43, ref: 'Porto de Setúbal' },
    ipmaSea: [1111026, 1151326],
    mode: 'estuario',
  },
  {
    id: 'outao',
    name: 'Outão',
    lat: 38.487, lng: -8.930,
    marine: { lat: 38.48, lng: -8.90 },
    tide: { shiftMin: 65, offset: 2.43, ref: 'Porto de Setúbal (aprox.)' },
    ipmaSea: [1111026, 1151326],
    mode: 'costa',
  },
  {
    id: 'sesimbra',
    name: 'Sesimbra',
    lat: 38.443, lng: -9.101,
    marine: { lat: 38.42, lng: -9.10 },
    tide: { shiftMin: 32, offset: 2.33, ref: 'Sesimbra' },
    ipmaSea: [1111026, 1151326],
    mode: 'costa',
  },
  {
    id: 'espichel',
    name: 'Cabo Espichel',
    lat: 38.414, lng: -9.215,
    marine: { lat: 38.40, lng: -9.22 },
    tide: { shiftMin: 32, offset: 2.33, ref: 'Sesimbra (aprox.)' },
    ipmaSea: [1111026, 1151326],
    mode: 'costa',
  },
  {
    id: 'comporta',
    name: 'Comporta',
    lat: 38.380, lng: -8.803,
    marine: { lat: 38.37, lng: -8.85 },
    tide: { shiftMin: 67, hwExtra: 3, lwExtra: -3, scale: 1.02, offset: 2.47, ref: 'Comporta' },
    ipmaSea: [1151326],
    mode: 'costa',
  },
];

export const MODES = {
  costa: { label: 'Costa', hint: 'Pesca de praia / rocha' },
  barco: { label: 'Barco', hint: 'Embarcação no mar' },
  estuario: { label: 'Estuário', hint: 'Rio Sado / zonas abrigadas' },
};

export const TZ = 'Europe/Lisbon';
export const DAYS = 10;
