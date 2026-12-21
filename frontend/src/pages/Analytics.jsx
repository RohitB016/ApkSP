
import { useCallback, useEffect, useState } from 'react'
import {
  Activity,
  BookOpen,
  Clock3,
  Gamepad2,
  MinusCircle,
  RefreshCw,
  Target,
  Monitor,
  CalendarDays,
} from 'lucide-react'
import activityAnalyticsService from '../services/activityAnalyticsService'

function toDateInput(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDuration(seconds = 0) {
  const minutes = Math.floor(Math.max(0, seconds) / 60)
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) return `${remainingMinutes}m`
  if (remainingMinutes === 0) return `${hours}h`
  return `${hours}h ${remainingMinutes}m`
}

function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

function StatCard({ title, seconds, icon: Icon, color, background }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{title}</p>
        <div className={`rounded-lg p-2 ${background}`}>
          <Icon size={20} className={color} />
        </div>
      </div>
      <p className={`mt-3 text-2xl font-bold ${color}`}>
        {formatDuration(seconds)}
      </p>
    </div>
  )
}

function EmptyState({ message }) {
  return (
    <div className="rounded-lg bg-slate-50 p-8 text-center text-sm text-slate-400">
      {message}
    </div>
  )
}

export default function Analytics() {
  const today = new Date()
  const [startDate, setStartDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() - 6)
    return toDateInput(date)
  })
  const [endDate, setEndDate] = useState(() => toDateInput(today))
  const [period, setPeriod] = useState('7')
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadAnalytics = useCallback(async () => {
    if (!startDate || !endDate) return

    if (startDate > endDate) {
      setError('Start date cannot be after end date.')
      setLoading(false)
      return
    }

    setLoading(true)
    setError('')

    try {
      const data = await activityAnalyticsService.getAnalytics(
        startDate,
        endDate
      )
      setAnalytics(data)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load activity analytics.'
      )
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadAnalytics()
  }, [loadAnalytics])

  const selectPeriod = (days) => {
    const end = new Date()
    const start = new Date()
    start.setDate(start.getDate() - (days - 1))

    setPeriod(String(days))
    setStartDate(toDateInput(start))
    setEndDate(toDateInput(end))
  }

  const dailyStats = analytics?.dailyStats || []
  const subjectStats = analytics?.subjectStats || []
  const applicationStats = analytics?.applicationStats || []

  const maxDailySeconds = Math.max(
    1,
    ...dailyStats.map((day) =>
      day.studySeconds + day.distractionSeconds + day.neutralSeconds
    )
  )

  const maxSubjectSeconds = Math.max(
    1,
    ...subjectStats.map((subject) => subject.studySeconds)
  )

  const maxApplicationSeconds = Math.max(
    1,
    ...applicationStats.map((app) => app.totalSeconds)
  )

  const classifiedSeconds =
    (analytics?.studySeconds || 0) +
    (analytics?.distractionSeconds || 0)

  const productivePercentage = classifiedSeconds > 0
    ? Math.round(
        ((analytics?.studySeconds || 0) / classifiedSeconds) * 100
      )
    : 0

  const cards = [
    {
      title: 'Total Tracked',
      seconds: analytics?.totalTrackedSeconds || 0,
      icon: Clock3,
      color: 'text-blue-600',
      background: 'bg-blue-50',
    },
    {
      title: 'Study Time',
      seconds: analytics?.studySeconds || 0,
      icon: BookOpen,
      color: 'text-green-600',
      background: 'bg-green-50',
    },
    {
      title: 'Distraction Time',
      seconds: analytics?.distractionSeconds || 0,
      icon: Gamepad2,
      color: 'text-red-600',
      background: 'bg-red-50',
    },
    {
      title: 'Neutral Time',
      seconds: analytics?.neutralSeconds || 0,
      icon: MinusCircle,
      color: 'text-slate-600',
      background: 'bg-slate-100',
    },
  ]

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={23} className="text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Study Analytics
            </h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Understand your study habits and computer activity.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays size={19} className="text-blue-600" />
          <h2 className="font-semibold text-slate-900">Date Range</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => selectPeriod(7)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              period === '7'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Last 7 days
          </button>

          <button
            type="button"
            onClick={() => selectPeriod(30)}
            className={`rounded-lg px-4 py-2 text-sm font-medium ${
              period === '30'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Last 30 days
          </button>

          <span className="mx-2 text-sm text-slate-400">Custom:</span>

          <input
            type="date"
            value={startDate}
            max={endDate || toDateInput(today)}
            onChange={(event) => {
              setPeriod('custom')
              setStartDate(event.target.value)
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
          />

          <span className="text-sm text-slate-400">to</span>

          <input
            type="date"
            value={endDate}
            min={startDate}
            max={toDateInput(today)}
            onChange={(event) => {
              setPeriod('custom')
              setEndDate(event.target.value)
            }}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
          Loading analytics...
        </div>
      ) : analytics ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {cards.map((card) => (
              <StatCard key={card.title} {...card} />
            ))}
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
              <div className="flex items-center gap-2">
                <Activity size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Daily Activity Trends
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Study, distraction and neutral time by day.
              </p>

              {dailyStats.length > 0 ? (
                <>
                  <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-500">
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-green-500" />
                      Study
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-red-400" />
                      Distraction
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
                      Neutral
                    </span>
                  </div>

                  <div className="mt-6 flex h-64 items-end gap-2 overflow-x-auto">
                    {dailyStats.map((day) => {
                      const total =
                        day.studySeconds +
                        day.distractionSeconds +
                        day.neutralSeconds

                      return (
                        <div
                          key={day.date}
                          className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
                        >
                          <span className="text-center text-[10px] text-slate-400">
                            {formatDuration(total)}
                          </span>

                          <div
                            className="flex w-full max-w-12 flex-1 flex-col justify-end overflow-hidden rounded-t-md bg-slate-100"
                            title={`Study: ${formatDuration(day.studySeconds)}, Distraction: ${formatDuration(day.distractionSeconds)}, Neutral: ${formatDuration(day.neutralSeconds)}`}
                          >
                            <div
                              className="w-full bg-slate-400"
                              style={{
                                height: `${(day.neutralSeconds / maxDailySeconds) * 100}%`,
                              }}
                            />
                            <div
                              className="w-full bg-red-400"
                              style={{
                                height: `${(day.distractionSeconds / maxDailySeconds) * 100}%`,
                              }}
                            />
                            <div
                              className="w-full bg-green-500"
                              style={{
                                height: `${(day.studySeconds / maxDailySeconds) * 100}%`,
                              }}
                            />
                          </div>

                          <span className="text-xs text-slate-500">
                            {formatDate(day.date)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </>
              ) : (
                <EmptyState message="No daily activity found for this period." />
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <Target size={19} className="text-green-600" />
                <h2 className="font-semibold text-slate-900">
                  Productivity
                </h2>
              </div>

              <p className="mt-1 text-sm text-slate-500">
                Study time compared with classified distraction time.
              </p>

              <p className="mt-8 text-center text-4xl font-bold text-green-600">
                {productivePercentage}%
              </p>

              <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-green-500 transition-all"
                  style={{ width: `${productivePercentage}%` }}
                />
              </div>

              <div className="mt-5 space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Study</span>
                  <span className="font-semibold text-green-600">
                    {formatDuration(analytics.studySeconds)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Distraction</span>
                  <span className="font-semibold text-red-500">
                    {formatDuration(analytics.distractionSeconds)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Unassigned study</span>
                  <span className="font-semibold text-slate-700">
                    {formatDuration(analytics.unassignedStudySeconds)}
                  </span>
                </div>
              </div>

              {classifiedSeconds === 0 && (
                <p className="mt-4 text-xs text-slate-400">
                  Productivity appears after classified activity is recorded.
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <BookOpen size={19} className="text-green-600" />
                <h2 className="font-semibold text-slate-900">
                  Subject-wise Study Time
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Study activity assigned to each subject.
              </p>

              <div className="mt-6 space-y-5">
                {subjectStats.length > 0 ? (
                  subjectStats.map((subject) => (
                    <div key={subject.subjectId}>
                      <div className="mb-2 flex justify-between gap-3">
                        <span className="truncate text-sm font-medium text-slate-700">
                          {subject.subjectName}
                        </span>
                        <span className="shrink-0 text-sm font-semibold text-slate-600">
                          {formatDuration(subject.studySeconds)}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-green-500"
                          style={{
                            width: `${(subject.studySeconds / maxSubjectSeconds) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState message="No subject-wise study activity. Assign subjects to your recorded activities." />
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2">
                <Monitor size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-900">
                  Application Usage
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Applications ranked by tracked time.
              </p>

              <div className="mt-6 space-y-5">
                {applicationStats.length > 0 ? (
                  applicationStats.map((app) => (
                    <div key={app.appName}>
                      <div className="mb-2 flex flex-wrap justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-700">
                          {app.appName}
                        </span>
                        <span className="text-sm font-semibold text-slate-600">
                          {formatDuration(app.totalSeconds)}
                        </span>
                      </div>

                      <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="bg-green-500"
                          style={{
                            width: `${(app.studySeconds / maxApplicationSeconds) * 100}%`,
                          }}
                        />
                        <div
                          className="bg-red-400"
                          style={{
                            width: `${(app.distractionSeconds / maxApplicationSeconds) * 100}%`,
                          }}
                        />
                        <div
                          className="bg-slate-400"
                          style={{
                            width: `${(app.neutralSeconds / maxApplicationSeconds) * 100}%`,
                          }}
                        />
                      </div>

                      <div className="mt-1 flex gap-3 text-xs text-slate-400">
                        <span>Study: {formatDuration(app.studySeconds)}</span>
                        <span>
                          Distraction: {formatDuration(app.distractionSeconds)}
                        </span>
                        <span>Neutral: {formatDuration(app.neutralSeconds)}</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState message="No application usage found for this period." />
                )}
              </div>
            </div>
          </div>
        </>
      ) : (
        <EmptyState message="No analytics data available." />
      )}
    </section>
  )
}
