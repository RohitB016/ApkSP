
import { useCallback, useEffect, useState } from 'react'
import {
  Play,
  Pause,
  Square,
  Clock,
  BookOpen,
  RefreshCw,
  Timer as TimerIcon,
} from 'lucide-react'

import subjectService from '../services/subjectService'
import sessionService from '../services/sessionService'

function formatTime(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0))

  const hours = Math.floor(safeSeconds / 3600)
  const minutes = Math.floor((safeSeconds % 3600) / 60)
  const seconds = safeSeconds % 60

  return [hours, minutes, seconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':')
}

function getErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    'Something went wrong. Please try again.'
  )
}

function normalizeSubjects(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.content)) return data.content
  if (Array.isArray(data?.subjects)) return data.subjects
  return []
}

export default function Timer() {
  const [subjects, setSubjects] = useState([])
  const [selectedSubject, setSelectedSubject] = useState('')

  const [session, setSession] = useState(null)
  const [syncedAt, setSyncedAt] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)

  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadSubjects = useCallback(async () => {
    const response = await subjectService.getAll()
    const subjectList = normalizeSubjects(response)

    setSubjects(subjectList)

    if (subjectList.length > 0) {
      // Keep the active session's subject if it loaded first.
      setSelectedSubject((current) => current || String(subjectList[0].id))
    }
  }, [])

  const loadActiveSession = useCallback(async () => {
    try {
      const activeSession = await sessionService.getActive()

      setSession(activeSession)
      setSelectedSubject(String(activeSession.subjectId))
      setSyncedAt(Date.now())
      setCurrentTime(Date.now())
    } catch (err) {
      if (err?.response?.status === 404) {
        setSession(null)
        return
      }

      throw err
    }
  }, [])

  const initialize = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      await Promise.all([
        loadSubjects(),
        loadActiveSession(),
      ])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [loadSubjects, loadActiveSession])

  useEffect(() => {
    const timer = setTimeout(() => {
      initialize()
    }, 0)

    return () => clearTimeout(timer)
  }, [initialize])

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now())
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  const elapsedSeconds = session
    ? Number(session.durationSeconds || 0) +
      (session.status === 'RUNNING'
        ? Math.max(0, Math.floor((currentTime - syncedAt) / 1000))
        : 0)
    : 0

  const updateSession = (updatedSession) => {
    setSession(updatedSession)

    if (updatedSession) {
      const now = Date.now()
      setSyncedAt(now)
      setCurrentTime(now)
    }
  }

  const handleStart = async () => {
    if (!selectedSubject) {
      setError('Please select a subject first.')
      return
    }

    setActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await sessionService.start(
        Number(selectedSubject)
      )

      updateSession(response)
      setSuccess('Study session started successfully.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setActionLoading(false)
    }
  }

  const handlePause = async () => {
    if (!session) return

    setActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await sessionService.pause(session.id)
      updateSession(response)
      setSuccess('Study session paused.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setActionLoading(false)
    }
  }

  const handleResume = async () => {
    if (!session) return

    setActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await sessionService.resume(session.id)
      updateSession(response)
      setSuccess('Study session resumed.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setActionLoading(false)
    }
  }

  const handleStop = async () => {
    if (!session) return

    const confirmed = window.confirm(
      'Are you sure you want to stop and save this study session?'
    )

    if (!confirmed) return

    setActionLoading(true)
    setError('')
    setSuccess('')

    try {
      const response = await sessionService.stop(session.id)

      updateSession(null)

      setSuccess(
        `Session saved successfully. Study time: ${formatTime(
          response.durationSeconds
        )}`
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setActionLoading(false)
    }
  }

  const isRunning = session?.status === 'RUNNING'
  const isPaused = session?.status === 'PAUSED'

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <RefreshCw size={18} className="animate-spin" />
          <span>Loading study timer...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2 text-blue-600">
          <TimerIcon size={20} />
          <span className="text-sm font-semibold">STUDY TIMER</span>
        </div>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Focus Session
        </h1>

        <p className="mt-1 text-sm text-slate-500">
          Track your study time and stay focused on your goals.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Clock size={30} />
          </div>

          <p className="mt-5 text-sm font-medium uppercase tracking-wider text-slate-500">
            {isRunning
              ? 'Session in progress'
              : isPaused
                ? 'Session paused'
                : 'Ready to focus'}
          </p>

          <div className="my-5 font-mono text-5xl font-bold tracking-tight text-slate-900 sm:text-7xl">
            {formatTime(elapsedSeconds)}
          </div>

          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isRunning
                  ? 'bg-green-500'
                  : isPaused
                    ? 'bg-amber-500'
                    : 'bg-slate-300'
              }`}
            />

            {isRunning
              ? 'Currently studying'
              : isPaused
                ? 'Timer is paused'
                : 'No active session'}
          </div>
        </div>

        <div className="my-8 border-t border-slate-100" />

        <div className="space-y-3">
          <label
            htmlFor="subject"
            className="flex items-center gap-2 text-sm font-semibold text-slate-700"
          >
            <BookOpen size={17} />
            Select Subject
          </label>

          <select
            id="subject"
            value={selectedSubject}
            onChange={(event) => setSelectedSubject(event.target.value)}
            disabled={Boolean(session) || actionLoading}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            {subjects.length === 0 && (
              <option value="">No subjects available</option>
            )}

            {subjects.map((subject) => (
              <option key={subject.id} value={String(subject.id)}>
                {subject.name}
              </option>
            ))}
          </select>

          {session && (
            <p className="text-sm text-slate-500">
              Current subject:{' '}
              <span className="font-semibold text-slate-800">
                {session.subjectName}
              </span>
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {!session && (
            <button
              type="button"
              onClick={handleStart}
              disabled={actionLoading || subjects.length === 0}
              className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-8 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play size={18} fill="currentColor" />
              Start Studying
            </button>
          )}

          {isRunning && (
            <>
              <button
                type="button"
                onClick={handlePause}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-7 py-3 font-semibold text-white transition hover:bg-amber-600 disabled:opacity-50"
              >
                <Pause size={18} />
                Pause
              </button>

              <button
                type="button"
                onClick={handleStop}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-7 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <Square size={17} fill="currentColor" />
                Stop & Save
              </button>
            </>
          )}

          {isPaused && (
            <>
              <button
                type="button"
                onClick={handleResume}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-7 py-3 font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
              >
                <Play size={18} fill="currentColor" />
                Resume
              </button>

              <button
                type="button"
                onClick={handleStop}
                disabled={actionLoading}
                className="flex items-center justify-center gap-2 rounded-xl bg-red-600 px-7 py-3 font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
              >
                <Square size={17} fill="currentColor" />
                Stop & Save
              </button>
            </>
          )}
        </div>

        {actionLoading && (
          <p className="mt-5 text-center text-sm text-slate-500">
            Processing your request...
          </p>
        )}

        {!session && subjects.length === 0 && (
          <p className="mt-5 text-center text-sm text-amber-700">
            Add a subject before starting your study session.
          </p>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Current Duration</p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatTime(elapsedSeconds)}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-green-50 p-2 text-green-600">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Session Subject</p>
              <p className="mt-1 font-semibold text-slate-900">
                {session?.subjectName || 'Not selected'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
        <h3 className="font-semibold text-blue-900">Focus tip</h3>
        <p className="mt-1 text-sm text-blue-800">
          Keep your study sessions focused. Pause the timer when taking a
          break, and stop it when you finish studying.
        </p>
      </div>
    </div>
  )
}
