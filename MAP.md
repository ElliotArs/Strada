# Kutuzovsky Prospekt

Open the game with `?map=moscow`. Free drive allows turns and U-turns across the connected street network, including side streets roughly 410 m on either side of the main avenue. Open the map from the pause menu and click a road or select one of nine street starts. The timed route and traffic still follow the main carriageway. All links share one plane, so overpasses and tunnels can create extra intersections. One-way restrictions are not enforced.

[Map data](src/kutuzovsky.json) © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The derived database is separate from the game's MIT-licensed code.

The extract contains a smoothed route sampled at 10 m intervals, road polylines with estimated widths and relative layers, and simplified building outlines in local coordinates. The game fits the route to 8.3 km. Heights use mapped heights, floor counts or estimates. Facades, landmarks and the road surface are artistic interpretations.

[Street pavement](src/pavement.json) is derived from the same OpenStreetMap extract under ODbL 1.0. To regenerate it, run `python art/streets.py` with NumPy and Shapely 2. The union is cut into 280 m tiles after junctions are merged, with perimeter markings calculated before tiling. The Camry mesh is built separately with `blender -b --factory-startup --python-exit-code 1 --python art/viaggio.py -- camry`.
