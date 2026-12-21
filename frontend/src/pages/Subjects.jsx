
import { useCallback, useEffect, useState } from 'react'
import {
  BookOpen,
  RefreshCw,
  Plus,
  X,
  Pencil,
  Trash2,
} from 'lucide-react'
import subjectService from '../services/subjectService'

export default function Subjects() {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [editingSubject, setEditingSubject] = useState(null)

  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })

  const fetchSubjects = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const data = await subjectService.getAll()
      setSubjects(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to load your subjects. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSubjects()
  }, [fetchSubjects])

  const openAddForm = () => {
    setEditingSubject(null)
    setFormData({
      name: '',
      description: '',
    })
    setFormError('')
    setShowForm(true)
  }

  const openEditForm = (subject) => {
    setEditingSubject(subject)
    setFormData({
      name: subject.name || '',
      description: subject.description || '',
    })
    setFormError('')
    setShowForm(true)
  }

  const handleChange = (event) => {
    setFormData({
      ...formData,
      [event.target.name]: event.target.value,
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setFormError('')

    const subjectName = formData.name.trim()

    if (!subjectName) {
      setFormError('Subject name is required.')
      return
    }

    setSubmitting(true)

    const subjectData = {
      name: subjectName,
      description: formData.description.trim(),
    }

    try {
      if (editingSubject) {
        await subjectService.update(
          editingSubject.id,
          subjectData
        )
      } else {
        await subjectService.create(subjectData)
      }

      setShowForm(false)
      setEditingSubject(null)
      setFormData({
        name: '',
        description: '',
      })

      await fetchSubjects()
    } catch (err) {
      if (err.response?.status === 409) {
        setFormError('A subject with this name already exists.')
      } else {
        setFormError(
          err.response?.data?.message ||
          `Unable to ${editingSubject ? 'update' : 'create'} subject.`
        )
      }
    } finally {
      setSubmitting(false)
    }
  }

  const closeForm = () => {
    if (submitting) return

    setShowForm(false)
    setEditingSubject(null)
    setFormError('')
    setFormData({
      name: '',
      description: '',
    })
  }

  const handleDelete = async (subject) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subject.name}"?`
    )

    if (!confirmed) return

    setDeletingId(subject.id)
    setDeleteError('')

    try {
      await subjectService.delete(subject.id)
      await fetchSubjects()
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
        'Unable to delete subject. Please try again.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            My Subjects
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Organize and manage the subjects you are studying.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Plus size={17} />
          Add Subject
        </button>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-600">
          {subjects.length} {subjects.length === 1 ? 'Subject' : 'Subjects'}
        </p>

        <button
          type="button"
          onClick={fetchSubjects}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {deleteError && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {deleteError}
        </p>
      )}

      {loading ? (
        <div className="flex min-h-64 items-center justify-center">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-500">
              Loading your subjects...
            </p>
          </div>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
          <p className="text-sm text-red-600">{error}</p>
          <button
            type="button"
            onClick={fetchSubjects}
            className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      ) : subjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <BookOpen size={36} className="mx-auto text-slate-300" />
          <h2 className="mt-4 font-semibold text-slate-800">
            No subjects added yet
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Add your first subject to start organizing your study progress.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {subjects.map((subject) => (
            <div
              key={subject.id}
              className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-sm"
            >
              <div className="flex items-start justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                  <BookOpen size={21} />
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">
                    #{subject.id}
                  </span>

                  <button
                    type="button"
                    onClick={() => openEditForm(subject)}
                    aria-label={`Edit ${subject.name}`}
                    className="rounded-lg p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(subject)}
                    disabled={deletingId !== null}
                    aria-label={`Delete ${subject.name}`}
                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === subject.id ? (
                      <RefreshCw size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>
              </div>

              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                {subject.name}
              </h2>

              <p className="mt-2 min-h-10 text-sm leading-5 text-slate-500">
                {subject.description || 'No description added.'}
              </p>
            </div>
          ))}
        </div>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="subject-form-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2
                  id="subject-form-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {editingSubject ? 'Edit Subject' : 'Add New Subject'}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Enter your subject details below.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={submitting}
                aria-label="Close form"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="subject-name"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Subject Name *
                </label>

                <input
                  id="subject-name"
                  name="name"
                  type="text"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="e.g. Data Structures and Algorithms"
                  required
                  maxLength={100}
                  disabled={submitting}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="subject-description"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Description
                </label>

                <textarea
                  id="subject-description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="What will you study in this subject?"
                  rows={4}
                  disabled={submitting}
                  className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {formError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600"
                >
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={submitting}
                  className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting
                    ? 'Saving...'
                    : editingSubject
                      ? 'Update Subject'
                      : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

