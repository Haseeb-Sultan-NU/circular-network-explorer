# Live demonstration script (every number below was checked against the CSVs by `scripts/06_test_dashboard.py`)

Start: `python3 serve.py` (or double-click `start.bat`), the page opens at http://localhost:8000/index.html. The footer of the left panel shows load and interaction time.

## 1. Compare two periods (same group and measure)
1. Click preset **Aug 25–31** (period A). Click **Define period B (copy of A)** (period B becomes active), then click preset **Aug 1–24**.
2. Read **Compare periods**. Period A (7 days): 4,251 human messages = 607.3/day and 6,762 service messages = 966.0/day. Period B (24 days): 12,960 human = 540.0/day and 384 service = 16.0/day. Rates per day, because the lengths differ.
3. Tick off "Service accounts" in the sidebar: the timeline and the table now show human activity only; period A and B keep the same filters.
4. Select a city on the map (e.g. Wrenford): the table adds "mentions per 1,000 human messages" for both periods with the counts.

## 2. Follow a map flow to its source records
1. Reset all. Trips, Arrival date, City. Click the node **Wrenford** (direction = Into city). The map shows 604 trip legs in 21 routes.
2. Click the thickest line (Port Alder → Wrenford): the evidence panel opens on "Trips & shipments": 213 trip legs with trip IDs, traveler, dates, purpose. The first row is R00043.
3. Switch to **Shipments**, **Receipt date**, **Units**: 11,651 units in total (2,250 consignments); choose Country to group.

## 3. Check an interpretation with linked views
**Finding 1** (mentions rise before clinics): Reset. Select Wrenford; the strip under the timeline shows daily mentions vs trip arrivals with dashed event lines. Brush Sep: 89 human mentions, E043 (clinic, 17 Sep) listed on the strip. Open the Messages tab with the city selected, search "clinic" or look at topic = field-operations only (untick the other topics).
**Finding 2** (clinic check-ins match a trip arrival): Evidence tab **Events & check-ins**, click E043: 44 of 57 check-ins have a trip arriving at Wrenford 0-7 days before; matched trip IDs are listed (e.g. P04514 → R09384). E047 is the drill: 4 of 4.
**Network**: "Who writes to whom", switch to Unit level and click the busiest cell U20→U20: 12,663 messages, first row M000024. Tick "Hide messages inside one group" to see links between different groups; select an institute in the tree to restrict links to it.
**Org tree**: select Meridian Lab, set period A to end 2025-06-30: project table shows 89 / 68 / 62 / 56 distinct people and 250 in any project (union; projects overlap).
Press **Esc** or **Reset all** to clear selections.
