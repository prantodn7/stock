import { bnMonth, shiftMonth } from '../utils/format'

export default function MonthSelector({ month, onChange }) {
  return (
    <div className="card flex items-center justify-between gap-3 py-3 sm:py-3">
      <button
        onClick={() => onChange(shiftMonth(month, -1))}
        className="btn-outline"
        aria-label="আগের মাস"
      >
        ◀<span className="hidden sm:inline"> আগের মাস</span>
      </button>
      <h2 className="text-center text-lg font-semibold text-sky-700">{bnMonth(month)}</h2>
      <button
        onClick={() => onChange(shiftMonth(month, 1))}
        className="btn-outline"
        aria-label="পরের মাস"
      >
        <span className="hidden sm:inline">পরের মাস </span>▶
      </button>
    </div>
  )
}
