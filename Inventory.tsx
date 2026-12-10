import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, ArrowDown, ArrowUp, Barcode, CalendarClock, Camera, Check, Edit3, Minus, PackagePlus, Plus, Search, X } from 'lucide-react'
import { useAppStore } from '@/data/store'
import type { Product } from '@/data/model'
import { formatDate, formatMoney } from '@/lib/format'

interface InventoryProps { searchTerm: string; onToast: (message: string) => void }

function ScanModal({ onClose, onDetected }: { onClose: () => void; onDetected: (value: string) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [manualCode, setManualCode] = useState('')
  const [scanError, setScanError] = useState('')
  useEffect(() => {
    let cancelled = false
    let stopScanner: (() => void) | undefined
    void import('@zxing/browser').then(({ BrowserMultiFormatReader }) => {
      if (cancelled || !videoRef.current) return
      const reader = new BrowserMultiFormatReader()
      return reader.decodeFromVideoDevice(undefined, videoRef.current, (result, _error, controls) => {
        stopScanner = () => controls.stop()
        if (result) onDetected(result.getText())
      }).then((controls) => {
        stopScanner = () => controls.stop()
        if (cancelled) controls.stop()
      }).catch(() => { if (!cancelled) setScanError('Kamera haikupatikana. Ingiza barcode kwa mkono hapa chini.') })
    }).catch(() => { if (!cancelled) setScanError('Kamera haikupatikana. Ingiza barcode kwa mkono hapa chini.') })
    return () => { cancelled = true; stopScanner?.() }
  }, [onDetected])
  return <div className="modal-backdrop" onClick={onClose} role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-label="Skani barcode" onClick={(event) => event.stopPropagation()}>
    <div className="modal-head"><div><div className="modal-title">Skani bidhaa</div><div className="panel-caption">Elekeza kamera kwenye barcode au QR.</div></div><button className="modal-close" onClick={onClose} aria-label="Funga"><X size={16} /></button></div>
    <video ref={videoRef} className="scan-video" muted playsInline />
    {scanError && <p className="notice" style={{ marginTop: 10 }}>{scanError}</p>}
    <form style={{ display: 'flex', gap: 8, marginTop: 12 }} onSubmit={(event) => { event.preventDefault(); if (manualCode.trim()) onDetected(manualCode.trim()) }}>
      <input className="input" value={manualCode} onChange={(event) => setManualCode(event.target.value)} placeholder="Au ingiza code hapa..." autoFocus />
      <button className="primary-button" type="submit"><Barcode size={14} /> Tafuta</button>
    </form>
  </div></div>
}

function ProductModal({ product, canEditCost, onClose, onSave }: { product?: Product; canEditCost: boolean; onClose: () => void; onSave: (product: Product) => void }) {
  const [name, setName] = useState(product?.name ?? '')
  const [category, setCategory] = useState(product?.category ?? 'Vyakula')
  const [unit, setUnit] = useState(product?.unit ?? 'kipande')
  const [price, setPrice] = useState(String(product?.price ?? ''))
  const [cost, setCost] = useState(String(product?.cost ?? ''))
  const [stock, setStock] = useState(String(product?.stock ?? ''))
  const [minStock, setMinStock] = useState(String(product?.minStock ?? 5))
  const [expiryDate, setExpiryDate] = useState(product?.expiryDate ?? '')
  const [barcode, setBarcode] = useState(product?.barcode ?? '')
  const [icon, setIcon] = useState(product?.icon ?? '📦')
  const save = (event: React.FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return
    onSave({
      id: product?.id ?? crypto.randomUUID(), name: name.trim(), category: category.trim() || 'Nyingine', unit: unit.trim() || 'kipande',
      price: Math.max(0, Number(price) || 0), cost: canEditCost ? Math.max(0, Number(cost) || 0) : product?.cost ?? 0, stock: Math.max(0, Number(stock) || 0),
      minStock: Math.max(0, Number(minStock) || 0), expiryDate: expiryDate || undefined, barcode: barcode || undefined,
      icon, tone: product?.tone ?? 'mint',
    })
    onClose()
  }
  return <div className="modal-backdrop" onClick={onClose} role="presentation"><form className="modal" role="dialog" aria-modal="true" aria-label={product ? 'Hariri bidhaa' : 'Ongeza bidhaa'} onSubmit={save} onClick={(event) => event.stopPropagation()}>
    <div className="modal-head"><div className="modal-title">{product ? 'Hariri bidhaa' : 'Ongeza bidhaa'}</div><button type="button" className="modal-close" onClick={onClose} aria-label="Funga"><X size={16} /></button></div>
    <div className="form-grid">
      <label className="field-label">Jina la bidhaa<input required className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Mf. Mchele wa Mbeya" /></label>
      <label className="field-label">Kategoria<input className="input" value={category} onChange={(event) => setCategory(event.target.value)} /></label>
      <label className="field-label">Bei ya kuuza (TZS)<input required min="0" type="number" className="input" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
      {canEditCost && <label className="field-label">Gharama ya kununua<input min="0" type="number" className="input" value={cost} onChange={(event) => setCost(event.target.value)} /></label>}
      <label className="field-label">Idadi iliyopo<input min="0" type="number" className="input" value={stock} onChange={(event) => setStock(event.target.value)} /></label>
      <label className="field-label">Kiwango cha tahadhari<input min="0" type="number" className="input" value={minStock} onChange={(event) => setMinStock(event.target.value)} /></label>
      <label className="field-label">Kipimo<input className="input" value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="kg, chupa" /></label>
      <label className="field-label">Barcode / QR code<input className="input" value={barcode} onChange={(event) => setBarcode(event.target.value)} /></label>
      <label className="field-label">Tarehe ya mwisho wa matumizi<input className="input" type="date" value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} /></label>
      <label className="field-label">Alama ya bidhaa<input className="input" value={icon} onChange={(event) => setIcon(event.target.value)} maxLength={3} /></label>
    </div>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Ghairi</button><button type="submit" className="primary-button"><Check size={14} /> Hifadhi bidhaa</button></div>
  </form></div>
}

export default function Inventory({ searchTerm, onToast }: InventoryProps) {
  const products = useAppStore((state) => state.products)
  const movements = useAppStore((state) => state.stockMovements)
  const role = useAppStore((state) => state.role)
  const permissions = useAppStore((state) => state.permissions)
  const saveProduct = useAppStore((state) => state.saveProduct)
  const adjustStock = useAppStore((state) => state.adjustStock)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Zote')
  const [showScanner, setShowScanner] = useState(false)
  const [editProduct, setEditProduct] = useState<Product | null | 'new'>(null)
  const categories = useMemo<string[]>(() => ['Zote', ...new Set<string>(products.map((product) => product.category))], [products])
  const canEdit = role === 'owner' || permissions.stockEditing
  const canViewCost = role === 'owner' || permissions.viewWholesaleCost
  const filter = `${query} ${searchTerm}`.trim().toLowerCase()
  const filtered = products.filter((product) => (category === 'Zote' || product.category === category) && `${product.name} ${product.barcode ?? ''}`.toLowerCase().includes(filter))
  const lowCount = products.filter((product) => product.stock <= product.minStock).length
  const sellingValue = products.reduce((sum, product) => sum + product.stock * product.price, 0)
  const costValue = products.reduce((sum, product) => sum + product.stock * product.cost, 0)
  const onScan = (value: string) => {
    setShowScanner(false)
    setQuery(value)
    const match = products.find((product) => product.barcode === value)
    if (match) onToast(`${match.name} imepatikana kwenye stoo.`)
    else onToast(`Barcode ${value} haipo kwenye orodha. Unaweza kuongeza bidhaa.`)
  }
  const save = (product: Product) => { saveProduct(product); onToast(`${product.name} imehifadhiwa.`) }
  const update = (product: Product, delta: number) => { adjustStock(product.id, delta, delta > 0 ? 'Stoo imeongezwa na mmiliki' : 'Marekebisho ya stoo'); onToast(`Stoo ya ${product.name} imesasishwa.`) }
  const soon = (date?: string) => date ? Math.ceil((new Date(date).getTime() - Date.now()) / 86400000) : Infinity

  return <>
    <div className="page-head"><div><div className="eyebrow">Udhibiti wa bidhaa</div><h1 className="page-title">Bidhaa na stoo</h1><p className="page-subtitle">Thamani ya stoo, tahadhari na mabadiliko ya bidhaa.</p></div><div className="table-actions">
      <button className="secondary-button" onClick={() => setShowScanner(true)}><Camera size={14} /> Skani bidhaa</button>
      {canEdit && <button className="primary-button" onClick={() => setEditProduct('new')}><PackagePlus size={14} /> Ongeza bidhaa</button>}
    </div></div>
    <div className="metrics-grid" style={{ marginTop: 0 }}>
      <div className="panel metric-card"><div className="metric-top">Jumla ya bidhaa<span className="metric-icon blue"><PackagePlus size={15} /></span></div><div className="metric-value">{products.length}</div><div className="metric-foot">Kategoria {categories.length - 1}</div></div>
      <div className="panel metric-card"><div className="metric-top">Thamani ya kuuza<span className="metric-icon"><ArrowUp size={15} /></span></div><div className="metric-value">{formatMoney(sellingValue, true)}</div><div className="metric-foot">Kiasi kilichopo × bei ya mauzo</div></div>
      <div className="panel metric-card"><div className="metric-top">Thamani ya gharama<span className="metric-icon purple"><ArrowDown size={15} /></span></div><div className="metric-value">{canViewCost ? formatMoney(costValue, true) : '••••••'}</div><div className="metric-foot">{canViewCost ? 'Bei ya jumla × kiasi kilichopo' : 'Imefichwa kwa ruhusa'}</div></div>
      <div className="panel metric-card"><div className="metric-top">Tahadhari za stoo<span className="metric-icon amber"><AlertTriangle size={15} /></span></div><div className="metric-value">{lowCount}</div><div className="metric-foot"><span className={lowCount ? 'amber' : 'trend-up'}>{lowCount ? 'Bidhaa ziko chini ya kiwango' : 'Stoo iko sawa'}</span></div></div>
    </div>
    <div className="panel panel-pad">
      <div className="panel-head"><div><h2 className="panel-title">Orodha ya bidhaa</h2><p className="panel-caption">{filtered.length} kati ya bidhaa {products.length}</p></div><label className="searchbox" style={{ width: 'min(300px,48%)' }}><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tafuta jina au barcode" /></label></div>
      <div className="chip-row" style={{ marginBottom: 15 }}>{categories.map((item) => <button className={`chip ${category === item ? 'active' : ''}`} key={item} onClick={() => setCategory(item)}>{item}</button>)}</div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>Bidhaa</th><th>Kategoria</th><th>Stoo</th><th>Bei ya kuuza</th>{canViewCost && <th>Gharama</th>}<th>Matumizi</th><th>Kitendo</th></tr></thead><tbody>
        {filtered.map((product) => {
          const days = soon(product.expiryDate)
          const expiryFlag = days <= 30
          return <tr key={product.id}>
            <td><div className="table-actions"><span className={`product-glyph tone-${product.tone}`} style={{ width: 32, height: 32, fontSize: 16 }}>{product.icon}</span><div><strong>{product.name}</strong><div className="activity-meta">{product.barcode ?? 'Hakuna barcode'}</div></div></div></td>
            <td>{product.category}</td>
            <td><span className={`stock-pill ${product.stock <= product.minStock ? 'low' : 'good'}`}>{product.stock} {product.unit}</span><div className="activity-meta">Kiwango {product.minStock}</div></td>
            <td>{formatMoney(product.price)}</td>{canViewCost && <td>{formatMoney(product.cost)}</td>}
            <td>{product.expiryDate ? <span className={`status-pill ${days <= 7 ? 'danger' : expiryFlag ? 'warning' : 'success'}`} title={product.expiryDate}><CalendarClock size={11} />{days < 0 ? 'Muda umeisha' : formatDate(product.expiryDate, { day: 'numeric', month: 'short' })}</span> : <span className="muted">—</span>}</td>
            <td><div className="table-actions">{canEdit && <><button className="icon-button" aria-label="Punguza stoo" title="Punguza 1" onClick={() => update(product, -1)}><Minus size={13} /></button><button className="icon-button" aria-label="Ongeza stoo" title="Ongeza 1" onClick={() => update(product, 1)}><Plus size={13} /></button><button className="icon-button" aria-label="Hariri bidhaa" title="Hariri bidhaa" onClick={() => setEditProduct(product)}><Edit3 size={13} /></button></>}</div></td>
          </tr>
        })}
        {!filtered.length && <tr><td colSpan={canViewCost ? 7 : 6} className="empty-state">Hakuna bidhaa zinazolingana na utafutaji.</td></tr>}
      </tbody></table></div>
    </div>
    <div className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Mabadiliko ya stoo</h2><p className="panel-caption">Mauzo, restock na marekebisho yaliyohifadhiwa</p></div><span className="status-pill success">{movements.length} matukio</span></div>
      {movements.slice(0, 6).map((movement) => <div className="activity-item" key={movement.id}><span className="product-glyph"><Barcode size={14} /></span><div className="activity-main"><div className="activity-name">{movement.productName}</div><div className="activity-meta">{formatDate(movement.occurredAt)} · {movement.note}</div></div><strong className={movement.quantityChange < 0 ? 'red' : 'green'}>{movement.quantityChange > 0 ? '+' : ''}{movement.quantityChange}</strong></div>)}
      {!movements.length && <div className="empty-state">Bado hakuna mabadiliko ya stoo.</div>}
    </div>
    {showScanner && <ScanModal onClose={() => setShowScanner(false)} onDetected={onScan} />}
    {editProduct && <ProductModal product={editProduct === 'new' ? undefined : editProduct} canEditCost={canViewCost} onClose={() => setEditProduct(null)} onSave={save} />}
  </>
}
