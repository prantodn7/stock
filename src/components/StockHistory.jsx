import { UNITS, bn, bnDateTime } from '../utils/format'

export default function StockHistory({ movements }) {
  return (
    <section className="card">
      <h2 className="mb-4 text-lg font-semibold">লেনদেনের ইতিহাস</h2>
      {movements.length === 0 ? (
        <p className="py-6 text-center text-slate-500">এখনো কোনো লেনদেন হয়নি।</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {movements.map((m) => (
            <li
              key={m.id}
              className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <span className="font-medium">{m.product_name}</span>
                <span className="ml-2 text-sm text-slate-500">({m.product_code})</span>
                <div className="text-sm text-slate-500">ব্যবহারকারী: {m.user_email}</div>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span
                  className={`rounded-full px-2 py-0.5 font-medium ${
                    m.type === 'in' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                  }`}
                >
                  {m.type === 'in' ? 'স্টক ইন' : 'স্টক আউট'}: {bn(m.amount)} {UNITS[m.unit]}
                </span>
                <span className="text-slate-500">{bnDateTime(m.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
