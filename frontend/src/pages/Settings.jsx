
import { useEffect, useState } from 'react'
import {
  User,
  Mail,
  CalendarDays,
  ShieldCheck,
  Save,
  X,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Target,
  Clock,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import preferenceService from '../services/preferenceService'

export default function Settings() {
  const { user, updateUser } = useAuth()

  const [editing, setEditing] = useState(false)
  const [fullName, setFullName] = useState(user?.fullName || '')
  const [email, setEmail] = useState(user?.email || '')
  const [saving, setSaving] = useState(false)

  const [dailyGoal, setDailyGoal] = useState(120)
  const [goalLoading, setGoalLoading] = useState(true)
  const [goalSaving, setGoalSaving] = useState(false)
  const [goalError, setGoalError] = useState('')
  const [goalSuccess, setGoalSuccess] = useState('')

  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const loadPreferences = async () => {
      try {
        const response = await preferenceService.getPreferences()

        if (active) {
          setDailyGoal(response.dailyGoalMinutes ?? 120)
        }
      } catch (err) {
        if (active) {
          setGoalError(
            err.response?.data?.message ||
            'Unable to load your study preferences.'
          )
        }
      } finally {
        if (active) {
          setGoalLoading(false)
        }
      }
    }

    loadPreferences()

    return () => {
      active = false
    }
  }, [])

  const formatDate = (date) => {
    if (!date) return 'Not available'

    return new Date(date).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  }

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const remainingMinutes = minutes % 60

    if (hours === 0) return `${remainingMinutes} minutes`
    if (remainingMinutes === 0) return `${hours} hours`

    return `${hours} hours ${remainingMinutes} minutes`
  }

  const handleEdit = () => {
    setFullName(user?.fullName || '')
    setEmail(user?.email || '')
    setError('')
    setSuccess('')
    setEditing(true)
  }

  const handleCancel = () => {
    setFullName(user?.fullName || '')
    setEmail(user?.email || '')
    setEditing(false)
    setError('')
  }

  const handleSave = async (event) => {
    event.preventDefault()

    setError('')
    setSuccess('')

    if (!fullName.trim() || !email.trim()) {
      setError('Name and email are required.')
      return
    }

    try {
      setSaving(true)

      const emailChanged =
        email.trim().toLowerCase() !== user?.email?.toLowerCase()

      await updateUser({
        fullName: fullName.trim(),
        email: email.trim(),
      })

      if (emailChanged) {
        return
      }

      setEditing(false)
      setSuccess('Your profile has been updated successfully.')
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update your profile. Please try again.'
      )
    } finally {
      setSaving(false)
    }
  }

  const handleGoalSave = async (event) => {
    event.preventDefault()

    setGoalError('')
    setGoalSuccess('')

    const goal = Number(dailyGoal)

    if (!Number.isInteger(goal) || goal < 15 || goal > 1440) {
      setGoalError('Daily goal must be between 15 and 1440 minutes.')
      return
    }

    try {
      setGoalSaving(true)

      const response = await preferenceService.updateDailyGoal(goal)

      setDailyGoal(response.dailyGoalMinutes ?? goal)
      setGoalSuccess('Your daily study goal has been saved.')
    } catch (err) {
      setGoalError(
        err.response?.data?.message ||
        'Unable to save your daily study goal. Please try again.'
      )
    } finally {
      setGoalSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Settings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your account and personal study preferences.
        </p>
      </div>

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <User size={22} />
            </div>

            <div>
              <h2 className="font-semibold text-slate-900">
                Profile Information
              </h2>
              <p className="text-sm text-slate-500">
                Update your personal details.
              </p>
            </div>
          </div>

          {!editing && (
            <button
              type="button"
              onClick={handleEdit}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Pencil size={16} />
              Edit Profile
            </button>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-5">
          <div>
            <label
              htmlFor="fullName"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>

            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={!editing || saving}
              maxLength={100}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={!editing || saving}
              maxLength={150}
              className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50 disabled:text-slate-500"
            />
          </div>

          {editing && (
            <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
              <button
                type="button"
                onClick={handleCancel}
                disabled={saving}
                className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <X size={16} />
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <Target size={22} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900">
              Daily Study Goal
            </h2>
            <p className="text-sm text-slate-500">
              Set how much time you want to study every day.
            </p>
          </div>
        </div>

        {goalError && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle size={18} />
            {goalError}
          </div>
        )}

        {goalSuccess && (
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
            <CheckCircle2 size={18} />
            {goalSuccess}
          </div>
        )}

        {goalLoading ? (
          <p className="mt-6 text-sm text-slate-500">
            Loading your study preferences...
          </p>
        ) : (
          <form onSubmit={handleGoalSave} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="dailyGoal"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Daily Target (minutes)
              </label>

              <input
                id="dailyGoal"
                type="number"
                min="15"
                max="1440"
                step="1"
                required
                value={dailyGoal}
                onChange={(event) => {
                  setDailyGoal(event.target.value)
                  setGoalError('')
                  setGoalSuccess('')
                }}
                disabled={goalSaving}
                className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-50"
              />

              <p className="mt-2 text-xs text-slate-500">
                Minimum 15 minutes and maximum 1440 minutes.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-blue-50 p-4">
              <div className="flex items-center gap-3">
                <Clock size={20} className="text-blue-600" />
                <div>
                  <p className="text-xs text-slate-500">
                    Your current daily target
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {formatDuration(Number(dailyGoal) || 0)}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={goalSaving}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Save size={16} />
                {goalSaving ? 'Saving...' : 'Save Goal'}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-green-50 text-green-600">
            <ShieldCheck size={22} />
          </div>

          <div>
            <h2 className="font-semibold text-slate-900">
              Account Information
            </h2>
            <p className="text-sm text-slate-500">
              Details associated with your account.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <User size={19} className="mt-1 text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Account ID</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                #{user?.id ?? '—'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail size={19} className="mt-1 text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Registered Email</p>
              <p className="mt-1 break-all text-sm font-semibold text-slate-800">
                {user?.email || '—'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarDays size={19} className="mt-1 text-slate-400" />
            <div>
              <p className="text-xs text-slate-500">Account Created</p>
              <p className="mt-1 text-sm font-semibold text-slate-800">
                {formatDate(user?.createdAt)}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
