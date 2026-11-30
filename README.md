# FDV Assignment 3 - Global Connections Explorer
Deadline: 2 Dec 2026 23:59 PST. Dataset: 2025 archive (Assignment-3-Dataset.zip), see docs/Data-dictionary.md.
Put the CSVs in `data/` (not tracked by git), then run `python3 scripts/01_profile.py`.
## Phases
1. Validate and profile data (scripts/01_profile.py -> outputs/)
2. Choose two investigation questions from the data
3. Run investigations, record source IDs
4. Build D3 platform
5. Package and rehearse

## Run the analysis
```
pip install pandas
python3 scripts/01_profile.py      # validation and profile
python3 scripts/02_explore.py      # city measures, August service burst
python3 scripts/03_investigate.py  # tests for questions A and B
python3 scripts/04_checks.py       # follow-up checks
```
Docs: `docs/investigation_plan.md`, `docs/findings.md`. Results: `outputs/`. Status: phases 1-3 done; dashboard (D3) not built yet.
