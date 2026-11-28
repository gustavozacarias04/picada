# 🎣 Pesca Setúbal

Dashboard (webapp) que mostra logo **os melhores dias e horas para pescar** em Setúbal, Outão, Sesimbra e Cabo Espichel, nos próximos 10 dias.

- **Nota diária 0–100** e ranking dos dias (top 3 marcados).
- **Melhor janela de 2 h** de cada dia, com alternativa.
- **Gráfico interativo** da maré com períodos solunares, dia/noite e nota hora a hora: toque numa hora para ver o detalhe.
- Preia-mares e baixa-mares, coeficiente estimado, nascer/pôr do sol e da lua, fase da lua e próximas fases.
- Vento, rajadas, ondulação, chuva, pressão e temperatura da água.
- 3 tipos de pesca: **Costa**, **Barco** e **Estuário** (os limites de vento e ondas mudam).
- Funciona como app no telemóvel (PWA): "Adicionar ao ecrã principal". Guarda a última previsão para abrir sem rede.

É só HTML/CSS/JS, sem servidor, sem build e sem chaves de API. Os dados vêm do [Open-Meteo](https://open-meteo.com/) (gratuito, CC BY 4.0). O sol e a lua são calculados no próprio browser.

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

**Por dia** — (40% melhor janela de 2 h + 35% fase da lua + 25% amplitude da maré) × condições médias das 6 h às 21 h. +3 se um período maior coincidir com a alvorada ou o ocaso. Tempo perigoso limita a nota a 30.

Os pesos e os limites estão em [`js/score.js`](js/score.js) e no fim de `buildModel` em [`js/app.js`](js/app.js), se quiseres afinar à tua maneira de pescar.

## Marés: precisão e calibração

A curva vem do nível do mar do modelo Open-Meteo Marine, corrigida para o porto em [`js/config.js`](js/config.js):

| Pesqueiro | Atraso | Zero hidrográfico | Referência |
|---|---|---|---|
| Setúbal, Outão | +65 min | +2,43 m | Porto de Setúbal |
| Sesimbra, Cabo Espichel | +32 min | +2,33 m | Sesimbra |

Calibrado em novembro de 2026 contra as tabelas publicadas: erro típico **±10 min e ±0,1 m**. O coeficiente é estimado pela amplitude do dia e pode diferir uns pontos do oficial. A previsão do mar só chega a ~10 dias, por isso a lista acaba aí.

Para juntar outro pesqueiro, acrescenta uma entrada a `SPOTS` em `js/config.js` (coordenadas + ponto do mar + calibração da maré).

> ⚠️ Previsões indicativas para pesca desportiva. **Não servem para navegação.** Confirma sempre os avisos do IPMA e as tabelas oficiais do Instituto Hidrográfico.

## Estrutura

```
index.html            página
css/style.css         estilos
js/app.js             interface + nota do dia
js/score.js           modelo de pontuação
js/data.js            Open-Meteo + processamento das marés
js/astro.js           sol, lua, fases, períodos solunares
js/config.js          pesqueiros e calibração
sw.js, manifest.webmanifest, icons/   PWA
```
