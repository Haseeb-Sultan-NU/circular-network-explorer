# Load / interaction time, device, contributions

## Measured (automated, `scripts/06_test_dashboard.py`)
- Device: headless Google Chrome on a Linux cloud container (not the demo laptop). Full dataset: 218,291 messages, 13,618 trips, 2,250 shipments; 4.0 MB of data files in `web/data/`.
- Load (fetch + parse + first render of all five views): about 110-116 ms (fetch 62-68 ms, parse 80-87 ms).
- One interaction (filter, brush, selection) recomputes every view from raw rows: 11-39 ms (5 runs: 15, 39, 18, 11, 17 ms).
- **To do on the demo laptop:** open the page and read the line "Load … ms · last interaction … ms" at the bottom of the left panel; write the numbers and the laptop model here: ______

## Design notes
- Rate, not counts, whenever periods differ in length; mention rates use human messages as the denominator with zero-mention messages kept.
- Map shows the 40 heaviest routes only; the rest are in the evidence table (legend states the rule).
- Matrix is direction-aware (rows sender, columns recipient); service accounts only send. Option to hide the diagonal.
- Colors from a validated categorical palette (blue human, orange service, aqua trips, magenta shipments, violet mentions); every chart has a legend, tooltips and a table view; no dual axes.

## Contributions
| Member | Contribution |
|---|---|
| (name) | |
