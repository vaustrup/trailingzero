"""Makes static/data/borders/world-detailed.json, the zoom map's finer world (src/lib/zoom-map/README.md).

  python -I scripts/world-detailed.py ne_10m_admin_0_countries.geojson ne_10m_lakes.geojson

Both files are from Natural Earth (public domain): github.com/nvkelso/natural-earth-vector, folder geojson/.
Needs the package shapely. Only to be run again when the borders should change; the result is in the repository.
"""
import collections, gzip, json, pathlib, sys
from shapely import STRtree
from shapely.geometry import Polygon, box, shape
from shapely.ops import unary_union
from shapely.validation import make_valid

BORDERS = pathlib.Path(__file__).resolve().parent.parent / 'static/data/borders'
SCALE = 5000        # steps per degree: about 20 m
SMALLEST_LAKE = 0.01  # square degrees: about 100 km2 near the equator

# Natural Earth has areas of its own without a country code. Each goes where world.json has it, so that nothing changes
# hands as the map zooms in; reefs and unclaimed land belong to no one ('-', always plain).
PART_OF = {'SOL': 'SO', 'CYN': 'CY', 'CNM': 'CY', 'ESB': 'CY', 'WSB': 'CY', 'USG': 'CU', 'KAS': 'IN'}
# French overseas departments have codes of their own
FRENCH = {'GF': (-56, 1, -50, 7), 'RE': (54, -22, 57, -20), 'YT': (44.9, -13.2, 45.4, -12.5), 'GP': (-62, 15.7, -60.9, 16.7), 'MQ': (-61.4, 14.2, -60.6, 15)}


def polygons(g):
    if g.geom_type == 'Polygon': return [g]
    return [p for part in getattr(g, 'geoms', []) for p in polygons(part)]


def current(code):
    """A country as world.json has it."""
    parts = []
    for o in json.loads((BORDERS / 'world.json').read_text()):
        if o['c'] != code: continue
        for r in o['r']:
            x = y = 0; ring = []
            for i in range(0, len(r), 2): x += r[i]; y += r[i + 1]; ring.append((x / o['q'], y / o['q']))
            if len(ring) > 3: parts.append(make_valid(Polygon(ring)))
    return unary_union(parts)


def move(land, area, a, b):
    """Gives country b the part of a that lies in this area."""
    part = land[a].intersection(area); land[a] = land[a].difference(area); land[b] = unary_union([land[b], part])


def main(countries, lakes):
    parts = collections.defaultdict(list)
    for f in json.loads(pathlib.Path(countries).read_text())['features']:
        p = f['properties']; code = p['ISO_A2_EH'] if p['ISO_A2_EH'] != '-99' else PART_OF.get(p['ADM0_A3'], '-')
        parts[code].append(make_valid(shape(f['geometry'])))
    land = {code: unary_union(g) for code, g in parts.items()}
    for code, b in FRENCH.items(): land[code] = land['FR'].intersection(box(*b)); land['FR'] = land['FR'].difference(box(*b))
    # as in world.json: Crimea is Ukrainian, the Kafia Kingi area South Sudanese, and Western Sahara is whole, with the
    # part Morocco holds also in Morocco's shape (drawn on top when Morocco has a colour)
    move(land, box(32.4, 44.2, 36.65, 46.3), 'RU', 'UA')
    kafia = land['SD'].intersection(current('SS')).buffer(-.05).buffer(.06); move(land, kafia, 'SD', 'SS')
    land['EH'] = unary_union([land['EH'], land['MA'].intersection(box(-18, 20, -8, 27.667))])

    water = [p for f in json.loads(pathlib.Path(lakes).read_text())['features'] if f['geometry'] for p in polygons(make_valid(shape(f['geometry']))) if p.area >= SMALLEST_LAKE]
    near = STRtree(water); rows = []
    for code in sorted(land, key=lambda c: (c != 'EH', c)):  # Western Sahara first, so Morocco's part is on top
        for p in polygons(land[code]):
            wet = [water[i] for i in near.query(p)]
            for q in polygons(p.difference(unary_union(wet)) if wet else p):
                rings = []
                for ring in (q.exterior, *q.interiors):
                    out = []; x = y = 0; first = True
                    for lon, lat in ring.coords:
                        a, b = round(lon * SCALE), round(lat * SCALE)
                        if first or (a, b) != (x, y): out += [a - x, b - y]; x, y = a, b; first = False
                    if len(out) >= 8: rings.append(out)
                if rings: rows.append({'l': 'detailed', 'c': code, 'q': SCALE, 'r': rings})
    text = json.dumps(rows, separators=(',', ':')); path = BORDERS / 'world-detailed.json'; path.write_text(text)
    print(f"{len(land) - 1} countries and territories, {len(rows)} shapes, {sum(len(r) for o in rows for r in o['r']) // 2} points, {len(water)} lakes")
    print(f'{path}: {len(text) / 1e6:.1f} MB, {len(gzip.compress(text.encode())) / 1e6:.1f} MB as sent')


main(*sys.argv[1:])
