// Regras da pesca lúdica no continente (águas marítimas).
// Fontes oficiais, consultadas em 29/11/2026:
//  - DGRM, Regras aplicáveis à pesca lúdica (Portaria n.º 14/2014 e DL 101/2013)
//  - DGRM, Tabela de Tamanhos Mínimos de Captura (versão de 26/02/2026)
//  - DGRM, Tabela de defesos — Continente, águas oceânicas e interiores marítimas (2026)
// As regras mudam: a app mostra sempre a ligação para a fonte e a data de consulta.

export const RULES_CHECKED = '29/11/2026';
export const SRC = {
  regras: 'https://www.dgrm.pt/web/guest/regras-aplicaveis-breve-resumo',
  especies: 'https://www.dgrm.pt/web/guest/especies',
  zonas: 'https://www.dgrm.pt/web/guest/zonas-de-pesca',
  licencas: 'https://www.dgrm.pt/web/guest/licencas',
  tamanhos: 'https://www.dgrm.pt/documents/20143/121101/Tabela+de+Tamanhos+M%C3%ADnimos+de+Captura+26-02-26.pdf/df575e44-0111-1bbe-99aa-f11895a6cb33',
  defesos: 'https://www.dgrm.pt/documents/20143/121101/TABELA_DEFESOS_DGRM_2026-06-18.pdf/b41ad7d3-b490-eccf-17e5-c81e03139697',
  pagina: 'https://www.dgrm.pt/web/guest/coluna-3',
};

// Tamanhos mínimos (DGRM, 26/02/2026) das espécies mais pescadas à cana
export const MIN_SIZES = [
  ['Robalo-legítimo', 'Dicentrarchus labrax', '36 cm'],
  ['Dourada', 'Sparus aurata', '19 cm'],
  ['Sargo legítimo', 'Diplodus sargus', '17 cm'],
  ['Sargo safia', 'Diplodus vulgaris', '17 cm'],
  ['Sargo veado', 'Diplodus cervinus', '27 cm'],
  ['Sargo bicudo', 'Diplodus puntazzo', '22 cm'],
  ['Corvina-legítima', 'Argyrosomus regius', '42 cm'],
  ['Linguados', 'Solea spp.', '24 cm'],
  ['Pargo-legítimo', 'Pagrus pagrus', '20 cm'],
  ['Besugo', 'Pagellus acarne', '18 cm'],
  ['Bica', 'Pagellus erythrinus', '15 cm'],
  ['Ferreira', 'Lithognathus mormyrus', '15 cm'],
  ['Salema', 'Sarpa salpa', '18 cm'],
  ['Salmonete-legítimo', 'Mullus surmuletus', '18 cm'],
  ['Faneca', 'Trisopterus luscus', '17 cm'],
  ['Pescada-branca', 'Merluccius merluccius', '27 cm'],
  ['Juliana, Paloco', 'Pollachius pollachius', '42 cm'],
  ['Congro, Safio', 'Conger conger', '58 cm'],
  ['Tainhas', 'Mugil spp.', '20 cm'],
  ['Sarda, Cavala', 'Scomber spp.', '20 cm'],
  ['Carapau', 'Trachurus spp.', '15 cm'],
  ['Raias', 'Raja spp. e Leucoraja spp.', '60 cm'],
  ['Choco-vulgar', 'Sepia officinalis', '10 cm (manto)'],
  ['Lula-vulgar', 'Loligo vulgaris', '10 cm (manto)'],
  ['Polvo-vulgar', 'Octopus vulgaris', '750 g'],
];

// Espécies de captura e retenção proibidas (resumo; lista completa na DGRM)
export const PROHIBITED = ['Raia curva', 'Raia tairoga', 'Meros', 'Lagostas', 'Lavagante', 'Enguia', 'Galhudo malhado', 'Peixe-lua', 'Sável e savelha', 'Cavalos-marinhos', 'Tubarões protegidos (branco, frade, sardo, zorro, albafar…)', 'Atum-rabilho (salvo autorização)'];

// Defesos por espécie. months: 1–12. area: null = todo o continente; 'pnsacv' = só no PNSACV.
export const DEFESOS = [
  { sp: 'corvina', name: 'Corvina', months: [6], area: null, note: 'Proibida a captura em junho.' },
  { sp: 'sargo', name: 'Sargo legítimo e sargo safia', months: [2], area: 'pnsacv', note: 'Proibida a captura em fevereiro na área do PNSACV.' },
  { sp: null, name: 'Bodião', months: [3, 4, 5], area: 'pnsacv', note: 'Proibida a captura de março a maio na área do PNSACV.' },
  { sp: null, name: 'Juliana (paloco)', months: [1, 2, 3, 4], area: null, note: 'Na pesca lúdica não pode ser retida de 1 de janeiro a 30 de abril (pesca e solta permitida). No resto do ano, máximo 2 por dia.' },
];

// Áreas protegidas com restrições à pesca lúdica
export const AREAS = {
  pnln: { name: 'Parque Natural do Litoral Norte', embarcada: true },
  berlengas: { name: 'Reserva Natural das Berlengas', embarcada: true, note: 'Aplica-se a quem pescar nas Berlengas (ao largo de Peniche).' },
  arrabida: { name: 'Parque Natural da Arrábida / Parque Marinho Luiz Saldanha', embarcada: true, note: 'O parque marinho tem zonas de proteção com regras próprias.' },
  pnsacv: { name: 'Parque Natural do Sudoeste Alentejano e Costa Vicentina (PNSACV)', embarcada: true },
  avencas: { name: 'Área Marinha Protegida das Avencas (Parede)', embarcada: false, note: 'Área marinha protegida perto deste pesqueiro, com regras próprias.' },
};

// pesqueiro -> área e avisos específicos
export const SPOT_RULES = {
  esposende: { area: 'pnln' },
  apulia: { area: 'pnln' },
  peniche: { area: 'berlengas' },
  cascais: { area: 'avencas' },
  'cabo-espichel': { area: 'arrabida' },
  sesimbra: { area: 'arrabida' },
  outao: { area: 'arrabida' },
  'porto-covo': { area: 'pnsacv', near: 'A pesca lúdica é interdita na área designada «Ilha do Pessegueiro», junto a Porto Covo.' },
  'vila-nova-de-milfontes': { area: 'pnsacv' },
  'cabo-sardao': { area: 'pnsacv', banned: 'A pesca lúdica é interdita na área designada «Cabo Sardão» do PNSACV. Confirme os limites exatos antes de pescar.' },
  'zambujeira-do-mar': { area: 'pnsacv' },
  odeceixe: { area: 'pnsacv' },
  arrifana: { area: 'pnsacv', banned: 'A pesca lúdica é interdita na área designada «Arrifana» do PNSACV. Confirme os limites exatos antes de pescar.' },
  carrapateira: { area: 'pnsacv', near: 'Há 100 m de proteção marinha em torno de vários ilhéus da costa vicentina (Pedra da Agulha, Pedra da Galé, Pedra das Gaivotas, Pedra do Gigante).' },
  sagres: { area: 'pnsacv', near: 'A pesca lúdica é interdita na área designada «Ilhotes do Martinhal», em Sagres.' },
};

export const GENERAL = [
  ['Licença', 'Obrigatória (apeada, embarcada, submarina ou geral; diária, mensal ou anual). Tira-se no Multibanco: Pagamentos e Outros Serviços → Estado e Setor Público → Licenciamento de Pesca Lúdica. Isentos: menores de 16 anos acompanhados por titular de licença e apanha à mão sem utensílios.', 'licencas'],
  ['Limite diário', '10 kg por pescador, sem contar o exemplar maior. Pesca submarina: 15 kg. Numa embarcação de recreio com mais de 3 pescadores: 25 kg no total. Mexilhão máx. 3 kg; outros organismos que não sejam peixes nem cefalópodes, máx. 2 kg.', 'especies'],
  ['Marcar o peixe', 'Na pesca apeada e embarcada é obrigatório marcar todos os exemplares com um corte na barbatana caudal antes de sair do local ou desembarcar.', 'especies'],
  ['Tamanhos mínimos', 'É proibido ficar com exemplares abaixo do tamanho mínimo. A tabela está em baixo.', 'tamanhos'],
  ['Onde é proibido', 'Nas águas das concessões balneares durante a época balnear; a menos de 100 m de esgotos sinalizados; em estaleiros e aquaculturas; onde houver placas «Proibido pescar». Pesca embarcada e submarina proibidas nos canais de navegação e barras.', 'zonas'],
  ['Distâncias', 'Em terra, 5 m entre pescadores. Embarcado, 50 m de outras embarcações, artes caladas e mergulhadores. Pesca submarina: 20 m entre praticantes e proibida entre o pôr e o nascer do sol.', 'regras'],
];

export const spotRules = (id) => SPOT_RULES[id] || {};

/** Restrições ativas num dado dia (data em ms, hora de Lisboa já resolvida pelo chamador). */
export function activeRestrictions(spotId, month, weekday) {
  const r = spotRules(spotId);
  const out = [];
  if (r.banned) out.push({ level: 'ban', text: r.banned });
  const area = r.area && AREAS[r.area];
  // embarcada nos parques: de 1 out a 30 mai só de quinta a segunda e feriados (ter/qua proibido)
  if (area?.embarcada && (month >= 10 || month <= 5) && (weekday === 2 || weekday === 3)) {
    out.push({ level: 'boat', text: `Pesca embarcada não autorizada à terça e quarta (exceto feriados) entre 1 de outubro e 30 de maio — ${area.name}. Pesca apeada permitida.` });
  }
  for (const d of DEFESOS) {
    if (!d.months.includes(month)) continue;
    if (d.area && d.area !== r.area) continue;
    out.push({ level: 'defeso', sp: d.sp, text: `Defeso: ${d.name}. ${d.note}` });
  }
  return out;
}
