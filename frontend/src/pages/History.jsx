
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Clock,
  CalendarDays,
  BookOpen,
  RefreshCw,
  Search,
  History as HistoryIcon,
  Filter,
  X,
} from 'lucide-react'
import sessionService from '../services/sessionService'

function formatDuration(seconds) {
  const total = Math.max(0, Number(seconds) || 0)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const remainingSeconds = total % 60

  if (hours > 0) return `${hours}h ${minutes}m`
  if (minutes > 0) return `${minutes}m ${remainingSeconds}s`
  return `${remainingSeconds}s`
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

function getStatusStyle(status) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-50 text-green-700'
    case 'RUNNING':
      return 'bg-blue-50 text-blue-700'
    case 'PAUSED':
      return 'bg-amber-50 text-amber-700'
    default:
      return 'bg-slate-100 text-slate-600'
  }
}

export default function History() {
  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')

  const fetchHistory = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await sessionService.getHistory()
      setSessions(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your study history. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchHistory()
  }, [fetchHistory])

  const subjects = useMemo(() => {
    const uniqueSubjects = new Map()

    sessions.forEach((session) => {
      if (session.subjectId !== null && session.subjectId !== undefined) {
        uniqueSubjects.set(session.subjectId, session.subjectName)
      }
    })

    return Array.from(uniqueSubjects, ([id, name]) => ({ id, name }))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''))
  }, [sessions])

  const filteredSessions = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return sessions
      .filter((session) => {
        const matchesSearch =
          !keyword ||
          (session.subjectName || '').toLowerCase().includes(keyword)

        const matchesSubject =
          !subjectFilter ||
          String(session.subjectId) === subjectFilter

        const sessionDate = session.startedAt
          ? session.startedAt.slice(0, 10)
          : ''

        const matchesFromDate =
          !fromDate || (sessionDate && sessionDate >= fromDate)

        const matchesToDate =
          !toDate || (sessionDate && sessionDate <= toDate)

        return (
          matchesSearch &&
          matchesSubject &&
          matchesFromDate &&
          matchesToDate
        )
      })
      .sort((a, b) => {
        return new Date(b.startedAt) - new Date(a.startedAt)
      })
  }, [sessions, search, subjectFilter, fromDate, toDate])

  const summary = useMemo(() => {
    const totalSeconds = sessions.reduce(
      (total, session) => total + (Number(session.durationSeconds) || 0),
      0
    )

    const completedSessions = sessions.filter(
      (session) => session.status === 'COMPLETED'
    ).length

    return {
      totalSeconds,
      completedSessions,
      totalSubjects: subjects.length,
    }
  }, [sessions, subjects])

  const clearFilters = () => {
    setSearch('')
    setSubjectFilter('')
    setFromDate('')
    setToDate('')
  }

  const hasFilters = search || subjectFilter || fromDate || toDate

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Study History
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Review your previous study sessions and track your consistency.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistory}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-500">
              Loading your study history...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchHistory}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <Clock size={21} />
                </div>
                <span className="text-xs font-medium text-slate-400">
                  All sessions
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Total Study Time
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {formatDuration(summary.totalSeconds)}
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50 text-green-600">
                  <CalendarDays size={21} />
                </div>
                <span className="text-xs font-medium text-slate-400">
                  Successfully finished
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Completed Sessions
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {summary.completedSessions}
              </h2>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                  <BookOpen size={21} />
                </div>
                <span className="text-xs font-medium text-slate-400">
                  Across your sessions
                </span>
              </div>
              <p className="mt-4 text-sm text-slate-500">
                Subjects Studied
              </p>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                {summary.totalSubjects}
              </h2>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-5 flex items-center gap-2">
              <Filter size={18} className="text-blue-600" />
              <h2 className="font-semibold text-slate-900">
                Filter Study Sessions
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <label
                  htmlFor="history-search"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Search Subject
                </label>
                <div className="relative">
                  <Search
                    size={17}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="history-search"
                    type="text"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search subject..."
                    className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="history-subject"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Subject
                </label>
                <select
                  id="history-subject"
                  value={subjectFilter}
                  onChange={(event) => setSubjectFilter(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">All subjects</option>
                  {subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="history-from"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  From Date
                </label>
                <input
                  id="history-from"
                  type="date"
                  value={fromDate}
                  max={toDate || undefined}
                  onChange={(event) => setFromDate(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="history-to"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  To Date
                </label>
                <input
                  id="history-to"
                  type="date"
                  value={toDate}
                  min={fromDate || undefined}
                  onChange={(event) => setToDate(event.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
              >
                <X size={15} />
                Clear filters
              </button>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
              <div className="flex items-center gap-2">
                <HistoryIcon size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Session Records
                </h2>
              </div>
              <p className="text-sm text-slate-500">
                {filteredSessions.length} of {sessions.length} sessions
              </p>
            </div>

            {filteredSessions.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <HistoryIcon size={36} className="mx-auto text-slate-300" />
                <h3 className="mt-4 font-semibold text-slate-800">
                  {sessions.length === 0
                    ? 'No study sessions yet'
                    : 'No matching sessions found'}
                </h3>
                <p className="mt-2 text-sm text-slate-500">
                  {sessions.length === 0
                    ? 'Start a study session using the timer to see your history here.'
                    : 'Try changing your search or filters.'}
                </p>
                {hasFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Subject
                      </th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Date
                      </th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Start Time
                      </th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        End Time
                      </th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Duration
                      </th>
                      <th className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredSessions.map((session) => (
                      <tr
                        key={session.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <div className="font-medium text-slate-800">
                            {session.subjectName || 'Unknown Subject'}
                          </div>
                          <div className="mt-1 text-xs text-slate-400">
                            Session #{session.id}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatDate(session.startedAt)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatTime(session.startedAt)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {formatTime(session.endedAt)}
                        </td>

                        <td className="px-5 py-4 text-sm font-semibold text-slate-800">
                          {formatDuration(session.durationSeconds)}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(session.status)}`}
                          >
                            {session.status || 'UNKNOWN'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
