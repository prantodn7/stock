import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { UNITS, bn } from '../utils/format'

export default function ProductList({ products, onEdit, onChanged, onDeleted }) {
  const [search, setSearch] = useState('')
  const [stock, setStock] = useState(null) // { id, type: 'in' | 'out', amount }
  const [stockError, setStockError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleDelete(p) {
    if (!confirm(`"${p.name}" মুছে ফেলতে চান?`)) return
    const { error } = await supabase.from('product2').delete().eq('id', p.id)
    if (error) return alert('মুছে ফেলা যায়নি। আবার চেষ্টা করুন।')
    if (stock?.id === p.id) setStock(null)
    onDeleted(p)
  }

  function openStock(id, type) {
    setStock({ id, type, amount: '' })
    setStockError('')
  }

  async function handleStock(e, p) {
    e.preventDefault()
    const amount = Number(stock.amount)

    if (!amount || amount <= 0) return setStockError('সঠিক পরিমাণ দিন।')
    if (p.unit === 'piece' && !Number.isInteger(amount))
      return setStockError('পিসের পরিমাণ পূর্ণসংখ্যা হতে হবে।')
    if (stock.type === 'out' && amount > p.quantity)
      return setStockError(`স্টকে আছে মাত্র ${bn(p.quantity)} ${UNITS[p.unit]}।`)

    setBusy(true)
    const { error } = await supabase.rpc('stock_move2', {
      p_product_id: p.id,
      p_type: stock.type,
      p_amount: amount,
    })
    setBusy(false)

    // ডেটাবেস ফাংশন বাংলায় ত্রুটির বার্তা পাঠায়
    if (error) return setStockError(error.message || 'সংরক্ষণ করা যায়নি।')
    setStock(null)
    onChanged()
  }

  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <section className="card">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-lg font-semibold">পণ্যের তালিকা</h2>
        <input
          className="input sm:w-64"
          placeholder="নাম দিয়ে খুঁজুন..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <p className="py-6 text-center text-slate-500">কোনো পণ্য পাওয়া যায়নি।</p>
      ) : (
        <div className="space-y-3 md:space-y-0">
          <div className="hidden grid-cols-12 gap-2 border-b border-slate-200 px-3 pb-2 text-sm font-semibold text-slate-600 md:grid">
            <span className="col-span-3">নাম</span>
            <span className="col-span-2">কোড</span>
            <span className="col-span-2">বর্তমান স্টক</span>
            <span className="col-span-5 text-right">কার্যক্রম</span>
          </div>

          {filtered.map((p) => (
            <div
              key={p.id}
              className={`rounded-lg border p-3 md:rounded-none md:border-0 md:border-b ${
                p.quantity === 0
                  ? 'border-red-200 bg-red-50 md:border-red-100'
                  : 'border-slate-200 md:border-slate-100'
              }`}
            >
              <div className="grid gap-2 md:grid-cols-12 md:items-center">
                <span className="font-medium md:col-span-3">{p.name}</span>
                <span className="text-sm text-slate-500 md:col-span-2">
                  <span className="md:hidden">কোড: </span>
                  {p.code}
                </span>
                <span className="md:col-span-2">
                  <span className="text-sm text-slate-500 md:hidden">স্টক: </span>
                  <span className={p.quantity === 0 ? 'font-semibold text-red-600' : ''}>
                    {bn(p.quantity)} {UNITS[p.unit]}
                  </span>
                  {p.quantity === 0 && <span className="ml-2 text-xs text-red-600">(স্টক শেষ)</span>}
                </span>
                <div className="flex flex-wrap gap-2 md:col-span-5 md:justify-end">
                  <button onClick={() => openStock(p.id, 'in')} className="btn bg-green-600 hover:bg-green-700">
                    স্টক ইন
                  </button>
                  <button onClick={() => openStock(p.id, 'out')} className="btn bg-orange-500 hover:bg-orange-600">
                    স্টক আউট
                  </button>
                  <button onClick={() => onEdit(p)} className="btn bg-sky-600 hover:bg-sky-700">
                    সম্পাদনা
                  </button>
                  <button onClick={() => handleDelete(p)} className="btn bg-red-600 hover:bg-red-700">
                    মুছুন
                  </button>
                </div>
              </div>

              {stock?.id === p.id && (
                <form
                  onSubmit={(e) => handleStock(e, p)}
                  className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-3"
                >
                  <span className="text-sm font-medium">
                    {stock.type === 'in' ? 'স্টক ইন' : 'স্টক আউট'} ({UNITS[p.unit]}):
                  </span>
                  <input
                    type="number"
                    min="0"
                    step={p.unit === 'kg' ? '0.001' : '1'}
                    autoFocus
                    className="input w-32"
                    value={stock.amount}
                    onChange={(e) => setStock({ ...stock, amount: e.target.value })}
                  />
                  <button type="submit" disabled={busy} className="btn bg-sky-600 hover:bg-sky-700">
                    নিশ্চিত করুন
                  </button>
                  <button type="button" onClick={() => setStock(null)} className="btn-outline">
                    বাতিল
                  </button>
                  {stockError && <p className="w-full text-sm text-red-600">{stockError}</p>}
                </form>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
