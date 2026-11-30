# Phase 3 test log

## A. Mentions vs movement
- windows: H1 ('2025-01-01', '2025-06-30') = 181 days, H2 ('2025-07-01', '2025-12-31') = 184 days (rates used because lengths differ)
- H1: Spearman(mention rate, trip arrivals/day)=0.61; (mention rate, ship units/day)=0.51
- H2: Spearman(mention rate, trip arrivals/day)=0.83; (mention rate, ship units/day)=0.60
- rank stability H1 vs H2, mentions_per_1000_human_msgs: Spearman=0.82
- rank stability H1 vs H2, trip_arrivals_per_day: Spearman=0.93
- rank stability H1 vs H2, ship_units_per_day: Spearman=0.63
- within hub (n=6), full-year avg of window rates: Spearman(mention rate, trip arrivals/day)=0.43
- within secondary (n=18), full-year avg of window rates: Spearman(mention rate, trip arrivals/day)=0.57
- A2 sender concentration: top-10-senders share ranges 1.17%..4.39%; max single-sender mentions of one city=13
- A3 human mentions where sender home == mentioned city: 3.6%; recipient home == mentioned city: 3.8%
  - hub: sender home==city 3.6%; sender home is a hub city 21.3% vs 24.9% of people living in hub cities
  - secondary: sender home==city 4.0%; sender home is a secondary city 78.7% vs 75.1% of people living in secondary cities
- A4: 288 city-months; cells with z>=3: 6 (chance expectation about 0.4); z>=4: 4; z<=-3: 0
```
       name      tier   month  obs   exp    z  senders  trip_arrivals  trip_monthly_avg_year
   Wrenford secondary 2025-08  123 60.05 8.12      110             43                  50.33
   Greywick secondary 2025-11   99 51.55 6.61       99            103                  52.00
    Ashmill secondary 2025-10  101 58.21 5.61      101             74                  25.00
Old Orchard secondary 2025-11   80 50.06 4.23       79             58                  24.42
  Rosethorn secondary 2025-10   87 57.21 3.94       86             68                  29.08
   Wrenford secondary 2025-09   89 61.58 3.49       89            101                  50.33
```

- A5 trip legs INTO secondary cities, by country:
```
       legs  travelers  cities  legs_per_city  legs_per_traveler  from_hub_pct  same_country_origin_pct
dctry                                                                                                  
C01    1800       1742       3         600.00               1.03          37.0                     90.4
C02    1012        989       3         337.33               1.02          33.6                     74.6
C03     916        894       3         305.33               1.02          33.2                     74.8
C04     820        797       3         273.33               1.03          34.1                     71.0
C05     817        800       3         272.33               1.02          31.1                     68.9
C06     697        688       3         232.33               1.01          31.1                     64.3
```
- purpose mix into secondary cities by country:
```
purpose  administration  clinic  training
dctry                                    
C01                 299    1070       431
C02                 179     592       241
C03                 161     503       252
C04                 127     489       204
C05                 146     480       191
C06                 111     415       171
```

## B. Events vs arrivals
- events 47: status {'confirmed': 46, 'drill': 1}; check-ins 1259; distinct attendees 1223; local (home==venue) share 4.8%
- attendee roles: {'staff': 676, 'technician': 268, 'fellow': 239, 'coordinator': 76}
```
window_days_rel_event  checkins  with_arrival  attendee_match_pct  random_person_match_pct  event_date_plus45_match_pct  nonlocal_match_pct  local_match_pct  confirmed_match_pct  drill_match_pct
               [-7,0]      1259           168                13.3                     0.16                         0.08                13.3             13.3                 13.1            100.0
               [-3,3]      1259           168                13.3                     0.00                         0.16                13.3             13.3                 13.1            100.0
              [-14,0]      1259           168                13.3                     0.00                         0.16                13.3             13.3                 13.1            100.0
```
- random_person = same venues and dates, attendee replaced by a random non-service person (seed 42); event_date_plus45 = same attendees, venue date shifted +45 days.
- B aggregate: arrivals in the 8 days up to each event (all events) = 741 vs 533 expected from each venue's yearly average; ratio 1.39; by kind:
```
          arrivals_8d_to_event  expected_8d_city_avg  ratio
kind                                                       
clinic                     255                  47.5   5.37
open-day                   236                 233.5   1.01
review                     121                  98.5   1.23
training                   129                 153.8   0.84
```
- the drill event:
```
event_id location_id       date   kind status  arrivals_8d_to_event  expected_8d_city_avg  ratio
    E047         L03 2025-11-19 clinic  drill                    58                  13.7   4.23
```
