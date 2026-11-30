"""Phase 2: explore. Compare sources per city and explain the August service-account spike.
Run from repo root: python3 scripts/02_explore.py   Writes outputs/02_*.csv and outputs/02_explore_log.md"""
import pandas as pd, io
R = lambda n: pd.read_csv(f"data/{n}.csv")
c, p, tg, m, tr, sh, ev, at, loc = (R(n) for n in "conversations people tags mentions trips shipments events attendance locations".split())
out = io.StringIO()
def w(s=""): print(s); out.write(s + "\n")
svc = set(p[p.role == "service"].person_id)
c["month"] = c.timestamp.str[:7]; c["date"] = c.timestamp.str[:10]; c["svc"] = c.sender_id.isin(svc)
c = c.merge(tg, on="conversation_id")
w("# Phase 2 exploration log\n\n## A. August service-account spike")
s = c[c.svc]
w(f"- service messages per month: {s.groupby('month').size().to_dict()}")
aug = s[s.month == "2025-08"]
w(f"- Aug service senders: {aug.sender_id.value_counts().to_dict()}")
oth = s[s.month != "2025-08"].groupby("sender_id").size().div(11).round(1).to_dict()
w(f"- other-months avg per service sender: {oth}")
w(f"- Aug service msgs by day: {aug.groupby('date').size().to_dict()}")
w(f"- Aug service topics: {aug.topic.value_counts().to_dict()}; recipients distinct: {aug.recipient_id.nunique()} (other months: {s[s.month!='2025-08'].recipient_id.nunique()})")
w(f"- Aug service mentions: {aug.conversation_id.isin(m.conversation_id).sum()} of {len(aug)}")
w(f"- sample Aug texts: {aug.text.drop_duplicates().head(4).tolist()}")
w(f"- sample non-Aug service text: {s[s.month!='2025-08'].text.drop_duplicates().head(3).tolist()}")
# city measures
nm = loc.set_index("location_id").name
mm = m.merge(c[["conversation_id", "month", "svc", "sender_id"]], on="conversation_id")
city = pd.DataFrame({"mentions_all": mm.groupby("location_id").size(),
    "mentions_human": mm[~mm.svc].groupby("location_id").size(),
    "mentions_service": mm[mm.svc].groupby("location_id").size(),
    "distinct_senders": mm.groupby("location_id").sender_id.nunique(),
    "trip_arrivals": tr.groupby("destination_id").size(),
    "trip_departures": tr.groupby("origin_id").size(),
    "ship_receipts": sh.groupby("destination_id").size(),
    "ship_units_received": sh.groupby("destination_id").quantity.sum()}).fillna(0).astype(int)
e2 = ev.merge(at, on="event_id"); e2c = e2[e2.status == "confirmed"]
city["checkins_confirmed"] = e2c.groupby("location_id").size()
city["events"] = ev.groupby("location_id").size()
city = loc.set_index("location_id")[["name", "country_id", "tier"]].join(city).fillna(0)
city.to_csv("outputs/02_city_measures.csv")
w("\n## B. City measures, full year (outputs/02_city_measures.csv)\n```\n" + city.to_string() + "\n```")
num = city.drop(columns=["name", "country_id", "tier"])
w("\n## C. Spearman rank correlation between measures (24 cities)\n```\n" + num.corr(method="spearman").round(2).to_string() + "\n```")
w(f"- top5 by mentions: {city.sort_values('mentions_all',ascending=False).name.head(5).tolist()}")
w(f"- top5 by trip arrivals: {city.sort_values('trip_arrivals',ascending=False).name.head(5).tolist()}")
w(f"- top5 by shipment units: {city.sort_values('ship_units_received',ascending=False).name.head(5).tolist()}")
w(f"- top5 by check-ins: {city.sort_values('checkins_confirmed',ascending=False).name.head(5).tolist()}")
# monthly city series
tr["month"] = tr.arrive.str[:7]; sh["month"] = sh.receipt.str[:7]
ms = mm.groupby(["location_id", "month"]).size().rename("mentions").to_frame()
ms = ms.join(tr.groupby(["destination_id", "month"]).size().rename("trip_arrivals").rename_axis(["location_id", "month"]), how="outer")
ms = ms.join(sh.groupby(["destination_id", "month"]).quantity.sum().rename("ship_units").rename_axis(["location_id", "month"]), how="outer").fillna(0).astype(int)
ms.reset_index().assign(name=lambda d: d.location_id.map(nm)).to_csv("outputs/02_city_month.csv", index=False)
tot = c.groupby("month").size()
share = mm.groupby(["location_id", "month"]).size().unstack(fill_value=0)
share = (share / tot).mul(100).round(2)
share.insert(0, "name", share.index.map(nm))
w("\n## D. Mentions as % of ALL messages that month (zero-mention messages kept in denominator)\n```\n" + share.to_string() + "\n```")
share.to_csv("outputs/02_mention_rate_pct.csv")
open("outputs/02_explore_log.md", "w").write(out.getvalue())
