// Constrói o site estático em _site/:
//  - vai buscar todas as fontes para cada pesqueiro (uma vez por execução, não por visita)
//  - grava data/<id>.json (lido pela app) e data/index.json (resumo nacional)
//  - gera uma página por pesqueiro com conteúdo legível pelo Google, a página inicial,
//    sitemap.xml, robots.txt e 404.html
// Uso: node scripts/build.mjs [--only=setubal,sesimbra]
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SPOTS, REGIONS, SITE, MODES, DAYS, TIDE_ACC } from '../js/config.js';
import { verify, SAMPLE } from './verify.mjs';
import { fetchSources, clearMemo, configureFetch } from '../js/sources.js';
import { buildModel, bestIndex } from '../js/model.js';
import { tm, wdShort, wdLong, dm, dml, dt, n0, n1, label, scoreColor, cap, confLabel } from '../js/ui/format.js';
import { spotRules, AREAS, RULES_CHECKED } from '../js/rules.js';
import { I } from '../js/ui/icons.js';
import { SPECIES, guideSlug } from '../js/species.js';
import { DICAS, CATS, DICAS_REVISTO } from './dicas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, '_site');
const H = 3600e3;
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const spots = only ? SPOTS.filter((s) => only.includes(s.id)) : SPOTS;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slug = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ---------- 1. ficheiros estáticos ----------
await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(path.join(OUT, 'data'), { recursive: true });
for (const f of ['css', 'js', 'icons', 'manifest.webmanifest', 'sw.js', '.nojekyll', 'offline.html']) {
  await fs.cp(path.join(ROOT, f), path.join(OUT, f), { recursive: true });
}

// ---------- 2. dados ----------
configureFetch({ ensGapMs: 2500, retries: 3 });
const round = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 100) / 100 : v);

async function previous(id) {
  // se as APIs falharem, reaproveita os dados publicados na execução anterior (até 24 h)
  try {
    const r = await fetch(`${SITE.url}data/${id}.json`);
    if (!r.ok) return null;
    const j = await r.json();
    return Date.now() - j.fetchedAt < 24 * H ? j : null;
  } catch { return null; }
}

const results = new Map();
let failed = 0;
async function worker(queue) {
  for (let s = queue.shift(); s; s = queue.shift()) {
    let src = null;
    try { src = await fetchSources(s); } catch (e) { console.warn(`! ${s.id}: ${e.message}`); }
    if (!src) { src = await previous(s.id); failed++; if (src) console.warn(`  ${s.id}: a usar dados anteriores`); }
    if (src) {
      await fs.writeFile(path.join(OUT, 'data', s.id + '.json'), JSON.stringify(src, round));
      try { results.set(s.id, { src, model: buildModel(src, s, s.mode) }); } catch (e) { console.warn(`! modelo ${s.id}: ${e.message}`); }
    }
    const bad = src ? Object.entries(src.status).filter(([, v]) => !v.ok).map(([k]) => k) : ['tudo'];
    console.log(`${s.id.padEnd(28)} ${bad.length ? 'falhou: ' + bad.join(',') : 'ok'}`);
  }
}
const t0 = Date.now();
const queue = [...spots];
await Promise.all([1, 2, 3].map(() => worker(queue)));
clearMemo();
console.log(`${results.size}/${spots.length} pesqueiros em ${Math.round((Date.now() - t0) / 1000)} s`);
if (results.size < spots.length * 0.5) { console.error('Demasiadas falhas — não publico.'); process.exit(1); }
const builtAt = Date.now();

// ---------- 3. resumo nacional ----------
const summary = spots.filter((s) => results.has(s.id)).map((s) => {
  const m = results.get(s.id).model;
  return {
    id: s.id, name: s.name, region: s.region, lat: s.lat, lng: s.lng, mode: s.mode,
    days: m.days.map((d) => ({ ds: d.ds, score: d.score, past: d.past, win: d.best[0]?.t ?? null, conf: Math.round(d.conf.c * 100) / 100, danger: d.danger, warn: d.warnLevel })),
  };
});
await fs.writeFile(path.join(OUT, 'data', 'index.json'), JSON.stringify({ builtAt, spots: summary }));

// ---------- 4. moldura comum ----------
// marca: a palavra "picada" em que o ponto do i é uma boia
const STAR_TXT = '<span class="star-k">★</span> = melhor dia';
const WORDMARK = `<span class="wm" aria-hidden="true">p<span class="wm-i">ı<svg class="wm-dot" viewBox="0 0 20 30"><path d="M10 1v7" stroke="#f4f8fb" stroke-width="2.2" stroke-linecap="round"/><path d="M3 17c0-5 3-9 7-9s7 4 7 9z" fill="#ff5a3c"/><path d="M3 17h14c0 3-3 6-7 6s-7-3-7-6z" fill="#f4f8fb"/><path d="M3 17h14" stroke="#0a2540" stroke-width="1.2"/><path d="M0 26c2.5 0 2.5-1.6 5-1.6s2.5 1.6 5 1.6 2.5-1.6 5-1.6 2.5 1.6 5 1.6" fill="none" stroke="#3dd6d0" stroke-width="1.8" stroke-linecap="round"/></svg></span>cada</span>`;
const pickerHtml = () => `<dialog id="picker" class="picker" aria-label="Escolher pesqueiro">
  <div class="pk-top"><label class="pk-search">${I.search()}<input id="pkSearch" type="search" placeholder="Procurar pesqueiro ou localidade…" autocomplete="off" aria-label="Procurar pesqueiro"></label>
    <button id="pkClose" class="icon-btn" type="button" aria-label="Fechar">${I.x()}</button></div>
  <div class="pk-body">
    <button id="pkNear" class="pk-near" type="button">${I.pin()} Perto de mim</button>
    <div id="pkMine"></div>
    <p id="pkEmpty" class="muted" hidden>Nenhum pesqueiro com esse nome.</p>
    <div class="pk-all">${REGIONS.map((r) => `<div class="pk-group"><div class="pk-h">${esc(r)}</div>${SPOTS.filter((x) => x.region === r).map((x) => `<a class="pk-item" href="${x.id}/"><span>${esc(x.name)}</span><small>${esc(r)}</small></a>`).join('')}</div>`).join('')}</div>
  </div>
</dialog>`;
const optionsHtml = (sel) => REGIONS.map((r) => `<optgroup label="${esc(r)}">${SPOTS.filter((s) => s.region === r).map((s) => `<option value="${s.id}"${s.id === sel ? ' selected' : ''}>${esc(s.name)}</option>`).join('')}</optgroup>`).join('');

function layout({ base, title, desc, canonical, body, jsonld, spotId = '', home = false, script = '', noindex = false }) {
  return `<!doctype html>
<html lang="pt-PT">
<head>
  <base href="${base}">
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${canonical}">${noindex ? '<meta name="robots" content="noindex">' : ''}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="${SITE.name}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${SITE.url}icons/icon-512.png">
  <meta property="og:locale" content="pt_PT">
  <meta name="twitter:card" content="summary">
  <meta name="theme-color" content="#0a2540">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="icon" href="icons/icon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="css/style.css">
  ${spotId ? `<link rel="preload" href="data/${spotId}.json" as="fetch" crossorigin>` : ''}
  <script type="application/ld+json">${JSON.stringify(jsonld)}</script>
</head>
<body class="${home ? 'is-home' : 'is-spot'}">
  <header class="top">
    <div class="top-in">
      <a class="brand" href="./" aria-label="${SITE.name} — início">
        ${WORDMARK}
      </a>
      <button class="pick" type="button" data-pick aria-haspopup="dialog">${I.pin()}<span class="pick-name">${spotId ? esc(SPOTS.find((x) => x.id === spotId).name) : 'Escolher pesqueiro'}</span>${I.down()}</button>
    </div>
  </header>
  ${pickerHtml()}
  ${body}
  <footer>
    Dados: <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a> (CC BY 4.0) com modelos ECMWF, Météo-France, DWD, Met Office, NOAA, ECCC e JMA ·
    <a href="https://www.ipma.pt/" target="_blank" rel="noopener">IPMA</a> (dados abertos) · Sol e lua calculados no dispositivo.<br>
    <a href="dicas/">Dicas de pesca</a> · <a href="precisao/">Quanto acertamos</a> · Previsões indicativas para pesca desportiva — não servem para navegação.
  </footer>
  <div class="tip" id="tip" role="tooltip" hidden></div>
  ${spotId ? `<script>window.__SPOT=${JSON.stringify(spotId)}</script>` : ''}
  <script type="module" src="js/${script || (home ? 'home' : 'app')}.js"></script>
</body>
</html>`;
}

const ABOUT = await fs.readFile(path.join(ROOT, 'templates', 'about.html'), 'utf8');
function restrictText(s, best) {
  const r = spotRules(s.id), area = r.area && AREAS[r.area];
  if (!r.banned && !area) return '';
  return `<h2>Regras e áreas protegidas — ${esc(s.name)}</h2><p>${r.banned ? esc(r.banned) + ' ' : ''}${area ? `Este pesqueiro fica em ${esc(area.name)}. ${area.embarcada ? 'Entre 1 de outubro e 30 de maio a pesca embarcada nesta área só é autorizada de quinta a segunda-feira e feriados. ' : ''}${area.note ? esc(area.note) + ' ' : ''}` : ''}${r.near ? esc(r.near) + ' ' : ''}Resumo consultado a ${RULES_CHECKED} na DGRM; confirme sempre a legislação em vigor.</p>`;
}
const dist = (a, b) => Math.hypot(a.lat - b.lat, (a.lng - b.lng) * Math.cos(a.lat * Math.PI / 180));

// ---------- 5. páginas dos pesqueiros ----------
for (const s of spots) {
  const r = results.get(s.id);
  const m = r?.model;
  const days = m?.days || [];
  const bi = days.length ? bestIndex(days) : -1;
  const best = days[bi];
  const first = days[0];
  const tideTxt = (first?.ext || []).slice(0, 4).map((e) => `${e.type === 'HW' ? 'preia-mar' : 'baixa-mar'} ${tm(e.time)} (${n1(e.h)} m)`).join(', ');
  const title = `Marés e previsão de pesca — ${s.name} | ${SITE.name}`;
  const desc = best
    ? `${s.name}, marés a ${dm(first.ds)}: ${tideTxt}. Melhor dia para pescar: ${wdShort(best.ds).toLowerCase()} ${dm(best.ds)} (${best.score}/100). Previsão de ${days.length} dias.`
    : `${s.name}: marés, períodos solunares, vento e ondulação, com nota diária para a pesca.`;
  const canonical = `${SITE.url}${s.id}/`;
  const near = SPOTS.filter((x) => x.id !== s.id).sort((a, b) => dist(a, s) - dist(b, s)).slice(0, 6);

  const tideRows = days.slice(0, 4).map((d) => `<tr><th scope="row">${cap(wdShort(d.ds))} ${dm(d.ds)}</th>${d.ext.map((e) => `<td><span class="tag ${e.type}">${e.type === 'HW' ? 'Preia' : 'Baixa'}</span> ${tm(e.time)} · ${n1(e.h)} m</td>`).join('')}${'<td></td>'.repeat(Math.max(0, 4 - d.ext.length))}<td>${d.co?.coef ?? '—'}</td></tr>`).join('');
  const dayRows = days.map((d) => `<tr><th scope="row">${cap(wdShort(d.ds))} ${dm(d.ds)}</th><td><span class="sc-badge" style="background:${scoreColor(d.score)}">${d.score}</span> ${d.lab.txt}</td><td>${d.past ? '—' : `${tm(d.best[0]?.t)}–${tm(d.best[0] ? d.best[0].t + 2 * H : null)}`}</td><td>${n0(d.maxWind)} km/h</td><td>${n1(d.maxHs)} m</td><td>${d.a.name}</td><td>${confLabel(d.conf.c).txt}</td></tr>`).join('');

  const body = `<main class="spot">
    <div class="page-head">
      <nav class="crumbs" aria-label="Navegação"><a href="./">Início</a> <span>›</span> <a href="./#${slug(s.region)}">${esc(s.region)}</a></nav>
      <div class="ph-row">
        <h1><span class="h1-name">${esc(s.name)}</span><span class="h1-sub">Marés e previsão de pesca</span></h1>
        <div class="ph-actions" id="actions"></div>
      </div>
      <div class="modebar"><span class="mb-q">Como vais pescar?</span><div class="seg" id="mode" role="radiogroup" aria-label="Como vais pescar"></div><span class="mb-hint muted" id="modeHint"></span></div>
    </div>
    <div id="error" class="error" hidden></div>
    <div id="alertBar" class="alertbar"></div>
    <section class="week" aria-label="Escolhe o dia">
      <div class="sec-head"><h2>Escolhe o dia</h2><span class="muted small">${STAR_TXT}</span></div>
      <div class="strip" id="days"></div>
    </section>
    <section class="answer" id="answer" aria-label="O essencial do dia"><div class="skeleton" style="height:190px"></div></section>
    <section class="detail tech" id="detail" aria-label="Zona técnica"></section>
    <section class="card seo" aria-label="Resumo — ${esc(s.name)}">
      <p class="updated muted small" id="updated">Atualizado ${dt(builtAt)}</p>
      <h2>Tábua de marés — ${esc(s.name)}</h2>
      <p class="muted">Horas locais de Portugal continental, alturas acima do zero hidrográfico. Precisão medida neste local: ±${n0(s.tideAcc.meanMin)} min e ±${s.tideAcc.meanCm} cm (<a href="precisao/">como medimos</a>). Atualizado ${dt(builtAt)}.</p>
      ${tideRows ? `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Dia</th><th>1.ª maré</th><th>2.ª maré</th><th>3.ª maré</th><th>4.ª maré</th><th>Coef.</th></tr></thead><tbody>${tideRows}</tbody></table></div>` : '<p>Previsão temporariamente indisponível.</p>'}
      <details class="more seo-more"><summary>Resumo em texto: melhores dias, espécies e regras</summary>
      <h2>Melhores dias para pescar — ${esc(s.name)}</h2>
      ${best ? `<p>Nos próximos ${days.length} dias, o melhor dia para pescar neste pesqueiro é <b>${wdLong(best.ds).toLowerCase()}, ${dml(best.ds)}</b>, com nota <b>${best.score}/100</b> (${best.lab.txt.toLowerCase()}) e melhor janela entre as ${tm(best.best[0]?.t)} e as ${tm(best.best[0] ? best.best[0].t + 2 * H : null)}. A nota junta marés, períodos solunares, fase da lua, vento, ondulação e chuva de 7 modelos meteorológicos, 5 modelos de ondulação e do IPMA.</p>
      <div class="tbl-scroll"><table class="tbl"><thead><tr><th>Dia</th><th>Nota</th><th>Melhor janela</th><th>Vento máx.</th><th>Ondas máx.</th><th>Lua</th><th>Confiança</th></tr></thead><tbody>${dayRows}</tbody></table></div>` : ''}
      ${best ? `<h2>Espécies em destaque — ${esc(s.name)}</h2>
      <p>Para ${wdLong(best.ds).toLowerCase()}, ${dml(best.ds)}, as espécies com melhores condições são:</p>
      <ol class="species-list">${best.species.filter((x) => !x.defeso).slice(0, 4).map((x) => `<li><b>${x.name}</b> — nota ${x.score}, melhor janela ${tm(x.best?.t)}–${tm(x.best ? x.best.t + 2 * H : null)}. Tamanho mínimo ${x.min}.</li>`).join('')}</ol>` : ''}
      ${restrictText(s, best)}
      </details>
      <h2>Dicas para pescar aqui</h2>
      <p class="near">${[...(best ? best.species.filter((x) => !x.defeso).slice(0, 3) : SPECIES.slice(0, 3)).map((x) => `<a href="dicas/${guideSlug(x.id)}/">Como pescar ${esc(x.name.toLowerCase())}</a>`), '<a href="dicas/melhor-mare-para-pescar/">Melhor maré para pescar</a>', '<a href="dicas/melhor-hora-para-pescar/">Melhor hora para pescar</a>'].join(' · ')}</p>
      <h2>Outros pesqueiros perto</h2>
      <p class="near">${near.map((x) => `<a href="${x.id}/">${esc(x.name)}</a>`).join(' · ')}</p>
    </section>
    ${ABOUT}
  </main>`;

  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebPage', name: title, description: desc, url: canonical, inLanguage: 'pt-PT', dateModified: new Date(builtAt).toISOString(),
        about: { '@type': 'Place', name: s.name, geo: { '@type': 'GeoCoordinates', latitude: s.lat, longitude: s.lng }, containedInPlace: { '@type': 'Country', name: 'Portugal' } },
        isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: SITE.url },
        { '@type': 'ListItem', position: 2, name: s.region, item: `${SITE.url}#${slug(s.region)}` },
        { '@type': 'ListItem', position: 3, name: s.name, item: canonical }] },
    ],
  };
  await fs.mkdir(path.join(OUT, s.id), { recursive: true });
  await fs.writeFile(path.join(OUT, s.id, 'index.html'), layout({ base: '../', title, desc, canonical, body, jsonld, spotId: s.id }));
}

// ---------- 6. página inicial ----------
const now = Date.now();
const opps = [];
for (const s of summary) for (const d of s.days) if (!d.past && d.win && d.win + 2 * H > now && d.score >= 50 && !d.danger) opps.push({ s, d });
opps.sort((a, b) => b.d.score - a.d.score || a.d.ds - b.d.ds);
const top = [];
// um dia por pesqueiro e no máximo 3 pesqueiros no mesmo dia, para mostrar alternativas
for (const o of opps) {
  if (top.length >= 8) break;
  if (top.some((x) => x.s.id === o.s.id) || top.filter((x) => x.d.ds === o.d.ds).length >= 3) continue;
  top.push(o);
}

// mapa: longitude/latitude -> SVG (a costa desenha-se com os próprios pontos)
const MX = (lng) => 14 + (lng + 9.6) * Math.cos(39.4 * Math.PI / 180) * 150;
const MY = (lat) => 14 + (42.0 - lat) * 150;
const coast = summary.filter((s) => s.mode !== 'estuario' && !['paco-de-arcos', 'trafaria', 'outao'].includes(s.id));
const mapW = Math.ceil(MX(-7.3)), mapH = Math.ceil(MY(36.85));
const dayKeys = (summary[0]?.days || []).map((d) => d.ds);
const mapSvg = `<svg class="pt-map" viewBox="0 0 ${mapW} ${mapH}" role="img" aria-label="Mapa dos pesqueiros com a nota">
  <path d="${coast.map((s, i) => `${i ? 'L' : 'M'}${MX(s.lng).toFixed(1)},${MY(s.lat).toFixed(1)}`).join('')}" class="coast"/>
  ${summary.map((s) => {
    const scores = s.days.map((d) => d.score);
    return `<a href="${s.id}/" class="dot" data-scores="${scores.join(',')}" data-name="${esc(s.name)}"><circle cx="${MX(s.lng).toFixed(1)}" cy="${MY(s.lat).toFixed(1)}" r="7" fill="${scoreColor(Math.max(...scores))}"><title>${esc(s.name)}</title></circle></a>`;
  }).join('')}
  ${[['viana-do-castelo', 'Viana do Castelo'], ['foz-do-douro', 'Porto'], ['figueira-da-foz', 'Figueira da Foz'], ['nazare', 'Nazaré'], ['lisboa', 'Lisboa'], ['sines', 'Sines'], ['sagres', 'Sagres'], ['faro', 'Faro']].map(([id, n]) => { const s = summary.find((x) => x.id === id); return s ? `<text x="${(MX(s.lng) + 13).toFixed(1)}" y="${(MY(s.lat) + 4).toFixed(1)}" class="lbl">${n}</text>` : ''; }).join('')}
</svg>`;

const regionHtml = REGIONS.map((r) => {
  const list = summary.filter((s) => s.region === r);
  if (!list.length) return '';
  return `<section class="region card" id="${slug(r)}" data-region="${esc(r)}">
    <h2>${esc(r)}</h2>
    <div class="rhead" aria-hidden="true"><span></span><span class="rcells">${dayKeys.map((ds, i) => `<i>${i === 0 ? 'H' : wdShort(ds).slice(0, 1)}</i>`).join('')}</span><span>Melhor dia</span></div>
    <div class="rlist">${list.map((s) => {
      const bi = s.days.reduce((b, d, i) => (!d.past && (s.days[b].past || d.score > s.days[b].score) ? i : b), 0);
      const b = s.days[bi];
      return `<a class="rrow" href="${s.id}/" data-name="${esc(s.name.toLowerCase())}">
        <span class="rname">${esc(s.name)}${s.mode === 'estuario' ? ' <small>estuário</small>' : ''}</span>
        <span class="rcells">${s.days.map((d) => `<i style="background:${scoreColor(d.score)};opacity:${0.35 + 0.65 * d.score / 100}" title="${cap(wdShort(d.ds))} ${dm(d.ds)}: ${d.score}"></i>`).join('')}</span>
        <span class="rbest"><b style="color:${scoreColor(b.score)}">${b.score}</b> ${cap(wdShort(b.ds))} ${dm(b.ds)}</span>
      </a>`;
    }).join('')}</div>
  </section>`;
}).join('');

const homeBody = `<main class="home">
  <section class="home-hero">
    <div>
      <h1>Onde e quando pescar em Portugal</h1>
      <p class="lead">Escolhe o pesqueiro e vê logo o melhor dia e a melhor hora.</p>
      <button class="bigsearch" type="button" data-pick>${I.search()}<span>Onde vais pescar?</span></button>
      <div class="hero-cta"><a class="btn" id="continue" href="setubal/" hidden></a></div>
      <p class="hero-upd">Previsão atualizada ${dt(builtAt)}</p>
    </div>
    <svg class="hero-waves" viewBox="0 0 1200 80" preserveAspectRatio="none" aria-hidden="true"><path class="w1" d="M0 40 Q 75 20 150 40 T 300 40 T 450 40 T 600 40 T 750 40 T 900 40 T 1050 40 T 1200 40 T 1350 40 T 1500 40 V80 H0Z"/><path class="w2" d="M0 52 Q 100 34 200 52 T 400 52 T 600 52 T 800 52 T 1000 52 T 1200 52 T 1400 52 T 1600 52 V80 H0Z"/></svg>
  </section>
  <section class="card favs" id="favs" hidden><h2>${I.star()} Os teus pesqueiros</h2><div class="opps" id="favList"></div></section>
  <section class="card best-spots">
    <h2>Os melhores sítios nos próximos dias</h2>
    <div class="opps">${top.slice(0, 6).map(({ s, d }) => `<a class="opp" href="${s.id}/" style="--c:${scoreColor(d.score)}">
      <span class="o-score">${d.score}</span>
      <span class="o-main"><b>${esc(s.name)}</b><small>${esc(s.region)}</small></span>
      <span class="o-when"><b>${cap(wdShort(d.ds))} ${dm(d.ds)}</b><small>${tm(d.win)}–${tm(d.win + 2 * H)} · ${({ alta: 'previsão segura', média: 'pode mudar', baixa: 'ainda incerta' })[confLabel(d.conf).txt]}</small></span>
    </a>`).join('')}</div>
  </section>
  <section class="card com-home" id="comHome" hidden>
    <div class="sec-head"><h2>${I.users()} Da comunidade</h2><a class="small" href="comunidade/">Ver todas →</a></div>
    <div class="ch-row" id="comList"></div>
  </section>
  <section class="card dicas-home">
    <div class="sec-head"><h2>${I.hook()} Dicas de pesca</h2><a class="small" href="dicas/">Ver todas →</a></div>
    <div class="dh-chips">${DICAS.filter((g) => g.cat !== 'especie').slice(0, 4).concat(DICAS.filter((g) => g.cat === 'especie').slice(0, 4)).map((g) => `<a class="chip-l" href="dicas/${g.slug}/">${esc(g.title)}</a>`).join('')}</div>
  </section>
  <details class="card tech-home" id="techHome">
    <summary class="tech-head">
      <span class="th-ic">${I.chart()}</span>
      <span class="th-txt"><b>Zona técnica</b><small>Mapa, quadro de 10 dias de todos os ${spots.length} pesqueiros e procura</small></span>
      <span class="th-chev">${I.down()}</span>
    </summary>
    <div class="tech-home-body">
      <section class="map-card">
        <div class="map-head"><h2>Mapa</h2>
          <div class="seg small" id="mapDay" role="radiogroup" aria-label="Dia do mapa">
            <button data-v="best" role="radio" aria-checked="true">Melhor</button>
            ${dayKeys.slice(0, 3).map((ds, i) => `<button data-v="${i}" role="radio" aria-checked="false">${i === 0 ? 'Hoje' : cap(wdShort(ds))}</button>`).join('')}
          </div></div>
        ${mapSvg}
        <p class="muted small">Cor de cada ponto = nota (verde bom, vermelho mau). Toca num ponto para abrir.</p>
      </section>
      <div class="tech-list">
        <div class="sec-head" id="regioes"><h2>Todos os pesqueiros</h2>
          <input class="search" id="search" type="search" placeholder="Procurar pesqueiro…" aria-label="Procurar pesqueiro"></div>
        <p class="muted small" style="margin:0 2px 10px">Cada quadrado é um dia, de ${dayKeys.length ? `${dm(dayKeys[0])} a ${dm(dayKeys[dayKeys.length - 1])}` : ''} (H = hoje). Verde = bom para pescar, laranja/vermelho = fraco. Nota para o tipo de pesca habitual de cada sítio (costa ou estuário).</p>
        <div class="regions">${regionHtml}</div>
      </div>
    </div>
  </details>
  ${ABOUT}
</main>`;

await fs.writeFile(path.join(OUT, 'index.html'), layout({
  base: './', home: true,
  title: `${SITE.name} — marés e previsão de pesca em Portugal`,
  desc: `Melhores dias e horas para pescar em ${spots.length} pesqueiros da costa portuguesa: marés, solunar, vento, ondulação e avisos do IPMA numa nota diária.`,
  canonical: SITE.url, body: homeBody,
  jsonld: { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: SITE.url, inLanguage: 'pt-PT', description: SITE.tagline },
}));

// ---------- 6b. alertas por calendário (.ics) ----------
// Dias com nota >= 65 viram eventos à hora da melhor janela, com aviso na véspera às 20 h.
// O UID é fixo por pesqueiro e dia, por isso o calendário atualiza o evento em vez de o duplicar.
const icsEsc = (t) => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
const icsDate = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// linhas de no máximo 75 bytes (RFC 5545), sem partir caracteres acentuados ou emojis
const fold = (line) => {
  const out = []; let cur = '', bytes = 0;
  for (const ch of line) {
    const n = Buffer.byteLength(ch);
    if (bytes + n > 74) { out.push(cur); cur = ' '; bytes = 1; }
    cur += ch; bytes += n;
  }
  out.push(cur);
  return out.join('\r\n');
};
await fs.mkdir(path.join(OUT, 'cal'), { recursive: true });
for (const s of spots) {
  const m = results.get(s.id)?.model;
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${SITE.name}//PT`, 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${icsEsc(`${SITE.name} — ${s.name}`)}`, `X-WR-CALDESC:${icsEsc(`Melhores dias para pescar em ${s.name}`)}`,
    'X-WR-TIMEZONE:Europe/Lisbon', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H'];
  for (const d of m?.days || []) {
    if (d.past || d.score < 65 || !d.best[0]) continue;
    const t0 = d.best[0].t, t1 = t0 + 2 * H;
    const sp = d.species.filter((x) => !x.defeso).slice(0, 3).map((x) => x.name).join(', ');
    const tides = d.ext.map((e) => `${e.type === 'HW' ? 'Preia-mar' : 'Baixa-mar'} ${tm(e.time)} (${n1(e.h)} m)`).join(' · ');
    const desc = `Nota ${d.score}/100 (${d.lab.txt}) · confiança ${confLabel(d.conf.c).txt}\nMelhor janela: ${tm(t0)}–${tm(t1)}${d.best[1] ? ` · alternativa ${tm(d.best[1].t)}–${tm(d.best[1].t + 2 * H)}` : ''}\nEspécies: ${sp}\nMarés: ${tides}\nVento máx. ${n0(d.maxWind)} km/h · ondas ${n1(d.maxHs)} m\n${SITE.url}${s.id}/`;
    const eve = new Date(d.ds - 4 * H); // véspera às 20 h, hora de Lisboa (ds é a meia-noite local)
    lines.push('BEGIN:VEVENT', `UID:${s.id}-${icsDate(d.ds).slice(0, 8)}@picada`, `DTSTAMP:${icsDate(builtAt)}`,
      `DTSTART:${icsDate(t0)}`, `DTEND:${icsDate(t1)}`,
      fold(`SUMMARY:${icsEsc(`🎣 ${s.name} — ${d.lab.txt} (${d.score})${sp ? ' · ' + sp.split(', ')[0] : ''}`)}`),
      fold(`DESCRIPTION:${icsEsc(desc)}`), `URL:${SITE.url}${s.id}/`, fold(`LOCATION:${icsEsc(s.name)}`),
      `GEO:${s.lat};${s.lng}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', fold(`DESCRIPTION:${icsEsc(`Amanhã é bom dia para pescar em ${s.name} (${d.score})`)}`),
      `TRIGGER;VALUE=DATE-TIME:${icsDate(eve.getTime())}`, 'END:VALARM', 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  await fs.writeFile(path.join(OUT, 'cal', s.id + '.ics'), lines.join('\r\n') + '\r\n');
}

// ---------- 6c. widgets para outros sites ----------
const WIDGET_CSS = `*{box-sizing:border-box}body{margin:0;font-family:Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#eaf2f9;background:transparent}
a{color:inherit;text-decoration:none}.w{display:block;border-radius:16px;padding:14px 16px 12px;background:linear-gradient(135deg,#12365a,#0b2239 60%,#081a2c);border:1px solid rgba(143,184,222,.22);font-feature-settings:"tnum" 1}
.t{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.n{font-weight:800;font-size:1.05rem}.k{font-size:.68rem;color:#3dd6d0;font-weight:800;letter-spacing:1px;text-transform:uppercase}
.b{display:flex;gap:12px;align-items:center;margin:10px 0}.s{width:58px;height:58px;border-radius:14px;display:grid;place-items:center;font-weight:800;font-size:1.5rem;color:#06111d;flex:none}
.d b{display:block;font-size:.95rem}.d span{font-size:.78rem;color:#8ea6bd}
.g{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:4px;align-items:end;height:62px;margin:6px 0 2px}.g i{display:block;border-radius:4px 4px 2px 2px}
.l{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:4px;font-size:.6rem;color:#8ea6bd;text-align:center}
.m{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:.74rem;color:#c8d8e6;margin-top:8px}.f{display:flex;justify-content:space-between;font-size:.66rem;color:#8ea6bd;margin-top:8px}`;
for (const s of spots) {
  const m = results.get(s.id)?.model;
  const days = (m?.days || []).slice(0, 7);
  if (!days.length) continue;
  const b = days[bestIndex(days)], today = days[0];
  const html = `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>${esc(s.name)} — ${SITE.name}</title><link rel="canonical" href="${SITE.url}${s.id}/"><style>${WIDGET_CSS}</style></head><body>
<a class="w" href="${SITE.url}${s.id}/" target="_blank" rel="noopener">
  <div class="t"><span class="n">${esc(s.name)}</span><span class="k">Previsão de pesca</span></div>
  <div class="b"><span class="s" style="background:${scoreColor(b.score)}">${b.score}</span>
    <span class="d"><b>Melhor dia: ${cap(wdShort(b.ds))} ${dm(b.ds)} · ${b.lab.txt}</b><span>Janela ${tm(b.best[0]?.t)}–${tm(b.best[0] ? b.best[0].t + 2 * H : null)} · ${esc(b.species.find((x) => !x.defeso)?.name || '')}</span></span></div>
  <div class="g" style="--n:${days.length}">${days.map((d) => `<i style="height:${Math.max(6, d.score * 0.62)}px;background:${scoreColor(d.score)}" title="${dm(d.ds)}: ${d.score}"></i>`).join('')}</div>
  <div class="l" style="--n:${days.length}">${days.map((d, i) => `<span>${i === 0 ? 'Hoje' : wdShort(d.ds).slice(0, 3)}</span>`).join('')}</div>
  <div class="m"><span>Marés ${dm(today.ds)}:</span>${today.ext.map((e) => `<span>${e.type === 'HW' ? '▲' : '▼'} ${tm(e.time)} ${n1(e.h)} m</span>`).join('')}</div>
  <div class="f"><span>Atualizado ${dt(builtAt)}</span><span>${SITE.name} ↗</span></div>
</a></body></html>`;
  await fs.mkdir(path.join(OUT, 'widget', s.id), { recursive: true });
  await fs.writeFile(path.join(OUT, 'widget', s.id, 'index.html'), html);
}

// ---------- 6d. precisão (verificação), instantâneo diário e app Android ----------
let ver = null;
try { ver = await verify(SPOTS.filter((s) => SAMPLE.includes(s.id))); } catch (e) { console.warn('! verificação:', e.message); }

// capturas da comunidade (se o Supabase estiver configurado)
let capStats = null;
if (SITE.supabase?.url && SITE.supabase?.anonKey) {
  try {
    const since = new Date(Date.now() - 90 * 864e5).toISOString().slice(0, 10);
    const r = await fetch(`${SITE.supabase.url}/rest/v1/publicacoes?select=pesqueiro,regiao,quantidade,nota_prevista,especie&data=gte.${since}&limit=10000`, { headers: { apikey: SITE.supabase.anonKey, Authorization: `Bearer ${SITE.supabase.anonKey}` } });
    if (r.ok) {
      const rows = await r.json();
      const bands = [[0, 35], [35, 50], [50, 65], [65, 80], [80, 101]].map(([a, b]) => {
        const q = rows.filter((x) => x.nota_prevista != null && x.nota_prevista >= a && x.nota_prevista < b);
        return { a, b, n: q.length, ok: q.filter((x) => x.quantidade > 0).length };
      });
      capStats = { n: rows.length, spots: new Set(rows.map((x) => x.pesqueiro || x.regiao)).size, bands };
    }
  } catch (e) { console.warn('! capturas:', e.message); }
}

// instantâneo compacto do consenso (guardado no ramo "historico" pela Action) para, com o tempo,
// medir o nosso próprio consenso contra o que aconteceu
const snap = { builtAt, spots: {} };
for (const s of spots) {
  const m = results.get(s.id)?.model;
  if (!m) continue;
  snap.spots[s.id] = m.days.map((d) => ({
    ds: d.ds, score: d.score, conf: Math.round(d.conf.c * 100),
    wind: d.hours.map((h) => Math.round(h.c.wind ?? -1)), gust: d.hours.map((h) => Math.round(h.c.gust ?? -1)),
    hs: d.hours.map((h) => (h.c.hs == null ? -1 : Math.round(h.c.hs * 10) / 10)), rain: d.hours.map((h) => Math.round(h.c.rain ?? -1)),
    sp: d.species.slice(0, 3).map((x) => [x.id, x.score]),
  }));
}
await fs.writeFile(path.join(OUT, 'data', 'snapshot.json'), JSON.stringify(snap));

if (SITE.android?.package && SITE.android?.sha256) {
  await fs.mkdir(path.join(OUT, '.well-known'), { recursive: true });
  await fs.writeFile(path.join(OUT, '.well-known', 'assetlinks.json'), JSON.stringify([{
    relation: ['delegate_permission/common.handle_all_urls'],
    target: { namespace: 'android_app', package_name: SITE.android.package, sha256_cert_fingerprints: [SITE.android.sha256] },
  }], null, 2));
}

const n2 = (x) => (x == null ? '—' : x.toLocaleString('pt-PT', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const pctf = (x) => (x == null ? '—' : Math.round(x * 100) + '%');
const bar = (v, max, color) => `<i style="width:${Math.max(2, Math.min(100, (v / max) * 100))}%;background:${color}"></i>`;
const leadName = (l) => (l === 1 ? 'amanhã' : `daqui a ${l} dias`);
const accRows = [...spots].map((s) => `<tr><td><a href="${s.id}/">${esc(s.name)}</a></td><td>${esc(s.region)}</td><td>±${n0(s.tideAcc.meanMin)} min</td><td>${s.tideAcc.p90Min} min</td><td>±${s.tideAcc.meanCm} cm</td><td>${s.tideAcc.p90Cm} cm</td></tr>`).join('');
const L1 = ver?.leads[0], L3 = ver?.leads[1], L5 = ver?.leads[2];
const precBody = `<main>
  <div class="page-head"><nav class="crumbs"><a href="./">Início</a> <span>›</span> <span>Precisão</span></nav>
    <h1>Quanto acertamos</h1></div>
  <section class="card seo">
    <p>Uma previsão só vale alguma coisa se acertar. Aqui medimos, com números, o erro das marés e das previsões de vento, ondas e chuva que usamos — e comparamos com a alternativa mais simples: assumir que amanhã vai estar igual a hoje. Atualizado ${dt(builtAt)}.</p>
    <div class="acc-hero">
      <div class="tile"><div class="t-k">${'Marés'}</div><div class="t-v">±${n1(TIDE_ACC.meanMin)} min</div><div class="t-s">±${n0(TIDE_ACC.meanCm)} cm · 90% dentro de ${Math.round(TIDE_ACC.p90Min)} min</div></div>
      ${L3 ? `<div class="tile"><div class="t-k">Vento a 3 dias</div><div class="t-v">±${n1(L3.wind.mae)} km/h</div><div class="t-s">${pctf(L3.wind.within5)} das horas dentro de 5 km/h</div></div>
      <div class="tile"><div class="t-k">Ondas a 3 dias</div><div class="t-v">±${n2(L3.waves.mae)} m</div><div class="t-s">${pctf(L3.waves.within03)} das horas dentro de 30 cm</div></div>
      <div class="tile"><div class="t-k">Chuva a 3 dias</div><div class="t-v">${pctf(L3.rain.acc)}</div><div class="t-s">dias com/sem chuva acertados</div></div>` : ''}
    </div>
  </section>
  ${ver ? `<section class="card seo"><h2>Vento, ondas e chuva — últimos ${ver.days} dias</h2>
    <p class="muted small">${ver.spots} pesqueiros de amostra, de Viana do Castelo a Faro. Compara o que o modelo previu com 1, 3 e 5 dias de antecedência com o que o mesmo modelo registou no próprio dia (a análise, o melhor estado conhecido), hora a hora. A barra cinzenta é "repetir hoje".</p>
    <div class="grid2" style="margin-top:12px">
      <div class="panel"><div class="p-title">Vento — erro médio (km/h)</div><div class="accbars">${ver.leads.map((l) => `<div class="accbar"><b>${leadName(l.lead)}</b><div class="two"><div>${bar(l.wind.mae, 10, 'var(--accent)')}<span>${n1(l.wind.mae)}</span></div><div>${bar(l.wind.persMae, 10, '#4a6278')}<span>${n1(l.wind.persMae)}</span></div></div></div>`).join('')}</div>
        <p class="small muted">Vento forte (&gt;25 km/h): a previsão a 1 dia apanhou ${pctf(L1.wind.pod)} dos episódios (${L1.wind.events} horas), com ${pctf(L1.wind.far)} de falsos alarmes; a 3 dias ${pctf(L3.wind.pod)} e ${pctf(L3.wind.far)}; a 5 dias ${pctf(L5.wind.pod)} e ${pctf(L5.wind.far)}.</p></div>
      <div class="panel"><div class="p-title">Ondas — erro médio (m)</div><div class="accbars">${ver.leads.map((l) => `<div class="accbar"><b>${leadName(l.lead)}</b><div class="two"><div>${bar(l.waves.mae, 1.5, '#6fd0ff')}<span>${n2(l.waves.mae)}</span></div><div>${bar(l.waves.persMae, 1.5, '#4a6278')}<span>${n2(l.waves.persMae)}</span></div></div></div>`).join('')}</div>
        <div class="p-title" style="margin-top:14px">Chuva — dias acertados</div><div class="accbars">${ver.leads.map((l) => `<div class="accbar"><b>${leadName(l.lead)}</b><div class="two"><div>${bar(l.rain.acc, 1, '#4fa8e8')}<span>${pctf(l.rain.acc)}</span></div><div>${bar(l.rain.persAcc, 1, '#4a6278')}<span>${pctf(l.rain.persAcc)}</span></div></div></div>`).join('')}</div></div>
    </div>
    <p class="small muted">Limitação honesta: a referência é a análise do modelo, não medições de boias ou estações, por isso estes erros são algo otimistas. A nota usa a mediana de 7 modelos, que costuma errar menos do que um modelo sozinho. Desde ${dm(builtAt)} guardamos cada previsão do nosso consenso para medir também esse ganho.</p>
  </section>` : ''}
  <section class="card seo"><h2>Marés — erro por pesqueiro</h2>
    <p class="muted small">Calibração com todo o mês de novembro de 2026 (cerca de 116 preia-mares e baixa-mares por local) contra as tabelas publicadas, medida em validação cruzada: ajustamos com 25 dias e testamos nos 5 dias que ficaram de fora, repetindo para o mês inteiro. Os erros maiores estão nas rias e estuários, onde o atraso da maré muda com a amplitude.</p>
    <div class="tbl-scroll"><table class="tbl"><thead><tr><th>Pesqueiro</th><th>Região</th><th>Hora (média)</th><th>Hora (90%)</th><th>Altura (média)</th><th>Altura (90%)</th></tr></thead><tbody>${accRows}</tbody></table></div>
  </section>
  <section class="card seo"><h2>Capturas reais</h2>
    ${capStats && capStats.n ? `<p>${capStats.n} saídas registadas em ${capStats.spots} pesqueiros nos últimos 90 dias. Percentagem de saídas com peixe por nota prevista:</p>
      <div class="accbars">${capStats.bands.map((b) => `<div class="accbar"><b>${b.a}–${Math.min(100, b.b - 1)}</b><div class="two"><div>${bar(b.n ? b.ok / b.n : 0, 1, scoreColor(b.a + 5))}<span>${b.n ? pctf(b.ok / b.n) : '—'} · ${b.n}</span></div></div></div>`).join('')}</div>
      <p class="small muted">Se a nota funciona, as barras sobem da esquerda para a direita. Com mais registos, os pesos da nota passam a ser afinados por estes dados.</p>`
      : '<p>Ainda sem registos suficientes. Cada saída registada — com ou sem peixe — ajuda a medir se a nota acerta. Publica-as na <a href="comunidade/">Comunidade</a> ou no botão «Publicar» da página de cada pesqueiro.</p>'}
  </section>
  ${ABOUT}
</main>`;
await fs.mkdir(path.join(OUT, 'precisao'), { recursive: true });
await fs.writeFile(path.join(OUT, 'precisao', 'index.html'), layout({
  base: '../', home: true,
  title: `Quanto acertamos — precisão das previsões | ${SITE.name}`,
  desc: `Erro medido das marés (±${n1(TIDE_ACC.meanMin)} min) e das previsões de vento, ondas e chuva nos últimos 30 dias, comparado com "repetir hoje".`,
  canonical: `${SITE.url}precisao/`, body: precBody,
  jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: 'Quanto acertamos', url: `${SITE.url}precisao/`, inLanguage: 'pt-PT' },
}));


// ---------- 6b. comunidade: entrar, perfil, feed (o conteúdo vem do servidor, no browser) ----------
const COMMUNITY = !!(SITE.supabase?.url && SITE.supabase?.anonKey);
const RULES_HTML = `<section class="card" id="regras"><h2>Regras da comunidade</h2>
    <ul class="rules-list">
      <li><b>Só fotos tuas.</b> Publica o que tu apanhaste, com fotos tiradas por ti.</li>
      <li><b>Respeita a lei.</b> Peixe abaixo do tamanho mínimo ou em defeso não se publica — volta à água. <a href="setubal/">Tamanhos mínimos e regras</a> estão na página de cada pesqueiro.</li>
      <li><b>Pesqueiros secretos são teus.</b> Podes mostrar só a região. Não insistas com quem não quer dizer onde foi.</li>
      <li><b>Sem publicidade, insultos ou vendas.</b> Isto é para partilhar pescarias e ajudar quem pergunta.</li>
      <li><b>Responde como gostavas que te respondessem.</b> Toda a gente começou por algum lado.</li>
      <li><b>Regista também as saídas sem peixe.</b> É assim que se vê se a nota da Picada acerta.</li>
    </ul>
    <p class="small muted">Qualquer pessoa com conta pode denunciar uma publicação, um tópico ou um comentário. Com 3 denúncias deixa de aparecer até alguém rever. Contas que não cumpram as regras podem ser apagadas.</p></section>`;
const cmTabs = (on) => `<nav class="cm-tabs" aria-label="Comunidade">
    <a href="comunidade/" ${on === 'c' ? 'aria-current="page"' : ''}>${I.camera()} Capturas</a>
    <a href="forum/" ${on === 'f' ? 'aria-current="page"' : ''}>${I.forum()} Fórum</a>
  </nav>`;
// Enquanto o Supabase não está ligado, as páginas da comunidade mostram o que aí vem.
// O conteúdo a sério fica no HTML, escondido; em localhost com ?mock aparece no lugar disto.
const SOON = (forum) => `<section class="soon" id="soon">
    <div class="soon-hero">
      <span class="soon-tag">Em breve</span>
      <h1>${forum ? `${I.forum()} Fórum da Picada` : `${I.users()} Comunidade da Picada`}</h1>
      <p class="lead">${forum ? 'Um fórum para quem pesca em Portugal perguntar, ajudar e combinar saídas.' : 'Um sítio para quem pesca em Portugal partilhar o que apanha, perguntar e ajudar.'} Está quase pronto.</p>
    </div>
    <div class="soon-grid">
      <div class="soon-card">${I.camera()}<b>Capturas com fotos</b><p>Publica o que apanhaste: espécie, tamanho, isco e a nota que a Picada dava para essa hora.</p></div>
      <div class="soon-card">${I.forum()}<b>Fórum</b><p>Técnicas e iscos, material, leis e licenças, e como está o mar em cada sítio.</p></div>
      <div class="soon-card">${I.pin()}<b>Ligado a cada pesqueiro</b><p>Na página de cada pesqueiro vais ver as capturas e as conversas de quem lá esteve.</p></div>
      <div class="soon-card">${I.lock()}<b>Pesqueiros secretos ficam secretos</b><p>Podes mostrar só a região. A localização GPS sai das fotos antes de saírem do telemóvel.</p></div>
      <div class="soon-card">${I.bell()}<b>Avisos</b><p>Sabes logo quando alguém comenta as tuas capturas, te responde ou te menciona.</p></div>
      <div class="soon-card">${I.chart()}<b>A nota posta à prova</b><p>Cada saída registada, com ou sem peixe, mostra se a previsão acerta.</p></div>
    </div>
    <div class="soon-next">
      <b>Enquanto não abre</b>
      <div class="soon-btns"><a class="btn" href="./">${I.pin()} Ver a previsão</a><a class="btn ghost" href="dicas/">${I.hook()} Dicas de pesca</a></div>
    </div>
  </section>`;
const cmPages = [
  { dir: 'comunidade', script: 'community/page-comunidade', title: `Comunidade — capturas de quem pesca em Portugal | ${SITE.name}`,
    desc: 'Capturas reais publicadas por pescadores em Portugal: espécie, tamanho, isco, pesqueiro e a nota da Picada para essa hora.',
    body: `<main class="cm-page">${COMMUNITY ? '' : SOON(false)}<div class="cm-app" id="cmApp"${COMMUNITY ? '' : ' hidden'}>
  <section class="cm-hero">
    <div><h1>${I.users()} Comunidade</h1><p class="lead">O que se está a apanhar, onde e com que isco — publicado por quem lá esteve.</p></div>
    <button class="btn" type="button" id="publish">${I.camera()} Publicar captura</button>
  </section>
  ${cmTabs('c')}
  <div class="cm-bar" id="cmBar">
    <select id="fRegiao" aria-label="Região"></select>
    <select id="fEspecie" aria-label="Espécie"></select>
  </div>
  <div class="cm-layout">
    <div class="cm-main">
      <section id="one" hidden><div id="oneBox" class="posts-col"></div><p class="small"><a href="comunidade/">Ver todas as capturas →</a></p></section>
      <div id="feed" class="posts-col"></div>
      <button class="btn ghost cm-more" type="button" id="more" hidden>Ver mais</button>
    </div>
    <aside class="cm-side">
      <div class="card side-card" id="sideStats"></div>
      <div class="card side-card" id="sideForum"></div>
      ${RULES_HTML}
    </aside>
  </div>
</div></main>` },
  { dir: 'forum', script: 'community/page-forum', title: `Fórum de pesca — perguntas, dicas e saídas | ${SITE.name}`,
    desc: 'Fórum de pesca em Portugal: técnicas e iscos, pesqueiros e condições do mar, material, leis e saídas em grupo.',
    body: `<main class="cm-page">${COMMUNITY ? '' : SOON(true)}<div class="cm-app" id="cmApp"${COMMUNITY ? '' : ' hidden'}>
  <section class="cm-hero">
    <div><h1>${I.forum()} Fórum</h1><p class="lead">Perguntas, dicas e conversas entre quem pesca em Portugal.</p></div>
    <button class="btn" type="button" id="newTopic">${I.plus()} Novo tópico</button>
  </section>
  ${cmTabs('f')}
  <div class="cm-layout">
    <div class="cm-main" id="forum"><div class="skeleton" style="height:320px"></div></div>
    <aside class="cm-side">
      <div class="card side-card" id="secs"></div>
      ${RULES_HTML}
    </aside>
  </div>
</div></main>` },
  { dir: 'perfil', script: 'community/page-perfil', noindex: true, title: `Perfil | ${SITE.name}`, desc: 'Perfil de pescador na Picada.',
    body: '<main class="cm-page narrow"><div id="perfil"><div class="skeleton" style="height:260px"></div></div></main>' },
  { dir: 'entrar', script: 'community/page-entrar', noindex: true, title: `Entrar | ${SITE.name}`, desc: 'Entra na Picada para publicar as tuas capturas.',
    body: '<main class="cm-page narrow"><section class="card auth" id="entrar"><div class="skeleton" style="height:240px"></div></section></main>' },
];
for (const p of cmPages) {
  await fs.mkdir(path.join(OUT, p.dir), { recursive: true });
  await fs.writeFile(path.join(OUT, p.dir, 'index.html'), layout({
    base: '../', home: true, script: p.script, noindex: p.noindex || !COMMUNITY,
    title: p.title, desc: p.desc, canonical: `${SITE.url}${p.dir}/`, body: p.body,
    jsonld: { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, url: `${SITE.url}${p.dir}/`, inLanguage: 'pt-PT' },
  }));
}

// ---------- 6c. dicas: /dicas/ e uma página por tema ----------
// Conteúdo em scripts/dicas.mjs. Nas espécies junta os pesqueiros onde a nota está melhor esta semana.
const catName = Object.fromEntries(CATS.map((c) => [c.id, c.name]));
const spBest = (spId) => {
  const out = [];
  for (const s of spots) {
    const days = results.get(s.id)?.model?.days || [];
    let b = null;
    for (const d of days) {
      if (d.past) continue;
      const x = d.species?.find((y) => y.id === spId);
      if (x && !x.defeso && (!b || x.score > b.score)) b = { s, d, score: x.score, t: x.best?.t };
    }
    if (b) out.push(b);
  }
  return out.sort((a, b) => b.score - a.score).slice(0, 6);
};
const srcHtml = (g) => `<details class="more g-src"><summary>Fontes (${g.src.length}) e como escolhemos</summary>
      <p class="small">Lemos fóruns e Reddit portugueses, espanhóis e britânicos, guias de pesca e fontes oficiais. Só entra o que aparece em <b>pelo menos 3 fontes independentes</b> sem ser contrariado. O que divide os pescadores fica em «Onde não há acordo». O texto é nosso; as regras e tamanhos vêm da DGRM.</p>
      <ol class="small">${g.src.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener nofollow">${esc(n)}</a></li>`).join('')}</ol></details>`;
for (const g of DICAS) {
  const url = `${SITE.url}dicas/${g.slug}/`;
  const best = g.sp ? spBest(g.sp) : [];
  const sp = g.sp && SPECIES.find((x) => x.id === g.sp);
  const related = DICAS.filter((x) => x !== g && x.cat === g.cat).slice(0, 4)
    .concat(g.cat === 'especie' ? DICAS.filter((x) => ['melhor-mare-para-pescar', 'melhor-isco-para-pesca-no-mar'].includes(x.slug)) : DICAS.filter((x) => x.cat === 'especie').slice(0, 3));
  const body = `<main class="guide">
    <nav class="crumbs" aria-label="Navegação"><a href="./">Início</a> <span>›</span> <a href="dicas/">Dicas</a> <span>›</span> <a href="dicas/#${g.cat}">${esc(catName[g.cat])}</a></nav>
    <article class="card g-art">
      <h1>${esc(g.title)}</h1>
      <div class="g-short"><span class="g-k">${I.star()} Resposta curta</span><p>${g.short}</p></div>
      ${g.sections.map(([h, html]) => `<h2>${esc(h)}</h2>${html}`).join('\n      ')}
      ${g.safety ? `<div class="warnbox lv2">${I.alert()}<div>${g.safety}</div></div>` : ''}
      ${g.nodeal ? `<div class="g-box g-nodeal"><h2>Onde não há acordo</h2><p>${g.nodeal}</p></div>` : ''}
      ${g.picada || best.length ? `<div class="g-box g-picada"><h2>${I.chart()} Com a Picada</h2>${g.picada ? `<p>${g.picada}</p>` : ''}
        ${best.length ? `<h3>Onde ${esc(sp.name.toLowerCase())} está melhor nos próximos dias</h3>
        <div class="opps">${best.map(({ s, d, score, t }) => `<a class="opp" href="${s.id}/" style="--c:${scoreColor(score)}"><span class="o-score">${score}</span><span class="o-main"><b>${esc(s.name)}</b><small>${esc(s.region)}</small></span><span class="o-when"><b>${cap(wdShort(d.ds))} ${dm(d.ds)}</b><small>${t ? `${tm(t)}–${tm(t + 2 * H)}` : ''}</small></span></a>`).join('')}</div>
        <p class="small muted">Nota da espécie (0–100) para a melhor janela de 2 h. Atualizado ${dt(builtAt)}.</p>` : ''}</div>` : ''}
      <h2>Perguntas frequentes</h2>
      <div class="g-faq">${g.faq.map(([q, a]) => `<details class="more"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
      ${srcHtml(g)}
      <p class="small muted g-rev">Revisto a ${DICAS_REVISTO}. Dicas gerais: cada pesqueiro tem as suas manhas. Confirma sempre as regras na DGRM.</p>
    </article>
    <section class="card g-rel"><h2>Mais dicas</h2><div class="dh-chips">${related.map((x) => `<a class="chip-l" href="dicas/${x.slug}/">${esc(x.title)}</a>`).join('')}</div></section>
  </main>`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Article', headline: g.title, description: g.desc, url, inLanguage: 'pt-PT', dateModified: '2026-12-03', datePublished: '2026-12-03',
      author: { '@type': 'Organization', name: SITE.name, url: SITE.url }, publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
      ...(sp ? { about: { '@type': 'Thing', name: sp.name, alternateName: sp.sci } } : {}) },
    { '@type': 'FAQPage', mainEntity: g.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Início', item: SITE.url },
      { '@type': 'ListItem', position: 2, name: 'Dicas', item: `${SITE.url}dicas/` },
      { '@type': 'ListItem', position: 3, name: g.title, item: url }] },
  ] };
  await fs.mkdir(path.join(OUT, 'dicas', g.slug), { recursive: true });
  await fs.writeFile(path.join(OUT, 'dicas', g.slug, 'index.html'), layout({
    base: '../../', home: true, title: `${g.seo} | ${SITE.name}`, desc: g.desc, canonical: url, body, jsonld }));
}
const dicasBody = `<main class="guide">
  <nav class="crumbs" aria-label="Navegação"><a href="./">Início</a> <span>›</span> <span>Dicas</span></nav>
  <section class="card g-art g-index">
    <h1>${I.hook()} Dicas de pesca</h1>
    <p class="lead">O que os pescadores portugueses (e não só) repetem uns aos outros: lemos fóruns, Reddit, guias e fontes oficiais e ficámos só com o que é <b>consistente entre várias pessoas</b>. Onde não há acordo, dizemos.</p>
    ${CATS.map((c) => `<h2 id="${c.id}">${esc(c.name)}</h2><p class="muted small">${esc(c.lead)}</p>
    <div class="g-list">${DICAS.filter((g) => g.cat === c.id).map((g) => `<a class="g-item" href="dicas/${g.slug}/"><b>${esc(g.title)}</b><small>${esc(g.desc)}</small></a>`).join('')}</div>`).join('')}
    <details class="more g-src"><summary>Como escolhemos estas dicas</summary>
      <p class="small">Só entra uma dica se aparecer em <b>pelo menos 3 fontes independentes</b> (pessoas, fóruns ou sites diferentes) sem ser contrariada. Fóruns e Reddit portugueses primeiro, porque são as nossas espécies e a nossa costa; fóruns espanhóis e britânicos para as técnicas; DGRM para regras e tamanhos. Opiniões de uma só pessoa ficam de fora. O texto é escrito por nós e cada página lista as fontes.</p></details>
    <p class="small muted">Revisto a ${DICAS_REVISTO}.</p>
  </section>
</main>`;
await fs.writeFile(path.join(OUT, 'dicas', 'index.html'), layout({
  base: '../', home: true, title: `Dicas de pesca: marés, iscos, técnicas e espécies | ${SITE.name}`,
  desc: 'Dicas de pesca em Portugal confirmadas por muitos pescadores: como pescar robalo, sargo, dourada, choco e lula, melhor maré e hora, iscos e montagens.',
  canonical: `${SITE.url}dicas/`, body: dicasBody,
  jsonld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Dicas de pesca', url: `${SITE.url}dicas/`, inLanguage: 'pt-PT',
    hasPart: DICAS.map((g) => ({ '@type': 'Article', headline: g.title, url: `${SITE.url}dicas/${g.slug}/` })) },
}));

// ---------- 7. sitemap, robots, 404 ----------
const iso = new Date(builtAt).toISOString();
await fs.writeFile(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE.url}</loc><lastmod>${iso}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>
<url><loc>${SITE.url}precisao/</loc><lastmod>${iso}</lastmod><changefreq>daily</changefreq><priority>0.5</priority></url>${COMMUNITY ? ['comunidade', 'forum'].map((d) => `<url><loc>${SITE.url}${d}/</loc><lastmod>${iso}</lastmod><changefreq>hourly</changefreq><priority>0.7</priority></url>`).join('') : ''}
${spots.map((s) => `<url><loc>${SITE.url}${s.id}/</loc><lastmod>${iso}</lastmod><changefreq>hourly</changefreq><priority>0.8</priority></url>`).join('\n')}
<url><loc>${SITE.url}dicas/</loc><lastmod>${iso}</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>
${DICAS.map((g) => `<url><loc>${SITE.url}dicas/${g.slug}/</loc><lastmod>${iso}</lastmod><changefreq>daily</changefreq><priority>0.7</priority></url>`).join('\n')}
</urlset>
`);
await fs.writeFile(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE.url}sitemap.xml\n`);
await fs.writeFile(path.join(OUT, '404.html'), `<!doctype html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Página não encontrada | ${SITE.name}</title>
<script>/* endereços antigos ?spot=x */ var m=location.search.match(/spot=([a-z-]+)/); var a={caparica:'costa-da-caparica',espichel:'cabo-espichel'}; if(m){location.replace('${new URL(SITE.url).pathname}'+(a[m[1]]||m[1])+'/');}</script>
<link rel="stylesheet" href="${new URL(SITE.url).pathname}css/style.css"></head><body><main style="max-width:600px;margin:80px auto;text-align:center"><h1>Página não encontrada</h1><p><a href="${new URL(SITE.url).pathname}">Voltar ao início</a></p></main></body></html>`);

console.log(`Site em ${OUT} (${spots.length} páginas)${failed ? ` · ${failed} pesqueiros com falhas` : ''}`);
