"""Build a wine-map SVG for one region from open data.

Appellation areas come from the INAO "Délimitation parcellaire des AOC viticoles" shapefile
(Licence Ouverte 2.0); rivers, lakes and village points come from OpenStreetMap (ODbL).
The result is an Inkscape SVG in the layout the app expects (see docs/draw-wine-map-prompt.md):
one Inkscape layer per appellation ("<name> aoc"), then `water`, then `places`.

Setup (outside the repo; needs Python 3.10+):
    python3 -m venv ~/wine-map-venv && ~/wine-map-venv/bin/pip install pyshp shapely pyproj

Usage:
    build_map.py list  --config my-region.json --shp INAO.shp --work DIR
    build_map.py build --config my-region.json --shp INAO.shp --work DIR --out map.svg

`list` prints every denomination inside the config's window, to pick names for `areas`.
`build` writes the SVG and says which "Data sources" box to tick on the map's manage page (the
credit under the map is then automatic). `--work` caches the INAO subset and the OSM download,
so a rebuild after editing the config is instant and offline.

Region config (JSON). Keep it, the data and the venv outside the repo.
    {
      "key": "my-region",                    # used in file names
      "title": "My Region",
      "window_wgs84": [lon0, lat0, lon1, lat1],   # INAO rows fully inside this box are read
      "data_source": "inao-fr",              # id from src/content/mapDataSources.ts
      "areas": [                             # stacking order, bottom first
        {"inao": "<denom exactly as `list` prints it>", "group": "village"},
        {"inao": "<long legal name>", "short": "<name to show>", "group": "grand cru"},
        {"inao": "<climat>", "kind": "denomination", "group": "premier cru"}
      ]
    }
`group` only picks the colour used when viewing the file in Inkscape. Optional tuning keys
(margin_m, scale, close_m, max_place_dist_m, ...) are listed in DEFAULTS below.
"""

import argparse
import json
import math
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path
from xml.sax.saxutils import escape, quoteattr

from pyproj import Transformer
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box, shape
from shapely.ops import linemerge, unary_union

OVERPASS_ENDPOINTS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
USER_AGENT = "cellar-tracker-wine-map-builder/1.0"

DEFAULTS = {
    "margin_m": 700,  # context around the appellations
    "scale": 0.1,  # SVG units per metre (0.1 -> 1 unit = 10 m)
    "close_m": 14,  # close gaps between neighbouring parcels (roads, paths)
    "simplify_m": 2.5,  # vertex thinning of areas
    "min_hole_m2": 600,  # drop pin-hole gaps left after closing
    "label_suffix": " aoc",  # layer label = ascii(name).lower() + suffix, as in the Beaujolais map
    "max_place_dist_m": 1500,  # villages further from every area are left out
    "place_kinds": ["city", "town", "village"],
    "min_stream_m": 2500,  # named streams shorter than this are left out (rivers always stay)
    "min_label_m": 3500,  # waterways shorter than this get no name text
    "min_lake_m2": 10_000,
    "simplify_water_m": 3,
    "dot_r": 4.5,
    "place_font": 14,
    "river_font": 9,
}

# Fill / stroke per area group, only for looking at the file in Inkscape: the app recolours areas.
GROUP_STYLE = {
    "regional": "fill:#ead9c4;stroke:#ffffff;stroke-width:0.6;fill-rule:evenodd",
    "village": "fill:#c98f8f;stroke:#ffffff;stroke-width:0.6;fill-rule:evenodd",
    "premier cru": "fill:#a85a6a;stroke:#ffffff;stroke-width:0.5;fill-rule:evenodd",
    "grand cru": "fill:#7d2a3b;stroke:#ffffff;stroke-width:0.5;fill-rule:evenodd",
}
DEFAULT_STYLE = "fill:#c98f8f;stroke:#ffffff;stroke-width:0.6;fill-rule:evenodd"


def fold(text: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", text) if unicodedata.category(c) != "Mn")


def slug(text: str) -> str:
    out = "".join(c if c.isalnum() else "-" for c in fold(text).lower())
    return "-".join(part for part in out.split("-") if part)


def load_config(path: str) -> dict:
    cfg = {**DEFAULTS, **json.load(open(path, encoding="utf-8"))}
    for field in ("key", "title", "window_wgs84", "areas"):
        if field not in cfg:
            sys.exit(f"config is missing '{field}'")
    return cfg


# ----------------------------------------------------------------------------- INAO subset


def read_subset(cfg: dict, shp: str, work: Path) -> list[dict]:
    """INAO features lying fully inside the config window, as dicts with a GeoJSON geometry."""
    cache = work / f"inao-subset-{cfg['key']}.json"
    if cache.exists():
        return json.load(open(cache, encoding="utf-8"))

    import shapefile  # pyshp

    lon0, lat0, lon1, lat1 = cfg["window_wgs84"]
    to93 = Transformer.from_crs(4326, 2154, always_xy=True).transform
    corners = [to93(lon0, lat0), to93(lon1, lat1), to93(lon0, lat1), to93(lon1, lat0)]
    xs, ys = zip(*corners)
    wx0, wy0, wx1, wy1 = min(xs), min(ys), max(xs), max(ys)

    features = []
    for sr in shapefile.Reader(shp).iterShapeRecords():
        s = sr.shape
        if not s.points:
            continue
        minx, miny, maxx, maxy = s.bbox
        if minx < wx0 or maxx > wx1 or miny < wy0 or maxy > wy1:
            continue
        record = sr.record.as_dict()
        record["geometry"] = s.__geo_interface__
        features.append(record)

    work.mkdir(parents=True, exist_ok=True)
    json.dump(features, open(cache, "w", encoding="utf-8"))
    return features


def cmd_list(cfg: dict, shp: str, work: Path) -> None:
    features = read_subset(cfg, shp, work)
    counts: dict[tuple[str, str], int] = {}
    for f in features:
        key = (f["type_denom"], f["denom"])
        counts[key] = counts.get(key, 0) + 1
    print(f"{len(features)} features in window; type_denom / denom / rows (one row per commune)")
    for (kind, denom), n in sorted(counts.items()):
        print(f"  {kind:13} {denom}  x{n}")


# ----------------------------------------------------------------------------- areas


def clean_area(geom, cfg: dict):
    closed = geom.buffer(cfg["close_m"], join_style=1).buffer(-cfg["close_m"], join_style=1)
    polys = [closed] if isinstance(closed, Polygon) else list(closed.geoms)
    kept = []
    for p in polys:
        if p.is_empty:
            continue
        holes = [h for h in p.interiors if Polygon(h).area >= cfg["min_hole_m2"]]
        kept.append(Polygon(p.exterior, holes))
    return unary_union(kept).simplify(cfg["simplify_m"], preserve_topology=True)


def build_areas(cfg: dict, features: list[dict]) -> list[dict]:
    by_name: dict[tuple[str, str], list] = {}
    for f in features:
        by_name.setdefault((f["type_denom"], f["denom"]), []).append(shape(f["geometry"]))

    areas, missing = [], []
    for spec in cfg["areas"]:
        kind = spec.get("kind", "appellation")
        parts = by_name.get((kind, spec["inao"]))
        if not parts:
            missing.append(spec["inao"])
            continue
        raw = unary_union(parts)
        short = spec.get("short", spec["inao"])
        areas.append(
            {
                "name": short,
                "label": f"{fold(short).lower()}{cfg['label_suffix']}",
                "group": spec.get("group", "village"),
                "ha": round(raw.area / 1e4, 1),
                "geom": clean_area(raw, cfg),
            }
        )
    if missing:
        sys.exit(f"not found in the INAO subset (check spelling with `list`): {missing}")
    return areas


# ----------------------------------------------------------------------------- OpenStreetMap


def overpass(query: str) -> dict:
    data = urllib.parse.urlencode({"data": query}).encode()
    last_error = None
    for attempt in range(3):
        for endpoint in OVERPASS_ENDPOINTS:
            request = urllib.request.Request(endpoint, data=data, headers={"User-Agent": USER_AGENT})
            try:
                with urllib.request.urlopen(request, timeout=120) as response:
                    return json.load(response)
            except Exception as error:  # busy server, timeout, mirror down: try the next one
                last_error = error
        time.sleep(5 * (attempt + 1))
    sys.exit(f"Overpass did not answer: {last_error}")


def read_osm(cfg: dict, work: Path, south: float, west: float, north: float, east: float) -> list[dict]:
    cache = work / f"osm-{cfg['key']}.json"
    if cache.exists():
        return json.load(open(cache, encoding="utf-8"))
    bbox = f"({south:.4f},{west:.4f},{north:.4f},{east:.4f})"
    kinds = "|".join(cfg["place_kinds"])
    query = f"""[out:json][timeout:90];
(
  way["waterway"~"^(river|canal)$"]{bbox};
  way["waterway"="stream"]["name"]{bbox};
  way["natural"="water"]["name"]{bbox};
  node["place"~"^({kinds})$"]{bbox};
);
out geom;"""
    elements = overpass(query)["elements"]
    work.mkdir(parents=True, exist_ok=True)
    json.dump(elements, open(cache, "w", encoding="utf-8"))
    return elements


# ----------------------------------------------------------------------------- SVG


def merge_lines(lines):
    flat = []
    for g in lines:
        flat.extend(g.geoms if hasattr(g, "geoms") else [g])
    flat = [g for g in flat if isinstance(g, LineString) and g.length > 0]
    if not flat:
        return None
    return flat[0] if len(flat) == 1 else linemerge(MultiLineString(flat))


def strip_article(name: str) -> str:
    for article in ("La ", "Le ", "Les ", "L'"):
        if name.startswith(article):
            return name[len(article) :]
    return name


def cmd_build(cfg: dict, shp: str, work: Path, out_path: str) -> None:
    features = read_subset(cfg, shp, work)
    areas = build_areas(cfg, features)

    scale, margin = cfg["scale"], cfg["margin_m"]
    union = unary_union([a["geom"] for a in areas])
    minx, miny, maxx, maxy = union.bounds
    x0, y0, x1, y1 = minx - margin, miny - margin, maxx + margin, maxy + margin
    page = box(x0, y0, x1, y1)
    W, H = (x1 - x0) * scale, (y1 - y0) * scale

    to93 = Transformer.from_crs(4326, 2154, always_xy=True).transform
    to_wgs = Transformer.from_crs(2154, 4326, always_xy=True).transform
    west, south = to_wgs(x0, y0)
    east, north = to_wgs(x1, y1)
    osm = read_osm(cfg, work, south, west, north, east)

    def px(x, y):
        return (x - x0) * scale, (y1 - y) * scale

    def ring_d(coords):
        return "M " + " L ".join(f"{a:.1f},{b:.1f}" for a, b in (px(x, y) for x, y in coords)) + " Z"

    def line_d(coords):
        return "M " + " L ".join(f"{a:.1f},{b:.1f}" for a, b in (px(x, y) for x, y in coords))

    def polygon_d(geom):
        parts = [geom] if isinstance(geom, Polygon) else list(geom.geoms)
        d = []
        for p in parts:
            d.append(ring_d(p.exterior.coords))
            d.extend(ring_d(h.coords) for h in p.interiors)
        return " ".join(d)

    layer_no = 0
    path_no = 100
    out = []

    # --- areas. Layer id and path id are generic (layerN / pathN) on purpose: a descriptive path id
    # would make the app's importer count a second area key for every layer.
    for a in areas:
        layer_no += 1
        path_no += 1
        style = GROUP_STYLE.get(a["group"], DEFAULT_STYLE)
        out.append(
            f'  <g id="layer{layer_no}" inkscape:groupmode="layer" inkscape:label={quoteattr(a["label"])} style="display:inline">\n'
            f'    <path id="path{path_no}" d="{polygon_d(a["geom"])}" style="{style}" />\n'
            f"  </g>"
        )

    # --- water
    rivers: dict[str, dict] = {}
    lakes = []
    for e in osm:
        if e["type"] != "way":
            continue
        tags = e.get("tags", {})
        name = tags.get("name")
        waterway = tags.get("waterway")
        if waterway in ("river", "canal", "stream") and name:
            line = LineString([to93(p["lon"], p["lat"]) for p in e["geometry"]]).intersection(page)
            if line.is_empty:
                continue
            slot = rivers.setdefault(name, {"kind": "stream", "lines": []})
            if waterway != "stream":
                slot["kind"] = "river"
            slot["lines"].append(line)
        elif tags.get("natural") == "water" and name:
            pts = [to93(p["lon"], p["lat"]) for p in e["geometry"]]
            if len(pts) >= 4 and pts[0] == pts[-1]:
                poly = Polygon(pts)
                if poly.is_valid and poly.area >= cfg["min_lake_m2"] and poly.intersects(page):
                    lakes.append((name, poly.intersection(page)))

    water, river_labels = [], []
    for name, info in sorted(rivers.items()):
        merged = merge_lines(info["lines"])
        if merged is None:
            continue
        merged = merged.simplify(cfg["simplify_water_m"])
        if info["kind"] == "stream" and merged.length < cfg["min_stream_m"]:
            continue
        parts = [merged] if isinstance(merged, LineString) else list(merged.geoms)
        parts = [p for p in parts if not p.is_empty and p.length > 0]
        if not parts:
            continue
        key = strip_article(name)
        width = 1.6 if info["kind"] == "river" else 1.0
        water.append(
            f'    <path id="water-{slug(key)}" inkscape:label={quoteattr(key)} d="{" ".join(line_d(p.coords) for p in parts)}" '
            f'style="fill:none;stroke:#4f8fc0;stroke-width:{width};stroke-linecap:round;stroke-linejoin:round" />'
        )
        longest = max(parts, key=lambda p: p.length)
        if longest.length >= cfg["min_label_m"]:
            mid = longest.interpolate(0.5, normalized=True)
            at = longest.project(mid)
            (ax, ay) = px(*longest.interpolate(max(0.0, at - 40)).coords[0])
            (bx, by) = px(*longest.interpolate(min(longest.length, at + 40)).coords[0])
            angle = math.degrees(math.atan2(by - ay, bx - ax))
            angle = angle - 180 if angle > 90 else angle + 180 if angle < -90 else angle
            cx, cy = px(mid.x, mid.y)
            river_labels.append((key, name, cx, cy, angle))

    for name, poly in lakes:
        geoms = [poly] if isinstance(poly, Polygon) else [g for g in poly.geoms if isinstance(g, Polygon)]
        if geoms:
            water.append(
                f'    <path id="water-{slug(name)}" inkscape:label={quoteattr(name.lower())} d="{" ".join(polygon_d(g) for g in geoms)}" '
                f'style="fill:#a9cfe8;stroke:#4f8fc0;stroke-width:0.8;fill-rule:evenodd" />'
            )

    for key, name, cx, cy, angle in river_labels:
        water.append(
            f'    <text xml:space="preserve" id="water-label-{slug(key)}" inkscape:label={quoteattr(key + " label")} '
            f'x="{cx:.1f}" y="{cy - 3:.1f}" transform="rotate({angle:.1f} {cx:.1f} {cy:.1f})" '
            f'style="font-size:{cfg["river_font"]}px;font-style:italic;font-family:sans-serif;text-anchor:middle;fill:#2a6a9a">'
            f'<tspan sodipodi:role="line" id="water-label-{slug(key)}-line" x="{cx:.1f}" y="{cy - 3:.1f}">{escape(name)}</tspan></text>'
        )

    layer_no += 1
    out.append(
        f'  <g id="layer{layer_no}" inkscape:groupmode="layer" inkscape:label="water" style="display:inline">\n'
        + "\n".join(water)
        + "\n  </g>"
    )

    # --- places
    places, seen = [], set()
    dot_r, font = cfg["dot_r"], cfg["place_font"]
    for e in osm:
        if e["type"] != "node":
            continue
        name = e.get("tags", {}).get("name")
        if not name or name in seen:
            continue
        pt = to93(e["lon"], e["lat"])
        if union.distance(Point(pt)) > cfg["max_place_dist_m"]:
            continue
        X, Y = px(*pt)
        if not (12 <= X <= W - 12 and 12 <= Y <= H - 12):
            continue
        seen.add(name)
        s = slug(name)
        est_w = 0.58 * font * len(name)
        tx = X + dot_r + 4 if X + dot_r + 4 + est_w <= W - 4 else X - dot_r - 4 - est_w
        ty = Y + font * 0.35
        places.append(
            f'    <circle id="dot-{s}" inkscape:label={quoteattr("dot " + name.lower())} cx="{X:.1f}" cy="{Y:.1f}" r="{dot_r}" style="fill:#000000" />\n'
            f'    <text xml:space="preserve" id="place-{s}" inkscape:label={quoteattr(name)} x="{tx:.1f}" y="{ty:.1f}" '
            f'style="font-size:{font}px;font-family:sans-serif;font-weight:bold;fill:#000000">'
            f'<tspan sodipodi:role="line" id="place-{s}-line" x="{tx:.1f}" y="{ty:.1f}">{escape(name)}</tspan></text>'
        )

    layer_no += 1
    out.append(
        f'  <g id="layer{layer_no}" inkscape:groupmode="layer" inkscape:label="places" style="display:inline">\n'
        + "\n".join(places)
        + "\n  </g>"
    )

    header = f"""<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<!-- Generated map: {cfg["title"]}. Open in Inkscape and save as Inkscape SVG (never Plain SVG).
     Appellation areas: INAO "Délimitation parcellaire des AOC viticoles" (data.gouv.fr), Licence Ouverte 2.0.
     Rivers, lakes, village points: © OpenStreetMap contributors, ODbL (openstreetmap.org/copyright).
     Scale: 1 unit = {1 / scale:g} m, north up, projection RGF93 / Lambert-93 (EPSG:2154). -->
<svg
   version="1.1"
   id="svg1"
   width="{W:.1f}"
   height="{H:.1f}"
   viewBox="0 0 {W:.1f} {H:.1f}"
   sodipodi:docname="{cfg["key"]}-wine-map.svg"
   inkscape:version="1.4.3 (0d15f75, 2025-12-25)"
   xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
   xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
   xmlns="http://www.w3.org/2000/svg"
   xmlns:svg="http://www.w3.org/2000/svg">
  <sodipodi:namedview
     id="namedview1"
     pagecolor="#ffffff"
     bordercolor="#000000"
     borderopacity="0.25"
     inkscape:showpageshadow="2"
     inkscape:pageopacity="0.0"
     inkscape:pagecheckerboard="0"
     inkscape:deskcolor="#d1d1d1"
     inkscape:zoom="0.35"
     inkscape:cx="{W / 2:.0f}"
     inkscape:cy="{H / 4:.0f}"
     inkscape:current-layer="layer1" />
  <defs id="defs1" />
"""
    Path(out_path).write_text(header + "\n".join(out) + "\n</svg>\n", encoding="utf-8")

    print(f"wrote {out_path}: page {W:.0f} x {H:.0f} units, {len(areas)} areas, "
          f"{len(water)} water elements ({len(river_labels)} labels, {len(lakes)} lakes), {len(places)} places")
    for a in areas:
        print(f"  {a['group']:12} {a['ha']:8.1f} ha  {a['label']}")
    print("places:", ", ".join(sorted(seen)))
    source = cfg.get("data_source")
    if source:
        print(f"\nOn /manage/winemaps tick the Data sources box with id '{source}' (src/content/mapDataSources.ts).")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["list", "build"])
    parser.add_argument("--config", required=True)
    parser.add_argument("--shp", required=True, help="INAO parcellaire .shp (unzipped)")
    parser.add_argument("--work", required=True, help="cache directory, keep it outside the repo")
    parser.add_argument("--out", help="output SVG (build only)")
    args = parser.parse_args()

    cfg = load_config(args.config)
    work = Path(args.work)
    if args.command == "list":
        cmd_list(cfg, args.shp, work)
    else:
        if not args.out:
            parser.error("build needs --out")
        cmd_build(cfg, args.shp, work, args.out)


if __name__ == "__main__":
    main()
