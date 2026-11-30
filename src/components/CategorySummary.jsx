import { CATEGORIES, taka } from '../utils/format'

export default function CategorySummary({ transactions }) {
  const expenses = transactions.filter((t) => t.type === 'expense')
  const total = expenses.reduce((sum, t) => sum + t.amount, 0)

  // ক্যাটাগরি অনুযায়ী মোট ব্যয়, বড় থেকে ছোট
  const totals = {}
  for (const t of expenses) totals[t.category] = (totals[t.category] ?? 0) + t.amount
  const rows = Object.entries(totals).sort((a, b) => b[1] - a[1])

  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-semibold">ক্যাটাগরি অনুযায়ী ব্যয়</h2>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-slate-500">এই মাসে কোনো ব্যয় নেই।</p>
      ) : (
        <ul className="space-y-4">
          {rows.map(([category, amount]) => {
            const percent = Math.round((amount / total) * 100)
            return (
              <li key={category}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{CATEGORIES.expense[category]}</span>
                  <span className="font-medium text-red-600">
                    {taka(amount)}{' '}
                    <span className="text-slate-500">({percent.toLocaleString('bn-BD')}%)</span>
                  </span>
                </div>
                <div className="h-3 w-full rounded-full bg-slate-100">
                  <div className="h-3 rounded-full bg-red-400" style={{ width: `${percent}%` }} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
