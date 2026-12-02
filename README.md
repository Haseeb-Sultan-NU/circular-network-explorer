# Circular Network Explorer (FDV Assignment 3)

Group: Haseeb Sultan (22i-0874), Abdul Basit (22i-0866), Talha Araiz (22i-0796)
Interactive D3 dashboard that traces who talked, who traveled, and what shipped across a fictional repair-clinic network. It compares messages, trips, shipments and event check-ins, and every number links back to its source rows.

**Data release:** 2025 archive supplied with Assignment 3 (`Assignment-3-Dataset.zip`, 13 CSVs; see `docs/Data-dictionary.md`). All entities and geography are fictional.

## Run it (needs only Python 3, no installs)
```
python3 serve.py            # opens http://localhost:8000/index.html      (Windows: double-click start.bat)
```
`web/data/` already holds the full dataset in compact form, so the dashboard runs straight from this repo. D3 v7 is bundled in `web/lib/` (works offline).

## Rebuild the data / re-run the analysis (needs the CSVs in `data/` and `pip install pandas`)
```
python3 scripts/05_build_data.py       # CSVs -> web/data/ (all rows kept)
python3 scripts/01_profile.py ... 04_checks.py   # profiling, comparisons, findings tests -> outputs/
pip install playwright && python3 scripts/06_test_dashboard.py   # browser test: dashboard numbers vs CSVs
```
## What is where
- `web/` the platform (index.html, app.js, style.css). Views: timeline with brush (human vs service), organization tree, direction-aware message matrix, geographic flow map (trips / shipments), evidence panel (messages, trip & shipment IDs, event check-ins), period A/B comparison.
- `docs/investigation_plan.md` two-question plan; `docs/findings.md` two findings with counts and source IDs; `docs/demo_script.md` steps for the live demo; `docs/performance_and_contributions.md`; `docs/Report.docx` combined report.
- `outputs/` every result file referenced in the docs; `outputs/06_test_log.md` the browser verification; `outputs/screens/` screenshots.
