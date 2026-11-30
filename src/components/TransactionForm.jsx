import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { CATEGORIES, SALE, TYPES, UNITS, bn, taka, today } from '../utils/format'

const emptyForm = () => ({
  type: 'expense', // 'income' | 'expense' | 'sell'
  amount: '',
  category: 'food',
  date: today(),
  note: '',
  productId: '',
  quantity: '',
  price: '', // বিক্রির সময় প্রতি এককের দাম
})

const TYPE_BUTTONS = [
  { value: 'income', label: TYPES.income, on: 'border-green-600 bg-green-600 text-white', off: 'text-green-700 hover:bg-green-50' },
  { value: 'expense', label: TYPES.expense, on: 'border-red-600 bg-red-600 text-white', off: 'text-red-700 hover:bg-red-50' },
  { value: 'sell', label: SALE, on: 'border-emerald-600 bg-emerald-600 text-white', off: 'text-emerald-700 hover:bg-emerald-50' },
]

export default function TransactionForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(
    editing
      ? {
          ...emptyForm(),
          type: editing.type,
          amount: String(editing.amount),
          category: editing.category,
          date: editing.date,
          note: editing.note ?? '',
        }
      : emptyForm(),
  )
  const [products, setProducts] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const isSell = form.type === 'sell'

  // বিক্রির জন্য স্টকে থাকা পণ্যের তালিকা
  useEffect(() => {
    if (!isSell) return
    let stale = false
    supabase
      .from('product2')
      .select('id, name, code, unit, quantity')
      .gt('quantity', 0)
      .order('name')
      .then(({ data, error }) => {
        if (stale) return
        if (error) return setError('পণ্যের তালিকা লোড করা যায়নি।')
        setProducts(data.map((p) => ({ ...p, quantity: Number(p.quantity) })))
      })
    return () => {
      stale = true
    }
  }, [isSell])

  const product = products.find((p) => String(p.id) === form.productId)

  // বিক্রির মোট দাম = প্রতি এককের দাম × পরিমাণ (পয়সা পর্যন্ত গোল করা)
  const saleTotal = Math.round(Number(form.price) * Number(form.quantity) * 100) / 100 || 0

  function changeType(type) {
    // ধরন বদলালে সেই ধরনের প্রথম ক্যাটাগরি বেছে নেওয়া হয়
    const category = type === 'sell' ? 'sale' : Object.keys(CATEGORIES[type])[0]
    setForm({ ...form, type, category })
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.date) return setError('তারিখ দিন।')

    let result
    if (isSell) {
      const quantity = Number(form.quantity)
      if (!product) return setError('পণ্য বেছে নিন।')
      if (!quantity || quantity <= 0) return setError('সঠিক পরিমাণ দিন।')
      if (product.unit === 'piece' && !Number.isInteger(quantity))
        return setError('পিসের পরিমাণ পূর্ণসংখ্যা হতে হবে।')
      if (quantity > product.quantity)
        return setError(`স্টকে আছে মাত্র ${bn(product.quantity)} ${UNITS[product.unit]}।`)
      if (!(Number(form.price) > 0)) return setError('প্রতি এককের দাম শূন্যের বেশি হতে হবে।')
      if (saleTotal <= 0) return setError('মোট দাম শূন্যের বেশি হতে হবে।')

      setBusy(true)
      result = await supabase.rpc('sell_item', {
        p_product_id: product.id,
        p_quantity: quantity,
        p_amount: saleTotal,
        p_date: form.date,
        p_note: form.note,
      })
    } else {
      const amount = Number(form.amount)
      if (!amount || amount <= 0) return setError('টাকার পরিমাণ শূন্যের বেশি হতে হবে।')

      const data = {
        type: form.type,
        amount,
        category: form.category,
        date: form.date,
        note: form.note.trim() || null,
      }
      setBusy(true)
      result = editing
        ? await supabase.from('transactions').update(data).eq('id', editing.id)
        : await supabase.from('transactions').insert(data)
    }
    setBusy(false)

    if (result.error) {
      // বিক্রির ফাংশন বাংলায় ত্রুটির বার্তা পাঠায়
      return setError(isSell ? result.error.message : 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।')
    }
    setForm(emptyForm())
    setError('')
    onSaved()
  }

  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-semibold">
        {editing ? 'লেনদেন সম্পাদনা করুন' : 'নতুন লেনদেন যোগ করুন'}
      </h2>
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4">
          <span className="mb-1 block text-sm">ধরন</span>
          <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
            {/* বিক্রি সম্পাদনা করা যায় না, তাই সম্পাদনার সময় বিক্রি বোতাম দেখানো হয় না */}
            {TYPE_BUTTONS.filter((b) => !(editing && b.value === 'sell')).map((b) => (
              <button
                key={b.value}
                type="button"
                onClick={() => changeType(b.value)}
                className={`rounded-lg border py-2 font-medium ${
                  form.type === b.value ? b.on : `border-slate-300 ${b.off}`
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {isSell ? (
          <>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-sm">পণ্য</span>
              <select
                className="input"
                value={form.productId}
                onChange={(e) => setForm({ ...form, productId: e.target.value })}
              >
                <option value="">— পণ্য বেছে নিন —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.code}) — স্টকে {bn(p.quantity)} {UNITS[p.unit]}
                  </option>
                ))}
              </select>
              {products.length === 0 && (
                <span className="mt-1 block text-sm text-slate-500">স্টকে বিক্রির মতো কোনো পণ্য নেই।</span>
              )}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm">
                পরিমাণ{product ? ` (${UNITS[product.unit]})` : ''}
              </span>
              <input
                type="number"
                min="0"
                step={product?.unit === 'kg' ? '0.001' : '1'}
                className="input"
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm">
                প্রতি {product ? UNITS[product.unit] : 'একক'} দাম (৳)
              </span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                className="input"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </label>
            <div className="flex flex-col justify-end sm:col-span-2 lg:col-span-1">
              <span className="mb-1 block text-sm">মোট দাম</span>
              <p className="rounded-lg bg-emerald-50 px-3 py-2 font-semibold text-emerald-700">
                {taka(saleTotal)}
              </p>
            </div>
          </>
        ) : (
          <label className="block">
            <span className="mb-1 block text-sm">ক্যাটাগরি</span>
            <select
              className="input"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
            >
              {Object.entries(CATEGORIES[form.type]).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}

        {!isSell && (
          <label className="block">
            <span className="mb-1 block text-sm">টাকার পরিমাণ (৳)</span>
            <input
              type="number"
              min="0.01"
              step="0.01"
              className="input"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-sm">তারিখ</span>
          <input
            type="date"
            className="input"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">নোট (ঐচ্ছিক)</span>
          <input
            className="input"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
        </label>

        {error && <p className="text-sm text-red-600 sm:col-span-2 lg:col-span-4">{error}</p>}

        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy} className="btn bg-sky-600 px-5 py-2 hover:bg-sky-700">
            {editing ? 'আপডেট করুন' : isSell ? 'বিক্রি করুন' : 'যোগ করুন'}
          </button>
          {editing && (
            <button type="button" onClick={onCancel} className="btn-outline px-5 py-2">
              বাতিল
            </button>
          )}
        </div>
      </form>
    </section>
  )
}
