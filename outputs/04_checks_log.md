# Phase 3b checks

## B1. Check-in -> trip-arrival match by event kind (same person, same venue city, arrival within 7 days before event)
- lag (arrival minus event date, days) of all matches within +-30 days: {-22: 1, -20: 1, -7: 1, -3: 59, -2: 56, -1: 52, 1: 1}
```
          match  checkins   pct
kind                           
clinic      167       217  77.0
open-day      0       401   0.0
review        0       194   0.0
training      1       447   0.2
```
- by status:
```
           match  checkins    pct
status                           
confirmed    164      1255   13.1
drill          4         4  100.0
```
- clinic events only, local vs non-local attendees:
```
       match  checkins
local                 
False    159       207
True       8        10
```
- per clinic event:
```
event_id location_id       date    status  match  checkins        city   pct
    E043         L02 2025-09-17 confirmed     44        57    Wrenford  77.2
    E044         L07 2025-10-08 confirmed     38        47   Rosethorn  80.9
    E045         L14 2025-10-22 confirmed     46        59     Ashmill  78.0
    E046         L20 2025-11-12 confirmed     35        50 Old Orchard  70.0
    E047         L03 2025-11-19     drill      4         4    Greywick 100.0
```
- matched trips: purposes {'clinic': 168}; distinct trip_ids 168

## A6. Events in the cities/months where human mentions spiked (from 03_A4)
- Wrenford 2025-08: events none
- Wrenford 2025-09: events [['E029', '2025-09-23', 'review', 'confirmed'], ['E043', '2025-09-17', 'clinic', 'confirmed']]
- Greywick 2025-11: events [['E032', '2025-11-03', 'open-day', 'confirmed'], ['E047', '2025-11-19', 'clinic', 'drill']]
- Ashmill 2025-10: events [['E045', '2025-10-22', 'clinic', 'confirmed']]
- Old Orchard 2025-11: events [['E046', '2025-11-12', 'clinic', 'confirmed']]
- Rosethorn 2025-10: events [['E044', '2025-10-08', 'clinic', 'confirmed']]

## A7. Daily human mentions of the venue city around events, relative to that city's own average day (1.0 = normal)
```
kind    clinic  open-day  review  training
offset                                    
-14       1.88      0.79    1.22      1.17
-10       0.56      0.88    1.03      1.06
-7        7.91      0.91    1.22      0.76
-5        8.65      0.96    1.06      1.03
-3        0.57      0.78    0.99      0.83
-2        1.12      0.95    1.09      1.19
-1        1.55      0.72    1.07      1.24
 0        1.02      0.86    1.34      0.79
 1        1.12      0.97    1.20      0.81
 2        1.12      1.03    0.73      1.19
 3        0.79      1.32    1.18      0.66
 5        0.44      0.96    0.86      1.13
 7        0.86      0.87    0.65      1.05
 10       0.56      1.51    1.01      0.94
 14       1.44      0.76    0.62      1.18
```
- the drill event E047:
```
offset
-14    1.67
-7     5.58
-3     0.56
-1     2.79
 0     2.23
 1     0.56
 3     2.23
 7     2.23
 14    0.56
```

## A8. How much of the trip arrivals into secondary cities fall 1-3 days before a clinic event there?
```
         clinic_events  arrivals  arrivals_1to3d_before_clinic  arrivals_other  other_per_city
country                                                                                       
C01                  2      1800                            98            1702           567.0
C02                  1      1012                            42             970           323.0
C03                  0       916                             0             916           305.0
C04                  1       820                            48             772           257.0
C05                  1       817                            36             781           260.0
C06                  0       697                             0             697           232.0
```
- events per country (all kinds): {'C01': 10, 'C02': 8, 'C03': 4, 'C04': 9, 'C05': 6, 'C06': 10}; clinic events per country: {'C01': 2, 'C02': 1, 'C04': 1, 'C05': 1}

## A9. Trip structure: who sends legs into secondary cities
- top origin->destination pairs by legs:
```
o             dn         
Wrenford      Port Alder     700
Greywick      Port Alder     681
Stonebay      Port Alder     664
Elswick       Crown Quay     334
Millhaven     Crown Quay     315
Larkbridge    North Mere     312
Rosethorn     Crown Quay     307
Bracken       North Mere     299
Sedgeport     North Mere     298
Low Heath     Lake Vesper    283
Ashmill       Lake Vesper    275
Bramble Quay  Lake Vesper    263
```
- legs into the 3 C01 secondary cities: 1800; from another C01 secondary: 55.9%; from Port Alder: 34.4%
- legs into the 15 other secondary cities: 4262; origin is a secondary city in the same country: 47.9%

## A10. Topic mix of human messages mentioning the venue city, 10..3 days before clinic events vs the city's other days
```
event_id        city    status  window_mentions                                                                             topic_mix_window                                                                         topic_mix_other_days
    E043    Wrenford confirmed               55                          {'field-operations': 0.82, 'methods': 0.11, 'administration': 0.07}  {'methods': 0.37, 'administration': 0.3, 'field-operations': 0.29, 'repair-passport': 0.03}
    E044   Rosethorn confirmed               52  {'field-operations': 0.75, 'administration': 0.13, 'methods': 0.1, 'repair-passport': 0.02}  {'methods': 0.45, 'administration': 0.3, 'field-operations': 0.23, 'repair-passport': 0.02}
    E045     Ashmill confirmed               57 {'field-operations': 0.86, 'methods': 0.07, 'administration': 0.05, 'repair-passport': 0.02} {'methods': 0.42, 'administration': 0.34, 'field-operations': 0.22, 'repair-passport': 0.03}
    E046 Old Orchard confirmed               48                            {'field-operations': 0.79, 'administration': 0.1, 'methods': 0.1}  {'methods': 0.45, 'administration': 0.33, 'field-operations': 0.2, 'repair-passport': 0.03}
    E047    Greywick     drill               53                          {'field-operations': 0.91, 'methods': 0.08, 'administration': 0.02} {'methods': 0.45, 'administration': 0.32, 'field-operations': 0.19, 'repair-passport': 0.03}
```

## A11. Wrenford (L02) August: when did the human mentions happen?
- human mentions of Wrenford in Aug: 123; on 25-31 Aug: 98; before 25 Aug: 25; topic mix: {'field-operations': 0.72, 'methods': 0.13, 'administration': 0.13, 'repair-passport': 0.02}
- daily counts 25-31 Aug: {'2025-08-25': 13, '2025-08-26': 14, '2025-08-27': 15, '2025-08-28': 15, '2025-08-29': 14, '2025-08-30': 13, '2025-08-31': 14}
- Wrenford trip arrivals by month: {'2025-01': 21, '2025-02': 23, '2025-03': 23, '2025-04': 22, '2025-05': 47, '2025-06': 65, '2025-07': 35, '2025-08': 43, '2025-09': 101, '2025-10': 70, '2025-11': 76, '2025-12': 78}
- events at Wrenford: [['E005', '2025-07-13', 'open-day', 'confirmed'], ['E029', '2025-09-23', 'review', 'confirmed'], ['E042', '2025-05-09', 'training', 'confirmed'], ['E043', '2025-09-17', 'clinic', 'confirmed']]
