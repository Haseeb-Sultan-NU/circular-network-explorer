# How each view works (for explaining and tracing a measure in the demo)

All data are loaded once (`web/data/`, built by `scripts/05_build_data.py`). Every interaction recomputes every view from the raw rows in `web/app.js`; nothing is pre-aggregated except the dictionary-coded message columns.

| View | What one mark means | Data and filter | Function in `app.js` |
|---|---|---|---|
| Timeline | one day: human (blue) and service (orange, stacked) messages sent that UTC day | all messages passing the sidebar filters (accounts, topics, org, country); the brush sets the period | `computeMask` (filters) then `renderTimeline` |
| Matrix cell | messages sent from sender group (row) to recipient group (column), in the period | sender and recipient unit from `people.unit_id`, grouped to institute or unit; direction kept; messages inside one group count once | `renderMatrix` |
| Org tree | consortium > institute > unit; selecting a node keeps messages where sender or recipient is in the branch and trips whose traveler is in it | `organizations` parent links; `setBranch` | `renderTree`, `renderOrgInfo` |
| Project counts | distinct people active on the snapshot date (end of the active period): start <= date < end, blank end = ongoing | `memberships` joined to people in the branch; union across projects counted once | `renderOrgInfo` |
| Map line | trip legs (or equipment units / consignments) from origin node to destination node, in the period, by the chosen date field | `trips.arrive` or `trips.depart`; `shipments.receipt` or `.dispatch`; cap 40 heaviest routes | `passTrip`, `passShip`, `flowsData`, `drawMap` |
| Map circle | place mentions in messages in the period (a message-text measure, not travel) | `mentions` joined by conversation ID | `renderMap` |
| Evidence: messages | the rows behind the selected matrix cell and/or city | same filters plus text search | `messageRows`, `renderEvidence` |
| Evidence: trips/shipments | the rows behind the selected flow or city (all rows in scope when nothing is selected) | `passTrip` / `passShip` | `renderMovement` |
| Evidence: events | check-ins of an event with matched trips: same person, trip destination = venue, arrival 0-7 days before the event date | built in `scripts/05_build_data.py` | `renderEvents` |
| Compare periods | rates per day for periods A and B under the same filters; mention rate = human mentions of the city per 1,000 human messages (zero-mention messages stay in the denominator) | `metrics(a, b)` | `renderCompare` |

To trace one number end to end, pick Test 2 in the demo script: click a map line -> `S.flow` is set -> `renderMovement` lists rows where `passTrip` is true and origin/destination nodes match -> the count equals the line weight -> compare with `trips.csv` (`destination_id`, `arrive`).
