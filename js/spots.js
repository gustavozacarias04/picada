// Pesqueiros da costa continental, de norte para sul.
// Maré: altura = offset + scale × nível do mar do modelo Open-Meteo no próprio ponto,
// curva atrasada "shift" minutos; hwX/lwX corrigem só a hora das preia-mares/baixa-mares.
// Calibrado a 24–26 nov 2026 contra as tabelas publicadas para cada local
// (12 extremos por local: erro máximo 3–8 min e 2–16 cm).

// IPMA por zona: cidade da previsão diária, área de avisos e zonas de previsão do mar
// (1160926 Viana, 1130826 Porto, 1060526 Figueira, 1111026 Lisboa, 1151326 Sines, 1081526 Sagres, 1080526 Faro)
const Z = {
  VCT: { city: 1160900, area: 'VCT', sea: [1160926] },
  BRG: { city: 1030300, area: 'BRG', sea: [1160926, 1130826] },
  PTO: { city: 1131200, area: 'PTO', sea: [1130826] },
  AVR: { city: 1010500, area: 'AVR', sea: [1130826, 1060526] },
  CBR: { city: 1060300, area: 'CBR', sea: [1060526] },
  LRA: { city: 1100900, area: 'LRA', sea: [1060526, 1111026] },
  LSB: { city: 1110600, area: 'LSB', sea: [1111026] },
  STB: { city: 1151200, area: 'STB', sea: [1111026, 1151326] },
  STBL: { city: 1151200, area: 'STB', sea: [1111026] },
  SIN: { city: 1151300, area: 'STB', sea: [1151326] },
  BJA: { city: 1151300, area: 'BJA', sea: [1151326] },
  FARV: { city: 1081505, area: 'FAR', sea: [1081526] },
  FARB: { city: 1081100, area: 'FAR', sea: [1081526, 1080526] },
  FARC: { city: 1080800, area: 'FAR', sea: [1080526] },
  FARS: { city: 1080500, area: 'FAR', sea: [1080526] },
};

export const REGIONS = ['Minho', 'Porto e Norte', 'Centro', 'Oeste', 'Lisboa e Cascais', 'Península de Setúbal', 'Litoral Alentejano', 'Costa Vicentina', 'Algarve'];

// id, nome, região, zona IPMA, lat, lng, shift, hwX, lwX, scale, offset, modo
const RAW = [
  ['caminha', 'Caminha', 0, 'VCT', 41.87996, -8.83846, 66, -24, 24, 0.74, 2.61, 'estuario'],
  ['vila-praia-de-ancora', 'Vila Praia de Âncora', 0, 'VCT', 41.81333, -8.87, 23, -2, 1, 0.94, 2.29],
  ['viana-do-castelo', 'Viana do Castelo', 0, 'VCT', 41.67907, -8.83999, 28, -1, 1, 1.01, 2.31],
  ['esposende', 'Esposende', 0, 'BRG', 41.54167, -8.79167, 50, -14, 14, 0.82, 2.52],
  ['apulia', 'Apúlia', 0, 'BRG', 41.48216, -8.77687, 42, -13, 13, 1.02, 2.41],
  ['povoa-de-varzim', 'Póvoa de Varzim', 1, 'PTO', 41.375, -8.76667, 32, -1, 1, 1.02, 2.32],
  ['vila-do-conde', 'Vila do Conde', 1, 'PTO', 41.34, -8.74833, 31, -3, 3, 0.95, 2.29],
  ['matosinhos', 'Matosinhos / Leça da Palmeira', 1, 'PTO', 41.20325, -8.71519, 30, 1, -1, 0.99, 2.36],
  ['foz-do-douro', 'Foz do Douro (Porto)', 1, 'PTO', 41.14667, -8.66667, 36, -5, 4, 0.91, 2.32],
  ['valadares', 'Valadares (Gaia)', 1, 'PTO', 41.09106, -8.6584, 32, -1, 0, 0.97, 2.54],
  ['espinho', 'Espinho', 1, 'AVR', 41.00501, -8.64907, 34, 5, -4, 0.8, 2.53],
  ['furadouro', 'Furadouro (Ovar)', 2, 'AVR', 40.87225, -8.67814, 26, 2, -2, 0.88, 2.12],
  ['quiaios', 'Quiaios', 2, 'CBR', 40.21579, -8.89482, 38, 5, -4, 0.77, 2.3],
  ['figueira-da-foz', 'Figueira da Foz', 2, 'CBR', 40.14295, -8.86959, 39, 3, -3, 1.01, 2.33],
  ['pedrogao', 'Praia do Pedrógão', 2, 'LRA', 39.92083, -8.95386, 31, 2, -3, 1.01, 2.44],
  ['praia-da-vieira', 'Praia da Vieira', 2, 'LRA', 39.87392, -8.97415, 29, 3, -3, 1.02, 2.44],
  ['nazare', 'Nazaré', 3, 'LRA', 39.585, -9.075, 24, 0, 0, 1.03, 2.46],
  ['sao-martinho-do-porto', 'São Martinho do Porto', 3, 'LRA', 39.51167, -9.14, 49, 4, -3, 1.04, 2.35],
  ['foz-do-arelho', 'Foz do Arelho', 3, 'LRA', 39.42537, -9.23984, 36, 2, -3, 1.03, 2.46],
  ['peniche', 'Peniche', 3, 'LRA', 39.34721, -9.37455, 29, 0, 1, 1.01, 2.36],
  ['areia-branca', 'Areia Branca (Lourinhã)', 3, 'LSB', 39.26035, -9.33689, 26, 1, -1, 1.01, 2.46],
  ['ribamar', 'Ribamar / Santo Isidoro', 3, 'LSB', 38.99562, -9.42817, 24, 1, -1, 1.03, 2.45],
  ['ericeira', 'Ericeira', 3, 'LSB', 38.96141, -9.42044, 27, 1, -1, 1.05, 2.33],
  ['praia-das-macas', 'Praia das Maçãs (Colares)', 4, 'LSB', 38.8098, -9.48069, 25, 4, -4, 1.03, 2.48],
  ['cascais', 'Cascais', 4, 'LSB', 38.69571, -9.41413, 29, 2, -2, 1.01, 2.41],
  ['paco-de-arcos', 'Paço de Arcos (Oeiras)', 4, 'LSB', 38.69167, -9.29333, 46, 3, -3, 0.97, 2.42],
  ['lisboa', 'Lisboa (Tejo)', 4, 'LSB', 38.70278, -9.13607, 77, 11, -10, 1.14, 2.75, 'estuario'],
  ['trafaria', 'Trafaria', 5, 'STBL', 38.66983, -9.24413, 55, 6, -5, 1.01, 2.4],
  ['costa-da-caparica', 'Costa da Caparica', 5, 'STBL', 38.61015, -9.21495, 54, 7, -6, 1.11, 2.49],
  ['cabo-espichel', 'Cabo Espichel', 5, 'STB', 38.41157, -9.2195, 38, 4, -3, 1.02, 2.44],
  ['sesimbra', 'Sesimbra', 5, 'STB', 38.4376, -9.10481, 32, 1, -1, 1.01, 2.34],
  ['outao', 'Outão', 5, 'STB', 38.49868, -8.92751, 63, 1, -1, 1.03, 2.36],
  ['setubal', 'Setúbal (cidade / Sado)', 5, 'STB', 38.5167, -8.9, 68, 0, 0, 1.03, 2.46, 'estuario'],
  ['comporta', 'Comporta', 6, 'SIN', 38.37916, -8.80211, 69, 2, -3, 1.01, 2.48],
  ['melides', 'Melides', 6, 'SIN', 38.15167, -8.78703, 43, 2, -2, 1.02, 2.47],
  ['santo-andre', 'Santo André', 6, 'SIN', 38.10473, -8.80299, 41, 2, -2, 1.02, 2.47],
  ['sines', 'Sines', 6, 'SIN', 37.94877, -8.87532, 32, 0, -1, 1.02, 2.36],
  ['porto-covo', 'Porto Covo', 7, 'SIN', 37.86614, -8.79597, 28, 0, 0, 0.99, 2.43],
  ['vila-nova-de-milfontes', 'Vila Nova de Milfontes', 7, 'BJA', 37.72137, -8.78666, 28, 1, 0, 1.01, 2.47],
  ['cabo-sardao', 'Cabo Sardão (Cavaleiro)', 7, 'BJA', 37.59834, -8.82135, 28, 1, -1, 1.01, 2.47],
  ['zambujeira-do-mar', 'Zambujeira do Mar', 7, 'BJA', 37.55066, -8.7931, 27, 2, -2, 1.01, 2.47],
  ['odeceixe', 'Odeceixe', 7, 'FARV', 37.44235, -8.79886, 28, 2, -2, 1.02, 2.46],
  ['arrifana', 'Arrifana (Aljezur)', 7, 'FARV', 37.29464, -8.86657, 26, 1, -1, 1.02, 2.45],
  ['carrapateira', 'Carrapateira (Bordeira)', 7, 'FARV', 37.20042, -8.90103, 26, 3, -2, 1.02, 2.46],
  ['sagres', 'Sagres', 8, 'FARV', 37.00913, -8.92759, 30, 2, -2, 1.02, 2.36],
  ['praia-da-luz', 'Praia da Luz', 8, 'FARB', 37.08371, -8.73209, 31, 1, 0, 1.02, 2.46],
  ['lagos', 'Lagos', 8, 'FARB', 37.09767, -8.66636, 32, 2, -2, 1.02, 2.36],
  ['portimao', 'Portimão', 8, 'FARB', 37.10642, -8.52867, 32, 2, -2, 1.02, 2.36],
  ['armacao-de-pera', 'Armação de Pêra', 8, 'FARB', 37.10008, -8.35932, 35, 3, -4, 1, 2.42],
  ['albufeira', 'Albufeira', 8, 'FARC', 37.08367, -8.24966, 60, 2, -3, 1.08, 2.39],
  ['quarteira', 'Quarteira / Vilamoura', 8, 'FARC', 37.06793, -8.10935, 50, 6, -6, 0.96, 2.34],
  ['faro', 'Faro (Ilha de Faro)', 8, 'FARS', 36.96259, -7.86447, 48, 6, -6, 0.99, 2.29],
  ['olhao', 'Olhão (Ria Formosa)', 8, 'FARS', 37.02333, -7.83833, 55, 1, -1, 1.03, 2.27, 'estuario'],
  ['fuseta', 'Fuseta', 8, 'FARS', 37.0462, -7.74272, 37, 0, 0, 0.96, 2.34],
  ['tavira', 'Tavira', 8, 'FARS', 37.1064, -7.62177, 40, 5, -6, 0.95, 2.35],
  ['manta-rota', 'Manta Rota', 8, 'FARS', 37.16347, -7.51687, 49, -19, 19, 0.92, 2.48],
  ['monte-gordo', 'Monte Gordo', 8, 'FARS', 37.17646, -7.44928, 53, -10, 10, 0.89, 2.61],
  ['vila-real-de-santo-antonio', 'Vila Real de Santo António', 8, 'FARS', 37.18535, -7.41001, 51, -2, 3, 0.95, 2.44, 'estuario'],
];

export const SPOTS = RAW.map(([id, name, r, z, lat, lng, shiftMin, hwExtra, lwExtra, scale, offset, mode = 'costa']) => ({
  id, name, region: REGIONS[r], lat, lng,
  marine: { lat, lng },
  tide: { shiftMin, hwExtra, lwExtra, scale, offset, ref: name },
  ipma: Z[z], ipmaSea: Z[z].sea,
  mode,
}));

// endereços antigos (?spot=caparica)
export const ALIASES = { caparica: 'costa-da-caparica', espichel: 'cabo-espichel' };
export const DEFAULT_SPOT = 'setubal';
