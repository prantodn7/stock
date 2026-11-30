import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { shiftMonth, thisMonth } from '../utils/format'
import MonthSelector from '../components/MonthSelector'
import Dashboard from '../components/Dashboard'
import TransactionForm from '../components/TransactionForm'
import TransactionList from '../components/TransactionList'
import CategorySummary from '../components/CategorySummary'

export default function MoneyPage() {
  const [month, setMonth] = useState(thisMonth()) // 'YYYY-MM'
  const [transactions, setTransactions] = useState([])
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(null) // যে লেনদেন সম্পাদনা হচ্ছে
  const [reloadKey, setReloadKey] = useState(0) // বাড়ালে তালিকা আবার লোড হয়

  const loadData = () => setReloadKey((k) => k + 1)

  useEffect(() => {
    let stale = false // দ্রুত মাস বদলালে পুরোনো উত্তর যেন নতুন ডেটা মুছে না দেয়

    // নির্বাচিত মাসের প্রথম দিন থেকে পরের মাসের প্রথম দিনের আগ পর্যন্ত
    supabase
      .from('transactions')
      .select('*')
      .gte('date', `${month}-01`)
      .lt('date', `${shiftMonth(month, 1)}-01`)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (stale) return
        if (error) {
          setLoadError('ডেটা লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।')
          return
        }
        setLoadError('')
        setTransactions(data.map((t) => ({ ...t, amount: Number(t.amount) })))
      })

    return () => {
      stale = true
    }
  }, [month, reloadKey])

  function handleEdit(t) {
    setEditing(t)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSaved() {
    setEditing(null)
    loadData()
  }

  function handleDeleted(t) {
    if (editing?.id === t.id) setEditing(null)
    loadData()
  }

  return (
    <>
      <MonthSelector month={month} onChange={setMonth} />

      {loadError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}

      <Dashboard transactions={transactions} />

      {/* key বদলালে ফর্ম নতুন করে শুরু হয় */}
      <TransactionForm
        key={editing?.id ?? 'new'}
        editing={editing}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TransactionList
            transactions={transactions}
            onEdit={handleEdit}
            onDeleted={handleDeleted}
          />
        </div>
        <CategorySummary transactions={transactions} />
      </div>
    </>
  )
}
