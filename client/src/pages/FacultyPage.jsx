import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useApi } from '../api'
import Status from '../components/Status'

const initials = (name) => name.replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/i, '').split(/\s+/).slice(0, 2).map((w) => w[0]).join('')

function Photo({ member }) {
  const [failed, setFailed] = useState(false)
  if (failed || !member.photoUrl) return <span className="photo" aria-hidden="true">{initials(member.name)}</span>
  return <img className="photo" src={member.photoUrl} alt="" loading="lazy" width="64" height="64" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
}

export default function FacultyPage() {
  const faculty = useApi('/faculty')
  const [q, setQ] = useState('')
  const [department, setDepartment] = useState('')
  const all = faculty.data || []
  const departments = useMemo(() => [...new Set(all.map((f) => f.department))].sort(), [all])
  const needle = q.trim().toLowerCase()
  const shown = all.filter((f) =>
    (!department || f.department === department) &&
    [f.name, f.role, f.department, f.university, f.degree].join(' ').toLowerCase().includes(needle))

  return (
    <main className="page">
      <h1>Faculty</h1>
      <Status request={faculty} what="faculty" />
      {faculty.data && (
        <>
          <div className="filters">
            <label className="search">
              <Search size={20} aria-hidden="true" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, role or university" aria-label="Search faculty" />
            </label>
            <select value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department">
              <option value="">All departments</option>
              {departments.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <p className="count" role="status">{shown.length} {shown.length === 1 ? 'person' : 'people'}</p>
          <ul className="people">
            {shown.map((f) => (
              <li key={f.slug}>
                <Photo member={f} />
                <div>
                  <h2>{f.name}</h2>
                  <p>{f.role}</p>
                  <p className="muted">{f.department}. {[f.degree, f.university].filter(Boolean).join(', ')}</p>
                  {f.officeHours && <p className="muted">Office hours: {f.officeHours}</p>}
                  {f.email && <a href={`mailto:${f.email}`}>{f.email}</a>}
                  {f.placeSlug && <Link to={`/?place=${f.placeSlug}`}>Find their office{f.room && ` (room ${f.room})`}</Link>}
                </div>
              </li>
            ))}
          </ul>
          {!shown.length && <p className="notice">Nobody matches. Try a surname on its own.</p>}
        </>
      )}
    </main>
  )
}
