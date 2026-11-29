# 🎣 Dia de Pesca

Previsão de pesca e marés para **58 pesqueiros da costa continental portuguesa**, de Caminha a Vila Real de Santo António. Cada pesqueiro tem uma nota de 0 a 100 por dia e por hora, que cruza **13 fontes**: marés calibradas, solunar, 7 modelos meteorológicos, o ensemble do ECMWF, 5 modelos de ondulação e o IPMA.

**Live:** https://gustavozacarias04.github.io/pesca-setubal/ (cada pesqueiro tem o seu endereço, por ex. `/sesimbra/`, `/nazare/`)

## Como funciona

```
GitHub Actions (4×/dia)                      Browser
┌──────────────────────────────┐            ┌──────────────────────────────┐
│ scripts/build.mjs            │            │ /sesimbra/  (HTML já pronto) │
│  · pede as 13 fontes p/ cada │  _site/ →  │  · lê data/sesimbra.json     │
│    pesqueiro                 │  Pages     │  · calcula a nota no modo    │
│  · grava data/<id>.json      │            │    escolhido (costa/barco/…) │
│  · gera 58 páginas + início  │            │  · só usa as APIs se os      │
│  · sitemap.xml, robots.txt   │            │    dados tiverem > 12 h      │
└──────────────────────────────┘            └──────────────────────────────┘
```

- Os pedidos às APIs são feitos **pelo servidor de construção**, não por cada visitante: o consumo fica fixo (4 execuções por dia) seja qual for o tráfego.
- Cada página de pesqueiro já vem com título, descrição, tábua de marés, tabela dos melhores dias, dados estruturados (schema.org) e links para os pesqueiros vizinhos — o Google lê tudo sem correr JavaScript.
- A página inicial tem as melhores oportunidades do país, um mapa com a nota de cada pesqueiro e a lista por região.
- Workflow: [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) — corre em cada push e às 05:20, 11:20, 17:20 e 23:20 UTC (depois das corridas dos modelos).

## Fontes cruzadas

| Fonte | O que dá | Como entra |
|---|---|---|
| 7 modelos via Open-Meteo: ECMWF IFS, Météo-France ARPEGE/AROME, DWD ICON, Met Office UKMO, NOAA GFS, ECCC GEM, JMA GSM | vento, rajadas, direção, chuva, pressão | mediana ponderada por hora; mín–máx como faixa |
| Ensemble ECMWF (51 cenários) | probabilidade de vento > 25 km/h, rajadas > 50 km/h, chuva | baixa a nota com risco; mede a incerteza |
| 5 modelos de ondulação: MFWAM, EWAM, GWAM, ECMWF WAM, GFS Wave | altura, período, direção | mediana ponderada pela resolução; células em terra descartadas |
| Open-Meteo Marine | nível do mar e temperatura da água | maré calibrada por pesqueiro |
| IPMA (dados abertos) | previsão da cidade mais próxima, estado do mar da zona, avisos do distrito | aviso amarelo −15%, laranja/vermelho limita a 30 |
| Cálculo local | sol, lua, fases, períodos solunares | base da atividade do peixe |

## Espécies, regras, alertas e widget

- **Espécies** ([`js/species.js`](js/species.js)): nota por espécie e por dia para robalo, sargo, dourada, corvina, linguado, choco, lula, cavala/carapau, safio e tainha — época, luz, maré, ondulação e temperatura da água preferidas, com técnica, isco e tamanho mínimo.
- **Regras** ([`js/rules.js`](js/rules.js)): resumo oficial da DGRM (licença, 10 kg/dia, marcação, zonas proibidas), tamanhos mínimos (tabela de 26/02/2026), defesos (corvina em junho; sargo e safia em fevereiro e bodião de março a maio no PNSACV; juliana de janeiro a abril) e áreas protegidas (pesca embarcada só de quinta a segunda de outubro a maio nos parques; zonas interditas como Arrifana, Cabo Sardão, Ilha do Pessegueiro e Ilhotes do Martinhal). Rever estas regras quando a DGRM publicar novas tabelas.
- **Guardar**: a estrela guarda pesqueiros no telemóvel; aparecem no topo da página inicial.
- **Alertas por calendário**: `cal/<id>.ics` — dias com nota ≥ 65 como eventos à hora da melhor janela, com aviso na véspera às 20 h. Funciona em iPhone, Mac, Outlook e Google Calendar, sem servidor.
- **Canal de Telegram** (opcional): [`scripts/telegram.mjs`](scripts/telegram.mjs) publica todas as manhãs as melhores oportunidades do país. Para ativar: criar um bot com o @BotFather, criar um canal público e pôr o bot como administrador, e acrescentar no GitHub (**Settings → Secrets and variables → Actions**) os segredos `TELEGRAM_BOT_TOKEN` e `TELEGRAM_CHAT_ID` (ex.: `@diadepesca`). Depois pôr o link do canal em `SITE.telegram` em `js/config.js`.
- **Widget**: `widget/<id>/` é um cartão para clubes, lojas e blogs porem no site com um `<iframe>` (o código aparece no botão «No teu site» de cada pesqueiro).

## Marés: calibração

Para cada pesqueiro, a curva do nível do mar do modelo no próprio ponto é ajustada a **todo o mês de novembro de 2026** das tabelas publicadas (cerca de 116 preia-mares e baixa-mares por local): atraso da preia-mar e da baixa-mar, escala e altura acima do zero hidrográfico. Nas rias e estuários onde ajuda (Setúbal, Comporta, Nazaré, Foz do Arelho, Esposende) o atraso também depende da amplitude da maré (`hwSlope`/`lwSlope`).

Erro medido em **validação cruzada** (ajustar com 25 dias, testar nos 5 que ficaram de fora, para o mês inteiro; 6725 extremos): **média 4,3 min e 9,9 cm; 90% abaixo de 9 min e 20 cm.** O erro de cada pesqueiro está em [`js/spots.js`](js/spots.js) e na página `/precisao/`. Rias e lagoas interiores (Ria de Aveiro, Barrinha de Mira) ficaram de fora porque a maré lá é muito diferente da costa.

## Nota da pesca

**Por hora**: 35% solunar + 35% movimento da maré + 15% luz + 15% tendência da pressão, × condições (vento, rajadas, ondas, chuva, risco do ensemble).
**Por dia**: (40% melhor janela de 2 h + 35% fase da lua + 25% amplitude da maré) × condições médias 6–21 h. +3 se um período maior coincidir com a alvorada ou o ocaso.
Pesos em [`js/score.js`](js/score.js) e [`js/model.js`](js/model.js).

> ⚠️ Previsões indicativas para pesca desportiva. **Não servem para navegação.** Confirme sempre os avisos do IPMA e as tabelas oficiais do Instituto Hidrográfico.

## Precisão (`/precisao/`)

Cada construção mede, para 12 pesqueiros de amostra, o erro das previsões de vento, ondas e chuva a 1, 3 e 5 dias nos últimos 30 dias ([`scripts/verify.mjs`](scripts/verify.mjs), Open-Meteo Previous Runs API) e compara com "repetir hoje". A referência é a análise do modelo (não boias), por isso os números são algo otimistas — a página diz isso. A página mostra também o erro das marés de cada pesqueiro.

Todas as manhãs a Action guarda a previsão do nosso consenso (`data/snapshot.json`, ~25 KB comprimido) no ramo **`historico`** (`previsoes/AAAA-MM-DD.json.gz`). Com algumas semanas de histórico dá para medir também quanto o consenso de 7 modelos acerta mais do que um modelo sozinho.

## Registo de capturas (opcional, Supabase)

Botão «Registar captura» e separador «Capturas» em cada pesqueiro: dia, hora, modalidade, espécie, quantidade, tamanho, isco — e saídas **sem peixe**, que são as que mostram quando a nota falha. Sem contas nem texto livre (nada para moderar). A página `/precisao/` passa a mostrar a % de saídas com peixe por nota prevista.

Para ativar (gratuito):
1. Criar conta e projeto em [supabase.com](https://supabase.com) (região Europa).
2. **SQL Editor → New query**, colar [`supabase/schema.sql`](supabase/schema.sql) e correr.
3. **Project Settings → API**: copiar o *Project URL* e a chave *anon public* para `SITE.supabase` em [`js/config.js`](js/config.js). A chave anon é pública por natureza; a segurança está nas regras do `schema.sql` (só inserir e ler registos visíveis; datas, tamanhos e campos validados no servidor; limite de 300 registos por hora).
4. Para esconder um registo falso: no **Table Editor**, pôr `oculto = true`.

## App na Google Play

Ver [`PLAY_STORE.md`](PLAY_STORE.md). O site já cumpre os requisitos de app instalável (manifesto com ícones *maskable*, atalhos, página offline, service worker).

## Construir localmente

```powershell
node scripts/build.mjs
```

```powershell
python -m http.server 8000 --directory _site
```

Para testar só alguns pesqueiros: `node scripts/build.mjs --only=sesimbra,nazare`.

## Domínio próprio

Quando houver domínio (por ex. `diadepesca.pt`):
1. Mudar `SITE.url` em [`js/config.js`](js/config.js).
2. Criar o ficheiro `CNAME` na raiz com o domínio e acrescentá-lo à lista de ficheiros copiados em `scripts/build.mjs`.
3. Em **Settings → Pages → Custom domain**, pôr o domínio e ativar HTTPS; no registo DNS, apontar para o GitHub Pages.
4. Submeter `https://diadepesca.pt/sitemap.xml` no Google Search Console.

## Limites

- O Open-Meteo gratuito é para uso **não comercial** (cerca de 10 000 pedidos por dia). Com anúncios ou receita é preciso um plano pago.
- O GitHub desativa workflows agendados em repositórios públicos sem atividade durante 60 dias: basta um commit ou reativar em **Actions**.

## Estrutura

```
scripts/build.mjs     constrói _site/ (dados, páginas, sitemap)
templates/about.html  bloco "Como funciona" partilhado
js/spots.js           58 pesqueiros: coordenadas, calibração da maré, zona IPMA
js/config.js          nome, URL, modos
js/app.js             interface da página do pesqueiro
js/home.js            interação da página inicial
js/sources.js         todas as fontes (pedidos com limite e novas tentativas)
js/consensus.js       consenso entre modelos + IPMA
js/model.js           nota do dia, confiança, razões
js/score.js           pontuação por hora
js/data.js            marés (curva, extremos, coeficiente)
js/astro.js           sol, lua, fases, períodos solunares
js/ui/                ícones, gráficos e formatação
css/style.css         estilos
sw.js, manifest.webmanifest, icons/   app instalável (PWA)
```
