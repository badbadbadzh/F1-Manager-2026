# Monaco map credits

## Streets, buildings and shoreline

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
The derived geographical data in `src/monaco-buildings.js` and
`src/monaco-coast.js` is available under the
[Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/).
The same licence applies to the route coordinates derived from OpenStreetMap.
The data arrays are distributed in source form alongside the renderer.

* The [Geofabrik Monaco extract](https://download.geofabrik.de/europe/monaco.html)
  dated 12 December 2026 supplied the local streets, coastline, building
  footprints, mapped heights and green spaces.
* [OpenFreeMap](https://openfreemap.org/) © [OpenMapTiles](https://openmaptiles.org/)
  supplied OpenStreetMap building outlines across the French border. The source
  was the planet archive `20261122_124456_pt` at zoom 14, columns 8528–8530
  and rows 5973–5974.

The local map uses approximate metre offsets east and south from 7.42° E,
43.736° N. Source outlines were filtered, simplified, projected and rounded.
The building data uses decimetres and the side streets use metres. The
renderer estimates missing heights, adds its own facades, roofs, trees and
landmark details, and adjusts footprints for race barriers and access.
The scene represents a racing simulation and is unsuitable for navigation.

## Relief

[Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/),
[Terrarium tile 12/2132/1493](https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/2132/1493.png),
sampled at sixteenth-metre increments. The terrain heights are separate from
the OpenStreetMap data.

Europe terrain data produced using Copernicus data and information funded by
the European Union - EU-DEM layers. Global GMTED2010 and SRTM terrain data
courtesy of the U.S. Geological Survey.

## Architectural references

The [Yacht Club de Monaco](https://www.ycm.mc/en/club-house/building-architecture/),
[Hôtel de Paris Monte-Carlo](https://fr.montecarlosbm-corporate.com/wp-content/uploads/2019/10/press-kit-monte-carlo-societe-des-bains-de-mer-hotel-de-paris-monte-carlo-2019.pdf)
and the Prince's Palace on the Rock provided visual references. The meshes and
facade textures for these landmarks are generated locally by the game.

## Race weekend and imagery

* The street route follows [OpenStreetMap relation 148194](https://www.openstreetmap.org/relation/148194), resampled for the simulation. The [FIA event map and pit drawings](https://www.fia.com/system/files/decision-document/2026_monaco_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_and_red_zone.pdf) informed the timing marks and pits.
* The [2026 Monaco Grand Prix](https://www.formula1.com/en/racing/2026/monaco) schedule and [Straight Mode restrictions](https://www.formula1.com/en/latest/article/explained-why-active-aero-will-not-be-used-at-the-monaco-grand-prix.4nLtpjM9ZTUbPBQLmeAbj4) provided the race format. The cars use the manager's own tyre and pace simulation.
* [OpenF1 meeting 1286](https://api.openf1.org/v1/weather?meeting_key=1286) and [Open-Meteo historical weather](https://open-meteo.com/en/docs/historical-weather-api) supply observed weather. Values are interpolated for local session time. Weather data is credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
* The resized weekend photograph in `src/monaco.jpg` is [Monaco panoramic view](https://commons.wikimedia.org/wiki/File:Monaco_panoramic_view.jpg) by Artur Borowski. The image remains available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## Incident recovery

The [FIA emergency exits map](https://www.fia.com/system/files/decision-document/2026_monaco_grand_prix_-_competition_notes_-_circuit_map_pit_lane_drawing_emergency_exits_map_and_red_zone.pdf) and [Appendix H](https://www.fia.com/system/files/documents/appendix_h_2026_published_09012026.pdf#page=26) informed the service openings and marshal roles. The two circuits have hand-placed recovery points adapted to their in-game geometry. The truck paths, timing, crew actions and damage are simulated.
