# Archive data dictionary

CSV files use UTF-8, a header row, comma delimiters and CSV quoting. All IDs are opaque strings. Dates are ISO calendar dates in UTC and message timestamps have second precision ending in Z. Distinct messages may have the same timestamp. Blank is allowed only for an organization root's parent and a membership's unrecorded end. The observation window is [2025-01-01, 2026-01-01). Data are synthetic and represent a partial activity archive.

| File | Row grain and key | Fields and joins |
|---|---|---|
| countries | One fictional country, country_id | name |
| locations | One fictional city, location_id | country_id → countries, name, tier (hub or secondary), longitude and latitude in decimal degrees |
| organizations | One organizational node, org_id | parent_id → organizations, name, level (consortium, institute, unit). Roots are consortia. Add a display-only federation root if desired. |
| people | One person or service account, person_id | unit_id → organizations at unit level, home_id → locations, role (staff, technician, coordinator, fellow, service) |
| projects | One project, project_id | name |
| memberships | One membership interval, (person_id, project_id, start) | person_id → people, project_id → projects, start inclusive, end exclusive. Empty end means ongoing through the observation window. |
| conversations | One directed message, conversation_id | sender_id and recipient_id → people, timestamp, channel (direct, renewal-monitor), text. Both accounts are endpoints; timestamp refers to send time. |
| tags | One assigned topic per message, (conversation_id, topic) | conversation_id → conversations, topic (methods, administration, field-operations, repair-passport). Assigned topic and literal wording can differ. |
| mentions | One extracted place reference per listed message, (conversation_id, location_id) | conversation_id → conversations, location_id → locations. Unlisted messages have no extracted place reference. |
| trips | One completed trip leg by one person, trip_id | person_id → people, origin_id and destination_id → locations, depart and arrive, purpose (clinic, training, administration) |
| shipments | One received equipment consignment, shipment_id | origin_id and destination_id → locations, dispatch and receipt, purpose (clinic, maintenance), quantity (positive integer equipment units) |
| events | One scheduled occurrence, event_id | location_id → locations, date, kind (clinic, training, review, open-day), status (confirmed or drill). A drill may have real check-ins. |
| attendance | One recorded check-in, (event_id, person_id) | event_id → events, person_id → people. The event supplies venue/date. |

## Reading relationships correctly

- Aggregate messages as directed sender → recipient count. Internal aggregate messages count once. An undirected matrix is acceptable if declared and its two directions are traceable. If grouping by geography from account homes, label the result as communication between account bases.
- A trip line represents a completed leg between logged cities. Count legs or distinct travelers and label the choice. A shipment line represents received equipment. Count consignments or sum units. State whether dispatch/departure or receipt/arrival anchors the window. Do not combine these measures into a single flow weight. Fictional coordinates are supplied for a point map. Use a projection with clear geography and direction cues. Real-world boundaries are irrelevant and no fictional borders are observed.
- Join events by venue and date and attendance by event ID. Joining a trip to attendance requires person and location matching plus an explicit time window. A chronological match is evidence of co-occurrence, and cannot establish motive, who transported equipment, or a causal chain. Absence of a trip may reflect a local attendee or incomplete records. This is a sparse ledger and cannot reconstruct continuous itineraries.
- The reporting tree and memberships answer different questions. Project membership can overlap. Use sets for unique counts and disclose aggregation by union or intersection. Service accounts appear in communications and should be handled explicitly in totals.
- To combine text and relationships, join by conversation ID and keep zero-mention rows when computing overall message rates. Never infer a visit from text or a sender's home city. Show source row IDs and denominator with evidence.
