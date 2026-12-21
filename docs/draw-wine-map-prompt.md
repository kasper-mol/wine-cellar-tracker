# Drawing a wine map for a region

Paste the prompt below into a Claude Code session in this repo and fill in the `<…>` bits.
Everything the session needs is in `scripts/wine-maps/` (the generator and one config per region).
Lessons from the maps drawn so far (Côte de Nuits, Bordeaux) are under **Background**.

## Prompt

```text
Draw a wine map for <REGION, COUNTRY> (for example "Côte de Beaune, France") for the
Cellar Tracker app.

Use the generator in this repo: scripts/wine-maps/build_map.py. Read its docstring (it
describes the region config format) and docs/draw-wine-map-prompt.md (the background section)
first. The repo is public: keep the region config, the data and the venv OUTSIDE it, and add
nothing from this task to the repo. Do not write to the database and do not upload anything: I
upload the SVG myself in /manage/winemaps.

1. Data. The generator reads the INAO parcellaire shapefile, and it is already on this machine:
   ~/Desktop/inao-aoc-parcellaire/ (see "Standing data folder" in the background). Use its
   shapefile, keep this region's config in its configs/ folder and run the generator through
   its tools/bm.sh; the venv is ~/wine-map-venv. Nothing goes into the repo. Only if that folder
   is missing, ask me before downloading the file (data.gouv.fr, "Délimitation parcellaire des AOC
   viticoles de l'INAO", about 270 MB), unzip it into its own new folder OUTSIDE the repo and
   create the venv (pyshp, shapely, pyproj) outside the repo too. Use absolute paths for every
   download and never `curl -o` a relative path. If the region is not in France, stop and tell me
   which open data exists (e.g. Bétard EU_PDO.gpkg, CC0, municipality precision; regional
   geoportals) before changing the tool.

2. Window and areas. Choose a lon/lat window around the region, run `build_map.py list`, and
   propose the area list: regional appellation(s) at the bottom, then villages, then premier
   cru climats (<include / skip>), then grand crus on top. Stacking is bottom-first. Check the
   list against the appellations in the app DB (read-only) and tell me which names the INAO file
   lacks. Where INAO draws two names identically (e.g. Mazoyères-Chambertin = Charmes-Chambertin,
   Bordeaux = Bordeaux supérieur) keep every name as its own layer and put the less important one
   lower; each is its own appellation. For a region far bigger than ~30 km, size the page first
   (see "Scale and page size" in the background). Show me the list and wait for my OK if anything
   is ambiguous, then write the config as a JSON file next to the data.

3. Build and check. Run `build`. Look at the result (render it in slices with macOS
   `qlmanage -t` on copies with a changed viewBox; change the viewBox with a small Python
   script, not BSD sed), sanity-check the hectares of a few well-known appellations against
   what you know, and prove the file with a temporary Vitest (Node 22) that feeds it to
   extractSvgAreaKeys, splitOverlayLayers and extractSvgLayerElements: one area key per area,
   overlays `water` and `places`, no duplicate keys. Delete the temporary test afterwards and
   confirm `git status` shows no changes.

4. Hand over. Send me the SVG (kept outside the repo), tell me which "Data sources" box to tick
   in /manage/winemaps, and give me a short list of anything left out or odd: identical or
   nested appellations, names missing from the INAO file, villages missing from the places
   layer, rivers that look wrong. Tiny areas are not worth listing (see "Small areas").
```

## Background

**What the generator does** (`scripts/wine-maps/build_map.py`)

1. `list` prints every INAO denomination inside the config's window, so the `areas` list can use
   exact names.
2. `build` unions the commune rows of each appellation, closes the gaps between parcels
   (`close_m`), simplifies, projects (RGF93 / Lambert-93, 1 unit = 10 m at the default scale,
   north up) and writes an Inkscape SVG. Rivers, lakes and village points come from OpenStreetMap
   through Overpass.
3. `--work` caches both downloads, so editing the config and rebuilding is instant and offline.

**Standing data folder** (`~/Desktop/inao-aoc-parcellaire/`, on the maintainer's machine, never in
the repo)

| Path | What it holds |
|---|---|
| `shapefile/` | the INAO parcellaire, unzipped (file dated 2026-10-12) |
| `download/` | the original zip from data.gouv.fr |
| `tools/bm.sh` | `bm.sh list\|build <config.json> [out.svg]`: runs the repo's `build_map.py` unchanged with that shapefile and the `work/` cache, using the venv in `~/wine-map-venv` |
| `tools/run_build_map.py` | wrapper behind `bm.sh`; newer pyshp raises `RingSamplingError` on a few degenerate sliver rings in this file, so it drops rings under 0.5 m² and retries |
| `work/` | caches: `inao-subset-<key>.json` and `osm-<key>.json` per region |
| `configs/` | one region config per file |

- The cache is keyed by the config's `key` only, not by the window or the areas. After changing
  the window, or the area list enough to move the page edges, delete that region's two cache
  files (or use a new `key`), or the INAO subset and the rivers and villages stay those of the
  old window.
- INAO republishes the file now and then. When a newer one is wanted, unzip it into the same
  structure with its own date in the name and update the path in `bm.sh`.

**Layout the app depends on** (all handled by the generator; check them if you ever edit by hand)

- One Inkscape layer per area with BOTH `inkscape:groupmode="layer"` and `inkscape:label`.
  Label = lowercase ASCII name + ` aoc` (`gevrey-chambertin aoc`), like the Beaujolais map.
- Path ids inside area layers are generic (`path101`). A descriptive id makes the importer count
  a second area key for every layer.
- Overlays are layers named `water` and `places`. Rivers are stroke-only paths, lakes are filled
  paths, river names are texts (`<name> label`). A place is a dot (`dot <name>`) plus a text
  named after the place; the manage page pairs them by distance.
- Save as Inkscape SVG, never Plain SVG (Plain drops the labels).

**Data and credit**

| Part | Source | Licence | Credit needed |
|---|---|---|---|
| Appellation areas | INAO parcellaire, data.gouv.fr | Licence Ouverte 2.0 | name INAO, ideally the data date |
| Rivers, lakes, villages | OpenStreetMap via Overpass | ODbL | `© OpenStreetMap contributors`, linked to openstreetmap.org/copyright |

A map stores only the ids of its data sources (`maps.map_definitions.data_sources`). On
`/manage/winemaps/:id` tick "Uses French open data" under **Data sources**; the credit line under
the public map then appears automatically, with links to INAO and OpenStreetMap. The wording
lives in `src/content/mapDataSources.ts`, so a licence change or a new country's source is one
edit there (no migration). Hand-drawn maps tick nothing and show no credit. The generator's
region config names its source in `data_source` (`inao-fr` for everything INAO-based).

**Scale and page size**

`scale` is SVG units per metre (default 0.1, so 1 unit = 10 m). The page size in units is the real
size in metres times `scale`; the default suits a region of roughly 20–30 km (Côte de Nuits comes
out at 918 × 2,564 units).

- The app fits the whole SVG to its stage, so `scale` does not change how big an area looks next
  to the rest of the map. What it changes is everything drawn in fixed units: place names (14),
  river names (9), dot radius (4.5) and stroke widths (0.5–1.6). The app keeps these as drawn.
  Keep the page about 1,000–2,500 units tall, the range those sizes were chosen for. Bordeaux
  (106 × 123 km) at 0.1 would be about 12,300 units tall, so a 14-unit name would be about 1 px
  on screen; at 0.01 the page is 1,289 units and a name is about 9 px.
- `close_m`, `simplify_m`, `min_hole_m2` and `simplify_water_m` are in metres and do not depend on
  `scale`. Raise them with the region size. With the defaults Bordeaux came to about 650,000
  vertices (about 8 MB); with the values below the areas are about 1.4 MB and the whole file 2.3 MB.
- Coordinates are written with one decimal, so at 0.01 the step is 10 m: fine next to a 30 m
  simplification, too coarse for a small region. Do not lower `scale` more than the region needs.

Config used for Bordeaux (whole region, 42 areas):

```json
"scale": 0.01, "margin_m": 3000, "close_m": 60, "simplify_m": 30, "min_hole_m2": 200000,
"simplify_water_m": 30, "place_kinds": ["city", "town"], "min_stream_m": 20000,
"min_label_m": 15000, "min_lake_m2": 1000000, "river_font": 11
```

Rough cost for a window that size: `list` about 10 s, the INAO subset cache about 100 MB, the
Overpass download about 20 MB and 1–2 minutes (cached afterwards).

**INAO data: names, gaps, duplicates**

- A complementary geographic denomination (Côtes de Bordeaux Blaye, Côtes de Bordeaux Cadillac, …)
  needs `"kind": "dénomination géographique complémentaire"` in the config; `list` prints the
  kind in its first column.
- The file can lack appellations the app has. The Bordeaux file (dated 2026-10-12) has no Blaye,
  Côtes de Blaye, Premières Côtes de Blaye or Sainte-Foy-Bordeaux; Blaye exists only as the
  denomination "Côtes de Bordeaux Blaye". Compare `list` with the app DB before promising an area.
- INAO often draws different names identically or inside each other. Find them by intersecting the
  unions of each name (shared area above 97 % of the smaller one). In Bordeaux: Bordeaux =
  Bordeaux supérieur = Crémant de Bordeaux; Graves = Graves supérieures; Saint-Émilion =
  Saint-Émilion grand cru; Bordeaux Haut-Benauge = Entre-deux-Mers Haut-Benauge; Premières Côtes de
  Bordeaux = Côtes de Bordeaux Cadillac. Nested: Haut-Médoc in Médoc and the six communal Médoc
  appellations in Haut-Médoc, Barsac in Sauternes, Pessac-Léognan and Cérons in Graves, Canon-Fronsac
  in Fronsac, Saint-Georges in Montagne. Every name stays its own layer, the less important one
  lower. The top layer takes the click; a hidden one is reached from the panel list, and the map
  draws its highlight above the others.
- Châteaux classifications (Bordeaux) are not boundaries and are not in the INAO data, so a
  Bordeaux map has no premier cru or climat layer; `list` shows which regions do have them.
- The areas are per parcel, so a big regional appellation is a scatter of islands with white gaps
  (forest, towns); Bordeaux city is blank. That is the data, not a bug.
- The hectares the generator prints are the delimited parcel area, which is larger than the planted
  area (Médoc 28,006 ha delimited against about 5,700 planted). Use them to compare appellations,
  not as vineyard sizes.

**Region-wide maps: places and water**

- The generator keeps villages within `max_place_dist_m` of any area. When a regional appellation
  covers the whole map (Bordeaux AOC) that filter keeps everything near a parcel and still drops
  the big city (Bordeaux is more than 1.5 km from any vineyard parcel), and the suburbs' names
  overlap. For Bordeaux the `places` layer was replaced in a post-step: a hand-picked list of
  towns and villages in priority order, labels placed without overlap, in the generator's own
  markup. Several village names exist twice (Lussac in Charente, Cadillac, where OSM calls the real
  one Cadillac-sur-Garonne), so each pick is the OSM node nearest to its own appellation's INAO
  area and is rejected if that is more than 2 km away. A generator option for this would be a
  good change. A helper script that imports `build_map.py` writes `scripts/wine-maps/__pycache__`
  into the repo; run it with `PYTHONDONTWRITEBYTECODE=1`.
- Wide estuaries (Gironde, Garonne, Dordogne) are OSM relations and the generator reads ways only,
  so they come out as thin centrelines. Named marsh canals draw as a grid (north of Blaye), and
  tributaries show where the page reaches beyond the vineyards, because the page follows the
  regional appellation's outline.

**Small areas**

Small areas are not a problem and are not worth dropping or enlarging. A map is first shown on its
region page, where the smallest Bordeaux areas (275–1,000 ha) are simply small. On an appellation
page the map is to zoom in on that appellation, so its areas are bigger there (not built yet: the
map is shown on the country and region pages only). Do not raise `scale` for clickability; it does
not make an area bigger on screen.

**Known limits**

- France only (INAO). Other countries need another data source and a small extension of the tool.
- Diagonal regions waste page space because the map stays north-up.
- Premier cru climats are `"kind": "denomination"` entries in the config; one region can have
  around a hundred, so decide deliberately whether they belong in the same map.
