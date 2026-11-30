'use strict';
/* Circular Network Explorer - D3 v7. Data release: 2025 archive (Assignment-3-Dataset). All dates UTC, all geography fictional.
   Data is loaded once from web/data/ (built by scripts/05_build_data.py from the CSVs) and every view is recomputed from the raw rows on each interaction. */
const C = {human:'#257de0', service:'#f47230', trip:'#00b894', ship:'#ee7fac', mention:'#6a4ce2', bad:'#ec4647', text:'#191919', text2:'#666', grid:'#e6e6e6'};
const fmt = d3.format(','), f1 = d3.format(',.1f'), f2 = d3.format(',.2f');
const dayStr = d => new Date(Date.UTC(2025, 0, 1 + d)).toISOString().slice(0, 10);
const strDay = s => Math.round((Date.parse(s + 'T00:00:00Z') - Date.UTC(2025, 0, 1)) / 864e5);
const $ = id => document.getElementById(id);
const perf = window.__perf = {};
const tip = $('tip');
function showTip(ev, rows, title) {
  tip.textContent = '';
  if (title) { const b = document.createElement('b'); b.textContent = title; tip.appendChild(b); }
  rows.forEach(r => { const d = document.createElement('div');
    if (r.color) { const k = document.createElement('span'); k.className = 'k'; k.style.background = r.color; d.appendChild(k); }
    const v = document.createElement('b'); v.textContent = r.v; d.appendChild(v); d.appendChild(document.createTextNode(' ' + r.l)); tip.appendChild(d); });
  tip.style.opacity = 1; const x = Math.min(ev.clientX + 14, innerWidth - 310), y = Math.min(ev.clientY + 14, innerHeight - tip.offsetHeight - 8);
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}
const hideTip = () => { tip.style.opacity = 0; };
function mk(tag, props, kids) { const e = document.createElement(tag); if (props) Object.assign(e, props); (kids || []).forEach(k => e.appendChild(typeof k === 'string' ? document.createTextNode(k) : k)); return e; }

async function main() {
  const t0 = performance.now(), J = u => fetch(u).then(r => r.json());
  const [meta, people, trips, ships, events, mems, texts, buf] = await Promise.all([J('data/meta.json'), J('data/people.json'), J('data/trips.json'), J('data/shipments.json'), J('data/events.json'), J('data/memberships.json'), J('data/texts.json'), fetch('data/messages.bin').then(r => r.arrayBuffer())]);
  perf.fetchMs = Math.round(performance.now() - t0);
  const n = meta.n;
  const T = new Uint32Array(buf, 0, n), SN = new Uint16Array(buf, 4 * n, n), RC = new Uint16Array(buf, 6 * n, n), TX = new Uint16Array(buf, 8 * n, n), K = new Uint8Array(buf, 10 * n, n), X = new Int8Array(buf, 11 * n, n);
  const L = meta.locations, orgs = meta.orgs, TOP = meta.topics, NP = people.id.length;
  const orgIdx = Object.fromEntries(orgs.map((o, i) => [o.id, i])), parent = orgs.map(o => o.parent == null ? -1 : orgIdx[o.parent]);
  const LC = L.map(l => meta.countries.findIndex(c => c.id === l.country)); // location -> country index
  const PC = new Uint8Array(NP); for (let i = 0; i < NP; i++) PC[i] = LC[people.home[i]];
  const SV = new Uint8Array(n), SU = new Uint8Array(n), RU = new Uint8Array(n), DAY = new Uint16Array(n);
  for (let i = 0; i < n; i++) { SV[i] = people.role[SN[i]] === 4 ? 1 : 0; SU[i] = people.unit[SN[i]]; RU[i] = people.unit[RC[i]]; DAY[i] = (T[i] / 86400) | 0; }
  const textsLower = texts.map(t => t.toLowerCase());
  const ND = meta.days, FULL = [0, ND - 1];
  // ---------- state ----------
  const S = { ranges: { A: [0, ND - 1], B: null }, active: 'A', acct: { human: true, service: true }, topics: new Set([0, 1, 2, 3]), org: -1, country: -1,
    city: -1, cityDir: 'into', edge: null, level: 'institute', offd: false, mode: 'trips', tdate: 'arrive', sdate: 'receipt', sm: 'units', grp: 'city', flow: null, tab: 'messages', search: '', page: 0, mpage: 0, event: -1, expanded: new Set(['ROOT', 'K01', 'K02', 'K03', 'K04']) };
  const rng = () => S.ranges[S.active];
  const isInBranch = new Uint8Array(orgs.length);
  const mask = new Uint8Array(n);
  let dailyH = new Float32Array(ND), dailyS = new Float32Array(ND);
  let groups = [], gOf = new Int16Array(orgs.length);
  const ctryName = i => meta.countries[i].name;

  // ---------- derived scope ----------
  function setBranch() {
    isInBranch.fill(0);
    for (let o = 0; o < orgs.length; o++) { let a = o; while (a >= 0 && a !== S.org) a = parent[a]; isInBranch[o] = (S.org >= 0 && a === S.org) ? 1 : 0; }
  }
  function setGroups() {
    groups = []; orgs.forEach((o, i) => { if (o.level === S.level) groups.push(i); });
    gOf.fill(-1);
    orgs.forEach((o, u) => { if (o.level !== 'unit') return; if (S.level === 'unit') gOf[u] = groups.indexOf(u); else gOf[u] = groups.indexOf(parent[u]); });
  }
  function computeMask() {
    const topicOK = new Uint8Array(4); S.topics.forEach(i => topicOK[i] = 1);
    const org = S.org >= 0, cc = S.country, ah = S.acct.human, as = S.acct.service;
    dailyH.fill(0); dailyS.fill(0);
    for (let i = 0; i < n; i++) {
      let ok = (SV[i] ? as : ah) && topicOK[K[i]] === 1;
      if (ok && org) ok = isInBranch[SU[i]] === 1 || isInBranch[RU[i]] === 1;
      if (ok && cc >= 0) ok = PC[SN[i]] === cc || PC[RC[i]] === cc;
      mask[i] = ok ? 1 : 0;
      if (ok) { if (SV[i]) dailyS[DAY[i]]++; else dailyH[DAY[i]]++; }
    }
  }
  // ---------- movement filters ----------
  const tripUnit = k => people.unit[trips.person[k]];
  function passTrip(k, a, b, noCity) {
    const d = trips[S.tdate === 'arrive' ? 'arrive' : 'depart'][k]; if (d < a || d > b) return false;
    const o = trips.origin_id[k], dd = trips.destination_id[k];
    if (S.org >= 0 && !isInBranch[tripUnit(k)]) return false;
    if (S.country >= 0 && LC[o] !== S.country && LC[dd] !== S.country) return false;
    if (!noCity && S.city >= 0) { if (S.cityDir === 'into' ? dd !== S.city : S.cityDir === 'from' ? o !== S.city : (o !== S.city && dd !== S.city)) return false; }
    return true;
  }
  function passShip(k, a, b, noCity) {
    const d = ships[S.sdate === 'receipt' ? 'receipt' : 'dispatch'][k]; if (d < a || d > b) return false;
    const o = ships.origin_id[k], dd = ships.destination_id[k];
    if (S.country >= 0 && LC[o] !== S.country && LC[dd] !== S.country) return false;
    if (!noCity && S.city >= 0) { if (S.cityDir === 'into' ? dd !== S.city : S.cityDir === 'from' ? o !== S.city : (o !== S.city && dd !== S.city)) return false; }
    return true;
  }
  const nodeOf = li => S.grp === 'city' ? li : LC[li];
  const nodes = () => S.grp === 'city' ? L.map((l, i) => ({ id: i, name: l.name, lon: l.lon, lat: l.lat, hub: l.tier === 'hub', country: LC[i] }))
    : meta.countries.map((c, i) => { const ls = L.filter((l, j) => LC[j] === i); return { id: i, name: c.name, lon: d3.mean(ls, l => l.lon), lat: d3.mean(ls, l => l.lat), hub: true, country: i }; });

  // ---------- metrics (also used by compare table) ----------
  function metrics(a, b) {
    const m = { days: b - a + 1, hum: 0, svc: 0, cityMent: 0, edge: 0, trips: 0, shipC: 0, shipU: 0, humNoCity: 0 };
    for (let i = 0; i < n; i++) { if (!mask[i]) continue; const d = DAY[i]; if (d < a || d > b) continue;
      if (SV[i]) m.svc++; else m.hum++;
      if (S.city >= 0 && X[i] === S.city) { if (!SV[i]) m.cityMent++; }
      if (S.edge && gOf[SU[i]] === S.edge.s && gOf[RU[i]] === S.edge.r && (S.city < 0 || X[i] === S.city)) m.edge++; }
    for (let k = 0; k < trips.person.length; k++) if (passTrip(k, a, b)) m.trips++;
    for (let k = 0; k < ships.qty.length; k++) if (passShip(k, a, b)) { m.shipC++; m.shipU += ships.qty[k]; }
    return m;
  }

  // ======================= TIMELINE =======================
  const tl = d3.select('#timeline'), TLW = 1000, TLH = 205, M = { l: 46, r: 12, t: 8, b: 58 };
  tl.attr('viewBox', `0 0 ${TLW} ${TLH}`);
  const x = d3.scaleUtc().domain([Date.UTC(2025, 0, 1), Date.UTC(2026, 0, 1)]).range([M.l, TLW - M.r]);
  const dayX = d => x(Date.UTC(2025, 0, 1 + d)), xDay = px => Math.round((x.invert(px) - Date.UTC(2025, 0, 1)) / 864e5);
  const y = d3.scaleLinear().range([TLH - M.b, M.t]);
  const gGrid = tl.append('g').attr('class', 'axis'), gX = tl.append('g').attr('class', 'axis').attr('transform', `translate(0,${TLH - M.b})`), gY = tl.append('g').attr('class', 'axis').attr('transform', `translate(${M.l},0)`);
  const gPer = tl.append('g'), gAreas = tl.append('g'), gEv = tl.append('g'), gBrush = tl.append('g'), gCross = tl.append('g').style('pointer-events', 'none');
  const areaS = gAreas.append('path').attr('fill', C.service).attr('opacity', .95), areaH = gAreas.append('path').attr('fill', C.human).attr('opacity', .95);
    const cross = gCross.append('line').attr('y1', M.t).attr('y2', TLH - M.b).attr('stroke', C.text).attr('stroke-width', 1).attr('opacity', 0);
  let silent = false;
  const brush = d3.brushX().extent([[M.l, M.t], [TLW - M.r, TLH - M.b]]).on('end', ev => {
    if (silent || !ev.sourceEvent) return;
    if (!ev.selection) { S.ranges[S.active] = [0, ND - 1]; update(); return; }
    const a = Math.max(0, xDay(ev.selection[0])), b = Math.min(ND - 1, Math.max(a, xDay(ev.selection[1]) - 1));
    S.ranges[S.active] = [a, b]; update();
  });
  gBrush.call(brush);
  tl.on('pointermove', ev => { const [px] = d3.pointer(ev, tl.node()); const d = Math.max(0, Math.min(ND - 1, xDay(px))); cross.attr('x1', dayX(d) + 1).attr('x2', dayX(d) + 1).attr('opacity', .6);
    showTip(ev, [{ l: 'human messages', v: fmt(dailyH[d]), color: C.human }, { l: 'service-account messages', v: fmt(dailyS[d]), color: C.service }], dayStr(d) + ' (UTC)'); })
    .on('pointerleave', () => { cross.attr('opacity', 0); hideTip(); });
  const symbols = { clinic: d3.symbolCircle, training: d3.symbolTriangle, review: d3.symbolSquare, 'open-day': d3.symbolDiamond };
  function renderTimeline() {
    const mx = d3.max(d3.range(ND), d => dailyH[d] + dailyS[d]) || 1; y.domain([0, mx * 1.05]).nice();
    gY.call(d3.axisLeft(y).ticks(5).tickSize(-(TLW - M.l - M.r)).tickFormat(d3.format('~s'))); gY.select('.domain').remove(); gY.selectAll('line').attr('stroke', C.grid);
    gX.call(d3.axisBottom(x).ticks(d3.utcMonth.every(1)).tickFormat(d3.utcFormat('%b')));
    const days = d3.range(ND); const a0 = d3.area().x(d => dayX(d)).x1(d => dayX(d + 1)).curve(d3.curveStepAfter);
    const aH = d3.area().curve(d3.curveStepAfter).x(d => dayX(d)).y0(y(0)).y1(d => y(dailyH[d])), aS = d3.area().curve(d3.curveStepAfter).x(d => dayX(d)).y0(d => y(dailyH[d])).y1(d => y(dailyH[d] + dailyS[d]));
    areaH.attr('d', aH(days.concat([ND - 1]).map((d, i) => i === ND ? ND - 1 : d))); areaS.attr('d', aS(days.concat([ND - 1]).map((d, i) => i === ND ? ND - 1 : d)));
    // other period outline
    const other = S.active === 'A' ? 'B' : 'A', ro = S.ranges[other];
    const per = gPer.selectAll('rect').data(ro ? [ro] : []);
    per.exit().remove(); per.enter().append('rect').merge(per).attr('x', d => dayX(d[0])).attr('width', d => Math.max(2, dayX(d[1] + 1) - dayX(d[0]))).attr('y', M.t).attr('height', TLH - M.b - M.t).attr('fill', 'none').attr('stroke', C.text2).attr('stroke-dasharray', '4 3');
    const pl = gPer.selectAll('text').data(ro ? [ro] : []); pl.exit().remove(); pl.enter().append('text').attr('class', 'lbl').merge(pl).attr('x', d => dayX(d[0]) + 3).attr('y', M.t + 10).text('period ' + other);
    // events strip
    const evs = events.filter(e => S.city < 0 || e.loc === S.city);
    const es = gEv.selectAll('path').data(evs, e => e.id);
    es.exit().remove();
    es.enter().append('path').merge(es).attr('transform', e => `translate(${dayX(e.day) + 1},${TLH - M.b + 34})`).attr('d', e => d3.symbol().type(symbols[e.kind]).size(e.status === 'drill' ? 60 : 44)())
      .attr('fill', e => e.status === 'drill' ? '#fff' : C.text).attr('stroke', e => e.status === 'drill' ? C.bad : '#fff').attr('stroke-width', e => e.status === 'drill' ? 2 : 1).style('cursor', 'pointer')
      .on('pointermove', (ev, e) => { ev.stopPropagation(); showTip(ev, [{ v: e.kind, l: e.status === 'drill' ? 'DRILL (real check-ins)' : e.status }, { v: fmt(e.checkins.length), l: 'check-ins' }, { v: L[e.loc].name, l: 'venue' }], e.id + ' · ' + dayStr(e.day)); })
      .on('pointerleave', hideTip).on('click', (ev, e) => selectEvent(events.indexOf(e)));
    // brush position
    const [a, b] = rng(); silent = true; gBrush.call(brush.move, (a === 0 && b === ND - 1) ? null : [dayX(a), dayX(b + 1)]); silent = false;
    gBrush.select('.selection').attr('fill', S.active === 'A' ? C.human : C.mention).attr('fill-opacity', .12).attr('stroke', C.text);
    // city strip
    $('cityStrip').hidden = S.city < 0; if (S.city >= 0) renderCityStrip();
  }
  const cs = d3.select('#citychart'), CSH = 110; cs.attr('viewBox', `0 0 ${TLW} ${CSH}`);
  function renderCityStrip() {
    const dm = new Float32Array(ND), da = new Float32Array(ND);
    for (let i = 0; i < n; i++) if (mask[i] && X[i] === S.city && !SV[i]) dm[DAY[i]]++;
    for (let k = 0; k < trips.person.length; k++) if (trips.destination_id[k] === S.city && (S.org < 0 || isInBranch[tripUnit(k)])) da[trips.arrive[k]]++;
    const ys = d3.scaleLinear().domain([0, d3.max(d3.range(ND), d => Math.max(dm[d], da[d])) || 1]).nice().range([CSH - 22, 6]);
    cs.selectAll('*').remove();
    const gy = cs.append('g').attr('class', 'axis').attr('transform', `translate(${M.l},0)`).call(d3.axisLeft(ys).ticks(3).tickSize(-(TLW - M.l - M.r))); gy.select('.domain').remove(); gy.selectAll('line').attr('stroke', C.grid);
    cs.append('g').attr('class', 'axis').attr('transform', `translate(0,${CSH - 22})`).call(d3.axisBottom(x).ticks(d3.utcMonth.every(1)).tickFormat(d3.utcFormat('%b')));
    const line = v => d3.line().curve(d3.curveStepAfter).x((d, i) => dayX(i)).y(d => ys(d))(Array.from(v));
    cs.append('path').attr('d', line(da)).attr('fill', 'none').attr('stroke', C.trip).attr('stroke-width', 2);
    cs.append('path').attr('d', line(dm)).attr('fill', 'none').attr('stroke', C.mention).attr('stroke-width', 2);
    events.filter(e => e.loc === S.city).sort((p, q) => p.day - q.day).forEach((e, ei) => { cs.append('line').attr('x1', dayX(e.day) + 1).attr('x2', dayX(e.day) + 1).attr('y1', 4).attr('y2', CSH - 22).attr('stroke', e.status === 'drill' ? C.bad : C.text).attr('stroke-dasharray', '3 3');
      cs.append('text').attr('class', 'lbl').attr('x', dayX(e.day) + 4).attr('y', 12 + (ei % 3) * 11).attr('fill', C.text).text(e.id + ' ' + e.kind + (e.status === 'drill' ? ' (drill)' : '')); });
    const [a, b] = rng(); cs.append('rect').attr('x', dayX(a)).attr('width', dayX(b + 1) - dayX(a)).attr('y', 4).attr('height', CSH - 26).attr('fill', C.human).attr('opacity', .08);
    cs.on('pointermove', ev => { const [px] = d3.pointer(ev, cs.node()); const d = Math.max(0, Math.min(ND - 1, xDay(px))); showTip(ev, [{ v: fmt(dm[d]), l: 'place mentions (human messages)', color: C.mention }, { v: fmt(da[d]), l: 'trip legs arriving', color: C.trip }], L[S.city].name + ' · ' + dayStr(d)); }).on('pointerleave', hideTip);
    $('cityStripTitle').textContent = 'Place mentions vs trip arrivals: ' + L[S.city].name;
    $('cityLegend').replaceChildren(...[[C.mention, 'mentions of the city in human messages (message send date)'], [C.trip, 'trip legs arriving in the city (arrival date)'], [C.text, 'dashed line = event (red = drill)']].map(([c, t]) => mk('span', null, [Object.assign(mk('i'), { style: `background:${c}` }), t])));
  }
  $('timeLegend').replaceChildren(...[[C.human, 'human messages'], [C.service, 'service-account messages (stacked on top)'], [C.text, 'event markers: circle clinic, triangle training, square review, diamond open-day; red ring = drill']].map(([c, t]) => mk('span', null, [Object.assign(mk('i', { className: 'box' }), { style: `background:${c}` }), t])));

  // ======================= TREE =======================
  const byId = Object.fromEntries(orgs.map(o => [o.id, o]));
  const build = o => ({ id: o.id, idx: orgIdx[o.id], name: o.name, level: o.level, children: orgs.filter(c => c.parent === o.id).map(build) });
  const treeData = { id: 'ROOT', idx: -1, name: 'Federation (display only)', level: 'root', children: orgs.filter(o => !o.parent).map(build) };
  const tsvg = d3.select('#tree');
  function renderTree() {
    const rows = []; (function walk(nd, dep) { rows.push({ nd, dep }); if (S.expanded.has(nd.id) && nd.children.length) nd.children.forEach(c => walk(c, dep + 1)); })(treeData, 0);
    const RH = 22; tsvg.attr('viewBox', `0 0 300 ${rows.length * RH + 6}`).attr('height', rows.length * RH + 6);
    const g = tsvg.selectAll('g.row').data(rows, r => r.nd.id); g.exit().remove();
    const e = g.enter().append('g').attr('class', 'row').attr('role', 'treeitem'); e.append('rect').attr('class', 'hl').attr('x', 0).attr('width', 300).attr('height', RH).attr('fill', 'none');
    e.append('path').attr('class', 'tg'); e.append('text').attr('class', 'nm').attr('y', 15); e.append('text').attr('class', 'lv lbl').attr('y', 15);
    const all = e.merge(g).attr('transform', (r, i) => `translate(0,${i * RH + 3})`).classed('sel', r => r.nd.idx === S.org || (r.nd.idx < 0 && S.org < 0));
    all.select('path.tg').attr('d', r => r.nd.children.length ? (S.expanded.has(r.nd.id) ? 'M0,0 L8,0 L4,6 Z' : 'M0,0 L6,4 L0,8 Z') : '').attr('transform', r => `translate(${r.dep * 16 + 6},${S.expanded.has(r.nd.id) ? 7 : 5})`)
      .on('click', (ev, r) => { ev.stopPropagation(); S.expanded.has(r.nd.id) ? S.expanded.delete(r.nd.id) : S.expanded.add(r.nd.id); renderTree(); });
    all.select('text.nm').attr('x', r => r.dep * 16 + 20).text(r => r.nd.name).on('click', (ev, r) => { S.org = r.nd.idx; S.edge = null; S.event = -1; if (r.nd.children.length) S.expanded.add(r.nd.id); update(); });
    all.select('text.lv').attr('x', 296).attr('text-anchor', 'end').text(r => r.nd.level === 'root' ? '' : r.nd.level);
  }
  function renderOrgInfo() {
    const box = $('orgInfo'); box.textContent = '';
    const snap = rng()[1];
    if (S.org < 0) { box.appendChild(mk('div', { className: 'note' }, ['All organizations selected. Choose a node to see its units and the projects its people belong to on the snapshot date.'])); return; }
    const o = orgs[S.org], units = orgs.map((u, i) => i).filter(i => orgs[i].level === 'unit' && isInBranch[i]);
    const peopleIn = new Set(); for (let p = 0; p < NP; p++) if (isInBranch[people.unit[p]]) peopleIn.add(p);
    const per = meta.projects.map(() => new Set()), any = new Set();
    mems.forEach(([p, j, s, e]) => { if (peopleIn.has(p) && s <= snap && (e < 0 || snap < e)) { per[j].add(p); any.add(p); } });
    box.appendChild(mk('div', null, [mk('b', null, [o.name]), ` (${o.level}): ${units.length} unit${units.length === 1 ? '' : 's'}, ${fmt(peopleIn.size)} accounts`]));
    box.appendChild(mk('div', { className: 'note' }, ['Units: ' + units.map(u => orgs[u].name).join('; ')]));
    box.appendChild(mk('div', { className: 'note' }, [`Active project members on snapshot date ${dayStr(snap)} (end of period ${S.active}; start ≤ date < end, blank end = ongoing). Distinct people; projects overlap, so rows do not add up.`]));
    const t = mk('table'); t.appendChild(mk('tr', null, [mk('th', null, ['Project']), mk('th', { className: 'num' }, ['Distinct people'])]));
    meta.projects.forEach((p, j) => t.appendChild(mk('tr', null, [mk('td', null, [p.name]), mk('td', { className: 'num' }, [fmt(per[j].size)])])));
    t.appendChild(mk('tr', null, [mk('td', null, [mk('b', null, ['In any project (union)'])]), mk('td', { className: 'num' }, [mk('b', null, [fmt(any.size)])])]));
    box.appendChild(t);
  }

  // ======================= MATRIX =======================
  const mx = d3.select('#matrix'), seqC = d3.scaleSequentialSqrt(d3.interpolateBlues);
  function renderMatrix() {
    setGroups(); const G = groups.length, [a, b] = rng(), cnt = new Float64Array(G * G); let total = 0;
    for (let i = 0; i < n; i++) { if (!mask[i]) continue; const d = DAY[i]; if (d < a || d > b) continue; if (S.city >= 0 && X[i] !== S.city) continue;
      const s = gOf[SU[i]], r = gOf[RU[i]]; if (s < 0 || r < 0) continue; if (S.offd && s === r) continue; cnt[s * G + r]++; total++; }
    const mxv = d3.max(cnt) || 1; seqC.domain([0, mxv]);
    const lab = 50, W = 360, cell = (W - lab) / G, H = lab + G * cell; mx.attr('viewBox', `0 0 ${W} ${H + 2}`); mx.selectAll('*').remove();
    $('netUnit').textContent = `rows = sender ${S.level}, columns = recipient ${S.level} · cell = message count (send time in period ${S.active})` + (S.city >= 0 ? ` · only messages mentioning ${L[S.city].name}` : '') + (S.offd ? ' · messages inside one group hidden' : '');
    if (total === 0) { mx.attr('viewBox', '0 0 360 80'); mx.append('text').attr('x', 180).attr('y', 40).attr('text-anchor', 'middle').attr('fill', C.text2).text('No messages match the current filters.'); $('netLegend').textContent = ''; return; }
    const short = i => orgs[groups[i]].id;
    mx.append('text').attr('class', 'lbl').attr('x', lab).attr('y', 9).text('recipient →'); mx.append('text').attr('class', 'lbl').attr('x', 2).attr('y', 22).text('sender ↓');
    groups.forEach((gi, i) => {
      mx.append('text').attr('class', 'lbl').attr('x', lab - 4).attr('y', lab + i * cell + cell / 2 + 3).attr('text-anchor', 'end').text(short(i));
      mx.append('text').attr('class', 'lbl').attr('transform', `translate(${lab + i * cell + cell / 2 + 3},${lab - 4}) rotate(-90)`).text(short(i));
    });
    const cells = []; for (let s = 0; s < G; s++) for (let r = 0; r < G; r++) cells.push({ s, r, v: cnt[s * G + r] });
    mx.selectAll('rect.cell').data(cells).enter().append('rect').attr('class', 'cell').attr('x', d => lab + d.r * cell + .5).attr('y', d => lab + d.s * cell + .5).attr('width', cell - 1).attr('height', cell - 1)
      .attr('fill', d => d.v ? seqC(d.v) : '#f3f3f3').attr('stroke', d => S.edge && S.edge.s === d.s && S.edge.r === d.r ? C.text : 'none').attr('stroke-width', 2).style('cursor', 'pointer').attr('tabindex', d => d.v ? 0 : null)
      .on('pointermove', (ev, d) => showTip(ev, [{ v: fmt(d.v), l: 'messages' }, { v: orgs[groups[d.s]].name, l: 'sender' }, { v: orgs[groups[d.r]].name, l: 'recipient' }], 'Click to list these messages')).on('pointerleave', hideTip)
      .on('click', (ev, d) => { if (!d.v) return; S.edge = (S.edge && S.edge.s === d.s && S.edge.r === d.r) ? null : { s: d.s, r: d.r }; S.tab = 'messages'; S.page = 0; update(); })
      .on('keydown', (ev, d) => { if (ev.key === 'Enter') { S.edge = { s: d.s, r: d.r }; S.tab = 'messages'; S.page = 0; update(); } });
    const mid = seqC(mxv / 4), lg = $('netLegend'); lg.replaceChildren(mk('span', null, [`${fmt(total)} messages in matrix · darkest cell ${fmt(mxv)} · `]), mk('span', null, [Object.assign(mk('i', { className: 'box' }), { style: `background:${seqC(mxv * .05)}` }), 'few → ', Object.assign(mk('i', { className: 'box' }), { style: `background:${seqC(mxv)}` }), 'many (square-root scale)']), mk('span', null, ['Service accounts only send; their rows appear under their unit.']));
    renderMatrix.cnt = cnt; renderMatrix.G = G;
  }

  // ======================= MAP =======================
  const mp = d3.select('#map'), MW = 560, MH = 430; mp.attr('viewBox', `0 0 ${MW} ${MH}`);
  const proj = d3.geoMercator().fitExtent([[50, 30], [MW - 50, MH - 40]], { type: 'MultiPoint', coordinates: L.map(l => [l.lon, l.lat]) });
  mp.append('defs').selectAll('marker').data(['trip', 'ship']).enter().append('marker').attr('id', d => 'arr-' + d).attr('viewBox', '0 0 10 10').attr('refX', 9).attr('refY', 5).attr('markerUnits', 'userSpaceOnUse').attr('markerWidth', 9).attr('markerHeight', 9).attr('orient', 'auto').append('path').attr('d', 'M0,0 L10,5 L0,10 Z').attr('fill', d => d === 'trip' ? C.trip : C.ship);
  const mapRoot = mp.append('g'), gFlows = mapRoot.append('g'), gNodes = mapRoot.append('g'), gLbl = mapRoot.append('g').style('pointer-events', 'none');
  mp.append('rect').attr('width', MW).attr('height', MH).attr('fill', 'none').style('pointer-events', 'none');
  let curT = d3.zoomIdentity, mapCache = null;
  const zoom = d3.zoom().scaleExtent([1, 10]).on('zoom', ev => { curT = ev.transform; if (mapCache) drawMap(); });
  mp.call(zoom).on('dblclick.zoom', null);
  $('p-map').querySelector('.ch').appendChild(mk('button', { className: 'btn small', textContent: 'Reset zoom', onclick: () => mp.transition().duration(300).call(zoom.transform, d3.zoomIdentity) }));
  function drawMap() {
    const { flows, nmap, nd, nodeMent, rs, ws, col, mk_, unitW } = mapCache;
    const P = z => curT.apply(proj([z.lon, z.lat]));
    const flowSel = gFlows.selectAll('path').data(flows, f => f.o + '-' + f.d); flowSel.exit().remove();
    const path = f => { const p0 = P(nmap.get(f.o)), p1 = P(nmap.get(f.d));
      if (f.o === f.d) { const [px, py] = p0; return `M${px - 4},${py - 6} C${px - 30},${py - 40} ${px + 30},${py - 40} ${px + 4},${py - 6}`; }
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], mxp = (p0[0] + p1[0]) / 2 - dy * .22, myp = (p0[1] + p1[1]) / 2 + dx * .22;
      const r1 = rs(nodeMent.get(f.d)) + 1, len = Math.hypot(p1[0] - mxp, p1[1] - myp) || 1, ex = p1[0] - (p1[0] - mxp) / len * r1, ey = p1[1] - (p1[1] - myp) / len * r1; return `M${p0[0]},${p0[1]} Q${mxp},${myp} ${ex},${ey}`; };
    flowSel.enter().append('path').attr('class', 'flow').attr('fill', 'none').style('cursor', 'pointer').merge(flowSel)
      .attr('d', path).attr('stroke', col).attr('stroke-opacity', f => S.flow && S.flow.o === f.o && S.flow.d === f.d ? 1 : (S.flow ? .25 : .65)).attr('stroke-width', f => ws(f.w)).attr('marker-end', `url(#arr-${mk_})`)
      .attr('stroke-linecap', 'round')
      .on('pointermove', (ev, f) => showTip(ev, [{ v: fmt(f.w), l: unitW, color: col }], nmap.get(f.o).name + ' → ' + nmap.get(f.d).name + ' (click for IDs)')).on('pointerleave', hideTip)
      .on('click', (ev, f) => { S.flow = (S.flow && S.flow.o === f.o && S.flow.d === f.d) ? null : { o: f.o, d: f.d }; S.tab = 'movement'; S.mpage = 0; update(); });
    const ns = gNodes.selectAll('circle').data(nd, z => z.id); ns.exit().remove();
    ns.enter().append('circle').attr('class', 'node').style('cursor', 'pointer').merge(ns).attr('cx', z => P(z)[0]).attr('cy', z => P(z)[1]).attr('r', z => rs(nodeMent.get(z.id)))
      .attr('fill', '#fff').attr('fill-opacity', .55).attr('stroke', z => (S.grp === 'city' ? S.city === z.id : (S.city >= 0 && LC[S.city] === z.id)) ? C.text : C.mention).attr('stroke-width', z => (S.grp === 'city' && S.city === z.id) ? 3 : 1.5)
      .on('pointermove', (ev, z) => showTip(ev, [{ v: fmt(nodeMent.get(z.id)), l: 'place mentions in messages (period ' + S.active + ')', color: C.mention }], z.name + (S.grp === 'city' ? (z.hub ? ' · hub' : ' · secondary') : '') + ' · click to select')).on('pointerleave', hideTip)
      .on('click', (ev, z) => { if (S.grp === 'city') S.city = S.city === z.id ? -1 : z.id; else S.city = -1; S.flow = null; S.edge = S.edge; S.page = 0; S.mpage = 0; if (S.city >= 0) S.tab = 'messages'; update(); });
    const lab = nd.filter(z => S.grp === 'country' || z.hub || (S.grp === 'city' && S.city === z.id));
    const ls = gLbl.selectAll('text').data(lab, z => z.id); ls.exit().remove();
    ls.enter().append('text').attr('font-size', 10).attr('fill', C.text).attr('text-anchor', 'middle').attr('paint-order', 'stroke').attr('stroke', '#fff').attr('stroke-width', 3).merge(ls).attr('x', z => P(z)[0]).attr('y', z => P(z)[1] - rs(nodeMent.get(z.id)) - 3).text(z => z.name);
  }
  const CAP = 40;
  function flowsData() {
    const [a, b] = rng(), nd = nodes(), nmap = new Map(nd.map(z => [z.id, z])), agg = new Map(); let rows = 0, total = 0;
    if (S.mode === 'trips') { for (let k = 0; k < trips.person.length; k++) if (passTrip(k, a, b)) { const o = nodeOf(trips.origin_id[k]), d = nodeOf(trips.destination_id[k]), key = o * 100 + d; let f = agg.get(key); if (!f) agg.set(key, f = { o, d, w: 0 }); f.w++; rows++; total++; } }
    else { for (let k = 0; k < ships.qty.length; k++) if (passShip(k, a, b)) { const o = nodeOf(ships.origin_id[k]), d = nodeOf(ships.destination_id[k]), key = o * 100 + d, w = S.sm === 'units' ? ships.qty[k] : 1; let f = agg.get(key); if (!f) agg.set(key, f = { o, d, w: 0 }); f.w += w; rows++; total += w; } }
    const all = [...agg.values()].sort((p, q) => q.w - p.w);
    return { flows: all.slice(0, CAP), nflows: all.length, rows, total, nmap, nd };
  }
  const mentionByLoc = new Float32Array(L.length);
  function renderMap() {
    const unitW = S.mode === 'trips' ? 'trip legs' : (S.sm === 'units' ? 'equipment units' : 'shipments (consignments)');
    const dateLbl = S.mode === 'trips' ? (S.tdate === 'arrive' ? 'arrival' : 'departure') + ' dates' : (S.sdate === 'receipt' ? 'receipt' : 'dispatch') + ' dates';
    $('mapTitle').textContent = S.mode === 'trips' ? 'Completed trips' : 'Equipment shipments';
    $('mapUnit').textContent = `line width = ${unitW} · window uses ${dateLbl} (UTC) · circle size = place mentions in messages (not travel)`;
    const { flows, nflows, rows, total, nmap, nd } = flowsData(), col = S.mode === 'trips' ? C.trip : C.ship, mk_ = S.mode === 'trips' ? 'trip' : 'ship';
    mentionByLoc.fill(0); const [a, b] = rng(); for (let i = 0; i < n; i++) { if (!mask[i] || X[i] < 0) continue; const d = DAY[i]; if (d >= a && d <= b) mentionByLoc[X[i]]++; }
    const nodeMent = new Map(nd.map(z => [z.id, 0])); for (let li = 0; li < L.length; li++) nodeMent.set(nodeOf(li), nodeMent.get(nodeOf(li)) + mentionByLoc[li]);
    const rs = d3.scaleSqrt().domain([0, d3.max([...nodeMent.values()]) || 1]).range([2.5, 11]), ws = d3.scaleLinear().domain([0, d3.max(flows, f => f.w) || 1]).range([1.2, 7]);
    mapCache = { flows, nmap, nd, nodeMent, rs, ws, col, mk_, unitW }; drawMap();
    mp.selectAll('.empty-msg').remove();
    if (nflows === 0) mp.append('text').attr('class', 'empty-msg').attr('x', MW / 2).attr('y', MH / 2).attr('text-anchor', 'middle').attr('fill', C.text2).text('No ' + (S.mode === 'trips' ? 'trips' : 'shipments') + ' match the current filters.');
    $('mapLegend').replaceChildren(mk('span', null, [Object.assign(mk('i'), { style: `background:${col};height:4px` }), `${fmt(total)} ${unitW} in ${fmt(nflows)} routes`]),
      mk('span', null, [nflows > CAP ? `Showing the ${CAP} heaviest of ${fmt(nflows)} routes. All ${fmt(rows)} records are listed in the Trips & shipments tab; click a city or line to narrow them.` : 'All routes shown.']),
      mk('span', null, [Object.assign(mk('i', { className: 'box' }), { style: `border:2px solid ${C.mention};background:#fff` }), 'circle = place mentions']),
      mk('span', null, ['Scroll to zoom, drag to pan']));
    if (S.mode === 'shipments' && S.org >= 0) $('mapLegend').appendChild(mk('span', null, ['Organization filter does not apply to shipments (no person on a shipment row).']));
    renderMap.nd = nd;
    if (renderMap.lastCountry !== S.country) { renderMap.lastCountry = S.country;
      if (S.country < 0) mp.transition().duration(400).call(zoom.transform, d3.zoomIdentity);
      else { const ps = L.filter((l, i) => LC[i] === S.country).map(l => proj([l.lon, l.lat])), x0 = d3.min(ps, p => p[0]), x1 = d3.max(ps, p => p[0]), y0 = d3.min(ps, p => p[1]), y1 = d3.max(ps, p => p[1]);
        const k = Math.min(8, .8 * Math.min(MW / Math.max(30, x1 - x0), MH / Math.max(30, y1 - y0))); mp.transition().duration(400).call(zoom.transform, d3.zoomIdentity.translate(MW / 2 - k * (x0 + x1) / 2, MH / 2 - k * (y0 + y1) / 2).scale(k)); } }
  }

  // ======================= EVIDENCE =======================
  const PAGE = 50;
  function table(cols, rowsData, onRow) {
    const t = mk('table'), hr = mk('tr'); cols.forEach(c => hr.appendChild(mk('th', { className: c.num ? 'num' : '' }, [c.h]))); t.appendChild(mk('thead', null, [hr]));
    const tb = mk('tbody'); rowsData.forEach(r => { const tr = mk('tr', onRow ? { className: 'clk' + (r._on ? ' on' : '') } : null); cols.forEach(c => tr.appendChild(mk('td', { className: c.num ? 'num' : '' }, [String(c.f(r))]))); if (onRow) tr.onclick = () => onRow(r); tb.appendChild(tr); });
    t.appendChild(tb); return mk('div', { className: 'scroll' }, [t]);
  }
  function pager(total, pageKey, label) {
    const pages = Math.max(1, Math.ceil(total / PAGE)), p = S[pageKey];
    return mk('div', { className: 'bar' }, [mk('button', { className: 'btn small', textContent: '‹ Prev', disabled: p <= 0, onclick: () => { S[pageKey]--; renderEvidence(); } }), mk('span', null, [`${label} ${fmt(p * PAGE + 1)}–${fmt(Math.min(total, (p + 1) * PAGE))} of ${fmt(total)} (page ${p + 1}/${pages})`]), mk('button', { className: 'btn small', textContent: 'Next ›', disabled: p >= pages - 1, onclick: () => { S[pageKey]++; renderEvidence(); } })]);
  }
  const pid = i => people.id[i], mid = i => 'M' + String(i + 1).padStart(6, '0');
  function messageRows() {
    const [a, b] = rng(), q = S.search.trim().toLowerCase(), tm = q ? Uint8Array.from(textsLower, t => t.includes(q) ? 1 : 0) : null, out = [];
    for (let i = 0; i < n; i++) { if (!mask[i]) continue; const d = DAY[i]; if (d < a || d > b) continue; if (S.city >= 0 && X[i] !== S.city) continue;
      if (S.edge && !(gOf[SU[i]] === S.edge.s && gOf[RU[i]] === S.edge.r)) continue; if (tm && !tm[TX[i]]) continue; out.push(i); }
    return out;
  }
  function renderEvidence() {
    const body = $('evBody'); body.textContent = ''; document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === S.tab));
    if (S.tab === 'messages') {
      const hasSel = S.edge || S.city >= 0;
      const desc = [S.edge ? `${orgs[groups[S.edge.s]].name} → ${orgs[groups[S.edge.r]].name}` : null, S.city >= 0 ? `mentioning ${L[S.city].name}` : null].filter(Boolean).join(' · ');
      $('evUnit').textContent = hasSel ? desc : '';
      const srch = mk('input', { type: 'search', placeholder: 'Search message text…', value: S.search, 'aria-label': 'Search message text' });
      srch.oninput = e => { S.search = e.target.value; S.page = 0; clearTimeout(renderEvidence.t); renderEvidence.t = setTimeout(() => { renderEvidence(); const i = $('evBody').querySelector('input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); };
      const tsel = mk('select', { 'aria-label': 'Filter messages by topic', style: 'width:auto' }, [mk('option', { value: 'all', textContent: 'all topics' }), ...TOP.map((t, i) => mk('option', { value: String(i), textContent: t })), mk('option', { value: 'multi', textContent: 'several (set in sidebar)', hidden: S.topics.size < 2 || S.topics.size === 4 })]);
      tsel.value = S.topics.size === 4 ? 'all' : S.topics.size === 1 ? String([...S.topics][0]) : 'multi';
      tsel.onchange = e => { if (e.target.value !== 'multi') setTopics(e.target.value === 'all' ? [0, 1, 2, 3] : [+e.target.value]); };
      body.appendChild(mk('div', { className: 'bar' }, [mk('span', null, ['Topic: ']), tsel, mk('span', null, ['Text search: ']), srch, mk('span', { className: 'note' }, ['Rows below respect the period, the sidebar filters and the selection.'])]));
      if (!hasSel) { body.appendChild(mk('div', { className: 'empty' }, ['Select a cell in the “Who writes to whom” matrix, or a city on the map, to list the messages behind it.'])); return; }
      const rows = messageRows(), tot = rows.length;
      if (!tot) { body.appendChild(mk('div', { className: 'empty' }, ['No messages match this selection with the current period and filters.'])); return; }
      const ds = new Set(), dr = new Set(), cs_ = new Map(), cr_ = new Map(); let sv = 0;
      rows.forEach(i => { ds.add(SN[i]); dr.add(RC[i]); cs_.set(SN[i], (cs_.get(SN[i]) || 0) + 1); cr_.set(RC[i], (cr_.get(RC[i]) || 0) + 1); sv += SV[i]; });
      const top = m => [...m.entries()].sort((p, q) => q[1] - p[1]).slice(0, 3).map(([p, c]) => `${pid(p)} (${c})`).join(', ');
      body.appendChild(mk('div', { className: 'bar' }, [mk('span', { className: 'kpi' }, [mk('b', null, [fmt(tot)]), ' messages']), mk('span', null, [`${fmt(ds.size)} distinct senders, ${fmt(dr.size)} distinct recipients, ${fmt(sv)} from service accounts`]), mk('span', { className: 'note' }, ['Top senders: ' + top(cs_) + ' · top recipients: ' + top(cr_)])]));
      const pg = rows.slice(S.page * PAGE, (S.page + 1) * PAGE);
      body.appendChild(pager(tot, 'page', 'Messages'));
      body.appendChild(table([{ h: 'ID', f: i => mid(i) }, { h: 'Sent (UTC)', f: i => new Date((Date.UTC(2025, 0, 1) + T[i] * 1000)).toISOString().replace('T', ' ').slice(0, 19) }, { h: 'Sender', f: i => `${pid(SN[i])} · ${orgs[SU[i]].id}` }, { h: 'Recipient', f: i => `${pid(RC[i])} · ${orgs[RU[i]].id}` },
        { h: 'Topic', f: i => TOP[K[i]] }, { h: 'Channel', f: i => SV[i] ? 'renewal-monitor' : 'direct' }, { h: 'Place ref', f: i => X[i] >= 0 ? L[X[i]].name : '' }, { h: 'Text', f: i => texts[TX[i]] }], pg));
    } else if (S.tab === 'movement') renderMovement(body);
    else renderEvents(body);
  }
  function renderMovement(body) {
    const [a, b] = rng(), hasSel = S.flow || S.city >= 0, trip = S.mode === 'trips';
    $('evUnit').textContent = (hasSel ? (S.flow ? `${renderMap.nd.find(z => z.id === S.flow.o).name} → ${renderMap.nd.find(z => z.id === S.flow.d).name}` : `${L[S.city].name} (${S.cityDir})`) : 'no flow or city selected: every record in the period and filters') + ` · ${trip ? 'trips' : 'shipments'}`;
    const rows = []; const N = trip ? trips.person.length : ships.qty.length;
    for (let k = 0; k < N; k++) { if (trip ? !passTrip(k, a, b) : !passShip(k, a, b)) continue;
      if (S.flow && !(nodeOf(trip ? trips.origin_id[k] : ships.origin_id[k]) === S.flow.o && nodeOf(trip ? trips.destination_id[k] : ships.destination_id[k]) === S.flow.d)) continue; rows.push(k); }
    if (!rows.length) { body.appendChild(mk('div', { className: 'empty' }, ['No ' + (trip ? 'trips' : 'shipments') + ' match this selection with the current period and filters.'])); return; }
    const units = trip ? 0 : rows.reduce((s, k) => s + ships.qty[k], 0), dl = trip ? (S.tdate === 'arrive' ? 'arrival' : 'departure') : (S.sdate === 'receipt' ? 'receipt' : 'dispatch');
    body.appendChild(mk('div', { className: 'bar' }, [mk('span', { className: 'kpi' }, [mk('b', null, [fmt(rows.length)]), trip ? ' trip legs' : ' consignments']), trip ? mk('span', null, [`${fmt(new Set(rows.map(k => trips.person[k])).size)} distinct travelers`]) : mk('span', null, [`${fmt(units)} equipment units`]), mk('span', { className: 'note' }, [`window uses ${dl} dates (UTC)`])]));
    const pg = rows.slice(S.mpage * PAGE, (S.mpage + 1) * PAGE); body.appendChild(pager(rows.length, 'mpage', trip ? 'Trips' : 'Shipments'));
    body.appendChild(table(trip ? [{ h: 'Trip ID', f: k => 'R' + String(k + 1).padStart(5, '0') }, { h: 'Traveler', f: k => pid(trips.person[k]) }, { h: 'From', f: k => L[trips.origin_id[k]].name }, { h: 'To', f: k => L[trips.destination_id[k]].name }, { h: 'Departed', f: k => dayStr(trips.depart[k]) }, { h: 'Arrived', f: k => dayStr(trips.arrive[k]) }, { h: 'Purpose', f: k => meta.purposeTrip[trips.purpose[k]] }]
      : [{ h: 'Shipment ID', f: k => 'S' + String(k + 1).padStart(5, '0') }, { h: 'From', f: k => L[ships.origin_id[k]].name }, { h: 'To', f: k => L[ships.destination_id[k]].name }, { h: 'Dispatched', f: k => dayStr(ships.dispatch[k]) }, { h: 'Received', f: k => dayStr(ships.receipt[k]) }, { h: 'Purpose', f: k => meta.purposeShip[ships.purpose[k]] }, { h: 'Units', num: 1, f: k => ships.qty[k] }], pg));
  }
  function selectEvent(i) { S.event = i; S.tab = 'events'; S.city = events[i].loc; S.flow = null; update(); }
  function renderEvents(body) {
    const [a, b] = rng(); const list = events.map((e, i) => ({ e, i })).filter(({ e }) => e.day >= a && e.day <= b && (S.city < 0 || e.loc === S.city) && (S.country < 0 || LC[e.loc] === S.country));
    $('evUnit').textContent = 'events whose date falls in the period · match = same person has a trip arriving at the venue 0–7 days before the event date';
    if (!list.length) { body.appendChild(mk('div', { className: 'empty' }, ['No events fall in this period with the current filters.'])); return; }
    const mt = e => e.checkins.filter(c => c[1].length).length;
    list.forEach(z => z._on = z.i === S.event);
    body.appendChild(table([{ h: 'Event', f: z => z.e.id }, { h: 'Date', f: z => dayStr(z.e.day) }, { h: 'Venue', f: z => L[z.e.loc].name }, { h: 'Kind', f: z => z.e.kind }, { h: 'Status', f: z => z.e.status === 'drill' ? 'DRILL' : 'confirmed' }, { h: 'Check-ins', num: 1, f: z => z.e.checkins.length }, { h: 'With arrival', num: 1, f: z => mt(z.e) }, { h: 'Share', num: 1, f: z => z.e.checkins.length ? Math.round(100 * mt(z.e) / z.e.checkins.length) + '%' : '' }], list, z => { S.event = z.i; S.city = z.e.loc; update(); }));
    if (S.event >= 0 && list.some(z => z.i === S.event)) {
      const e = events[S.event], m = mt(e);
      body.appendChild(mk('div', { className: 'bar' }, [mk('span', { className: 'kpi' }, [mk('b', null, [e.id]), ` ${e.kind} at ${L[e.loc].name}, ${dayStr(e.day)}`]), e.status === 'drill' ? mk('span', { className: 'badge' }, ['DRILL — has real check-ins']) : mk('span'), mk('span', null, [`${m} of ${e.checkins.length} check-ins have a trip arriving at ${L[e.loc].name} 0–7 days before. Co-occurrence only: it does not show why anyone travelled.`]),
        mk('button', { className: 'btn small', textContent: 'Zoom timeline to −21…+7 days', onclick: () => { S.ranges[S.active] = [Math.max(0, e.day - 21), Math.min(ND - 1, e.day + 7)]; update(); } })]));
      const rows = e.checkins.map(([p, ts]) => ({ p, ts }));
      body.appendChild(table([{ h: 'Person', f: r => pid(r.p) }, { h: 'Home city', f: r => L[people.home[r.p]].name }, { h: 'Local?', f: r => people.home[r.p] === e.loc ? 'yes' : '' }, { h: 'Matched trip ID(s)', f: r => r.ts.map(k => 'R' + String(k + 1).padStart(5, '0')).join(', ') || '— none' }, { h: 'Arrived', f: r => r.ts.map(k => dayStr(trips.arrive[k])).join(', ') }, { h: 'Trip purpose', f: r => r.ts.map(k => meta.purposeTrip[trips.purpose[k]]).join(', ') }], rows));
    }
  }

  // ======================= COMPARE =======================
  function renderCompare() {
    const box = $('compare'), A = S.ranges.A, B = S.ranges.B; box.textContent = '';
    const mA = metrics(A[0], A[1]), mB = B ? metrics(B[0], B[1]) : null;
    const trip = S.mode === 'trips';
    const rows = [
      ['Dates (UTC, inclusive)', r => `${dayStr(r[0])} → ${dayStr(r[1])}`, null], ['Days', null, m => fmt(m.days)],
      ['Human messages per day', null, m => f1(m.hum / m.days)], ['Service-account messages per day', null, m => f1(m.svc / m.days)],
      [S.city >= 0 ? `Mentions of ${L[S.city].name} in human messages: per 1,000 human messages` : 'Select a city for mention rate', null, m => S.city >= 0 && m.hum ? f1(m.cityMent / m.hum * 1000) + `  (${fmt(m.cityMent)} of ${fmt(m.hum)})` : '—'],
      [S.edge ? `Messages ${orgs[groups[S.edge.s]].id} → ${orgs[groups[S.edge.r]].id} per day` : 'Select a matrix cell for a relationship rate', null, m => S.edge ? f2(m.edge / m.days) + `  (${fmt(m.edge)})` : '—'],
      [`Trip legs per day (${S.tdate === 'arrive' ? 'arrival' : 'departure'} date${S.city >= 0 ? ', ' + S.cityDir + ' ' + L[S.city].name : ''})`, null, m => f2(m.trips / m.days) + `  (${fmt(m.trips)})`],
      [`Shipment units per day (${S.sdate === 'receipt' ? 'receipt' : 'dispatch'} date)`, null, m => f2(m.shipU / m.days) + `  (${fmt(m.shipU)} units, ${fmt(m.shipC)} consignments)`]];
    const t = mk('table', { className: 'cmp' }); t.appendChild(mk('tr', null, [mk('th', null, ['Measure']), mk('th', null, ['Period A']), mk('th', null, [B ? 'Period B' : 'Period B (not defined)'])]));
    rows.forEach(([lab, fr, fm]) => t.appendChild(mk('tr', null, [mk('td', null, [lab]), mk('td', { className: 'num' }, [fr ? fr(A) : fm(mA)]), mk('td', { className: 'num' + (B ? '' : ' na') }, [B ? (fr ? fr(B) : fm(mB)) : '—'])])));
    box.appendChild(t);
    box.appendChild(mk('div', { className: 'note' }, ['Filters in the sidebar apply to both periods. Mention rates use human messages in the current scope as the denominator, zero-mention messages included.']));
  }

  // ======================= CONTROLS / SCOPE =======================
  function renderScope() {
    const [a, b] = rng(), sc = $('scope'); sc.textContent = '';
    const add = (l, v) => { sc.appendChild(mk('span', null, [l + ' ', mk('b', null, [v])])); };
    add('Period ' + S.active + ':', `${dayStr(a)} → ${dayStr(b)} (${b - a + 1} d)`);
    add('Accounts:', (S.acct.human ? 'human' : '') + (S.acct.human && S.acct.service ? '+' : '') + (S.acct.service ? 'service' : '') || 'none');
    add('Topics:', S.topics.size === 4 ? 'all' : [...S.topics].map(i => TOP[i]).join(', ') || 'none');
    add('Org:', S.org < 0 ? 'all' : orgs[S.org].name); add('Country:', S.country < 0 ? 'all' : ctryName(S.country));
    add('City:', S.city < 0 ? '—' : L[S.city].name);
    add('Link:', S.edge ? `${orgs[groups[S.edge.s]].id}→${orgs[groups[S.edge.r]].id}` : S.flow ? 'map flow' : '—');
    const clr = (t, f) => sc.appendChild(mk('button', { className: 'btn small', textContent: t, onclick: f }));
    if (S.city >= 0) clr('✕ clear city', () => { S.city = -1; S.event = -1; update(); });
    if (S.edge) clr('✕ clear link', () => { S.edge = null; update(); });
    if (S.flow) clr('✕ clear flow', () => { S.flow = null; update(); });
  }
  const presets = [['Full year', [0, ND - 1]], ['H1', [0, 180]], ['H2', [181, ND - 1]], ['Aug 1–24', [strDay('2025-08-01'), strDay('2025-08-24')]], ['Aug 25–31', [strDay('2025-08-25'), strDay('2025-08-31')]], ['Sep', [strDay('2025-09-01'), strDay('2025-09-30')]], ['Nov', [strDay('2025-11-01'), strDay('2025-11-30')]]];
  $('presets').replaceChildren(...presets.map(([l, r]) => mk('button', { className: 'btn small', textContent: l, onclick: () => { S.ranges[S.active] = r.slice(); update(); } })));
  $('topics').replaceChildren(...TOP.map((t, i) => { const c = mk('input', { type: 'checkbox', checked: true }); c.onchange = () => { c.checked ? S.topics.add(i) : S.topics.delete(i); S.page = 0; update(); }; return mk('label', { className: 'chk' }, [c, t]); }));
  const orgOpts = [['-1', 'All organizations']]; orgs.forEach((o, i) => orgOpts.push([String(i), (o.level === 'consortium' ? '' : o.level === 'institute' ? '  ' : '    ') + o.name + ' (' + o.level + ')']));
  $('orgSel').replaceChildren(...orgOpts.map(([v, t]) => mk('option', { value: v, textContent: t.replace(/ /g, ' ') })));
  $('orgSel').onchange = e => { S.org = +e.target.value; S.edge = null; let a = S.org; while (a >= 0) { S.expanded.add(orgs[a].id); a = parent[a]; } update(); };
  $('ctrySel').replaceChildren(mk('option', { value: -1, textContent: 'All countries' }), ...meta.countries.map((c, i) => mk('option', { value: i, textContent: c.name })));
  $('ctrySel').onchange = e => { S.country = +e.target.value; S.flow = null; update(); };
  $('acH').onchange = e => { S.acct.human = e.target.checked; update(); }; $('acS').onchange = e => { S.acct.service = e.target.checked; update(); };
  document.querySelectorAll('input[name=per]').forEach(r => r.onchange = e => { S.active = e.target.value; if (!S.ranges[S.active]) S.ranges[S.active] = S.ranges.A.slice(); update(); });
  $('defB').onclick = () => { S.ranges.B = S.ranges.A.slice(); S.active = 'B'; document.querySelector('input[name=per][value=B]').checked = true; update(); };
  const setDate = () => { const a = strDay($('d0').value), b = strDay($('d1').value); if (isNaN(a) || isNaN(b)) return; S.ranges[S.active] = [Math.max(0, Math.min(a, b)), Math.min(ND - 1, Math.max(a, b))]; update(); };
  $('d0').onchange = setDate; $('d1').onchange = setDate;
  $('offd').onchange = e => { S.offd = e.target.checked; S.edge = S.edge && S.edge.s === S.edge.r && S.offd ? null : S.edge; update(); };
  document.querySelectorAll('input[name=lvl]').forEach(r => r.onchange = e => { S.level = e.target.value; S.edge = null; update(); });
  document.querySelectorAll('input[name=mode]').forEach(r => r.onchange = e => { S.mode = e.target.value; S.flow = null; S.mpage = 0; syncMapControls(); update(); });
  document.querySelectorAll('input[name=sm]').forEach(r => r.onchange = e => { S.sm = e.target.value; update(); });
  document.querySelectorAll('input[name=grp]').forEach(r => r.onchange = e => { S.grp = e.target.value; S.flow = null; if (S.grp === 'country') S.city = S.city; update(); });
  document.querySelectorAll('input[name=cdir]').forEach(r => r.onchange = e => { S.cityDir = e.target.value; S.flow = null; update(); });
  function syncMapControls() {
    const box = $('dateField'); box.replaceChildren(...(S.mode === 'trips' ? [['arrive', 'Arrival date'], ['depart', 'Departure date']] : [['receipt', 'Receipt date'], ['dispatch', 'Dispatch date']]).map(([v, t]) => {
      const i = mk('input', { type: 'radio', name: 'df', value: v, checked: (S.mode === 'trips' ? S.tdate : S.sdate) === v }); i.onchange = () => { S.mode === 'trips' ? S.tdate = v : S.sdate = v; S.flow = null; update(); }; return mk('label', null, [i, t]); }));
    $('shipMeasure').hidden = S.mode !== 'shipments';
  }
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; renderEvidence(); });
  function setTopics(list) { S.topics = new Set(list); S.page = 0; document.querySelectorAll('#topics input').forEach((c, i) => c.checked = S.topics.has(i)); update(); }
  function resetAll() {
    Object.assign(S, { ranges: { A: [0, ND - 1], B: null }, active: 'A', topics: new Set([0, 1, 2, 3]), org: -1, country: -1, city: -1, cityDir: 'into', edge: null, flow: null, search: '', page: 0, mpage: 0, event: -1, tab: 'messages' });
    S.acct.human = S.acct.service = true; $('acH').checked = $('acS').checked = true; document.querySelectorAll('#topics input').forEach(c => c.checked = true); $('orgSel').value = '-1'; $('ctrySel').value = '-1'; S.offd = false; $('offd').checked = false;
    document.querySelector('input[name=per][value=A]').checked = true; document.querySelector('input[name=cdir][value=into]').checked = true; update();
  }
  $('reset').onclick = resetAll;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { S.edge = null; S.flow = null; S.city = -1; S.event = -1; update(); } });

  // ======================= UPDATE =======================
  function update() {
    const t = performance.now();
    S.ranges.A[0] = Math.max(0, S.ranges.A[0]); setBranch(); setGroups(); if (S.edge && (S.edge.s >= groups.length || S.edge.r >= groups.length)) S.edge = null;
    computeMask();
    const [a, b] = rng(); $('d0').value = dayStr(a); $('d1').value = dayStr(b); $('orgSel').value = String(S.org); $('ctrySel').value = String(S.country);
    $('cityDirBox').style.opacity = S.city >= 0 ? 1 : .45;
    renderScope(); renderTimeline(); renderCompare(); renderTree(); renderOrgInfo(); renderMatrix(); renderMap(); renderEvidence();
    perf.lastUpdateMs = Math.round(performance.now() - t); $('perf').textContent = `Load ${perf.loadMs ?? '…'} ms · last interaction ${perf.lastUpdateMs} ms`;
  }
  syncMapControls();
  perf.parseMs = Math.round(performance.now() - t0);
  update(); perf.loadMs = Math.round(performance.now() - t0); perf.firstRenderMs = perf.loadMs; $('perf').textContent = `Load ${perf.loadMs} ms · last interaction ${perf.lastUpdateMs} ms`;
  window.__app = { S, update, metrics, meta, mask, DAY, SV, X, SU, RU, gOf, get groups() { return groups; }, passTrip, passShip, flowsData, messageRows, selectEvent, resetAll, perf, n, people, trips, ships, events, ND, dayStr, strDay, orgs, L, isInBranch };
}
main().catch(e => { document.body.insertAdjacentHTML('afterbegin', '<pre style="color:#b00;padding:12px">Failed to load: ' + String(e) + '\nStart a local server (see README) — browsers block data files opened directly from disk.</pre>'); console.error(e); });
