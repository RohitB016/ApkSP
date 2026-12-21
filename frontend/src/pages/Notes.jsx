import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  BookOpen,
  Search,
  Plus,
  FileText,
  Trash2,
  X,
  RefreshCw,
  Clock,
  Sparkles,
  Loader2,
  Wand2,
  KeyRound,
} from 'lucide-react'

import noteService from '../services/noteService'
import subjectService from '../services/subjectService'
import aiService from '../services/aiService'
import NoteEditorModal from '../components/notes/NoteEditorModal'
import AiTopicDialog from '../components/notes/AiTopicDialog'
import { getErrorMessage, toPlainText } from '../utils/noteUtils'

function formatDate(value) {
  if (!value) return 'Date unavailable'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return 'Date unavailable'

  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function normalizeList(data) {
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.content)) return data.content
  if (Array.isArray(data?.notes)) return data.notes
  if (Array.isArray(data?.subjects)) return data.subjects
  return []
}

export default function Notes() {
  const [notes, setNotes] = useState([])
  const [subjects, setSubjects] = useState([])
  const [aiStatus, setAiStatus] = useState(null)

  const [search, setSearch] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')

  const [editor, setEditor] = useState(null) // { note } when open
  const [topicDialogOpen, setTopicDialogOpen] = useState(false)

  const [loading, setLoading] = useState(true)
  const [autoBusy, setAutoBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [searchParams, setSearchParams] = useSearchParams()
  const openId = searchParams.get('open')

  const searchRef = useRef(search)
  const editorOpenRef = useRef(false)

  useEffect(() => {
    searchRef.current = search
    editorOpenRef.current = Boolean(editor)
  })

  const loadNotes = useCallback(async (keyword) => {
    const response = keyword?.trim()
      ? await noteService.search(keyword.trim())
      : await noteService.getAll()

    setNotes(normalizeList(response))
  }, [])

  const loadAll = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [subjectsResponse] = await Promise.all([
        subjectService.getAll(),
        loadNotes(''),
      ])

      setSubjects(normalizeList(subjectsResponse))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }

    try {
      setAiStatus(await aiService.getStatus())
    } catch {
      setAiStatus(null)
    }
  }, [loadNotes])

  useEffect(() => {
    const timer = setTimeout(loadAll, 0)
    return () => clearTimeout(timer)
  }, [loadAll])

  // Search as you type.
  useEffect(() => {
    const timer = setTimeout(() => {
      loadNotes(search).catch((err) => setError(getErrorMessage(err)))
    }, 300)

    return () => clearTimeout(timer)
  }, [search, loadNotes])

  // Pick up notes the AI writes in the background.
  useEffect(() => {
    const timer = setInterval(() => {
      if (!editorOpenRef.current) {
        loadNotes(searchRef.current).catch(() => {})
      }
    }, 30000)

    return () => clearInterval(timer)
  }, [loadNotes])

  // Links from the dashboard open a specific note.
  useEffect(() => {
    if (!openId || notes.length === 0) return undefined

    const timer = setTimeout(() => {
      const target = notes.find((note) => String(note.id) === openId)

      if (target) {
        setEditor({ note: target })
        setSearchParams({}, { replace: true })
      }
    }, 0)

    return () => clearTimeout(timer)
  }, [openId, notes, setSearchParams])

  const filteredNotes = useMemo(
    () =>
      notes.filter(
        (note) =>
          !selectedSubject || String(note.subjectId) === selectedSubject
      ),
    [notes, selectedSubject]
  )

  const aiCount = notes.filter((note) => note.aiGenerated).length
  const aiReady = Boolean(aiStatus?.geminiConfigured)

  const handleDelete = async (note) => {
    if (!window.confirm(`Delete "${note.title}"? This cannot be undone.`)) {
      return
    }

    try {
      await noteService.delete(note.id)
      setSuccess('Note deleted.')
      await loadNotes(search)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleAutoGenerate = async () => {
    setAutoBusy(true)
    setError('')
    setSuccess('')

    try {
      const result = await aiService.generateFromActivity()

      if (result.generated) {
        setSuccess(result.message)
      } else {
        setError(result.message)
      }

      await loadNotes(search)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setAutoBusy(false)
    }
  }

  const handleTopicCreated = async (result) => {
    setTopicDialogOpen(false)
    setSuccess(result.message)
    await loadNotes(search)

    try {
      const note = await noteService.getById(result.noteId)
      setEditor({ note })
    } catch {
      // the list already shows the new note
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 text-blue-600">
            <BookOpen size={20} />
            <span className="text-sm font-semibold">YOUR KNOWLEDGE SPACE</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">My Notes</h1>
          <p className="mt-1 text-sm text-slate-500">
            Rich, editable notes with images. StudyPartner also writes notes
            automatically about what you are studying.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAutoGenerate}
            disabled={autoBusy || !aiReady}
            title={
              aiReady
                ? 'Analyse what you studied recently and write notes'
                : 'Add your free Gemini key first'
            }
            className="flex items-center gap-2 rounded-xl border border-violet-300 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-800 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {autoBusy ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Wand2 size={17} />
            )}
            Notes from what I studied
          </button>

          <button
            type="button"
            onClick={() => setTopicDialogOpen(true)}
            disabled={!aiReady}
            className="flex items-center gap-2 rounded-xl border border-violet-300 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-800 transition hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles size={17} />
            AI notes on a topic
          </button>

          <button
            type="button"
            onClick={() => setEditor({ note: null })}
            disabled={subjects.length === 0}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={18} />
            New note
          </button>
        </div>
      </div>

      {aiStatus && !aiStatus.geminiConfigured && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <KeyRound size={17} />
            Turn on AI notes (free)
          </div>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            <li>
              Get a free key at{' '}
              <a
                className="font-semibold underline"
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
              >
                aistudio.google.com/apikey
              </a>
            </li>
            <li>
              Double-click <b>Set-Gemini-Key.bat</b> in the StudyPartner
              folder and paste the key.
            </li>
            <li>Run <b>Start-StudyPartner.bat</b> again.</li>
          </ol>
        </div>
      )}

      {aiReady && (
        <p className="text-xs text-slate-500">
          Automatic notes are {aiStatus.autoNotesEnabled ? 'on' : 'off'}.
          They use window titles from your tracked study time and Google's
          Gemini ({aiStatus.model}).
        </p>
      )}

      {error && !editor && (
        <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError('')} type="button">
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
          <span>{success}</span>
          <button onClick={() => setSuccess('')} type="button">
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
              <FileText size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total notes</p>
              <p className="text-2xl font-bold text-slate-900">
                {notes.length}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
              <Sparkles size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">AI-written notes</p>
              <p className="text-2xl font-bold text-slate-900">{aiCount}</p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
              <BookOpen size={21} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Subjects</p>
              <p className="text-2xl font-bold text-slate-900">
                {subjects.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search notes…"
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={selectedSubject}
          onChange={(event) => setSelectedSubject(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
        >
          <option value="">All subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={String(subject.id)}>
              {subject.name}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setSearch('')
            setSelectedSubject('')
            loadAll()
          }}
          className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
          Loading notes…
        </div>
      ) : filteredNotes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <FileText className="mx-auto text-slate-300" size={40} />
          <p className="mt-3 font-semibold text-slate-700">No notes yet</p>
          <p className="mt-1 text-sm text-slate-500">
            {subjects.length === 0
              ? 'Create a subject first, then add your first note.'
              : 'Create a note, or let StudyPartner write one from what you study.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              role="button"
              tabIndex={0}
              onClick={() => setEditor({ note })}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setEditor({ note })
              }}
              className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                      {note.subjectName}
                    </span>
                    {note.aiGenerated && (
                      <span className="flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        <Sparkles size={11} /> AI
                      </span>
                    )}
                  </div>
                  <h3 className="mt-2 truncate font-semibold text-slate-900">
                    {note.title}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    handleDelete(note)
                  }}
                  className="rounded-lg p-2 text-slate-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 focus:opacity-100"
                  aria-label={`Delete ${note.title}`}
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <p className="mt-2 line-clamp-3 text-sm text-slate-600">
                {toPlainText(note.content) || 'Empty note'}
              </p>

              <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                <Clock size={13} />
                {formatDate(note.updatedAt)}
              </div>
            </div>
          ))}
        </div>
      )}

      {editor && (
        <NoteEditorModal
          key={editor.note?.id ?? 'new'}
          note={editor.note}
          subjects={subjects}
          defaultSubjectId={selectedSubject || String(subjects[0]?.id ?? '')}
          aiConfigured={aiReady}
          onClose={() => {
            setEditor(null)
            loadNotes(search).catch(() => {})
          }}
          onChanged={() => loadNotes(search).catch(() => {})}
        />
      )}

      {topicDialogOpen && (
        <AiTopicDialog
          subjects={subjects}
          onClose={() => setTopicDialogOpen(false)}
          onCreated={handleTopicCreated}
        />
      )}
    </div>
  )
}
