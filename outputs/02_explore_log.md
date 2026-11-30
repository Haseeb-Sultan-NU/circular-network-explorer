# Phase 2 exploration log

## A. August service-account spike
- service messages per month: {'2025-01': 496, '2025-02': 448, '2025-03': 496, '2025-04': 480, '2025-05': 496, '2025-06': 480, '2025-07': 496, '2025-08': 7146, '2025-09': 480, '2025-10': 496, '2025-11': 480, '2025-12': 496}
- Aug service senders: {'A02': 634, 'A08': 629, 'A11': 625, 'A09': 621, 'A03': 600, 'A04': 593, 'A07': 585, 'A12': 582, 'A05': 577, 'A06': 576, 'A10': 563, 'A01': 561}
- other-months avg per service sender: {'A01': 39.7, 'A02': 37.6, 'A03': 39.2, 'A04': 39.5, 'A05': 39.5, 'A06': 41.3, 'A07': 39.5, 'A08': 42.5, 'A09': 40.2, 'A10': 43.5, 'A11': 41.4, 'A12': 41.9}
- Aug service msgs by day: {'2025-08-01': 16, '2025-08-02': 16, '2025-08-03': 16, '2025-08-04': 16, '2025-08-05': 16, '2025-08-06': 16, '2025-08-07': 16, '2025-08-08': 16, '2025-08-09': 16, '2025-08-10': 16, '2025-08-11': 16, '2025-08-12': 16, '2025-08-13': 16, '2025-08-14': 16, '2025-08-15': 16, '2025-08-16': 16, '2025-08-17': 16, '2025-08-18': 16, '2025-08-19': 16, '2025-08-20': 16, '2025-08-21': 16, '2025-08-22': 16, '2025-08-23': 16, '2025-08-24': 16, '2025-08-25': 966, '2025-08-26': 966, '2025-08-27': 966, '2025-08-28': 966, '2025-08-29': 966, '2025-08-30': 966, '2025-08-31': 966}
- Aug service topics: {'administration': 7146}; recipients distinct: 6140 (other months: 4745)
- Aug service mentions: 1001 of 7146
- sample Aug texts: ['Access check completed', 'Renewal queued', 'Scheduled notice delivered', 'Renewal queued Filed under: Millhaven.']
- sample non-Aug service text: ['Access check completed Filed under: Elswick.', 'Access check completed', 'Scheduled notice delivered Reference office: Crown Quay.']

## B. City measures, full year (outputs/02_city_measures.csv)
```
                     name country_id       tier  mentions_all  mentions_human  mentions_service  distinct_senders  trip_arrivals  trip_departures  ship_receipts  ship_units_received  checkins_confirmed  events
location_id                                                                                                                                                                                                      
L01            Port Alder        C01        hub          8651            8576                75              4953           2257              958            206                 1138                 0.0     0.0
L02              Wrenford        C01  secondary           778             718                60               687            604             1258             60                  300               151.0     4.0
L03              Greywick        C01  secondary           730             654                76               638            624             1249             60                  296                87.0     4.0
L04              Stonebay        C01  secondary           686             598                88               575            572             1249             61                  292                54.0     2.0
L05            Crown Quay        C02        hub          8767            8693                74              5025           1218              367            170                  853               120.0     3.0
L06             Millhaven        C02  secondary           644             564                80               548            329              609             74                  359                37.0     1.0
L07             Rosethorn        C02  secondary           713             633                80               606            349              603             74                  386                74.0     2.0
L08               Elswick        C02  secondary           655             583                72               561            334              615             64                  379                41.0     2.0
L09            North Mere        C03        hub          8559            8480                79              5005           1190              333            191                 1022                44.0     3.0
L10               Bracken        C03  secondary           639             555                84               543            302              562             54                  261                 0.0     0.0
L11             Sedgeport        C03  secondary           709             650                59               629            338              541             55                  236                32.0     1.0
L12            Larkbridge        C03  secondary           680             610                70               578            276              565             63                  351                 0.0     0.0
L13           Lake Vesper        C04        hub          8657            8580                77              5016           1106              297            196                 1079                22.0     1.0
L14               Ashmill        C04  secondary           737             644                93               622            300              481             73                  406                98.0     3.0
L15          Bramble Quay        C04  secondary           648             591                57               571            267              503             70                  281                14.0     1.0
L16             Low Heath        C04  secondary           642             578                64               552            253              530             64                  329               100.0     4.0
L17            Southpoint        C05        hub          8618            8560                58              5026            959              254            190                  907                 0.0     0.0
L18              New Kiln        C05  secondary           677             600                77               579            259              425             61                  296                38.0     1.0
L19               Red Fen        C05  secondary           697             615                82               589            265              398             55                  264                60.0     2.0
L20           Old Orchard        C05  secondary           699             635                64               617            293              478             67                  370               103.0     3.0
L21          Cape Lantern        C06        hub          8592            8511                81              5020            826              236            186                  975                71.0     3.0
L22            Clearbrook        C06  secondary           631             569                62               555            228              376             48                  279                18.0     1.0
L23             High Dune        C06  secondary           640             579                61               563            244              342             52                  210                23.0     2.0
L24           Willow Head        C06  secondary           633             561                72               543            225              389             56                  382                68.0     4.0
```

## C. Spearman rank correlation between measures (24 cities)
```
                     mentions_all  mentions_human  mentions_service  distinct_senders  trip_arrivals  trip_departures  ship_receipts  ship_units_received  checkins_confirmed  events
mentions_all                 1.00            0.98              0.13              0.96           0.87            -0.15           0.71                 0.67                0.22    0.08
mentions_human               0.98            1.00             -0.01              0.98           0.81            -0.22           0.63                 0.61                0.18    0.07
mentions_service             0.13           -0.01              1.00             -0.02           0.19             0.08           0.17                 0.21                0.18    0.07
distinct_senders             0.96            0.98             -0.02              1.00           0.79            -0.30           0.60                 0.57                0.17    0.07
trip_arrivals                0.87            0.81              0.19              0.79           1.00             0.05           0.69                 0.62                0.05   -0.05
trip_departures             -0.15           -0.22              0.08             -0.30           0.05             1.00          -0.20                -0.26                0.11    0.01
ship_receipts                0.71            0.63              0.17              0.60           0.69            -0.20           1.00                 0.89                0.01   -0.07
ship_units_received          0.67            0.61              0.21              0.57           0.62            -0.26           0.89                 1.00                0.13    0.10
checkins_confirmed           0.22            0.18              0.18              0.17           0.05             0.11           0.01                 0.13                1.00    0.90
events                       0.08            0.07              0.07              0.07          -0.05             0.01          -0.07                 0.10                0.90    1.00
```
- top5 by mentions: ['Crown Quay', 'Lake Vesper', 'Port Alder', 'Southpoint', 'Cape Lantern']
- top5 by trip arrivals: ['Port Alder', 'Crown Quay', 'North Mere', 'Lake Vesper', 'Southpoint']
- top5 by shipment units: ['Port Alder', 'Lake Vesper', 'North Mere', 'Cape Lantern', 'Southpoint']
- top5 by check-ins: ['Wrenford', 'Crown Quay', 'Old Orchard', 'Low Heath', 'Ashmill']

## D. Mentions as % of ALL messages that month (zero-mention messages kept in denominator)
```
month                name  2025-01  2025-02  2025-03  2025-04  2025-05  2025-06  2025-07  2025-08  2025-09  2025-10  2025-11  2025-12
location_id                                                                                                                          
L01            Port Alder     3.94     4.36     4.11     4.14     4.01     4.10     4.09     3.04     3.73     4.18     4.07     4.16
L02              Wrenford     0.31     0.29     0.33     0.29     0.35     0.31     0.28     0.66     0.51     0.26     0.23     0.32
L03              Greywick     0.31     0.28     0.26     0.35     0.33     0.28     0.29     0.36     0.33     0.28     0.61     0.35
L04              Stonebay     0.23     0.29     0.34     0.31     0.29     0.28     0.32     0.43     0.30     0.32     0.29     0.34
L05            Crown Quay     3.89     4.21     3.94     4.44     4.19     4.05     4.20     3.31     4.19     4.12     4.03     3.90
L06             Millhaven     0.31     0.36     0.21     0.33     0.27     0.32     0.27     0.36     0.33     0.25     0.37     0.18
L07             Rosethorn     0.32     0.31     0.25     0.27     0.29     0.42     0.30     0.39     0.35     0.47     0.27     0.25
L08               Elswick     0.30     0.33     0.29     0.24     0.28     0.29     0.26     0.36     0.39     0.32     0.22     0.30
L09            North Mere     4.17     3.83     4.13     3.85     4.16     4.21     4.05     3.08     4.10     4.07     3.93     3.77
L10               Bracken     0.32     0.23     0.23     0.32     0.30     0.29     0.22     0.36     0.26     0.32     0.35     0.26
L11             Sedgeport     0.38     0.32     0.38     0.23     0.34     0.32     0.32     0.38     0.28     0.30     0.37     0.28
L12            Larkbridge     0.32     0.22     0.30     0.27     0.29     0.33     0.31     0.45     0.26     0.32     0.32     0.28
L13           Lake Vesper     4.20     4.14     4.06     3.95     3.86     4.00     4.17     3.12     4.29     3.98     4.05     4.08
L14               Ashmill     0.32     0.38     0.32     0.25     0.27     0.38     0.27     0.40     0.29     0.56     0.32     0.26
L15          Bramble Quay     0.29     0.22     0.28     0.26     0.27     0.36     0.25     0.39     0.26     0.35     0.29     0.30
L16             Low Heath     0.29     0.25     0.27     0.28     0.35     0.27     0.31     0.39     0.28     0.26     0.23     0.32
L17            Southpoint     4.01     4.25     4.05     3.95     3.88     4.09     4.33     2.98     4.05     4.12     4.01     4.04
L18              New Kiln     0.29     0.25     0.30     0.36     0.33     0.30     0.29     0.36     0.32     0.32     0.35     0.22
L19               Red Fen     0.32     0.36     0.29     0.28     0.29     0.32     0.33     0.42     0.29     0.30     0.28     0.32
L20           Old Orchard     0.28     0.35     0.28     0.29     0.36     0.30     0.32     0.34     0.22     0.26     0.49     0.37
L21          Cape Lantern     3.99     3.92     4.21     3.75     4.34     3.93     3.99     3.05     3.96     4.18     4.02     4.20
L22            Clearbrook     0.27     0.26     0.34     0.35     0.27     0.23     0.29     0.35     0.27     0.30     0.30     0.20
L23             High Dune     0.33     0.26     0.34     0.27     0.33     0.29     0.30     0.29     0.35     0.30     0.24     0.22
L24           Willow Head     0.30     0.26     0.24     0.27     0.29     0.33     0.27     0.40     0.24     0.29     0.26     0.28
```
