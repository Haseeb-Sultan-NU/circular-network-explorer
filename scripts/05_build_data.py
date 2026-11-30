"""Step 1 of the dashboard: convert data/*.csv into compact files in web/data/ (read by the browser).
Run from repo root: python3 scripts/05_build_data.py
Nothing is dropped: every message, trip, shipment, event, check-in and membership row is kept.
Messages are stored as binary columns (12 bytes/message); ids are implicit (row i -> M{i+1:06d}) and asserted sequential."""
import pandas as pd, numpy as np, json, os, time
t0 = time.time(); R = lambda n: pd.read_csv(f"data/{n}.csv"); EPOCH = pd.Timestamp("2025-01-01", tz="UTC")
c, p, tg, m, tr, sh, ev, at, mb, org, loc, ctry, prj = (R(n) for n in "conversations people tags mentions trips shipments events attendance memberships organizations locations countries projects".split())
TOPICS = ["methods", "administration", "field-operations", "repair-passport"]
pid = {x: i for i, x in enumerate(p.person_id)}; lid = {x: i for i, x in enumerate(loc.location_id)}
uorg = org.reset_index(drop=True); oid = {x: i for i, x in enumerate(uorg.org_id)}
assert (c.conversation_id == ["M%06d" % (i + 1) for i in range(len(c))]).all() and c.timestamp.is_monotonic_increasing
assert (tr.trip_id == ["R%05d" % (i + 1) for i in range(len(tr))]).all() and (sh.shipment_id == ["S%05d" % (i + 1) for i in range(len(sh))]).all()
day = lambda s: ((pd.to_datetime(s, utc=True) - EPOCH).dt.days).astype(int)
# messages
assert len(tg) == len(c) and tg.conversation_id.is_unique and (tg.conversation_id.values == c.conversation_id.values).all()
tsec = ((pd.to_datetime(c.timestamp, utc=True) - EPOCH).dt.total_seconds()).astype("uint32").values
texts = list(dict.fromkeys(c.text)); tix = {t: i for i, t in enumerate(texts)}
loc_of = pd.Series(-1, index=c.conversation_id); loc_of[m.conversation_id.values] = m.location_id.map(lid).values
cols = [tsec, c.sender_id.map(pid).values.astype("uint16"), c.recipient_id.map(pid).values.astype("uint16"), c.text.map(tix).values.astype("uint16"),
        tg.topic.map({t: i for i, t in enumerate(TOPICS)}).values.astype("uint8"), loc_of.values.astype("int8")]
with open("web/data/messages.bin", "wb") as f:
    for a in cols: f.write(a.tobytes())
json.dump(texts, open("web/data/texts.json", "w"), separators=(",", ":"))
rolesl = ["staff", "technician", "coordinator", "fellow", "service"]
json.dump({"id": p.person_id.tolist(), "unit": p.unit_id.map(oid).tolist(), "home": p.home_id.map(lid).tolist(), "role": p.role.map({r: i for i, r in enumerate(rolesl)}).tolist()}, open("web/data/people.json", "w"), separators=(",", ":"))
tri = lambda df, a, b: dict(zip([a, b], [df[a].map(lid).tolist(), df[b].map(lid).tolist()]))
pur_t = ["clinic", "training", "administration"]; pur_s = ["clinic", "maintenance"]
json.dump({"person": tr.person_id.map(pid).tolist(), **tri(tr, "origin_id", "destination_id"), "depart": day(tr.depart).tolist(), "arrive": day(tr.arrive).tolist(), "purpose": tr.purpose.map({x: i for i, x in enumerate(pur_t)}).tolist()}, open("web/data/trips.json", "w"), separators=(",", ":"))
json.dump({**tri(sh, "origin_id", "destination_id"), "dispatch": day(sh.dispatch).tolist(), "receipt": day(sh.receipt).tolist(), "purpose": sh.purpose.map({x: i for i, x in enumerate(pur_s)}).tolist(), "qty": sh.quantity.tolist()}, open("web/data/shipments.json", "w"), separators=(",", ":"))
# events + check-ins with matched trips (same person, trip destination = venue, arrival 0..7 days before event date)
tr["_i"] = range(len(tr)); tr["arr"] = pd.to_datetime(tr.arrive); events = []
for _, e in ev.iterrows():
    d0 = pd.Timestamp(e.date); rows = []
    for pe in at[at.event_id == e.event_id].person_id:
        t = tr[(tr.person_id == pe) & (tr.destination_id == e.location_id) & (tr.arr >= d0 - pd.Timedelta(days=7)) & (tr.arr <= d0)]
        rows.append([pid[pe], t._i.tolist()])
    events.append({"id": e.event_id, "loc": lid[e.location_id], "day": int((d0 - pd.Timestamp("2025-01-01")).days), "kind": e.kind, "status": e.status, "checkins": rows})
json.dump(events, open("web/data/events.json", "w"), separators=(",", ":"))
json.dump([[pid[a], int(prj.project_id.tolist().index(b)), int(day(pd.Series([s]))[0]), -1 if pd.isna(e) else int(day(pd.Series([e]))[0])] for a, b, s, e in zip(mb.person_id, mb.project_id, mb.start, mb.end)], open("web/data/memberships.json", "w"), separators=(",", ":"))
json.dump({"n": len(c), "epoch": "2025-01-01", "days": 365, "topics": TOPICS, "roles": rolesl, "purposeTrip": pur_t, "purposeShip": pur_s,
           "countries": [{"id": a, "name": b} for a, b in zip(ctry.country_id, ctry.name)],
           "locations": [{"id": r.location_id, "name": r["name"], "country": r.country_id, "tier": r.tier, "lon": r.longitude, "lat": r.latitude} for _, r in loc.iterrows()],
           "orgs": [{"id": r.org_id, "parent": None if pd.isna(r.parent_id) else r.parent_id, "name": r["name"], "level": r.level} for _, r in uorg.iterrows()],
           "projects": [{"id": a, "name": b} for a, b in zip(prj.project_id, prj.name)],
           "counts": {"messages": len(c), "people": len(p), "trips": len(tr), "shipments": len(sh), "events": len(ev), "checkins": len(at), "memberships": len(mb), "mentions": len(m)}},
          open("web/data/meta.json", "w"), separators=(",", ":"))
tot = sum(os.path.getsize("web/data/" + f) for f in os.listdir("web/data"))
print(f"built in {time.time()-t0:.1f}s; web/data total {tot/1e6:.2f} MB;", {f: os.path.getsize('web/data/' + f) for f in sorted(os.listdir('web/data'))})
