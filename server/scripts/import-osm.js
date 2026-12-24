/**
 * Builds data/campus-map.geojson and data/network.json from OpenStreetMap,
 * and adds positions to data/places.json where a mapped name matches one of ours.
 *
 *   npm run import:osm                   download from the Overpass API
 *   npm run import:osm -- response.json  use a saved Overpass response
 *
 * Map data (c) OpenStreetMap contributors, ODbL.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { CAMPUS } from '../src/config.js'
import { buildCampusData, matchPlaces } from '../src/lib/osm.js'

const RADIUS_M = 900
const around = `(around:${RADIUS_M},${CAMPUS.lat},${CAMPUS.lng})`
const QUERY = `[out:json][timeout:60];
(way["highway"]${around};way["building"]${around};
 nwr["amenity"]${around};nwr["leisure"]${around};nwr["shop"]${around};
 nwr["barrier"="gate"]${around};nwr["name"]["building"]${around};
 nwr["landuse"="education"]${around};nwr["natural"="water"]${around};);
out body geom;`

async function download() {
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    body: new URLSearchParams({ data: QUERY }),
    headers: { 'User-Agent': 'campus-map-importer/2.0' },
  })
  if (!res.ok) throw new Error(`Overpass returned ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return res.json()
}

const file = process.argv[2]
const osm = file ? JSON.parse(readFileSync(file, 'utf8')) : await download()
const { map, network, dropped } = buildCampusData(osm)
if (!network.edges.length) throw new Error('No walkable paths in the response; nothing was written')

const placesUrl = new URL('../data/places.json', import.meta.url)
const { places, matched, unmatched } = matchPlaces(JSON.parse(readFileSync(placesUrl, 'utf8')), osm)

const save = (name, data, indent) =>
  writeFileSync(new URL(`../data/${name}`, import.meta.url), JSON.stringify(data, null, indent) + '\n')
save('campus-map.geojson', map)
save('network.json', network)
save('places.json', places, 2)

console.log(`${map.features.length} map features, ${network.edges.length} path segments (${dropped} disconnected ones dropped)`)
console.log(`Matched: ${matched.join(', ') || 'none'}`)
console.log(`Still need a pin: ${unmatched.join(', ') || 'none'}`)
