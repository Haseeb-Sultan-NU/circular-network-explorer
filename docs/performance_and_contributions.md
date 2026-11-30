# Load / interaction time, device, contributions

## Load and interaction time (full dataset)
- Device: HP 15s laptop, AMD Ryzen 5 4500U, Microsoft Edge. Full dataset: 218,291 messages, 13,618 trips, 2,250 shipments; 4.0 MB of data files in `web/data/`.
- Load (fetch + parse + first render of all views): 105 ms, read from the footer line of the page.
- One interaction (filter, brush or selection recomputes every view from the raw rows): 28 ms, read from the same footer line.
- Cross-check with the automated browser test (`scripts/06_test_dashboard.py`, headless Chrome on a Linux machine): load 110-116 ms, interactions 11-39 ms.

## Design notes
- Rate, not counts, whenever periods differ in length; mention rates use human messages as the denominator with zero-mention messages kept.
- Map shows the 40 heaviest routes only; the rest are in the evidence table (legend states the rule).
- Matrix is direction-aware (rows sender, columns recipient); service accounts only send. Option to hide the diagonal.
- Colors from a validated categorical palette (blue human, orange service, aqua trips, magenta shipments, violet mentions); every chart has a legend, tooltips and a table view; no dual axes.

## Contributions
| Member | Contribution |
|---|---|
| (name) | |
