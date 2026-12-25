import { useState } from 'react'

export default function PasswordInput({ id, label, value, onChange, disabled }) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-medium text-navy" htmlFor={id}>{label}</label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          autoComplete="new-password"
          required
          minLength="10"
          maxLength="72"
          className="w-full p-2.5 pr-11 border-[1.5px] border-slate-300 rounded-lg text-sm bg-white"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          aria-describedby={`${id}-hint`}
        />
        <button
          type="button"
          className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-muted hover:text-navy"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          <span className="material-icons-outlined text-[20px]">{visible ? 'visibility_off' : 'visibility'}</span>
        </button>
      </div>
      <p id={`${id}-hint`} className="text-xs text-navy-muted">At least 10 characters. Avoid common passwords and the doctor's name or email.</p>
    </div>
  )
}
