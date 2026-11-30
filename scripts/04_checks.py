"""Phase 3b: follow-up checks on Phase 3 results. Run from repo root: python3 scripts/04_checks.py
Writes outputs/04_*.csv and outputs/04_checks_log.md"""
import pandas as pd, numpy as np, io
R = lambda n: pd.read_csv(f"data/{n}.csv")
c, p, m, tr, ev, at, loc = (R(n) for n in "conversations people mentions trips events attendance locations".split())
out = io.StringIO()
def w(s=""): print(s); out.write(s + "\n")
svc = set(p[p.role == "service"].person_id); nm = loc.set_index("location_id").name; tier = loc.set_index("location_id").tier; ctry = loc.set_index("location_id").country_id
c["date"] = c.timestamp.str[:10]; H = c[~c.sender_id.isin(svc)]
mh = m.merge(H[["conversation_id", "date"]], on="conversation_id"); mh["d"] = pd.to_datetime(mh.date)
ev["d"] = pd.to_datetime(ev.date); tr["arr"] = pd.to_datetime(tr.arrive)
w("# Phase 3b checks\n\n## B1. Check-in -> trip-arrival match by event kind (same person, same venue city, arrival within 7 days before event)")
ck = at.merge(ev, on="event_id"); t = tr.rename(columns={"destination_id": "location_id"})
j = ck.merge(t[["person_id", "location_id", "arr", "purpose", "trip_id"]], on=["person_id", "location_id"]); j["lag"] = (j.arr - j.d).dt.days
m7 = j[(j.lag >= -7) & (j.lag <= 0)]
w(f"- lag (arrival minus event date, days) of all matches within +-30 days: {j[j.lag.abs()<=30].lag.value_counts().sort_index().to_dict()}")
ck["hit"] = [(a, b) in set(zip(m7.event_id, m7.person_id)) for a, b in zip(ck.event_id, ck.person_id)]
k = ck.groupby("kind").hit.agg(match="sum", checkins="size"); k["pct"] = (k.match / k.checkins * 100).round(1); k.to_csv("outputs/04_B1_match_by_kind.csv")
w("```\n" + k.to_string() + "\n```")
s = ck.groupby("status").hit.agg(match="sum", checkins="size"); s["pct"] = (s.match / s.checkins * 100).round(1); w("- by status:\n```\n" + s.to_string() + "\n```")
ck["local"] = ck.person_id.map(p.set_index("person_id").home_id) == ck.location_id
cl = ck[ck.kind == "clinic"]; w("- clinic events only, local vs non-local attendees:\n```\n" + cl.groupby("local").hit.agg(match="sum", checkins="size").to_string() + "\n```")
pe = cl.groupby(["event_id", "location_id", "date", "status"]).hit.agg(match="sum", checkins="size").reset_index(); pe["city"] = pe.location_id.map(nm); pe["pct"] = (pe.match / pe.checkins * 100).round(1)
pe.to_csv("outputs/04_B1_clinic_events.csv", index=False); w("- per clinic event:\n```\n" + pe.to_string(index=False) + "\n```")
w("- matched trips: purposes " + str(m7.purpose.value_counts().to_dict()) + f"; distinct trip_ids {m7.trip_id.nunique()}")
w("\n## A6. Events in the cities/months where human mentions spiked (from 03_A4)")
for city, mon in [("Wrenford", "2025-08"), ("Wrenford", "2025-09"), ("Greywick", "2025-11"), ("Ashmill", "2025-10"), ("Old Orchard", "2025-11"), ("Rosethorn", "2025-10")]:
    lid = nm[nm == city].index[0]; e = ev[(ev.location_id == lid) & (ev.date.str[:7] == mon)]
    w(f"- {city} {mon}: events {e[['event_id','date','kind','status']].values.tolist() or 'none'}")
w("\n## A7. Daily human mentions of the venue city around events, relative to that city's own average day (1.0 = normal)")
tot_days = 365; rows = []
for _, r in ev.iterrows():
    g = mh[mh.location_id == r.location_id]; base = len(g) / tot_days
    for off in range(-14, 15):
        rows.append((r.event_id, r.kind, r.status, off, (g.d == r.d + pd.Timedelta(days=off)).sum() / base))
X = pd.DataFrame(rows, columns=["event_id", "kind", "status", "offset", "rel"])
piv = X.groupby(["kind", "offset"]).rel.mean().unstack(0).round(2); piv.to_csv("outputs/04_A7_mentions_around_events.csv")
w("```\n" + piv.loc[[-14, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3, 5, 7, 10, 14]].to_string() + "\n```")
w("- the drill event E047:\n```\n" + X[X.event_id == "E047"].set_index("offset").rel.round(2).loc[[-14, -7, -3, -1, 0, 1, 3, 7, 14]].to_string() + "\n```")
w("\n## A8. How much of the trip arrivals into secondary cities fall 1-3 days before a clinic event there?")
cev = ev[ev.kind == "clinic"]; rows = []
for lid in loc.location_id:
    tt = tr[tr.destination_id == lid]; ce = cev[cev.location_id == lid]
    near = tt.arr.apply(lambda a: ((ce.d - a).dt.days.between(1, 3)).any()) if len(ce) else pd.Series(False, index=tt.index)
    rows.append((lid, nm[lid], tier[lid], ctry[lid], len(ce), len(tt), int(near.sum()), len(tt) - int(near.sum())))
A8 = pd.DataFrame(rows, columns=["location_id", "name", "tier", "country", "clinic_events", "arrivals", "arrivals_1to3d_before_clinic", "arrivals_other"]); A8.to_csv("outputs/04_A8_arrivals_vs_clinics.csv", index=False)
sec = A8[A8.tier == "secondary"].groupby("country")[["clinic_events", "arrivals", "arrivals_1to3d_before_clinic", "arrivals_other"]].sum(); sec["other_per_city"] = (sec.arrivals_other / 3).round(0)
w("```\n" + sec.to_string() + "\n```")
w(f"- events per country (all kinds): {ev.assign(c=ev.location_id.map(ctry)).groupby('c').size().to_dict()}; clinic events per country: {cev.assign(c=cev.location_id.map(ctry)).groupby('c').size().to_dict()}")

w("\n## A9. Trip structure: who sends legs into secondary cities")
tr["o"] = tr.origin_id.map(nm); tr["dn"] = tr.destination_id.map(nm)
od = tr.groupby(["o", "dn"]).size().sort_values(ascending=False).head(12).rename("legs"); od.to_csv("outputs/04_A9_top_od_pairs.csv")
w("- top origin->destination pairs by legs:\n```\n" + od.to_string() + "\n```")
c01s = [l for l in loc.location_id if ctry[l] == "C01" and tier[l] == "secondary"]
x = tr[tr.destination_id.isin(c01s)]
w(f"- legs into the 3 C01 secondary cities: {len(x)}; from another C01 secondary: {x.origin_id.isin(c01s).mean()*100:.1f}%; from Port Alder: {(x.o=='Port Alder').mean()*100:.1f}%")
oth = [l for l in loc.location_id if ctry[l] != "C01" and tier[l] == "secondary"]
y = tr[tr.destination_id.isin(oth)]
w(f"- legs into the 15 other secondary cities: {len(y)}; origin is a secondary city in the same country: {(y.origin_id.map(tier).eq('secondary') & (y.origin_id.map(ctry) == y.destination_id.map(ctry))).mean()*100:.1f}%")
w("\n## A10. Topic mix of human messages mentioning the venue city, 10..3 days before clinic events vs the city's other days")
tg = R("tags"); mt = mh.merge(tg, on="conversation_id"); rows = []
for _, r in cev.iterrows():
    g = mt[mt.location_id == r.location_id]; win = g[(g.d >= r.d - pd.Timedelta(days=10)) & (g.d <= r.d - pd.Timedelta(days=3))]
    rows.append((r.event_id, nm[r.location_id], r.status, len(win), win.topic.value_counts(normalize=True).round(2).to_dict(), g[~g.index.isin(win.index)].topic.value_counts(normalize=True).round(2).to_dict()))
A10 = pd.DataFrame(rows, columns=["event_id", "city", "status", "window_mentions", "topic_mix_window", "topic_mix_other_days"]); A10.to_csv("outputs/04_A10_topic_mix.csv", index=False)
w("```\n" + A10.to_string(index=False) + "\n```")

w("\n## A11. Wrenford (L02) August: when did the human mentions happen?")
x = mt[mt.location_id == "L02"].copy(); a = x[x.date.str[:7] == "2025-08"]
w(f"- human mentions of Wrenford in Aug: {len(a)}; on 25-31 Aug: {(a.date>='2025-08-25').sum()}; before 25 Aug: {(a.date<'2025-08-25').sum()}; topic mix: {a.topic.value_counts(normalize=True).round(2).to_dict()}")
w(f"- daily counts 25-31 Aug: {a[a.date>='2025-08-25'].date.value_counts().sort_index().to_dict()}")
w(f"- Wrenford trip arrivals by month: {tr[tr.destination_id=='L02'].assign(m=lambda d: d.arrive.str[:7]).groupby('m').size().to_dict()}")
w(f"- events at Wrenford: {ev[ev.location_id=='L02'][['event_id','date','kind','status']].values.tolist()}")
open("outputs/04_checks_log.md", "w").write(out.getvalue())
