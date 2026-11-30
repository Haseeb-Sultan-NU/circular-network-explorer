# Phase 1 profile log

## Row counts and nulls
- attendance: 1259 rows; nulls: none
- conversations: 218291 rows; nulls: none
- countries: 6 rows; nulls: none
- events: 47 rows; nulls: none
- locations: 24 rows; nulls: none
- memberships: 3310 rows; nulls: {'end': 3054}
- mentions: 64082 rows; nulls: none
- organizations: 40 rows; nulls: {'parent_id': 4}
- people: 24012 rows; nulls: none
- projects: 4 rows; nulls: none
- shipments: 2250 rows; nulls: none
- tags: 218291 rows; nulls: none
- trips: 13618 rows; nulls: none

## Integrity
- roles: {'staff': 12458, 'technician': 5362, 'fellow': 4295, 'coordinator': 1885, 'service': 12}
- duplicate person_id: 0; duplicate conversation_id: 0
- orphan sender/recipient: 0/0; self-messages: 0
- timestamp range: 2025-01-01T00:12:38Z .. 2025-12-31T23:59:50Z
- channels: {'direct': 205801, 'renewal-monitor': 12490}
- messages sent by service accounts: 12490; received by service accounts: 0
- tags per message: {1: 218291}; topics: {'methods': 103084, 'administration': 72673, 'field-operations': 35651, 'repair-passport': 6883}
- messages with a place mention: 64082 (29.4%); mention rows: 64082
- trips: 13618; arrive<depart: 0; purposes: {'clinic': 6836, 'training': 4055, 'administration': 2727}
- shipments: 2250; units: 11651; receipt<dispatch: 0
- events status: {'confirmed': 46, 'drill': 1}; check-ins by status: {'confirmed': 1255, 'drill': 4}
- org levels: {'unit': 24, 'institute': 12, 'consortium': 4}; memberships with blank end: 3054; start range 2025-01-01..2025-07-01

## Messages per month (outputs/01_monthly_messages.csv)
```
  month  messages  service  human
2025-01     18192      496  17696
2025-02     16311      448  15863
2025-03     18049      496  17553
2025-04     17323      480  16843
2025-05     17499      496  17003
2025-06     17029      480  16549
2025-07     17700      496  17204
2025-08     24357     7146  17211
2025-09     18130      480  17650
2025-10     19097      496  18601
2025-11     16703      480  16223
2025-12     17901      496  17405
```
