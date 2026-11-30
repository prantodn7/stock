import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (error) setError('ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।')
    } catch {
      setError('সার্ভারে সংযোগ করা যায়নি। আবার চেষ্টা করুন।')
    } finally {
      setBusy(false) // যা-ই হোক, বোতাম যেন "অপেক্ষা করুন" অবস্থায় আটকে না থাকে
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-sky-50 px-4 text-slate-800">
      <form onSubmit={handleSubmit} className="card w-full max-w-sm space-y-4">
        <h1 className="text-center text-2xl font-bold text-sky-700">আমার হিসাব খাতা</h1>
        <p className="text-center text-sm text-slate-500">চালিয়ে যেতে লগইন করুন</p>

        <label className="block">
          <span className="mb-1 block text-sm">ইমেইল</span>
          <input
            type="email"
            required
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">পাসওয়ার্ড</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <button type="submit" disabled={busy} className="btn w-full bg-sky-600 py-2 hover:bg-sky-700">
          {busy ? 'অপেক্ষা করুন...' : 'লগইন'}
        </button>
      </form>
    </div>
  )
}
