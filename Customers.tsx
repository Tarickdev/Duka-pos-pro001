import { useMemo, useState } from 'react'
import { ArrowUpRight, MessageCircle, Phone, Plus, Search, Send, Wallet, X } from 'lucide-react'
import { useAppStore } from '@/data/store'
import type { Customer } from '@/data/model'
import { formatDate, formatMoney, initials, safeShareUrl } from '@/lib/format'

interface CustomersProps { searchTerm: string; onToast: (message: string) => void }

function CustomerModal({ onClose, onSave }: { onClose: () => void; onSave: (customer: Customer) => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  return <div className="modal-backdrop" onClick={onClose} role="presentation"><form className="modal" role="dialog" aria-modal="true" aria-label="Ongeza mteja" onClick={(event) => event.stopPropagation()} onSubmit={(event) => {
    event.preventDefault()
    if (!name.trim()) return
    onSave({ id: crypto.randomUUID(), name: name.trim(), phone: phone.trim(), balance: 0, totalSpent: 0, joinedAt: new Date().toISOString() })
    onClose()
  }}>
    <div className="modal-head"><div className="modal-title">Ongeza mteja</div><button type="button" className="modal-close" onClick={onClose} aria-label="Funga"><X size={16} /></button></div>
    <label className="field-label">Jina kamili<input required className="input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Mf. Amina Juma" /></label>
    <div className="spacer" /><label className="field-label">Simu<input className="input" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+255..." /></label>
    <div className="modal-actions"><button type="button" className="secondary-button" onClick={onClose}>Ghairi</button><button className="primary-button" type="submit"><Plus size={14} /> Hifadhi mteja</button></div>
  </form></div>
}

function PaymentModal({ customer, onClose, onPay }: { customer: Customer; onClose: () => void; onPay: (amount: number, method: 'cash' | 'mobile money') => void }) {
  const [amount, setAmount] = useState(String(Math.min(customer.balance, 10000)))
  const [method, setMethod] = useState<'cash' | 'mobile money'>('cash')
  const value = Math.max(0, Number(amount) || 0)
  return <div className="modal-backdrop" onClick={onClose} role="presentation"><div className="modal" role="dialog" aria-modal="true" aria-label="Rekodi malipo" onClick={(event) => event.stopPropagation()}>
    <div className="modal-head"><div><div className="modal-title">Malipo ya deni</div><div className="panel-caption">{customer.name} · baki {formatMoney(customer.balance)}</div></div><button className="modal-close" onClick={onClose} aria-label="Funga"><X size={16} /></button></div>
    <label className="field-label">Kiasi kilicholipwa<input className="input" type="number" min="1" max={customer.balance} value={amount} onChange={(event) => setAmount(event.target.value)} /></label>
    <div className="spacer" /><label className="field-label">Njia ya malipo<select className="select" value={method} onChange={(event) => setMethod(event.target.value as 'cash' | 'mobile money')}><option value="cash">Taslimu</option><option value="mobile money">Mobile money</option></select></label>
    {value > customer.balance && <p className="notice" style={{ marginTop: 10 }}>Malipo hayawezi kuzidi deni lililopo.</p>}
    <div className="modal-actions"><button className="secondary-button" onClick={onClose}>Ghairi</button><button className="primary-button" disabled={!value || value > customer.balance} onClick={() => { onPay(value, method); onClose() }}><Wallet size={14} /> Rekodi malipo</button></div>
  </div></div>
}

export default function Customers({ searchTerm, onToast }: CustomersProps) {
  const customers = useAppStore((state) => state.customers)
  const payments = useAppStore((state) => state.debtPayments)
  const ownerName = useAppStore((state) => state.ownerName)
  const addCustomer = useAppStore((state) => state.addCustomer)
  const recordPayment = useAppStore((state) => state.recordDebtPayment)
  const [query, setQuery] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [paymentCustomer, setPaymentCustomer] = useState<Customer | null>(null)
  const [tab, setTab] = useState<'customers' | 'payments'>('customers')
  const allDebt = customers.reduce((sum, customer) => sum + customer.balance, 0)
  const withDebt = customers.filter((customer) => customer.balance > 0).length
  const filter = `${query} ${searchTerm}`.trim().toLowerCase()
  const filtered = useMemo(() => customers.filter((customer) => `${customer.name} ${customer.phone}`.toLowerCase().includes(filter)), [customers, filter])
  const sendReminder = (customer: Customer) => {
    const message = `Habari ${customer.name}, tunakukumbusha deni lako la ${formatMoney(customer.balance)} katika Duka la ${ownerName}. Tafadhali wasiliana nasi kwa maelezo ya malipo. Asante.`
    window.open(safeShareUrl('whatsapp', customer.phone, 'Kumbusho la deni', message), '_blank', 'noopener,noreferrer')
  }
  const savePayment = (amount: number, method: 'cash' | 'mobile money') => {
    if (!paymentCustomer) return
    recordPayment({ id: crypto.randomUUID(), customerId: paymentCustomer.id, amount, paidAt: new Date().toISOString(), method, note: 'Malipo ya sehemu' })
    onToast(`Malipo ya ${formatMoney(amount)} yamehifadhiwa.`)
  }

  return <>
    <div className="page-head"><div><div className="eyebrow">Wateja na Madeni</div><h1 className="page-title">Wateja</h1><p className="page-subtitle">Fuatilia Kopa, salio na malipo ya sehemu.</p></div><button className="primary-button" onClick={() => setShowCreate(true)}><Plus size={14} /> Ongeza mteja</button></div>
    <div className="metrics-grid">
      <div className="panel metric-card"><div className="metric-top">Jumla ya wateja<span className="metric-icon blue"><Phone size={15} /></span></div><div className="metric-value">{customers.length}</div><div className="metric-foot">Wateja waliohifadhiwa</div></div>
      <div className="panel metric-card"><div className="metric-top">Deni lililobaki<span className="metric-icon amber"><Wallet size={15} /></span></div><div className="metric-value">{formatMoney(allDebt, true)}</div><div className="metric-foot">Wateja {withDebt} wana deni</div></div>
      <div className="panel metric-card"><div className="metric-top">Malipo ya sehemu<span className="metric-icon"><ArrowUpRight size={15} /></span></div><div className="metric-value">{payments.length}</div><div className="metric-foot">Malipo yaliyowekwa kwenye daftari</div></div>
      <div className="panel metric-card"><div className="metric-top">Deni la wastani<span className="metric-icon purple"><MessageCircle size={15} /></span></div><div className="metric-value">{formatMoney(withDebt ? allDebt / withDebt : 0, true)}</div><div className="metric-foot">Kwa mteja mwenye salio</div></div>
    </div>
    <div className="panel panel-pad">
      <div className="panel-head"><div className="segmented"><button className={tab === 'customers' ? 'active' : ''} onClick={() => setTab('customers')}>Wateja</button><button className={tab === 'payments' ? 'active' : ''} onClick={() => setTab('payments')}>Malipo ya deni</button></div><label className="searchbox" style={{ width: 'min(280px,45%)' }}><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tafuta mteja" /></label></div>
      {tab === 'customers' ? <div>{filtered.length ? filtered.map((customer) => <div className="customer-card" key={customer.id}>
        <span className="avatar">{initials(customer.name)}</span><div className="activity-main"><div className="activity-name">{customer.name}</div><div className="activity-meta">{customer.phone || 'Simu haijawekwa'} · Mteja tangu {formatDate(customer.joinedAt)}</div></div>
        <div className="customer-balance"><strong className={customer.balance ? 'amber' : 'green'}>{formatMoney(customer.balance)}</strong><span>Kopa iliyobaki</span></div>
        <div className="table-actions">{customer.balance > 0 && <><button className="secondary-button small-button" onClick={() => setPaymentCustomer(customer)}><Wallet size={12} /> Pokea</button><button className="icon-button" title="Andaa ujumbe wa WhatsApp" aria-label={`Tuma kumbusho kwa ${customer.name}`} onClick={() => sendReminder(customer)}><MessageCircle size={14} /></button></>}{customer.phone && <a className="icon-button" href={`tel:${customer.phone}`} title="Piga simu" aria-label={`Piga ${customer.name}`}><Phone size={14} /></a>}</div>
      </div>) : <div className="empty-state">Hakuna mteja aliyepatikana.</div>}</div> : <div className="activity-list">{payments.length ? payments.map((payment) => {
        const customer = customers.find((item) => item.id === payment.customerId)
        return <div className="activity-item" key={payment.id}><span className="product-glyph"><Wallet size={15} /></span><div className="activity-main"><div className="activity-name">{customer?.name ?? 'Mteja'}</div><div className="activity-meta">{formatDate(payment.paidAt)} · {payment.method === 'cash' ? 'Taslimu' : 'Mobile money'} · {payment.note}</div></div><strong className="green">+{formatMoney(payment.amount)}</strong></div>
      }) : <div className="empty-state">Bado hakuna malipo ya deni.</div>}</div>}
    </div>
    <div className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Kumbusho la deni</h2><p className="panel-caption">Ujumbe utafunguka kwenye WhatsApp kwa ukaguzi kabla ya kutuma.</p></div><Send size={15} className="muted" /></div>
      <p className="panel-caption" style={{ lineHeight: 1.7 }}>Chagua mteja mwenye salio kisha gusa alama ya ujumbe. Tarehe na kiasi cha deni vinaingizwa kiotomatiki; ujumbe hauendi bila hatua yako kwenye WhatsApp.</p>
    </div>
    {showCreate && <CustomerModal onClose={() => setShowCreate(false)} onSave={(customer) => { addCustomer(customer); onToast(`${customer.name} ameongezwa.`) }} />}
    {paymentCustomer && <PaymentModal customer={paymentCustomer} onClose={() => setPaymentCustomer(null)} onPay={savePayment} />}
  </>
}
