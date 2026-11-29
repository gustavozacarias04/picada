import { SPOTS, MODES, ALIASES, DEFAULT_SPOT, MAX_DATA_AGE_H, SITE } from './config.js';
import { MIN_SIZES, PROHIBITED, GENERAL, SRC, AREAS, RULES_CHECKED, spotRules } from './rules.js';
import { catchesEnabled, submitCatch, fetchCatches, summarize, BAITS } from './catches.js';
import { SPECIES } from './species.js';
import { fetchSources, SOURCE_LIST } from './sources.js';
import { buildModel, bestIndex } from './model.js';
import { IPMA_WEATHER, IPMA_WIND, LEVEL_PT } from './consensus.js';
import { I, windArrow, moonSvg, weatherIcon } from './ui/icons.js';
import { tideChart, windChart, waveChart, CW, L, R } from './ui/charts.js';
import { initPicker, rememberSpot } from './ui/picker.js';
import { tm, wdShort, wdLong, dm, dml, dt, cap, n0, n1, pct, dur, compass, label, scoreColor, confLabel, WMO_PT } from './ui/format.js';

const H = 3600e3, MIN = 60e3;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------- estado ----------
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* cheio */ } },
};
const params = new URLSearchParams(location.search);
const want = window.__SPOT || ALIASES[params.get('spot')] || params.get('spot') || store.get('spot');
const state = {
  spot: SPOTS.find((s) => s.id === want)?.id || DEFAULT_SPOT,
  mode: null, tab: 'dia', day: null, hour: null, model: null, src: null,
};
const spotObj = () => SPOTS.find((s) => s.id === state.spot);
state.mode = MODES[params.get('mode')] ? params.get('mode') : store.get('mode:' + state.spot, null) || spotObj().mode;
store.set('spot', state.spot);
rememberSpot(state.spot);
try { Object.keys(localStorage).filter((k) => k.startsWith('src:') || k.startsWith('raw:')).forEach((k) => localStorage.removeItem(k)); } catch { /* privado */ }

const TABS = () => [
  { id: 'dia', label: 'Gráfico', ic: I.clock },
  { id: 'especies', label: 'Espécies', ic: I.hook },
  { id: 'tempo', label: 'Tempo e mar', ic: I.wave },
  ...(catchesEnabled() ? [{ id: 'capturas', label: 'Capturas', ic: I.fish }] : []),
  { id: 'regras', label: 'Regras', ic: I.scale },
];
const MODE_IC = { costa: I.fish, barco: I.wave, estuario: I.tide };

// ---------- carregamento ----------
// 1.º os dados pré-calculados no servidor (data/<id>.json, renovados a cada 6 h);
// só se faltarem ou estiverem velhos é que a app pede diretamente às APIs.
async function getData(force) {
  try {
    const r = await fetch(`data/${state.spot}.json`, { cache: force ? 'reload' : 'no-cache' });
    if (r.ok) {
      const j = await r.json();
      if (Date.now() - j.fetchedAt < MAX_DATA_AGE_H * H) return j;
    }
  } catch { /* sem rede ou sem ficheiro */ }
  return fetchSources(spotObj());
}

let loadedAt = 0;
async function load(force = false) {
  $('#error').hidden = true;
  try {
    const src = await getData(force);
    loadedAt = Date.now();
    render(src);
  } catch (err) {
    console.error(err);
    if (state.src) showError(`Sem ligação (${err.message}). A mostrar a previsão de ${dt(state.src.fetchedAt)}.`);
    else showError(`Não foi possível obter a previsão: ${err.message}. Verifica a ligação e tenta outra vez.`);
  }
}
function showError(msg) { const e = $('#error'); e.textContent = msg; e.hidden = false; }

function render(src) {
  state.src = src;
  const m = buildModel(src, spotObj(), state.mode);
  state.model = m;
  if (!m.days.length) { showError('A previsão recebida não tem dias completos.'); return; }
  if (state.day == null || state.day >= m.days.length) state.day = bestIndex(m.days);
  $('#updated').textContent = `Atualizado ${dt(m.fetchedAt)} · ${m.okCount} de ${SOURCE_LIST.length} fontes`;
  renderAnswer(state.shown ? null : 'in'); renderDays(); renderDetail();
  state.shown = true;
}

// ---------- animações (curtas; desligadas com "reduzir movimento") ----------
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// repete uma animação CSS num elemento que já existe
function replay(el, cls) {
  if (!el || calm()) return;
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
}
// a nota sobe de 0 até ao valor, ao mesmo ritmo do anel
// (o valor final fica sempre garantido, mesmo que o separador esteja escondido e não haja frames)
function countUp(el, to, ms = 700) {
  if (!el || calm() || document.hidden) return;
  const t0 = performance.now();
  const step = (t) => {
    if (!el.isConnected) return;
    const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - (1 - k) ** 3;
    el.textContent = Math.round(to * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame((t) => { el.textContent = '0'; step(t); });
  setTimeout(() => { el.textContent = to; }, ms + 150);
}

// ---------- pequenos componentes ----------
const dayName = (d, i) => (i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : wdShort(d.ds));
const winTxt = (w) => (w ? `${tm(w.t)}–${tm(w.t + 2 * H)}` : '—');
const reasonsHtml = (chips, n = 5) => `<ul class="reasons">${chips.slice(0, n).map(([k, t]) => `<li class="${k || 'neu'}">${k === 'pos' ? I.check() : k === '' ? I.info() : I.alert()}<span>${t}</span></li>`).join('')}</ul>`;
const factor = (name, v) => `<div class="factor"><span>${name}</span><div class="fb"><i style="width:${Math.round(clamp(v) * 100)}%"></i></div><span class="n">${Math.round(clamp(v) * 100)}</span></div>`;
const badge = (d) => `<span class="badge-lab ${d.lab.cls}"><b>${d.lab.txt}</b><span>${d.score}</span></span>`;

// ---------- o essencial: cartão do dia escolhido ----------
const dayTitle = (d, i) => (i === 0 ? 'Hoje, ' : i === 1 ? 'Amanhã, ' : wdLong(d.ds) + ', ') + dml(d.ds);
const lvl = (cls, txt) => `<span class="t-s ${cls}">${txt}</span>`;

// quatro factos, cada um com um veredicto em palavras simples
function tiles(d) {
  const mode = state.mode, w = d.maxWind, g = d.maxGust, hs = d.maxHs;
  const times = (k) => d.ext.filter((e) => e.type === k).map((e) => tm(e.time)).join(' · ') || '—';
  const tide = d.co ? (d.co.coef >= 80 ? lvl('ok', 'Marés vivas: muita corrente') : d.co.coef < 50 ? lvl('mid', 'Marés mortas: pouca corrente') : lvl('ok', 'Marés médias')) : '';
  const wind = w <= 20 ? lvl('ok', 'Fraco: bom') : w <= 30 ? lvl('mid', 'Moderado') : lvl('bad', 'Forte: difícil');
  let sea;
  if (mode === 'barco') sea = hs < 1 ? lvl('ok', 'Calmo: bom') : hs <= 2 ? lvl('mid', 'Agitado') : lvl('bad', 'Perigoso');
  else if (mode === 'estuario') sea = hs < 1.5 ? lvl('ok', 'Abrigado') : lvl('mid', 'Mar lá fora agitado');
  else sea = hs < 0.5 ? lvl('mid', 'Muito calmo') : hs <= 1.5 ? lvl('ok', 'Mexido: bom') : hs <= 2.5 ? lvl('mid', 'Agitado: cuidado') : lvl('bad', 'Perigoso nas rochas');
  const r = d.daily.rain ?? 0;
  const rain = r < 20 ? lvl('ok', 'Sem chuva') : r < 50 ? lvl('mid', `Pode chover (${n0(r)}%)`) : lvl('bad', `Chuva provável (${n0(r)}%)`);
  return `<div class="tiles">
    <div class="tile"><div class="t-k">${I.tide()} Maré</div><div class="t-v"><span class="tag HW">${I.up()}Cheia</span> ${times('HW')}</div><div class="t-v"><span class="tag LW">${I.dn()}Vazia</span> ${times('LW')}</div>${tide}</div>
    <div class="tile"><div class="t-k">${I.wind()} Vento</div><div class="t-v">${d.midDir != null ? windArrow(d.midDir, 15) : ''} até ${n0(w)} km/h</div><div class="t-v2">rajadas até ${n0(g)}</div>${wind}</div>
    <div class="tile"><div class="t-k">${I.wave()} Ondas</div><div class="t-v">até ${n1(hs)} m</div><div class="t-v2">${d.sst != null ? `água a ${n0(d.sst)}°` : '&nbsp;'}</div>${sea}</div>
    <div class="tile"><div class="t-k">${I.cloudSun()} Tempo</div><div class="t-v">${weatherIcon(d.daily.code, 18)} ${WMO_PT[d.daily.code] || '—'}</div><div class="t-v2">${n0(d.daily.tmin)}–${n0(d.daily.tmax)}°</div>${rain}</div>
  </div>`;
}

// anim: 'in' (primeira vez), 'l'/'r' (veio do dia seguinte/anterior) ou nada (atualização silenciosa)
function renderAnswer(anim = null) {
  const m = state.model, bi = bestIndex(m.days), i = state.day, d = m.days[i], b = m.days[bi];
  const el = $('#answer');
  el.className = 'answer ' + d.lab.cls;
  if (anim && !calm()) el.dataset.anim = anim; else delete el.dataset.anim;
  const conf = confLabel(d.conf.c);
  const fish = d.species.filter((x) => !x.defeso && x.score >= 30).slice(0, 3);
  const warns = [
    ...d.restrictions.map((x) => [x.level === 'ban' ? 'lv3' : x.level === 'boat' ? 'lv2' : 'lv1', x.text]),
    ...(d.ip.warnings || []).map((w) => [`lv${({ yellow: 1, orange: 2, red: 3 })[w.awarenessLevelID] || 1}`, `Aviso ${LEVEL_PT[w.awarenessLevelID]} do IPMA: ${w.awarenessTypeName.toLowerCase()} (${tm(w.start)}–${tm(w.end)}).`]),
  ];
  el.innerHTML = `
    <div class="ans-nav">
      <button class="icon-btn" id="prev" aria-label="Dia anterior" ${i === 0 ? 'disabled' : ''}>${I.left()}</button>
      ${i === bi ? `<span class="best-is">${I.star()} O melhor dia</span>`
        : `<button class="best-go" type="button" id="ansGo">${I.star()} Melhor dia: <b>${dayName(b, bi)} ${dm(b.ds)}</b> (${b.score}) ${I.right()}</button>`}
      <button class="icon-btn" id="next" aria-label="Dia seguinte" ${i === m.days.length - 1 ? 'disabled' : ''}>${I.right()}</button>
    </div>
    <div class="ans-main">
      <div class="ring" style="--p:${d.score}"><div><b>${d.score}</b><span>de 100</span></div></div>
      <div class="ans-txt">
        <h2 class="ans-day">${dayTitle(d, i)}</h2>
        <div class="ans-when">${badge(d)}</div>
      </div>
    </div>
    <div class="ans-hours">${d.past ? '<span class="muted">As melhores horas deste dia já passaram.</span>'
      : `<span class="ah-k">${I.clock()} Melhores horas</span><span class="ah-v"><b>${winTxt(d.best[0])}</b>${d.best[1] ? `<span class="muted">e</span><b>${winTxt(d.best[1])}</b>` : ''}</span>`}</div>
    ${warns.length ? `<div class="ans-warn">${warns.map(([c, t]) => `<div class="warnbox ${c}">${I.alert()}<div>${t}</div></div>`).join('')}</div>` : ''}
    ${tiles(d)}
    ${fish.length ? `<div class="ans-fish"><span class="af-k">${I.hook()} Peixe com mais hipóteses</span><div class="af-list">${fish.map((x) => `<button class="fchip" type="button" data-goto="especies" style="--c:${scoreColor(x.score)}">${x.name}<b>${x.score}</b></button>`).join('')}</div></div>` : ''}
    ${reasonsHtml(d.chips, 3)}
    <div class="ans-foot">
      <span class="conf ${conf.cls}"><span class="dots"><i></i><i></i><i></i></span>${conf.long}</span>
    </div>
    ${i === 0 ? nowLine() : ''}`;
  $('#prev').onclick = () => selectDay(i - 1);
  $('#next').onclick = () => selectDay(i + 1);
  $('#ansGo')?.addEventListener('click', () => selectDay(bi));
  $$('#answer [data-goto]').forEach((x) => { x.onclick = () => openTech(x.dataset.goto); });
  if (el.dataset.anim) countUp(el.querySelector('.ring b'), d.score);
  renderAlerts();
}

// linha "agora" (só faz sentido com dados de hoje)
function nowLine() {
  const m = state.model, now = Date.now(), today = m.days[0];
  const hr = today?.hours.find((x) => now >= x.t && now < x.t + H);
  if (!hr) return '';
  const c = hr.c, next = m.tide.ext.find((e) => e.time > now), rising = m.tide.rate(now) > 0;
  return `<div class="nowline"><span class="nl-k">Agora</span>
    <span>${I.tide()} ${rising ? 'A encher' : 'A vazar'}${next ? ` · ${next.type === 'HW' ? 'cheia' : 'vazia'} às ${tm(next.time)}` : ''}</span>
    <span>${windArrow(c.dir, 15)} ${n0(c.wind)} km/h ${compass(c.dir)}</span>
    <span>${I.wave()} ${n1(c.hs)} m</span>
    ${c.sst != null ? `<span>${I.thermo()} água ${n0(c.sst)}°</span>` : ''}</div>`;
}

// faixa no topo: só os avisos de HOJE quando se está a ver outro dia (o cartão já mostra os do dia escolhido)
function renderAlerts() {
  const m = state.model, today = m.days[0];
  const msgs = [];
  if (state.day !== 0) {
    for (const x of today.restrictions.filter((r) => r.level === 'ban')) msgs.push(['lv3', 'Hoje: ' + x.text]);
    const lv = { yellow: 1, orange: 2, red: 3 };
    const w = [...(today.ip.warnings || [])].sort((a, b) => (lv[b.awarenessLevelID] ?? 0) - (lv[a.awarenessLevelID] ?? 0))[0];
    if (w) msgs.push([`lv${lv[w.awarenessLevelID]}`, `Aviso ${LEVEL_PT[w.awarenessLevelID]} do IPMA hoje: ${w.awarenessTypeName.toLowerCase()} (até ${tm(w.end)}).`]);
  }
  $('#alertBar').innerHTML = msgs.map(([c, t]) => `<div class="warnbox ${c}">${I.alert()}<div>${t}</div></div>`).join('');
}

// ---------- escolher o dia ----------
function renderDays() {
  const m = state.model, bi = bestIndex(m.days);
  $('#days').innerHTML = m.days.map((d, i) => `<button class="day ${d.lab.cls} ${i === state.day ? 'sel' : ''}" data-i="${i}" aria-pressed="${i === state.day}" aria-label="${dayName(d, i)} ${dm(d.ds)}: ${d.lab.txt}, nota ${d.score}${i === bi ? ', melhor dia' : ''}">
      ${i === bi ? `<span class="star" title="Melhor dia">${I.star()}</span>` : ''}${d.danger || d.warnLevel ? `<span class="wbadge" title="Atenção">${I.alert()}</span>` : ''}
      <span class="wd">${dayName(d, i)}</span><span class="dt">${dm(d.ds)}</span>
      ${weatherIcon(d.daily.code, 26)}
      <span class="sc">${d.score}</span><span class="lb">${d.lab.txt}</span>
    </button>`).join('');
  $$('#days .day').forEach((b) => { b.onclick = () => selectDay(+b.dataset.i); });
  const strip = $('#days'), sel = $('#days .day.sel');
  if (sel && strip.scrollWidth > strip.clientWidth) {
    const l = sel.offsetLeft - strip.offsetLeft, r = l + sel.offsetWidth;
    if (l < strip.scrollLeft) strip.scrollLeft = l - 8;
    else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth + 8;
  }
}

function selectDay(i) {
  const from = state.day;
  state.day = i; state.hour = null;
  renderAnswer(i === from ? null : i > from ? 'r' : 'l'); renderDays(); renderDetail();
  replay($('#tabBody'), 'fade');
  const a = $('#answer'), top = a.getBoundingClientRect().top;
  if (top < 60 || top > innerHeight * 0.6) a.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- zona técnica (fechada por defeito; lembra-se se a abriste) ----------
function renderDetail() {
  const m = state.model, d = m.days[state.day];
  const open = store.get('tech', false);
  const el = $('#detail');
  el.className = 'detail tech ' + d.lab.cls + (open ? ' open' : '');
  if (!TABS().some((t) => t.id === state.tab)) state.tab = 'dia';
  el.innerHTML = `
    <button class="tech-head" type="button" id="techToggle" aria-expanded="${open}" aria-controls="techBody">
      <span class="th-ic">${I.chart()}</span>
      <span class="th-txt"><b>Zona técnica</b><small>Gráfico hora a hora, vento e ondas, modelos, espécies e regras</small></span>
      <span class="th-chev">${I.down()}</span>
    </button>
    <div class="tech-body" id="techBody" ${open ? '' : 'hidden'}>
      <div class="tech-day">${dayTitle(d, state.day)} ${badge(d)}</div>
      <div class="tabs" role="tablist">${TABS().map((t) => `<button class="tab" role="tab" data-t="${t.id}" aria-selected="${t.id === state.tab}">${t.ic()} ${t.label}</button>`).join('')}</div>
      <div id="tabBody"></div>
    </div>`;
  $('#techToggle').onclick = () => { store.set('tech', !open); renderDetail(); if (!open) replay($('#techBody'), 'opening'); };
  $$('#detail .tab').forEach((b) => { b.onclick = () => { state.tab = b.dataset.t; $$('#detail .tab').forEach((x) => x.setAttribute('aria-selected', x === b)); renderTab(); replay($('#tabBody'), 'fade'); }; });
  if (open) renderTab();
}

function openTech(tab) {
  const was = store.get('tech', false);
  state.tab = tab; store.set('tech', true);
  renderDetail();
  replay($('#techBody'), was ? 'fade' : 'opening');
  $('#detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function selHour(d) { return state.hour ?? d.best[0]?.t ?? d.hours[0]?.t; }

function renderTab() {
  const d = state.model.days[state.day];
  const f = { dia: tabDia, especies: tabEspecies, tempo: tabTempo, regras: tabRegras, capturas: tabCapturas }[state.tab] || tabDia;
  $('#tabBody').innerHTML = f(d);
  bindTab(d);
}

// ----- O dia: gráfico único + marés, sol e lua, IPMA -----
function tabDia(d) {
  const sel = selHour(d), ip = d.ip, city = ip.city, acc = spotObj().tideAcc;
  return `<div class="stack">
    <div class="panel cpanel">
      <div class="c-main">
        <div class="p-title">${I.chart()} O dia hora a hora <span class="muted c-hint">— toca numa hora para ver o detalhe</span></div>
        <div class="chart-wrap">${tideChart(d, state.model.tide, sel, tm, n1)}</div>
      </div>
      <aside class="c-side">
        <div id="hd">${hourDetail(d, sel)}</div>
        <ul class="legend">
          <li><i class="sw" style="background:rgba(63,214,138,.55)"></i><span><b>Melhores horas</b> as 2 janelas com nota mais alta</span></li>
          <li><i class="sw" style="background:#b7a6ff"></i><span><b>Lua a favor</b> períodos em que o peixe costuma comer mais</span></li>
          <li><i class="ln" style="background:#6fd0ff"></i><span><b>Maré</b> ▲ cheia, ▼ vazia</span></li>
          <li><i class="sw" style="background:linear-gradient(90deg,var(--s-low),var(--s-ok),var(--s-exc))"></i><span><b>Nota de cada hora</b> barra mais alta = melhor</span></li>
          <li><i class="sw" style="background:#02070d"></i><span><b>Noite</b></span></li>
        </ul>
      </aside>
    </div>
    <div class="grid3">
      <div class="panel"><div class="p-title">${I.tide()} Marés</div>
        <div class="list">${d.ext.map((e) => `<div class="li"><span class="l"><span class="tag ${e.type}">${e.type === 'HW' ? I.up() + 'Cheia' : I.dn() + 'Vazia'}</span><b>${tm(e.time)}</b></span><span>${n1(e.h)} m</span></div>`).join('')}</div>
        <p class="small muted" style="margin:8px 0 0">${d.co ? (d.co.coef >= 80 ? 'Marés vivas' : d.co.coef < 50 ? 'Marés mortas' : 'Marés médias') + ` (coeficiente ${d.co.coef}). ` : ''}${acc ? `Precisão medida aqui: ±${n0(acc.meanMin)} min. <a href="precisao/">Como medimos</a>` : ''}</p></div>
      <div class="panel"><div class="p-title">${I.sun()} Sol e lua</div>
        <div class="kv">
          <div><div class="k">Nascer do sol</div><div class="v">${tm(d.sunrise)}</div></div>
          <div><div class="k">Pôr do sol</div><div class="v">${tm(d.sunset)}</div></div>
          <div class="wide"><div class="k">Lua</div><div class="v">${moonSvg(d.a.phase, d.a.illumination, 18)} ${d.a.name}</div></div>
          <div class="wide"><div class="k">Lua a favor</div><div class="v">${d.periods.filter((p) => p.kind === 'major').map((p) => `<span>${tm(p.start)}–${tm(p.end)}</span>`).join('') || '—'}</div></div>
        </div></div>
      <div class="panel"><div class="p-title">${I.shield()} IPMA (oficial)</div>
        ${ip.warnings.length ? ip.warnings.map((w) => `<div class="warnbox lv${({ yellow: 1, orange: 2, red: 3 })[w.awarenessLevelID]}" style="margin-bottom:8px">${I.alert()}<div><b>Aviso ${LEVEL_PT[w.awarenessLevelID]}: ${w.awarenessTypeName}</b><br><span class="muted small">${dt(w.start)} → ${dt(w.end)}</span></div></div>`).join('') : `<p class="small" style="margin:0 0 8px">${I.check()} Sem avisos para este dia.</p>`}
        ${city ? `<p class="small" style="margin:0">${IPMA_WEATHER[city.idWeatherType] || ''} · ${n0(+city.tMin)}–${n0(+city.tMax)}° · vento ${IPMA_WIND[city.classWindSpeed] || '—'} de ${city.predWindDir} · chuva ${n0(+city.precipitaProb)}%</p>` : '<p class="small muted" style="margin:0">O IPMA só publica previsão para 5 dias.</p>'}
      </div>
    </div>
      <details class="panel more"><summary>Porquê esta nota?</summary>
        <div class="factors" style="margin-top:10px">
          ${factor('Melhores horas', d.parts.best)}${factor('Fase da lua', d.parts.moon)}${factor('Força da maré', d.parts.amp)}${factor('Tempo e mar', d.parts.cond)}
        </div>
        <p class="small muted">A nota do dia junta a melhor janela de 2 horas, a fase da lua e a força da maré, e baixa se o vento, as ondas ou a chuva atrapalharem. <a href="precisao/">Quanto acertamos</a></p>
        ${reasonsHtml(d.chips, 10)}
      </details>
  </div>`;
}

function hourDetail(d, t) {
  const x = d.hours.find((h) => h.t === t) || d.hours[0];
  if (!x) return '';
  const l = label(x.score), c = x.c;
  const sp = d.periods.find((p) => x.t + 30 * MIN >= p.start && x.t + 30 * MIN <= p.end);
  const good = [], bad = [];
  if (sp) good.push(sp.kind === 'major' ? 'lua a favor' : 'lua ligeiramente a favor');
  if (x.td.f >= 0.7) good.push(x.td.rising ? 'maré a encher com corrente' : 'maré com corrente'); else if (x.td.f < 0.4) bad.push('maré parada');
  if (x.li >= 1) good.push(Math.abs(x.t - d.sunrise) < Math.abs(x.t - d.sunset) ? 'nascer do sol' : 'pôr do sol');
  if (x.cond.f < 0.6) bad.push('vento, ondas ou chuva a atrapalhar');
  return `<div class="hd ${l.cls}">
    <div class="hd-top"><b>${tm(x.t)}–${tm(x.t + H)}</b><span class="badge-lab ${l.cls}"><b>${l.txt}</b><span>${x.score}</span></span></div>
    ${good.length || bad.length ? `<p class="small" style="margin:0">${good.length ? `${I.check()} ${cap(good.join(', '))}. ` : ''}${bad.length ? `${I.alert()} ${cap(bad.join(', '))}.` : ''}</p>` : ''}
    <div class="kv">
      <div><div class="k">Maré</div><div class="v">${x.td.rising ? '↗ a encher' : '↘ a vazar'} <small>${n1(x.level)} m</small></div></div>
      <div><div class="k">Vento</div><div class="v">${windArrow(c.dir, 15)} ${n0(c.wind)} km/h <small>rajadas ${n0(c.gust)}</small></div></div>
      <div><div class="k">Ondas</div><div class="v">${n1(c.hs)} m <small>${n0(c.tp)} s</small></div></div>
      <div><div class="k">Chuva</div><div class="v">${n0(c.rain)}%</div></div>
    </div></div>`;
}

// ----- Tempo e mar: vento, ondas, tabela e fontes -----
function tabTempo(d) {
  const sel = selHour(d);
  const h = d.hours.find((q) => q.t === sel), c = h?.c;
  return `<div class="stack">
    <div class="panel cpanel">
      <div class="c-main">
        <div class="p-title">${I.wind()} Vento e chuva <span class="muted c-hint">— km/h</span></div>
        <div class="chart-wrap">${windChart(d, sel)}</div>
      </div>
      <aside class="c-side">
        ${c ? `<div class="c-now-box"><span class="k">${tm(h.t)}–${tm(h.t + H)}</span><b>${windArrow(c.dir, 16)} ${n0(c.wind)} km/h ${compass(c.dir)}</b><span class="muted">rajadas ${n0(c.gust)} · chuva ${n0(c.rain)}%</span></div>` : ''}
        <ul class="legend">
          <li><i class="ln" style="background:var(--accent)"></i><span><b>Vento</b> o valor mais provável</span></li>
          <li><i class="sw" style="background:rgba(86,200,245,.28)"></i><span><b>Margem</b> faixa estreita = os modelos concordam</span></li>
          <li><i class="dash"></i><span><b>Rajadas</b></span></li>
          <li><i class="sw" style="background:#4f8fe0"></i><span><b>Chuva</b> probabilidade em cada hora</span></li>
        </ul>
        <p class="small muted">Até 20 km/h é bom para pescar; acima de 30 km/h (zona laranja) fica difícil, sobretudo de barco.</p>
      </aside>
    </div>
    <div class="panel cpanel">
      <div class="c-main">
        <div class="p-title">${I.wave()} Ondas <span class="muted c-hint">— altura em metros, período em segundos</span></div>
        <div class="chart-wrap">${waveChart(d, sel, d.ip.sea)}</div>
      </div>
      <aside class="c-side">
        ${c?.hs != null ? `<div class="c-now-box"><span class="k">${tm(h.t)}–${tm(h.t + H)}</span><b>${n1(c.hs)} m · ${n0(c.tp)} s</b><span class="muted">${d.sst != null ? `água a ${n1(d.sst)}°` : ''}</span></div>` : ''}
        <ul class="legend">
          <li><i class="ln" style="background:#6fd0ff"></i><span><b>Altura prevista</b></span></li>
          <li><i class="sw" style="background:rgba(86,200,245,.28)"></i><span><b>Margem</b> entre modelos</span></li>
          ${d.ip.sea ? '<li><i class="sw" style="background:rgba(255,181,71,.3)"></i><span><b>IPMA</b> previsão oficial</span></li>' : ''}
        </ul>
        <p class="small muted">Da costa, 0,5–1,5 m é ideal (água mexida, peixe ativo); acima de 2,5 m é perigoso nas rochas. De barco, o melhor é abaixo de 1 m.</p>
      </aside>
    </div>
    <details class="panel more"><summary>Hora a hora</summary>${hourTable(d, sel)}</details>
    <details class="panel more"><summary>De onde vêm os dados</summary>${sourcesHtml(d)}</details>
  </div>`;
}

function hourTable(d, sel) {
  return `<div class="tbl-scroll" style="margin-top:10px"><table class="tbl" style="min-width:640px">
    <thead><tr><th>Hora</th><th>Nota</th><th>Tempo</th><th>Maré</th><th>Vento</th><th>Rajadas</th><th>Ondas</th><th>Chuva</th></tr></thead>
    <tbody>${d.hours.map((x) => { const c = x.c; const night = x.t < d.sunrise || x.t > d.sunset; return `<tr data-t="${x.t}" class="${x.t === sel ? 'on' : ''}">
      <td><b>${tm(x.t)}</b></td><td><span class="sc-badge" style="background:${scoreColor(x.score)}">${x.score}</span></td>
      <td>${weatherIcon(c.code, 20, night)}</td><td>${x.td.rising ? '↗' : '↘'} ${n1(x.level)} m</td>
      <td>${windArrow(c.dir, 14)} ${n0(c.wind)} ${compass(c.dir)}</td><td>${n0(c.gust)}</td>
      <td>${n1(c.hs)} m · ${n0(c.tp)} s</td><td>${n0(c.rain)}%</td></tr>`; }).join('')}</tbody></table></div>`;
}

function sourcesHtml(d) {
  const st = state.model.status;
  return `<p class="small muted">Cada valor é a mediana de vários modelos (os melhores para Portugal pesam mais). Assim, um modelo que falhe não estraga a previsão.</p>
    <div class="tbl-scroll"><table class="tbl" style="min-width:520px"><thead><tr><th>Modelo</th><th>Origem</th><th>Vento médio</th><th>Rajada máx.</th><th>Chuva</th></tr></thead><tbody>
    ${d.perModel.map((x) => `<tr class="${x.ok ? '' : 'off'}"><td><b>${x.name}</b></td><td>${x.org}</td>${x.ok ? `<td>${n0(x.wind)} km/h</td><td>${n0(x.gust)} km/h</td><td>${n1(x.precip)} mm</td>` : '<td colspan="3">sem previsão para este dia</td>'}</tr>`).join('')}
    ${d.perWave.map((w) => `<tr class="${w.ok ? '' : 'off'}"><td><b>${w.name}</b></td><td>${w.org} (ondas)</td><td colspan="3">${w.ok ? `${n1(w.hs)} m · ${n0(w.tp)} s` : w.reason}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="src" style="margin-top:10px">${SOURCE_LIST.map((s) => { const o = st[s.id]; return `<div><span class="${o?.ok ? 'ok' : 'ko'}">${o?.ok ? I.check() : I.x()}</span><span><b>${s.name}</b><small>${o?.ok ? s.what : 'Falhou: ' + (o?.error || 'sem resposta')}</small></span></div>`; }).join('')}</div>
    <p class="small muted">Probabilidades do ensemble ECMWF (51 cenários) neste dia: vento acima de 25 km/h ${pct(d.pWind)}, rajadas acima de 50 km/h ${pct(d.pGust)}, chuva ${pct(d.pRain)}.</p>`;
}

// ----- Espécies -----
function tabEspecies(d) {
  const list = d.species;
  const top = list.filter((x) => !x.defeso).slice(0, 3).map((x) => x.id);
  return `<div class="stack">
    ${d.restrictions.length ? d.restrictions.map((x) => `<div class="warnbox ${x.level === 'ban' ? 'lv3' : x.level === 'boat' ? 'lv2' : 'lv1'}">${I.alert()}<div>${x.text}</div></div>`).join('') : ''}
    <div class="splist">${list.map((sp, k) => `<div class="sp ${sp.defeso ? 'off' : ''}" style="--c:${sp.defeso ? '#5f7891' : scoreColor(sp.score)}">
      <div class="sp-head"><span class="sp-rank">${k + 1}</span>
        <div class="sp-name"><b>${sp.name}</b><span>${sp.defeso ? 'Em defeso — não pescar' : sp.why.join(' · ') || 'condições médias'}</span></div>
        <span class="sp-score">${sp.defeso ? '—' : sp.score}</span></div>
      <div class="fb"><i style="width:${sp.score}%"></i></div>
      <div class="sp-meta"><span>${I.clock()} ${sp.defeso ? 'Proibida' : 'Melhor hora <b>' + winTxt(sp.best) + '</b>'}</span><span>${I.scale()} Mínimo <b>${sp.min}</b></span></div>
      <details ${top.includes(sp.id) ? 'open' : ''}><summary>Como pescar</summary><p>${sp.how}</p></details>
    </div>`).join('')}</div>
    <p class="small muted">A nota de cada espécie junta a época do ano, a hora em que come melhor, a maré e o mar de que gosta e a temperatura da água. São regras práticas, não garantias.</p>
  </div>`;
}

// ----- Regras -----
function tabRegras(d) {
  const r = spotRules(state.spot), area = r.area && AREAS[r.area];
  const lv = (x) => (x.level === 'ban' ? 'lv3' : x.level === 'boat' ? 'lv2' : 'lv1');
  return `<div class="grid2">
    <div class="stack">
      <div class="panel"><div class="p-title">${I.alert()} Aqui, neste dia</div>
        ${d.restrictions.length ? d.restrictions.map((x) => `<div class="warnbox ${lv(x)}" style="margin-bottom:8px">${I.alert()}<div>${x.text}</div></div>`).join('') : `<p class="small" style="margin:0 0 8px">${I.check()} Sem defesos nem restrições especiais para este dia.</p>`}
        ${area ? `<div class="warnbox lv1">${I.shield()}<div><b>${area.name}</b><br>${area.note || ''}${area.embarcada ? ' De outubro a maio, a pesca de barco nesta área só é permitida de quinta a segunda-feira e feriados.' : ''}${r.near ? ' ' + r.near : ''}</div></div>` : ''}
      </div>
      <div class="panel"><div class="p-title">${I.scale()} O essencial</div>
        <div class="rules">${GENERAL.map(([t, txt, src]) => `<div><b>${t}</b><p>${txt} <a href="${SRC[src]}" target="_blank" rel="noopener">Fonte</a></p></div>`).join('')}</div></div>
    </div>
    <div class="stack">
      <details class="panel more" open><summary>Tamanhos mínimos</summary>
        <div class="tbl-scroll"><table class="tbl"><tbody>${MIN_SIZES.map(([n, , v]) => `<tr><td><b>${n}</b></td><td style="text-align:right">${v}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted small" style="margin:8px 0 0">DGRM, tabela de 26/02/2026 — <a href="${SRC.tamanhos}" target="_blank" rel="noopener">tabela completa</a>.</p></details>
      <details class="panel more"><summary>Espécies proibidas</summary><p class="small">${PROHIBITED.join(' · ')}. <a href="${SRC.especies}" target="_blank" rel="noopener">Lista completa</a></p></details>
      <p class="muted small" style="margin:0">Resumo consultado a ${RULES_CHECKED} na DGRM. Não substitui a lei: confirma em <a href="${SRC.pagina}" target="_blank" rel="noopener">dgrm.pt</a> e nas placas do local.</p>
    </div></div>`;
}

// ----- Capturas (só com base de dados configurada) -----
function tabCapturas() {
  setTimeout(loadCatches, 0);
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.fish()} Capturas registadas aqui <span class="muted">— últimos 30 dias</span></div>
      <div id="capList"><div class="skeleton" style="height:120px"></div></div>
    </div></div>
    <div class="stack">
      <div class="panel"><div class="p-title">Resumo</div><div id="capSum" class="muted small">A carregar…</div></div>
      <div class="panel"><p class="small muted" style="margin:0">Regista cada saída — <b>também as sem peixe</b>. É assim que se mede se a nota acerta. Não é preciso conta.</p>
        <div class="dlg-row"><button class="btn" type="button" id="capOpen">${I.hook()} Registar captura</button></div></div>
    </div></div>`;
}

async function loadCatches() {
  const list = $('#capList'), sum = $('#capSum');
  if (!list) return;
  $('#capOpen')?.addEventListener('click', openCatchDialog);
  try {
    const rows = await fetchCatches(state.spot, 30);
    if (!rows.length) { list.innerHTML = '<p class="muted">Ainda ninguém registou capturas neste pesqueiro. Sê o primeiro!</p>'; sum.textContent = '—'; return; }
    list.innerHTML = `<div class="tbl-scroll"><table class="tbl"><thead><tr><th>Dia</th><th>Hora</th><th>Espécie</th><th>Qtd.</th><th>Maior</th><th>Isco</th><th>Nota prevista</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td>${r.data.slice(8, 10)}/${r.data.slice(5, 7)}</td><td>${String(r.hora).padStart(2, '0')}h</td><td>${r.quantidade ? r.especie : '<span class="muted">sem peixe</span>'}</td><td>${r.quantidade}</td><td>${r.maior_cm ? r.maior_cm + ' cm' : '—'}</td><td>${r.isco || '—'}</td><td>${r.nota_prevista != null ? `<span class="sc-badge" style="background:${scoreColor(r.nota_prevista)}">${r.nota_prevista}</span>` : '—'}</td></tr>`).join('')}
    </tbody></table></div>`;
    const s = summarize(rows);
    sum.innerHTML = `<div class="kv">
      <div><div class="k">Saídas</div><div class="v">${s.n}</div></div>
      <div><div class="k">Com peixe</div><div class="v">${pct(s.success)}</div></div>
      <div><div class="k">Nota média c/ peixe</div><div class="v">${n0(s.scoreWith)}</div></div>
      <div><div class="k">Nota média s/ peixe</div><div class="v">${n0(s.scoreWithout)}</div></div></div>
      ${s.species.length ? `<p class="small" style="margin:10px 0 0">Mais apanhadas: ${s.species.map(([k, v]) => `<b>${k}</b> (${v})`).join(' · ')}</p>` : ''}`;
  } catch (e) {
    list.innerHTML = `<p class="muted">Não foi possível carregar as capturas (${e.message}).</p>`;
    sum.textContent = '—';
  }
}

function getDlg() {
  let dlg = $('#dlg');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dlg'; document.body.appendChild(dlg); }
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  return dlg;
}

function openCatchDialog() {
  const s = spotObj(), m = state.model;
  const today = new Date(), iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const minD = new Date(today - 7 * 864e5);
  const dlg = getDlg();
  dlg.innerHTML = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form>
  <form class="dlg-body capform" id="capForm">
    <h3>${I.hook()} Registar captura — ${s.name}</h3>
    <p class="small muted">Regista também as saídas sem peixe: são essas que mostram quando a previsão falha.</p>
    <div class="fgrid">
      <label>Dia<input type="date" name="data" required value="${iso(today)}" min="${iso(minD)}" max="${iso(today)}"></label>
      <label>Hora<select name="hora">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === today.getHours() ? 'selected' : ''}>${String(h).padStart(2, '0')}h</option>`).join('')}</select></label>
      <label>Como pescaste<select name="modalidade">${['costa', 'barco', 'estuario', 'submarina'].map((k) => `<option value="${k}" ${k === state.mode ? 'selected' : ''}>${({ costa: 'Costa', barco: 'Barco', estuario: 'Estuário', submarina: 'Submarina' })[k]}</option>`).join('')}</select></label>
      <label>Resultado<select name="res"><option value="1">Apanhei peixe</option><option value="0">Não apanhei nada</option></select></label>
      <label class="fish">Espécie<select name="especie">${SPECIES.map((x) => `<option>${x.name}</option>`).join('')}<option>Outra</option></select></label>
      <label class="fish">Quantidade<input type="number" name="quantidade" min="1" max="50" value="1"></label>
      <label class="fish">Maior (cm)<input type="number" name="maior_cm" min="1" max="300" placeholder="opcional"></label>
      <label>Isco<select name="isco"><option value="">—</option>${BAITS.map((b) => `<option>${b}</option>`).join('')}</select></label>
      <input type="text" name="site" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
    </div>
    <div class="dlg-row"><button class="btn" type="submit">Enviar</button><span id="capMsg" class="small"></span></div>
  </form>`;
  const f = $('#capForm', dlg);
  const syncRes = () => $$('.fish', f).forEach((el) => { el.hidden = f.res.value === '0'; });
  f.res.onchange = syncRes;
  f.onsubmit = async (e) => {
    e.preventDefault();
    const msg = $('#capMsg', dlg);
    if (f.site.value) return; // armadilha para robôs
    const sent = JSON.parse(localStorage.getItem('capSent') || '[]').filter((t) => Date.now() - t < 864e5);
    if (sent.length >= 10) { msg.textContent = 'Limite de 10 registos por dia neste dispositivo.'; return; }
    const hora = +f.hora.value, data = f.data.value;
    let nota = null;
    for (const d of m?.days || []) for (const h of d.hours) { const lt = new Date(h.t); if (iso(lt) === data && lt.getHours() === hora) nota = h.score; }
    const fish = f.res.value === '1';
    const row = {
      pesqueiro: s.id, data, hora, modalidade: f.modalidade.value,
      especie: fish ? f.especie.value : 'Nada', quantidade: fish ? Math.max(1, +f.quantidade.value || 1) : 0,
      maior_cm: fish && f.maior_cm.value ? +f.maior_cm.value : null, isco: f.isco.value || null, nota_prevista: nota,
    };
    msg.textContent = 'A enviar…';
    try {
      await submitCatch(row);
      sent.push(Date.now()); localStorage.setItem('capSent', JSON.stringify(sent));
      msg.textContent = 'Obrigado! Registo guardado ✓';
      setTimeout(() => { dlg.close(); if (state.tab === 'capturas') renderTab(); }, 1200);
    } catch (err) { msg.textContent = 'Não foi possível guardar: ' + err.message; }
  };
  syncRes();
  dlg.showModal();
}

// ---------- interação com gráficos e horas ----------
function bindTab(d) {
  const body = $('#tabBody');
  $$('.hcell, tr[data-t]', body).forEach((el) => { el.onclick = () => selectHour(d, +el.dataset.t); });
  $$('.chart', body).forEach((svg) => bindChart(svg, d));
}

function bindChart(svg, d) {
  const tip = $('#tip'), cross = svg.querySelector('.cross'), hit = svg.querySelector('.hit');
  const wrap = svg.parentElement;
  const sel = selHour(d);
  if (wrap.scrollWidth > wrap.clientWidth && sel) {
    const frac = (sel - d.ds) / (d.de - d.ds);
    wrap.scrollLeft = (L + frac * (CW - L - R)) / CW * wrap.scrollWidth - wrap.clientWidth / 2;
  }
  if (!hit) return;
  const toT = (ev) => { const r = svg.getBoundingClientRect(); const vx = ((ev.clientX - r.left) / r.width) * CW; return d.ds + clamp((vx - L) / (CW - L - R)) * (d.de - d.ds); };
  hit.addEventListener('pointermove', (ev) => {
    if (ev.pointerType === 'touch') return;
    const t = toT(ev), h = d.hours.find((q) => t >= q.t && t < q.t + H);
    if (!h) return;
    const r = svg.getBoundingClientRect(), vx = L + ((t - d.ds) / (d.de - d.ds)) * (CW - L - R);
    cross.setAttribute('x1', vx); cross.setAttribute('x2', vx); cross.setAttribute('visibility', 'visible');
    const c = h.c;
    tip.innerHTML = `<b>${tm(t)}</b> · ${label(h.score).txt} (${h.score})<br>Maré ${n1(state.model.tide.at(t))} m ${state.model.tide.rate(t) > 0 ? '↗' : '↘'} · vento ${n0(c.wind)} km/h · ondas ${n1(c.hs)} m`;
    tip.hidden = false;
    tip.style.left = Math.min(window.innerWidth - 260, ev.clientX + 14) + 'px';
    tip.style.top = Math.max(70, r.top + 8) + 'px';
  });
  hit.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
  hit.addEventListener('click', (ev) => { const t = toT(ev), h = d.hours.find((q) => t >= q.t && t < q.t + H); if (h) selectHour(d, h.t); });
}

function selectHour(d, t) {
  state.hour = t;
  $('#tip').hidden = true;
  const scrolls = $$('#tabBody .chart-wrap').map((w) => w.scrollLeft);
  const open = $$('#tabBody details').map((x) => x.open);
  renderTab();
  $$('#tabBody .chart-wrap').forEach((w, k) => { if (scrolls[k] != null) w.scrollLeft = scrolls[k]; });
  $$('#tabBody details').forEach((x, k) => { if (open[k] != null) x.open = open[k]; });
}

// ---------- guardar, alertas, partilhar ----------
const getFavs = () => { try { return JSON.parse(localStorage.getItem('favs')) || []; } catch { return []; } };
const setFavs = (f) => { try { localStorage.setItem('favs', JSON.stringify(f)); } catch { /* privado */ } };
const rootUrl = () => new URL('.', document.baseURI).href;
const escAttr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function renderActions() {
  const el = $('#actions');
  if (!el) return;
  const on = getFavs().includes(state.spot);
  el.innerHTML = `<button class="act ${on ? 'on' : ''}" id="favBtn" aria-pressed="${on}" title="${on ? 'Guardado nos teus pesqueiros' : 'Guardar nos teus pesqueiros'}">${I.star()}<span>${on ? 'Guardado' : 'Guardar'}</span></button>
    ${catchesEnabled() ? `<button class="act" data-dlg="captura">${I.hook()}<span>Captura</span></button>` : ''}
    <button class="act" data-dlg="alertas">${I.bell()}<span>Alertas</span></button>
    <button class="act" data-dlg="partilhar">${I.share()}<span>Partilhar</span></button>`;
  $('#favBtn').onclick = () => {
    const f = getFavs(), i = f.indexOf(state.spot);
    if (i >= 0) f.splice(i, 1); else f.push(state.spot);
    setFavs(f); renderActions();
    if (i < 0) replay($('#favBtn'), 'pop');
  };
  $$('#actions [data-dlg]').forEach((b) => { b.onclick = () => openDialog(b.dataset.dlg); });
}

const copyBtn = (text, lab = 'Copiar') => `<button class="act small" type="button" data-copy="${escAttr(text)}">${lab}</button>`;

function openDialog(kind) {
  if (kind === 'captura') return openCatchDialog();
  const s = spotObj(), root = rootUrl();
  const page = `${root}${s.id}/`, ics = `${root}cal/${s.id}.ics`, widget = `${root}widget/${s.id}/`;
  const embed = `<iframe src="${widget}" width="100%" height="330" style="border:0;border-radius:16px;max-width:520px" loading="lazy" title="Previsão de pesca — ${s.name}"></iframe>`;
  const days = state.model?.days || [];
  const best = days.length ? days[bestIndex(days)] : null;
  const msg = `${s.name}: ${best ? `melhor dia para pescar ${wdShort(best.ds).toLowerCase()} ${dm(best.ds)} (${best.lab.txt.toLowerCase()}, ${best.score}/100)` : 'previsão de pesca'}`;
  const body = {
    alertas: `<h3>${I.bell()} Avisar-me dos bons dias em ${s.name}</h3>
      <p>Os dias <b>bons ou excelentes</b> aparecem no calendário do telemóvel à hora certa, com aviso na véspera à noite. Atualiza-se sozinho.</p>
      <div class="dlg-row"><a class="btn" href="${ics.replace(/^https?:/, 'webcal:')}">${I.bell()} Adicionar ao calendário</a></div>
      <p class="small muted">Funciona diretamente em iPhone, Mac e Outlook. <b>Google Calendar:</b> abre <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noopener">Adicionar a partir de URL</a> e cola:</p>
      <div class="dlg-code"><code>${ics}</code>${copyBtn(ics)}</div>
      ${SITE.telegram ? `<p class="small">Ou segue o canal <a href="${SITE.telegram}" target="_blank" rel="noopener">${SITE.telegram.replace('https://', '')}</a> no Telegram.</p>` : ''}`,
    partilhar: `<h3>${I.share()} Partilhar ${s.name}</h3>
      <p class="small muted">${msg}</p>
      <div class="dlg-row">
        <a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg + ' — ' + page)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn ghost" href="https://t.me/share/url?url=${encodeURIComponent(page)}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Telegram</a>
        <a class="btn ghost" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(page)}" target="_blank" rel="noopener">Facebook</a>
        ${navigator.share ? '<button class="btn ghost" type="button" id="nativeShare">Mais…</button>' : ''}
      </div>
      <div class="dlg-code"><code>${page}</code>${copyBtn(page, 'Copiar link')}</div>
      <details class="more"><summary>Pôr a previsão no teu site (clubes, lojas, blogs)</summary>
        <p class="small">Copia este código para a tua página. Atualiza-se sozinho 4 vezes por dia.</p>
        <div class="dlg-code"><code>${escAttr(embed)}</code>${copyBtn(embed, 'Copiar código')}</div>
        <div class="dlg-preview">${embed}</div></details>`,
  }[kind];
  const dlg = getDlg();
  dlg.innerHTML = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form><div class="dlg-body">${body}</div>`;
  $$('[data-copy]', dlg).forEach((b) => {
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copiado ✓'; } catch { b.textContent = 'Seleciona e copia'; }
    };
  });
  $('#nativeShare', dlg)?.addEventListener('click', () => navigator.share({ title: `${SITE.name} — ${s.name}`, text: msg, url: page }).catch(() => {}));
  dlg.showModal();
}

// ---------- como vais pescar ----------
function renderModes() {
  $('#mode').innerHTML = Object.entries(MODES).map(([k, v]) => `<button role="radio" data-v="${k}" aria-checked="${k === state.mode}" title="${v.hint}">${MODE_IC[k]()} ${v.label}</button>`).join('');
  $('#modeHint').textContent = MODES[state.mode].hint;
  $$('#mode button').forEach((b) => {
    b.onclick = () => {
      state.mode = b.dataset.v; store.set('mode:' + state.spot, state.mode);
      state.day = null; state.hour = null;
      renderModes();
      if (state.src) render(state.src); else load();
    };
  });
}

function skeleton() {
  $('#answer').innerHTML = '<div class="skeleton" style="height:190px"></div>';
  $('#days').innerHTML = Array.from({ length: 7 }, () => '<div class="skeleton" style="height:150px"></div>').join('');
}

initPicker(state.spot);
renderModes();
renderActions();
skeleton();
load();
setInterval(() => { if (state.model) renderAnswer(); }, 60e3);
// ao voltar à app depois de um tempo, recarrega (os dados do servidor mudam a cada 6 h)
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - loadedAt > 20 * MIN) load(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
