// Pesqueiros da costa continental, de norte para sul.
// Maré: altura = offset + scale × nível do mar do modelo Open-Meteo no próprio ponto,
// curva atrasada "shift" minutos; hwX/lwX corrigem a hora das preia-mares/baixa-mares e
// hwSlope/lwSlope (min por metro) acrescentam um atraso que depende da amplitude da maré
// (só onde melhora: rias e estuários). Calibrado com novembro de 2026 inteiro contra as
// tabelas publicadas (~116 extremos por local). Erro em validação cruzada (blocos de 5 dias):
// média 4.3 min / 9.9 cm, 90% abaixo de 9 min / 20 cm.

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

// id, nome, região, zona IPMA, lat, lng, shift, hwX, lwX, hwSlope, lwSlope, scale, offset,
// [erro médio min, p90 min, erro médio cm, p90 cm] (validação cruzada), modo
const RAW = [
  ['caminha', 'Caminha', 0, 'VCT', 41.87996, -8.83846, 69, -24, 23, 0, 0, 0.745, 2.395, [4.9, 9, 15, 28], 'estuario'],
  ['vila-praia-de-ancora', 'Vila Praia de Âncora', 0, 'VCT', 41.81333, -8.87, 25, -1, 1, 0, 0, 0.914, 2.197, [5, 9, 11, 23]],
  ['viana-do-castelo', 'Viana do Castelo', 0, 'VCT', 41.67907, -8.83999, 31, -1, 0, 0, 0, 0.988, 2.216, [4.5, 8, 11, 23]],
  ['esposende', 'Esposende', 0, 'BRG', 41.54167, -8.79167, 51, -15, 15, -4.8, -5.1, 0.808, 2.362, [3.9, 8, 12, 22]],
  ['apulia', 'Apúlia', 0, 'BRG', 41.48216, -8.77687, 44, -12, 12, 0, 0, 0.984, 2.302, [4.2, 9, 12, 24]],
  ['povoa-de-varzim', 'Póvoa de Varzim', 1, 'PTO', 41.375, -8.76667, 35, 0, 0, 0, 0, 0.994, 2.222, [4.8, 10, 11, 23]],
  ['vila-do-conde', 'Vila do Conde', 1, 'PTO', 41.34, -8.74833, 34, -3, 3, 0, 0, 0.932, 2.207, [4.9, 10, 11, 23]],
  ['matosinhos', 'Matosinhos / Leça da Palmeira', 1, 'PTO', 41.20325, -8.71519, 31, 0, -1, 0, 0, 0.94, 2.278, [3.3, 8, 12, 24]],
  ['foz-do-douro', 'Foz do Douro (Porto)', 1, 'PTO', 41.14667, -8.66667, 38, -5, 5, 0, 0, 0.906, 2.192, [4.4, 10, 11, 22]],
  ['valadares', 'Valadares (Gaia)', 1, 'PTO', 41.09106, -8.6584, 33, -1, 0, 0, 0, 0.948, 2.457, [3.8, 9, 11, 23]],
  ['espinho', 'Espinho', 1, 'AVR', 41.00501, -8.64907, 36, 5, -5, 0, 0, 0.724, 2.435, [4.1, 9, 13, 24]],
  ['furadouro', 'Furadouro (Ovar)', 2, 'AVR', 40.87225, -8.67814, 25, 0, 0, 0, 0, 0.82, 2.012, [4.2, 8, 12, 24]],
  ['quiaios', 'Quiaios', 2, 'CBR', 40.21579, -8.89482, 40, 4, -5, 0, 0, 0.664, 2.219, [3.4, 7, 13, 23]],
  ['figueira-da-foz', 'Figueira da Foz', 2, 'CBR', 40.14295, -8.86959, 40, 1, -2, 0, 0, 0.988, 2.238, [3, 6, 10, 21]],
  ['pedrogao', 'Praia do Pedrógão', 2, 'LRA', 39.92083, -8.95386, 32, 2, -1, 0, 0, 0.978, 2.362, [3.3, 6, 10, 21]],
  ['praia-da-vieira', 'Praia da Vieira', 2, 'LRA', 39.87392, -8.97415, 31, 1, 0, 0, 0, 0.969, 2.375, [3.7, 7, 9, 18]],
  ['nazare', 'Nazaré', 3, 'LRA', 39.585, -9.075, 24, 0, 1, -6.6, -7.1, 1.016, 2.356, [3.5, 7, 10, 18]],
  ['sao-martinho-do-porto', 'São Martinho do Porto', 3, 'LRA', 39.51167, -9.14, 50, 2, -1, 0, 0, 1.017, 2.254, [3.8, 7, 9, 19]],
  ['foz-do-arelho', 'Foz do Arelho', 3, 'LRA', 39.42537, -9.23984, 36, 2, -2, -4.8, -7.2, 0.999, 2.376, [3.5, 7, 10, 21]],
  ['peniche', 'Peniche', 3, 'LRA', 39.34721, -9.37455, 33, -1, 0, 0, 0, 0.999, 2.257, [4.1, 8, 9, 18]],
  ['areia-branca', 'Areia Branca (Lourinhã)', 3, 'LSB', 39.26035, -9.33689, 29, 0, -1, 0, 0, 0.971, 2.34, [4.7, 10, 10, 20]],
  ['ribamar', 'Ribamar / Santo Isidoro', 3, 'LSB', 38.99562, -9.42817, 27, 1, -1, 0, 0, 0.986, 2.342, [4.4, 10, 10, 19]],
  ['ericeira', 'Ericeira', 3, 'LSB', 38.96141, -9.42044, 30, 1, -1, 0, 0, 1.016, 2.278, [4.4, 10, 10, 19]],
  ['praia-das-macas', 'Praia das Maçãs (Colares)', 4, 'LSB', 38.8098, -9.48069, 28, 2, -2, 0, 0, 0.954, 2.376, [4.2, 9, 10, 20]],
  ['cascais', 'Cascais', 4, 'LSB', 38.69571, -9.41413, 32, 0, -1, 0, 0, 0.992, 2.336, [3.6, 8, 9, 19]],
  ['paco-de-arcos', 'Paço de Arcos (Oeiras)', 4, 'LSB', 38.69167, -9.29333, 41, 2, -1, 0, 0, 0.98, 2.345, [4.5, 8, 9, 19]],
  ['lisboa', 'Lisboa (Tejo)', 4, 'LSB', 38.70278, -9.13607, 73, 10, -9, 0, 0, 1.167, 2.683, [4.6, 9, 10, 21], 'estuario'],
  ['trafaria', 'Trafaria', 5, 'STBL', 38.66983, -9.24413, 51, 5, -4, 0, 0, 1.022, 2.383, [4.6, 9, 9, 17]],
  ['costa-da-caparica', 'Costa da Caparica', 5, 'STBL', 38.61015, -9.21495, 50, 6, -5, 0, 0, 1.123, 2.422, [4.5, 9, 9, 20]],
  ['cabo-espichel', 'Cabo Espichel', 5, 'STB', 38.41157, -9.2195, 40, 3, -2, 0, 0, 1.002, 2.379, [4.2, 9, 8, 19]],
  ['sesimbra', 'Sesimbra', 5, 'STB', 38.4376, -9.10481, 35, 0, 0, 0, 0, 0.997, 2.279, [4.8, 9, 8, 19]],
  ['outao', 'Outão', 5, 'STB', 38.49868, -8.92751, 55, 0, -1, 0, 0, 1.046, 2.279, [5.9, 12, 9, 20]],
  ['setubal', 'Setúbal (cidade / Sado)', 5, 'STB', 38.5167, -8.9, 62, 1, 0, 7.1, 5.6, 1.003, 2.344, [4.9, 12, 11, 21], 'estuario'],
  ['comporta', 'Comporta', 6, 'SIN', 38.37916, -8.80211, 64, 2, -3, 8.1, 4.9, 0.982, 2.378, [4.3, 10, 10, 20]],
  ['melides', 'Melides', 6, 'SIN', 38.15167, -8.78703, 44, 0, 0, 0, 0, 0.978, 2.369, [3.6, 7, 10, 20]],
  ['santo-andre', 'Santo André', 6, 'SIN', 38.10473, -8.80299, 42, 0, 0, 0, 0, 0.97, 2.357, [3.6, 7, 11, 21]],
  ['sines', 'Sines', 6, 'SIN', 37.94877, -8.87532, 33, 0, 1, 0, 0, 1.001, 2.274, [3.7, 7, 8, 17]],
  ['porto-covo', 'Porto Covo', 7, 'SIN', 37.86614, -8.79597, 29, 1, 0, 0, 0, 0.942, 2.336, [3.8, 8, 10, 21]],
  ['vila-nova-de-milfontes', 'Vila Nova de Milfontes', 7, 'BJA', 37.72137, -8.78666, 29, 1, 0, 0, 0, 0.973, 2.355, [3.5, 8, 10, 20]],
  ['cabo-sardao', 'Cabo Sardão (Cavaleiro)', 7, 'BJA', 37.59834, -8.82135, 29, 1, 0, 0, 0, 0.991, 2.364, [3.8, 8, 9, 18]],
  ['zambujeira-do-mar', 'Zambujeira do Mar', 7, 'BJA', 37.55066, -8.7931, 29, 0, -1, 0, 0, 0.99, 2.365, [3.5, 7, 9, 17]],
  ['odeceixe', 'Odeceixe', 7, 'FARV', 37.44235, -8.79886, 29, 1, 0, 0, 0, 0.983, 2.342, [4.6, 9, 10, 19]],
  ['arrifana', 'Arrifana (Aljezur)', 7, 'FARV', 37.29464, -8.86657, 28, 1, 0, 0, 0, 1.003, 2.362, [4.2, 10, 9, 17]],
  ['carrapateira', 'Carrapateira (Bordeira)', 7, 'FARV', 37.20042, -8.90103, 29, 0, -1, 0, 0, 1.008, 2.377, [4, 10, 9, 17]],
  ['sagres', 'Sagres', 8, 'FARV', 37.00913, -8.92759, 32, 2, -2, 0, 0, 1.015, 2.288, [4.5, 10, 8, 16]],
  ['praia-da-luz', 'Praia da Luz', 8, 'FARB', 37.08371, -8.73209, 34, -1, 0, 0, 0, 0.974, 2.36, [4.4, 10, 10, 20]],
  ['lagos', 'Lagos', 8, 'FARB', 37.09767, -8.66636, 34, 1, 0, 0, 0, 1.013, 2.297, [4.6, 10, 8, 16]],
  ['portimao', 'Portimão', 8, 'FARB', 37.10642, -8.52867, 34, 2, -1, 0, 0, 1.013, 2.296, [4.5, 10, 8, 16]],
  ['armacao-de-pera', 'Armação de Pêra', 8, 'FARB', 37.10008, -8.35932, 37, 2, -2, 0, 0, 0.955, 2.352, [4.5, 9, 9, 19]],
  ['albufeira', 'Albufeira', 8, 'FARC', 37.08367, -8.24966, 60, 1, 0, 0, 0, 1.089, 2.316, [4.2, 9, 10, 18]],
  ['quarteira', 'Quarteira / Vilamoura', 8, 'FARC', 37.06793, -8.10935, 48, 5, -4, 0, 0, 0.942, 2.293, [5.1, 11, 8, 15]],
  ['faro', 'Faro (Ilha de Faro)', 8, 'FARS', 36.96259, -7.86447, 46, 6, -5, 0, 0, 0.992, 2.254, [4.5, 10, 8, 15]],
  ['olhao', 'Olhão (Ria Formosa)', 8, 'FARS', 37.02333, -7.83833, 52, 0, 0, 0, 0, 1.035, 2.232, [5, 10, 9, 17], 'estuario'],
  ['fuseta', 'Fuseta', 8, 'FARS', 37.0462, -7.74272, 34, 0, 1, 0, 0, 0.94, 2.291, [5.2, 10, 9, 17]],
  ['tavira', 'Tavira', 8, 'FARS', 37.1064, -7.62177, 37, 4, -4, 0, 0, 0.976, 2.275, [5, 10, 9, 18]],
  ['manta-rota', 'Manta Rota', 8, 'FARS', 37.16347, -7.51687, 43, -17, 18, 0, 0, 0.898, 2.46, [4.7, 11, 9, 20]],
  ['monte-gordo', 'Monte Gordo', 8, 'FARS', 37.17646, -7.44928, 48, -9, 10, 0, 0, 0.879, 2.565, [4.7, 10, 9, 21]],
  ['vila-real-de-santo-antonio', 'Vila Real de Santo António', 8, 'FARS', 37.18535, -7.41001, 47, -1, 1, 0, 0, 0.964, 2.393, [4.6, 11, 9, 22], 'estuario'],
];

export const SPOTS = RAW.map(([id, name, r, z, lat, lng, shiftMin, hwExtra, lwExtra, hwSlope, lwSlope, scale, offset, acc, mode = 'costa']) => ({
  id, name, region: REGIONS[r], lat, lng,
  marine: { lat, lng },
  tide: { shiftMin, hwExtra, lwExtra, hwSlope, lwSlope, scale, offset, ref: name },
  tideAcc: { meanMin: acc[0], p90Min: acc[1], meanCm: acc[2], p90Cm: acc[3] },
  ipma: Z[z], ipmaSea: Z[z].sea,
  mode,
}));

// endereços antigos (?spot=caparica)
export const TIDE_ACC = {"n": 6725, "meanMin": 4.3, "p90Min": 9.3, "meanCm": 9.9, "p90Cm": 20};

export const ALIASES = { caparica: 'costa-da-caparica', espichel: 'cabo-espichel' };
export const DEFAULT_SPOT = 'setubal';
