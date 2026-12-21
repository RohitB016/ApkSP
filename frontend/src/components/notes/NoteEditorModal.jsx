import { useCallback, useEffect, useRef, useState } from 'react'
import {
  X,
  Sparkles,
  Loader2,
  Check,
  AlertTriangle,
  Save,
} from 'lucide-react'

import RichTextEditor from './RichTextEditor'
import noteService from '../../services/noteService'
import aiService from '../../services/aiService'
import { getErrorMessage, normalizeContent } from '../../utils/noteUtils'

const AI_ACTIONS = [
  { label: 'Summarize', instruction: 'Write a short summary of this note with the key takeaways.' },
  { label: 'Explain more', instruction: 'Explain the most important ideas in this note in more depth with clear examples.' },
  { label: 'Quiz me', instruction: 'Write 8 practice questions with short answers based on this note.' },
  { label: 'Flashcards', instruction: 'Create 10 flashcards (term and definition) from this note.' },
]

export default function NoteEditorModal({
  note,
  subjects,
  defaultSubjectId,
  aiConfigured,
  onClose,
  onChanged,
}) {
  const [noteId, setNoteId] = useState(note?.id ?? null)
  const [title, setTitle] = useState(note?.title ?? '')
  const [subjectId, setSubjectId] = useState(
    note ? String(note.subjectId) : defaultSubjectId || ''
  )
  const [html, setHtml] = useState(normalizeContent(note?.content))
  const [initialHtml, setInitialHtml] = useState(normalizeContent(note?.content))
  const [editorKey, setEditorKey] = useState(0)
  const [baseUpdatedAt, setBaseUpdatedAt] = useState(note?.updatedAt ?? null)

  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState('idle')
  const [conflict, setConflict] = useState(null)
  const [error, setError] = useState('')
  const [aiBusy, setAiBusy] = useState(false)
  const [aiMessage, setAiMessage] = useState('')
  const [customInstruction, setCustomInstruction] = useState('')

  const isAi = Boolean(note?.aiGenerated)
  const latest = useRef({ title, subjectId, html })
  const noteIdRef = useRef(note?.id ?? null)

  useEffect(() => {
    latest.current = { title, subjectId, html }
  })

  const save = useCallback(async () => {
    const current = latest.current

    if (!current.title.trim()) {
      setError('Please give your note a title.')
      return false
    }

    if (!noteIdRef.current && !current.subjectId) {
      setError('Please choose a subject.')
      return false
    }

    setSaveState('saving')
    setError('')

    try {
      if (noteIdRef.current) {
        // The AI may have added to this note in the background.
        const server = await noteService.getById(noteIdRef.current)

        if (baseUpdatedAt && server.updatedAt !== baseUpdatedAt) {
          setConflict(server)
          setSaveState('idle')
          return false
        }

        const updated = await noteService.update(noteIdRef.current, {
          title: current.title.trim(),
          content: current.html,
        })

        setBaseUpdatedAt(updated.updatedAt)
      } else {
        const created = await noteService.create(current.subjectId, {
          title: current.title.trim(),
          content: current.html,
        })

        noteIdRef.current = created.id
        setNoteId(created.id)
        setBaseUpdatedAt(created.updatedAt)
      }

      setDirty(false)
      setSaveState('saved')
      onChanged?.()
      return true
    } catch (err) {
      setSaveState('error')
      setError(getErrorMessage(err))
      return false
    }
  }, [baseUpdatedAt, onChanged])

  // Autosave 2 seconds after the last change (existing notes only).
  useEffect(() => {
    if (!dirty || !noteId || conflict) return undefined

    const timer = setTimeout(() => {
      save()
    }, 2000)

    return () => clearTimeout(timer)
  }, [dirty, title, html, noteId, conflict, save])

  const markDirty = () => {
    setDirty(true)
    setSaveState('idle')
  }

  const loadServerVersion = (server) => {
    const content = normalizeContent(server.content)

    setTitle(server.title)
    setHtml(content)
    setInitialHtml(content)
    setEditorKey((key) => key + 1)
    setBaseUpdatedAt(server.updatedAt)
    setConflict(null)
    setDirty(false)
    setSaveState('saved')
  }

  const keepMine = () => {
    setBaseUpdatedAt(conflict.updatedAt)
    setConflict(null)
    setDirty(true)
  }

  const handleClose = async () => {
    if (dirty && title.trim() && !conflict) {
      await save()
    }

    onClose()
  }

  const runAi = async (instruction) => {
    if (!instruction.trim()) return

    setAiBusy(true)
    setAiMessage('')
    setError('')

    try {
      if (!noteIdRef.current || dirty) {
        const saved = await save()

        if (!saved || !noteIdRef.current) {
          return
        }
      }

      const result = await aiService.enhanceNote(
        noteIdRef.current,
        instruction
      )

      if (!result.generated) {
        setError(result.message)
        return
      }

      const server = await noteService.getById(result.noteId)
      loadServerVersion(server)
      setAiMessage(result.message)
      setCustomInstruction('')
      onChanged?.()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setAiBusy(false)
    }
  }

  const statusText = {
    idle: dirty ? 'Unsaved changes' : '',
    saving: 'Saving…',
    saved: 'All changes saved',
    error: 'Could not save',
  }[saveState]

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:p-8">
      <div className="w-full max-w-4xl rounded-2xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {noteId ? 'Edit note' : 'New note'}
            </h2>
            {isAi && (
              <span className="flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">
                <Sparkles size={12} /> AI notes
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`flex items-center gap-1 text-xs ${
                saveState === 'error' ? 'text-red-600' : 'text-slate-500'
              }`}
            >
              {saveState === 'saved' && <Check size={14} />}
              {statusText}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Close editor"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="space-y-4 px-6 py-5">
          {conflict && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle size={17} />
                This note changed while you were editing
              </div>
              <p className="mt-1">
                StudyPartner's automatic notes probably added to it. Load the
                latest version, or keep what you have written.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => loadServerVersion(conflict)}
                  className="rounded-lg bg-amber-600 px-3 py-1.5 text-white hover:bg-amber-700"
                >
                  Load latest (discard my unsaved edits)
                </button>
                <button
                  type="button"
                  onClick={keepMine}
                  className="rounded-lg border border-amber-400 px-3 py-1.5 hover:bg-amber-100"
                >
                  Keep my version
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Title
              </label>
              <input
                value={title}
                maxLength={200}
                onChange={(event) => {
                  setTitle(event.target.value)
                  markDirty()
                }}
                placeholder="Note title"
                className="w-full rounded-xl border border-slate-200 px-4 py-2.5 text-slate-900 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Subject
              </label>
              <select
                value={subjectId}
                disabled={Boolean(note)}
                onChange={(event) => setSubjectId(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-slate-900 outline-none focus:border-blue-500 disabled:bg-slate-50"
              >
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <RichTextEditor
            key={editorKey}
            initialContent={initialHtml}
            onChange={(value) => {
              setHtml(value)
              markDirty()
            }}
            onError={setError}
          />

          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-violet-800">
              <Sparkles size={16} />
              Improve this note with Gemini
              {aiBusy && <Loader2 size={15} className="animate-spin" />}
            </div>

            {!aiConfigured ? (
              <p className="mt-2 text-sm text-violet-900">
                Add your free Gemini key to use AI tools (see the banner on
                the Notes page).
              </p>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap gap-2">
                  {AI_ACTIONS.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      disabled={aiBusy}
                      onClick={() => runAi(action.instruction)}
                      className="rounded-full border border-violet-300 bg-white px-3 py-1 text-sm text-violet-800 hover:bg-violet-100 disabled:opacity-50"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex gap-2">
                  <input
                    value={customInstruction}
                    maxLength={500}
                    disabled={aiBusy}
                    onChange={(event) =>
                      setCustomInstruction(event.target.value)
                    }
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') runAi(customInstruction)
                    }}
                    placeholder="Or ask anything, e.g. “add a real-life example”"
                    className="flex-1 rounded-lg border border-violet-200 bg-white px-3 py-2 text-sm outline-none focus:border-violet-500"
                  />
                  <button
                    type="button"
                    disabled={aiBusy || !customInstruction.trim()}
                    onClick={() => runAi(customInstruction)}
                    className="rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                  >
                    Add
                  </button>
                </div>
                <p className="mt-2 text-xs text-violet-700">
                  Gemini adds a new section at the end. Your own text is never
                  replaced.
                </p>
              </>
            )}

            {aiMessage && (
              <p className="mt-2 text-sm font-medium text-green-700">
                {aiMessage}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Close
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saveState === 'saving'}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <Save size={17} />
            {noteId ? 'Save now' : 'Create note'}
          </button>
        </div>
      </div>
    </div>
  )
}
