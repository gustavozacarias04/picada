import { SPOTS, MODES, TZ, DAYS } from './config.js';
import { fetchAll, buildTide, coefficient, hourlyIndex } from './data.js';
import { astroDay, nextPhases } from './astro.js';
import {
  solunarPeriods, solunarFactor, lightFactor, tideFactor, pressureFactor,
  conditions, moonFactor, label,
} from './score.js';

const H = 3600e3, MIN = 60e3;
const $ = (s) => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// ---------- formatação (sempre na hora de Lisboa) ----------
const fTime = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const fHour = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' });
const fWd = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, weekday: 'long' });
const fWdS = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, weekday: 'short' });
const fDm = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: 'numeric', month: 'short' });
const fFull = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const fDT = new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const tm = (ms) => (ms ? fTime.format(ms) : '—');
const hourOf = (ms) => +fHour.format(ms);
const wdShort = (ms) => fWdS.format(ms).replace('.', '');
const n1 = (x) => (x == null ? '—' : x.toLocaleString('pt-PT', { maximumFractionDigits: 1, minimumFractionDigits: 1 }));
const n0 = (x) => (x == null ? '—' : Math.round(x).toString());
const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSO', 'SO', 'OSO', 'O', 'ONO', 'NO', 'NNO'];
const compass = (d) => (d == null ? '' : COMPASS[Math.round(d / 22.5) % 16]);
const arrow = (d) => (d == null ? '' : `<span class="arrow" style="transform:rotate(${d}deg)" title="De ${compass(d)}">↓</span>`);
const dur = (ms) => { const m = Math.round(ms / MIN); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };

const WMO = {
  0: ['☀️', 'Céu limpo'], 1: ['🌤️', 'Pouco nublado'], 2: ['⛅', 'Parcialmente nublado'], 3: ['☁️', 'Nublado'],
  45: ['🌫️', 'Nevoeiro'], 48: ['🌫️', 'Nevoeiro com geada'],
  51: ['🌦️', 'Chuvisco fraco'], 53: ['🌦️', 'Chuvisco'], 55: ['🌧️', 'Chuvisco forte'],
  56: ['🌧️', 'Chuvisco gelado'], 57: ['🌧️', 'Chuvisco gelado'],
  61: ['🌦️', 'Chuva fraca'], 63: ['🌧️', 'Chuva'], 65: ['🌧️', 'Chuva forte'],
  66: ['🌧️', 'Chuva gelada'], 67: ['🌧️', 'Chuva gelada'],
  71: ['🌨️', 'Neve fraca'], 73: ['🌨️', 'Neve'], 75: ['❄️', 'Neve forte'], 77: ['🌨️', 'Grãos de neve'],
  80: ['🌦️', 'Aguaceiros fracos'], 81: ['🌧️', 'Aguaceiros'], 82: ['⛈️', 'Aguaceiros fortes'],
  85: ['🌨️', 'Aguaceiros de neve'], 86: ['🌨️', 'Aguaceiros de neve'],
  95: ['⛈️', 'Trovoada'], 96: ['⛈️', 'Trovoada com granizo'], 99: ['⛈️', 'Trovoada com granizo'],
};
const wmo = (c) => WMO[c] || ['🌡️', '—'];

// ---------- estado ----------
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* cheio ou privado */ } },
};
const params = new URLSearchParams(location.search);
const state = {
  spot: SPOTS.find((s) => s.id === (params.get('spot') || store.get('spot')))?.id || SPOTS[0].id,
  mode: null,
  sort: store.get('sort', 'date'),
  day: null, // índice no array de dias
  hour: null, // timestamp da hora selecionada
  model: null,
};
state.mode = MODES[params.get('mode')] ? params.get('mode') : store.get('mode:' + state.spot, null) || spotObj().mode;

function spotObj() { return SPOTS.find((s) => s.id === state.spot); }

// ---------- modelo ----------
function buildModel(raw, spot, mode) {
  const W = raw.weather, M = raw.marine;
  const wH = hourlyIndex(W.hourly), mH = hourlyIndex(M.hourly);
  const tide = buildTide(M, spot.tide);
  const now = Date.now();
  const starts = W.daily.time.map((t) => t * 1000);
  const ends = starts.map((s, i) => starts[i + 1] ?? s + 24 * H);

  const astros = starts.map((s) => astroDay(s, spot.lat, spot.lng));
  astros.push(astroDay(ends[ends.length - 1], spot.lat, spot.lng));
  const periods = solunarPeriods(astros);

  const todayStart = starts.filter((s) => s <= now).pop() ?? starts[0];
  const days = [];
  for (let i = 0; i < starts.length && days.length < DAYS; i++) {
    const ds = starts[i], de = ends[i];
    if (ds < todayStart || de - 3 * H > tide.end) continue; // aceita o último dia com a curva a acabar mais cedo
    const a = astros[i];
    const sunrise = W.daily.sunrise[i] * 1000, sunset = W.daily.sunset[i] * 1000;
    const hours = [];
    for (let t = ds; t < de; t += H) {
      const w = wH.get(t); if (!w) continue;
      const m = mH.get(t) || {};
      const tc = t + 30 * MIN;
      if (tc > tide.end) continue; // sem maré prevista para esta hora
      const sol = solunarFactor(tc, periods);
      const li = lightFactor(tc, sunrise, sunset, mode);
      const td = tideFactor(tc, tide);
      const p3 = wH.get(t - 3 * H)?.pressure_msl;
      const dp3 = p3 != null && w.pressure_msl != null ? w.pressure_msl - p3 : null;
      const pr = pressureFactor(dp3);
      const cond = conditions({ wind: w.wind_speed_10m, gust: w.wind_gusts_10m, hs: m.wave_height, rain: w.precipitation_probability }, mode);
      const activity = 0.35 * sol + 0.35 * td.f + 0.15 * li + 0.15 * pr;
      hours.push({
        t, h: hourOf(t), score: Math.round(100 * activity * cond.f), activity, sol, li, td, pr, dp3, cond,
        w, m, level: tide.at(tc),
      });
    }
    // melhores janelas de 2 h (não sobrepostas)
    // (hoje: só conta o que ainda falta do dia)
    const wins = [];
    for (let k = 0; k < hours.length - 1; k++) {
      if (hours[k + 1].t + H <= now) continue;
      wins.push({ t: hours[k].t, s: (hours[k].score + hours[k + 1].score) / 2 });
    }
    const past = wins.length === 0;
    wins.sort((x, y) => y.s - x.s);
    const best = [];
    for (const w of wins) { if (best.every((b) => Math.abs(b.t - w.t) >= 3 * H)) best.push(w); if (best.length === 2) break; }

    const dayH = hours.filter((x) => x.h >= 6 && x.h <= 21);
    const dayCond = dayH.reduce((s, x) => s + x.cond.f, 0) / (dayH.length || 1);
    const co = coefficient(tide.ext, ds, de);
    const moonF = moonFactor(a.phase);
    const ampF = co ? clamp((co.coef - 30) / 70) : 0.5;
    const bestN = clamp((best[0]?.s ?? 0) / 90);

    const maxWind = Math.max(...dayH.map((x) => x.w.wind_speed_10m ?? 0));
    const maxGust = Math.max(...dayH.map((x) => x.w.wind_gusts_10m ?? 0));
    const maxHs = Math.max(...dayH.map((x) => x.m.wave_height ?? 0));
    const minWind = Math.min(...dayH.map((x) => x.w.wind_speed_10m ?? 99));
    const dayPeriods = periods.filter((p) => p.end > ds && p.start < de)
      .map((p) => ({ ...p, boost: [sunrise, sunset].some((s) => s >= p.start - 30 * MIN && s <= p.end + 30 * MIN) }));
    const boosted = dayPeriods.some((p) => p.kind === 'major' && p.boost);

    // atividade (janela + lua + maré) × condições do dia
    let score = 100 * (0.40 * bestN + 0.35 * moonF + 0.25 * ampF) * (0.5 + 0.5 * dayCond) + (boosted ? 3 : 0);
    const danger = maxWind > 45 || maxGust > 70 || (mode !== 'estuario' && maxHs > 3.5) || (mode === 'barco' && (maxHs > 2.5 || maxWind > 30));
    if (dayCond < 0.3) score = Math.min(score, 30);
    score = Math.round(clamp(score, 0, 100));

    // razões
    const chips = [];
    const nearWhat = a.phase > 0.25 && a.phase < 0.75 ? 'Lua Cheia' : 'Lua Nova';
    if (moonF >= 0.85) chips.push(['pos', `${a.icon} ${a.name === nearWhat ? a.name : 'Perto da ' + nearWhat}`]);
    else if (moonF <= 0.55) chips.push(['neg', `${a.icon} ${a.name}`]);
    if (co) {
      if (co.coef >= 80) chips.push(['pos', `Maré viva (coef. ${co.coef})`]);
      else if (co.coef < 50) chips.push(['neg', `Maré morta (coef. ${co.coef})`]);
      else chips.push(['', `Coef. ${co.coef}`]);
    }
    if (boosted) chips.push(['pos', '🌅 Período maior na alvorada/ocaso']);
    if (danger) chips.push(['warn', '⚠️ Condições perigosas']);
    if (maxWind <= 15) chips.push(['pos', `Vento fraco (≤${n0(maxWind)} km/h)`]);
    else if (maxWind > 28) chips.push(['neg', `Vento forte (${n0(maxWind)} km/h)`]);
    if (mode !== 'estuario') {
      if (maxHs > (mode === 'barco' ? 1.5 : 2.2)) chips.push(['neg', `Ondas ${n1(maxHs)} m`]);
      else if (mode === 'costa' && maxHs >= 0.5) chips.push(['pos', `Mar mexido q.b. (${n1(maxHs)} m)`]);
    }
    const dpDay = (dayH.at(-1)?.w.pressure_msl ?? 0) - (dayH[0]?.w.pressure_msl ?? 0);
    if (dpDay <= -3 && dpDay > -10) chips.push(['pos', '↘ Pressão a descer']);
    if (dpDay >= 4) chips.push(['neg', '↗ Pressão a subir']);
    if ((W.daily.precipitation_probability_max[i] ?? 0) >= 70) chips.push(['neg', '🌧️ Chuva provável']);

    days.push({
      i, ds, de, a, sunrise, sunset, hours, best, score, past, lab: label(score), danger, chips, co,
      parts: { best: bestN, cond: dayCond, moon: moonF, amp: ampF },
      ext: tide.ext.filter((e) => e.time >= ds && e.time < de),
      periods: dayPeriods,
      daily: {
        code: W.daily.weather_code[i], tmax: W.daily.temperature_2m_max[i], tmin: W.daily.temperature_2m_min[i],
        rain: W.daily.precipitation_probability_max[i], rainSum: W.daily.precipitation_sum[i],
        wind: W.daily.wind_speed_10m_max[i], gust: W.daily.wind_gusts_10m_max[i], uv: W.daily.uv_index_max[i],
      },
      maxWind, minWind, maxHs,
      sst: avg(hours.map((x) => x.m.sea_surface_temperature)),
    });
  }
  return { days, tide, wH, mH, now, fetchedAt: raw.fetchedAt, spot, mode };
}
function avg(a) { const v = a.filter((x) => x != null); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; }

// ---------- carregamento ----------
async function load(force = false) {
  const spot = spotObj();
  const key = 'raw:' + spot.id;
  const cached = store.get(key, null);
  $('#refresh').classList.add('spin');
  $('#error').hidden = true;
  try {
    let raw = cached;
    if (force || !cached || Date.now() - cached.fetchedAt > 30 * MIN) {
      raw = await fetchAll(spot);
      store.set(key, raw);
    }
    render(raw);
  } catch (err) {
    console.error(err);
    if (cached) {
      render(cached);
      showError(`Sem ligação aos dados (${err.message}). A mostrar a última previsão guardada de ${fDT.format(cached.fetchedAt)}.`);
    } else {
      showError(`Não foi possível obter a previsão: ${err.message}. Verifique a ligação e tente outra vez.`);
    }
  } finally {
    $('#refresh').classList.remove('spin');
  }
}
function showError(msg) { const e = $('#error'); e.textContent = msg; e.hidden = false; }

function render(raw) {
  const model = buildModel(raw, spotObj(), state.mode);
  state.model = model;
  if (!model.days.length) { showError('A previsão recebida não tem dias completos.'); return; }
  if (state.day == null || state.day >= model.days.length) state.day = bestIndex(model.days);
  $('#updated').textContent = `${spotObj().name} · atualizado ${fDT.format(model.fetchedAt)}`;
  renderNow(model);
  renderHero(model);
  renderDays(model);
  renderDetail(model);
}
const bestIndex = (days) => days.reduce((b, d, i) => (!d.past && (days[b].past || d.score > days[b].score) ? i : b), 0);

// ---------- agora ----------
function renderNow(m) {
  const now = Date.now();
  const today = m.days[0];
  const hr = today && today.hours.find((x) => now >= x.t && now < x.t + H);
  const next = m.tide.ext.find((e) => e.time > now);
  const rising = m.tide.rate(now) > 0;
  const lvl = m.tide.at(now);
  const w = hr?.w, mm = hr?.m;
  $('#now').innerHTML = `
    <div><div class="k">Maré agora</div><div class="v">${rising ? '↗ A encher' : '↘ A vazar'} <small>${n1(lvl)} m</small></div></div>
    <div><div class="k">Próxima ${next?.type === 'HW' ? 'preia-mar' : 'baixa-mar'}</div><div class="v">${tm(next?.time)} <small>daqui a ${next ? dur(next.time - now) : '—'}</small></div></div>
    <div><div class="k">Vento</div><div class="v">${w ? `${arrow(w.wind_direction_10m)} ${n0(w.wind_speed_10m)} km/h <small>${compass(w.wind_direction_10m)} · raj. ${n0(w.wind_gusts_10m)}</small>` : '—'}</div></div>
    <div><div class="k">Ondulação</div><div class="v">${mm?.wave_height != null ? `${n1(mm.wave_height)} m <small>${n0(mm.wave_period)} s</small>` : '—'}</div></div>
    <div><div class="k">Água</div><div class="v">${mm?.sea_surface_temperature != null ? n1(mm.sea_surface_temperature) + ' °C' : '—'}</div></div>
    <div><div class="k">Nota desta hora</div><div class="v ${hr ? label(hr.score).cls : ''}"><span class="lbl">${hr ? hr.score + ' · ' + label(hr.score).txt : '—'}</span></div></div>`;
}

// ---------- melhor dia ----------
function renderHero(m) {
  const bi = bestIndex(m.days), d = m.days[bi];
  const w = d.best[0];
  const el = $('#hero');
  el.className = 'hero card ' + d.lab.cls;
  el.innerHTML = `
    <div class="ring" style="--p:${d.score}"><div><b>${d.score}</b><span>/ 100</span></div></div>
    <div>
      <div class="kicker">Melhor dia · ${MODES[m.mode].label.toLowerCase()}</div>
      <div class="title">${cap(fFull.format(d.ds))} — <span class="lbl">${d.lab.txt}</span></div>
      <div class="win">🎣 Melhor janela: <b>${tm(w?.t)}–${tm(w ? w.t + 2 * H : null)}</b>${d.best[1] ? ` · alternativa ${tm(d.best[1].t)}–${tm(d.best[1].t + 2 * H)}` : ''}</div>
      <div class="chips">${chipsHtml(d.chips)}</div>
    </div>`;
  el.onclick = () => selectDay(bi, true);
  el.tabIndex = 0;
  el.onkeydown = (e) => { if (e.key === 'Enter') selectDay(bi, true); };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const chipsHtml = (c) => c.map(([k, t]) => `<span class="chip ${k}">${t}</span>`).join('');

// ---------- lista ----------
function renderDays(m) {
  const order = m.days.map((d, i) => i);
  const rank = [...order].sort((a, b) => m.days[b].score - m.days[a].score);
  if (state.sort === 'score') order.sort((a, b) => m.days[b].score - m.days[a].score);
  $('#days').innerHTML = order.map((i) => {
    const d = m.days[i];
    const [ico, txt] = wmo(d.daily.code);
    const r = rank.indexOf(i);
    const midW = d.hours.find((x) => x.h === 12)?.w;
    return `<button class="day ${d.lab.cls} ${i === state.day ? 'sel' : ''} ${d.danger ? 'warnd' : ''}" data-i="${i}" aria-pressed="${i === state.day}">
      ${r < 3 ? `<span class="rank" title="Top ${r + 1}">${r + 1}</span>` : ''}
      <div class="d1"><div><div class="wd">${i === 0 ? 'Hoje' : i === 1 ? 'Amanhã' : wdShort(d.ds)}</div><div class="dt">${fDm.format(d.ds)}</div></div><span class="badge">${d.score}</span></div>
      <div class="bar"><i style="width:${d.score}%"></i></div>
      <div class="lbl">${d.lab.txt}${d.danger ? ' · ⚠️' : ''}</div>
      <div class="best">${d.past ? '<span class="muted">Janelas de hoje já passaram</span>' : `🎣 ${tm(d.best[0]?.t)}–${tm(d.best[0].t + 2 * H)}`}</div>
      <div class="meta">
        <span title="${txt}">${ico} <b>${n0(d.daily.tmax)}°</b></span>
        <span title="Vento máx. (6–21 h)">${arrow(midW?.wind_direction_10m)} <b>${n0(d.maxWind)}</b> km/h</span>
        <span title="${d.a.name}">${d.a.icon} <b>${Math.round(d.a.illumination * 100)}%</b></span>
        <span title="Ondulação máx.">🌊 <b>${n1(d.maxHs)}</b> m</span>
        <span title="Coeficiente estimado">⇅ <b>${d.co?.coef ?? '—'}</b></span>
        <span title="Prob. chuva">💧 <b>${n0(d.daily.rain)}%</b></span>
      </div>
    </button>`;
  }).join('');
  $('#days').querySelectorAll('.day').forEach((b) => { b.onclick = () => selectDay(+b.dataset.i, true); });
  $('#sort').querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', b.dataset.v === state.sort));
}

function selectDay(i, scroll) {
  state.day = i; state.hour = null;
  renderDays(state.model);
  renderDetail(state.model);
  if (scroll) $('#detail').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------- detalhe ----------
function renderDetail(m) {
  const d = m.days[state.day];
  const [ico, txt] = wmo(d.daily.code);
  const phases = nextPhases(d.ds);
  const sel = state.hour ?? d.best[0]?.t;
  $('#detail').className = 'detail card ' + d.lab.cls;
  $('#detail').innerHTML = `
    <div class="det-head">
      <div>
        <div class="t">${cap(fFull.format(d.ds))}</div>
        <div class="muted">${ico} ${txt} · ${n0(d.daily.tmin)}–${n0(d.daily.tmax)} °C · chuva ${n0(d.daily.rain)}%${d.sst != null ? ` · água ${n1(d.sst)} °C` : ''}</div>
      </div>
      <div style="display:flex;gap:10px;align-items:center">
        <span class="badge" style="font-size:1.3rem">${d.score}</span><span class="lbl" style="font-weight:700">${d.lab.txt}</span>
        <div class="nav">
          <button class="icon-btn" id="prev" aria-label="Dia anterior" ${state.day === 0 ? 'disabled' : ''}>‹</button>
          <button class="icon-btn" id="next" aria-label="Dia seguinte" ${state.day === m.days.length - 1 ? 'disabled' : ''}>›</button>
        </div>
      </div>
    </div>
    <div class="chips" style="margin-bottom:12px">${chipsHtml(d.chips)}</div>
    <div class="det-grid">
      <div>
        <div class="panel">
          <h3>Maré, solunar e nota por hora <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">— toque numa hora</span></h3>
          <div class="chart-wrap">${chartSvg(d, m)}</div>
          <div class="legend">
            <span><i style="background:var(--accent)"></i>Período maior</span>
            <span><i style="background:#5f8fb0"></i>Período menor</span>
            <span><i style="background:var(--s-exc)"></i>Coincide c/ alvorada/ocaso</span>
            <span><i style="background:#1b3a58"></i>Dia</span>
            <span><i style="background:#050d17;border:1px solid #2c5375"></i>Noite</span>
          </div>
          <div class="hour-detail" id="hourDetail">${hourDetail(d, sel)}</div>
        </div>
        <details class="panel hourly" id="hourly">
          <summary>Tabela hora a hora</summary>
          <div class="tbl-scroll">${hourTable(d, sel)}</div>
        </details>
      </div>
      <div class="side">
        <div class="panel">
          <h3>Porquê esta nota</h3>
          <div class="factors">
            ${factor('Melhor janela', d.parts.best, '40%')}
            ${factor('Fase da lua', d.parts.moon, '35%')}
            ${factor('Maré (coef.)', d.parts.amp, '25%')}
            ${factor('× Condições', d.parts.cond, '')}
          </div>
        </div>
        <div class="panel">
          <h3>Marés · ${m.spot.tide.ref}</h3>
          <table class="tides">${d.ext.map((e) => `<tr><td><span class="tag ${e.type}">${e.type === 'HW' ? 'Preia-mar' : 'Baixa-mar'}</span></td><td><b>${tm(e.time)}</b></td><td>${n1(e.h)} m</td></tr>`).join('')}
            <tr><td class="muted">Coeficiente</td><td><b>${d.co?.coef ?? '—'}</b></td><td class="muted">amplitude ${n1(d.co?.range)} m</td></tr></table>
        </div>
        <div class="panel">
          <h3>Períodos solunares</h3>
          <div class="periods">${d.periods.map((p) => `<div class="period ${p.kind} ${p.boost ? 'boost' : ''}"><span>${p.kind === 'major' ? 'Maior' : 'Menor'} · ${p.label}${p.boost ? ' 🌅' : ''}</span><b>${tm(p.start)}–${tm(p.end)}</b></div>`).join('') || '<span class="muted">—</span>'}</div>
        </div>
        <div class="panel">
          <h3>Sol e lua</h3>
          <div class="kv">
            <div><div class="k">Nascer do sol</div><div class="v">${tm(d.sunrise)}</div></div>
            <div><div class="k">Pôr do sol</div><div class="v">${tm(d.sunset)}</div></div>
            <div><div class="k">Nascer da lua</div><div class="v">${tm(d.a.moonrise)}</div></div>
            <div><div class="k">Ocaso da lua</div><div class="v">${tm(d.a.moonset)}</div></div>
            <div><div class="k">Fase</div><div class="v">${d.a.icon} ${d.a.name}</div></div>
            <div><div class="k">Iluminação</div><div class="v">${Math.round(d.a.illumination * 100)}% · ${n1(d.a.age)} dias</div></div>
          </div>
          <div class="periods" style="margin-top:10px">${phases.map((p) => `<div class="period"><span>${p.icon} ${p.name}</span><b>${fDT.format(p.time)}</b></div>`).join('')}</div>
        </div>
      </div>
    </div>`;
  $('#prev').onclick = () => selectDay(state.day - 1);
  $('#next').onclick = () => selectDay(state.day + 1);
  bindChart(d);
  $('#hourly').querySelectorAll('tr[data-t]').forEach((tr) => { tr.onclick = () => selectHour(d, +tr.dataset.t); });
}

function factor(name, v, w) {
  return `<div class="factor"><span>${name} <span class="muted">${w}</span></span><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div><span class="n">${Math.round(v * 100)}</span></div>`;
}

function hourDetail(d, t) {
  const x = d.hours.find((h) => h.t === t) || d.hours[0];
  if (!x) return '';
  const lab = label(x.score);
  const sp = d.periods.find((p) => x.t + 30 * MIN >= p.start && x.t + 30 * MIN <= p.end);
  return `<div class="hd-top ${lab.cls}"><b>${tm(x.t)}–${tm(x.t + H)}</b><span class="lbl"><b>${x.score}</b> · ${lab.txt}</span></div>
    <div class="factors" style="margin-bottom:10px">
      ${factor('Solunar', x.sol, '35%')}
      ${factor('Maré', x.td.f, '35%')}
      ${factor('Luz', x.li, '15%')}
      ${factor('Pressão', x.pr, '15%')}
      ${factor('× Condições', x.cond.f, '')}
    </div>
    <div class="kv">
      <div><div class="k">Maré</div><div class="v">${x.td.rising ? '↗ a encher' : '↘ a vazar'} ${n1(x.level)} m</div></div>
      <div><div class="k">Corrente</div><div class="v">${n0(Math.abs(x.td.rate) * 100)} cm/h</div></div>
      <div><div class="k">Vento</div><div class="v">${arrow(x.w.wind_direction_10m)} ${n0(x.w.wind_speed_10m)} km/h ${compass(x.w.wind_direction_10m)}</div></div>
      <div><div class="k">Rajadas</div><div class="v">${n0(x.w.wind_gusts_10m)} km/h</div></div>
      <div><div class="k">Ondas</div><div class="v">${n1(x.m.wave_height)} m · ${n0(x.m.wave_period)} s</div></div>
      <div><div class="k">Chuva</div><div class="v">${n0(x.w.precipitation_probability)}%</div></div>
      <div><div class="k">Pressão</div><div class="v">${n0(x.w.pressure_msl)} hPa ${x.dp3 == null ? '' : x.dp3 <= -0.5 ? '↘' : x.dp3 >= 0.5 ? '↗' : '→'}</div></div>
      <div><div class="k">Solunar</div><div class="v">${sp ? (sp.kind === 'major' ? 'Período maior' : 'Período menor') : 'Fora de período'}</div></div>
    </div>`;
}

function hourTable(d, sel) {
  return `<table class="htable"><thead><tr><th>Hora</th><th>Nota</th><th>Maré</th><th>Vento</th><th>Rajada</th><th>Ondas</th><th>Período</th><th>Chuva</th><th>Pressão</th><th>Tempo</th></tr></thead><tbody>
    ${d.hours.map((x) => { const l = label(x.score); const [ic] = wmo(x.w.weather_code); return `<tr data-t="${x.t}" class="${x.t === sel ? 'on' : ''}">
      <td>${tm(x.t)}</td><td class="${l.cls}"><span class="badge" style="font-size:.78rem">${x.score}</span></td>
      <td>${x.td.rising ? '↗' : '↘'} ${n1(x.level)} m</td>
      <td>${arrow(x.w.wind_direction_10m)} ${n0(x.w.wind_speed_10m)} ${compass(x.w.wind_direction_10m)}</td><td>${n0(x.w.wind_gusts_10m)}</td>
      <td>${n1(x.m.wave_height)} m</td><td>${n0(x.m.wave_period)} s</td><td>${n0(x.w.precipitation_probability)}%</td>
      <td>${n0(x.w.pressure_msl)}</td><td>${ic}</td></tr>`; }).join('')}
  </tbody></table>`;
}

// ---------- gráfico ----------
const CW = 720, L = 30, R = 8, T0 = 8, PT = 44, PB = 206, HS = 216, HE = 244, VH = 266;
function chartSvg(d, m) {
  const span = d.de - d.ds;
  const x = (t) => L + ((t - d.ds) / span) * (CW - L - R);
  const pts = m.tide.pts.filter(([t]) => t >= d.ds - 15 * MIN && t <= d.de + 15 * MIN);
  const maxH = Math.max(4, Math.ceil(Math.max(...pts.map((p) => p[1])) + 0.2));
  const y = (h) => PT + ((maxH - h) / maxH) * (PB - PT);
  const clipX = (t) => x(Math.max(d.ds, Math.min(d.de, t)));
  let s = `<svg class="chart" viewBox="0 0 ${CW} ${VH}" role="img" aria-label="Gráfico da maré e nota por hora">
    <defs><linearGradient id="tg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2a7fb8" stop-opacity=".75"/><stop offset="1" stop-color="#2a7fb8" stop-opacity=".08"/></linearGradient>
    <clipPath id="cp"><rect x="${L}" y="0" width="${CW - L - R}" height="${VH}"/></clipPath></defs>`;
  // noite (fundo escuro) e dia (realce claro)
  s += `<rect x="${L}" y="${T0}" width="${CW - L - R}" height="${PB - T0}" fill="#050d17"/>`;
  s += `<rect x="${x(d.sunrise)}" y="${T0}" width="${x(d.sunset) - x(d.sunrise)}" height="${PB - T0}" fill="#1b3a58"/>`;
  // grelha
  for (let h = 0; h <= maxH; h++) s += `<line x1="${L}" x2="${CW - R}" y1="${y(h)}" y2="${y(h)}" stroke="#2c5375" stroke-dasharray="2 4"/><text x="${L - 6}" y="${y(h) + 4}" text-anchor="end">${h}m</text>`;
  for (let k = 0; k <= 24; k += 3) { const t = d.ds + k * H; s += `<line x1="${x(t)}" x2="${x(t)}" y1="${T0}" y2="${PB}" stroke="#2c5375" stroke-opacity=".5"/><text x="${x(t)}" y="${VH - 4}" text-anchor="${k === 0 ? 'start' : k === 24 ? 'end' : 'middle'}">${String(k).padStart(2, '0')}h</text>`; }
  // solunar
  for (const p of d.periods) {
    const col = p.boost && p.kind === 'major' ? 'var(--s-exc)' : p.kind === 'major' ? 'var(--accent)' : '#5f8fb0';
    s += `<rect x="${clipX(p.start)}" y="${T0}" width="${Math.max(0, clipX(p.end) - clipX(p.start))}" height="14" rx="3" fill="${col}"><title>${p.label}: ${tm(p.start)}–${tm(p.end)}</title></rect>`;
    s += `<rect x="${clipX(p.start)}" y="${T0 + 14}" width="${Math.max(0, clipX(p.end) - clipX(p.start))}" height="${PB - T0 - 14}" fill="${col}" opacity=".12"/>`;
  }
  // curva
  const path = pts.map(([t, h], k) => `${k ? 'L' : 'M'}${x(t).toFixed(1)},${y(h).toFixed(1)}`).join('');
  s += `<g clip-path="url(#cp)"><path d="${path}L${x(pts.at(-1)[0])},${PB}L${x(pts[0][0])},${PB}Z" fill="url(#tg)"/><path d="${path}" fill="none" stroke="#5cc3ff" stroke-width="2.2"/></g>`;
  // extremos
  s += '<g class="ext">';
  for (const e of d.ext) {
    const ty = e.type === 'HW' ? y(e.h) - 9 : y(e.h) + 18;
    const ex = x(e.time), anc = ex < L + 40 ? 'start' : ex > CW - R - 40 ? 'end' : 'middle';
    s += `<circle cx="${ex}" cy="${y(e.h)}" r="4" fill="${e.type === 'HW' ? '#9fd8ff' : '#c9b8ff'}"/><text x="${ex}" y="${ty}" text-anchor="${anc}">${tm(e.time)} · ${n1(e.h)}m</text>`;
  }
  s += '</g>';
  // agora
  const now = Date.now();
  if (now >= d.ds && now < d.de) s += `<line x1="${x(now)}" x2="${x(now)}" y1="${T0}" y2="${HE}" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="4 3"/><text x="${x(now) - 4}" y="${T0 + 30}" text-anchor="end" style="fill:#ffd166">agora</text>`;
  // nota por hora
  const sel = state.hour ?? d.best[0]?.t;
  for (const h of d.hours) {
    const w = x(h.t + H) - x(h.t);
    s += `<rect class="hcell ${h.t === sel ? 'on' : ''}" data-t="${h.t}" x="${x(h.t) + 1}" y="${HS}" width="${w - 2}" height="${HE - HS}" rx="3" fill="var(--${label(h.score).cls})" fill-opacity="${0.35 + 0.65 * h.score / 100}"/>`;
  }
  s += `<line class="cross" x1="0" x2="0" y1="${T0}" y2="${PB}" stroke="#fff" stroke-opacity=".5" visibility="hidden"/>`;
  s += `<rect class="hit" x="${L}" y="${T0}" width="${CW - L - R}" height="${PB - T0}" fill="transparent"/></svg>`;
  return s;
}

function bindChart(d) {
  const svg = $('#detail .chart');
  if (!svg) return;
  const tip = $('#tip'), cross = svg.querySelector('.cross');
  // no telemóvel o gráfico desliza: centra na hora selecionada
  const wrap = svg.parentElement, on = svg.querySelector('.hcell.on');
  if (on && wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = (+on.getAttribute('x') / CW) * wrap.scrollWidth - wrap.clientWidth / 2;
  const toT = (ev) => {
    const r = svg.getBoundingClientRect();
    const vx = ((ev.clientX - r.left) / r.width) * CW;
    return d.ds + clamp((vx - L) / (CW - L - R)) * (d.de - d.ds);
  };
  const show = (ev) => {
    const t = toT(ev);
    const hr = d.hours.find((h) => t >= h.t && t < h.t + H);
    if (!hr) return;
    const r = svg.getBoundingClientRect();
    const vx = L + ((t - d.ds) / (d.de - d.ds)) * (CW - L - R);
    cross.setAttribute('x1', vx); cross.setAttribute('x2', vx); cross.setAttribute('visibility', 'visible');
    const lvl = state.model.tide.at(t);
    tip.innerHTML = `<b>${tm(t)}</b> · nota ${hr.score}<br>Maré ${n1(lvl)} m ${state.model.tide.rate(t) > 0 ? '↗' : '↘'}<br>Vento ${n0(hr.w.wind_speed_10m)} km/h ${compass(hr.w.wind_direction_10m)} · ondas ${n1(hr.m.wave_height)} m`;
    tip.hidden = false;
    const tx = Math.min(window.innerWidth - 250, ev.clientX + 12);
    tip.style.left = tx + 'px'; tip.style.top = (r.top + 10) + 'px';
  };
  const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
  const hit = svg.querySelector('.hit');
  hit.addEventListener('pointermove', show);
  hit.addEventListener('pointerleave', hide);
  hit.addEventListener('click', (ev) => { const t = toT(ev); const hr = d.hours.find((h) => t >= h.t && t < h.t + H); if (hr) selectHour(d, hr.t); });
  svg.querySelectorAll('.hcell').forEach((c) => c.addEventListener('click', () => selectHour(d, +c.dataset.t)));
}

function selectHour(d, t) {
  state.hour = t;
  $('#hourDetail').innerHTML = hourDetail(d, t);
  $('#detail').querySelectorAll('.hcell').forEach((c) => c.classList.toggle('on', +c.dataset.t === t));
  $('#hourly').querySelectorAll('tr[data-t]').forEach((tr) => tr.classList.toggle('on', +tr.dataset.t === t));
}

// ---------- controlos ----------
function initControls() {
  const sel = $('#spot');
  sel.innerHTML = SPOTS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('');
  sel.value = state.spot;
  sel.onchange = () => {
    state.spot = sel.value; store.set('spot', state.spot);
    state.mode = store.get('mode:' + state.spot, null) || spotObj().mode;
    state.day = null; state.hour = null;
    renderModes(); skeleton(); load();
  };
  renderModes();
  $('#sort').querySelectorAll('button').forEach((b) => {
    b.onclick = () => { state.sort = b.dataset.v; store.set('sort', state.sort); renderDays(state.model); };
  });
  $('#refresh').onclick = () => load(true);
}
function renderModes() {
  const seg = $('#mode');
  seg.innerHTML = Object.entries(MODES).map(([k, v]) => `<button role="radio" data-v="${k}" aria-checked="${k === state.mode}" title="${v.hint}">${v.label}</button>`).join('');
  seg.querySelectorAll('button').forEach((b) => {
    b.onclick = () => {
      state.mode = b.dataset.v; store.set('mode:' + state.spot, state.mode);
      state.day = null; state.hour = null;
      renderModes();
      const raw = store.get('raw:' + state.spot, null);
      if (raw) render(raw); else load();
    };
  });
}
function skeleton() {
  $('#hero').innerHTML = '<div class="skeleton" style="grid-column:1/-1"></div>';
  $('#days').innerHTML = Array.from({ length: 4 }, () => '<div class="skeleton"></div>').join('');
}

initControls();
skeleton();
load();
setInterval(() => { if (state.model) { renderNow(state.model); } }, 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
