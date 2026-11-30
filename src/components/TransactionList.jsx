import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { SALE, TYPES, bnDate, categoryLabel, taka } from '../utils/format'

const FILTERS = { all: 'সব', income: TYPES.income, expense: TYPES.expense, sale: SALE }

export default function TransactionList({ transactions, onEdit, onDeleted }) {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  async function handleDelete(t) {
    const isSale = t.category === 'sale'
    const question = isSale
      ? 'এই বিক্রিটি মুছে ফেলতে চান? বিক্রির পরিমাণ আবার স্টকে ফেরত যাবে।'
      : 'এই লেনদেনটি মুছে ফেলতে চান?'
    if (!confirm(question)) return

    const { error } = isSale
      ? await supabase.rpc('cancel_sale', { p_transaction_id: t.id })
      : await supabase.from('transactions').delete().eq('id', t.id)
    if (error) return alert('মুছে ফেলা যায়নি। আবার চেষ্টা করুন।')
    onDeleted(t)
  }

  const query = search.trim().toLowerCase()
  const filtered = transactions.filter(
    (t) =>
      (filter === 'all' ||
        (filter === 'sale' ? t.category === 'sale' : t.type === filter)) &&
      (!query ||
        (t.note ?? '').toLowerCase().includes(query) ||
        (t.product_name ?? '').toLowerCase().includes(query)),
  )

  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-semibold">লেনদেনের তালিকা</h2>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {Object.entries(FILTERS).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setFilter(value)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                filter === value
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <input
          className="input sm:w-56"
          placeholder="নোট বা পণ্য দিয়ে খুঁজুন..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-slate-500">এই মাসে কোনো লেনদেন পাওয়া যায়নি।</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {filtered.map((t) => (
            <li key={t.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="font-medium">
                  {categoryLabel(t)}
                  <span className="ml-2 text-sm font-normal text-slate-500">{bnDate(t.date)}</span>
                </p>
                {t.note && <p className="break-words text-sm text-slate-500">{t.note}</p>}
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <span
                  className={`text-lg font-semibold whitespace-nowrap ${
                    t.type === 'income' ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {t.type === 'income' ? '+ ' : '- '}
                  {taka(t.amount)}
                </span>
                <div className="flex gap-2">
                  {/* বিক্রি সম্পাদনা করা যায় না; ভুল হলে মুছে আবার বিক্রি করুন */}
                  {t.category !== 'sale' && (
                    <button onClick={() => onEdit(t)} className="btn bg-sky-600 hover:bg-sky-700">
                      সম্পাদনা
                    </button>
                  )}
                  <button onClick={() => handleDelete(t)} className="btn bg-red-600 hover:bg-red-700">
                    মুছুন
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
