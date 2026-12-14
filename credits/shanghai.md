# Shanghai International Circuit

The Shanghai environment is an original, procedural interpretation of the circuit. The cover is a render from Pitwall GP. The game does not use a scanned track or a third-party game model.

## Geometry and venue

- The [2026 FIA event maps](https://www.fia.com/system/files/decision-document/2026_chinese_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_battery_containment_area_and_red_zone.pdf) on pages 2 and 3 informed the direction of travel, corner sequence, sector lengths, straight-mode markers, pit route and garage order. A hand-fitted set of curves was sampled at roughly 5 m intervals, then locally smoothed. The origin is on the control line, with +Z pointing towards Turn 1. The driver sees negative X on the right.
- [Formula 1 Chinese Grand Prix](https://www.formula1.com/en/racing/2026/china) gives the race length and schedule. This simulation retains the shared FP1, FP2, FP3, knockout qualifying and race format. The real event used a Sprint weekend.
- [Shanghai spectator plan](https://www.coloma.it/images/F1E-China-2026-Circuit-Map.pdf) informed the position and orientation of the main, B, E, H and K stands, public paths and paddock. The bridge profiles, roof openings, satellite stands and team buildings draw on [Tilke's architecture portfolio](https://tilke.de/wp-content/uploads/2025/05/2025-Tilke-Portfolio-Architecture-LQ-1.pdf#page=32).
- Reference photos include the [Shanghai starting straight](https://sport.sky.it/formula-1/2025/03/22/formula-1-griglia-di-partenza-gp-cina-2025-shanghai), [circuit turns](https://www.the-race.com/content/images/2026/03/XPB_1400523_HiRes.jpg), [garage](https://media.formula1.com/image/upload/c_lfill%2Cw_3392/q_auto/v1740000001/fom-website/2026/China/GettyImages-2266575204.webp) and [helmet relative to the chassis](https://cdn-image.as-web.jp/2026/01/24071729/2026-SF26shakedown-Lec-Fer1.jpg).
- Elevation, track width, speed targets, kerbs, runoffs, access gates, trees, service roads, buildings and other details are estimates for the simulation. The public map is schematic. The models and timings should not be used as surveyed data.

## Weather

The local data includes resampled and unit-adjusted [OpenF1 observations for meeting 1280](https://api.openf1.org/v1/weather?meeting_key=1280) from sessions 11235, 11236, 11240, 11241 and 11245. FP2 and FP3 use the corresponding Sprint qualifying and Sprint time slots. Cloud amount, rainfall intensity and water film thickness are modelled. See [OpenF1](https://openf1.org/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The game turns off active aero across the field when rain is detected on the circuit. This is a gameplay setting. Weather presets do not change local time or sunset.
