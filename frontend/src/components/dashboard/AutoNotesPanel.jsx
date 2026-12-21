import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Sparkles,
  ScrollText,
  Loader2,
  Wand2,
  KeyRound,
  ArrowRight,
} from 'lucide-react'

import aiService from '../../services/aiService'
import noteService from '../../services/noteService'
import { formatDuration } from '../../utils/activityUtils'

const STATUS_POLL_MS = 10000
const NOTES_POLL_MS = 20000

function ago(ms, nowMs) {
  if (!ms) return ''

  const seconds = Math.max(0, Math.round((nowMs - ms) / 1000))

  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`
  return `${Math.floor(seconds / 3600)} h ago`
}

function isAutoNote(note) {
  return note.aiGenerated || (note.title || '').startsWith('Study Log:')
}

export default function AutoNotesPanel() {
  const [status, setStatus] = useState(null)
  const [notes, setNotes] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const data = await aiService.getAutoStatus()
        if (!cancelled) {
          setStatus({
            ...data,
            clockOffset: data.serverTimeEpochMs - Date.now(),
          })
        }
      } catch {
        if (!cancelled) setStatus(null)
      }
    }

    const first = setTimeout(load, 0)
    const timer = setInterval(load, STATUS_POLL_MS)

    return () => {
      cancelled = true
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [reloadKey])

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      try {
        const data = await noteService.getAll()
        const list = Array.isArray(data) ? data : data?.content || []

        if (!cancelled) {
          setNotes(
            list
              .filter(isAutoNote)
              .sort(
                (a, b) =>
                  new Date(b.updatedAt).getTime() -
                  new Date(a.updatedAt).getTime()
              )
              .slice(0, 5)
          )
        }
      } catch {
        // the list simply stays as it was
      }
    }

    const first = setTimeout(load, 0)
    const timer = setInterval(load, NOTES_POLL_MS)

    return () => {
      cancelled = true
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [reloadKey])

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const checkNow = async () => {
    setBusy(true)
    setMessage('')

    try {
      const result = await aiService.generateFromActivity()
      setMessage(result.message)
    } catch (err) {
      setMessage(
        err?.response?.data?.message || 'Could not run the check right now.'
      )
    } finally {
      setBusy(false)
      setReloadKey((key) => key + 1)
    }
  }

  const mode = status?.mode
  const progress = status
    ? Math.min(100, (status.pendingSeconds / Math.max(1, status.minSeconds)) * 100)
    : 0

  const serverNow = now + (status?.clockOffset ?? 0)
  const nextIn = status
    ? Math.max(0, Math.round((status.nextCheckEpochMs - serverNow) / 1000))
    : 0

  const badge = {
    AI: { label: `AI notes ON · ${status?.model}`, style: 'bg-violet-100 text-violet-700' },
    LOG: { label: 'STUDY LOG MODE (no AI key)', style: 'bg-amber-100 text-amber-800' },
    OFF: { label: 'AUTO NOTES OFF', style: 'bg-slate-200 text-slate-700' },
  }[mode]

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Sparkles size={19} className="text-violet-600" />
            Auto-generated notes
          </h2>
          {badge && (
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${badge.style}`}>
              {badge.label}
            </span>
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={checkNow}
            disabled={busy || !status}
            className="flex items-center gap-2 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-60"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
            Check now
          </button>
          <Link
            to="/notes"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            All notes <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {!status ? (
        <p className="mt-4 text-sm text-slate-500">Checking status…</p>
      ) : (
        <>
          {mode === 'LOG' && (
            <div className="mt-4 flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <KeyRound size={18} className="mt-0.5 shrink-0" />
              <p>
                No Gemini key is set, so StudyPartner keeps a plain{' '}
                <b>Study Log</b> note of what you did. For AI-written notes
                about the exact topic you study, get a free key at{' '}
                <a
                  className="font-semibold underline"
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noreferrer"
                >
                  aistudio.google.com/apikey
                </a>
                , run <b>Set-Gemini-Key.bat</b>, then restart.
              </p>
            </div>
          )}

          {mode !== 'OFF' && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-sm text-slate-600">
                <span>
                  Collected <b>{formatDuration(status.pendingSeconds)}</b> of
                  new activity (needs {formatDuration(status.minSeconds)})
                </span>
                <span className="text-xs text-slate-400">
                  next automatic check in ~{nextIn}s
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-violet-500 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {status.lastRunEpochMs > 0 && (
            <p className="mt-3 text-sm text-slate-600">
              <span className="font-semibold">Last check</span>{' '}
              <span className="text-slate-400">({ago(status.lastRunEpochMs, serverNow)})</span>
              : {status.lastMessage}
            </p>
          )}

          {message && (
            <p className="mt-3 rounded-lg bg-slate-50 px-4 py-2 text-sm text-slate-700">
              {message}
            </p>
          )}

          <div className="mt-5">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
              Latest auto notes
            </p>

            {notes.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                None yet. After about {formatDuration(status.minSeconds)} of
                tracked activity the first one appears here automatically, or
                press “Check now”.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-100">
                {notes.map((note) => (
                  <li key={note.id}>
                    <Link
                      to={`/notes?open=${note.id}`}
                      className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {note.aiGenerated ? (
                          <Sparkles size={15} className="shrink-0 text-violet-600" />
                        ) : (
                          <ScrollText size={15} className="shrink-0 text-amber-600" />
                        )}
                        <span className="truncate text-sm font-medium text-slate-800">
                          {note.title}
                        </span>
                        <span className="hidden shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700 sm:inline">
                          {note.subjectName}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-slate-400">
                        {ago(new Date(note.updatedAt).getTime(), now)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  )
}
