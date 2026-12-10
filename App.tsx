import { lazy, Suspense, useEffect, useState } from 'react'
import { Bell, Boxes, ChartNoAxesCombined, CircleDollarSign, Home, MoreHorizontal, Search, Settings2, ShoppingCart, Store, UserRound, Users, Wifi, WifiOff } from 'lucide-react'
import type { MainTab } from '@/features/Dashboard'
import { useAppStore, refreshFromSupabase } from '@/data/store'
import { initials } from '@/lib/format'

const Dashboard = lazy(() => import('@/features/Dashboard'))
const POS = lazy(() => import('@/features/POS'))
const Inventory = lazy(() => import('@/features/Inventory'))
const Customers = lazy(() => import('@/features/Customers'))
const Reports = lazy(() => import('@/features/Reports'))
const Settings = lazy(() => import('@/features/Settings'))

type MoreScreen = 'customers' | 'reports' | 'settings'

const navItems: Array<{ id: MainTab; label: string; icon: typeof Home }> = [
  { id: 'dashboard', label: 'Nyumbani', icon: Home },
  { id: 'sales', label: 'Mauzo', icon: ShoppingCart },
  { id: 'inventory', label: 'Bidhaa', icon: Boxes },
  { id: 'more', label: 'Zaidi', icon: MoreHorizontal },
]

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('dashboard')
  const [moreScreen, setMoreScreen] = useState<MoreScreen>('reports')
  const [globalSearch, setGlobalSearch] = useState('')
  const [toast, setToast] = useState('')
  const products = useAppStore((state) => state.products)
  const role = useAppStore((state) => state.role)
  const permissions = useAppStore((state) => state.permissions)
  const storeName = useAppStore((state) => state.storeName)
  const ownerName = useAppStore((state) => state.ownerName)
  const connectionStatus = useAppStore((state) => state.connectionStatus)
  const connectionMessage = useAppStore((state) => state.connectionMessage)
  const hydrated = useAppStore((state) => state.hydrated)
  const lowStockCount = products.filter((product) => product.stock <= product.minStock).length
  const canViewProfit = role === 'owner' || permissions.viewProfit
  const roleLabel = role === 'owner' ? 'Boss / Mmiliki' : 'Cashier'

  useEffect(() => {
    if (hydrated) void refreshFromSupabase()
  }, [hydrated])
  useEffect(() => {
    const handleOnline = () => { void refreshFromSupabase() }
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])
  useEffect(() => {
    document.title = `${activeTab === 'dashboard' ? 'Nyumbani' : activeTab === 'sales' ? 'Mauzo' : activeTab === 'inventory' ? 'Bidhaa' : moreScreen === 'customers' ? 'Wateja' : moreScreen === 'reports' ? 'Ripoti' : 'Mipangilio'} · Duka POS Pro`
  }, [activeTab, moreScreen])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2800)
    return () => window.clearTimeout(timer)
  }, [toast])
  const navigate = (tab: MainTab) => {
    setActiveTab(tab)
    if (tab === 'more') setMoreScreen('reports')
    setGlobalSearch('')
  }
  const pageTitle = activeTab === 'dashboard' ? 'Nyumbani' : activeTab === 'sales' ? 'Mauzo' : activeTab === 'inventory' ? 'Bidhaa' : moreScreen === 'customers' ? 'Wateja' : moreScreen === 'reports' ? 'Ripoti' : 'Mipangilio'
  const statusText = connectionStatus === 'connected' ? 'Imeunganishwa' : connectionStatus === 'checking' ? 'Inaangalia...' : connectionStatus === 'offline' ? 'Hali ya ndani' : 'Demo ya ndani'
  const statusIcon = connectionStatus === 'connected' ? <Wifi size={12} /> : <WifiOff size={12} />

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-row"><span className="brand-mark"><Store size={19} /></span><div><div className="brand-name">Duka POS Pro</div><div className="brand-sub">Retail workspace</div></div></div>
      <div className="nav-label">Menyu kuu</div>
      <nav className="nav-list" aria-label="Menyu kuu">
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => navigate(id)}><Icon size={17} strokeWidth={1.9} /><span>{label}</span>{id === 'inventory' && lowStockCount > 0 && <span className="nav-count">{lowStockCount}</span>}</button>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="nav-label">Hali ya akaunti</div>
        <div className="sidebar-status"><div className="status-title"><span className={`status-dot ${connectionStatus !== 'connected' ? 'offline' : ''}`} />{statusText}</div><div className="status-copy">{connectionMessage || 'Data imehifadhiwa salama kwenye kifaa hiki.'}</div></div>
        <div className="profile-mini"><span className={`avatar ${role === 'owner' ? 'owner' : ''}`}>{initials(ownerName)}</span><div><div className="profile-name">{ownerName}</div><div className="profile-role">{roleLabel} · {storeName}</div></div><Settings2 size={14} className="muted" style={{ marginLeft: 'auto' }} /></div>
      </div>
    </aside>

    <div className="main-workspace">
      <header className="topbar">
        <div className="topbar-title">{pageTitle}</div>
        <label className="topbar-search"><Search size={14} /><input aria-label="Tafuta" value={globalSearch} onChange={(event) => setGlobalSearch(event.target.value)} placeholder="Tafuta bidhaa, mteja, barcode..." /></label>
        <div className="topbar-right">
          <span className="topbar-date">{new Intl.DateTimeFormat('en-TZ', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date())}</span>
          <span className="topbar-date" title={connectionMessage}>{statusIcon} {statusText}</span>
          <button className="icon-button" aria-label={`${lowStockCount} tahadhari za stoo`} title={`${lowStockCount} tahadhari za stoo`} onClick={() => navigate('inventory')}><Bell size={15} />{lowStockCount > 0 && <i className="notify-dot" />}</button>
          <button className="avatar owner" style={{ border: 0 }} aria-label="Mipangilio" title={roleLabel} onClick={() => { setActiveTab('more'); setMoreScreen('settings') }}>{initials(ownerName)}</button>
        </div>
      </header>
      <main className="app-content">
        <Suspense fallback={<div role="status" style={{ padding: 24, color: '#9aa7b1' }}>Inaandaa ukurasa...</div>}>
        {activeTab === 'dashboard' && <Dashboard onNavigate={navigate} canViewProfit={canViewProfit} />}
        {activeTab === 'sales' && <POS searchTerm={globalSearch} onToast={setToast} />}
        {activeTab === 'inventory' && <Inventory searchTerm={globalSearch} onToast={setToast} />}
        {activeTab === 'more' && <>
          <div className="more-tabs" role="tablist" aria-label="Zaidi">
            <button className={`more-tab ${moreScreen === 'customers' ? 'active' : ''}`} role="tab" aria-selected={moreScreen === 'customers'} onClick={() => setMoreScreen('customers')}><Users size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />Wateja na madeni</button>
            <button className={`more-tab ${moreScreen === 'reports' ? 'active' : ''}`} role="tab" aria-selected={moreScreen === 'reports'} onClick={() => setMoreScreen('reports')}><ChartNoAxesCombined size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />Ripoti</button>
            <button className={`more-tab ${moreScreen === 'settings' ? 'active' : ''}`} role="tab" aria-selected={moreScreen === 'settings'} onClick={() => setMoreScreen('settings')}><Settings2 size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />Mipangilio</button>
          </div>
          {moreScreen === 'customers' && <Customers searchTerm={globalSearch} onToast={setToast} />}
          {moreScreen === 'reports' && <Reports onToast={setToast} />}
          {moreScreen === 'settings' && <Settings onToast={setToast} />}
        </>}
        </Suspense>
      </main>
    </div>
    <nav className="mobile-bottom" aria-label="Urambazaji wa simu">
      {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`mobile-nav-item ${activeTab === id ? 'active' : ''}`} onClick={() => navigate(id)}><Icon size={18} strokeWidth={1.9} /><span>{label}</span></button>)}
    </nav>
    {toast && <div className="toast" role="status">{toast}</div>}
    <span className="hidden"><CircleDollarSign size={1} /><UserRound size={1} /></span>
  </div>
}
