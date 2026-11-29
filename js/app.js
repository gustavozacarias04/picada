import { SPOTS, MODES, ALIASES, DEFAULT_SPOT, MAX_DATA_AGE_H, SITE } from './config.js';
import { MIN_SIZES, PROHIBITED, GENERAL, SRC, AREAS, RULES_CHECKED, spotRules } from './rules.js';
import { catchesEnabled, submitCatch, fetchCatches, summarize, BAITS } from './catches.js';
import { SPECIES } from './species.js';
import { fetchSources, SOURCE_LIST } from './sources.js';
import { buildModel, bestIndex } from './model.js';
import { nextPhases } from './astro.js';
import { IPMA_WEATHER, IPMA_WIND, LEVEL_PT } from './consensus.js';
import { I, windArrow, moonSvg, weatherIcon } from './ui/icons.js';
import { tideChart, windChart, waveChart, daysBars, CW, L, R } from './ui/charts.js';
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
  mode: null, sort: store.get('sort', 'date'), tab: store.get('tab', 'resumo'),
  day: null, hour: null, model: null, src: null,
};
const spotObj = () => SPOTS.find((s) => s.id === state.spot);
state.mode = MODES[params.get('mode')] ? params.get('mode') : store.get('mode:' + state.spot, null) || spotObj().mode;
store.set('spot', state.spot);
// limpeza da cache antiga (versões anteriores guardavam a previsão inteira no localStorage)
try { Object.keys(localStorage).filter((k) => k.startsWith('src:') || k.startsWith('raw:')).forEach((k) => localStorage.removeItem(k)); } catch { /* privado */ }

const TABS = [
  { id: 'resumo', label: 'Resumo', ic: I.fish },
  { id: 'especies', label: 'Espécies', ic: I.hook },
  { id: 'mare', label: 'Maré & Solunar', ic: I.tide },
  { id: 'vento', label: 'Vento & Chuva', ic: I.wind },
  { id: 'mar', label: 'Ondulação', ic: I.wave },
  { id: 'horas', label: 'Hora a hora', ic: I.clock },
  ...(catchesEnabled() ? [{ id: 'capturas', label: 'Capturas', ic: I.fish }] : []),
  { id: 'regras', label: 'Regras', ic: I.scale },
  { id: 'fontes', label: 'Fontes', ic: I.layers },
];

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
  $('#refresh')?.classList.add('spin');
  $('#error').hidden = true;
  try {
    const src = await getData(force);
    loadedAt = Date.now();
    render(src);
  } catch (err) {
    console.error(err);
    if (state.src) showError(`Sem ligação às fontes (${err.message}). A mostrar a previsão de ${dt(state.src.fetchedAt)}.`);
    else showError(`Não foi possível obter a previsão: ${err.message}. Verifique a ligação e tente outra vez.`);
  } finally {
    $('#refresh')?.classList.remove('spin');
  }
}
function showError(msg) { const e = $('#error'); e.textContent = msg; e.hidden = false; }

function render(src) {
  state.src = src;
  const m = buildModel(src, spotObj(), state.mode);
  state.model = m;
  if (!m.days.length) { showError('A previsão recebida não tem dias completos.'); return; }
  if (state.day == null || state.day >= m.days.length) state.day = bestIndex(m.days);
  const total = SOURCE_LIST.length;
  $('#updated').textContent = `${m.okCount}/${total} fontes · atualizado ${dt(m.fetchedAt)}`;
  renderHero(); renderNow(); renderDays(); renderDetail();
}

// ---------- componentes pequenos ----------
const chipsHtml = (c) => c.map(([k, t]) => `<span class="chip ${k}">${t}</span>`).join('');
const confHtml = (c) => { const l = confLabel(c); return `<span class="conf ${l.cls}" title="Concordância entre as fontes"><span class="dots"><i></i><i></i><i></i></span>Confiança ${l.txt}</span>`; };
const dayName = (d, i) => (i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : wdShort(d.ds));
const factor = (name, v, w = '') => `<div class="factor"><span>${name} <span class="w">${w}</span></span><div class="fb"><i style="width:${Math.round(clamp(v) * 100)}%"></i></div><span class="n">${Math.round(clamp(v) * 100)}</span></div>`;
const winTxt = (w) => (w ? `${tm(w.t)}–${tm(w.t + 2 * H)}` : '—');

// ---------- destaque ----------
function renderHero() {
  const m = state.model, bi = bestIndex(m.days), d = m.days[bi];
  const hero = $('#hero');
  hero.className = 'hero ' + d.lab.cls;
  $('#heroMain').innerHTML = `
    <div class="ring" style="--p:${d.score}"><div><b>${d.score}</b><span>de 100</span></div></div>
    <div>
      <div class="eyebrow">Melhor dia para pescar · ${MODES[m.mode].label}</div>
      <div class="h-date">${wdLong(d.ds)}, ${dml(d.ds)} <span class="h-lab">· ${d.lab.txt}</span></div>
      <div class="h-win">${I.fish()} <span>Melhor janela <b>${winTxt(d.best[0])}</b></span>${d.best[1] ? `<span class="muted">alternativa ${winTxt(d.best[1])}</span>` : ''}</div>
      <div class="chips">${confHtml(d.conf.c)}${chipsHtml(d.chips.slice(0, 4))}</div>
    </div>`;
  $('#heroMain').onclick = () => selectDay(bi, true);
  $('#heroBars').innerHTML = daysBars(m.days, state.day, bi, (d, i) => (i === 0 ? 'Hoje' : wdShort(d.ds).slice(0, 3)));
  $('#barsTitle').textContent = `Próximos ${m.days.length} dias`;
  $$('#heroBars .bar-g').forEach((g) => {
    g.onclick = () => selectDay(+g.dataset.i, true);
    g.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectDay(+g.dataset.i, true); } };
  });
}

// ---------- agora ----------
function renderNow() {
  const m = state.model, now = Date.now();
  const today = m.days[0];
  const hr = today?.hours.find((x) => now >= x.t && now < x.t + H) || today?.hours[0];
  const c = hr?.c || {};
  const next = m.tide.ext.find((e) => e.time > now);
  const prev = [...m.tide.ext].reverse().find((e) => e.time <= now);
  const rising = m.tide.rate(now) > 0;
  const lvl = m.tide.at(now);
  const prog = prev && next ? clamp((now - prev.time) / (next.time - prev.time)) : 0.5;
  const ip = today?.ip;
  const warns = ip?.warnings || [];
  const lv = { yellow: 1, orange: 2, red: 3 };
  const top = [...warns].sort((a, b) => (lv[b.awarenessLevelID] ?? 0) - (lv[a.awarenessLevelID] ?? 0))[0];
  const a = today?.a;
  const l = hr ? label(hr.score) : null;
  $('#now').innerHTML = `
    <div class="tile"><div class="t-k">${I.tide()} Maré agora</div>
      <div class="t-v">${rising ? 'A encher' : 'A vazar'} <small>${n1(lvl)} m</small></div>
      <div class="gauge"><i style="width:${Math.round(prog * 100)}%"></i></div>
      <div class="t-s">${next?.type === 'HW' ? 'Preia-mar' : 'Baixa-mar'} às <b>${tm(next?.time)}</b> · ${next ? dur(next.time - now) : '—'}</div></div>
    <div class="tile"><div class="t-k">${I.wind()} Vento</div>
      <div class="t-v">${windArrow(c.dir, 20)} ${n0(c.wind)} <small>km/h ${compass(c.dir)}</small></div>
      <div class="t-s">rajadas ${n0(c.gust)} · modelos ${n0(c.windLo)}–${n0(c.windHi)}</div></div>
    <div class="tile"><div class="t-k">${I.wave()} Ondulação</div>
      <div class="t-v">${n1(c.hs)} <small>m · ${n0(c.tp)} s</small></div>
      <div class="t-s">${c.wdir != null ? 'de ' + compass(c.wdir) + ' · ' : ''}${c.nWave ?? 0} modelos</div></div>
    <div class="tile"><div class="t-k">${I.thermo()} Água · ar</div>
      <div class="t-v">${n1(c.sst ?? today?.sst)}° <small>água</small></div>
      <div class="t-s">ar ${n0(c.temp)}° · chuva ${n0(c.rain)}%</div></div>
    <div class="tile"><div class="t-k">${I.fish()} Pesca agora</div>
      <div class="t-v ${l?.cls || ''}" style="color:var(--c)">${hr ? hr.score : '—'} <small>${l?.txt || ''}</small></div>
      <div class="t-s">${a ? moonSvg(a.phase, a.illumination, 16) + ' ' + a.name : ''}</div></div>
    <div class="tile ${top ? 'warn-on' : ''}"><div class="t-k">${I.alert()} Avisos IPMA</div>
      <div class="t-v">${top ? cap(LEVEL_PT[top.awarenessLevelID]) : 'Nenhum'}</div>
      <div class="t-s">${top ? top.awarenessTypeName : 'distrito de Setúbal'}</div></div>`;
}

// ---------- faixa de dias ----------
function renderDays() {
  const m = state.model;
  const order = m.days.map((_, i) => i);
  const rank = [...order].sort((a, b) => m.days[b].score - m.days[a].score);
  if (state.sort === 'score') order.sort((a, b) => m.days[b].score - m.days[a].score);
  $('#days').innerHTML = order.map((i) => {
    const d = m.days[i], r = rank.indexOf(i);
    const night = false;
    return `<button class="day ${d.lab.cls} ${i === state.day ? 'sel' : ''}" data-i="${i}" aria-pressed="${i === state.day}" title="${WMO_PT[d.daily.code] || ''}">
      ${r < 3 ? `<span class="rank">#${r + 1}</span>` : ''}${d.danger || d.warnLevel ? `<span class="wbadge">${I.alert()}</span>` : ''}
      <span class="wd">${dayName(d, i)}</span><span class="dt">${dm(d.ds)}</span>
      ${weatherIcon(d.daily.code, 34, night)}
      <span class="sc">${d.score}</span><span class="lb">${d.lab.txt}</span>
      <span class="mbar"><i style="width:${d.score}%"></i></span>
      <span class="win">${d.past ? '<span class="muted">já passou</span>' : winTxt(d.best[0])}</span>
      <span class="row">${windArrow(d.midDir, 14)} <b>${n0(d.maxWind)}</b> km/h</span>
      <span class="row">${I.wave('')} <b>${n1(d.maxHs)}</b> m</span>
      <span class="row">${moonSvg(d.a.phase, d.a.illumination, 14)} <b>${d.co?.coef ?? '—'}</b></span>
      <span class="conf ${confLabel(d.conf.c).cls}" style="padding:2px 8px;font-size:.68rem"><span class="dots"><i></i><i></i><i></i></span></span>
    </button>`;
  }).join('');
  $$('#days .day').forEach((b) => { b.onclick = () => selectDay(+b.dataset.i, true); });
  $$('#sort button').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === state.sort));
  // desliza só a faixa (sem mexer na página) para mostrar o dia escolhido
  const strip = $('#days'), sel = $('#days .day.sel');
  if (sel && strip.scrollWidth > strip.clientWidth) {
    const l = sel.offsetLeft - strip.offsetLeft, r = l + sel.offsetWidth;
    if (l < strip.scrollLeft) strip.scrollLeft = l - 8;
    else if (r > strip.scrollLeft + strip.clientWidth) strip.scrollLeft = r - strip.clientWidth + 8;
  }
}

function selectDay(i, scroll) {
  state.day = i; state.hour = null;
  renderHero(); renderDays(); renderDetail();
  if (scroll) $('#detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- detalhe ----------
function renderDetail() {
  const m = state.model, d = m.days[state.day];
  const el = $('#detail');
  el.className = 'detail ' + d.lab.cls;
  el.innerHTML = `
    <div class="d-head">
      <div>
        <div class="d-title">${wdLong(d.ds)}, ${dml(d.ds)}</div>
        <div class="d-sub">${weatherIcon(d.daily.code, 22)} ${WMO_PT[d.daily.code] || ''} · ${n0(d.daily.tmin)}–${n0(d.daily.tmax)} °C · chuva ${n0(d.daily.rain)}%${d.sst != null ? ` · água ${n1(d.sst)} °C` : ''}</div>
      </div>
      <div class="d-right">
        ${confHtml(d.conf.c)}
        <span class="pill"><b>${d.score}</b>${d.lab.txt}</span>
        <button class="icon-btn" id="prev" aria-label="Dia anterior" ${state.day === 0 ? 'disabled' : ''}>${I.left()}</button>
        <button class="icon-btn" id="next" aria-label="Dia seguinte" ${state.day === m.days.length - 1 ? 'disabled' : ''}>${I.right()}</button>
      </div>
    </div>
    <div class="chips d-chips">${chipsHtml(d.chips)}</div>
    <div class="tabs" role="tablist">${TABS.map((t) => `<button class="tab" role="tab" data-t="${t.id}" aria-selected="${t.id === state.tab}">${t.ic()} ${t.label}</button>`).join('')}</div>
    <div id="tabBody"></div>`;
  $('#prev').onclick = () => selectDay(state.day - 1);
  $('#next').onclick = () => selectDay(state.day + 1);
  $$('#detail .tab').forEach((b) => { b.onclick = () => { state.tab = b.dataset.t; store.set('tab', state.tab); $$('#detail .tab').forEach((x) => x.setAttribute('aria-selected', x === b)); renderTab(); }; });
  renderTab();
}

function selHour(d) { return state.hour ?? d.best[0]?.t ?? d.hours[0]?.t; }

function renderTab() {
  const d = state.model.days[state.day];
  const body = $('#tabBody');
  const f = { resumo: tabResumo, especies: tabEspecies, mare: tabMare, vento: tabVento, mar: tabMar, horas: tabHoras, regras: tabRegras, capturas: tabCapturas, fontes: tabFontes }[state.tab] || tabResumo;
  body.innerHTML = f(d);
  bindTab(d);
}

function tabResumo(d) {
  const sel = selHour(d);
  const ip = d.ip, city = ip.city;
  const hours = d.hours;
  return `<div class="grid2">
    <div class="stack">
      <div class="panel">
        <div class="p-title">${I.fish()} Melhores janelas</div>
        <div class="wins">${d.best.map((w, k) => {
          const h = hours.find((x) => x.t === w.t);
          const why = [h.sol >= 0.7 ? 'período solunar' : null, h.td.f >= 0.7 ? (h.td.rising ? 'maré a encher' : 'maré com corrente') : null, h.li >= 1 ? (Math.abs(h.t - d.sunrise) < Math.abs(h.t - d.sunset) ? 'alvorada' : 'ocaso') : null].filter(Boolean);
          return `<div class="wcard ${k === 0 ? 'first' : ''}" data-t="${w.t}"><span class="wt">${winTxt(w)}</span><span class="ws">Nota ${Math.round(w.s)} · ${why.join(' · ') || 'condições estáveis'}</span></div>`;
        }).join('') || '<span class="muted">As janelas deste dia já passaram.</span>'}</div>
        <div class="p-title" style="margin-top:16px">${I.clock()} Nota por hora <span class="muted">— toque numa hora</span></div>
        <div class="heat">${hours.map((h) => `<button data-t="${h.t}" class="${h.t === sel ? 'on' : ''}" style="background:${scoreColor(h.score)};opacity:${0.35 + 0.65 * h.score / 100}" title="${tm(h.t)} · ${h.score}" aria-label="${tm(h.t)} nota ${h.score}"></button>`).join('')}</div>
        <div class="heat-l">${[0, 3, 6, 9, 12, 15, 18, 21].map((x) => `<span>${String(x).padStart(2, '0')}h</span>`).join('')}</div>
        <div id="hd">${hourDetail(d, sel)}</div>
      </div>
    </div>
    <div class="stack">
      <div class="panel">
        <div class="p-title">${I.info()} Porquê esta nota</div>
        <div class="factors">
          ${factor('Melhor janela', d.parts.best, '40%')}
          ${factor('Fase da lua', d.parts.moon, '35%')}
          ${factor('Maré (coef.)', d.parts.amp, '25%')}
          ${factor('× Condições', d.parts.cond)}
          ${factor('Confiança', d.conf.c)}
        </div>
      </div>
      <div class="panel">
        <div class="p-title">${I.shield()} IPMA — fonte oficial</div>
        ${ip.warnings.length ? ip.warnings.map((w) => `<div class="warnbox lv${({ yellow: 1, orange: 2, red: 3 })[w.awarenessLevelID]}" style="margin-bottom:8px">${I.alert()}<div><b>Aviso ${LEVEL_PT[w.awarenessLevelID]} · ${w.awarenessTypeName}</b><br><span class="muted">${dt(w.start)} → ${dt(w.end)}</span>${w.text ? `<br>${w.text}` : ''}</div></div>`).join('') : `<div class="warnbox ok" style="margin-bottom:8px">${I.check()}<div>Sem avisos para o distrito neste dia.</div></div>`}
        ${city ? `<div class="kv">
          <div><div class="k">Previsão</div><div class="v">${IPMA_WEATHER[city.idWeatherType] || '—'}</div></div>
          <div><div class="k">Temperatura</div><div class="v">${n0(+city.tMin)}–${n0(+city.tMax)} °C</div></div>
          <div><div class="k">Vento</div><div class="v">${IPMA_WIND[city.classWindSpeed] || '—'} de ${city.predWindDir}</div></div>
          <div><div class="k">Chuva</div><div class="v">${n0(+city.precipitaProb)}%</div></div>
        </div>` : '<p class="muted" style="margin:0">O IPMA só publica previsão para os próximos 5 dias.</p>'}
        ${ip.sea ? `<div class="kv" style="margin-top:8px"><div><div class="k">Mar (IPMA)</div><div class="v">${n1(ip.sea.hsMin)}–${n1(ip.sea.hsMax)} m</div></div><div><div class="k">Período</div><div class="v">${n0(ip.sea.tpMin)}–${n0(ip.sea.tpMax)} s</div></div><div><div class="k">Água</div><div class="v">${n1(ip.sea.sst)} °C</div></div></div>` : ''}
      </div>
      <div class="panel">
        <div class="p-title">${I.sun()} Sol e lua</div>
        <div class="kv">
          <div><div class="k">Nascer do sol</div><div class="v">${I.sunrise()} ${tm(d.sunrise)}</div></div>
          <div><div class="k">Pôr do sol</div><div class="v">${I.sunset()} ${tm(d.sunset)}</div></div>
          <div><div class="k">Lua</div><div class="v">${moonSvg(d.a.phase, d.a.illumination, 20)} ${Math.round(d.a.illumination * 100)}%</div></div>
          <div><div class="k">Fase</div><div class="v">${d.a.name}</div></div>
        </div>
      </div>
    </div>
  </div>`;
}

function hourDetail(d, t) {
  const x = d.hours.find((h) => h.t === t) || d.hours[0];
  if (!x) return '';
  const l = label(x.score), c = x.c;
  const sp = d.periods.find((p) => x.t + 30 * MIN >= p.start && x.t + 30 * MIN <= p.end);
  return `<div class="hd ${l.cls}">
    <div class="hd-top"><b>${tm(x.t)}–${tm(x.t + H)}</b><span style="color:var(--c);font-weight:800">${x.score} · ${l.txt}</span></div>
    <div class="factors">
      ${factor('Solunar', x.sol, '35%')}${factor('Maré', x.td.f, '35%')}${factor('Luz', x.li, '15%')}${factor('Pressão', x.pr, '15%')}${factor('× Condições', x.cond.f)}
    </div>
    <div class="kv">
      <div><div class="k">Maré</div><div class="v">${x.td.rising ? '↗' : '↘'} ${n1(x.level)} m <small>${n0(Math.abs(x.td.rate) * 100)} cm/h</small></div></div>
      <div><div class="k">Vento</div><div class="v">${windArrow(c.dir, 16)} ${n0(c.wind)} km/h <small>${compass(c.dir)}</small></div></div>
      <div><div class="k">Rajadas</div><div class="v">${n0(c.gust)} km/h${c.pGust50 != null ? ` <small>${pct(c.pGust50)} &gt;50</small>` : ''}</div></div>
      <div><div class="k">Ondas</div><div class="v">${n1(c.hs)} m <small>${n0(c.tp)} s</small></div></div>
      <div><div class="k">Chuva</div><div class="v">${n0(c.rain)}%</div></div>
      <div><div class="k">Pressão</div><div class="v">${n0(c.press)} <small>hPa ${x.dp3 == null ? '' : x.dp3 <= -0.5 ? '↘' : x.dp3 >= 0.5 ? '↗' : '→'}</small></div></div>
      <div><div class="k">Solunar</div><div class="v">${sp ? (sp.kind === 'major' ? 'Período maior' : 'Período menor') : 'Fora de período'}</div></div>
      <div><div class="k">Modelos</div><div class="v">${c.nModels} + ${c.nWave} <small>ondas</small></div></div>
    </div></div>`;
}

function tabMare(d) {
  const sel = selHour(d);
  const phases = nextPhases(d.ds);
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.tide()} Maré e períodos solunares <span class="muted">— toque numa hora</span></div>
      <div class="chart-wrap">${tideChart(d, state.model.tide, sel, tm, n1)}</div>
      <div class="legend"><span><i style="background:var(--accent)"></i>Período maior</span><span><i style="background:#6d93b3"></i>Período menor</span><span><i style="background:var(--sun)"></i>Coincide c/ alvorada/ocaso</span><span><i style="background:#12304c"></i>Dia</span><span><i style="background:#040b14;border:1px solid var(--line-2)"></i>Noite</span></div>
      <div id="hd">${hourDetail(d, sel)}</div>
    </div></div>
    <div class="stack">
      <div class="panel"><div class="p-title">${I.tide()} Marés · ${state.model.spot.tide.ref}</div>
        <div class="list">${d.ext.map((e) => `<div class="li"><span class="l"><span class="tag ${e.type}">${e.type === 'HW' ? 'Preia-mar' : 'Baixa-mar'}</span><b>${tm(e.time)}</b></span><span>${n1(e.h)} m</span></div>`).join('')}
        ${spotObj().tideAcc ? `<div class="li"><span class="l muted">Precisão medida</span><span class="muted">±${n0(spotObj().tideAcc.meanMin)} min · ±${n0(spotObj().tideAcc.meanCm)} cm <a href="precisao/">ver</a></span></div>` : ''}
        <div class="li"><span class="l muted">Coeficiente estimado</span><b>${d.co?.coef ?? '—'} <span class="muted" style="font-weight:500">· ${n1(d.co?.range)} m</span></b></div></div></div>
      <div class="panel"><div class="p-title">${I.clock()} Períodos solunares</div>
        <div class="list">${d.periods.map((p) => `<div class="li ${p.kind} ${p.boost ? 'boost' : ''}"><span class="l">${p.kind === 'major' ? 'Maior' : 'Menor'} · ${p.label}</span><b>${tm(p.start)}–${tm(p.end)}</b></div>`).join('') || '<span class="muted">—</span>'}</div></div>
      <div class="panel"><div class="p-title">${moonSvg(d.a.phase, d.a.illumination, 16)} Lua</div>
        <div class="kv">
          <div><div class="k">Nasce</div><div class="v">${tm(d.a.moonrise)}</div></div><div><div class="k">Põe-se</div><div class="v">${tm(d.a.moonset)}</div></div>
          <div><div class="k">Fase</div><div class="v">${d.a.name}</div></div><div><div class="k">Idade</div><div class="v">${n1(d.a.age)} dias</div></div>
        </div>
        <div class="list" style="margin-top:8px">${phases.map((p) => `<div class="li"><span class="l">${moonSvg(p.p, p.p === 0 ? 0 : p.p === 0.5 ? 1 : 0.5, 18)} ${p.name}</span><b>${dt(p.time)}</b></div>`).join('')}</div></div>
    </div></div>`;
}

function tabVento(d) {
  const sel = selHour(d);
  const dayH = d.hours.filter((x) => x.h >= 6 && x.h <= 21);
  const lo = Math.min(...dayH.map((x) => x.c.windLo)), hi = Math.max(...dayH.map((x) => x.c.windHi));
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.wind()} Vento (km/h) e probabilidade de chuva <span class="muted">— ${d.nModels} modelos + 51 cenários</span></div>
      <div class="chart-wrap">${windChart(d, sel)}</div>
      <div class="legend"><span><i class="ln" style="background:var(--accent)"></i>Consenso</span><span><i style="background:rgba(61,214,208,.24)"></i>80% dos cenários ECMWF</span><span><i style="background:rgba(61,214,208,.12)"></i>Mín–máx dos modelos</span><span><i class="dash"></i>Rajadas</span><span><i style="background:#4fa8e8"></i>Chuva %</span></div>
      <div id="hd">${hourDetail(d, sel)}</div>
    </div></div>
    <div class="stack"><div class="panel"><div class="p-title">${I.layers()} Resumo do dia (6–21 h)</div>
      <div class="kv">
        <div><div class="k">Vento máx.</div><div class="v">${n0(d.maxWind)} km/h</div></div>
        <div><div class="k">Entre modelos</div><div class="v">${n0(lo)}–${n0(hi)}</div></div>
        <div><div class="k">Rajada máx.</div><div class="v">${n0(d.maxGust)} km/h</div></div>
        <div><div class="k">Vento &gt;25</div><div class="v">${pct(d.pWind)} <small>cenários</small></div></div>
        <div><div class="k">Rajadas &gt;50</div><div class="v">${pct(d.pGust)} <small>cenários</small></div></div>
        <div><div class="k">Chuva</div><div class="v">${n0(d.daily.rain)}% <small>${n1(d.daily.rainSum)} mm</small></div></div>
      </div></div>
      <div class="panel"><div class="p-title">${I.info()} Como ler</div><p class="muted" style="margin:0;font-size:.86rem">A linha é a mediana ponderada dos ${d.nModels} modelos. A faixa clara mostra o mais otimista e o mais pessimista; a faixa escura é onde caem 80% dos 51 cenários do ECMWF. Faixas estreitas = previsão segura.</p></div>
    </div></div>`;
}

function tabMar(d) {
  const sel = selHour(d);
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.wave()} Altura significativa das ondas <span class="muted">— ${d.nWave} modelos</span></div>
      <div class="chart-wrap">${waveChart(d, sel, d.ip.sea)}</div>
      <div class="legend"><span><i class="ln" style="background:#6fd0ff"></i>Consenso</span><span><i style="background:rgba(61,214,208,.14)"></i>Mín–máx dos modelos</span>${d.ip.sea ? '<span><i style="background:rgba(255,181,71,.25);border:1px dashed rgba(255,181,71,.6)"></i>IPMA (costa)</span>' : ''}<span>números = período (s)</span></div>
      <div id="hd">${hourDetail(d, sel)}</div>
    </div></div>
    <div class="stack"><div class="panel"><div class="p-title">${I.layers()} Modelos de ondulação</div>
      <div class="list">${d.perWave.map((w) => `<div class="li"><span class="l"><span><b>${w.name}</b> <span class="muted">${w.org}</span></span></span>${w.ok ? `<b>${n1(w.hs)} m · ${n0(w.tp)} s</b>` : `<span class="muted">${w.reason}</span>`}</div>`).join('')}
        <div class="li" style="box-shadow:inset 3px 0 0 var(--accent)"><span class="l"><b>Consenso</b></span><b style="color:var(--accent)">${n1(d.maxHs)} m</b></div></div>
      <p class="muted" style="font-size:.8rem;margin:10px 0 0">Junto à costa os modelos de malha fina (Météo-France, DWD Europa) pesam mais. Modelos cuja célula cai em terra são descartados.</p></div>
      <div class="panel"><div class="p-title">${I.thermo()} Água</div><div class="kv"><div><div class="k">Temperatura</div><div class="v">${n1(d.sst)} °C</div></div>${d.ip.sea ? `<div><div class="k">IPMA</div><div class="v">${n1(d.ip.sea.sst)} °C</div></div><div><div class="k">Ondulação de</div><div class="v">${d.ip.sea.dir}</div></div>` : ''}</div></div>
    </div></div>`;
}

function tabHoras(d) {
  const sel = selHour(d);
  return `<div class="panel"><div class="tbl-scroll"><table class="tbl" style="min-width:780px">
    <thead><tr><th>Hora</th><th>Nota</th><th>Tempo</th><th>Maré</th><th>Vento</th><th>Rajada</th><th>Modelos</th><th>Ondas</th><th>Período</th><th>Chuva</th><th>Pressão</th></tr></thead>
    <tbody>${d.hours.map((x) => { const c = x.c; const night = x.t < d.sunrise || x.t > d.sunset; return `<tr data-t="${x.t}" class="${x.t === sel ? 'on' : ''}">
      <td><b>${tm(x.t)}</b></td><td><span class="sc-badge" style="background:${scoreColor(x.score)}">${x.score}</span></td>
      <td>${weatherIcon(c.code, 20, night)}</td><td>${x.td.rising ? '↗' : '↘'} ${n1(x.level)} m</td>
      <td>${windArrow(c.dir, 14)} ${n0(c.wind)} ${compass(c.dir)}</td><td>${n0(c.gust)}</td><td class="muted">${n0(c.windLo)}–${n0(c.windHi)}</td>
      <td>${n1(c.hs)} m</td><td>${n0(c.tp)} s</td><td>${n0(c.rain)}%</td><td>${n0(c.press)}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

function tabEspecies(d) {
  const top = d.species.filter((x) => !x.defeso).slice(0, 3).map((x) => x.id);
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.hook()} Espécies para este dia <span class="muted">— ordenadas pela nota</span></div>
      <div class="splist">${d.species.map((sp, k) => `<div class="sp ${sp.defeso ? 'off' : ''}" style="--c:${sp.defeso ? '#5f7891' : scoreColor(sp.score)}">
        <div class="sp-head"><span class="sp-rank">${k + 1}</span>
          <div class="sp-name"><b>${sp.name}</b> <i>${sp.sci}</i><span>${sp.defeso ? 'Em defeso — captura proibida' : sp.why.join(' · ') || 'condições médias'}</span></div>
          <span class="sp-score">${sp.defeso ? '—' : sp.score}</span></div>
        <div class="fb"><i style="width:${sp.score}%"></i></div>
        <div class="sp-meta"><span>${I.clock()} ${sp.defeso ? 'Não pescar' : 'Melhor janela <b>' + winTxt(sp.best) + '</b>'}</span><span>${I.scale()} Mínimo <b>${sp.min}</b></span></div>
        <details ${top.includes(sp.id) ? 'open' : ''}><summary>Técnica e isco</summary><p>${sp.how}</p></details>
      </div>`).join('')}</div>
    </div></div>
    <div class="stack">
      ${d.restrictions.length ? `<div class="panel"><div class="p-title">${I.alert()} Atenção neste dia</div>${d.restrictions.map((x) => `<div class="warnbox ${x.level === 'ban' ? 'lv3' : x.level === 'boat' ? 'lv2' : 'lv1'}" style="margin-bottom:8px">${I.alert()}<div>${x.text}</div></div>`).join('')}</div>` : ''}
      <div class="panel"><div class="p-title">${I.info()} Como se calcula</div>
        <p class="muted small" style="margin:0">Cada espécie tem a sua época, a luz em que come melhor (noite, alvorada ou dia), a maré que prefere, a ondulação ideal e a temperatura da água confortável. A nota cruza isso com os períodos solunares e as condições de cada hora deste dia, e com o tipo de sítio (costa ou estuário). São regras práticas da pesca desportiva, não uma garantia. Espécies em defeso ficam a zero.</p></div>
    </div></div>`;
}

function tabRegras(d) {
  const r = spotRules(state.spot), area = r.area && AREAS[r.area];
  const lv = (x) => (x.level === 'ban' ? 'lv3' : x.level === 'boat' ? 'lv2' : 'lv1');
  return `<div class="grid2">
    <div class="stack">
      <div class="panel"><div class="p-title">${I.alert()} Neste pesqueiro · ${dml(d.ds)}</div>
        ${d.restrictions.length ? d.restrictions.map((x) => `<div class="warnbox ${lv(x)}" style="margin-bottom:8px">${I.alert()}<div>${x.text}</div></div>`).join('') : `<div class="warnbox ok" style="margin-bottom:8px">${I.check()}<div>Sem defesos nem restrições especiais conhecidas para este dia. Aplicam-se as regras gerais.</div></div>`}
        ${area ? `<div class="warnbox lv1">${I.shield()}<div><b>${area.name}</b><br>${area.note || ''}${area.embarcada ? ' Entre 1 de outubro e 30 de maio, a pesca embarcada nesta área só é autorizada de quinta a segunda-feira e feriados (não se aplica à pesca apeada, submarina nem marítimo-turística).' : ''}${r.near ? ' ' + r.near : ''}</div></div>` : ''}
      </div>
      <div class="panel"><div class="p-title">${I.scale()} Regras gerais da pesca lúdica</div>
        <div class="rules">${GENERAL.map(([t, txt, src]) => `<div><b>${t}</b><p>${txt} <a href="${SRC[src]}" target="_blank" rel="noopener">Fonte</a></p></div>`).join('')}</div></div>
    </div>
    <div class="stack">
      <div class="panel"><div class="p-title">${I.scale()} Tamanhos mínimos de captura</div>
        <div class="tbl-scroll"><table class="tbl"><tbody>${MIN_SIZES.map(([n, sc, v]) => `<tr><td><b>${n}</b> <i class="muted small">${sc}</i></td><td style="text-align:right">${v}</td></tr>`).join('')}</tbody></table></div>
        <p class="muted small" style="margin:8px 0 0">DGRM, tabela de 26/02/2026 — <a href="${SRC.tamanhos}" target="_blank" rel="noopener">tabela completa</a>.</p></div>
      <div class="panel"><div class="p-title">${I.x()} Captura e retenção proibidas</div><p class="small" style="margin:0">${PROHIBITED.join(' · ')}. <a href="${SRC.especies}" target="_blank" rel="noopener">Lista completa</a></p></div>
      <p class="muted small" style="margin:0">Resumo informativo consultado a ${RULES_CHECKED} nas páginas oficiais da DGRM. Não substitui a legislação em vigor: confirme sempre em <a href="${SRC.pagina}" target="_blank" rel="noopener">dgrm.pt</a> e nas placas do local.</p>
    </div></div>`;
}

function tabCapturas() {
  setTimeout(loadCatches, 0);
  return `<div class="grid2">
    <div class="stack"><div class="panel">
      <div class="p-title">${I.fish()} Capturas registadas aqui <span class="muted">— últimos 30 dias</span></div>
      <div id="capList"><div class="skeleton" style="height:120px"></div></div>
    </div></div>
    <div class="stack">
      <div class="panel"><div class="p-title">${I.layers()} Resumo</div><div id="capSum" class="muted small">A carregar…</div></div>
      <div class="panel"><div class="p-title">${I.info()} Porque registar</div>
        <p class="small muted" style="margin:0">Cada saída registada — <b>também as sem peixe</b> — mostra se a nota prevista acertou. Com dados suficientes, a nota passa a ser afinada com capturas reais de cada pesqueiro. Não é preciso conta e não guardamos dados pessoais.</p>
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

function openCatchDialog() {
  const s = spotObj(), m = state.model;
  const today = new Date(), iso = (d) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const minD = new Date(today - 7 * 864e5);
  let dlg = $('#dlg');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dlg'; document.body.appendChild(dlg); }
  dlg.innerHTML = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form>
  <form class="dlg-body capform" id="capForm">
    <h3>${I.hook()} Registar captura — ${s.name}</h3>
    <p class="small muted">Regista também as saídas sem peixe: são essas que mostram quando a previsão falha.</p>
    <div class="fgrid">
      <label>Dia<input type="date" name="data" required value="${iso(today)}" min="${iso(minD)}" max="${iso(today)}"></label>
      <label>Hora<select name="hora">${Array.from({ length: 24 }, (_, h) => `<option value="${h}" ${h === today.getHours() ? 'selected' : ''}>${String(h).padStart(2, '0')}h</option>`).join('')}</select></label>
      <label>Modalidade<select name="modalidade">${['costa', 'barco', 'estuario', 'submarina'].map((k) => `<option value="${k}" ${k === state.mode ? 'selected' : ''}>${({ costa: 'Costa', barco: 'Barco', estuario: 'Estuário', submarina: 'Submarina' })[k]}</option>`).join('')}</select></label>
      <label>Resultado<select name="res" id="capRes"><option value="1">Apanhei peixe</option><option value="0">Não apanhei nada</option></select></label>
      <label class="fish">Espécie<select name="especie">${SPECIES.map((x) => `<option>${x.name}</option>`).join('')}<option>Outra</option></select></label>
      <label class="fish">Quantidade<input type="number" name="quantidade" min="1" max="50" value="1"></label>
      <label class="fish">Maior (cm)<input type="number" name="maior_cm" min="1" max="300" placeholder="opcional"></label>
      <label>Isco<select name="isco"><option value="">—</option>${BAITS.map((b) => `<option>${b}</option>`).join('')}</select></label>
      <input type="text" name="site" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">
    </div>
    <p class="small muted">Lembra-te dos tamanhos mínimos e do limite de 10 kg por dia (separador Regras).</p>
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
    // nota prevista para esse dia/hora (se ainda estiver na previsão carregada)
    let nota = null;
    for (const d of m?.days || []) for (const h of d.hours) {
      const lt = new Date(h.t);
      if (iso(lt) === data && lt.getHours() === hora) nota = h.score;
    }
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
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  dlg.showModal();
}

function tabFontes(d) {
  const st = state.model.status;
  const cons = { wind: d.perModel.filter((x) => x.ok) };
  return `<div class="stack">
    <div class="panel"><div class="p-title">${I.wind()} Modelos meteorológicos neste dia <span class="muted">(6–21 h)</span></div>
      <div class="tbl-scroll"><table class="tbl" style="min-width:560px"><thead><tr><th>Modelo</th><th>Origem</th><th>Vento médio</th><th>Rajada máx.</th><th>Chuva</th><th>Peso</th></tr></thead><tbody>
      ${d.perModel.map((x) => `<tr class="${x.ok ? '' : 'off'}"><td><b>${x.name}</b></td><td>${x.org}</td>${x.ok ? `<td>${windArrow(x.dir, 13)} ${n0(x.wind)} km/h</td><td>${n0(x.gust)} km/h</td><td>${n1(x.precip)} mm</td>` : '<td colspan="3">sem previsão para este dia</td>'}<td>${x.w}×</td></tr>`).join('')}
      <tr class="cons"><td>Consenso</td><td>mediana ponderada</td><td>${n0(avgArr(d.hours.filter((x) => x.h >= 6 && x.h <= 21).map((x) => x.c.wind)))} km/h</td><td>${n0(d.maxGust)} km/h</td><td>${n1(median(cons.wind.map((x) => x.precip)))} mm</td><td></td></tr>
      </tbody></table></div></div>
    <div class="grid2">
      <div class="panel"><div class="p-title">${I.shield()} Ensemble ECMWF · 51 cenários</div>
        <div class="kv"><div><div class="k">Vento &gt;25 km/h</div><div class="v">${pct(d.pWind)}</div></div><div><div class="k">Rajadas &gt;50</div><div class="v">${pct(d.pGust)}</div></div><div><div class="k">Chuva (≥0,2 mm/h)</div><div class="v">${pct(d.pRain)}</div></div><div><div class="k">Confiança do dia</div><div class="v">${pct(d.conf.c)}</div></div></div>
        <p class="muted" style="font-size:.8rem;margin:10px 0 0">Percentagem máxima de cenários, numa hora entre as 6 h e as 21 h, em que o limite é ultrapassado.</p></div>
      <div class="panel"><div class="p-title">${I.layers()} Estado das fontes</div>
        <div class="src">${SOURCE_LIST.map((s) => { const o = st[s.id]; return `<div><span class="${o?.ok ? 'ok' : 'ko'}">${o?.ok ? I.check() : I.x()}</span><span><b>${s.name}</b><small>${o?.ok ? s.what : 'Falhou: ' + (o?.error || 'sem resposta')}</small></span></div>`; }).join('')}</div></div>
    </div></div>`;
}
const avgArr = (a) => { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
const median = (a) => { const v = a.filter((x) => x != null).sort((p, q) => p - q); return v.length ? v[Math.floor(v.length / 2)] : null; };

// ---------- interação ----------
function bindTab(d) {
  const body = $('#tabBody');
  $$('.heat button, .hcell, .wcard, tr[data-t]', body).forEach((el) => { el.onclick = () => selectHour(d, +el.dataset.t); });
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
    const t = toT(ev), h = d.hours.find((q) => t >= q.t && t < q.t + H);
    if (!h) return;
    const r = svg.getBoundingClientRect(), vx = L + ((t - d.ds) / (d.de - d.ds)) * (CW - L - R);
    cross.setAttribute('x1', vx); cross.setAttribute('x2', vx); cross.setAttribute('visibility', 'visible');
    const c = h.c;
    tip.innerHTML = `<b>${tm(t)}</b> · nota ${h.score}<br>Maré ${n1(state.model.tide.at(t))} m ${state.model.tide.rate(t) > 0 ? '↗' : '↘'}<br>Vento ${n0(c.wind)} km/h ${compass(c.dir)} (${n0(c.windLo)}–${n0(c.windHi)}) · raj. ${n0(c.gust)}<br>Ondas ${n1(c.hs)} m · chuva ${n0(c.rain)}%`;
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
  renderTab();
  $$('#tabBody .chart-wrap').forEach((w, k) => { if (scrolls[k] != null) w.scrollLeft = scrolls[k]; });
}

// ---------- guardar, alertas, partilhar, widget ----------
const getFavs = () => { try { return JSON.parse(localStorage.getItem('favs')) || []; } catch { return []; } };
const setFavs = (f) => { try { localStorage.setItem('favs', JSON.stringify(f)); } catch { /* privado */ } };
const rootUrl = () => new URL('.', document.baseURI).href;
const escAttr = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function renderActions() {
  const el = $('#actions');
  if (!el) return;
  const on = getFavs().includes(state.spot);
  el.innerHTML = `<button class="act ${on ? 'on' : ''}" id="favBtn" aria-pressed="${on}">${I.star()} ${on ? 'Guardado' : 'Guardar'}</button>
    ${catchesEnabled() ? `<button class="act" data-dlg="captura">${I.hook()} Registar captura</button>` : ''}
    <button class="act" data-dlg="alertas">${I.bell()} Alertas</button>
    <button class="act" data-dlg="partilhar">${I.share()} Partilhar</button>
    <button class="act" data-dlg="widget">${I.code()} No teu site</button>`;
  $('#favBtn').onclick = () => {
    const f = getFavs(), i = f.indexOf(state.spot);
    if (i >= 0) f.splice(i, 1); else f.push(state.spot);
    setFavs(f); renderActions();
  };
  $$('#actions [data-dlg]').forEach((b) => { b.onclick = () => openDialog(b.dataset.dlg); });
}

const copyBtn = (text, label = 'Copiar') => `<button class="act small" type="button" data-copy="${escAttr(text)}">${label}</button>`;

function openDialog(kind) {
  if (kind === 'captura') return openCatchDialog();
  const s = spotObj(), root = rootUrl();
  const page = `${root}${s.id}/`, ics = `${root}cal/${s.id}.ics`, widget = `${root}widget/${s.id}/`;
  const embed = `<iframe src="${widget}" width="100%" height="330" style="border:0;border-radius:16px;max-width:520px" loading="lazy" title="Previsão de pesca — ${s.name}"></iframe>`;
  const days = state.model?.days || [];
  const best = days.length ? days[bestIndex(days)] : null;
  const msg = `${s.name}: ${best ? `melhor dia para pescar ${wdShort(best.ds).toLowerCase()} ${dm(best.ds)} (${best.score}/100)` : 'previsão de pesca'}`;
  const body = {
    alertas: `<h3>${I.bell()} Alertas de pesca — ${s.name}</h3>
      <p>Assina o calendário deste pesqueiro: os dias <b>bons ou excelentes</b> (nota 65 ou mais) aparecem como eventos à hora da melhor janela, com aviso na véspera à noite. O calendário atualiza-se sozinho com as previsões novas.</p>
      <div class="dlg-row"><a class="btn" href="${ics.replace(/^https?:/, 'webcal:')}">${I.bell()} iPhone, Mac ou Outlook</a></div>
      <p class="small"><b>Google Calendar:</b> abre <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noopener">Adicionar a partir de URL</a> e cola este endereço:</p>
      <div class="dlg-code"><code>${ics}</code>${copyBtn(ics)}</div>
      ${SITE.telegram ? `<p class="small"><b>Telegram:</b> segue o canal <a href="${SITE.telegram}" target="_blank" rel="noopener">${SITE.telegram.replace('https://', '')}</a> com as melhores oportunidades do país todas as manhãs.</p>` : ''}`,
    partilhar: `<h3>${I.share()} Partilhar ${s.name}</h3>
      <p class="small muted">${msg}</p>
      <div class="dlg-row">
        <a class="btn" href="https://wa.me/?text=${encodeURIComponent(msg + ' — ' + page)}" target="_blank" rel="noopener">WhatsApp</a>
        <a class="btn ghost" href="https://t.me/share/url?url=${encodeURIComponent(page)}&text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Telegram</a>
        <a class="btn ghost" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(page)}" target="_blank" rel="noopener">Facebook</a>
        ${navigator.share ? '<button class="btn ghost" type="button" id="nativeShare">Mais…</button>' : ''}
      </div>
      <div class="dlg-code"><code>${page}</code>${copyBtn(page, 'Copiar link')}</div>`,
    widget: `<h3>${I.code()} Pôr a previsão no teu site</h3>
      <p class="small">Para clubes, lojas de pesca e blogs: copia este código para a página. A previsão atualiza-se sozinha 4 vezes por dia.</p>
      <div class="dlg-code"><code>${escAttr(embed)}</code>${copyBtn(embed, 'Copiar código')}</div>
      <div class="dlg-preview">${embed}</div>`,
  }[kind];
  let dlg = $('#dlg');
  if (!dlg) { dlg = document.createElement('dialog'); dlg.id = 'dlg'; document.body.appendChild(dlg); }
  dlg.innerHTML = `<form method="dialog" class="dlg-close"><button aria-label="Fechar">${I.x()}</button></form><div class="dlg-body">${body}</div>`;
  $$('[data-copy]', dlg).forEach((b) => {
    b.onclick = async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copiado ✓'; } catch { b.textContent = 'Seleciona e copia'; }
    };
  });
  $('#nativeShare', dlg)?.addEventListener('click', () => navigator.share({ title: `${SITE.name} — ${s.name}`, text: msg, url: page }).catch(() => {}));
  dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
  dlg.showModal();
}

// ---------- controlos ----------
function initControls() {
  $('#pinIc').innerHTML = I.pin();
  $('#refresh').innerHTML = I.refresh();
  const sel = $('#spot');
  // as opções (agrupadas por região) vêm já na página; cada pesqueiro tem o seu endereço
  if (!sel.options.length) sel.innerHTML = SPOTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
  sel.value = state.spot;
  sel.onchange = () => { if (sel.value) location.href = `${sel.value}/`; };
  renderModes();
  $$('#sort button').forEach((b) => { b.onclick = () => { state.sort = b.dataset.v; store.set('sort', state.sort); renderDays(); }; });
  $('#refresh').onclick = () => load(true);
}
function renderModes() {
  $('#mode').innerHTML = Object.entries(MODES).map(([k, v]) => `<button role="radio" data-v="${k}" aria-checked="${k === state.mode}" title="${v.hint}">${v.label}</button>`).join('');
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
  $('#heroMain').innerHTML = '<div class="skeleton" style="height:150px;grid-column:1/-1"></div>';
  $('#heroBars').innerHTML = '<div class="skeleton" style="height:130px"></div>';
  $('#days').innerHTML = Array.from({ length: 6 }, () => '<div class="skeleton" style="height:250px"></div>').join('');
}

initControls();
renderActions();
skeleton();
load();
setInterval(() => { if (state.model) renderNow(); }, 60e3);
// ao voltar à app depois de um tempo, recarrega (os dados do servidor mudam a cada 6 h)
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - loadedAt > 20 * MIN) load(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
