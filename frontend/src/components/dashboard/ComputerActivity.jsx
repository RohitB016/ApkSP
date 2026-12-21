
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Monitor, Clock3, AppWindow, RefreshCw, 
  BookOpen, Gamepad2, MinusCircle, Target, BookMarked
} from 'lucide-react'
import activityLogService from '../../services/activityLogService'
import { groupActivities } from '../../utils/activityUtils'
import subjectService from '../../services/subjectService'

function getDayStart(date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}

function formatDuration(seconds = 0) {
  const totalMinutes = Math.floor(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) return `${minutes}m`
  if (minutes === 0) return `${hours}h`
  return `${hours}h ${minutes}m`
}

function getCategory(activity) {
  return ['Study', 'Distraction'].includes(activity.category)
    ? activity.category
    : 'Neutral'
}

function getCategoryStyle(category) {
  if (category === 'Study') {
    return {
      badge: 'bg-green-50 text-green-700',
      bar: 'bg-green-500',
      icon: BookOpen,
    }
  }

  if (category === 'Distraction') {
    return {
      badge: 'bg-red-50 text-red-700',
      bar: 'bg-red-500',
      icon: Gamepad2,
    }
  }

  return {
    badge: 'bg-slate-100 text-slate-600',
    bar: 'bg-slate-400',
    icon: MinusCircle,
  }
}

function getOverlapSeconds(activity, start, end) {
  const activityStart = new Date(activity.startedAt)
  const activityEnd = new Date(activity.endedAt)

  if (
    Number.isNaN(activityStart.getTime()) ||
    Number.isNaN(activityEnd.getTime())
  ) return 0

  const overlapStart = Math.max(activityStart.getTime(), start.getTime())
  const overlapEnd = Math.min(activityEnd.getTime(), end.getTime())

  if (overlapEnd <= overlapStart) return 0

  return Math.floor((overlapEnd - overlapStart) / 1000)
}

function getUsageForPeriod(activities, start, end) {
  return activities.reduce(
    (total, activity) =>
      total + getOverlapSeconds(activity, start, end),
    0
  )
}

function getCategoryUsage(activities, category, start, end) {
  return activities.reduce((total, activity) => {
    if (getCategory(activity) !== category) return total
    return total + getOverlapSeconds(activity, start, end)
  }, 0)
}

export default function ComputerActivity() {
  const [activities, setActivities] = useState([])
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [assignmentError, setAssignmentError] = useState('')

  const loadActivities = useCallback(async () => {
    try {
      setError('')
      const data = await activityLogService.getAll()
      setActivities(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load computer activity.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  const loadSubjects = useCallback(async () => {
    try {
      const data = await subjectService.getAll()
      setSubjects(Array.isArray(data) ? data : [])
    } catch {
      setAssignmentError('Unable to load subjects.')
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadActivities()
    loadSubjects()

    const interval = window.setInterval(loadActivities, 15000)
    return () => window.clearInterval(interval)
  }, [loadActivities, loadSubjects])

  // Long stays in one window are stored as 1-minute chunks. Show them as
  // one row and apply any change to every chunk of that row.
  const groupedActivities = useMemo(
    () => groupActivities(activities),
    [activities]
  )

  const idsFor = (activityId) =>
    groupedActivities.find((group) => group.id === activityId)?.ids ?? [
      activityId,
    ]

  const mergeUpdates = (ids, updates) => {
    setActivities((previous) =>
      previous.map((activity) => {
        const index = ids.indexOf(activity.id)

        return index >= 0 && updates[index]
          ? { ...activity, ...updates[index] }
          : activity
      })
    )
  }

  const handleSubjectChange = async (activityId, value) => {
    const subjectId = value === '' ? null : Number(value)

    try {
      setSavingId(activityId)
      setAssignmentError('')

      const ids = idsFor(activityId)
      const updates = await Promise.all(
        ids.map((id) => activityLogService.assignSubject(id, subjectId))
      )

      mergeUpdates(ids, updates)
    } catch (err) {
      setAssignmentError(
        err.response?.data?.message ||
        'Unable to update activity subject.'
      )
    } finally {
      setSavingId(null)
    }
  }
    const handleSuggestionDecision = async (activityId, decision) => {
    try {
      setSavingId(activityId)
      setAssignmentError('')

      const ids = idsFor(activityId)
      const settled = await Promise.allSettled(
        ids.map((id) =>
          decision === 'accept'
            ? activityLogService.acceptSuggestion(id)
            : activityLogService.rejectSuggestion(id)
        )
      )

      mergeUpdates(
        ids,
        settled.map((result) =>
          result.status === 'fulfilled' ? result.value : null
        )
      )

      if (settled.every((result) => result.status === 'rejected')) {
        throw settled[0].reason
      }
    } catch (err) {
      setAssignmentError(
        err.response?.data?.message ||
        `Unable to ${decision} subject suggestion.`
      )
    } finally {
      setSavingId(null)
    }
  }
  const now = new Date()
  const todayStart = getDayStart(now)
  const todayEnd = new Date(todayStart)
  todayEnd.setDate(todayEnd.getDate() + 1)

  const todayActivities = activities.filter((activity) =>
    getOverlapSeconds(activity, todayStart, todayEnd) > 0
  )

  const todaySeconds = getUsageForPeriod(
    activities, todayStart, todayEnd
  )

  const studySeconds = getCategoryUsage(
    activities, 'Study', todayStart, todayEnd
  )

  const distractionSeconds = getCategoryUsage(
    activities, 'Distraction', todayStart, todayEnd
  )

  const neutralSeconds = getCategoryUsage(
    activities, 'Neutral', todayStart, todayEnd
  )

  const classifiedSeconds = studySeconds + distractionSeconds

  const productivePercentage = classifiedSeconds > 0
    ? Math.round((studySeconds / classifiedSeconds) * 100)
    : 0

  const appUsage = Object.values(
    todayActivities.reduce((result, activity) => {
      const appName = activity.appName || 'Unknown'
      const category = getCategory(activity)
      const key = `${appName}::${category}`

      if (!result[key]) {
        result[key] = { appName, category, seconds: 0 }
      }

      result[key].seconds += getOverlapSeconds(
        activity, todayStart, todayEnd
      )

      return result
    }, {})
  ).sort((a, b) => b.seconds - a.seconds)

  const weeklyUsage = (() => {
    const weekStart = getDayStart(now)
    const dayOfWeek = (weekStart.getDay() + 6) % 7
    weekStart.setDate(weekStart.getDate() - dayOfWeek)

    return Array.from({ length: 7 }, (_, index) => {
      const dayStart = new Date(weekStart)
      dayStart.setDate(dayStart.getDate() + index)

      const dayEnd = new Date(dayStart)
      dayEnd.setDate(dayEnd.getDate() + 1)

      return {
        label: dayStart.toLocaleDateString('en-IN', {
          weekday: 'short',
        }),
        seconds: getUsageForPeriod(
          activities, dayStart, dayEnd
        ),
      }
    })
  })()

  const maxWeeklySeconds = Math.max(
    ...weeklyUsage.map((day) => day.seconds),
    1
  )

  const recentActivities = groupedActivities.slice(0, 10)

  const categoryCards = [
    {
      title: 'Study Time',
      seconds: studySeconds,
      icon: BookOpen,
      color: 'text-green-600',
      background: 'bg-green-50',
    },
    {
      title: 'Distraction Time',
      seconds: distractionSeconds,
      icon: Gamepad2,
      color: 'text-red-600',
      background: 'bg-red-50',
    },
    {
      title: 'Neutral Time',
      seconds: neutralSeconds,
      icon: MinusCircle,
      color: 'text-slate-600',
      background: 'bg-slate-100',
    },
  ]

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Monitor size={21} className="text-blue-600" />
            <h2 className="text-xl font-bold text-slate-900">
              Computer Activity
            </h2>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Application usage, study classification and subject tracking.
          </p>
        </div>

        <button
          type="button"
          onClick={loadActivities}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {assignmentError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
          {assignmentError}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading computer activity...
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Computer time today
                </p>
                <Clock3 size={20} className="text-blue-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {formatDuration(todaySeconds)}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Based on recorded application activity
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">
                  Applications used today
                </p>
                <AppWindow size={20} className="text-blue-600" />
              </div>
              <p className="mt-3 text-2xl font-bold text-slate-900">
                {new Set(todayActivities.map(
                  (activity) => activity.appName || 'Unknown'
                )).size}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Distinct applications recorded today
              </p>
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2">
              <Target size={19} className="text-blue-600" />
              <h3 className="font-semibold text-slate-900">
                Study Intelligence
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {categoryCards.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-slate-500">
                        {item.title}
                      </p>
                      <div className={`rounded-lg p-2 ${item.background}`}>
                        <Icon size={19} className={item.color} />
                      </div>
                    </div>
                    <p className={`mt-3 text-2xl font-bold ${item.color}`}>
                      {formatDuration(item.seconds)}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {todaySeconds > 0
                        ? `${Math.round((item.seconds / todaySeconds) * 100)}% of computer time`
                        : 'No activity recorded'}
                    </p>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Productive Time
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Study time compared with classified distraction time.
                </p>
              </div>
              <span className="text-2xl font-bold text-green-600">
                {productivePercentage}%
              </span>
            </div>

            <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-green-500 transition-all"
                style={{ width: `${productivePercentage}%` }}
              />
            </div>

            <div className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate-500">
              <span>Study: {formatDuration(studySeconds)}</span>
              <span>Distraction: {formatDuration(distractionSeconds)}</span>
            </div>

            {classifiedSeconds === 0 && (
              <p className="mt-3 text-xs text-slate-400">
                Percentage will appear after classified activity is recorded.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-semibold text-slate-900">
                Application Usage Today
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Time spent in each application and its category.
              </p>

              <div className="mt-5 space-y-5">
                {appUsage.length > 0 ? (
                  appUsage.slice(0, 7).map((app) => {
                    const percentage = todaySeconds > 0
                      ? Math.round((app.seconds / todaySeconds) * 100)
                      : 0

                    const style = getCategoryStyle(app.category)

                    return (
                      <div key={`${app.appName}-${app.category}`}>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-medium text-slate-700">
                              {app.appName}
                            </span>
                            <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
                              {app.category}
                            </span>
                          </div>
                          <span className="shrink-0 text-sm font-semibold text-slate-700">
                            {formatDuration(app.seconds)}
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${style.bar}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-400">
                    No computer activity recorded today.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h3 className="font-semibold text-slate-900">
                Weekly Computer Usage
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Recorded application time this week.
              </p>

              <div className="mt-6 flex h-52 items-end justify-between gap-2">
                {weeklyUsage.map((day) => {
                  const height = Math.max(
                    day.seconds > 0 ? 5 : 0,
                    (day.seconds / maxWeeklySeconds) * 100
                  )

                  return (
                    <div
                      key={day.label}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                    >
                      <div className="flex h-full w-full items-end">
                        <div
                          className="w-full rounded-t-md bg-blue-500"
                          style={{ height: `${height}%` }}
                          title={formatDuration(day.seconds)}
                        />
                      </div>
                      <span className="text-xs text-slate-500">
                        {day.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2">
              <BookMarked size={19} className="text-blue-600" />
              <div>
                <h3 className="font-semibold text-slate-900">
                  Subject-wise Activity Mapping
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  Assign each recorded activity to the subject you were studying.
                </p>
              </div>
            </div>

            <div className="mt-5 divide-y divide-slate-100">
              {recentActivities.length > 0 ? (
                recentActivities.map((activity) => {
                  const category = getCategory(activity)
                  const style = getCategoryStyle(category)

                  return (
                    <div
                      key={activity.id}
                      className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-800">
                            {activity.appName}
                          </p>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style.badge}`}>
                            {category}
                          </span>
                        </div>

                        <p className="mt-1 break-words text-xs text-slate-500">
                          {activity.windowTitle}
                        </p>
                        {activity.suggestedSubjectId != null &&
  activity.suggestionStatus === 'PENDING' && (
    <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-blue-700">
            Suggested subject
          </p>
          <p className="mt-1 text-sm font-medium text-slate-800">
            {activity.suggestedSubjectName}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Match score: {activity.suggestionScore}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            disabled={savingId === activity.id}
            onClick={() =>
              handleSuggestionDecision(activity.id, 'accept')
            }
            className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            Accept
          </button>

          <button
            type="button"
            disabled={savingId === activity.id}
            onClick={() =>
              handleSuggestionDecision(activity.id, 'reject')
            }
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Reject
          </button>
        </div>
      </div>
    </div>
  )}
                        <p className="mt-1 text-xs text-slate-400">
                          {new Date(activity.startedAt).toLocaleString('en-IN')}
                          {' · '}
                          {formatDuration(activity.durationSeconds)}
                        </p>
                      </div>

                      <div className="w-full sm:w-64">
                        <label
                          htmlFor={`subject-${activity.id}`}
                          className="mb-1 block text-xs font-medium text-slate-500"
                        >
                          Assign subject
                        </label>

                        <select
                          id={`subject-${activity.id}`}
                          value={activity.subjectId ?? ''}
                          disabled={savingId === activity.id}
                          onChange={(event) =>
                            handleSubjectChange(
                              activity.id,
                              event.target.value
                            )
                          }
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
                        >
                          <option value="">Unassigned</option>
                          {subjects.map((subject) => (
                            <option
                              key={subject.id}
                              value={subject.id}
                            >
                              {subject.name}
                            </option>
                          ))}
                        </select>

                        {savingId === activity.id && (
                          <p className="mt-1 text-xs text-blue-600">
                            Saving subject...
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })
              ) : (
                <div className="py-8 text-center text-sm text-slate-400">
                  No computer activity records found.
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
