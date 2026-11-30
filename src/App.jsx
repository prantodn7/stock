import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import Header from './components/Header'
import Login from './pages/Login'
import MoneyPage from './pages/MoneyPage'
import StockPage from './pages/StockPage'

export default function App() {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('money') // 'money' | 'stock'

  useEffect(() => {
    if (!supabase) return
    // আগের লগইন খোঁজা হয়; সমস্যা হলেও "লোড হচ্ছে" যেন আটকে না থাকে
    supabase.auth
      .getSession()
      .then(({ data }) => setSession(data.session))
      .catch(() => setSession(null))
      .finally(() => setLoading(false))

    // লগইন/লগআউট হলে, আর শুরুতেও একবার ডাকা হয়
    const { data } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setLoading(false)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-50 p-4 text-center text-slate-700">
        <p>
          Supabase সংযোগের তথ্য পাওয়া যায়নি। .env.local ফাইলে VITE_SUPABASE_URL ও
          VITE_SUPABASE_ANON_KEY দিন, তারপর সার্ভার আবার চালু করুন।
        </p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sky-50 text-slate-500">
        লোড হচ্ছে...
      </div>
    )
  }

  if (!session) return <Login />

  return (
    <div className="min-h-screen bg-sky-50 text-slate-800">
      <Header email={session.user.email} tab={tab} onTabChange={setTab} />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6">
        {tab === 'money' ? <MoneyPage /> : <StockPage />}
      </main>
    </div>
  )
}
