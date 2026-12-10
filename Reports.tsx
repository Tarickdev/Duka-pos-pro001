import { useMemo, useState } from 'react'
import { Download, FileSpreadsheet, FileText, Mail, MessageCircle, Printer, Send, Smartphone } from 'lucide-react'
import { useAppStore } from '@/data/store'
import type { Sale } from '@/data/model'
import { downloadReportPdf, downloadSalesWorkbook, type ReportRow } from '@/lib/exports'
import { formatDate, formatMoney, safeShareUrl } from '@/lib/format'

type Period = 'daily' | 'weekly' | 'monthly'
interface ReportsProps { onToast: (message: string) => void }

const startOfRange = (period: Period) => {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  if (period === 'weekly') {
    const diff = (start.getDay() + 6) % 7
    start.setDate(start.getDate() - diff)
  }
  if (period === 'monthly') start.setDate(1)
  return start
}
const rangeTitle = (period: Period) => period === 'daily' ? 'Leo' : period === 'weekly' ? 'Wiki hii' : 'Mwezi huu'
const profitOf = (sale: Sale) => sale.lines.reduce((sum, line) => sum + (line.unitPrice - line.costAtSale) * line.quantity, 0)
const costOf = (sale: Sale) => sale.lines.reduce((sum, line) => sum + line.costAtSale * line.quantity, 0)

export default function Reports({ onToast }: ReportsProps) {
  const sales = useAppStore((state) => state.sales)
  const products = useAppStore((state) => state.products)
  const movements = useAppStore((state) => state.stockMovements)
  const storeName = useAppStore((state) => state.storeName)
  const role = useAppStore((state) => state.role)
  const permissions = useAppStore((state) => state.permissions)
  const canViewCost = role === 'owner' || permissions.viewWholesaleCost
  const canViewProfit = role === 'owner' || permissions.viewProfit
  const ownerName = useAppStore((state) => state.ownerName)
  const ownerPhone = useAppStore((state) => state.ownerPhone)
  const ownerEmail = useAppStore((state) => state.ownerEmail)
  const [period, setPeriod] = useState<Period>('daily')
  const from = startOfRange(period)
  const selectedSales = useMemo(() => sales.filter((sale) => new Date(sale.soldAt) >= from), [sales, from.getTime()])
  const selectedMovements = useMemo(() => movements.filter((move) => new Date(move.occurredAt) >= from), [movements, from.getTime()])
  const totalSales = selectedSales.reduce((sum, sale) => sum + sale.total, 0)
  const totalCost = selectedSales.reduce((sum, sale) => sum + costOf(sale), 0)
  const totalProfit = selectedSales.reduce((sum, sale) => sum + profitOf(sale), 0)
  const debt = selectedSales.reduce((sum, sale) => sum + Math.max(0, sale.total - sale.paidAmount), 0)
  const grouped = new Map<string, Sale[]>()
  selectedSales.forEach((sale) => {
    const key = new Date(sale.soldAt).toISOString().slice(0, 10)
    grouped.set(key, [...(grouped.get(key) ?? []), sale])
  })
  const rows: ReportRow[] = Array.from(grouped.entries()).sort(([a], [b]) => b.localeCompare(a)).map(([day, dailySales]) => ({
    tarehe: formatDate(day), miamala: dailySales.length, mauzo: dailySales.reduce((sum, sale) => sum + sale.total, 0),
    gharama: dailySales.reduce((sum, sale) => sum + costOf(sale), 0), faida: dailySales.reduce((sum, sale) => sum + profitOf(sale), 0),
    deni: dailySales.reduce((sum, sale) => sum + Math.max(0, sale.total - sale.paidAmount), 0),
  }))
  const reportLabel = `${rangeTitle(period)} · kuanzia ${formatDate(from)}`
  const reportMessage = [
    `Ripoti ya ${rangeTitle(period)} ya ${storeName}`,
    `Mauzo: ${formatMoney(totalSales)}`,
    ...(canViewCost ? [`Gharama: ${formatMoney(totalCost)}`] : []),
    ...(canViewProfit ? [`Faida: ${formatMoney(totalProfit)}`] : []),
    `Deni: ${formatMoney(debt)}`, `Mabadiliko ya stoo: ${selectedMovements.length}`, `Miamala: ${selectedSales.length}`,
  ].join('\n')
  const share = (channel: 'whatsapp' | 'sms' | 'email') => {
    const url = safeShareUrl(channel, channel === 'email' ? ownerEmail : ownerPhone, `Ripoti ya ${rangeTitle(period)} · ${storeName}`, `${reportMessage}\n\n— ${ownerName}`)
    window.open(url, '_blank', 'noopener,noreferrer')
  }
  const exportPdf = async () => {
    await downloadReportPdf(`Ripoti ya ${rangeTitle(period)}`, reportLabel, rows, {
      sales: totalSales, ...(canViewCost ? { cost: totalCost } : {}), ...(canViewProfit ? { profit: totalProfit } : {}), debt,
    }, storeName, { includeCost: canViewCost, includeProfit: canViewProfit, movements: selectedMovements })
    onToast('PDF ya ripoti imepakuliwa.')
  }
  const exportExcel = async () => {
    await downloadSalesWorkbook(selectedSales,
      products.map((product) => ({
        Bidhaa: product.name, Kategoria: product.category, Stoo: product.stock, Kipimo: product.unit, 'Bei ya kuuza': product.price,
        'Thamani ya mauzo': product.stock * product.price,
        ...(canViewCost ? { Gharama: product.cost, 'Thamani ya gharama': product.stock * product.cost } : {}),
      })),
      selectedMovements.map((move) => ({ Tarehe: formatDate(move.occurredAt), Bidhaa: move.productName, Aina: move.type, 'Mabadiliko ya kiasi': move.quantityChange, Maelezo: move.note })),
      `Duka-${period}-${new Date().toISOString().slice(0, 10)}.xlsx`, { includeCost: canViewCost, includeProfit: canViewProfit })
    onToast('Faili la Excel limepakuliwa.')
  }

  return <>
    <div className="page-head"><div><div className="eyebrow">Utendaji wa biashara</div><h1 className="page-title">Ripoti na uchambuzi</h1><p className="page-subtitle">Mauzo, mabadiliko ya stoo, faida na madeni kwa kipindi.</p></div><div className="segmented">{(['daily', 'weekly', 'monthly'] as const).map((key) => <button key={key} className={period === key ? 'active' : ''} onClick={() => setPeriod(key)}>{key === 'daily' ? 'Leo' : key === 'weekly' ? 'Wiki' : 'Mwezi'}</button>)}</div></div>
    <div className="report-grid">
      <section className="panel panel-pad">
        <div className="panel-head"><div><h2 className="panel-title">Muhtasari wa {rangeTitle(period).toLowerCase()}</h2><p className="panel-caption">{reportLabel}</p></div><button className="secondary-button small-button" onClick={() => window.print()}><Printer size={13} /> Chapisha</button></div>
        <div className="report-stat-grid">
          <div className="report-stat"><span>Mauzo</span><strong>{formatMoney(totalSales, true)}</strong></div>
          {canViewCost && <div className="report-stat"><span>Gharama ya bidhaa</span><strong>{formatMoney(totalCost, true)}</strong></div>}
          {canViewProfit && <div className="report-stat"><span>Faida ya jumla</span><strong className={totalProfit >= 0 ? 'green' : 'red'}>{formatMoney(totalProfit, true)}</strong></div>}
          <div className="report-stat"><span>Miamala</span><strong>{selectedSales.length}</strong></div>
          <div className="report-stat"><span>Deni lililoandikwa kipindi hiki</span><strong className="amber">{formatMoney(debt, true)}</strong></div>
          <div className="report-stat"><span>Mabadiliko ya stoo</span><strong>{selectedMovements.length}</strong></div>
        </div>
        <div className="panel-head" style={{ marginTop: 18 }}><div><h3 className="panel-title">Muhtasari wa siku</h3><p className="panel-caption">Mauzo na gharama kwa siku</p></div></div>
        <div className="table-wrap"><table className="data-table"><thead><tr><th>Tarehe</th><th>Miamala</th><th>Mauzo</th>{canViewCost && <th>Gharama</th>}{canViewProfit && <th>Faida</th>}</tr></thead><tbody>
          {rows.length ? rows.map((row) => <tr key={row.tarehe}><td>{row.tarehe}</td><td>{row.miamala}</td><td>{formatMoney(row.mauzo)}</td>{canViewCost && <td>{formatMoney(row.gharama)}</td>}{canViewProfit && <td className="green">{formatMoney(row.faida)}</td>}</tr>) : <tr><td colSpan={3 + Number(canViewCost) + Number(canViewProfit)} className="empty-state">Hakuna mauzo kwenye kipindi hiki.</td></tr>}
        </tbody></table></div>
      </section>
      <aside>
        <div className="panel panel-pad"><div className="panel-head"><div><h2 className="panel-title">Pakua ripoti</h2><p className="panel-caption">Chagua format ya ku-export</p></div><Download size={15} className="muted" /></div>
          <div className="share-row" style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 8 }}><button className="secondary-button" onClick={exportPdf}><FileText size={14} /> Pakua PDF</button><button className="secondary-button" onClick={exportExcel}><FileSpreadsheet size={14} /> Pakua Excel (.xlsx)</button></div>
        </div>
        <div className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Shiriki na {ownerName}</h2><p className="panel-caption">Ujumbe utaandaliwa kwenye programu uliyochagua.</p></div><Send size={14} className="muted" /></div>
          <div className="share-row"><button className="share-button" onClick={() => share('whatsapp')}><MessageCircle size={13} /> WhatsApp</button><button className="share-button" onClick={() => share('email')}><Mail size={13} /> Email</button><button className="share-button" onClick={() => share('sms')}><Smartphone size={13} /> SMS</button></div>
          <p className="panel-caption" style={{ lineHeight: 1.65, marginTop: 13 }}>Ripoti ya {rangeTitle(period).toLowerCase()} itafunguka kwa {ownerEmail || ownerPhone || 'mawasiliano ya mmiliki'}. Hakuna ujumbe unaotumwa bila ukaguzi wako.</p>
        </div>
        <div className="panel panel-pad subsection"><div className="panel-head"><div><h2 className="panel-title">Mabadiliko ya stoo</h2><p className="panel-caption">Kiasi cha bidhaa kilichobadilika · {rangeTitle(period)}</p></div></div>
          {selectedMovements.length ? selectedMovements.slice(0, 7).map((move) => <div className="activity-item" key={move.id}><div className="activity-main"><div className="activity-name">{move.productName}</div><div className="activity-meta">{formatDate(move.occurredAt)} · {move.note}</div></div><strong className={move.quantityChange < 0 ? 'red' : 'green'}>{move.quantityChange > 0 ? '+' : ''}{move.quantityChange}</strong></div>) : <div className="empty-state">Hakuna mabadiliko ya stoo katika kipindi hiki.</div>}
        </div>
      </aside>
    </div>
  </>
}
