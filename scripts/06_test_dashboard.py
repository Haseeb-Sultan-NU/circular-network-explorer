"""Browser test: opens the dashboard in headless Chrome, drives it, and compares what it shows with numbers recomputed from the CSVs.
Usage: (serve web/ first) python3 -m http.server 8765 --directory web ; python3 scripts/06_test_dashboard.py [url]
Writes outputs/06_test_log.md and screenshots to outputs/screens/."""
import sys, io, os, time, json, pandas as pd
from playwright.sync_api import sync_playwright
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/index.html"
os.makedirs("outputs/screens", exist_ok=True)
R = lambda n: pd.read_csv(f"data/{n}.csv")
c, p, tr, sh, m, ev, at, loc = (R(n) for n in "conversations people trips shipments mentions events attendance locations".split())
svc = set(p[p.role == "service"].person_id); c["date"] = c.timestamp.str[:10]; c["svc"] = c.sender_id.isin(svc)
out = io.StringIO(); fails = []
def w(s): print(s); out.write(s + "\n")
def check(name, got, want):
    ok = (abs(got - want) < 1e-6) if isinstance(want, float) else got == want
    w(f"- [{'PASS' if ok else 'FAIL'}] {name}: app={got} source={want}"); ok or fails.append(name)
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1600, "height": 1000})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m_: errs.append(m_.text) if m_.type == "error" else None)
    t = time.time(); pg.goto(URL); pg.wait_for_function("window.__app"); w("# Dashboard test log\n")
    perf = pg.evaluate("window.__perf"); w(f"- first load (network+parse+first render): {perf}; wall {int((time.time()-t)*1000)} ms")
    pg.screenshot(path="outputs/screens/01_overview.png", full_page=True)
    # 1 totals
    check("matrix total messages (full year, all accounts)", int(pg.inner_text("#netLegend").split(" messages")[0].replace(",", "")), len(c))
    # 2 period A/B rates
    def ev_(js): return pg.evaluate(js)
    pg.evaluate("__app.S.ranges.A=[__app.strDay('2025-08-25'),__app.strDay('2025-08-31')];__app.S.ranges.B=[__app.strDay('2025-08-01'),__app.strDay('2025-08-24')];__app.update()")
    for lab, (a, z) in {"A": ("2025-08-25", "2025-08-31"), "B": ("2025-08-01", "2025-08-24")}.items():
        s = c[(c.date >= a) & (c.date <= z)]; days = (pd.Timestamp(z) - pd.Timestamp(a)).days + 1
        mm = pg.evaluate(f"__app.metrics(...__app.S.ranges.{lab})")
        check(f"period {lab} human messages", mm["hum"], int((~s.svc).sum())); check(f"period {lab} service messages", mm["svc"], int(s.svc.sum())); check(f"period {lab} days", mm["days"], days)
    pg.screenshot(path="outputs/screens/02_compare_aug.png", full_page=True)
    # 3 click a matrix cell (real click), compare with pandas
    pg.evaluate("__app.S.ranges.A=[0,364];__app.S.ranges.B=null;__app.S.active='A';__app.update()")
    pg.click("input[name=lvl][value=unit]", force=True)
    cells = pg.query_selector_all("#matrix rect.cell"); G = pg.evaluate("__app.groups.length"); check("unit-level matrix size", G, 24)
    cnt = pg.evaluate("(()=>{const o=[];const m=__app;return null})()")
    u = p.set_index("person_id").unit_id; cc = c.assign(su=c.sender_id.map(u), ru=c.recipient_id.map(u)).groupby(["su", "ru"]).size()
    best = cc.sort_values(ascending=False).index[0]; si, ri = int(best[0][1:]) - 1, int(best[1][1:]) - 1
    cells[si * G + ri].click(); pg.wait_for_timeout(300)
    txt = pg.inner_text("#evBody .kpi"); shown = int(txt.split(" messages")[0].replace(",", ""))
    check(f"busiest unit link {best[0]}->{best[1]}: evidence message count", shown, int(cc[best]))
    rows = pg.query_selector_all("#evBody tbody tr"); first = rows[0].inner_text().split("\t")[0]
    sample = c[(c.sender_id.map(u) == best[0]) & (c.recipient_id.map(u) == best[1])].iloc[0]
    check("first evidence row id", first, sample.conversation_id); w(f"- evidence row text check: {rows[0].inner_text()[:140]!r}")
    pg.screenshot(path="outputs/screens/03_edge_evidence.png", full_page=True)
    # 3b real mouse drag on the timeline brush
    pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200); bb = pg.query_selector("#timeline .overlay").bounding_box(); x0 = bb["x"] + bb["width"] * 0.60; x1 = bb["x"] + bb["width"] * 0.66; yy = bb["y"] + bb["height"] / 2
    pg.mouse.move(x0, yy); pg.mouse.down(); pg.mouse.move((x0 + x1) / 2, yy, steps=5); pg.mouse.move(x1, yy, steps=5); pg.mouse.up(); pg.wait_for_timeout(300)
    r = pg.evaluate("__app.S.ranges.A"); a_, z_ = __import__('datetime').date(2025, 1, 1) + __import__('datetime').timedelta(days=r[0]), __import__('datetime').date(2025, 1, 1) + __import__('datetime').timedelta(days=r[1])
    s_ = c[(c.date >= str(a_)) & (c.date <= str(z_))]; mm = pg.evaluate("__app.metrics(...__app.S.ranges.A)")
    check("brush drag created a new, shorter period", int(r[1] - r[0] + 1 < 365 and r[1] - r[0] + 1 > 5), 1); w(f"- brush drag selected {a_} -> {z_} ({r[1]-r[0]+1} days)"); check("brush-selected period human messages", mm["hum"], int((~s_.svc).sum())); check("brush-selected period service messages", mm["svc"], int(s_.svc.sum()))
    check("date input mirrors brush", pg.input_value("#d0"), str(a_)); pg.evaluate("__app.S.ranges.A=[0,364];__app.update()")
    # 4 city: Wrenford human mentions Aug (Finding 1 numbers)
    pg.click("input[name=lvl][value=institute]", force=True)
    pg.evaluate("__app.S.edge=null;__app.S.city=1;__app.S.acct.service=false;document.getElementById('acS').checked=false;__app.S.ranges.A=[__app.strDay('2025-08-01'),__app.strDay('2025-08-31')];__app.update()")
    wm = pg.evaluate("__app.metrics(...__app.S.ranges.A).cityMent"); hm = m.merge(c, on="conversation_id"); hm = hm[(hm.location_id == "L02") & (~hm.svc) & (hm.date >= "2025-08-01") & (hm.date <= "2025-08-31")]
    check("Wrenford human mentions in Aug (Finding 1: 123)", wm, len(hm)); check("Wrenford mentions 25-31 Aug", int(((hm.date >= "2025-08-25")).sum()), 98)
    pg.screenshot(path="outputs/screens/04_city_wrenford.png", full_page=True)
    # 5 map: trips into Wrenford (arrival), full year; click a real flow
    pg.evaluate("__app.S.ranges.A=[0,364];__app.S.acct.service=true;document.getElementById('acS').checked=true;__app.update()")
    nT = pg.evaluate("(()=>{let k=0;for(let i=0;i<__app.trips.person.length;i++)if(__app.passTrip(i,0,364))k++;return k})()"); check("trips into Wrenford by arrival date (full year)", nT, int((tr.destination_id == "L02").sum()))
    fl = pg.evaluate("__app.flowsData().flows[0]"); top = tr[tr.destination_id == "L02"].groupby("origin_id").size().sort_values(ascending=False)
    check("heaviest flow into Wrenford weight", fl["w"], int(top.iloc[0]))
    pg.query_selector_all("#map path.flow")[0].dispatch_event("click"); pg.wait_for_timeout(300)
    check("movement evidence trip legs", int(pg.inner_text("#evBody .kpi").split(" trip")[0].replace(",", "")), int(top.iloc[0])); w(f"- movement first row: {pg.query_selector_all('#evBody tbody tr')[0].inner_text()[:120]!r}")
    pg.screenshot(path="outputs/screens/05_flow_evidence.png", full_page=True)
    # 6 shipments units by receipt
    pg.click("input[name=mode][value=shipments]", force=True); pg.evaluate("__app.S.city=-1;__app.S.flow=null;__app.update()")
    f = pg.evaluate("__app.flowsData()"); check("shipment units, receipt date, full year", f["total"], int(sh.quantity.sum()))
    pg.click("input[name=sm][value=count]", force=True); check("shipment consignments", pg.evaluate("__app.flowsData().total"), len(sh))
    pg.click("input[name=df][value=dispatch]", force=True); check("shipments by dispatch date, Jan 1-31 consignments", pg.evaluate("(()=>{let k=0;for(let i=0;i<__app.ships.qty.length;i++)if(__app.passShip(i,0,30))k++;return k})()"), int(((sh.dispatch >= '2025-01-01') & (sh.dispatch <= '2025-01-31')).sum()))
    pg.screenshot(path="outputs/screens/06_shipments.png", full_page=True)
    # 7 country grouping: sums equal
    pg.click("input[name=grp][value=country]", force=True); pg.click("input[name=sm][value=units]", force=True); check("country-level shipment units total", pg.evaluate("__app.flowsData().total"), int(sh.quantity.sum()))
    pg.click("input[name=mode][value=trips]", force=True); pg.click("input[name=grp][value=city]", force=True)
    # 8 org filter narrows messages and trips
    pg.select_option("#orgSel", label=None, value="4"); pg.wait_for_timeout(200)
    inst = p[p.unit_id.isin(["U01", "U02"])].person_id; a_ = c[c.sender_id.isin(inst) | c.recipient_id.isin(inst)]
    t_ = tr[tr.person_id.isin(inst)]; check("org filter I01: messages (sender or recipient in branch)", pg.evaluate("__app.metrics(0,364).hum+__app.metrics(0,364).svc"), len(a_))
    check("org filter I01: trip legs by traveler unit", pg.evaluate("__app.metrics(0,364).trips"), len(t_)); pg.screenshot(path="outputs/screens/07_org_filter.png", full_page=True)
    pg.click("#reset"); pg.wait_for_timeout(200); check("reset restores totals", pg.evaluate("__app.metrics(0,364).hum+__app.metrics(0,364).svc"), len(c))
    # 9 events
    pg.click("#tabs button[data-tab=events]"); pg.evaluate("__app.selectEvent(__app.events.findIndex(e=>e.id==='E043'))"); pg.wait_for_timeout(300)
    check("E043 check-ins", pg.evaluate("__app.events.find(e=>e.id==='E043').checkins.length"), 57); check("E043 with arrival", pg.evaluate("__app.events.find(e=>e.id==='E043').checkins.filter(c=>c[1].length).length"), 44)
    check("E047 (drill) check-ins matched", pg.evaluate("__app.events.find(e=>e.id==='E047').checkins.filter(c=>c[1].length).length"), 4)
    pg.screenshot(path="outputs/screens/08_event.png", full_page=True)
    # 10 snapshot / tree
    pg.evaluate("__app.S.org=__app.orgs.findIndex(o=>o.id==='I01');__app.S.ranges.A=[0,__app.strDay('2025-06-30')];__app.update()")
    t = pg.inner_text("#orgInfo"); w(f"- org info (I01, snapshot 2025-06-30): {t[:420]!r}")
    mem = R("memberships"); ppl = set(p[p.unit_id.isin(['U01','U02'])].person_id); act = mem[mem.person_id.isin(ppl) & (mem.start <= '2025-06-30') & (mem.end.isna() | (mem.end > '2025-06-30'))]
    w(f"- source: I01 active members at 2025-06-30 by project: {act.groupby('project_id').person_id.nunique().to_dict()}; union {act.person_id.nunique()}")
    # 12 audit additions: clear buttons, topic filter in evidence panel, all-records movement list
    pg.click("#reset"); pg.evaluate("__app.S.city=0;__app.update()"); pg.click("#scope button:has-text('clear city')"); pg.wait_for_timeout(200); check("clear-city button clears city", pg.evaluate("__app.S.city"), -1)
    pg.click("#tabs button[data-tab=movement]"); pg.wait_for_timeout(200); check("movement tab with no selection lists every trip leg", int(pg.inner_text("#evBody .kpi").split(" trip")[0].replace(",", "")), len(tr))
    pg.click("#tabs button[data-tab=messages]"); pg.evaluate("__app.S.city=0;__app.update()"); pg.select_option("#evBody select", "2"); pg.wait_for_timeout(300)
    pa = m.merge(c, on="conversation_id").merge(R("tags"), on="conversation_id"); pa = pa[(pa.location_id == "L01") & (pa.topic == "field-operations")]
    check("evidence-panel topic filter (Port Alder, field-operations)", int(pg.inner_text("#evBody .kpi").split(" messages")[0].replace(",", "")), len(pa))
    check("sidebar checkbox follows evidence topic filter", pg.evaluate("[...document.querySelectorAll('#topics input')].map(c=>c.checked).join()"), "false,false,true,false")
    pg.click("#reset")
    # 11 timing
    tm = []
    for _ in range(5):
        t0 = time.time(); pg.evaluate("__app.S.topics.delete(2);__app.update();__app.S.topics.add(2);__app.update()"); tm.append(int((time.time() - t0) * 1000 / 2))
    w(f"- interaction time (full recompute of all views, 5 runs, ms): {tm}")
    w(f"- JS errors: {errs or 'none'}"); b.close()
w(f"\n**{len(fails)} failures**: {fails}"); open("outputs/06_test_log.md", "w").write(out.getvalue()); sys.exit(1 if fails or errs else 0)
