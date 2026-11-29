// Verificação das previsões nos últimos 30 dias (corre na construção do site).
// Para cada pesqueiro de amostra compara o que o modelo previu 1, 3 e 5 dias antes com
// o que o mesmo modelo registou no próprio dia (análise, o melhor estado conhecido).
// Também mede "repetir hoje" (persistência), a referência que qualquer previsão tem de bater.
// Fonte: Open-Meteo Previous Runs API (modelo "best match" para Portugal).
const H = 3600e3;
export const SAMPLE = ['viana-do-castelo', 'matosinhos', 'figueira-da-foz', 'nazare', 'peniche', 'cascais', 'sesimbra', 'setubal', 'sines', 'sagres', 'portimao', 'faro'];
export const LEADS = [1, 3, 5];

async function get(url) {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
      if (r.status === 429) await new Promise((res) => setTimeout(res, 30000));
    } catch { /* rede */ }
    await new Promise((res) => setTimeout(res, 2000));
  }
  throw new Error('sem resposta: ' + url.slice(0, 80));
}

const prevVars = (v) => [v, ...LEADS.map((l) => `${v}_previous_day${l}`)].join(',');

export async function verify(spots) {
  const acc = {
    wind: LEADS.map(() => ({ err: [], pers: [], hit: 0, miss: 0, fa: 0 })),
    waves: LEADS.map(() => ({ err: [], pers: [] })),
    rain: LEADS.map(() => ({ ok: 0, n: 0, persOk: 0 })),
  };
  const now = Date.now();
  let used = 0;
  for (const s of spots) {
    try {
      const w = await get(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${s.lat}&longitude=${s.lng}&hourly=${prevVars('wind_speed_10m')},${prevVars('precipitation')}&past_days=31&forecast_days=1&timezone=GMT&timeformat=unixtime`);
      const m = await get(`https://marine-api.open-meteo.com/v1/marine?latitude=${s.lat}&longitude=${s.lng}&hourly=${prevVars('wave_height')}&past_days=31&forecast_days=1&timezone=GMT&timeformat=unixtime`);
      const T = w.hourly.time.map((t) => t * 1000);
      const okT = T.map((t) => t < now - 2 * H && t > now - 30 * 24 * H);
      LEADS.forEach((L, li) => {
        const lag = L * 24;
        // vento (km/h)
        const tr = w.hourly.wind_speed_10m, fc = w.hourly[`wind_speed_10m_previous_day${L}`];
        T.forEach((_, i) => {
          if (!okT[i] || tr[i] == null || fc[i] == null) return;
          const a = acc.wind[li];
          a.err.push(Math.abs(fc[i] - tr[i]));
          if (i >= lag && tr[i - lag] != null) a.pers.push(Math.abs(tr[i - lag] - tr[i]));
          const obs = tr[i] > 25, pr = fc[i] > 25;
          if (obs && pr) a.hit++; else if (obs) a.miss++; else if (pr) a.fa++;
        });
        // ondas (m)
        const MT = m.hourly.time.map((t) => t * 1000);
        const wt = m.hourly.wave_height, wf = m.hourly[`wave_height_previous_day${L}`];
        MT.forEach((t, i) => {
          if (t >= now - 2 * H || t <= now - 30 * 24 * H || wt[i] == null || wf?.[i] == null) return;
          acc.waves[li].err.push(Math.abs(wf[i] - wt[i]));
          if (i >= lag && wt[i - lag] != null) acc.waves[li].pers.push(Math.abs(wt[i - lag] - wt[i]));
        });
        // chuva: dia com >= 1 mm
        const pt = w.hourly.precipitation, pf = w.hourly[`precipitation_previous_day${L}`];
        const days = new Map();
        T.forEach((t, i) => {
          if (!okT[i]) return;
          const k = Math.floor(t / (24 * H));
          const d = days.get(k) || { o: 0, f: 0, n: 0 };
          d.o += pt[i] ?? 0; d.f += pf[i] ?? 0; d.n++; days.set(k, d);
        });
        for (const [k, d] of days) {
          if (d.n < 24) continue;
          const prev = days.get(k - L);
          acc.rain[li].n++;
          if ((d.f >= 1) === (d.o >= 1)) acc.rain[li].ok++;
          if (prev && prev.n >= 24 && (prev.o >= 1) === (d.o >= 1)) acc.rain[li].persOk++;
        }
      });
      used++;
    } catch (e) { console.warn('! verificação', s.id, e.message); }
  }
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const within = (a, t) => (a.length ? a.filter((x) => x <= t).length / a.length : null);
  return {
    spots: used, days: 30, at: now,
    leads: LEADS.map((L, li) => {
      const w = acc.wind[li], v = acc.waves[li], r = acc.rain[li];
      return {
        lead: L,
        wind: { mae: mean(w.err), within5: within(w.err, 5), persMae: mean(w.pers), persWithin5: within(w.pers, 5), pod: w.hit + w.miss ? w.hit / (w.hit + w.miss) : null, far: w.hit + w.fa ? w.fa / (w.hit + w.fa) : null, events: w.hit + w.miss, n: w.err.length },
        waves: { mae: mean(v.err), within03: within(v.err, 0.3), persMae: mean(v.pers), persWithin03: within(v.pers, 0.3), n: v.err.length },
        rain: { acc: r.n ? r.ok / r.n : null, persAcc: r.n ? r.persOk / r.n : null, n: r.n },
      };
    }),
  };
}
