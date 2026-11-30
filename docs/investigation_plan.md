# Investigation plan (two questions)

Data release: 2025 archive, `Assignment-3-Dataset.zip` (24,012 people rows incl. 12 service accounts; 218,291 messages). All numbers below come from `scripts/03_investigate.py` and `scripts/04_checks.py` (logs in `outputs/`). UTC dates throughout.

## Question A - Does attention in messages match movement on the ground?
**1. Comparison.** For each of the 24 cities, compare place mentions in human messages with trip arrivals and shipment receipts, in two windows (H1 = 1 Jan-30 Jun, 181 days; H2 = 1 Jul-31 Dec, 184 days) and per city-month. Outcome 1: mention rises are matched by arrivals. Outcome 2: they are not.

**2. What is counted.**
| Measure | Row | Date field | Denominator / unit |
|---|---|---|---|
| Mentions | one (conversation_id, location_id) row in `mentions`, joined to `conversations` | message `timestamp` (send time) | per 1,000 **human** messages in the window; zero-mention messages stay in the denominator |
| Trip arrivals | one leg in `trips`, by `destination_id` | `arrive` | legs per day (windows differ in length); legs per traveler is about 1.0 so legs ~ travelers |
| Shipments | one consignment in `shipments`, by `destination_id` | `receipt` | units (sum of `quantity`) per day |
Human = sender is not one of the 12 service accounts. Joins: conversations.conversation_id = mentions/tags.conversation_id; people.person_id; locations.location_id.

**3. Competing explanations and what would change our mind.**
- More messaging overall -> we use human-only rates. Result: rates, not counts, are compared.
- A few accounts repeat one place -> we check distinct senders and top-10 sender share (top-10 share is at most 4.39%; maximum for one sender in one city is 13 mentions; see `03_A2_sender_concentration.csv`). If one account drove a spike we would drop it.
- Service-account burst inflates totals -> excluded (human-only).
- Hubs are large on every measure (tier confound) -> we compare within tier.
- Mentions mean presence -> not assumed; only 3.6% of human mentions come from senders whose home city is the mentioned city.

**4. Views and controls.** Timeline (brush a UTC range, human vs service) -> map of arrivals/shipments (select a city; switch trips/shipments; labelled units) -> evidence panel (messages mentioning the city, filter by topic, search text; trip IDs). Reset button returns to the full-year overview; the same city and measure persist when the dates change.

**5. Test.** See `docs/findings.md` (Finding 1). Rank stability H1 vs H2, within-tier correlations, 288 city-month cells tested against a Poisson expectation, topic mix, and events as the comparison case.

## Question B - Do clinic events line up with arrivals of the people who check in?
**1. Comparison.** For each check-in, did that person have a completed trip arriving at the event's venue city in the days before the event? Compare by event kind (clinic, training, review, open-day), confirmed vs the drill, and against two controls.

**2. What is counted.** Row = one check-in (`attendance`) joined to `events` (venue, date, kind, status) and `people` (home). Match = a `trips` leg with same `person_id`, `destination_id` = venue, and `arrive` within 7 days before the event date. Counted per check-in (distinct person-event pairs). Controls: (a) same venue and date with a random non-service person (seed 42); (b) same attendees with the event date moved +45 days.

**3. Competing explanation.** Attendees may simply be local (home = venue) or travel for other reasons; check-ins and arrivals may coincide by chance in busy cities. We check local vs non-local, both controls, and the matched trips' stated purpose. A match is co-occurrence only; it cannot show why someone travelled. What would change our mind: if random persons or a shifted event date matched about as often as real attendees, or if all event kinds matched equally, the pattern would be generic and not tied to clinic events.

**4. Views and controls.** Evidence panel for an event: event row, its check-ins, each person's matched trip IDs; map filtered to the venue and the pre-event window; timeline set to the event date range. Reset returns to the overview.

**5. Test.** See `docs/findings.md` (Finding 2).

## Decision that changed after exploring the data
Planned: use all messages as the denominator for mention rates. Found (outputs/02_explore_log.md, section A and `02_mention_rate_pct.csv`): the 12 service accounts sent 7,146 messages in August versus 448-496 in every other month, almost all on 25-31 Aug (966 a day versus 16), which made hub-city mention rates fall from about 4.1% to about 3.0% for August with no change in human behaviour (human messages: 17,211 in Aug). Changed to: human-only denominators everywhere, with service messages shown separately on the timeline.
