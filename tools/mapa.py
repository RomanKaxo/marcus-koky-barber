#!/usr/bin/env python3
"""Černo-zlatá mapa okolí salonu z dat OpenStreetMap (© přispěvatelé OSM, ODbL).
Použití: python3 tools/mapa.py osm.json assets/img/mapa.svg
osm.json = výstup Overpass `out geom` pro výřez kolem Ponávka Tower."""
import json, math, sys
LAT0, LON0 = 49.1979663, 16.6166921          # Ponávka Tower, Bratislavská 201/14
W, H, SCALE = 1600, 900, 1.15                 # px na metr
K = 111320.0
def p(lat, lon):
    return (W / 2 + (lon - LON0) * K * math.cos(math.radians(LAT0)) * SCALE,
            H / 2 - (lat - LAT0) * K * SCALE)
def d(pts, close=False):
    s = 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts)
    return s + ('Z' if close else '')
data = json.load(open(sys.argv[1]))['elements']
MAJOR = {'trunk', 'primary', 'secondary', 'tertiary', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link'}
MINOR = {'residential', 'unclassified', 'living_street', 'pedestrian'}
layers = {k: [] for k in ('park', 'building', 'rail', 'path', 'minor', 'major')}
labels = {}
for e in data:
    g = e.get('geometry'); t = e.get('tags', {})
    if not g: continue
    pts = [p(n['lat'], n['lon']) for n in g]
    if not any(-200 < x < W + 200 and -200 < y < H + 200 for x, y in pts): continue
    hw = t.get('highway')
    if 'building' in t: layers['building'].append(d(pts, True))
    elif t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'park'): layers['park'].append(d(pts, True))
    elif t.get('railway') == 'rail': layers['rail'].append(d(pts))
    elif hw in MAJOR: layers['major'].append(d(pts))
    elif hw in MINOR: layers['minor'].append(d(pts))
    elif hw: layers['path'].append(d(pts))
    if hw in MAJOR | MINOR and t.get('name'):
        # popisek jen na rovném úseku, jehož střed je ve výřezu
        inside = [q for q in pts if 170 < q[0] < W - 170 and 160 < q[1] < H - 160]
        if len(inside) < 2: continue
        ln = sum(math.dist(a, b) for a, b in zip(inside, inside[1:]))
        if math.dist(inside[0], inside[-1]) < 0.9 * ln: continue
        if ln > labels.get(t['name'], (0,))[0]: labels[t['name']] = (ln, inside)
out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="Mapa okolí salonu Marcus Koky Barber, Bratislavská 201/14, Brno">',
       '<rect width="100%" height="100%" fill="#0b0b0a"/>',
       f'<path d="{"".join(layers["park"])}" fill="#121410"/>',
       f'<path d="{"".join(layers["building"])}" fill="#171612" stroke="#211f19" stroke-width="1"/>',
       '<g fill="none" stroke-linecap="round" stroke-linejoin="round">',
       f'<path d="{"".join(layers["rail"])}" stroke="#3b3426" stroke-width="2" stroke-dasharray="8 6"/>',
       f'<path d="{"".join(layers["path"])}" stroke="#2e2a20" stroke-width="1.4"/>',
       f'<path d="{"".join(layers["minor"])}" stroke="#6f5a2b" stroke-width="3.2"/>',
       f'<path d="{"".join(layers["major"])}" stroke="#0b0b0a" stroke-width="9"/>',
       f'<path d="{"".join(layers["major"])}" stroke="#c9a24a" stroke-width="5"/>',
       '</g><g font-family="Manrope, Helvetica, Arial, sans-serif" font-size="15" font-weight="600" letter-spacing="1.5" fill="#9c8a5c" stroke="#0b0b0a" stroke-width="4" paint-order="stroke">']
for i, (name, (ln, pts)) in enumerate(sorted(labels.items(), key=lambda kv: -kv[1][0])[:10]):
    if ln < 160: continue
    if pts[-1][0] < pts[0][0]: pts = pts[::-1]
    out.append(f'<path id="u{i}" d="{d(pts)}" fill="none" stroke="none"/><text dy="-8"><textPath href="#u{i}" startOffset="50%" text-anchor="middle">{name.upper()}</textPath></text>')
out.append('</g><text x="1584" y="888" text-anchor="end" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="#5d5440">© přispěvatelé OpenStreetMap</text></svg>')
open(sys.argv[2], 'w').write('\n'.join(out))
print(sys.argv[2], sum(len(v) for v in layers.values()), 'tvarů,', len(labels), 'ulic')
