import { taka } from '../utils/format'

export default function Dashboard({ transactions }) {
  const sum = (type) =>
    transactions.filter((t) => t.type === type).reduce((total, t) => total + t.amount, 0)

  const income = sum('income')
  const expense = sum('expense')
  const balance = income - expense

  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <div className="card border-l-4 border-green-500">
        <p className="text-sm text-slate-500">মোট আয়</p>
        <p className="mt-1 text-2xl font-bold text-green-600">{taka(income)}</p>
      </div>
      <div className="card border-l-4 border-red-500">
        <p className="text-sm text-slate-500">মোট ব্যয়</p>
        <p className="mt-1 text-2xl font-bold text-red-600">{taka(expense)}</p>
      </div>
      <div className="card border-l-4 border-sky-500">
        <p className="text-sm text-slate-500">বর্তমান ব্যালেন্স</p>
        <p className={`mt-1 text-2xl font-bold ${balance < 0 ? 'text-red-600' : 'text-sky-700'}`}>
          {balance < 0 ? '- ' : ''}
          {taka(Math.abs(balance))}
        </p>
      </div>
    </div>
  )
}
