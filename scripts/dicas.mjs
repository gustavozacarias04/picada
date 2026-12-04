// Dicas de pesca: páginas /dicas/<slug>/ geradas pelo build.
// Regra: só entra o que aparece em pelo menos 3 fontes independentes (fóruns, guias, estudos)
// sem ser contrariado. O que divide os pescadores vai para a caixa «Onde não há acordo».
// Texto original, escrito por nós; as fontes ficam listadas no fim de cada página.
// Revisto a 3/12/2026.

export const DICAS_REVISTO = '3/12/2026';

export const CATS = [
  { id: 'especie', name: 'Por espécie', lead: 'Quando, onde, com que isco e com que montagem.' },
  { id: 'condicoes', name: 'Marés, lua e tempo', lead: 'O que os pescadores concordam sobre maré, lua, vento e hora.' },
  { id: 'tecnica', name: 'Técnicas e montagens', lead: 'Surfcasting, spinning e boia, sem complicar.' },
  { id: 'isco', name: 'Iscos', lead: 'Que isco para cada peixe e como o manter bom.' },
];

// fontes usadas em várias páginas
const S = {
  pesqueiroLua: ['Pesqueiro.pt — influência das luas na pesca', 'https://www.pesqueiro.pt/index.php?topic=5558.0'],
  pesqueiroSpin: ['Pesqueiro.pt — spinning a robalos e sargos', 'https://www.pesqueiro.pt/index.php?topic=7301.0'],
  pesqueiroAmostras: ['Pesqueiro.pt — amostras para começar no spinning de mar', 'https://www.pesqueiro.pt/index.php?topic=3386.0'],
  pesqueiroJornada: ['Pesqueiro.pt — dourada, robalo e sargo na mesma jornada', 'https://www.pesqueiro.pt/index.php?topic=39379.0'],
  pesqueiroCorvina: ['Pesqueiro.pt — corvina', 'https://www.pesqueiro.pt/index.php?topic=1006.0'],
  pesqueiroChocos: ['Pesqueiro.pt — chocos', 'https://www.pesqueiro.pt/index.php?topic=2289.0'],
  pesqueiroSurf: ['Pesqueiro.pt — montagem para surfcasting', 'https://www.pesqueiro.pt/index.php?topic=9164.15'],
  pesqueiroNorte: ['Pesqueiro.pt — surfcasting no Norte', 'https://www.pesqueiro.pt/index.php?topic=15414.0'],
  pesqueiroMinhoca: ['Pesqueiro.pt — como iscar a minhoca', 'https://www.pesqueiro.pt/index.php?topic=1408.0'],
  pesqueiroEngodo: ['Pesqueiro.pt — engodo na pesca aos sargos', 'https://www.pesqueiro.pt/index.php?topic=13954.0'],
  geralBoia: ['GeralForum — sargo, tainha, robalo e dourada à boia', 'https://www.geralforum.com/board/threads/quatro-esp%C3%89cies-sargo-tainha-robalo-e-dourada-uma-s%C3%93-t%C3%89cnica-b%C3%93ia.64646/'],
  geralChoco: ['GeralForum — pesca ao choco de costa', 'https://www.geralforum.com/board/threads/pesca-ao-choco-de-costa.54233/'],
  pescadorCorvina: ['O Sítio do Pescador — corvina no Tejo', 'https://forum.pescador.com.pt/viewtopic.php?t=11374'],
  pescadorPlanos: ['O Sítio do Pescador — montagem para peixes planos', 'https://forum.pescador.com.pt/viewtopic.php?t=3011&start=16'],
  pescatuga: ['Pescatuga (blogue)', 'https://pescatuga.blogspot.com/'],
  katembeChoco: ['Katembe — o choco', 'https://www.katembe.com.pt/choco.htm'],
  katembeLula: ['Katembe — a lula', 'https://www.katembe.com.pt/lula.htm'],
  beicinho: ['Peixe pelo Beicinho — tempo de chocos', 'https://peixepelobeicinho.blogspot.com/2021/02/tempo-de-chocos.html'],
  sopesca: ['Só Pesca — pesca apeada ao choco', 'http://sopesca.blogspot.com/2014/07/pesca-apeada-ao-choco-como-cana.html'],
  tocaapescar: ['Toca a Pescar (blogue)', 'https://tocaapescar.blogs.sapo.pt/2009/09/'],
  ulisboa: ['Universidade de Lisboa — pescarias de corvina no estuário do Tejo', 'https://repositorio.ulisboa.pt/server/api/core/bitstreams/48ac4c2a-8caf-4856-8407-6098b2bc9e84/content'],
  decaRobalo: ['Decathlon — iniciar a pesca do robalo a partir da margem', 'https://conselhos-desportivos.decathlon.pt/como-iniciar-se-a-pesca-de-robalo-a-partir-da-margem'],
  decaEsparideos: ['Decathlon — iniciar a pesca dos esparídeos', 'https://www.decathlon.pt/c/htc/como-iniciar-a-pesca-dos-esparideos_7114226a-9b87-4bd4-b88c-8ba0abd6d3d1'],
  decaIscos: ['Decathlon — escolher iscos de mar', 'https://suporte.decathlon.pt/hc/pt/articles/20924802381585-COMO-ESCOLHER-OS-SEUS-ISCOS-DE-MAR'],
  decaBoia: ['Decathlon — escolher a boia', 'https://www.decathlon.pt/c/htc/como-escolher-a-boia_76ce9ba2-2cca-4b5d-b7ae-c43a76930dd7'],
  pescarBoia: ['Pescar.pt — pesca à bóia', 'https://www.pescar.pt/tecnicas/pesca-a-boia'],
  ppBoia: ['Pesca Portugal — pesca à boia', 'https://pescaportugal.pt/tecnicas/pesca-a-boia'],
  ppSpin: ['Pesca Portugal — spinning', 'https://pescaportugal.pt/tecnicas/spinning'],
  segredos: ['Segredos de Pesca — amostras para o robalo', 'https://www.segredosdepesca.com/blog/5-amostras-indispensaveis-para-robalo'],
  pescaptLinguado: ['Pesca-PT — montagem para linguado', 'https://www.pesca-pt.com/montagens-pesca/montagem-linguado'],
  dgrm: ['DGRM — regras da pesca lúdica', 'https://www.dgrm.pt/web/guest/regras-aplicaveis-breve-resumo'],
  dgrmTam: ['DGRM — tabela de tamanhos mínimos (26/02/2026)', 'https://www.dgrm.pt/documents/20143/121101/Tabela+de+Tamanhos+M%C3%ADnimos+de+Captura+26-02-26.pdf/df575e44-0111-1bbe-99aa-f11895a6cb33'],
  dgrmDef: ['DGRM — tabela de defesos 2026', 'https://www.dgrm.pt/documents/20143/121101/TABELA_DEFESOS_DGRM_2026-06-18.pdf/b41ad7d3-b490-eccf-17e5-c81e03139697'],
  // espanhóis (mesmas espécies, mesma costa atlântica)
  colaviva: ['Colaviva — lubinas na praia', 'https://www.colaviva.com/blog/como-pescar-lubinas-en-la-playa/'],
  guiadepesca: ['Guía de Pesca — lubina', 'https://guiadepesca.es/como-pescar-lubinas-guia-completa'],
  mundopesquero: ['Mundo Pesquero — lubina', 'https://mundopesquero.com/especies/depredadores-costeros/lubina/'],
  pesca10Lubina: ['Pesca10 — lubina ao surfcasting', 'https://pesca10.com/lubina-al-surfcasting/'],
  pesca10Dorada: ['Pesca10 — dorada ao surfcasting', 'https://pesca10.com/dorada-a-surfcasting/'],
  pescarhoy: ['Pescar Hoy — dorada', 'https://pescarhoy.com/especie/dorada'],
  aipecesDorada: ['AiPeces — dorada desde costa', 'https://www.aipeces.com/blog/pesca-de-la-dorada-desde-costa'],
  aipecesSurf: ['AiPeces — começar no surfcasting', 'https://www.aipeces.com/blog/como-empezar-a-pescar-a-surfcasting'],
  haypesca: ['HayPesca — surfcasting', 'https://www.haypesca.es/tecnicas-de-pesca/pesca-al-surfcasting/'],
  pescanews: ['Pesca.news — caranguejo como isco', 'https://www.pesca.news/noticias/51858/cangrejo-el-rey-del-cebo-que-especies-de-peces-pescar-en-el-mar'],
  espuma: ['Aventuras en el Agua — ler a espuma da praia', 'https://aventurasenelagua.cl/especies/como-leer-las-olas-y-la-espuma-de-la-playa-para-saber-donde-se-esconden-los-peces/'],
  // britânicos e irlandeses
  talkBass: ['Talk Sea Fishing — how to catch bass', 'https://www.talkseafishing.co.uk/articles/how-to-catch-bass.24935/'],
  talkConger: ['Talk Sea Fishing — shore fishing for conger', 'https://talkseafishing.co.uk/articles/shore-fishing-for-conger.15317'],
  worldRough: ['World Sea Fishing (fórum) — pescar com mar muito forte', 'https://www.worldseafishing.com/threads/is-fishing-any-good-when-its-really-rough.155542/'],
  seaanglerBass: ['Sea Angler — robalos grandes da costa', 'https://www.seaangler.co.uk/fishing-tips/advanced/alan-yates-on-how-to-catch-big-bass-from-the-shore/'],
  seaanglerMack: ['Sea Angler — três métodos para a cavala', 'https://www.seaangler.co.uk/fishing-tips/advanced/fishing-for-mackerel-three-great-methods/'],
  tronix: ['Tronixpro — robalo em fundo de pedra', 'https://tronixpro.com/rough-ground-bass-fishing'],
  anglinghub: ['The Angling Hub — robalo para principiantes', 'https://theanglinghub.com/blogs/news/sea-fishing-for-bass'],
  bsfMack: ['British Sea Fishing — penas e sabikis', 'https://britishseafishing.co.uk/fishing-tactics/fishing-with-feathers-and-daylights/'],
  advMack: ['Advnture — como apanhar cavala', 'https://www.advnture.com/how-to/mackerel-fishing-tips'],
  saiMullet: ['Sea Angling Ireland (fórum) — engodar para a tainha', 'https://www.sea-angling-ireland.org/forum/viewtopic.php?p=165684'],
  saiConger: ['Sea Angling Ireland (fórum) — táticas para o safio', 'https://www.sea-angling-ireland.org/forum/viewtopic.php?p=272930'],
  adConger: ['Angling Direct — guia do safio', 'https://www.anglingdirect.co.uk/species-guide/conger-eel-conger-conger'],
  // gerais
  fwgCongro: ['Fishing World Guide — congro', 'https://www.fishingworldguide.com/pt/fish/congro'],
  fwgSargo: ['Fishing World Guide — sargo', 'https://www.fishingworldguide.com/pt/fish/sargo'],
  fwgBoia: ['Fishing World Guide — pesca à boia', 'https://www.fishingworldguide.com/pt/techniques/float-fishing'],
  codidact: ['Outdoors Codidact — melhor isco para o sargo', 'https://outdoors.codidact.com/q/55646'],
  mareaovivo: ['Maré ao Vivo — como pescar corvina', 'https://mareaovivo.com/dicas/como-pescar-corvina'],
  sportfishing: ['Sport Fishing — fases da lua', 'https://www.sportfishingmag.com/how-moon-phase-affects-fishing-success/'],
  fisherman: ['The Fisherman — a lua conta', 'https://www.thefisherman.com/article/in-the-surf-the-moons-matter/?region=new_england'],
  fieldMoon: ['Field & Stream — lua e robalo-riscado', 'https://www.fieldandstream.com/fishing/fish-moon-phases-striped-bass/'],
  portojofre: ['Porto Jofre — pesca, marés e luas', 'https://www.portojofre.com.br/site/pesca/'],
  odTides: ['Outdoor Life — que marés são melhores', 'https://outdoorlife.com/fishing/what-tides-are-best-for-fishing'],
  tmfTide: ['Take Me Fishing — a melhor maré', 'https://www.takemefishing.org/how-to-fish/when-to-fish/best-tide-to-fish/'],
  swsTides: ['Salt Water Sportsman — pescar as marés', 'https://www.saltwatersportsman.com/how-to-read-inshore-tides'],
  fbTides: ['FishingBooker — horas e marés', 'https://fishingbooker.com/blog/?p=76754'],
  guidesly: ['Guidesly — pesca de praia', 'https://guidesly.com/fishing/blog/surf-fishing-techniques-catching-fish-from-the-shore'],
  fmGreen: ['The Fisherman — água branca e água verde', 'https://www.thefisherman.com/?p=29492'],
  coros: ['COROS — robalo da costa e marés', 'https://coros.com/es/stories/coros-fishing/shore-seabass-fishing-understanding-tides'],
  iscabox: ['Iscabox — surfcasting', 'https://www.iscabox.com/blog/tecnicas/por-ambiente/arremesso-praia-guia'],
  beicinhoPressao: ['Peixe pelo Beicinho — pressão atmosférica', 'https://peixepelobeicinho.blogspot.com/2020/12/a-influencia-da-pressao-atmosferica-na.html'],
};

const ul = (items) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`;

// ---------- páginas ----------
export const DICAS = [
  // ===== Espécies =====
  { slug: 'como-pescar-robalo', cat: 'especie', sp: 'robalo',
    title: 'Como pescar robalo da costa',
    seo: 'Como pescar robalo: maré, hora, isco e amostras',
    desc: 'Quando e onde pescar robalo em Portugal: espuma, água com cor, alvorada e noite, maré a mexer, iscos e amostras. Só o que muitos pescadores confirmam.',
    short: 'O robalo come mais com <b>pouca luz</b> (alvorada, ocaso e noite), em <b>mar mexido com espuma e água um pouco turva</b>, e com a <b>maré a correr</b>. Procura-o perto, na orla da espuma junto a pedras, valas e fozes. Não precisas de lançar longe.',
    sections: [
      ['Quando', ul([
        '<b>Alvorada e ocaso</b> são as horas mais citadas. De noite também rende, sobretudo nas praias.',
        '<b>Mar mexido, com espuma e água com alguma cor</b>: o robalo caça mais perto da costa e desconfia menos. Os dias a seguir a um temporal, com o mar ainda mexido mas pescável, aparecem muitas vezes como os melhores.',
        '<b>Mar chão e água limpa</b> é o pior cenário de dia. Se for assim, aposta na noite ou nas primeiras horas da manhã.',
      ])],
      ['Onde', ul([
        'Na <b>orla da espuma</b>, onde a onda perde força junto a pedras e baixios. O erro mais comum é lançar para lá disso, onde ele quase nunca está.',
        'Valas e canais da praia, fozes de rios e ribeiras, pontas de pedra e molhes com corrente.',
        'Em estuários (Tejo, Sado, Ria Formosa), junto a canais com corrente forte.',
      ])],
      ['Com que isco', ul([
        'Natural: minhoca e casulo, sardinha, caranguejo, choco e lula. Para robalos grandes, muitos preferem iscos grandes.',
        'Amostras: de superfície em pouca água e com pouca luz; vinis para sondar zonas mais fundas.',
        'Cores: naturais em água limpa, cores vivas em água suja.',
      ])],
      ['Material', ul([
        'Spinning: cana de 2,70 a 3,00 m, carreto 3000–4000, multifilamento com ponta de fluorocarbono.',
        'Fundo: montagem simples com um ou dois anzóis e chumbada que segure com a ondulação.',
        'Travão bem regulado. O robalo dá arrancadas fortes junto às pedras.',
      ])],
    ],
    nodeal: 'Qual a melhor fase da maré. Uns juram pela primeira hora da enchente depois da baixa-mar, outros pelas duas horas à volta da preia-mar, e há quem pesque melhor na vazante. Todos concordam numa coisa: <b>maré parada é a pior altura</b>. Testa no teu pesqueiro e regista.',
    safety: 'Mar mexido é bom para o robalo e perigoso para ti. Em pedra, usa colete, não vires as costas ao mar e não pises zonas molhadas pela espuma.',
    picada: 'Na Picada, o robalo sobe na nota com <b>ondas entre 0,7 e 2 m</b>, maré a correr e pouca luz. Escolhe o pesqueiro e vê a hora com melhor nota.',
    faq: [
      ['Qual a melhor hora para pescar robalo?', 'Alvorada, ocaso e noite, com o mar mexido e a maré a correr. De dia, com mar chão e água limpa, é difícil.'],
      ['Qual o tamanho mínimo do robalo?', '36 cm (DGRM, tabela de 26/02/2026). Abaixo disso volta à água.'],
      ['Qual o melhor isco para robalo?', 'Minhoca, casulo, sardinha, caranguejo, choco ou lula. Em spinning, amostras de superfície com pouca luz e vinis em zonas mais fundas.'],
    ],
    src: [S.pesqueiroSpin, S.pesqueiroAmostras, S.decaRobalo, S.decaIscos, S.segredos, S.ppSpin, S.colaviva, S.guiadepesca, S.mundopesquero, S.pesca10Lubina, S.talkBass, S.worldRough, S.tronix, S.anglinghub, S.seaanglerBass, S.coros, S.espuma, S.dgrmTam] },

  { slug: 'como-pescar-sargo', cat: 'especie', sp: 'sargo',
    title: 'Como pescar sargo',
    seo: 'Como pescar sargo: isco, boia, engodo e melhor altura',
    desc: 'Pesca ao sargo em Portugal: junto às pedras, com crustáceos e bivalves, à boia com engodo ou ao fundo. Época, montagem e tamanho mínimo.',
    short: 'O sargo vive <b>colado às pedras</b> e come sobretudo <b>crustáceos e bivalves</b>: caranguejo (pilado), mexilhão, camarão, casulo. Pesca-se à boia com engodo ou ao fundo junto às rochas, com o <b>travão firme</b> para não o deixares entrar nas pedras.',
    sections: [
      ['Quando', ul([
        'Alvorada e ocaso, e à noite em surfcasting.',
        'Mar com alguma ondulação e espuma junto às pedras costuma ajudar. Com mar chão, procura água mais funda.',
      ])],
      ['Onde', ul([
        'Rochas, molhes, pontões e praias com pedra misturada na areia.',
        'É um peixe territorial: se apanhaste um num sítio, há mais por perto.',
      ])],
      ['Isco e engodo', ul([
        'Caranguejo (pilado), mexilhão, camarão, casulo, ganso, berbigão.',
        'Vê o que há nas pedras desse pesqueiro: o isco local costuma ser o melhor.',
        'Engodo grosso e pesado que vá ao fundo depressa (mexilhão ou camarão pisado). Engoda sempre do mesmo ponto.',
      ])],
      ['Montagem', ul([
        'À boia: isco perto do fundo; começa fundo e vai subindo até encontrar o peixe.',
        'Ao fundo: chumbada leve, que role pouco, e um só anzol junto às pedras.',
        'Anzol fino mas forte, e linha de nylon para começar: estica e perdoa as arrancadas.',
        'Ferra logo ao primeiro toque firme e mantém o peixe longe das pedras.',
      ])],
    ],
    nodeal: 'O sargo pesca-se de dia ou de noite? Há bons relatos dos dois. A noite aparece mais em surfcasting de praia; de dia rende mais à boia, nas pedras, com engodo.',
    picada: 'Na Picada, o sargo sobe com <b>ondas de 0,6 a 1,8 m</b> e maré a correr. Atenção: em fevereiro está em <b>defeso na Costa Vicentina e Sudoeste Alentejano</b> (PNSACV).',
    faq: [
      ['Qual o melhor isco para sargo?', 'Crustáceos e bivalves: caranguejo (pilado), mexilhão, camarão, casulo, ganso, berbigão.'],
      ['Qual o tamanho mínimo do sargo?', 'Sargo legítimo e safia: 17 cm. Sargo bicudo: 22 cm. Sargo veado: 27 cm (DGRM, 26/02/2026).'],
      ['O sargo tem defeso?', 'Em fevereiro, o sargo legítimo e o sargo safia não podem ser capturados na área do PNSACV (Sudoeste Alentejano e Costa Vicentina).'],
    ],
    src: [S.pesqueiroSpin, S.pesqueiroEngodo, S.geralBoia, S.pescatuga, S.decaEsparideos, S.decaIscos, S.fwgSargo, S.codidact, S.pescarBoia, S.dgrmTam, S.dgrmDef] },

  { slug: 'como-pescar-dourada', cat: 'especie', sp: 'dourada',
    title: 'Como pescar dourada',
    seo: 'Como pescar dourada: caranguejo, maré e material fino',
    desc: 'Pesca à dourada em Portugal: rias, estuários e praias calmas, caranguejo como isco rei, maré a mexer e material leve. Época e tamanho mínimo.',
    short: 'A dourada é <b>desconfiada</b>: material leve e linha fina. O isco mais consensual é o <b>caranguejo</b>. Pesca-se em rias, estuários e praias calmas, com a <b>maré a mexer</b> (sobretudo a enchente), e nos meses de <b>água quente</b>.',
    sections: [
      ['Quando', ul([
        'Do fim da primavera ao outono, com a água quente.',
        'As primeiras horas da enchente e da vazante. Com a maré parada, quase deixa de comer.',
        'De dia rende bem; ao amanhecer e ao fim da tarde, melhor ainda.',
      ])],
      ['Onde', ul([
        'Rias e estuários (Sado, Tejo, Ria Formosa, Ria de Aveiro), canais e bancos de mexilhão e ostra.',
        'Praias calmas e o primeiro degrau da areia, onde a onda deixa o alimento.',
      ])],
      ['Isco', ul([
        '<b>Caranguejo</b>: o mais citado, sobretudo para douradas grandes. Ata-se pela carapaça.',
        'Alternativas: lingueirão (navalha), camarão, mexilhão, casulo, ganso, berbigão.',
        'Isco fresco faz diferença. Guarda-o fresco e húmido.',
      ])],
      ['Montagem', ul([
        'Ponteira sensível e linha fina (0,22–0,25 mm na ponta). Nylon para começar.',
        'Anzol forte: a dourada esmaga o isco com os dentes.',
        'Deixa-a levar o isco antes de ferrar. Ferrar logo ao primeiro toque costuma falhar.',
      ])],
    ],
    nodeal: 'Enchente ou vazante? A enchente é a mais citada, mas há quem tenha os melhores dias na vazante. O que não se discute: maré parada é fraca.',
    picada: 'Na Picada, a dourada sobe com <b>mar calmo (até 1 m)</b>, maré a encher e água entre 15 e 26 °C. Nos estuários, vê Setúbal, Lisboa, Olhão ou Vila Real de Santo António.',
    faq: [
      ['Qual o melhor isco para dourada?', 'Caranguejo, sobretudo para douradas grandes. Lingueirão, camarão e mexilhão também funcionam.'],
      ['Qual a melhor maré para a dourada?', 'As primeiras horas da enchente (e da vazante). Com a maré parada, a dourada quase não come.'],
      ['Qual o tamanho mínimo da dourada?', '19 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.decaEsparideos, S.pesqueiroJornada, S.pescarhoy, S.aipecesDorada, S.pesca10Dorada, S.haypesca, S.pescanews, S.decaIscos, S.dgrmTam] },

  { slug: 'como-pescar-corvina', cat: 'especie', sp: 'corvina',
    title: 'Como pescar corvina',
    seo: 'Como pescar corvina: noite, estuários e isco de choco',
    desc: 'Pesca à corvina em Portugal: à noite, em fozes e canais de estuário, com choco, lula, sardinha ou camarão vivo. Época, montagem forte e defeso de junho.',
    short: 'A corvina come sobretudo <b>de noite</b>, em <b>fozes e canais de estuário</b> com corrente. Os iscos mais citados são <b>choco, lula, sardinha e camarão vivo</b>. Pede material forte e paciência.',
    sections: [
      ['Quando', ul([
        'Fim da primavera e verão (julho a setembro). <b>Em junho está em defeso</b>.',
        'À noite. Ao amanhecer e ao anoitecer também há boas horas.',
        'Marés grandes (vivas), com corrente forte, aparecem muitas vezes ligadas às melhores noites.',
      ])],
      ['Onde', ul([
        'Fozes e canais dos estuários: Tejo, Sado, Guadiana, Mira.',
        'Praias junto a fozes, quando a corvina entra para caçar.',
      ])],
      ['Isco', ul([
        'Choco e lula (inteiros ou em tiras), sardinha, cavala, camarão vivo.',
        'No Tejo, muitos iscam o choco com a cabeça para baixo: é por onde a corvina ataca.',
      ])],
      ['Material', ul([
        'Fundo pesado: cana forte, linha grossa, anzol grande e forte.',
        'A corvina dá picadas lentas. Deixa-a levar o isco e ferra com firmeza.',
      ])],
    ],
    nodeal: 'Qual o melhor momento da maré: corrente forte ou a virada? Há relatos bons dos dois. Experimenta as horas à volta da mudança da maré numa noite de marés vivas.',
    picada: 'Na Picada, a corvina sobe <b>à noite</b>, com a maré a correr e água acima de 16 °C. Em junho a nota fica a zero por causa do defeso.',
    faq: [
      ['Quando se pesca a corvina?', 'De julho a setembro, à noite, em fozes e canais de estuário. Em junho está em defeso.'],
      ['Qual o melhor isco para corvina?', 'Choco e lula, sardinha, cavala e camarão vivo.'],
      ['Qual o tamanho mínimo da corvina?', '42 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.pesqueiroCorvina, S.pescadorCorvina, S.tocaapescar, S.ulisboa, S.mareaovivo, S.dgrmTam, S.dgrmDef] },

  { slug: 'como-pescar-linguado', cat: 'especie', sp: 'linguado',
    title: 'Como pescar linguado',
    seo: 'Como pescar linguado: surfcasting à noite com minhoca',
    desc: 'Pesca ao linguado em Portugal: praias de areia à noite, minhoca e casulo, anzóis pequenos e montagem junto ao fundo. Tamanho mínimo.',
    short: 'O linguado pesca-se <b>à noite</b>, em <b>praias de areia</b>, com <b>minhoca ou casulo</b> em anzóis pequenos e a montagem a <b>arrastar na areia</b>. Muitas vezes está perto: não é preciso lançar longe.',
    sections: [
      ['Quando', ul([
        'À noite, e ao anoitecer.',
        'Mar calmo a moderado. Com mar muito forte, a montagem não fica parada.',
      ])],
      ['Onde', ul([
        'Praias de areia e fundos de areia e lodo, em costa aberta e estuário.',
        'Valas e a primeira linha de rebentação.',
      ])],
      ['Isco', ul([
        'Minhoca, casulo e ganso. Isco fino e comprido, bem esticado no anzol.',
        'Iscar a minhoca um pouco abaixo da cabeça mantém-na viva mais tempo.',
      ])],
      ['Montagem', ul([
        'Anzóis pequenos a médios (n.º 1 a 4).',
        'Estralhos junto à chumbada, para o isco ficar encostado à areia.',
      ])],
    ],
    nodeal: 'Tamanho do anzol: há quem use n.º 6 e quem defenda n.º 1 a 2 para o peixe não engolir o anzol. A maioria fica entre o 1 e o 4.',
    picada: 'Na Picada, o linguado sobe <b>à noite</b>, com ondas até 1,3 m. Vê a melhor janela noturna no teu pesqueiro.',
    faq: [
      ['Qual a melhor hora para pescar linguado?', 'À noite e ao anoitecer, em praias de areia com mar calmo a moderado.'],
      ['Qual o melhor isco para linguado?', 'Minhoca, casulo e ganso, em anzóis pequenos.'],
      ['Qual o tamanho mínimo do linguado?', '24 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.pesqueiroNorte, S.pesqueiroMinhoca, S.pescadorPlanos, S.pescaptLinguado, S.decaIscos, S.dgrmTam] },

  { slug: 'como-pescar-choco', cat: 'especie', sp: 'choco',
    title: 'Como pescar choco',
    seo: 'Como pescar choco à toneira: época, recolha e locais',
    desc: 'Pesca ao choco em Portugal: de fevereiro a maio, com toneira junto ao fundo em estuários, portos e baías calmas. Recolha lenta e tamanho mínimo.',
    short: 'A época do choco vai de <b>fevereiro a maio</b>, mais tarde no Algarve. Pesca-se com <b>toneira puxada devagar junto ao fundo</b>, em <b>águas calmas e limpas</b> de estuários, portos e baías, de dia.',
    sections: [
      ['Quando', ul([
        'Fevereiro a maio, quando o choco vem à costa desovar. No Algarve aparece mais tarde (maio–junho).',
        'De dia, com água calma e limpa.',
      ])],
      ['Onde', ul([
        'Estuários (o Sado é famoso), portos, marinas e baías abrigadas.',
      ])],
      ['Como', ul([
        'O choco está junto ao fundo e raramente sobe mais de um metro. Recolha <b>lenta</b>, com pausas, sem deixar a toneira prender no fundo.',
        'Para a toneira descer mais depressa, junta um chumbo pequeno (1 a 20 g).',
        'Ao sentir peso, recolhe sem parar e sem esticões.',
      ])],
    ],
    picada: 'Na Picada, o choco sobe de <b>março a maio</b>, de dia e com mar calmo. Vê Setúbal ou Olhão.',
    faq: [
      ['Quando é a época do choco?', 'De fevereiro a maio. No Algarve, um pouco mais tarde.'],
      ['Como se pesca o choco?', 'Com toneira, recolhida devagar e junto ao fundo, em águas calmas e limpas.'],
      ['Qual o tamanho mínimo do choco?', '10 cm de manto (DGRM, 26/02/2026).'],
    ],
    src: [S.pesqueiroChocos, S.geralChoco, S.katembeChoco, S.beicinho, S.sopesca, S.dgrmTam] },

  { slug: 'como-pescar-lula', cat: 'especie', sp: 'lula',
    title: 'Como pescar lula',
    seo: 'Como pescar lula: toneira, noite e luz',
    desc: 'Pesca à lula em Portugal: à noite em molhes e portos iluminados, ao ocaso e à alvorada, com toneira. Como recolher sem a perder.',
    short: 'A lula pesca-se com <b>toneira</b>, ao <b>ocaso, à noite e à alvorada</b>, em <b>molhes e portos com luz</b>. Deixa a toneira descer sem tocar no fundo e, quando sentires peso, <b>recolhe sem parar e sem esticões</b>: os tentáculos rasgam.',
    sections: [
      ['Quando', ul([
        'A mudança de luz (ocaso e alvorada) e a noite.',
        'Mar calmo e água limpa.',
      ])],
      ['Onde', ul([
        'Molhes, portos e marinas iluminados: a luz junta o peixe pequeno e a lula vem atrás.',
        'Embarcado, com luz, sobre fundos de areia.',
      ])],
      ['Como', ul([
        'Lança, deixa descer sem tocar no fundo e recolhe com toques curtos e pausas.',
        'À noite, toneiras claras ou fluorescentes.',
        'Com a lula presa, recolha contínua e suave.',
        'Não apontes a lanterna para a água: espanta o peixe.',
      ])],
    ],
    nodeal: 'A época. Há quem aponte a primavera e o verão, e há quem tenha as melhores noites no outono e no inverno. Depende muito da zona. Os pescadores locais e a comunidade são a melhor pista.',
    picada: 'Na Picada, a lula sobe <b>à noite</b>, com mar calmo e água limpa.',
    faq: [
      ['Qual a melhor hora para pescar lula?', 'Ao ocaso, à noite e à alvorada, em locais com luz.'],
      ['Como recolher a lula sem a perder?', 'Recolha contínua, sem parar e sem esticões. Os tentáculos rasgam com facilidade.'],
      ['Qual o tamanho mínimo da lula?', '10 cm de manto (DGRM, 26/02/2026).'],
    ],
    src: [S.katembeLula, ['Papasiri — pesca de lula', 'https://blog.papasiri.com/dicas-infaliveis-para-pesca-de-lula/'], ['Pesca na Praia — pesca de lula', 'https://pescanapraia.com/blog/tudo-sobre-a-pesca-de-lula'], ['Guia Pesca Esportiva — lula em píer e costão', 'https://guiapescaesportiva.com.br/blog/pesca-de-lula-no-pier-costao-eging/'], S.dgrmTam] },

  { slug: 'como-pescar-cavala-e-carapau', cat: 'especie', sp: 'cavala',
    title: 'Como pescar cavala e carapau',
    seo: 'Como pescar cavala e carapau: sabiki, molhes e verão',
    desc: 'Pesca à cavala e ao carapau em Portugal: cardumes de verão, sabiki ou penas a partir de molhes com água funda. Também servem de isco.',
    short: 'Cavala e carapau andam em <b>cardume</b> e chegam à costa no <b>verão e início do outono</b>. Pesca-se com <b>sabiki ou penas</b>, a partir de <b>molhes com água funda</b>, de manhã cedo e ao fim da tarde.',
    sections: [
      ['Quando', ul([
        'Verão e início do outono.',
        'Manhã cedo e fim da tarde. Com luz artificial, também à noite.',
      ])],
      ['Onde', ul([
        'Molhes e portos com água funda, perto da estrutura. Não é preciso lançar longe.',
        'Embarcado, onde houver pássaros a mergulhar ou água a ferver.',
      ])],
      ['Como', ul([
        'Sabiki ou penas com chumbada no fim, a subir e descer a ponta da cana.',
        'Em dias fracos, um pedaço de peixe ou lula nos anzóis ajuda.',
        'Com vários peixes ao mesmo tempo, mantém a linha tensa para não enredar.',
      ])],
      ['Também é isco', '<p>Cavala e carapau frescos estão entre os melhores iscos para corvina, safio e robalo. Apanhar o isco no dia vale a pena.</p>'],
    ],
    picada: 'Na Picada, cavala e carapau sobem de <b>junho a setembro</b>, com pouca ondulação, ao amanhecer e ao ocaso.',
    faq: [
      ['Quando aparecem a cavala e o carapau?', 'No verão e início do outono, em cardumes junto à costa.'],
      ['Como pescar cavala do molhe?', 'Com sabiki ou penas e uma chumbada no fim, a subir e descer a cana.'],
      ['Qual o tamanho mínimo?', 'Cavala e sarda: 20 cm. Carapau: 15 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.seaanglerMack, S.bsfMack, S.advMack, ['Wikipedia — sabiki', 'https://en.wikipedia.org/wiki/Sabiki'], S.dgrmTam] },

  { slug: 'como-pescar-safio', cat: 'especie', sp: 'safio',
    title: 'Como pescar safio (congro)',
    seo: 'Como pescar safio (congro): noite, molhes e isco de peixe',
    desc: 'Pesca ao safio ou congro em Portugal: à noite, entre pedras e molhes, com cavala, sardinha ou lula fresca e material forte.',
    short: 'O safio (congro) come <b>à noite</b>, <b>entre pedras, molhes e portos</b>. Isco de <b>peixe fresco</b> (cavala, sardinha) ou lula, no fundo, perto da toca. Material forte, e <b>não o deixes voltar à toca</b>.',
    sections: [
      ['Quando', ul([
        'À noite. De dia só os pequenos, e em água turva.',
      ])],
      ['Onde', ul([
        'Molhes, portos com luz, pedras e destroços: precisa de tocas.',
      ])],
      ['Isco e montagem', ul([
        'Cavala, sardinha ou lula, frescas, no fundo.',
        'Linha forte e terminal resistente: o safio esfrega a linha nas pedras.',
        'Deixa-o levar o isco antes de ferrar e, logo a seguir, pressão constante para o tirar da toca.',
        'Luvas e cuidado ao soltar: morde.',
      ])],
    ],
    picada: 'Na Picada, o safio sobe <b>à noite</b>, de outubro a março.',
    faq: [
      ['Quando se pesca o safio?', 'À noite, em molhes, portos e pedras.'],
      ['Qual o melhor isco para safio?', 'Peixe fresco (cavala, sardinha) ou lula.'],
      ['Qual o tamanho mínimo do safio?', '58 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.fwgCongro, S.talkConger, S.saiConger, S.adConger, S.dgrmTam] },

  { slug: 'como-pescar-tainha', cat: 'especie', sp: 'tainha',
    title: 'Como pescar tainha',
    seo: 'Como pescar tainha: boia, pão e engodo',
    desc: 'Pesca à tainha em portos, estuários e rias: boia, engodo de pão ou sardinha, linha fina e anzol pequeno.',
    short: 'A tainha pesca-se <b>à boia</b>, em <b>portos, estuários e rias calmas</b>, com <b>engodo</b> de pão ou sardinha e <b>material fino</b>: linha leve, anzol pequeno, boia sensível. O engodo é o que faz a pescaria.',
    sections: [
      ['Quando', ul([
        'Quase todo o ano, com mais atividade nos meses quentes.',
        'De dia, com água calma.',
      ])],
      ['Onde', ul([
        'Portos, marinas, molhes abrigados, estuários e rias.',
        'Em portos, junto aos sítios onde se lava peixe ou se deita comida.',
      ])],
      ['Como', ul([
        'Engoda primeiro: pão amassado ou sardinha pisada, um pouco de cada vez, no mesmo sítio.',
        'Linha fina, anzol pequeno e boia leve com pouco chumbo.',
        'Isco: miolo de pão, massa, sardinha.',
        'A tainha costuma andar a meia-água: ajusta a profundidade.',
      ])],
    ],
    picada: 'Na Picada, a tainha sobe com <b>mar calmo e maré a encher</b>, de dia.',
    faq: [
      ['Qual o melhor isco para tainha?', 'Pão (miolo ou massa) e sardinha, com engodo do mesmo.'],
      ['Que material usar para tainha?', 'Linha fina, anzol pequeno e boia leve. É um peixe desconfiado.'],
      ['Qual o tamanho mínimo da tainha?', '20 cm (DGRM, 26/02/2026).'],
    ],
    src: [S.geralBoia, S.pescarBoia, S.saiMullet, ['Sea Angling Ireland (fórum) — pesca à tainha', 'https://sea-angling-ireland.org/forum/viewtopic.php?p=70045'], S.fwgBoia, S.dgrmTam] },

  // ===== Marés, lua e tempo =====
  { slug: 'melhor-mare-para-pescar', cat: 'condicoes',
    title: 'Qual a melhor maré para pescar?',
    seo: 'Qual a melhor maré para pescar? Enchente, vazante e marés vivas',
    desc: 'O que os pescadores concordam sobre a maré: água a mexer é melhor que maré parada, marés vivas trazem mais corrente, e cada pesqueiro tem a sua hora.',
    short: 'A regra mais consensual é simples: <b>maré a mexer é melhor que maré parada</b>. A corrente arrasta alimento e põe o peixe a comer. Na costa, as horas mais citadas são a <b>enchente</b> e as <b>horas à volta da preia-mar</b>. Mas cada pesqueiro tem a sua hora.',
    sections: [
      ['O que quase todos dizem', ul([
        '<b>Maré parada (estofa) é a pior altura</b> na maior parte dos sítios.',
        '<b>Marés vivas</b> (lua nova e cheia) trazem mais corrente e mais água a mexer. <b>Marés mortas</b> (quarto crescente e minguante) têm menos.',
        'Na praia, a enchente traz o peixe para perto. Na vazante, ele acompanha a água para fora.',
        'Cada pesqueiro é diferente. Quem regista as saídas acaba por descobrir a sua hora.',
      ])],
      ['Por espécie', ul([
        '<a href="dicas/como-pescar-robalo/">Robalo</a>, <a href="dicas/como-pescar-sargo/">sargo</a> e <a href="dicas/como-pescar-corvina/">corvina</a>: maré a correr.',
        '<a href="dicas/como-pescar-dourada/">Dourada</a> e <a href="dicas/como-pescar-tainha/">tainha</a>: a enchente é a mais apontada.',
        '<a href="dicas/como-pescar-choco/">Choco</a>, <a href="dicas/como-pescar-lula/">lula</a> e <a href="dicas/como-pescar-safio/">safio</a>: a maré pesa menos. Para o safio, alguns preferem a estofa, porque a montagem fica parada junto à toca.',
      ])],
    ],
    nodeal: 'Qual a hora exata. Primeira hora da enchente, duas horas antes e depois da preia-mar, ou início da vazante: cada uma tem defensores. Marés vivas são melhores em pedra para uns e demasiado fortes para outros. A única regra segura é evitar a maré parada.',
    picada: 'A nota da Picada dá <b>35% de cada hora ao movimento da maré</b>: quanto mais a água corre, mais sobe. As marés de cada pesqueiro têm um erro medido de cerca de 4 minutos (<a href="precisao/">ver precisão</a>).',
    faq: [
      ['Qual a melhor maré para pescar?', 'A maré a mexer. Na costa, a enchente e as horas à volta da preia-mar são as mais citadas. A maré parada costuma ser a pior.'],
      ['É melhor pescar na enchente ou na vazante?', 'A enchente é a mais apontada na praia, porque traz o peixe para perto. Mas há pesqueiros que rendem mais na vazante.'],
      ['O que são marés vivas e marés mortas?', 'Marés vivas acontecem com lua nova e cheia: mais amplitude e mais corrente. Marés mortas acontecem nos quartos: menos amplitude e menos corrente.'],
    ],
    src: [S.odTides, S.tmfTide, S.swsTides, S.fbTides, S.haypesca, S.pesqueiroLua, S.pesqueiroJornada, S.talkBass, S.tronix, S.fieldMoon] },

  { slug: 'a-lua-influencia-a-pesca', cat: 'condicoes',
    title: 'A lua influencia a pesca?',
    seo: 'A lua influencia a pesca? O que se sabe e o que não',
    desc: 'A lua manda nas marés vivas e mortas, isso é certo. Se muda a pesca para além disso, os pescadores não estão de acordo. O que se sabe e o que não.',
    short: '<b>Sim, através das marés</b>: lua nova e cheia dão marés vivas, com mais corrente. Para além disso, <b>não há acordo</b>. Pescadores experientes apontam padrões diferentes conforme o sítio e a espécie.',
    sections: [
      ['O que é certo', ul([
        'Lua nova e cheia → <b>marés vivas</b>: maior amplitude e mais corrente.',
        'Quarto crescente e minguante → <b>marés mortas</b>: menos amplitude e menos corrente.',
        'A luz conta para algumas espécies: a lula procura a luz, e alguns predadores preferem noites escuras.',
      ])],
      ['Por isso', ul([
        'Olha primeiro para a <a href="dicas/melhor-mare-para-pescar/">maré</a>, depois para a lua.',
        'Os dias à volta da lua nova e cheia são bons para quem procura corrente (robalo em pedra, corvina).',
        'As marés mortas são mais fáceis para pescar ao fundo com pouco chumbo.',
      ])],
    ],
    nodeal: 'Lua cheia ou lua nova? Há pescadores com pesqueiros que «só dão na nova» e outros que juram pela cheia, com as mesmas marés. Há quem diga que as melhores luas são as de quarto, com menos corrente. As revistas e os fóruns concordam numa coisa: <b>não há uma regra para todos</b>.',
    picada: 'A nota diária da Picada dá <b>35% à fase da lua</b>, sobretudo porque marca as marés vivas. Estamos a medir com as publicações da <a href="comunidade/">comunidade</a> se isso acerta, e mostramos o resultado em <a href="precisao/">Quanto acertamos</a>.',
    faq: [
      ['A lua influencia a pesca?', 'Sim, através das marés: lua nova e cheia dão marés vivas. Para além disso, os pescadores não estão de acordo.'],
      ['Qual a melhor lua para pescar?', 'Não há uma melhor para todos. Lua nova e cheia dão mais corrente. Há pesqueiros e espécies que rendem mais em cada fase.'],
    ],
    src: [S.pesqueiroLua, S.sportfishing, S.fisherman, S.fieldMoon, S.portojofre, ['Tábua de Marés — tipos de marés', 'https://tabuademares.com/mares/tipos-mares']] },

  { slug: 'melhor-tempo-para-pescar-no-mar', cat: 'condicoes',
    title: 'Que tempo é bom para pescar no mar?',
    seo: 'Melhor tempo para pescar no mar: vento, ondas e água turva',
    desc: 'Mar mexido ou mar chão? Água turva ou limpa? O que os pescadores concordam sobre vento, ondulação e cor da água para cada espécie.',
    short: 'Depende do peixe. <b>Robalo e sargo</b> gostam de <b>mar mexido, espuma e água com alguma cor</b>. <b>Dourada, choco, lula e tainha</b> preferem <b>mar calmo e água limpa</b>. Vento moderado ajuda; vento forte torna a pesca perigosa e a montagem não fica no sítio.',
    sections: [
      ['Mar mexido e água com cor', ul([
        'Bom para <a href="dicas/como-pescar-robalo/">robalo</a> e <a href="dicas/como-pescar-sargo/">sargo</a>: a espuma esconde-os e solta alimento.',
        'Os dias a seguir a um temporal, com o mar ainda mexido mas pescável, são dos mais citados.',
        'Vento moderado a soprar do mar para a costa (até uns 25 km/h) é o mais apontado para «mexer» a água.',
      ])],
      ['Mar calmo e água limpa', ul([
        'Bom para <a href="dicas/como-pescar-dourada/">dourada</a>, <a href="dicas/como-pescar-choco/">choco</a>, <a href="dicas/como-pescar-lula/">lula</a> e <a href="dicas/como-pescar-tainha/">tainha</a>.',
        'De dia, com água muito limpa, o peixe desconfia: linha mais fina, ou pesca ao amanhecer e à noite.',
      ])],
      ['Quando não ir', ul([
        'Vento forte e rajadas, ondas grandes em pesqueiros de pedra, trovoada.',
        'Com aviso amarelo ou pior do IPMA para a costa, pensa duas vezes.',
      ])],
    ],
    nodeal: 'A pressão atmosférica. Muitos dizem que o peixe come antes de uma frente e fica parado com pressão muito baixa, mas os números e as explicações variam muito. Não há consenso.',
    picada: 'A Picada junta <b>7 modelos de vento e 5 de ondulação</b> e baixa a nota com vento forte, rajadas, ondas e chuva. Cada espécie tem as suas ondas ideais.',
    faq: [
      ['É bom pescar com mar mexido?', 'Para robalo e sargo, sim: espuma e água turva ajudam. Para dourada, choco e lula, é melhor mar calmo. Com mar forte em pedra, é perigoso.'],
      ['Pescar com água turva é bom?', 'Para robalo e sargo, um pouco de cor na água ajuda. Água muito suja, de lama ou de rio em cheia, costuma ser má.'],
    ],
    src: [S.worldRough, S.talkBass, S.tronix, S.anglinghub, S.guiadepesca, S.colaviva, S.mundopesquero, S.decaEsparideos, S.beicinhoPressao] },

  { slug: 'melhor-hora-para-pescar', cat: 'condicoes',
    title: 'Qual a melhor hora para pescar?',
    seo: 'Qual a melhor hora para pescar no mar? Alvorada, ocaso e noite',
    desc: 'Alvorada e ocaso são as horas mais citadas por quase todos os pescadores. Que espécies comem de noite e quais rendem de dia.',
    short: '<b>A alvorada e o ocaso</b> são as horas mais consensuais: com pouca luz, o peixe aproxima-se da costa e desconfia menos. Junta-lhes a <b>maré a mexer</b> e tens a melhor janela do dia.',
    sections: [
      ['Por espécie', ul([
        '<b>Noite</b>: <a href="dicas/como-pescar-corvina/">corvina</a>, <a href="dicas/como-pescar-linguado/">linguado</a>, <a href="dicas/como-pescar-safio/">safio</a>, <a href="dicas/como-pescar-lula/">lula</a>, e <a href="dicas/como-pescar-robalo/">robalo</a> nas praias.',
        '<b>Alvorada e ocaso</b>: robalo, <a href="dicas/como-pescar-sargo/">sargo</a>, <a href="dicas/como-pescar-cavala-e-carapau/">cavala e carapau</a>, lula.',
        '<b>Dia</b>: <a href="dicas/como-pescar-dourada/">dourada</a>, <a href="dicas/como-pescar-choco/">choco</a>, <a href="dicas/como-pescar-tainha/">tainha</a>.',
      ])],
      ['Junta as peças', ul([
        'A melhor hora é quando a <b>pouca luz</b> coincide com <b>maré a mexer</b>.',
        'Se a alvorada calhar com maré parada, chega mais cedo ou fica até a maré pegar.',
      ])],
    ],
    picada: 'A nota de cada hora dá peso à <b>luz</b> (alvorada e ocaso), à <b>maré</b> e aos <b>períodos solunares</b>. O gráfico de cada pesqueiro marca a melhor janela de 2 horas.',
    faq: [
      ['Qual a melhor hora para pescar no mar?', 'Alvorada e ocaso, sobretudo com a maré a mexer. De noite rendem a corvina, o linguado, o safio e a lula.'],
      ['Pesca-se melhor de dia ou de noite?', 'Depende do peixe. Corvina, linguado e safio comem à noite; dourada, choco e tainha de dia; robalo e sargo nas horas de pouca luz.'],
    ],
    src: [S.guidesly, S.talkBass, S.colaviva, S.guiadepesca, S.katembeLula, S.mareaovivo, S.fwgCongro, S.decaEsparideos] },

  // ===== Técnicas =====
  { slug: 'surfcasting-para-iniciantes', cat: 'tecnica',
    title: 'Surfcasting para iniciantes',
    seo: 'Surfcasting para iniciantes: montagem, chumbada e onde lançar',
    desc: 'Como começar no surfcasting: ler a praia, onde lançar, chumbada certa para o mar, líder de choque e montagens simples. Os erros mais comuns.',
    short: 'No surfcasting, <b>ler a praia vale mais do que lançar longe</b>. O peixe anda nas <b>valas e na primeira linha de espuma</b>. Usa <b>chumbada que segure</b> com a ondulação, <b>líder de choque</b> e uma montagem simples de 1 a 3 anzóis.',
    sections: [
      ['Ler a praia', ul([
        'Vai na baixa-mar ver a praia: valas, bancos de areia e pedras ficam à vista.',
        'Onde a onda não rebenta, ou rebenta e desaparece, há mais fundo: é aí que o peixe passa.',
        'Zonas de água mais escura, correntes laterais e a orla da espuma são os melhores sítios.',
        'O erro clássico é lançar sempre o mais longe possível. Muitas vezes o peixe está a 20–40 m.',
      ])],
      ['Chumbada', ul([
        'Com corrente ou ondulação, chumbada com <b>garras</b>, que fica presa na areia.',
        'Com mar calmo, pirâmide ou chumbada lisa, mais leve.',
        'O peso acompanha o mar: mais pesada com ondulação, mais leve com mar calmo.',
      ])],
      ['Montagem', ul([
        '<b>Líder de choque</b>: um troço de linha mais grossa no fim da linha principal. Sem ele, a linha parte no lançamento e a chumbada voa.',
        'Montagem simples: chumbada no fim, 1 a 3 estralhos com anzol acima dela.',
        'Para peixes de fundo (linguado, dourada), estralhos junto à chumbada.',
      ])],
      ['Isco', ul([
        'Isco fresco faz mais diferença do que a distância.',
        'Troca o isco com frequência: isco lavado não pesca.',
        'Ver <a href="dicas/melhor-isco-para-pesca-no-mar/">que isco para cada peixe</a>.',
      ])],
    ],
    nodeal: 'A distância entre estralhos e o comprimento ideal. Cada pescador tem a sua receita, e em fundo de areia muitos acham que faz pouca diferença.',
    picada: 'A nota da Picada já conta com ondulação e vento. Para surfcasting, escolhe «Costa» em «Como vais pescar?» na página do pesqueiro.',
    faq: [
      ['Que chumbada usar no surfcasting?', 'Com corrente ou ondulação, chumbada com garras. Com mar calmo, pirâmide ou lisa, mais leve.'],
      ['É preciso lançar longe no surfcasting?', 'Nem sempre. O peixe anda muitas vezes nas valas e na espuma, perto da areia. Ler a praia é mais importante.'],
      ['Para que serve o líder de choque?', 'Aguenta o esforço do lançamento. Sem ele, a linha principal pode partir e a chumbada sai disparada.'],
    ],
    src: [S.pesqueiroSurf, S.pesqueiroNorte, S.pescadorPlanos, S.iscabox, S.haypesca, S.aipecesSurf, S.swsTides, S.fmGreen, S.coros, S.espuma, S.decaRobalo] },

  { slug: 'spinning-de-mar', cat: 'tecnica',
    title: 'Spinning de mar: como começar',
    seo: 'Spinning de mar: amostras, cores e onde lançar',
    desc: 'Começar no spinning de mar em Portugal: material, amostras de superfície e vinis, cores para água limpa e turva, quando e onde lançar.',
    short: 'Para começar no spinning de mar: cana de <b>2,70 a 3,00 m</b>, carreto <b>3000–4000</b>, <b>multifilamento com ponta de fluorocarbono</b> e poucas amostras. Pesca <b>com pouca luz</b>, na <b>espuma junto às pedras</b>, e varia o ritmo da recolha.',
    sections: [
      ['Material', ul([
        'Cana de 2,70–3,00 m, carreto 3000–4000, multifilamento e uma ponta de fluorocarbono.',
        'Poucas amostras, bem escolhidas: uma de superfície, uma de meia-água e vinis.',
      ])],
      ['Que amostra', ul([
        '<b>Superfície</b>: pouca água, pedras, alvorada e ocaso.',
        '<b>Vinis</b>: para sondar zonas mais fundas.',
        'Amostras que lancem bem e afundem pouco perdem-se menos nas pedras.',
      ])],
      ['Cores', ul([
        'Água limpa: cores naturais.',
        'Água suja: cores vivas, e às vezes amostras com ruído.',
      ])],
      ['Como recolher', ul([
        'Varia o ritmo e faz pausas. Muitos ataques são na pausa ou logo a seguir.',
        'Com vinis, reage logo ao toque: o robalo cospe a amostra depressa.',
      ])],
    ],
    safety: 'Spinning faz-se muitas vezes em pedra com mar mexido. Colete, calçado que agarre, e nunca sozinho em sítios expostos.',
    picada: 'Na Picada, vê a nota do <a href="dicas/como-pescar-robalo/">robalo</a> no teu pesqueiro: sobe com ondas de 0,7 a 2 m e pouca luz.',
    faq: [
      ['Que material para spinning de mar?', 'Cana de 2,70 a 3,00 m, carreto 3000–4000 e multifilamento com ponta de fluorocarbono.'],
      ['Que cor de amostra usar?', 'Naturais em água limpa, cores vivas em água suja.'],
    ],
    src: [S.pesqueiroAmostras, S.pesqueiroSpin, S.ppSpin, S.segredos, S.colaviva, S.guiadepesca, S.mundopesquero] },

  { slug: 'pesca-a-boia', cat: 'tecnica',
    title: 'Pesca à boia no mar',
    seo: 'Pesca à boia no mar: profundidade, engodo e montagem',
    desc: 'Como pescar à boia no mar: acertar a profundidade, boia mais pequena possível, engodo do mesmo ponto. Sargo, tainha, robalo e dourada.',
    short: 'Na pesca à boia, o mais importante é a <b>profundidade</b>: começa perto do fundo e vai subindo até encontrar o peixe. Usa a <b>boia mais pequena</b> que consigas lançar e <b>engoda sempre do mesmo ponto</b>, deixando a corrente levar boia e engodo juntos.',
    sections: [
      ['Profundidade', ul([
        'Começa com o isco perto do fundo e sobe aos poucos.',
        'Para saber o fundo, lança sem isco: se a boia tomba, já está a tocar.',
        'Sem picadas? Muda a profundidade antes de mudar de sítio.',
        '<a href="dicas/como-pescar-sargo/">Sargo</a> mais fundo; <a href="dicas/como-pescar-tainha/">tainha</a> a meia-água.',
      ])],
      ['Boia', ul([
        'A mais pequena que dê para lançar à distância que precisas.',
        'Boia de antena fina: vê-se melhor a picada.',
      ])],
      ['Engodo', ul([
        'Engoda sempre do mesmo ponto e deixa a corrente levar o engodo e a boia juntos.',
        'Sargo: engodo grosso e pesado (mexilhão, camarão) que vá ao fundo.',
        'Tainha: pão ou sardinha bem pisados, aos poucos.',
      ])],
    ],
    nodeal: 'Quanto engodo. Uns engodam sem parar, outros avisam que engodo a mais farta o peixe. Começa com pouco e frequente.',
    faq: [
      ['Como acertar a profundidade na pesca à boia?', 'Começa perto do fundo e sobe aos poucos. Para medir, lança sem isco: se a boia tomba, está a tocar no fundo.'],
      ['Que peixes se pescam à boia no mar?', 'Sargo, tainha, robalo e dourada, sobretudo em pedras, molhes e portos.'],
    ],
    src: [S.pescarBoia, S.ppBoia, S.geralBoia, S.pesqueiroEngodo, S.fwgBoia, S.decaBoia, S.saiMullet] },

  // ===== Iscos =====
  { slug: 'melhor-isco-para-pesca-no-mar', cat: 'isco',
    title: 'Que isco usar para cada peixe',
    seo: 'Melhor isco para pesca no mar: tabela por espécie',
    desc: 'Que isco usar para robalo, sargo, dourada, corvina, linguado, safio e tainha. Isco fresco, isco local e quando trocar.',
    short: 'Três regras que quase todos repetem: <b>isco fresco pesca mais</b>, o <b>isco do próprio pesqueiro</b> (o que o peixe come ali) costuma ser o melhor, e <b>isco lavado troca-se</b>.',
    sections: [
      ['Por espécie', `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Peixe</th><th>Iscos mais citados</th></tr></thead><tbody>
        <tr><th><a href="dicas/como-pescar-robalo/">Robalo</a></th><td>Minhoca, casulo, sardinha, caranguejo, choco, lula; amostras</td></tr>
        <tr><th><a href="dicas/como-pescar-sargo/">Sargo</a></th><td>Caranguejo (pilado), mexilhão, camarão, casulo, ganso, berbigão</td></tr>
        <tr><th><a href="dicas/como-pescar-dourada/">Dourada</a></th><td>Caranguejo, lingueirão, camarão, mexilhão, casulo</td></tr>
        <tr><th><a href="dicas/como-pescar-corvina/">Corvina</a></th><td>Choco, lula, sardinha, cavala, camarão vivo</td></tr>
        <tr><th><a href="dicas/como-pescar-linguado/">Linguado</a></th><td>Minhoca, casulo, ganso</td></tr>
        <tr><th><a href="dicas/como-pescar-safio/">Safio</a></th><td>Cavala, sardinha, lula</td></tr>
        <tr><th><a href="dicas/como-pescar-tainha/">Tainha</a></th><td>Pão, massa, sardinha</td></tr>
        <tr><th><a href="dicas/como-pescar-cavala-e-carapau/">Cavala e carapau</a></th><td>Sabiki ou penas; tiras de peixe</td></tr>
        <tr><th><a href="dicas/como-pescar-choco/">Choco</a> e <a href="dicas/como-pescar-lula/">lula</a></th><td>Toneira</td></tr>
      </tbody></table></div>`],
      ['Isco fresco e isco local', ul([
        'Isco fresco faz mais diferença do que a distância ou a montagem.',
        'Vê o que há nas pedras e na areia desse pesqueiro (caranguejo, mexilhão, minhoca): o peixe está habituado a ele.',
        'Cavala e carapau apanhados no dia são ótimos iscos para corvina, safio e robalo.',
      ])],
      ['Conservar', ul([
        'Minhoca e casulo: frescos e húmidos, numa geleira, longe do sol.',
        'Peixe e choco para isco: frio, e cortados na hora.',
      ])],
      ['Durante a pesca', ul([
        'Vê o isco com frequência e troca-o quando estiver lavado ou comido.',
        'Sem picadas? Experimenta outro isco antes de mudar de pesqueiro.',
      ])],
    ],
    faq: [
      ['Qual o melhor isco para pesca no mar?', 'Depende do peixe. Minhoca e casulo servem para quase tudo; caranguejo para dourada e sargo; choco e lula para corvina; peixe fresco para safio.'],
      ['Isco fresco ou congelado?', 'Fresco pesca mais. O congelado serve, sobretudo sardinha, cavala e lula para corvina e safio.'],
    ],
    src: [S.decaIscos, S.pescatuga, S.codidact, S.pescanews, S.aipecesDorada, S.aipecesSurf, S.pesqueiroCorvina, S.ulisboa, S.fwgCongro, S.advMack, S.decaRobalo, ['FishingWorldGuide — pesca de fundo', 'https://www.fishingworldguide.com/pt/techniques/bottom-fishing']] },
];
