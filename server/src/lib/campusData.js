import { existsSync, readFileSync } from 'node:fs'
import { createRouter } from './routing.js'

const read = (file, fallback) => {
  const url = new URL(`../../data/${file}`, import.meta.url)
  return existsSync(url) ? JSON.parse(readFileSync(url, 'utf8')) : fallback
}

const empty = { type: 'FeatureCollection', features: [] }

export const seedPlaces = read('places.json', [])
// Both files are written by `npm run import:university`.
export const seedFaculty = read('faculty.json', [])
export const seedSchools = read('schools.json', [])
// Both files are written by `npm run import:osm`.
export const campusMap = read('campus-map.geojson', empty)
export const network = read('network.json', { nodes: {}, edges: [] })
export const router = createRouter(network)
