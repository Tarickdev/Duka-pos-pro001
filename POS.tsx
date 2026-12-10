import { useMemo, useState } from 'react'
import { Check, FileDown, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react'
import { useAppStore } from '@/data/store'
import type { Product, Sale, SaleLine } from '@/data/model'
import { formatDate, formatMoney, formatTime } from '@/lib/format'
import { downloadReceiptPdf } from '@/lib/exports'

interface POSProps { searchTerm: string; onToast: (message: string) => void }
interface CartItem { product: Product; quantity: number; unitPrice: number }

function ReceiptModal({ sale, onClose }: { sale: Sale; onClose: () => void }) {
  const storeName = useAppStore((state) => state.storeName)
  return <div className="modal-backdrop" role="presentation" onClick={onClose}>
    <div className="modal" role="dialog" aria-modal="true" aria-label="Risiti ya mauzo" onClick={(event) => event.stopPropagation()}>
      <div className="modal-head"><div><div className="modal-title">Mauzo yamekamilika</div><div className="panel-caption">Risiti {sale.code}</div></div><button className="modal-close" aria-label="Funga" onClick={onClose}><X size={16} /></button></div>
      <div className="receipt"><h3>{storeName}</h3><div style={{ color: '#66766f', fontSize: 10 }}>RISITI YA MAUZO · {sale.code}</div><div style={{ color: '#66766f', fontSize: 10, marginTop: 4 }}>{formatDate(sale.soldAt)} · {formatTime(sale.soldAt)}</div>
        <div style={{ borderTop: '1px dashed #bdcbc5', marginTop: 12 }} />
        {sale.lines.map((line) => <div className="receipt-row" key={line.id}><span>{line.quantity} × {line.productName}{line.negotiated && <small style={{ display: 'block', color: '#0c9268' }}>Bei iliyokubaliwa kwa mauzo haya</small>}</span><strong>{formatMoney(line.quantity * line.unitPrice)}</strong></div>)}
        <div className="receipt-total"><span>JUMLA</span><span>{formatMoney(sale.total)}</span></div><div style={{ fontSize: 10, marginTop: 9 }}>Mteja: {sale.customerName}</div>
        <div style={{ fontSize: 10, marginTop: 4 }}>Malipo: {sale.status === 'paid' ? 'Imelipwa' : `Deni ${formatMoney(sale.total - sale.paidAmount)}`}</div>
      </div>
      <div className="modal-actions"><button className="secondary-button" onClick={() => window.print()}><FileDown size={14} /> Chapisha</button><button className="primary-button" onClick={() => { void downloadReceiptPdf(sale, storeName) }}><FileDown size={14} /> PDF</button></div>
    </div>
  </div>
}

function SalesHistory({ onToast }: { onToast: (message: string) => void }) {
  const sales = useAppStore((state) => state.sales)
  const role = useAppStore((state) => state.role)
  const permissions = useAppStore((state) => state.permissions)
  const deleteSale = useAppStore((state) => state.deleteSale)
  const mayDelete = role === 'owner' || permissions.deleteTransactions
  return <div className="panel panel-pad">
    <div className="panel-head"><div><h2 className="panel-title">Historia ya mauzo</h2><p className="panel-caption">Miamala yote iliyohifadhiwa kwenye kifaa hiki</p></div><span className="status-pill success">{sales.length} miamala</span></div>
    <div className="activity-list">
      {sales.length ? sales.map((sale) => (
        <div className="activity-item" key={sale.id}>
          <span className="product-glyph"><ShoppingBag size={15} /></span>
          <div className="activity-main"><div className="activity-name">{sale.customerName}</div><div className="activity-meta">{sale.code} · {formatDate(sale.soldAt)} · {formatTime(sale.soldAt)} · {sale.lines.length} bidhaa</div></div>
          <span className={`status-pill ${sale.status === 'paid' ? 'success' : 'warning'}`}>{sale.status === 'paid' ? 'Imelipwa' : 'Deni'}</span>
          <strong className="activity-amount">{formatMoney(sale.total)}</strong>
          {mayDelete && <button className="icon-button" aria-label={`Futa ${sale.code}`} title="Futa muamala" onClick={() => { if (window.confirm(`Futa muamala ${sale.code} kwenye rekodi?`)) onToast(deleteSale(sale.id) ? 'Muamala umeondolewa na athari zake za stoo/deni zimegeuzwa.' : 'Muamala haupo tena.') }}><Trash2 size={14} /></button>}
        </div>
      )) : <div className="empty-state">Hakuna mauzo yaliyorekodiwa.</div>}
    </div>
  </div>
}

export default function POS({ searchTerm, onToast }: POSProps) {
  const products = useAppStore((state) => state.products)
  const customers = useAppStore((state) => state.customers)
  const recordSale = useAppStore((state) => state.recordSale)
  const storeName = useAppStore((state) => state.storeName)
  const [mode, setMode] = useState<'checkout' | 'history'>('checkout')
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Zote')
  const [cart, setCart] = useState<CartItem[]>([])
  const [payMode, setPayMode] = useState<'cash' | 'credit'>('cash')
  const [customerId, setCustomerId] = useState('')
  const [partial, setPartial] = useState('')
  const [receipt, setReceipt] = useState<Sale | null>(null)
  const categories = useMemo<string[]>(() => ['Zote', ...new Set<string>(products.map((product) => product.category))], [products])
  const search = `${query} ${searchTerm}`.trim().toLowerCase()
  const filteredProducts = products.filter((product) => (category === 'Zote' || product.category === category) && `${product.name} ${product.barcode ?? ''}`.toLowerCase().includes(search))
  const cartTotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0)
  const selectedCustomer = customers.find((customer) => customer.id === customerId)

  const addProduct = (product: Product) => {
    const available = products.find((item) => item.id === product.id)?.stock ?? 0
    const current = cart.find((line) => line.product.id === product.id)
    if (available < 1) { onToast(`${product.name} haina stoo kwa sasa.`); return }
    if ((current?.quantity ?? 0) >= available) { onToast(`Stoo iliyopo ya ${product.name} ni ${available}.`); return }
    setCart((items) => current
      ? items.map((line) => line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line)
      : [...items, { product, quantity: 1, unitPrice: product.price }])
  }
  const changeQuantity = (productId: string, amount: number) => {
    const line = cart.find((item) => item.product.id === productId)
    const available = products.find((item) => item.id === productId)?.stock ?? 0
    if (!line) return
    if (amount > 0 && line.quantity >= available) { onToast(`Stoo iliyopo ya ${line.product.name} ni ${available}.`); return }
    setCart((items) => items.flatMap((item) => {
      if (item.product.id !== productId) return [item]
      const quantity = item.quantity + amount
      return quantity > 0 ? [{ ...item, quantity }] : []
    }))
  }
  const record = () => {
    if (!cart.length) return
    if (payMode === 'credit' && !selectedCustomer) { onToast('Chagua mteja ili kurekodi deni.'); return }
    const unavailable = cart.find((line) => line.quantity > (products.find((item) => item.id === line.product.id)?.stock ?? 0))
    if (unavailable) { onToast(`Stoo ya ${unavailable.product.name} imebadilika. Rekebisha kikapu kabla ya kuuza.`); return }
    const paidAmount = payMode === 'cash' ? cartTotal : Math.min(cartTotal, Math.max(0, Number(partial) || 0))
    const lines: SaleLine[] = cart.map((line) => ({
      id: crypto.randomUUID(), productId: line.product.id, productName: line.product.name, quantity: line.quantity,
      unitPrice: line.unitPrice, listPrice: line.product.price, costAtSale: line.product.cost, negotiated: line.unitPrice !== line.product.price,
    }))
    const now = new Date()
    const sale: Sale = {
      id: crypto.randomUUID(), code: `DUK-${String(now.getTime()).slice(-6)}`, soldAt: now.toISOString(),
      customerId: selectedCustomer?.id, customerName: selectedCustomer?.name ?? 'Mteja wa dukani', lines, total: cartTotal,
      paidAmount, paymentType: payMode, status: paidAmount >= cartTotal ? 'paid' : paidAmount > 0 ? 'partial' : 'credit',
    }
    if (!recordSale(sale)) { onToast('Mauzo hayakurekodiwa: hakikisha kiasi cha stoo na malipo ni sahihi.'); return }
    setReceipt(sale); setCart([]); setPayMode('cash'); setCustomerId(''); setPartial('')
    onToast(`Mauzo ${sale.code} yamehifadhiwa.`)
  }

  return <>
    <div className="page-head"><div><div className="eyebrow">Kituo cha mauzo</div><h1 className="page-title">Mauzo</h1><p className="page-subtitle">Ongeza bidhaa kwenye kikapu, rekodi malipo au deni.</p></div><div className="segmented"><button className={mode === 'checkout' ? 'active' : ''} onClick={() => setMode('checkout')}>Uza bidhaa</button><button className={mode === 'history' ? 'active' : ''} onClick={() => setMode('history')}>Historia</button></div></div>
    {mode === 'history' ? <SalesHistory onToast={onToast} /> : <div className="pos-layout">
      <section className="pos-products"><div className="pos-product-controls">
        <label className="searchbox"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tafuta bidhaa au skani barcode..." aria-label="Tafuta bidhaa" /></label>
        <div className="chip-row">{categories.map((item) => <button key={item} className={`chip ${category === item ? 'active' : ''}`} onClick={() => setCategory(item)}>{item}</button>)}</div>
      </div>
      {filteredProducts.length ? <div className="product-grid">{filteredProducts.map((product) => <button className="product-card" key={product.id} disabled={product.stock < 1} style={product.stock < 1 ? { opacity: 0.45, cursor: 'not-allowed' } : undefined} onClick={() => addProduct(product)} aria-label={`Ongeza ${product.name} kwenye kikapu`}>
        <div className="product-card-top"><span className={`product-glyph tone-${product.tone}`}>{product.icon}</span><span className={`stock-pill ${product.stock <= product.minStock ? 'low' : 'good'}`}>{product.stock} {product.unit}</span></div>
        <div className="product-card-name">{product.name}</div><div className="product-card-meta">{product.category}</div><div className="product-card-bottom"><span className="product-price">{formatMoney(product.price)}</span><span className="product-add"><Plus size={15} /></span></div>
      </button>)}</div> : <div className="panel empty-state">Hakuna bidhaa zinazolingana na utafutaji.</div>}</section>
      <aside className="panel cart-panel"><div className="panel-head"><div><h2 className="panel-title">Kikapu</h2><p className="panel-caption">{cart.reduce((sum, item) => sum + item.quantity, 0)} bidhaa · {storeName}</p></div><button className="icon-button" aria-label="Futa kikapu" onClick={() => setCart([])}><Trash2 size={14} /></button></div>
        {cart.length ? <div className="cart-lines">{cart.map((line) => {
          const negotiated = line.unitPrice !== line.product.price
          return <div className="cart-line" key={line.product.id}><div className="cart-line-top"><div><div className="cart-product">{line.product.name}</div><div className="cart-line-meta">Bei ya kawaida {formatMoney(line.product.price)} {negotiated && <span className="negotiated-label">Bei maalum</span>}</div></div><div className="cart-line-sum">{formatMoney(line.quantity * line.unitPrice)}</div></div>
            <div className="cart-line-bottom"><div className="quantity-control"><button aria-label="Punguza kiasi" onClick={() => changeQuantity(line.product.id, -1)}><Minus size={12} /></button><span>{line.quantity}</span><button aria-label="Ongeza kiasi" disabled={line.quantity >= (products.find((item) => item.id === line.product.id)?.stock ?? 0)} title="Hakuna stoo ya ziada" onClick={() => changeQuantity(line.product.id, 1)}><Plus size={12} /></button></div>
              <div className="price-edit"><label htmlFor={`price-${line.product.id}`}>Bei ya makubaliano</label><input id={`price-${line.product.id}`} type="number" min="0" step="50" value={line.unitPrice} onChange={(event) => setCart((current) => current.map((item) => item.product.id === line.product.id ? { ...item, unitPrice: Math.max(0, Number(event.target.value) || 0) } : item))} /></div></div>
          </div>
        })}</div> : <div className="cart-empty"><ShoppingBag size={25} style={{ opacity: .52, marginBottom: 8 }} /><br />Kikapu kiko wazi.<br />Gusa bidhaa ili kuongeza.</div>}
        {cart.length > 0 && <>
          <label className="field-label" style={{ marginTop: 12 }}>Mteja (hiari kwa taslimu)<select className="select" value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Mteja wa dukani</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select></label>
          <div className="payment-toggle"><button className={`pay-option ${payMode === 'cash' ? 'active' : ''}`} onClick={() => setPayMode('cash')}>Taslimu</button><button className={`pay-option ${payMode === 'credit' ? 'active' : ''}`} onClick={() => setPayMode('credit')}>Kopa / Deni</button></div>
          {payMode === 'credit' && <label className="field-label" style={{ marginTop: 10 }}>Malipo ya sasa (hiari)<input className="input" type="number" min="0" max={cartTotal} value={partial} onChange={(event) => setPartial(event.target.value)} placeholder="0" /></label>}
          <div className="cart-total"><div className="total-row"><span>Bidhaa</span><span>{cart.reduce((sum, item) => sum + item.quantity, 0)}</span></div><div className="total-row grand"><span>Jumla ya kulipa</span><strong>{formatMoney(cartTotal)}</strong></div></div>
          <button className="primary-button" style={{ width: '100%', marginTop: 13 }} onClick={record}><Check size={15} /> Kamilisha mauzo</button>
          <p className="panel-caption" style={{ textAlign: 'center', lineHeight: 1.5 }}>Bei iliyobadilishwa ni ya mauzo haya pekee; bei ya bidhaa inabaki vilevile.</p>
        </>}
      </aside>
    </div>}
    {receipt && <ReceiptModal sale={receipt} onClose={() => setReceipt(null)} />}
  </>
}
