import { useState } from 'react'
import { supabase } from '../lib/supabase'

const EMPTY_FORM = { name: '', code: '', unit: 'piece', quantity: '' }

export default function ProductForm({ editing, onSaved, onCancel }) {
  const [form, setForm] = useState(
    editing
      ? { name: editing.name, code: editing.code, unit: editing.unit, quantity: String(editing.quantity) }
      : EMPTY_FORM,
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    const name = form.name.trim()
    const code = form.code.trim()
    const quantity = Number(form.quantity)

    if (!name || !code) return setError('নাম ও কোড দিতে হবে।')
    if (form.quantity === '' || isNaN(quantity) || quantity < 0)
      return setError('সঠিক পরিমাণ দিন (০ বা তার বেশি)।')
    if (form.unit === 'piece' && !Number.isInteger(quantity))
      return setError('পিসের পরিমাণ পূর্ণসংখ্যা হতে হবে।')

    const data = { name, code, unit: form.unit, quantity }
    setBusy(true)
    const { error } = editing
      ? await supabase.from('product2').update(data).eq('id', editing.id)
      : await supabase.from('product2').insert(data)
    setBusy(false)

    if (error) {
      return setError(
        error.code === '23505' ? 'এই কোডের পণ্য আগে থেকেই আছে।' : 'সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।',
      )
    }
    setForm(EMPTY_FORM)
    setError('')
    onSaved()
  }

  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-semibold">
        {editing ? 'পণ্য সম্পাদনা করুন' : 'নতুন পণ্য যোগ করুন'}
      </h2>
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block">
          <span className="mb-1 block text-sm">পণ্যের নাম</span>
          <input
            className="input"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">কোড</span>
          <input
            className="input"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">একক</span>
          <select
            className="input"
            value={form.unit}
            onChange={(e) => setForm({ ...form, unit: e.target.value })}
          >
            <option value="piece">পিস</option>
            <option value="kg">কেজি</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm">পরিমাণ</span>
          <input
            type="number"
            min="0"
            step={form.unit === 'kg' ? '0.001' : '1'}
            className="input"
            value={form.quantity}
            onChange={(e) => setForm({ ...form, quantity: e.target.value })}
          />
        </label>

        {error && <p className="text-sm text-red-600 sm:col-span-2 lg:col-span-4">{error}</p>}

        <div className="flex gap-2 sm:col-span-2 lg:col-span-4">
          <button type="submit" disabled={busy} className="btn bg-sky-600 px-5 py-2 hover:bg-sky-700">
            {editing ? 'আপডেট করুন' : 'যোগ করুন'}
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
