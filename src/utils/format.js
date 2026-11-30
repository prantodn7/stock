// ============ স্টক ============

export const UNITS = { piece: 'পিস', kg: 'কেজি' }

// সংখ্যা বাংলায়: ১,২৫০
export const bn = (n) => Number(n).toLocaleString('bn-BD')

// সময়সহ তারিখ বাংলায় (স্টকের ইতিহাসের জন্য)
export const bnDateTime = (iso) =>
  new Date(iso).toLocaleString('bn-BD', { dateStyle: 'medium', timeStyle: 'short' })

// ============ টাকার হিসাব ============

export const TYPES = { income: 'আয়', expense: 'ব্যয়' }

export const CATEGORIES = {
  income: { business: 'ব্যবসা', other: 'অন্যান্য' },
  expense: {
    food: 'খাবার',
    rent: 'বাড়ি ভাড়া',
    transport: 'যাতায়াত',
    bills: 'বিল',
    shopping: 'কেনাকাটা',
    health: 'স্বাস্থ্য',
    other: 'অন্যান্য',
  },
}

// স্টকের পণ্য বিক্রি থেকে আয় (ডেটাবেসে type 'income', category 'sale')
export const SALE = 'বিক্রি'

// তালিকায় দেখানোর নাম, যেমন: খাবার, বা বিক্রি: চাল (৫ কেজি × ৳ ৮০)
export const categoryLabel = (t) =>
  t.category === 'sale'
    ? `${SALE}: ${t.product_name} (${bn(t.quantity)} ${UNITS[t.unit] ?? ''} × ${taka(
        t.amount / t.quantity,
      )})`
    : CATEGORIES[t.type][t.category]

const pad = (n) => String(n).padStart(2, '0')

// টাকার অঙ্ক বাংলায়: ৳ ১,২৫০
export const taka = (n) =>
  '৳ ' + Number(n).toLocaleString('bn-BD', { maximumFractionDigits: 2 })

// 'YYYY-MM-DD' তারিখ বাংলায়
export const bnDate = (d) =>
  new Date(d + 'T00:00:00').toLocaleDateString('bn-BD', { dateStyle: 'medium' })

// আজকের তারিখ 'YYYY-MM-DD'
export function today() {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// চলতি মাস 'YYYY-MM'
export const thisMonth = () => today().slice(0, 7)

// মাস আগে/পরে সরানো: shiftMonth('2026-12', 1) => '2027-01'
export function shiftMonth(month, diff) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + diff, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

// 'YYYY-MM' মাসের নাম বাংলায়
export function bnMonth(month) {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('bn-BD', { month: 'long', year: 'numeric' })
}
