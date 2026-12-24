import Place from '../models/Place.js'
import FacultyMember from '../models/FacultyMember.js'
import { seedFaculty, seedPlaces } from './campusData.js'

/**
 * Upserts by slug, and deletes nothing. Pins set by hand in the admin page
 * ("survey") win over the ones in the seed file.
 */
export async function seed() {
  const surveyed = new Set(await Place.distinct('slug', { 'position.source': 'survey' }))
  await Place.bulkWrite(seedPlaces.map(({ position, ...place }) => ({
    updateOne: {
      filter: { slug: place.slug },
      update: { $set: { ...place, ...(position && !surveyed.has(place.slug) && { position }) } },
      upsert: true,
    },
  })))
  await FacultyMember.bulkWrite(seedFaculty.map((member) => ({
    updateOne: { filter: { slug: member.slug }, update: { $set: member }, upsert: true },
  })))
  return { places: seedPlaces.length, faculty: seedFaculty.length }
}

export async function seedIfEmpty() {
  if ((await Place.estimatedDocumentCount()) || (await FacultyMember.estimatedDocumentCount())) return null
  return seed()
}
