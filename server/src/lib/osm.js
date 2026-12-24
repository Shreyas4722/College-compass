const WALKABLE = new Set([
  'footway', 'path', 'pedestrian', 'steps', 'corridor', 'service', 'living_street', 'track',
  'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'cycleway',
])
const KEEP = ['name', 'building', 'amenity', 'leisure', 'shop', 'highway', 'landuse', 'natural', 'barrier', 'sport']

const pick = (tags) => Object.fromEntries(KEEP.filter((k) => tags[k]).map((k) => [k, tags[k]]))
const coords = (geometry) => geometry.map((p) => [p.lon, p.lat])
const walkable = (t) =>
  WALKABLE.has(t.highway) && t.foot !== 'no' && (t.access !== 'no' || t.foot === 'yes')

export function buildCampusData(osm) {
  const features = []
  const nodes = {}
  const edges = []

  for (const el of osm.elements) {
    const tags = el.tags || {}
    if (el.type === 'node') {
      if (tags.name || tags.barrier === 'gate') {
        features.push(feature(el, { type: 'Point', coordinates: [el.lon, el.lat] }))
      }
      continue
    }
    if (el.type === 'relation') {
      const outer = (el.members || []).filter((m) => m.role === 'outer' && m.geometry).map((m) => coords(m.geometry)).filter(closed)
      if (outer.length) features.push(feature(el, { type: 'MultiPolygon', coordinates: outer.map((r) => [r]) }))
      continue
    }
    const line = coords(el.geometry || [])
    if (line.length < 2) continue
    if (tags.highway && !(tags.area === 'yes')) {
      features.push(feature(el, { type: 'LineString', coordinates: line }))
      if (!walkable(tags) || !el.nodes) continue
      el.nodes.forEach((id, i) => {
        nodes[id] = line[i]
        if (i) edges.push({ a: String(el.nodes[i - 1]), b: String(id), kind: tags.highway, ...(tags.name && { name: tags.name }) })
      })
    } else if (closed(line)) {
      features.push(feature(el, { type: 'Polygon', coordinates: [line] }))
    }
  }

  const main = largestComponent(edges)
  const kept = edges.filter((e) => main.has(e.a))
  return {
    map: { type: 'FeatureCollection', attribution: '© OpenStreetMap contributors (ODbL)', features },
    network: { nodes: Object.fromEntries(Object.entries(nodes).filter(([id]) => main.has(id))), edges: kept },
    dropped: edges.length - kept.length,
  }
}

const closed = (l) => l.length > 3 && l[0][0] === l.at(-1)[0] && l[0][1] === l.at(-1)[1]
const feature = (el, geometry) => ({
  type: 'Feature',
  properties: { id: `${el.type}/${el.id}`, ...pick(el.tags || {}) },
  geometry,
})

/** Routes can only cross connected paths, so isolated fragments are left out. */
function largestComponent(edges) {
  const next = new Map()
  for (const { a, b } of edges) {
    for (const [x, y] of [[a, b], [b, a]]) next.set(x, [...(next.get(x) || []), y])
  }
  let best = new Set()
  const seen = new Set()
  for (const root of next.keys()) {
    if (seen.has(root)) continue
    const group = new Set([root])
    const stack = [root]
    while (stack.length) for (const n of next.get(stack.pop())) if (!group.has(n)) { group.add(n); stack.push(n) }
    group.forEach((n) => seen.add(n))
    if (group.size > best.size) best = group
  }
  return best
}

const norm = (s) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

function centre(el) {
  if (el.type === 'node') return { lat: el.lat, lng: el.lon }
  const b = el.bounds
  return b && { lat: (b.minlat + b.maxlat) / 2, lng: (b.minlon + b.maxlon) / 2 }
}

/** Exact name or alias matches only: a wrong pin is worse than a missing one. */
export function matchPlaces(places, osm) {
  const named = new Map()
  for (const el of osm.elements) {
    if (el.tags?.name && !el.tags.highway && centre(el)) named.set(norm(el.tags.name), el)
  }
  const matched = []
  const unmatched = []
  const out = places.map((place) => {
    const el = [place.name, ...(place.aliases || [])].map((n) => named.get(norm(n))).find(Boolean)
    if (el) {
      matched.push(place.name)
      return { ...place, position: { ...centre(el), source: 'osm', osmId: `${el.type}/${el.id}` } }
    }
    if (!place.position) unmatched.push(place.name)
    return place
  })
  return { places: out, matched, unmatched }
}
