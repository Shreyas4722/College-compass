import mongoose from 'mongoose'

export const CATEGORIES = ['academic', 'facility', 'dining', 'residence', 'sports', 'entrance']

const placeSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    aliases: [String],
    category: { type: String, required: true, enum: CATEGORIES, index: true },
    building: String,
    floor: String,
    description: String,
    tourUrl: String,
    // Absent until someone has a real coordinate for the place. Never guessed.
    position: {
      type: new mongoose.Schema(
        {
          lat: { type: Number, required: true },
          lng: { type: Number, required: true },
          source: { type: String, enum: ['osm', 'survey'], required: true },
          osmId: String,
        },
        { _id: false },
      ),
      default: undefined,
    },
  },
  { timestamps: true, collection: 'places' },
)

export default mongoose.model('Place', placeSchema)
