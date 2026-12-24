import mongoose from 'mongoose'
import { config } from '../src/config.js'
import { seed } from '../src/lib/seed.js'

await mongoose.connect(config.mongoUri)
const n = await seed()
console.log(`Seeded ${n.places} places and ${n.faculty} faculty members`)
await mongoose.disconnect()
