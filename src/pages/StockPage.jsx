import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import ProductForm from '../components/ProductForm'
import ProductList from '../components/ProductList'
import StockHistory from '../components/StockHistory'

export default function StockPage() {
  const [products, setProducts] = useState([])
  const [movements, setMovements] = useState([])
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(null) // যে পণ্য সম্পাদনা হচ্ছে
  const [reloadKey, setReloadKey] = useState(0) // বাড়ালে তালিকা আবার লোড হয়

  const loadData = () => setReloadKey((k) => k + 1)

  useEffect(() => {
    let stale = false // ট্যাব বদলালে পুরোনো উত্তর বাদ দেওয়া হয়

    Promise.all([
      supabase.from('product2').select('*').order('name'),
      supabase.from('stock_movements2').select('*').order('created_at', { ascending: false }),
    ]).then(([productsRes, movementsRes]) => {
      if (stale) return
      if (productsRes.error || movementsRes.error) {
        setLoadError('ডেটা লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।')
        return
      }
      setLoadError('')
      setProducts(productsRes.data.map((p) => ({ ...p, quantity: Number(p.quantity) })))
      setMovements(movementsRes.data)
    })

    return () => {
      stale = true
    }
  }, [reloadKey])

  function handleEdit(p) {
    setEditing(p)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleSaved() {
    setEditing(null)
    loadData()
  }

  function handleDeleted(p) {
    if (editing?.id === p.id) setEditing(null)
    loadData()
  }

  return (
    <>
      {loadError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{loadError}</p>}

      {/* key বদলালে ফর্ম নতুন করে শুরু হয় */}
      <ProductForm
        key={editing?.id ?? 'new'}
        editing={editing}
        onSaved={handleSaved}
        onCancel={() => setEditing(null)}
      />
      <ProductList
        products={products}
        onEdit={handleEdit}
        onChanged={loadData}
        onDeleted={handleDeleted}
      />
      <StockHistory movements={movements} />
    </>
  )
}
