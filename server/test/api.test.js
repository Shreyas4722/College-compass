import test, { after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import request from 'supertest'

process.env.ADMIN_TOKEN = 'test-token'
const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017/college_compass_test'

const { createApp } = await import('../src/app.js')
const { createRouter } = await import('../src/lib/routing.js')
const { seed, seedIfEmpty } = await import('../src/lib/seed.js')
const { default: Place } = await import('../src/models/Place.js')
const { default: FacultyMember } = await import('../src/models/FacultyMember.js')
const { router: campusRouter, seedPlaces } = await import('../src/lib/campusData.js')
const { gridNetwork } = await import('./fixtures.js')

const api = request(createApp({ router: createRouter(gridNetwork) }))
const admin = (r) => r.set('Authorization', 'Bearer test-token')
const pin = (slug, lat, lng) => admin(api.patch(`/api/places/${slug}`)).send({ position: { lat, lng } })

before(() => mongoose.connect(uri, { serverSelectionTimeoutMS: 4000 }))
after(async () => {
  await mongoose.connection.dropDatabase()
  await mongoose.disconnect()
})
beforeEach(async () => {
  await Place.deleteMany({})
  await FacultyMember.deleteMany({})
  await seed()
})

test('lists, filters and searches places', async () => {
  const all = await api.get('/api/places').expect(200)
  assert.equal(all.body.length, seedPlaces.length)
  const food = await api.get('/api/places?category=dining&q=nescafe').expect(200)
  assert.deepEqual(food.body.map((p) => p.slug), ['nescafe'])
  const moot = await api.get('/api/places?q=moot').expect(200)
  assert.equal(moot.body[0].building, 'Learning Centre 1')
  await api.get('/api/places?category=nope').expect(400)
  await api.get('/api/places?q=(((').expect(200)
})

test('lists and searches faculty', async () => {
  const all = await api.get('/api/faculty').expect(200)
  assert.equal(all.body.length, 174)
  const law = await api.get('/api/faculty?department=Law').expect(200)
  assert.ok(law.body.length && law.body.every((f) => f.department === 'Law'))
})

test('writes need the admin token', async () => {
  const body = { name: 'New Lab', category: 'academic' }
  await api.post('/api/places').send(body).expect(401)
  await api.post('/api/places').set('Authorization', 'Bearer wrong').send(body).expect(401)
  await api.delete('/api/faculty/dr-anirudh-sridhar').expect(401)
  await admin(api.post('/api/places')).send(body).expect(201)
  await admin(api.post('/api/places')).send(body).expect(409)
})

test('writes are validated', async () => {
  await admin(api.post('/api/places')).send({ name: 'X' }).expect(400)
  await pin('library', 28.6, 77.2).expect(400) // Delhi
  await admin(api.patch('/api/places/library')).send({ $set: { name: 'x' } }).expect(400)
  await admin(api.patch('/api/faculty/dr-anirudh-sridhar')).send({ placeSlug: 'nowhere' }).expect(400)
})

test('pinned places can be routed between, and unpinned ones say why not', async () => {
  await Place.updateMany({}, { $unset: { position: 1 } })
  const blocked = await api.get('/api/route?from=main-gate&to=library').expect(422)
  assert.match(blocked.body.error, /not been pinned/)
  await pin('main-gate', 12.73, 77.709).expect(200)
  const saved = await pin('library', 12.731, 77.71).expect(200)
  assert.equal(saved.body.position.source, 'survey')
  const r = await api.get('/api/route?from=main-gate&to=library').expect(200)
  assert.equal(r.body.steps.at(-1).text, 'Arrive at Central Library')
  await api.get('/api/route?from=12.7301,77.7091&to=library').expect(200)
  await api.get('/api/route?from=library&to=library').expect(400)
  await api.get('/api/route?from=nowhere&to=library').expect(404)
})

test('re-seeding keeps hand-placed pins and does not duplicate', async () => {
  await pin('library', 12.731, 77.71).expect(200)
  await seed()
  assert.equal((await Place.findOne({ slug: 'library' })).position.lat, 12.731)
  assert.equal(await Place.countDocuments(), seedPlaces.length)
  assert.equal(await seedIfEmpty(), null)
})

test('moving a building moves the schools inside it', async () => {
  await pin('learning-centre-2', 12.7318, 77.7083).expect(200)
  assert.equal((await Place.findOne({ slug: 'school-of-design' })).position.lat, 12.7318)
  assert.notEqual((await Place.findOne({ slug: 'school-of-law' })).position.lat, 12.7318)
})

test('unknown routes return JSON 404', async () => {
  const r = await api.get('/api/nope').expect(404)
  assert.equal(r.body.error, 'Not found')
})

test('every pinned seed place can be reached from the main gate on the real network', () => {
  const pinned = seedPlaces.filter((p) => p.position)
  const gate = pinned.find((p) => p.slug === 'main-gate')
  assert.ok(pinned.length >= 4)
  assert.ok(seedPlaces.every((p) => !p.building || seedPlaces.some((b) => b.name === p.building)), 'unknown building')
  for (const p of pinned.filter((x) => x !== gate)) {
    const r = campusRouter.findRoute(gate.position, p.position)
    assert.ok(r && r.distanceM < 2000, `${p.name}: ${r?.distanceM}`)
  }
})
