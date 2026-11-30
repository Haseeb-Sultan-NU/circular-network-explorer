# Requirements checklist (assignment PDF vs this repo)

| Requirement (PDF) | Where it is met | Verified |
|---|---|---|
| D3 SVG view / data-driven interaction | all views are D3 v7 SVG (`web/app.js`, d3 bundled in `web/lib/`) | yes |
| Communication network: institute/unit level, direction kept, select a connection, count, messages and endpoints | directed matrix, Institute/Unit toggle; click a cell -> count, distinct senders/recipients, top endpoints, message rows with sender and recipient IDs | test log: busiest cell U20->U20 = 12,663, first row M000024 |
| Organization tree: three levels, open/select, units and project affiliations, snapshot date, distinct people | collapsible tree with display-only root; unit list and project table with snapshot date | I01 at 2025-06-30: 89/68/62/56, union 250 |
| Flow map: directions, trip and shipment modes, city vs country, label weight and date field, mentions separate | arrowed flows, Trips/Shipments, City/Country, unit and date labels, circles = mentions | totals match CSVs (13,618 legs; 11,651 units; 2,250 consignments) |
| Timeline: human vs service, UTC date range, rates for unequal windows | stacked areas, brush plus date inputs, per-day rates in the compare table | brush drag test |
| Evidence: messages for a relationship, IDs for a flow, topic filter and text search, event and check-ins | Messages / Trips & shipments / Events tabs; topic select and search | "clinic" search = 393; topic filter = 1,625 |
| Date range applies to all time-dependent views; keep group and measure when changing period; show dates and date fields | one active period drives all views; A/B compare; scope bar and unit lines name each date field | yes |
| Selection changes another view | tree -> matrix, trips and timeline; matrix cell -> messages; city -> matrix, strip, map, evidence | yes |
| Reset, visible clear for selections, explicit empty state | Reset all, Esc, clear buttons in the scope bar, empty messages in each view | clear-city and empty-matrix tests |
| Dense view: aggregate first, state the cap, keep a way to inspect records | map shows 40 heaviest routes, legend states it; Trips & shipments tab lists all records | no-selection list = 13,618 |
| Source files, working platform, start instructions, data release, build script, full dataset | repo; README; `serve.py`; `scripts/05_build_data.py`; 218,291 messages loaded | yes |
| Two-question plan, annotated changed decision | `docs/investigation_plan.md` | yes |
| Two findings: filters, counts or rates, source IDs, one multi-source with alternative reading | `docs/findings.md` | numbers reproduced in `outputs/` |
| Load / interaction time, device, contributions | `docs/performance_and_contributions.md` | load measured on demo laptop (105 ms); **TO DO: one interaction time, laptop model, member contributions (left empty for the group)** |
| Submit a specific commit or ZIP by 2 Dec 2026 23:59 PST | note the final commit hash; check the course announcement for where | **TO DO** |
