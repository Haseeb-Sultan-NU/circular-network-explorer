# Findings (each number reproducible with `python3 scripts/03_investigate.py` and `scripts/04_checks.py`)

## Finding 1 - Place mentions jump ahead of clinic events, and travel follows (sources: messages, tags, events, trips)
**Filters.** Human messages only (sender not a service account); mentions of one city; city-month cells (24 cities x 12 months = 288).
**Counts.**
- 6 city-months have human mentions far above that city's expected level (Poisson z >= 3; about 0.4 expected by chance): Wrenford Aug (z 8.12) and Sep (3.49), Greywick Nov (6.61), Ashmill Oct (5.61), Old Orchard Nov (4.23), Rosethorn Oct (3.94). Source: `outputs/03_A4_city_month_z.csv`.
- The archive has exactly 5 clinic events (E043 Wrenford 17 Sep, E044 Rosethorn 8 Oct, E045 Ashmill 22 Oct, E046 Old Orchard 12 Nov, E047 Greywick 19 Nov, a drill). All 5 fall in a spike city-month. Source: `outputs/04_checks_log.md` (A6).
- Trip arrivals in those months were higher than the city's monthly average: Greywick Nov 103 vs 52, Ashmill Oct 74 vs 25, Old Orchard Nov 58 vs 24.4, Rosethorn Oct 68 vs 29.1, Wrenford Sep 101 vs 50.3.
- In the 10..3 days before each clinic event, 75-91% of human mentions of that city carry the topic field-operations, versus 19-29% on the city's other days (`outputs/04_A10_topic_mix.csv`). Averaged over the 5 clinic events, daily mentions of the venue city are 7.9x and 8.7x the city's normal day at 7 and 5 days before the event (`outputs/04_A7_mentions_around_events.csv`); other event kinds stay roughly between 0.6x and 1.5x.
- Mentions are not concentrated in a few accounts: top-10 senders account for 1.17%-4.39% of a city's human mentions; Wrenford Aug has 110 distinct senders for 123 mentions.
**Rates across windows.** Rank correlation between mention rate (per 1,000 human messages) and trip arrivals per day over the 24 cities: 0.61 (H1) and 0.83 (H2); ranks are stable between windows for mentions (0.82), trip arrivals (0.93) and shipment units (0.63). Within hubs (n=6) 0.43, within secondary cities (n=18) 0.57. The most-mentioned city is Crown Quay (8,767 mentions) but the most trip arrivals and shipment units go to Port Alder (2,257 arrivals; 1,138 units).
**Alternative interpretations / limits.**
- Only 5 clinic events; the 7.9x/8.7x figures are an average of 5 and are noisy (the same series is 0.56x at -10 days and 0.57x at -3 days).
- Wrenford in August is not explained: 98 of its 123 human mentions fall on 25-31 Aug (13-15 a day), the same week as the service-account burst, with no event row and only 43 arrivals that month (average 50). We do not know why.
- A mention is not a visit: only 3.6% of human mentions come from senders whose home is the mentioned city.
- This shows timing, not cause. We cannot say whether messages led to travel or both followed a plan.
**Does it hold? (comparison cases).** Open-day, review and training events show no such mention surge (0.6x-1.5x of a normal day), so the pattern is specific to the 5 clinic events. Using human-only denominators removes the service-account burst as an explanation. A different grouping (hubs vs secondary cities, windows H1/H2) leaves the rank order of cities stable (0.82-0.93 for mentions and trips).
**Source IDs.** Messages: M151947, M152041, M152069 (field-operations mentions of Wrenford in 7-14 Sep; 45 such messages, e.g. "Please share any changes to equipment staging with the team. Site listed: Wrenford."). Trips arriving in Wrenford 14-16 Sep (51 legs): R09336, R09337, R09338, R09339, ... Events: E043, E044, E045, E046, E047. Unexplained week: M135487, M135680, M136101, M136203 (4 of the 98 human mentions of Wrenford on 25-31 Aug).
**Reproduce in the dashboard.** Events & check-ins tab -> click E043 (selects Wrenford) -> click preset Sep -> read the strip under the timeline and the compare table (5.0 mentions per 1,000 human messages, 89 of 17,650) -> Messages tab, topic = field-operations -> Trips & shipments tab.

## Finding 2 - Clinic check-ins match a trip arrival 1-3 days earlier; other event kinds do not (sources: attendance, events, trips, people)
**Filters.** Check-in matched to a trip with the same person, destination = event venue, arrival 0-7 days before the event date.
**Counts.** 168 of 1,259 check-ins (13.3%) match, but the overall figure hides the split: clinic 167 of 217 (77.0%); training 1 of 447 (0.2%); open-day 0 of 401; review 0 of 194. All 168 matched trips have purpose clinic. The 168 matches arrive 3 days (59), 2 days (56) or 1 day (52) before the event, plus one at 7 days; this is why widening the window to 14 days, or to +-3 days, changes nothing. Per clinic event: E043 44/57, E044 38/47, E045 46/59, E046 35/50, E047 (drill) 4/4.
**Controls.** Replacing the attendee with a random non-service person: 0.16% match; moving the event date +45 days: 0.08% (all event kinds pooled; `outputs/03_B_match_summary.csv`).
**Aggregate view.** Arrivals into a venue city in the 8 days up to the event: clinic events 255 vs 47.5 expected from the venue's yearly average (5.4x); open-day 1.0x; review 1.2x; training 0.8x (`outputs/03_B_event_arrival_uplift.csv`).
**Drill.** E047 (Greywick, 19 Nov) is flagged `drill` but its 4 check-ins all match a trip, and 58 arrivals came into Greywick in the 8 days up to it (13.7 expected): in the ledger it looks like a real clinic.
**Alternative interpretations / limits.**
- 50 of 217 clinic check-ins (23%) have no matching trip. Local attendees may not need to travel (but 8 of 10 local clinic attendees do match), or the ledger is incomplete ("a sparse ledger").
- Check-in and arrival co-occurring does not show why anyone travelled, who carried equipment, or a causal chain.
- Only 5 clinic events: the 77% rests on 217 check-ins from 5 venues.
- Training, review and open-day events show no arrival pattern, so absence of a trip should not be read as absence of travel.
**Does it hold?** Yes on every variant tried: windows of [-7,0], [-3,3] and [-14,0] days all give the same 168 matches; non-clinic kinds stay at about 0%; both controls stay below 0.2%; local and non-local clinic attendees match at similar rates (8/10 and 159/207).
**Source IDs.** E043 matches: R09336 (P16790), R09337 (P21216), R09338 (P15354), R09339 (P16417), ... 44 trips; 13 E043 check-ins with no trip, e.g. P07776, P09250, P01373. E047 (drill): R11900 (P03059), R11959 (P05728), R12013 (P21780), R12014 (P11388).
**Reproduce.** `outputs/03_B_checkin_trip_match_7d.csv` has one row per check-in with `hit`; `outputs/04_B1_clinic_events.csv` per clinic event. In the dashboard: Events & check-ins tab -> click E043 -> the table lists each check-in with its matched trip ID.

## Displayed numbers checked against source rows
`scripts/06_test_dashboard.py` drives the dashboard in a real browser and recomputes each displayed number from the CSVs with pandas; results in `outputs/06_test_log.md` (message totals, period rates after a real brush drag, the busiest matrix cell and its first message ID, trips into Wrenford and the heaviest flow, shipment units/consignments by receipt and dispatch date, country totals, organization filter, E043/E047 matches, project membership at a snapshot date, topic filter, no-selection record list).

## Open items (not explained by the data so far)
1. Wrenford 25-31 Aug mention burst (above).
2. The 3 C01 secondary cities receive 600 trip legs each versus 232-337 for secondary cities in other countries (`03_A5`). Only 98 of 1,800 arrive 1-3 days before a clinic event, so events do not explain it. Their structure differs: 55.9% of arrivals come from another C01 secondary city (the 3 cities exchange about 330 legs per pair) versus 47.9% from a same-country secondary for other countries, and about 680 legs each go to Port Alder. We have not found a reason.
3. Event kinds other than clinic show no relation to arrivals; we have not examined what drives open-day, review or training attendance.
