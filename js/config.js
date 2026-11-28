// Pesqueiros e calibração de marés.
// O nível do mar vem do modelo Open-Meteo Marine (ponto "marine"), que fica adiantado
// em relação ao porto. "tide.shiftMin" atrasa a curva e "tide.offset" passa do nível
// médio (MSL) para o zero hidrográfico do porto. Valores calibrados em nov/2026 contra
// a tabela oficial do porto (erro típico ±10 min, ±0,1 m).

export const SPOTS = [
  {
    id: 'setubal',
    name: 'Setúbal (cidade / Sado)',
    lat: 38.5244, lng: -8.8882,
    marine: { lat: 38.48, lng: -8.90 },
    tide: { shiftMin: 65, offset: 2.43, ref: 'Porto de Setúbal' },
    mode: 'estuario',
  },
  {
    id: 'outao',
    name: 'Outão',
    lat: 38.487, lng: -8.930,
    marine: { lat: 38.48, lng: -8.90 },
    tide: { shiftMin: 65, offset: 2.43, ref: 'Porto de Setúbal (aprox.)' },
    mode: 'costa',
  },
  {
    id: 'sesimbra',
    name: 'Sesimbra',
    lat: 38.443, lng: -9.101,
    marine: { lat: 38.42, lng: -9.10 },
    tide: { shiftMin: 32, offset: 2.33, ref: 'Sesimbra' },
    mode: 'costa',
  },
  {
    id: 'espichel',
    name: 'Cabo Espichel',
    lat: 38.414, lng: -9.215,
    marine: { lat: 38.40, lng: -9.22 },
    tide: { shiftMin: 32, offset: 2.33, ref: 'Sesimbra (aprox.)' },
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
