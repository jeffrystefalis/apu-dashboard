(() => {
const $ = s => document.querySelector(s), MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const fmt = n => Math.round(n || 0).toLocaleString('en-MY'), pct = (v, d = 1) => ((v || 0) * 100).toFixed(d) + '%';
const money = v => 'RM ' + (v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : Math.round(v));
const lab = k => MON[+k.slice(5) - 1] + ' ' + k.slice(0, 4), div = (a, b) => b ? a / b : 0;
const shiftM = (k, n) => { let y = +k.slice(0, 4), m = +k.slice(5) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + String(m + 1).padStart(2, '0'); };
const sum = (a, f) => a.reduce((s, r) => s + r[f], 0), nk = s => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const pick = (r, ...ks) => { for (const k of ks) if (r[k] !== undefined && r[k] !== '') return r[k]; };
// Safe month parser -> "YYYY-MM" or null
function parseMonth(v) {
  const ok = (y, m) => (y > 1990 && y < 2100 && m >= 1 && m <= 12) ? y + '-' + String(m).padStart(2, '0') : null;
  if (v instanceof Date) { if (isNaN(v)) return null; const d = new Date(v.getTime() + 12 * 36e5); return ok(d.getFullYear(), d.getMonth() + 1); }
  if (typeof v === 'number') { if (v < 20000 || v > 80000) return null; const d = new Date(Math.round((v - 25569) * 864e5)); return ok(d.getUTCFullYear(), d.getUTCMonth() + 1); }
  const s = String(v ?? '').trim(); let m;
  if ((m = s.match(/^(\d{4})[-\/.](\d{1,2})/))) return ok(+m[1], +m[2]);
  if ((m = s.match(/^(\d{1,2})[-\/.](\d{4})$/))) return ok(+m[2], +m[1]);
  if ((m = s.match(/^\d{1,2}[-\/.](\d{1,2})[-\/.](\d{4})/))) return ok(+m[2], +m[1]);
  if ((m = s.match(/^([A-Za-z]{3})[a-z]*[\s\-,]+(\d{4})$/))) return ok(+m[2], MON.findIndex(x => x.toLowerCase() === m[1].toLowerCase()) + 1);
  return null;
}
let skipped = 0;
const NORM = {
  enrol: r => { const m = parseMonth(pick(r, 'month', 'intakedate', 'date', 'intakemonth')); if (!m) return skipped++, null;
    const en = num(r.enrolled), loc = num(r.local), intl = pick(r, 'international') !== undefined ? num(r.international) : en - loc;
    return { m, faculty: String(r.faculty || 'Unspecified'), program: String(r.program), level: String(r.level || 'Unspecified'), delivery: String(r.delivery || 'On-Campus'),
      apps: num(r.applications), offers: num(r.offers), enrolled: en, target: num(r.target), local: loc, intl,
      revenue: pick(r, 'revenue') !== undefined ? num(r.revenue) : loc * num(r.localfee) + intl * num(r.intlfee) }; },
  sales: r => { const m = parseMonth(pick(r, 'month', 'date')); if (!m) return skipped++, null; const e = num(r.enrolments ?? r.enrollments);
    return { m, rep: String(r.rep), team: String(r.team || 'Unassigned'), leads: num(r.leads), apps: num(r.applications), enrol: e, target: num(r.target),
      revenue: pick(r, 'revenue') !== undefined ? num(r.revenue) : e * num(r.avgrevenue) }; },
  mkt: r => { const m = parseMonth(pick(r, 'month', 'date')); if (!m) return skipped++, null;
    return { m, channel: String(r.channel), type: String(r.type || ''), spend: num(r.spend), leads: num(r.leads), apps: num(r.applications), enrol: num(r.enrolments ?? r.enrollments), revenue: num(r.revenue) }; }
};
const norm = (rows, f) => rows.map(r => f(Object.fromEntries(Object.entries(r).map(([k, v]) => [nk(k), v])))).filter(Boolean);
const demo = () => { skipped = 0; return { enrol: norm(DEMO_DATA.enrolment, NORM.enrol), sales: norm(DEMO_DATA.sales, NORM.sales), mkt: norm(DEMO_DATA.marketing, NORM.mkt) }; };
let D = demo(); const F0 = { faculty: '', level: '', delivery: '', team: '', channel: '' }; let F = { from: '', to: '', ...F0 };
const bounds = () => { const a = [...D.enrol, ...D.sales, ...D.mkt].map(r => r.m).sort(); return [a[0], a[a.length - 1]]; };
function preset(p) { const [lo, hi] = bounds(); F.to = hi; F.from = p === 'all' ? lo : p === 'year' ? hi.slice(0, 4) + '-01' : shiftM(hi, -11); if (F.from < lo) F.from = lo;
  document.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('on', b.dataset.p === p)); }
function fillSelects() {
  const opts = { faculty: D.enrol.map(r => r.faculty), level: D.enrol.map(r => r.level), delivery: D.enrol.map(r => r.delivery), team: D.sales.map(r => r.team), channel: D.mkt.map(r => r.channel) };
  const order = ['Pre-U', 'Foundation', 'Certificate', 'Diploma', 'Degree', "Master's", 'Doctorate', 'Professional'];
  for (const k in opts) { const u = [...new Set(opts[k])]; u.sort(k === 'level' ? (a, b) => order.indexOf(a) - order.indexOf(b) : undefined);
    if (!u.includes(F[k])) F[k] = ''; $('#' + k).innerHTML = '<option value="">All</option>' + u.map(x => `<option ${x === F[k] ? 'selected' : ''}>${x}</option>`).join(''); }
}
const CH = {}, TIP = { callbacks: { label: c => `${c.dataset.label || c.label}: ${fmt(c.parsed.y ?? c.parsed.x)}` } };
const chart = (id, cfg) => { CH[id]?.destroy(); cfg.options = { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, ...cfg.options }; CH[id] = new Chart($('#' + id), cfg); };
const group = (arr, kf) => { const m = new Map(); arr.forEach(r => { const k = kf(r); (m.get(k) || m.set(k, []).get(k)).push(r); }); return m; };
const SORT = {};
function table(id, cols, rows, def) {
  const s = SORT[id] ||= { k: def, d: -1 }; rows = [...rows].sort((a, b) => (a[s.k] > b[s.k] ? 1 : a[s.k] < b[s.k] ? -1 : 0) * s.d);
  $('#' + id).innerHTML = `<table><thead><tr>${cols.map(c => `<th class="${c.t ? 't' : ''}" data-k="${c.k}">${c.l}${s.k === c.k ? (s.d < 0 ? ' ▼' : ' ▲') : ''}</th>`).join('')}</tr></thead><tbody>` +
    rows.map(r => `<tr>${cols.map(c => `<td class="${c.t ? 't' : ''} ${c.cls ? c.cls(r) : ''}">${c.f ? c.f(r[c.k], r) : r[c.k]}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
  $('#' + id).querySelectorAll('th').forEach(th => th.onclick = () => { const k = th.dataset.k; s.d = s.k === k ? -s.d : -1; s.k = k; render(); });
}
const achCls = r => r.ach >= 1 ? 'g' : r.ach >= .9 ? 'a' : 'r';
function agg(E, M) { const enr = sum(E, 'enrolled'); return { enr, rev: sum(E, 'revenue'), ach: div(enr, sum(E, 'target')), conv: div(enr, sum(E, 'apps')), spend: sum(M, 'spend'), roas: div(sum(M, 'revenue'), sum(M, 'spend')) }; }
function render() {
  if (F.from > F.to) [F.from, F.to] = [F.to, F.from];
  $('#from').value = F.from; $('#to').value = F.to; for (const k in F0) $('#' + k).value = F[k];
  const R = (a, from, to) => a.filter(r => r.m >= from && r.m <= to);
  const fE = (a, f, t) => R(a, f, t).filter(r => (!F.faculty || r.faculty === F.faculty) && (!F.level || r.level === F.level) && (!F.delivery || r.delivery === F.delivery));
  const fS = (a, f, t) => R(a, f, t).filter(r => !F.team || r.team === F.team), fM = (a, f, t) => R(a, f, t).filter(r => !F.channel || r.channel === F.channel);
  const pf = shiftM(F.from, -12), pt = shiftM(F.to, -12);
  const E = fE(D.enrol, F.from, F.to), S = fS(D.sales, F.from, F.to), M = fM(D.mkt, F.from, F.to), cur = agg(E, M), prev = agg(fE(D.enrol, pf, pt), fM(D.mkt, pf, pt));
  $('#notice').textContent = (!E.length && !S.length && !M.length) ? 'No data matches the current filters – widen the date range or clear filters.' : '';
  const ser = (rows, f) => [...group(rows, r => r.m)].sort().map(([k, v]) => [k, f(v)]);
  const KP = [['Students Enrolled', 'enr', fmt, 'e', v => sum(v, 'enrolled')], ['Tuition Revenue', 'rev', money, 'e', v => sum(v, 'revenue')],
    ['Target Achievement', 'ach', pct, 'e', v => div(sum(v, 'enrolled'), sum(v, 'target')), 1], ['Application → Enrol', 'conv', pct, 'e', v => div(sum(v, 'enrolled'), sum(v, 'apps')), 1],
    ['Marketing Spend', 'spend', money, 'm', v => sum(v, 'spend'), 0, 1], ['Marketing ROAS', 'roas', v => v.toFixed(1) + 'x', 'm', v => div(sum(v, 'revenue'), sum(v, 'spend')), 0, 0]];
  $('#kpis').innerHTML = KP.map((k, i) => { const d = k[5] ? (cur[k[1]] - prev[k[1]]) * 100 : (prev[k[1]] ? (cur[k[1]] / prev[k[1]] - 1) * 100 : null), good = k[6] === 1 ? d < 0 : d >= 0;
    return `<div class="kpi"><div class="l">${k[0]}</div><div class="v">${k[2](cur[k[1]])}</div><div class="${d === null ? '' : good ? 'up' : 'dn'}">${d === null ? 'YoY n/a' : (d >= 0 ? '▲ ' : '▼ ') + Math.abs(d).toFixed(1) + (k[5] ? ' pp' : '%') + ' YoY'}</div><canvas id="sp${i}"></canvas></div>`; }).join('');
  KP.forEach((k, i) => { const s = ser(k[3] === 'e' ? E : M, k[4]); chart('sp' + i, { type: 'line', data: { labels: s.map(x => lab(x[0])), datasets: [{ label: k[0], data: s.map(x => x[1]), borderColor: '#2f6fed', borderWidth: 2, pointRadius: 0, pointHoverRadius: 4, tension: .3 }] },
    options: { scales: { x: { display: false }, y: { display: false } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${k[0]}: ${k[2](c.parsed.y)}` } } } } }); });
  const gi = [...group(E, r => r.m)].sort();
  chart('cIntake', { type: 'bar', data: { labels: gi.map(x => lab(x[0])), datasets: [{ label: 'Enrolled', data: gi.map(x => sum(x[1], 'enrolled')), backgroundColor: '#2f6fed' }, { label: 'Target', data: gi.map(x => sum(x[1], 'target')), backgroundColor: '#c9d6f3' }] }, options: { plugins: { tooltip: TIP } } });
  const fa = [sum(E, 'apps'), sum(E, 'offers'), sum(E, 'enrolled')];
  chart('cFunnel', { type: 'bar', data: { labels: ['Applications', 'Offers', 'Enrolled'], datasets: [{ label: 'Students', data: fa, backgroundColor: ['#8fb0f5', '#4f86ee', '#1f3a5f'] }] },
    options: { indexAxis: 'y', plugins: { legend: { display: false }, tooltip: { callbacks: { label: c => `${fmt(c.parsed.x)} (${pct(div(c.parsed.x, fa[0]))} of applications)` } } } } });
  const prog = [...group(E, r => r.program)].map(([p, v]) => ({ program: p, level: v[0].level, apps: sum(v, 'apps'), enrolled: sum(v, 'enrolled'), target: sum(v, 'target'), ach: div(sum(v, 'enrolled'), sum(v, 'target')), revenue: sum(v, 'revenue') }));
  table('tProg', [{ k: 'program', l: 'Program', t: 1 }, { k: 'level', l: 'Level', t: 1 }, { k: 'apps', l: 'Applications', f: fmt }, { k: 'enrolled', l: 'Enrolled', f: fmt }, { k: 'target', l: 'Target', f: fmt }, { k: 'ach', l: 'Achievement', f: v => pct(v), cls: achCls }, { k: 'revenue', l: 'Revenue', f: money }], prog, 'enrolled');
  const gm = [...group(S, r => r.m)].sort();
  const monthlySales = gm.map(([month, rows]) => ({ month, enrol: sum(rows, 'enrol'), target: sum(rows, 'target') }));
  chart('cMonthly', { data: { labels: monthlySales.map(r => lab(r.month)), datasets: [
    { type: 'bar', label: 'Enrolments', data: monthlySales.map(r => r.enrol), backgroundColor: '#2f6fed', order: 2, xAxisID: 'x', yAxisID: 'y' },
    { type: 'line', label: 'Target', data: monthlySales.map(r => r.target), borderColor: '#e08a1e', backgroundColor: '#e08a1e', borderWidth: 3, pointRadius: 3, pointHoverRadius: 5, tension: .25, order: 1, xAxisID: 'x', yAxisID: 'y' }
  ] }, options: { plugins: { tooltip: TIP, legend: { labels: { sort: (a, b) => a.datasetIndex - b.datasetIndex } } } } });
  const gt = [...group(fS(D.sales, F.from, F.to).length || !F.team ? R(D.sales, F.from, F.to) : [], r => r.team)].sort().map(([t, v]) => ({ t, e: sum(v, 'enrol'), tg: sum(v, 'target') }));
  chart('cTeam', { type: 'bar', data: { labels: gt.map(x => x.t), datasets: [{ label: 'Enrolments', data: gt.map(x => x.e), backgroundColor: gt.map(x => !F.team || x.t === F.team ? '#2f6fed' : '#c9d6f3') }, { label: 'Target', data: gt.map(x => x.tg), backgroundColor: '#e7ebf5' }] },
    options: { plugins: { tooltip: { callbacks: { label: c => `${c.dataset.label}: ${fmt(c.parsed.y)}`, afterBody: it => 'Achievement: ' + pct(div(gt[it[0].dataIndex].e, gt[it[0].dataIndex].tg)) } } },
      onClick: (_, el) => { if (el.length) { const t = gt[el[0].index].t; F.team = F.team === t ? '' : t; render(); } } } });
  const reps = [...group(S, r => r.rep)].map(([r, v]) => ({ rep: r, team: v[0].team, enrol: sum(v, 'enrol'), target: sum(v, 'target'), ach: div(sum(v, 'enrol'), sum(v, 'target')), conv: div(sum(v, 'enrol'), sum(v, 'leads')), revenue: sum(v, 'revenue') }));
  table('tRep', [{ k: 'rep', l: 'Rep', t: 1 }, { k: 'team', l: 'Team', t: 1 }, { k: 'enrol', l: 'Enrolments', f: fmt }, { k: 'ach', l: 'Achievement', f: v => pct(v), cls: achCls }, { k: 'conv', l: 'Lead→Enrol', f: v => pct(v, 2) }, { k: 'revenue', l: 'Revenue', f: money }], reps, 'enrol');
  const chans = [...group(M, r => r.channel)].map(([c, v]) => { const sp = sum(v, 'spend'), l = sum(v, 'leads'), e = sum(v, 'enrol'); return { channel: c, spend: sp, leads: l, enrol: e, cpl: div(sp, l), cac: div(sp, e), roas: div(sum(v, 'revenue'), sp), conv: div(e, l) }; });
  table('tChan', [{ k: 'channel', l: 'Channel', t: 1 }, { k: 'spend', l: 'Spend', f: money }, { k: 'leads', l: 'Leads', f: fmt }, { k: 'enrol', l: 'Enrol.', f: fmt }, { k: 'cpl', l: 'CPL', f: v => 'RM ' + v.toFixed(0) }, { k: 'cac', l: 'CAC', f: v => 'RM ' + fmt(v) }, { k: 'roas', l: 'ROAS', f: v => v.toFixed(1) + 'x', cls: r => r.roas >= 20 ? 'g' : r.roas >= 8 ? 'a' : 'r' }, { k: 'conv', l: 'Lead→Enrol', f: v => pct(v, 2) }], chans, 'roas');
}
// ---------- Upload ----------
async function load(files) {
  skipped = 0; const got = []; let next = { ...D };
  for (const f of files) try {
    const wb = XLSX.read(await f.arrayBuffer(), { type: 'array', cellDates: true });
    for (const n of wb.SheetNames) { const rows = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: '', raw: true }); if (!rows.length) continue;
      const h = new Set(Object.keys(rows[0]).map(nk)), t = h.has('program') && h.has('enrolled') ? 'enrol' : h.has('rep') ? 'sales' : h.has('channel') && h.has('spend') ? 'mkt' : null;
      if (t) { next[t] = norm(rows, NORM[t]); got.push(`${next[t].length} ${t} rows`); } }
  } catch (e) { $('#status').textContent = 'Could not read ' + f.name + ': ' + e.message; return; }
  if (!got.length) { $('#status').textContent = 'No recognisable Enrolment / Sales / Marketing columns found – download the template to see the expected headers.'; return; }
  D = next; $('#src').textContent = 'Your data: ' + files[0].name + (files.length > 1 ? ` +${files.length - 1}` : ''); $('#status').textContent = `Loaded ${got.join(', ')} (in your browser only)${skipped ? `; ${skipped} rows skipped – unreadable month` : ''}.`;
  fillSelects(); preset('all'); render();
}
$('#drop').onclick = () => $('#file').click(); $('#file').onchange = e => { load([...e.target.files]); e.target.value = ''; };
['dragover', 'dragenter'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); $('#drop').classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => document.addEventListener(ev, e => { e.preventDefault(); $('#drop').classList.remove('over'); if (ev === 'drop' && e.dataTransfer.files.length) load([...e.dataTransfer.files]); }));
$('#reset').onclick = () => { D = demo(); F = { from: '', to: '', ...F0 }; $('#src').textContent = 'Demo data'; $('#status').textContent = ''; fillSelects(); preset('12'); render(); };
$('#clear').onclick = () => { Object.assign(F, F0); const p = document.querySelector('[data-p].on')?.dataset.p; if (p) preset(p); render(); };
for (const k in F0) $('#' + k).onchange = e => { F[k] = e.target.value; render(); };
['from', 'to'].forEach(k => $('#' + k).onchange = e => { if (e.target.value) { F[k] = e.target.value; document.querySelectorAll('[data-p]').forEach(b => b.classList.remove('on')); render(); } });
document.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { preset(b.dataset.p); render(); });
fillSelects(); preset('12'); render();
})();
