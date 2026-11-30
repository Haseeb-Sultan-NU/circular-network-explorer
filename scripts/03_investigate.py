"""Phase 3: tests for Investigation A (mentions vs movement) and B (events vs arrivals).
Run from repo root: python3 scripts/03_investigate.py   Writes outputs/03_*.csv and outputs/03_investigate_log.md
Conventions: human = sender not a service account. Dates are UTC. Rates keep zero-mention messages in the denominator."""
import pandas as pd, numpy as np, io
R = lambda n: pd.read_csv(f"data/{n}.csv")
c, p, m, tr, sh, ev, at, loc = (R(n) for n in "conversations people mentions trips shipments events attendance locations".split())
out = io.StringIO()
def w(s=""): print(s); out.write(s + "\n")
svc = set(p[p.role == "service"].person_id); home = p.set_index("person_id").home_id
nm = loc.set_index("location_id").name; tier = loc.set_index("location_id").tier; ctry = loc.set_index("location_id").country_id
c["date"] = c.timestamp.str[:10]; c["month"] = c.timestamp.str[:7]; c["svc"] = c.sender_id.isin(svc)
H = c[~c.svc]                                    # human messages (denominator)
mh = m.merge(H[["conversation_id", "date", "month", "sender_id", "recipient_id"]], on="conversation_id")
w("# Phase 3 test log\n\n## A. Mentions vs movement")
# A1: two unequal windows -> rates
W = {"H1": ("2025-01-01", "2025-06-30"), "H2": ("2025-07-01", "2025-12-31")}
rows = []
for k, (a, b) in W.items():
    days = (pd.Timestamp(b) - pd.Timestamp(a)).days + 1
    hm = H[(H.date >= a) & (H.date <= b)]; mm = mh[(mh.date >= a) & (mh.date <= b)]
    t = tr[(tr.arrive >= a) & (tr.arrive <= b)]; s = sh[(sh.receipt >= a) & (sh.receipt <= b)]
    d = pd.DataFrame({"mentions_per_1000_human_msgs": mm.groupby("location_id").size() / len(hm) * 1000,
                      "trip_arrivals_per_day": t.groupby("destination_id").size() / days,
                      "ship_units_per_day": s.groupby("destination_id").quantity.sum() / days}).fillna(0)
    d.index.name = "location_id"; d["window"] = k; d["days"] = days; d["human_msgs"] = len(hm); rows.append(d.reset_index())
A1 = pd.concat(rows); A1["name"] = A1.location_id.map(nm); A1["tier"] = A1.location_id.map(tier); A1["country"] = A1.location_id.map(ctry)
A1.round(4).to_csv("outputs/03_A1_window_rates.csv", index=False)
w(f"- windows: H1 {W['H1']} = {rows[0].days.iloc[0]} days, H2 {W['H2']} = {rows[1].days.iloc[0]} days (rates used because lengths differ)")
for k in W:
    d = A1[A1.window == k].set_index("location_id")
    w(f"- {k}: Spearman(mention rate, trip arrivals/day)={d.mentions_per_1000_human_msgs.corr(d.trip_arrivals_per_day,method='spearman'):.2f}; (mention rate, ship units/day)={d.mentions_per_1000_human_msgs.corr(d.ship_units_per_day,method='spearman'):.2f}")
a, b = A1[A1.window == "H1"].set_index("location_id"), A1[A1.window == "H2"].set_index("location_id")
for col in ["mentions_per_1000_human_msgs", "trip_arrivals_per_day", "ship_units_per_day"]:
    w(f"- rank stability H1 vs H2, {col}: Spearman={a[col].corr(b[col],method='spearman'):.2f}")
# within tier
for t_ in ["hub", "secondary"]:
    d = A1[(A1.tier == t_)].groupby("location_id")[["mentions_per_1000_human_msgs", "trip_arrivals_per_day"]].mean()
    w(f"- within {t_} (n={len(d)}), full-year avg of window rates: Spearman(mention rate, trip arrivals/day)={d.iloc[:,0].corr(d.iloc[:,1],method='spearman'):.2f}")
# A2: concentration of mentions by sender
conc = []
for loc_id, g in mh.groupby("location_id"):
    vc = g.sender_id.value_counts()
    conc.append((loc_id, nm[loc_id], len(g), g.sender_id.nunique(), vc.iloc[0], round(vc.head(10).sum() / len(g) * 100, 2)))
conc = pd.DataFrame(conc, columns=["location_id", "name", "human_mentions", "distinct_senders", "top_sender_mentions", "top10_senders_share_pct"])
conc.to_csv("outputs/03_A2_sender_concentration.csv", index=False)
w(f"- A2 sender concentration: top-10-senders share ranges {conc.top10_senders_share_pct.min()}%..{conc.top10_senders_share_pct.max()}%; max single-sender mentions of one city={conc.top_sender_mentions.max()}")
# A3: are mentioned cities the senders' / recipients' home?
mh["s_home"] = mh.sender_id.map(home); mh["r_home"] = mh.recipient_id.map(home)
w(f"- A3 human mentions where sender home == mentioned city: {(mh.s_home==mh.location_id).mean()*100:.1f}%; recipient home == mentioned city: {(mh.r_home==mh.location_id).mean()*100:.1f}%")
for t_ in ["hub", "secondary"]:
    g = mh[mh.location_id.map(tier) == t_]
    exp = (p[~p.person_id.isin(svc)].home_id.map(tier) == t_).mean()
    w(f"  - {t_}: sender home==city {(g.s_home==g.location_id).mean()*100:.1f}%; sender home is a {t_} city {(g.s_home.map(tier)==t_).mean()*100:.1f}% vs {exp*100:.1f}% of people living in {t_} cities")
# A4: city-month spikes (Poisson z vs city's own expected share)
hm_month = H.groupby("month").size(); tot_share = hm_month / hm_month.sum()
cm = mh.groupby(["location_id", "month"]).agg(obs=("conversation_id", "size"), senders=("sender_id", "nunique")).reset_index()
cm = cm.set_index(["location_id", "month"]).reindex(pd.MultiIndex.from_product([loc.location_id, hm_month.index], names=["location_id", "month"]), fill_value=0).reset_index()
cm["exp"] = cm.location_id.map(mh.groupby("location_id").size()) * cm.month.map(tot_share)
cm["z"] = (cm.obs - cm.exp) / np.sqrt(cm.exp)
tm = tr.assign(month=tr.arrive.str[:7]).groupby(["destination_id", "month"]).size().rename("trip_arrivals")
cm = cm.merge(tm, left_on=["location_id", "month"], right_index=True, how="left").fillna({"trip_arrivals": 0})
cm["trip_monthly_avg_year"] = cm.location_id.map(lambda l: tr[tr.destination_id == l].shape[0] / 12)
cm["name"] = cm.location_id.map(nm); cm["tier"] = cm.location_id.map(tier)
cm.round(2).to_csv("outputs/03_A4_city_month_z.csv", index=False)
sp = cm[cm.z >= 3].sort_values("z", ascending=False)
w(f"- A4: {len(cm)} city-months; cells with z>=3: {len(sp)} (chance expectation about {len(cm)*0.00135:.1f}); z>=4: {(cm.z>=4).sum()}; z<=-3: {(cm.z<=-3).sum()}")
w("```\n" + sp[["name", "tier", "month", "obs", "exp", "z", "senders", "trip_arrivals", "trip_monthly_avg_year"]].round(2).to_string(index=False) + "\n```")
# A5: C01 secondary vs other secondaries - who travels, where from
sec = tr.assign(dtier=tr.destination_id.map(tier), dctry=tr.destination_id.map(ctry))
sec = sec[sec.dtier == "secondary"]
g = sec.groupby("dctry").agg(legs=("trip_id", "size"), travelers=("person_id", "nunique"), cities=("destination_id", "nunique"))
g["legs_per_city"] = g.legs / g.cities; g["legs_per_traveler"] = (g.legs / g.travelers).round(2)
g["from_hub_pct"] = sec.assign(h=sec.origin_id.map(tier) == "hub").groupby("dctry").h.mean().mul(100).round(1)
g["same_country_origin_pct"] = sec.assign(s=sec.origin_id.map(ctry) == sec.dctry).groupby("dctry").s.mean().mul(100).round(1)
g.to_csv("outputs/03_A5_secondary_arrivals_by_country.csv")
w("\n- A5 trip legs INTO secondary cities, by country:\n```\n" + g.round(2).to_string() + "\n```")
pu = sec.groupby(["dctry", "purpose"]).size().unstack(fill_value=0); w("- purpose mix into secondary cities by country:\n```\n" + pu.to_string() + "\n```")
w("\n## B. Events vs arrivals")
e2 = ev.copy(); e2["date"] = pd.to_datetime(e2.date); tr["arr"] = pd.to_datetime(tr.arrive)
ck = at.merge(e2, on="event_id"); ck["home"] = ck.person_id.map(home); ck["local"] = ck.home == ck.location_id
w(f"- events {len(ev)}: status {ev.status.value_counts().to_dict()}; check-ins {len(at)}; distinct attendees {at.person_id.nunique()}; local (home==venue) share {ck.local.mean()*100:.1f}%")
w(f"- attendee roles: {ck.person_id.map(p.set_index('person_id').role).value_counts().to_dict()}")
def match(pairs, lo, hi):
    """pairs: DataFrame person_id, location_id, date. True if the person has a trip arriving at that location within [date+lo, date+hi] days."""
    t = tr[["person_id", "destination_id", "arr"]].rename(columns={"destination_id": "location_id"})
    j = pairs.reset_index().merge(t, on=["person_id", "location_id"], how="left")
    j["hit"] = (j.arr >= j.date + pd.Timedelta(days=lo)) & (j.arr <= j.date + pd.Timedelta(days=hi))
    return j.groupby("index").hit.any()
rng = np.random.default_rng(42); pool = p[~p.person_id.isin(svc)].person_id.values
res = []
for lo, hi in [(-7, 0), (-3, 3), (-14, 0)]:
    ckp = ck[["event_id", "person_id", "location_id", "date", "status", "local"]].reset_index(drop=True)
    r_att = match(ckp, lo, hi)
    ctrl = ckp.copy(); ctrl["person_id"] = rng.choice(pool, len(ctrl)); r_ctl = match(ctrl, lo, hi)
    plc = ckp.copy(); plc["date"] = plc.date + pd.Timedelta(days=45); r_plc = match(plc, lo, hi)
    ckp["hit"] = r_att.reindex(ckp.index).values
    res.append((f"[{lo},{hi}]", len(ckp), int(ckp.hit.sum()), round(ckp.hit.mean() * 100, 1),
                round(r_ctl.mean() * 100, 2), round(r_plc.mean() * 100, 2),
                round(ckp[~ckp.local].hit.mean() * 100, 1), round(ckp[ckp.local].hit.mean() * 100, 1),
                round(ckp[ckp.status == "confirmed"].hit.mean() * 100, 1), round(ckp[ckp.status == "drill"].hit.mean() * 100, 1)))
    if (lo, hi) == (-7, 0): ckp.to_csv("outputs/03_B_checkin_trip_match_7d.csv", index=False)
B = pd.DataFrame(res, columns=["window_days_rel_event", "checkins", "with_arrival", "attendee_match_pct", "random_person_match_pct", "event_date_plus45_match_pct", "nonlocal_match_pct", "local_match_pct", "confirmed_match_pct", "drill_match_pct"])
B.to_csv("outputs/03_B_match_summary.csv", index=False)
w("```\n" + B.to_string(index=False) + "\n```")
w("- random_person = same venues and dates, attendee replaced by a random non-service person (seed 42); event_date_plus45 = same attendees, venue date shifted +45 days.")
# aggregate arrivals into venue city in 7 days before event vs the city's typical 8-day window
agg = []
for _, r in ev.iterrows():
    d0 = pd.Timestamp(r.date); t = tr[tr.destination_id == r.location_id]
    n_ev = ((t.arr >= d0 - pd.Timedelta(days=7)) & (t.arr <= d0)).sum()
    agg.append((r.event_id, r.location_id, r.date, r.kind, r.status, n_ev, round(len(t) / 365 * 8, 1)))
agg = pd.DataFrame(agg, columns=["event_id", "location_id", "date", "kind", "status", "arrivals_8d_to_event", "expected_8d_city_avg"])
agg["ratio"] = (agg.arrivals_8d_to_event / agg.expected_8d_city_avg).round(2)
agg.to_csv("outputs/03_B_event_arrival_uplift.csv", index=False)
w(f"- B aggregate: arrivals in the 8 days up to each event (all events) = {agg.arrivals_8d_to_event.sum()} vs {agg.expected_8d_city_avg.sum():.0f} expected from each venue's yearly average; ratio {agg.arrivals_8d_to_event.sum()/agg.expected_8d_city_avg.sum():.2f}; by kind:")
k = agg.groupby("kind")[["arrivals_8d_to_event", "expected_8d_city_avg"]].sum(); k["ratio"] = (k.iloc[:, 0] / k.iloc[:, 1]).round(2); w("```\n" + k.to_string() + "\n```")
w("- the drill event:\n```\n" + agg[agg.status == "drill"].to_string(index=False) + "\n```")
open("outputs/03_investigate_log.md", "w").write(out.getvalue())
