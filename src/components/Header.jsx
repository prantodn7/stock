import { supabase } from '../lib/supabase'

const TABS = { money: 'টাকার হিসাব', stock: 'স্টক' }

export default function Header({ email, tab, onTabChange }) {
  return (
    <header className="bg-white shadow-sm">
      <div className="mx-auto max-w-5xl px-4 pt-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-sky-700 sm:text-2xl">আমার হিসাব খাতা</h1>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-slate-500 sm:inline">{email}</span>
            <button onClick={() => supabase.auth.signOut()} className="btn-outline">
              লগআউট
            </button>
          </div>
        </div>

        <nav className="mt-3 flex gap-1">
          {Object.entries(TABS).map(([value, label]) => (
            <button
              key={value}
              onClick={() => onTabChange(value)}
              className={`flex-1 border-b-2 px-4 py-2 font-medium sm:flex-none ${
                tab === value
                  ? 'border-sky-600 text-sky-700'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
