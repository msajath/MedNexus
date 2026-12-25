import { useState } from 'react'
import { API_BASE, apiFetch } from '../config'
import PasswordInput from './PasswordInput'

export default function DoctorLoginForm({ doctor, onSaved }) {
  const [editing, setEditing] = useState(false)
  const [email, setEmail] = useState(doctor.email || '')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState({ type: '', text: '' })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setNotice({ type: '', text: '' })
    try {
      const res = await apiFetch(`${API_BASE}/api/admin/doctors/${doctor.userId}/credentials`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || data.errors?.[0]?.msg || 'Unable to update this login.')
      setPassword('')
      setEditing(false)
      setNotice({ type: 'success', text: data.message })
      onSaved(data.user.email)
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to update this login.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-4 bg-surface border border-outline-variant rounded-xl">
      <p className="text-xs font-bold text-primary uppercase tracking-wider mb-2">Doctor Login</p>
      {editing ? (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-navy" htmlFor="doctor-login-email">Login Email</label>
            <input
              id="doctor-login-email"
              type="email"
              autoComplete="off"
              required
              maxLength="254"
              className="w-full p-2.5 border-[1.5px] border-slate-300 rounded-lg text-sm bg-white"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={saving}
            />
          </div>
          <PasswordInput id="doctor-login-password" label="New Password" value={password} onChange={setPassword} disabled={saving} />
          <p className="text-xs text-navy-muted">Saving replaces the old password and signs the doctor out everywhere.</p>
          <div className="flex gap-2">
            <button type="submit" disabled={saving} className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs font-semibold hover:bg-primary-dark transition-colors disabled:opacity-50">
              {saving ? 'Saving...' : 'Save Login'}
            </button>
            <button type="button" disabled={saving} onClick={() => { setEditing(false); setPassword(''); setNotice({ type: '', text: '' }) }} className="px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-semibold hover:bg-slate-50 transition-colors">
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div>
          <p className="text-sm font-semibold text-navy break-all">{doctor.email}</p>
          <button type="button" onClick={() => { setEmail(doctor.email || ''); setNotice({ type: '', text: '' }); setEditing(true) }} className="mt-2 text-xs font-semibold text-primary hover:underline">
            Set login email &amp; password
          </button>
        </div>
      )}
      {notice.text && <p role="status" className={`text-xs font-semibold mt-2 ${notice.type === 'error' ? 'text-red-700' : 'text-green-700'}`}>{notice.text}</p>}
    </div>
  )
}
