import { ArrowDownRight, ArrowRight, ArrowUpRight, Bell, Boxes, CalendarDays, ChartNoAxesCombined, CircleDollarSign, ShoppingBag, Sparkles, Wallet } from 'lucide-react'
import { useMemo } from 'react'
import { useAppStore } from '@/data/store'
import { formatDate, formatMoney, formatShort, formatTime } from '@/lib/format'
import type { Product, Sale } from '@/data/model'

export type MainTab = 'dashboard' | 'sales' | 'inventory' | 'more'

interface DashboardProps {
  onNavigate: (tab: MainTab) => void
  canViewProfit: boolean
}

const profitFor = (sale: Sale) => sale.lines.reduce((total, line) => total + (line.unitPrice - line.costAtSale) * line.quantity, 0)

function ProductGlyph({ product }: { product: Pick<Product, 'icon' | 'tone'> }) {
  return <span className={`product-glyph tone-${product.tone}`}>{product.icon}</span>
}

export default function Dashboard({ onNavigate, canViewProfit }: DashboardProps) {
  const products = useAppStore((state) => state.products)
  const sales = useAppStore((state) => state.sales)
  const storeName = useAppStore((state) => state.storeName)
  const ownerName = useAppStore((state) => state.ownerName)
  const today = new Date()
  const todayKey = today.toDateString()
  const todaySales = useMemo(() => sales.filter((sale) => new Date(sale.soldAt).toDateString() === todayKey), [sales, todayKey])
  const totalToday = todaySales.reduce((sum, sale) => sum + sale.total, 0)
  const profitToday = todaySales.reduce((sum, sale) => sum + profitFor(sale), 0)
  const lowStock = products.filter((product) => product.stock <= product.minStock)
  const recentSales = sales.slice(0, 5)
  const week = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = new Date()
    day.setDate(day.getDate() - (6 - index))
    const dateKey = day.toDateString()
    const amount = sales.filter((sale) => new Date(sale.soldAt).toDateString() === dateKey).reduce((sum, sale) => sum + sale.total, 0)
    return { label: new Intl.DateTimeFormat('en-TZ', { weekday: 'short' }).format(day), amount }
  }), [sales])
  const maxWeek = Math.max(...week.map((item) => item.amount), 10000)
  const sellingValue = products.reduce((sum, product) => sum + product.stock * product.price, 0)

  return (
    <>
      <section className="dashboard-hero">
        <div>
          <div className="hero-kicker"><Sparkles size={14} /> {formatDate(today, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="hero-title">Habari, {ownerName}.</h1>
          <p className="hero-copy">{storeName} is moving steadily. Here’s the pulse of your shop today.</p>
        </div>
        <button className="hero-action" onClick={() => onNavigate('sales')}><ShoppingBag size={15} /> Rekodi mauzo <ArrowRight size={14} /></button>
      </section>

      <section className="metrics-grid" aria-label="Muhtasari wa biashara">
        <div className="panel metric-card">
          <div className="metric-top"><span>Mauzo ya leo</span><span className="metric-icon"><CircleDollarSign size={16} /></span></div>
          <div className="metric-value">{formatMoney(totalToday, true)}</div>
          <div className="metric-foot"><span className="trend-up"><ArrowUpRight size={12} />{todaySales.length} miamala</span><span>· leo</span></div>
        </div>
        <div className="panel metric-card">
          <div className="metric-top"><span>Idadi ya bidhaa</span><span className="metric-icon blue"><Boxes size={16} /></span></div>
          <div className="metric-value">{products.length}</div>
          <div className="metric-foot"><span>{lowStock.length ? <span className="amber">{lowStock.length} zinahitaji kuagizwa</span> : 'Stoo iko sawa'}</span></div>
        </div>
        <div className="panel metric-card">
          <div className="metric-top"><span>Faida ya jumla</span><span className="metric-icon purple"><ChartNoAxesCombined size={16} /></span></div>
          <div className="metric-value">{canViewProfit ? formatMoney(profitToday, true) : '••••••'}</div>
          <div className="metric-foot"><span className={canViewProfit ? 'trend-up' : 'muted'}>{canViewProfit ? 'Makadirio ya leo' : 'Imefichwa kwa ruhusa'}</span></div>
        </div>
        <div className="panel metric-card">
          <div className="metric-top"><span>Thamani ya stoo</span><span className="metric-icon amber"><Wallet size={16} /></span></div>
          <div className="metric-value">{formatMoney(sellingValue, true)}</div>
          <div className="metric-foot"><span>Bei ya mauzo · {products.length} bidhaa</span></div>
        </div>
      </section>

      <section className="dashboard-columns">
        <div className="panel panel-pad">
          <div className="panel-head">
            <div><h2 className="panel-title">Mwenendo wa mauzo</h2><p className="panel-caption">Mauzo ya siku 7 zilizopita</p></div>
            <div className="period-pills"><button className="active">Wiki</button><button onClick={() => onNavigate('more')}>Ripoti</button></div>
          </div>
          <div className="chart-wrap" role="img" aria-label="Chati ya mauzo ya siku saba">
            <div className="chart-gridlines"><span /><span /><span /><span /></div>
            <div className="chart-bars">
              {week.map((day) => <div className="bar-item" key={day.label} title={`${day.label}: ${formatMoney(day.amount)}`}>
                <div className="bar-pair"><div className="bar" style={{ height: `${Math.max(5, (day.amount / maxWeek) * 100)}%` }} /></div>
                <span className="bar-label">{day.label}</span>
              </div>)}
            </div>
          </div>
          <div className="legend-row"><span><i className="legend-dot" />Mauzo, TZS</span><span><CalendarDays size={10} /> Wiki hii</span></div>
          <div className="subsection" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="muted" style={{ fontSize: 10 }}>Mauzo ya wiki hii</span><strong style={{ fontFamily: 'Manrope', fontSize: 15 }}>{formatMoney(week.reduce((sum, day) => sum + day.amount, 0), true)}</strong>
          </div>
        </div>

        <div className="panel panel-pad">
          <div className="panel-head">
            <div><h2 className="panel-title">Bidhaa zinazoisha</h2><p className="panel-caption">Angalia kiwango cha stoo</p></div>
            <button className="text-button" onClick={() => onNavigate('inventory')}>Ona zote <ArrowRight size={12} /></button>
          </div>
          {lowStock.length ? <div className="low-stock-list">
            {lowStock.slice(0, 4).map((product) => <div className="low-stock-row" key={product.id}>
              <ProductGlyph product={product} />
              <div className="activity-main"><div className="activity-name">{product.name}</div><div className="activity-meta">Kiwango cha chini {product.minStock} {product.unit}</div></div>
              <span className="alert-count">{product.stock}</span>
            </div>)}
          </div> : <div className="empty-state">Hakuna bidhaa zilizo chini ya kiwango.</div>}
          <div className="subsection" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-foot"><Bell size={11} /> Tahadhari za stoo</span><button className="secondary-button small-button" onClick={() => onNavigate('inventory')}>Dhibiti stoo</button>
          </div>
        </div>
      </section>

      <section className="panel panel-pad subsection">
        <div className="panel-head">
          <div><h2 className="panel-title">Mauzo ya hivi karibuni</h2><p className="panel-caption">Miamala ya karibuni ya {storeName}</p></div>
          <button className="text-button" onClick={() => onNavigate('sales')}>Historia yote <ArrowRight size={12} /></button>
        </div>
        {recentSales.length ? <div className="activity-list">
          {recentSales.map((sale) => <div className="activity-item" key={sale.id}>
            <span className="product-glyph"><ShoppingBag size={16} /></span>
            <div className="activity-main"><div className="activity-name">{sale.customerName}</div><div className="activity-meta">{sale.code} · {formatTime(sale.soldAt)} · {sale.lines.length} bidhaa</div></div>
            <span className="status-pill success">{sale.status === 'paid' ? 'Imelipwa' : 'Deni'}</span>
            <strong className="activity-amount">{formatMoney(sale.total)}</strong>
          </div>)}
        </div> : <div className="empty-state"><ArrowDownRight size={18} /> Bado hakuna miamala.</div>}
      </section>
      <span className="hidden">{formatShort(0)}</span>
    </>
  )
}
