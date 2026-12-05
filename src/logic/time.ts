/** Times are stored as minutes since midnight (local, "today"). */
export type Minutes = number

/** Parse "4:52 p.m.", "7:00 a.m.", "12:15 p.m." into minutes since midnight. */
export function t(label: string): Minutes {
  const m = label.trim().toLowerCase().match(/^(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/)
  if (!m) throw new Error(`Bad time in scenario data: "${label}" (use e.g. "4:52 p.m.")`)
  let h = Number(m[1]) % 12
  if (m[3] === 'p') h += 12
  return h * 60 + Number(m[2])
}

/** Format minutes since midnight as "4:52 p.m." */
export function fmt(min: Minutes): string {
  const h24 = Math.floor(min / 60) % 24
  const mm = String(min % 60).padStart(2, '0')
  const suffix = h24 < 12 ? 'a.m.' : 'p.m.'
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12
  return `${h12}:${mm} ${suffix}`
}
