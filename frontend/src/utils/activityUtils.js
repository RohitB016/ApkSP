// The tracker saves a long stay in one window as several 1-minute chunks.
// Join consecutive chunks of the same window back into one row so the
// dashboard reads exactly like the tracker's own log.
export function groupActivities(rows, gapMs = 5000) {
  const sorted = [...rows].sort(
    (a, b) => new Date(b.startedAt) - new Date(a.startedAt)
  )

  const groups = []

  for (const row of sorted) {
    const previous = groups[groups.length - 1]

    const sameWindow =
      previous &&
      previous.appName === row.appName &&
      previous.windowTitle === row.windowTitle &&
      new Date(previous.startedAt) - new Date(row.endedAt) <= gapMs

    if (sameWindow) {
      previous.ids.push(row.id)
      previous.durationSeconds += row.durationSeconds || 0
      previous.startedAt = row.startedAt
      continue
    }

    groups.push({
      ...row,
      ids: [row.id],
      durationSeconds: row.durationSeconds || 0,
    })
  }

  return groups
}

export function formatDuration(totalSeconds) {
  const seconds = Math.max(0, Math.round(totalSeconds || 0))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60

  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}
