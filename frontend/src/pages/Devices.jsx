
import { useState } from 'react'
import { Copy, Monitor, ShieldCheck, RefreshCw } from 'lucide-react'
import api from '../services/api'

export default function Devices() {
  const [deviceName, setDeviceName] = useState('Windows PC')
  const [pairingCode, setPairingCode] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const generateCode = async (event) => {
    event.preventDefault()

    if (!deviceName.trim()) {
      setError('Please enter a device name.')
      return
    }

    setLoading(true)
    setError('')
    setPairingCode('')
    setExpiresAt('')
    setCopied(false)

    try {
      const response = await api.post('/activity-devices/pairing-codes', {
        deviceName: deviceName.trim(),
      })

      setPairingCode(response.data.pairingCode)
      setExpiresAt(response.data.expiresAt)
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to generate pairing code. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(pairingCode)
      setCopied(true)
    } catch {
      setError('Copy failed. Please select and copy the code manually.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Connected Devices</h1>
        <p className="mt-1 text-sm text-slate-500">
          Connect your Windows activity monitor to StudyPartner.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Monitor size={25} />
          </div>
          <div>
            <h2 className="font-semibold text-slate-900">
              Connect a Windows device
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Generate a temporary pairing code to securely connect your local
              Python monitor.
            </p>
          </div>
        </div>

        <form onSubmit={generateCode} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="deviceName"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Device name
            </label>
            <input
              id="deviceName"
              type="text"
              value={deviceName}
              onChange={(event) => setDeviceName(event.target.value)}
              maxLength={100}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              placeholder="e.g. Windows PC"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
            {loading ? 'Generating...' : 'Generate pairing code'}
          </button>
        </form>

        {error && (
          <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {pairingCode && (
          <div className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-800">
              <ShieldCheck size={18} />
              Pairing code generated
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="rounded-lg border border-blue-200 bg-white px-5 py-3 font-mono text-2xl font-bold tracking-widest text-slate-900">
                {pairingCode}
              </p>
              <button
                type="button"
                onClick={copyCode}
                className="flex items-center gap-2 rounded-lg border border-blue-200 bg-white px-4 py-3 text-sm font-medium text-blue-700 hover:bg-blue-100"
              >
                <Copy size={16} />
                {copied ? 'Copied' : 'Copy code'}
              </button>
            </div>

            {expiresAt && (
              <p className="mt-3 text-xs text-blue-800">
                Expires: {new Date(expiresAt).toLocaleString()}
              </p>
            )}

            <p className="mt-3 text-sm text-blue-800">
              Enter this code in your local Python monitor. It is single-use
              and expires after five minutes.
            </p>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="font-semibold text-slate-900">Privacy and security</h3>
        <ul className="mt-3 space-y-2 text-sm text-slate-600">
          <li>• Activity data is associated with your account.</li>
          <li>• Pairing codes are temporary and single-use.</li>
          <li>• Device tokens are stored locally by the Python monitor.</li>
          <li>• The monitor tracks active applications and window titles only.</li>
        </ul>
      </div>
    </div>
  )
}

