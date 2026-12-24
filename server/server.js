import mongoose from 'mongoose'
import { createApp } from './src/app.js'
import { config } from './src/config.js'
import { seedIfEmpty } from './src/lib/seed.js'

await mongoose.connect(config.mongoUri)
const seeded = await seedIfEmpty()
if (seeded) console.log(`Empty database: seeded ${seeded.places} places and ${seeded.faculty} faculty members`)
if (!config.adminToken) console.warn('ADMIN_TOKEN is not set, so editing is disabled')

const server = createApp().listen(config.port, () => console.log(`API listening on port ${config.port}`))

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  }))
}
