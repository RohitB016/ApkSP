
import { useEffect, useState } from 'react'
import {
  BookOpen,
  Clock3,
  Target,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  Timer,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import useDashboard from '../hooks/useDashboard'
import preferenceService from '../services/preferenceService'
import ComputerActivity from '../components/dashboard/ComputerActivity'
import LiveTracker from '../components/dashboard/LiveTracker'
import ActivityFeed from '../components/dashboard/ActivityFeed'
import AutoNotesPanel from '../components/dashboard/AutoNotesPanel'
import useLiveStatus from '../hooks/useLiveStatus'
function formatDuration(seconds = 0) {
  const totalMinutes = Math.floor(seconds / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  return `${hours}h ${String(minutes).padStart(2, '0')}m`
}

function formatMinutes(minutes = 0) {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60

  if (hours === 0) return `${remainingMinutes}m`
  if (remainingMinutes === 0) return `${hours}h`

  return `${hours}h ${remainingMinutes}m`
}

function formatDate(dateString) {
  if (!dateString) return 'Date unavailable'

  return new Date(dateString).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export default function Dashboard() {
  const { live, failed: liveFailed } = useLiveStatus()

  const {
    summary,
    subjects,
    weeklyStats,
    recentSessions,
    loading,
    error,
    refreshDashboard,
  } = useDashboard()

  const [dailyGoal, setDailyGoal] = useState(120)
  const [goalLoading, setGoalLoading] = useState(true)
  const [goalError, setGoalError] = useState('')

  useEffect(() => {
    let active = true

    const loadGoal = async () => {
      try {
        const response = await preferenceService.getPreferences()

        if (active) {
          setDailyGoal(response.dailyGoalMinutes ?? 120)
          setGoalError('')
        }
      } catch {
        if (active) {
          setGoalError('Unable to load your daily study goal.')
        }
      } finally {
        if (active) {
          setGoalLoading(false)
        }
      }
    }

    loadGoal()

    return () => {
      active = false
    }
  }, [])

  const todaySeconds = summary?.todayStudySeconds ?? 0
  const goalSeconds = dailyGoal * 60

  const progressPercentage = goalSeconds > 0
    ? Math.min(100, Math.round((todaySeconds / goalSeconds) * 100))
    : 0

  const remainingSeconds = Math.max(0, goalSeconds - todaySeconds)
  const goalAchieved = todaySeconds >= goalSeconds

  const stats = [
    {
      title: 'Study Time Today',
      value: formatDuration(todaySeconds),
      icon: Clock3,
    },
    {
      title: 'Sessions Completed',
      value: summary?.todayCompletedSessions ?? 0,
      icon: Target,
    },
    {
      title: 'Active Subjects',
      value: subjects.length,
      icon: BookOpen,
    },
    {
      title: 'Weekly Study Time',
      value: formatDuration(summary?.weekStudySeconds),
      icon: TrendingUp,
    },
  ]

  if (loading) {
    return (
      <div className="flex min-h-96 items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-3 text-sm text-slate-500">
            Loading your study dashboard...
          </p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
        <p className="font-semibold text-red-600">
          Unable to load dashboard
        </p>
        <p className="mt-2 text-sm text-slate-500">{error}</p>
        <button
          type="button"
          onClick={refreshDashboard}
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Here's an overview of your study activity.
          </p>
        </div>

        <button
          type="button"
          onClick={refreshDashboard}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Target size={23} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">
                Daily Study Goal
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your progress towards today's target.
              </p>
            </div>
          </div>

          {goalAchieved && !goalLoading && !goalError && (
            <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-sm font-medium text-green-700">
              <CheckCircle2 size={16} />
              Goal achieved
            </span>
          )}
        </div>

        {goalLoading ? (
          <p className="mt-6 text-sm text-slate-500">
            Loading daily goal...
          </p>
        ) : goalError ? (
          <p className="mt-6 text-sm text-red-600">
            {goalError}
          </p>
        ) : (
          <>
            <div className="mt-7 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-sm text-slate-500">
                  Study time completed
                </p>
                <p className="mt-1 text-3xl font-bold text-slate-900">
                  {formatDuration(todaySeconds)}
                </p>
              </div>

              <div className="text-right">
                <p className="text-sm text-slate-500">
                  Daily target
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-800">
                  {formatMinutes(dailyGoal)}
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600">
                  Progress
                </span>
                <span className="text-sm font-bold text-blue-600">
                  {progressPercentage}%
                </span>
              </div>

              <div
                className="h-3 w-full overflow-hidden rounded-full bg-slate-100"
                role="progressbar"
                aria-label="Daily study goal progress"
                aria-valuenow={progressPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalAchieved ? 'bg-green-500' : 'bg-blue-600'
                  }`}
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-4">
                <Timer size={21} className="text-blue-600" />
                <div>
                  <p className="text-xs text-slate-500">
                    {goalAchieved ? 'Extra study time' : 'Time remaining'}
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {formatDuration(
                      goalAchieved
                        ? todaySeconds - goalSeconds
                        : remainingSeconds
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-4">
                <CheckCircle2 size={21} className="text-green-600" />
                <div>
                  <p className="text-xs text-slate-500">
                    Today's target status
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {goalAchieved ? 'Completed' : 'In progress'}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ title, value, icon: Icon }) => (
          <div
            key={title}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{title}</p>
              <Icon size={20} className="text-blue-600" />
            </div>
            <p className="mt-4 text-2xl font-bold text-slate-900">
              {value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 xl:col-span-2">
          <h2 className="font-semibold text-slate-900">
            Weekly Study Activity
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your daily study time this week.
          </p>

          <div className="mt-6 h-64 w-full">
            {weeklyStats.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={weeklyStats.map((item) => ({
                    ...item,
                    day: new Date(`${item.studyDate}T00:00:00`)
                      .toLocaleDateString('en-IN', {
                        weekday: 'short',
                      }),
                    studyMinutes: Math.round(
                      item.totalStudySeconds / 60
                    ),
                  }))}
                  margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="day"
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}m`}
                  />
                  <Tooltip
                    formatter={(value) => [`${value} minutes`, 'Study time']}
                  />
                  <Bar
                    dataKey="studyMinutes"
                    fill="#2563eb"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={45}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
                No weekly study data available
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="font-semibold text-slate-900">
            Recent Sessions
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Your latest study sessions.
          </p>

          <div className="mt-5 space-y-4">
            {recentSessions.length > 0 ? (
              recentSessions.slice(0, 5).map((session) => (
                <div
                  key={session.sessionId}
                  className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {session.subjectName}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDate(session.startedAt)}
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold text-blue-600">
                    {formatDuration(session.durationSeconds)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex h-48 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-400">
                No sessions yet
              </div>
            )}
          </div>
               </section>
      </div>

      <LiveTracker live={live} failed={liveFailed} />

      <ActivityFeed live={live} />

      <AutoNotesPanel />

      <ComputerActivity />
    </div>
  )
}
