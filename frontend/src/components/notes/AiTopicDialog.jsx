import { useState } from 'react'
import { Sparkles, X, Loader2 } from 'lucide-react'

import aiService from '../../services/aiService'
import { getErrorMessage } from '../../utils/noteUtils'

export default function AiTopicDialog({ subjects, onClose, onCreated }) {
  const [topic, setTopic] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()

    if (!topic.trim()) {
      setError('Please enter a topic.')
      return
    }

    setBusy(true)
    setError('')

    try {
      const result = await aiService.generateFromTopic({
        topic: topic.trim(),
        subjectId,
        details: details.trim(),
      })

      if (!result.generated) {
        setError(result.message)
        return
      }

      onCreated(result)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Sparkles size={20} className="text-violet-600" />
            AI notes on a topic
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={19} />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Topic
            </label>
            <input
              autoFocus
              value={topic}
              maxLength={200}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="e.g. TCP three-way handshake"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 outline-none focus:border-violet-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Subject
            </label>
            <select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 outline-none focus:border-violet-500"
            >
              <option value="">General Study (automatic)</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Anything specific? (optional)
            </label>
            <textarea
              value={details}
              maxLength={1000}
              rows={3}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="e.g. keep it simple, exam in 2 days, focus on examples"
              className="w-full rounded-xl border border-slate-200 px-4 py-2.5 outline-none focus:border-violet-500"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
          >
            {busy ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Sparkles size={17} />
            )}
            {busy ? 'Writing…' : 'Generate notes'}
          </button>
        </div>
      </form>
    </div>
  )
}
