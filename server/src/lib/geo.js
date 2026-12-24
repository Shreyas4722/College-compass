const R = 6371008.8
const rad = (d) => (d * Math.PI) / 180

export function distance(a, b) {
  const dLat = rad(b.lat - a.lat)
  const dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/** Compass bearing from a to b, 0-360 with 0 = north. */
export function bearing(a, b) {
  const x = (b.lng - a.lng) * Math.cos(rad((a.lat + b.lat) / 2))
  const y = b.lat - a.lat
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360
}

/** Closest point to p on segment ab. A flat projection is accurate at campus scale. */
export function projectOnSegment(p, a, b) {
  const k = Math.cos(rad(p.lat))
  const bx = (b.lng - a.lng) * k
  const by = b.lat - a.lat
  const px = (p.lng - a.lng) * k
  const py = p.lat - a.lat
  const len2 = bx * bx + by * by
  const t = len2 ? Math.max(0, Math.min(1, (px * bx + py * by) / len2)) : 0
  return { t, lat: a.lat + t * (b.lat - a.lat), lng: a.lng + t * (b.lng - a.lng) }
}
