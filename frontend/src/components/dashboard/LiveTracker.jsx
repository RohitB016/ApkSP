import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Radio,
  Pause,
  Moon,
  WifiOff,
  Sparkles,
  Loader2,
  NotebookPen,
} from 'lucide-react'

import aiService from '../../services/aiService'

const TOPIC_FRESH_MS = 60 * 60 * 1000

function formatElapsed(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')

  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

const categoryStyles = {
  Study: 'bg-green-100 text-green-700',
  Distraction: 'bg-red-100 text-red-700',
  Neutral: 'bg-slate-100 text-slate-600',
}

export default function LiveTracker({ live, failed }) {
  const [now, setNow] = useState(() => Date.now())
  const [aiBusy, setAiBusy] = useState(false)
  const [aiMessage, setAiMessage] = useState('')

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const handleGenerate = async () => {
    setAiBusy(true)
    setAiMessage('')

    try {
      const result = await aiService.generateFromActivity()
      setAiMessage(result.message)
    } catch (err) {
      setAiMessage(
        err?.response?.data?.message || 'Could not generate notes right now.'
      )
    } finally {
      setAiBusy(false)
    }
  }

  const state = failed ? 'ERROR' : live?.state || 'OFFLINE'
  const serverNow = now + (live?.clockOffset ?? 0)
  const elapsed =
    live && live.online ? (serverNow - live.sinceEpochMs) / 1000 : 0

  const topicFresh =
    live?.topic && serverNow - live.topicUpdatedEpochMs < TOPIC_FRESH_MS

  const badge = {
    ACTIVE: {
      label: 'LIVE',
      icon: <Radio size={14} className="animate-pulse" />,
      style: 'bg-green-100 text-green-700',
    },
    IDLE: {
      label: 'IDLE',
      icon: <Moon size={14} />,
      style: 'bg-amber-100 text-amber-700',
    },
    PAUSED: {
      label: 'PAUSED',
      icon: <Pause size={14} />,
      style: 'bg-slate-200 text-slate-700',
    },
    OFFLINE: {
      label: 'TRACKER OFFLINE',
      icon: <WifiOff size={14} />,
      style: 'bg-red-100 text-red-700',
    },
    ERROR: {
      label: 'NO CONNECTION',
      icon: <WifiOff size={14} />,
      style: 'bg-red-100 text-red-700',
    },
  }[state]

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg font-bold text-slate-900">Right now</h2>
          <span
            className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badge.style}`}
          >
            {badge.icon}
            {badge.label}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGenerate}
            disabled={aiBusy}
            className="flex items-center gap-2 rounded-lg border border-violet-300 bg-violet-50 px-3 py-2 text-sm font-semibold text-violet-800 hover:bg-violet-100 disabled:opacity-60"
          >
            {aiBusy ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <Sparkles size={15} />
            )}
            Make notes from what I studied
          </button>
          <Link
            to="/notes"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <NotebookPen size={15} />
            Open notes
          </Link>
        </div>
      </div>

      {live && live.online ? (
        <div className="mt-5 grid gap-5 md:grid-cols-[1fr_auto] md:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xl font-semibold text-slate-900">
                {live.appName || 'Unknown app'}
              </p>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  categoryStyles[live.category] || categoryStyles.Neutral
                }`}
              >
                {live.category}
              </span>
              {live.deviceName && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  on {live.deviceName}
                  {live.onlineDevices > 1
                    ? ` · ${live.onlineDevices} devices online`
                    : ''}
                </span>
              )}
            </div>

            <p className="mt-1 truncate text-sm text-slate-600">
              {live.windowTitle || '—'}
            </p>

            <div className="mt-3 flex flex-wrap gap-2 text-sm">
              {live.subjectName && (
                <span className="rounded-lg bg-blue-50 px-3 py-1 text-blue-700">
                  Looks like: <b>{live.subjectName}</b>
                </span>
              )}
              {topicFresh && (
                <span className="rounded-lg bg-violet-50 px-3 py-1 text-violet-700">
                  <Sparkles size={13} className="mr-1 inline" />
                  Studying: <b>{live.topic}</b>
                  {live.topicSubject ? ` (${live.topicSubject})` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="text-left md:text-right">
            <p className="text-xs uppercase tracking-wide text-slate-400">
              On this window
            </p>
            <p className="font-mono text-4xl font-bold text-slate-900">
              {formatElapsed(elapsed)}
            </p>
          </div>
        </div>
      ) : (
        <p className="mt-4 text-sm text-slate-500">
          {failed
            ? 'Cannot reach the StudyPartner backend.'
            : 'The desktop tracker is not sending data. Start it with Start-StudyPartner.bat to see your live activity here.'}
        </p>
      )}

      {aiMessage && (
        <p className="mt-4 rounded-lg bg-slate-50 px-4 py-2 text-sm text-slate-700">
          {aiMessage}
        </p>
      )}
    </div>
  )
}
