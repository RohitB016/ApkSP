
import { useState } from 'react'
import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import {
  CalendarDays,
  Clock3,
  BookOpen,
  Target,
  RefreshCw,
  TrendingUp,
  FileBarChart,
} from 'lucide-react'
import useReports from '../hooks/useReports'

const getLocalDate = (date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const getDefaultDates = () => {
  const today = new Date()
  const thirtyDaysAgo = new Date(today)
  thirtyDaysAgo.setDate(today.getDate() - 29)

  return {
    startDate: getLocalDate(thirtyDaysAgo),
    endDate: getLocalDate(today),
  }
}

const formatDuration = (seconds = 0) => {
  const totalSeconds = Math.max(0, Number(seconds) || 0)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)

  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

const formatDate = (dateString) => {
  if (!dateString) return '-'

  return new Date(`${dateString}T00:00:00`).toLocaleDateString(
    'en-IN',
    {
      day: '2-digit',
      month: 'short',
    }
  )
}

const SummaryCard = ({ title, value, description, icon: Icon }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm font-medium text-slate-500">{title}</p>
      <div className="rounded-lg bg-blue-50 p-2">
        <Icon size={19} className="text-blue-600" />
      </div>
    </div>

    <h3 className="mt-4 text-2xl font-bold text-slate-800">
      {value}
    </h3>

    <p className="mt-1 text-xs text-slate-500">{description}</p>
  </div>
)

const Reports = () => {
  const [selectedDates, setSelectedDates] = useState(getDefaultDates)
  const [appliedDates, setAppliedDates] = useState(getDefaultDates)

  const { report, loading, error, refresh } = useReports(
    appliedDates.startDate,
    appliedDates.endDate
  )

  const handleDateChange = (event) => {
    const { name, value } = event.target

    setSelectedDates((previous) => ({
      ...previous,
      [name]: value,
    }))
  }

  const handleApply = (event) => {
    event.preventDefault()

    if (
      !selectedDates.startDate ||
      !selectedDates.endDate ||
      selectedDates.startDate > selectedDates.endDate
    ) {
      return
    }

    setAppliedDates({ ...selectedDates })
  }

  const dailyStats = report?.dailyStats || []
  const subjectStats = report?.subjectStats || []

  const chartData = dailyStats.map((item) => ({
    date: formatDate(item.studyDate),
    studyTime: Math.round((item.totalStudySeconds || 0) / 60),
    sessions: item.completedSessions || 0,
  }))

  const maximumStudyTime = Math.max(
    1,
    ...subjectStats.map((item) => item.totalStudySeconds || 0)
  )

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">
            Study Reports
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Analyze your study performance and track your progress.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      <form
        onSubmit={handleApply}
        className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="startDate"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Start date
          </label>
          <input
            id="startDate"
            type="date"
            name="startDate"
            value={selectedDates.startDate}
            max={selectedDates.endDate}
            onChange={handleDateChange}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div className="flex-1">
          <label
            htmlFor="endDate"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            End date
          </label>
          <input
            id="endDate"
            type="date"
            name="endDate"
            value={selectedDates.endDate}
            min={selectedDates.startDate}
            onChange={handleDateChange}
            required
            className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <button
          type="submit"
          disabled={
            loading ||
            !selectedDates.startDate ||
            !selectedDates.endDate ||
            selectedDates.startDate > selectedDates.endDate
          }
          className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Apply Filters
        </button>
      </form>

      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={refresh}
            className="text-sm font-semibold text-red-700 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="text-center">
            <RefreshCw
              size={28}
              className="mx-auto animate-spin text-blue-600"
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading your study reports...
            </p>
          </div>
        </div>
      ) : report ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Total Study Time"
              value={formatDuration(report.totalStudySeconds)}
              description="Completed study sessions"
              icon={Clock3}
            />

            <SummaryCard
              title="Completed Sessions"
              value={report.completedSessions ?? 0}
              description="Sessions completed in this period"
              icon={Target}
            />

            <SummaryCard
              title="Daily Average"
              value={formatDuration(report.averageDailySeconds)}
              description="Average time per calendar day"
              icon={TrendingUp}
            />

            <SummaryCard
              title="Most Studied Subject"
              value={report.mostStudiedSubject || 'No data'}
              description="Your highest study-time subject"
              icon={BookOpen}
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-6">
              <div className="flex items-center gap-2">
                <CalendarDays size={19} className="text-blue-600" />
                <h2 className="font-semibold text-slate-800">
                  Daily Study Activity
                </h2>
              </div>
              <p className="mt-1 text-sm text-slate-500">
                Study time recorded each day, in minutes.
              </p>
            </div>

            {chartData.length > 0 ? (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{
                      top: 10,
                      right: 10,
                      left: 0,
                      bottom: 5,
                    }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11 }}
                      interval="preserveStartEnd"
                    />
                    <YAxis
                      tick={{ fontSize: 11 }}
                      allowDecimals={false}
                    />
                    <Tooltip
                      formatter={(value) => [
                        `${value} minutes`,
                        'Study time',
                      ]}
                    />
                    <Bar
                      dataKey="studyTime"
                      name="Study time"
                      fill="#2563eb"
                      radius={[5, 5, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex h-56 items-center justify-center text-sm text-slate-500">
                No daily study data available.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-5 flex items-center gap-2">
              <FileBarChart size={19} className="text-blue-600" />
              <div>
                <h2 className="font-semibold text-slate-800">
                  Subject-wise Breakdown
                </h2>
                <p className="text-sm text-slate-500">
                  Compare your study time across subjects.
                </p>
              </div>
            </div>

            {subjectStats.length > 0 ? (
              <div className="space-y-5">
                {subjectStats.map((subject) => {
                  const percentage =
                    (subject.totalStudySeconds / maximumStudyTime) * 100

                  return (
                    <div key={subject.subjectId}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-700">
                          {subject.subjectName}
                        </span>
                        <div className="text-right text-sm">
                          <span className="font-semibold text-slate-800">
                            {formatDuration(subject.totalStudySeconds)}
                          </span>
                          <span className="ml-2 text-xs text-slate-500">
                            {subject.completedSessions} sessions
                          </span>
                        </div>
                      </div>

                      <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-blue-600 transition-all"
                          style={{
                            width: `${Math.min(100, percentage)}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="py-10 text-center text-sm text-slate-500">
                No subject-wise study data available.
              </div>
            )}
          </div>
        </>
      ) : !error ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <FileBarChart
            size={32}
            className="mx-auto text-slate-400"
          />
          <p className="mt-3 font-medium text-slate-700">
            No report available
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Try selecting a different date range.
          </p>
        </div>
      ) : null}
    </div>
  )
}

export default Reports
