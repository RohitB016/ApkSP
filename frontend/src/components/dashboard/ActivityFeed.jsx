import { useEffect, useMemo, useState } from 'react'
import { Activity, Moon, Pause, Radio, Search } from 'lucide-react'

import activityLogService from '../../services/activityLogService'
import { formatDuration, groupActivities } from '../../utils/activityUtils'

const POLL_MS = 8000
const PAGE_SIZE = 40

const categoryStyle = {
  Study: 'bg-green-100 text-green-700',
  Distraction: 'bg-red-100 text-red-700',
  Neutral: 'bg-slate-100 text-slate-600',
}

function categoryOf(activity) {
  return ['Study', 'Distraction'].includes(activity.category)
    ? activity.category
    : 'Neutral'
}

function clock(value) {
  return new Date(value).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

function dayLabel(value) {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  if (date.toDateString() === today.toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'

  return date.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function elapsedText(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(seconds / 60)
  const s = seconds % 60

  return `${m}m ${String(s).padStart(2, '0')}s`
}

export default function ActivityFeed({ live }) {
  const [activities, setActivities] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')
  const [category, setCategory] = useState('All')
  const [range, setRange] = useState('today')
  const [query, setQuery] = useState('')
  const [visible, setVisible] = useState(PAGE_SIZE)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const data = await activityLogService.getAll()

        if (!cancelled) {
          setActivities(Array.isArray(data) ? data : [])
          setError('')
          setLoaded(true)
        }
      } catch {
        if (!cancelled) setError('Unable to load the activity feed.')
      }
    }

    const first = setTimeout(load, 0)
    const timer = setInterval(load, POLL_MS)

    return () => {
      cancelled = true
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const groups = useMemo(() => groupActivities(activities), [activities])

  const filtered = useMemo(() => {
    const todayText = new Date().toDateString()
    const needle = query.trim().toLowerCase()

    return groups.filter((group) => {
      if (
        range === 'today' &&
        new Date(group.startedAt).toDateString() !== todayText
      ) {
        return false
      }

      if (category !== 'All' && categoryOf(group) !== category) return false

      if (needle) {
        const text = `${group.appName} ${group.windowTitle}`.toLowerCase()
        if (!text.includes(needle)) return false
      }

      return true
    })
  }, [groups, category, range, query])

  const totals = useMemo(() => {
    const result = { Study: 0, Neutral: 0, Distraction: 0 }

    for (const group of filtered) {
      result[categoryOf(group)] += group.durationSeconds
    }

    return result
  }, [filtered])

  const shown = filtered.slice(0, visible)
  const serverNow = now + (live?.clockOffset ?? 0)

  const liveRow = (() => {
    if (!live || !live.online) return null

    if (live.state === 'IDLE') {
      return { icon: <Moon size={15} />, label: 'IDLE', style: 'bg-amber-50 border-amber-200', text: 'No keyboard or mouse activity' }
    }

    if (live.state === 'PAUSED') {
      return { icon: <Pause size={15} />, label: 'PAUSED', style: 'bg-slate-100 border-slate-300', text: 'Tracking is paused' }
    }

    return { icon: <Radio size={15} className="animate-pulse" />, label: 'NOW', style: 'bg-green-50 border-green-200', text: null }
  })()

  let lastDay = ''

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Activity size={19} className="text-blue-600" />
            Everything the tracker sees
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Every window the desktop tracker records, in order — the same as
            its own log. Updates automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-green-100 px-3 py-1 text-green-700">
            Study {formatDuration(totals.Study)}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-slate-600">
            Neutral {formatDuration(totals.Neutral)}
          </span>
          <span className="rounded-full bg-red-100 px-3 py-1 text-red-700">
            Distraction {formatDuration(totals.Distraction)}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setVisible(PAGE_SIZE)
            }}
            placeholder="Search app or window title…"
            className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          {['All', 'Study', 'Neutral', 'Distraction'].map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setCategory(item)
                setVisible(PAGE_SIZE)
              }}
              className={`rounded-md px-3 py-1 ${
                category === item
                  ? 'bg-white font-semibold shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
          {[
            ['today', 'Today'],
            ['all', 'All time'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => {
                setRange(value)
                setVisible(PAGE_SIZE)
              }}
              className={`rounded-md px-3 py-1 ${
                range === value
                  ? 'bg-white font-semibold shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-4 max-h-[34rem] overflow-y-auto rounded-xl border border-slate-100">
        {liveRow && (
          <div className={`flex items-center gap-3 border-b px-4 py-3 ${liveRow.style}`}>
            <span className="flex w-16 shrink-0 items-center gap-1.5 text-xs font-bold text-slate-700">
              {liveRow.icon}
              {liveRow.label}
            </span>
            <div className="min-w-0 flex-1">
              {liveRow.text ? (
                <p className="text-sm text-slate-600">
                  {liveRow.text}
                  {live.appName ? ` · last window: ${live.appName}` : ''}
                </p>
              ) : (
                <>
                  <p className="text-sm font-semibold text-slate-900">
                    {live.appName}
                    <span
                      className={`ml-2 rounded-full px-2 py-0.5 text-xs font-medium ${
                        categoryStyle[live.category] || categoryStyle.Neutral
                      }`}
                    >
                      {live.category}
                    </span>
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {live.windowTitle}
                  </p>
                </>
              )}
            </div>
            {!liveRow.text && (
              <span className="shrink-0 font-mono text-sm font-semibold text-slate-700">
                {elapsedText((serverNow - live.sinceEpochMs) / 1000)}
              </span>
            )}
          </div>
        )}

        {!loaded ? (
          <p className="p-8 text-center text-sm text-slate-400">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-400">
            No activity matches. Start tracking and your windows appear here
            within a minute.
          </p>
        ) : (
          shown.map((group) => {
            const label = dayLabel(group.startedAt)
            const showDay = label !== lastDay
            lastDay = label
            const cat = categoryOf(group)

            return (
              <div key={group.id}>
                {showDay && (
                  <div className="sticky top-0 bg-slate-50 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                    {label}
                  </div>
                )}
                <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0">
                  <span className="w-28 shrink-0 pt-0.5 font-mono text-xs text-slate-500">
                    {clock(group.startedAt)}
                    <br />
                    <span className="text-slate-400">{clock(group.endedAt)}</span>
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-800">
                      {group.appName}
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${categoryStyle[cat]}`}
                      >
                        {cat}
                      </span>
                      {group.subjectName && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                          {group.subjectName}
                        </span>
                      )}
                      {!group.subjectName &&
                        group.suggestedSubjectName &&
                        group.suggestionStatus === 'PENDING' && (
                          <span className="rounded-full border border-dashed border-blue-300 px-2 py-0.5 text-xs font-medium text-blue-600">
                            Suggested: {group.suggestedSubjectName}
                          </span>
                        )}
                    </p>
                    <p className="mt-0.5 break-words text-xs text-slate-500">
                      {group.windowTitle}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-slate-700">
                    {formatDuration(group.durationSeconds)}
                  </span>
                </div>
              </div>
            )
          })
        )}
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>
          {filtered.length} {filtered.length === 1 ? 'activity' : 'activities'}
        </span>
        {filtered.length > visible && (
          <button
            type="button"
            onClick={() => setVisible((count) => count + PAGE_SIZE)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
          >
            Show more
          </button>
        )}
      </div>
    </section>
  )
}
