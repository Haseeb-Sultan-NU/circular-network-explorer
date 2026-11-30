"""Phase 1: validate and profile the archive. Run from repo root: python3 scripts/01_profile.py
Writes outputs/01_profile_log.md and outputs/01_monthly_messages.csv. Only reads data/*.csv."""
import pandas as pd, io
names = "attendance conversations countries events locations memberships mentions organizations people projects shipments tags trips".split()
d = {n: pd.read_csv(f"data/{n}.csv") for n in names}
out = io.StringIO()
def w(s=""): print(s); out.write(s + "\n")
w("# Phase 1 profile log\n\n## Row counts and nulls")
for k, v in d.items():
    nn = v.isna().sum(); nn = nn[nn > 0].to_dict()
    w(f"- {k}: {len(v)} rows; nulls: {nn or 'none'}")
p, c, t, m, tr, sh, e, a, o, mb = (d[k] for k in "people conversations tags mentions trips shipments events attendance organizations memberships".split())
svc = set(p[p.role == "service"].person_id)
w("\n## Integrity")
w(f"- roles: {p.role.value_counts().to_dict()}")
w(f"- duplicate person_id: {p.person_id.duplicated().sum()}; duplicate conversation_id: {c.conversation_id.duplicated().sum()}")
w(f"- orphan sender/recipient: {(~c.sender_id.isin(p.person_id)).sum()}/{(~c.recipient_id.isin(p.person_id)).sum()}; self-messages: {(c.sender_id==c.recipient_id).sum()}")
w(f"- timestamp range: {c.timestamp.min()} .. {c.timestamp.max()}")
w(f"- channels: {c.channel.value_counts().to_dict()}")
w(f"- messages sent by service accounts: {c.sender_id.isin(svc).sum()}; received by service accounts: {c.recipient_id.isin(svc).sum()}")
w(f"- tags per message: {t.groupby('conversation_id').size().value_counts().to_dict()}; topics: {t.topic.value_counts().to_dict()}")
w(f"- messages with a place mention: {m.conversation_id.nunique()} ({m.conversation_id.nunique()/len(c):.1%}); mention rows: {len(m)}")
w(f"- trips: {len(tr)}; arrive<depart: {(tr.arrive<tr.depart).sum()}; purposes: {tr.purpose.value_counts().to_dict()}")
w(f"- shipments: {len(sh)}; units: {sh.quantity.sum()}; receipt<dispatch: {(sh.receipt<sh.dispatch).sum()}")
w(f"- events status: {e.status.value_counts().to_dict()}; check-ins by status: {a.merge(e,on='event_id').status.value_counts().to_dict()}")
w(f"- org levels: {o.level.value_counts().to_dict()}; memberships with blank end: {mb.end.isna().sum()}; start range {mb.start.min()}..{mb.start.max()}")
c["month"] = c.timestamp.str[:7]
c["is_service"] = c.sender_id.isin(svc)
mm = c.groupby("month").agg(messages=("conversation_id", "size"), service=("is_service", "sum")).reset_index()
mm["human"] = mm.messages - mm.service
mm.to_csv("outputs/01_monthly_messages.csv", index=False)
w("\n## Messages per month (outputs/01_monthly_messages.csv)\n```\n" + mm.to_string(index=False) + "\n```")
open("outputs/01_profile_log.md", "w").write(out.getvalue())
