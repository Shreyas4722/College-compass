# College Compass

Map, walking directions and faculty directory for Alliance University's Central Campus in Anekal, Bengaluru.

- **Map**: campus buildings and paths from OpenStreetMap, with a satellite view.
- **Directions**: shortest walking route along mapped paths, with turn-by-turn steps, from any pinned place or your own location.
- **Faculty**: 174 people, searchable by name, role, department or university.
- **Map editor** (`/admin`): pin places by clicking the map or standing at the entrance and using GPS.
- **Offline**: the place list, campus outline and faculty directory work after the first visit. Directions and background map images need a connection.

Links can be shared: `/?place=library`, or `/?from=main-gate&to=library`.

## Run it locally

You need Node.js 20.19 or later and MongoDB (local, or a free Atlas cluster).

```bash
cd server
npm install
cp .env.example .env   # set MONGODB_URI and ADMIN_TOKEN
npm run dev            # http://localhost:5000, fills an empty database by itself
```

In a second terminal:

```bash
cd client
npm install
npm run dev            # http://localhost:3000
```

## Tests

The API tests need a running MongoDB. They use, and then drop, a separate `college_compass_test` database.

```bash
cd server
npm test
```

## Where the data comes from

| File in `server/data` | Source |
| --- | --- |
| `campus-map.geojson`, `network.json` | OpenStreetMap, written by `npm run import:osm` |
| `places.json` | The team's list of places. Positions come from OpenStreetMap when the name matches exactly |
| `faculty.json` | The list from version 1 of this app, based on the university website |

Places without a known position are shown as "Not on the map yet" and can't be used for directions. We never guess a position. Pin them at `/admin`.

`npm run seed` loads `places.json` and `faculty.json` into the database. It deletes nothing and keeps pins that were set by hand, but it does overwrite other edits to those same records.

Map data © OpenStreetMap contributors, available under the [ODbL](https://www.openstreetmap.org/copyright).

## API

| Method and path | What it does |
| --- | --- |
| `GET /api/places?q=&category=` | List or search places |
| `GET /api/places/:slug` | One place |
| `GET /api/faculty?q=&department=` | List or search faculty |
| `GET /api/faculty/:slug` | One person |
| `GET /api/map` | Campus outline as GeoJSON |
| `GET /api/route?from=&to=` | Walking route. Each end is a place slug or `lat,lng` |
| `GET /api/health` | Server and database status |
| `POST`, `PATCH`, `DELETE` on places and faculty | Need `Authorization: Bearer <ADMIN_TOKEN>` |

## Deploy

**API on Render**: root directory `server`, build `npm ci`, start `npm start`. Set `MONGODB_URI`, `ADMIN_TOKEN` and `CORS_ORIGINS`.

**Site on Vercel**: root directory `client`. `client/vercel.json` forwards `/api` to the Render service, so `VITE_API_URL` isn't needed.

Deploy the API first, because the new site can't use the version 1 API. Version 2 uses new collections (`places`, `faculty_members`) and doesn't touch the old ones.

## Team

Animesh Sharma, Abhishek Maurya and Shreyas S U. Mentor: Mr. Sumit Kumar. Design Project 1, Alliance University.
