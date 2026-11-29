# 🎣 Pesca Setúbal

Dashboard (webapp) que mostra logo **os melhores dias e horas para pescar** na Costa da Caparica, Setúbal, Outão, Sesimbra, Cabo Espichel e Comporta, nos próximos ~10 dias — **cruzando várias fontes de previsão** numa nota única com índice de confiança.

**Live:** https://gustavozacarias04.github.io/pesca-setubal/

- **Nota diária 0–100**, ranking dos dias e **confiança** (quanto as fontes concordam).
- **Melhor janela de 2 h** de cada dia, com alternativa e o porquê.
- Detalhe por separadores: **Resumo · Maré & Solunar · Vento & Chuva · Ondulação · Hora a hora · Fontes** — toque em qualquer hora dos gráficos.
- **Avisos do IPMA** para o distrito, previsão oficial e estado do mar.
- 3 tipos de pesca: **Costa**, **Barco** e **Estuário** (os limites de vento e ondas mudam).
- Funciona como app no telemóvel (PWA) e guarda a última previsão para abrir sem rede.

É só HTML/CSS/JS, sem servidor, sem build e sem chaves de API.

## Fontes cruzadas

| Fonte | O que dá | Como entra |
|---|---|---|
| 7 modelos meteorológicos via Open-Meteo: ECMWF IFS, Météo-France ARPEGE/AROME, DWD ICON, Met Office UKMO, NOAA GFS, ECCC GEM, JMA GSM | vento, rajadas, direção, chuva, pressão | **mediana ponderada** por hora (modelos melhores para Portugal pesam mais); mín–máx mostrado como faixa |
| Ensemble ECMWF (51 cenários) | probabilidade de vento > 25 km/h, rajadas > 50 km/h, chuva | baixa a nota quando há risco; mede a incerteza |
| 5 modelos de ondulação: Météo-France MFWAM, DWD EWAM/GWAM, ECMWF WAM, NOAA GFS Wave | altura, período, direção | mediana ponderada pela resolução junto à costa; modelos com célula em terra são descartados |
| Open-Meteo Marine | nível do mar (maré) e temperatura da água | maré calibrada para o porto (ver abaixo) |
| IPMA (dados abertos) | previsão oficial de Setúbal, estado do mar (Lisboa/Sines costa), **avisos** do distrito | aviso amarelo −15%, laranja/vermelho limita a 30 |
| Cálculo local | sol, lua, fases, períodos solunares | base da atividade do peixe |

A **confiança** de cada dia combina a diferença de vento e ondas entre modelos, a dispersão do ensemble, a certeza da chuva e a distância no tempo.

Sites como tabuademares, Windguru ou similares não são lidos diretamente: não têm API pública, o browser bloqueia pedidos a outros domínios e os conteúdos têm direitos reservados. As fontes acima são os dados de origem que esses sites usam.

## Publicar no GitHub Pages

1. Cria um repositório novo no GitHub (por ex. `pesca-setubal`), público.
2. Nesta pasta:

   ```powershell
   git init
   git add .
   git commit -m "Dashboard de pesca Setúbal"
   git branch -M main
   git remote add origin https://github.com/<o-teu-utilizador>/pesca-setubal.git
   git push -u origin main
   ```

3. No GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Passado um minuto fica em `https://<o-teu-utilizador>.github.io/pesca-setubal/`.

Também dá para abrir com um pesqueiro e tipo já escolhidos: `.../pesca-setubal/?spot=sesimbra&mode=barco`.

## Testar no PC

Os módulos JS não abrem com duplo clique (`file://`). Usa um servidor local:

```powershell
python -m http.server 8000
```

e abre `http://localhost:8000`.

## Como funciona a nota

**Por hora** — atividade do peixe = 35% solunar (períodos maiores de 2 h no trânsito da lua, menores de 1 h no nascer/ocaso da lua) + 35% movimento da maré (corrente, enchente, perto da preia-mar) + 15% luz (alvorada/ocaso) + 15% tendência da pressão. Multiplica pelas condições (vento, rajadas, ondas, chuva).

**Por dia** — (40% melhor janela de 2 h + 35% fase da lua + 25% amplitude da maré) × condições médias das 6 h às 21 h. +3 se um período maior coincidir com a alvorada ou o ocaso. Tempo perigoso, avisos laranja/vermelho ou mais de 50% de cenários com rajadas fortes limitam a nota.

Os pesos e os limites estão em [`js/score.js`](js/score.js) e no fim de `buildModel` em [`js/app.js`](js/app.js), se quiseres afinar à tua maneira de pescar.

## Marés: precisão e calibração

A curva vem do nível do mar do modelo Open-Meteo Marine, corrigida para o porto em [`js/config.js`](js/config.js):

| Pesqueiro | Atraso (preia / baixa-mar) | Altura | Referência | Erro medido |
|---|---|---|---|---|
| Costa da Caparica | +60 / +47 min | 2,46 + 1,12 × modelo | Costa da Caparica | ±4 min, ±8 cm |
| Setúbal, Outão | +65 min | 2,43 + modelo | Porto de Setúbal | ±10 min, ±0,1 m |
| Sesimbra, Cabo Espichel | +32 min | 2,33 + modelo | Sesimbra | ±10 min, ±0,1 m |
| Comporta | +70 / +64 min | 2,47 + 1,02 × modelo | Comporta | ±6 min, ±14 cm |

Calibrado em novembro de 2026 contra as tabelas publicadas: erro típico **±10 min e ±0,1 m**. O coeficiente é estimado pela amplitude do dia e pode diferir uns pontos do oficial. A previsão do mar só chega a ~10 dias, por isso a lista acaba aí.

Para juntar outro pesqueiro, acrescenta uma entrada a `SPOTS` em `js/config.js` (coordenadas + ponto do mar + calibração da maré).

> ⚠️ Previsões indicativas para pesca desportiva. **Não servem para navegação.** Confirma sempre os avisos do IPMA e as tabelas oficiais do Instituto Hidrográfico.

## Estrutura

```
index.html            página
css/style.css         estilos
js/app.js             interface
js/score.js           pontuação por hora
js/model.js           nota do dia, confiança, razões
js/sources.js         todas as fontes (pedidos em paralelo)
js/consensus.js       consenso entre modelos + IPMA
js/ui/                ícones, gráficos e formatação
js/data.js            processamento das marés
js/astro.js           sol, lua, fases, períodos solunares
js/config.js          pesqueiros e calibração
sw.js, manifest.webmanifest, icons/   PWA
```
