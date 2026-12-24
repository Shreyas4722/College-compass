import mongoose from 'mongoose'

const facultySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true },
    department: { type: String, required: true, index: true },
    degree: String,
    university: String,
    photoUrl: String,
    email: String,
    officeHours: String,
    placeSlug: String, // the building this person's office is in, once known
    room: String,
  },
  // A new collection name, so records from v1's "faculties" are left alone.
  { timestamps: true, collection: 'faculty_members' },
)

export default mongoose.model('FacultyMember', facultySchema)
