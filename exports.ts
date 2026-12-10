import type { Sale, StockMovement } from '@/data/model'
import { formatDate, formatMoney, formatTime } from '@/lib/format'

export async function downloadReceiptPdf(sale: Sale, storeName: string) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a5' })
  const left = 16
  let y = 18
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(16)
  doc.text(storeName, left, y)
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text('DUKA POS PRO  |  RISITI YA MAUZO', left, y)
  y += 8
  doc.text(`Namba: ${sale.code}`, left, y)
  doc.text(`${formatDate(sale.soldAt)} ${formatTime(sale.soldAt)}`, 132, y, { align: 'right' })
  y += 8
  doc.line(left, y, 132, y)
  y += 7
  for (const line of sale.lines) {
    doc.setFont('helvetica', 'bold')
    doc.text(line.productName.slice(0, 28), left, y)
    doc.setFont('helvetica', 'normal')
    y += 5
    doc.text(`${line.quantity} x ${formatMoney(line.unitPrice)}`, left, y)
    doc.text(formatMoney(line.unitPrice * line.quantity), 132, y, { align: 'right' })
    y += 7
    if (line.negotiated) {
      doc.setTextColor(5, 140, 98)
      doc.text('Bei iliyokubaliwa kwa mauzo haya', left + 2, y - 1)
      doc.setTextColor(0, 0, 0)
      y += 4
    }
  }
  doc.line(left, y, 132, y)
  y += 8
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('JUMLA', left, y)
  doc.text(formatMoney(sale.total), 132, y, { align: 'right' })
  y += 7
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(`Mteja: ${sale.customerName}`, left, y)
  y += 6
  doc.text(`Malipo: ${sale.status === 'paid' ? 'Imelipwa' : `Sehemu ${formatMoney(sale.paidAmount)} · Baki ${formatMoney(sale.total - sale.paidAmount)}`}`, left, y)
  y += 12
  doc.text('Asante kwa kununua — Karibu tena!', 74, y, { align: 'center' })
  doc.save(`Risiti-${sale.code}.pdf`)
}

export interface ReportRow {
  tarehe: string
  miamala: number
  mauzo: number
  gharama: number
  faida: number
  deni: number
}

export async function downloadReportPdf(
  title: string,
  rangeLabel: string,
  rows: ReportRow[],
  totals: { sales: number; cost?: number; profit?: number; debt: number },
  storeName: string,
  options: { includeCost: boolean; includeProfit: boolean; movements: StockMovement[] },
) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(19)
  doc.text(storeName, 18, 20)
  doc.setFontSize(14)
  doc.text(title, 18, 30)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.text(rangeLabel, 18, 37)
  doc.text(`Imetolewa: ${formatDate(new Date())}`, 192, 37, { align: 'right' })
  doc.setDrawColor(190, 205, 199)
  doc.line(18, 42, 192, 42)
  const drawReportHeader = (y: number) => {
    doc.setFont('helvetica', 'bold')
    doc.text('TAREHE', 18, y)
    doc.text('MIAMALA', 72, y)
    doc.text('MAUZO', 112, y, { align: 'right' })
    if (options.includeCost) doc.text('GHARAMA', options.includeProfit ? 152 : 190, y, { align: 'right' })
    if (options.includeProfit) doc.text('FAIDA', 190, y, { align: 'right' })
    doc.setFont('helvetica', 'normal')
  }
  drawReportHeader(50)
  let y = 58
  for (const row of rows) {
    if (y > 275) { doc.addPage(); y = 20; drawReportHeader(y); y += 8 }
    doc.text(row.tarehe, 18, y)
    doc.text(String(row.miamala), 72, y)
    doc.text(formatMoney(row.mauzo), 112, y, { align: 'right' })
    if (options.includeCost) doc.text(formatMoney(row.gharama), options.includeProfit ? 152 : 190, y, { align: 'right' })
    if (options.includeProfit) doc.text(formatMoney(row.faida), 190, y, { align: 'right' })
    y += 8
  }
  if (y > 265) { doc.addPage(); y = 20 }
  y += 4
  doc.line(18, y, 192, y)
  y += 9
  doc.setFont('helvetica', 'bold')
  doc.text('JUMLA', 18, y)
  doc.text(formatMoney(totals.sales), 109, y, { align: 'right' })
  if (options.includeCost && totals.cost !== undefined) doc.text(formatMoney(totals.cost), options.includeProfit ? 152 : 190, y, { align: 'right' })
  if (options.includeProfit && totals.profit !== undefined) doc.text(formatMoney(totals.profit), 190, y, { align: 'right' })
  y += 9
  doc.setFont('helvetica', 'normal')
  doc.text(`Deni lililobaki kwenye mauzo ya ripoti: ${formatMoney(totals.debt)}`, 18, y)
  if (options.movements.length) {
    y += 12
    if (y > 270) { doc.addPage(); y = 20 }
    const drawMovementHeader = (headerY: number) => {
      doc.setFont('helvetica', 'bold')
      doc.text(`MABADILIKO YA STOO (${options.movements.length})`, 18, headerY)
      doc.setFont('helvetica', 'normal')
      doc.text('TAREHE', 18, headerY + 8)
      doc.text('BIDHAA', 53, headerY + 8)
      doc.text('AINA', 119, headerY + 8)
      doc.text('KIASI', 151, headerY + 8, { align: 'right' })
      doc.text('MAELEZO', 190, headerY + 8, { align: 'right' })
    }
    drawMovementHeader(y)
    y += 16
    for (const movement of options.movements) {
      if (y > 280) { doc.addPage(); y = 20; drawMovementHeader(y); y += 16 }
      doc.text(formatDate(movement.occurredAt), 18, y)
      doc.text(movement.productName.slice(0, 22), 53, y)
      doc.text(movement.type, 119, y)
      doc.text(`${movement.quantityChange > 0 ? '+' : ''}${movement.quantityChange}`, 151, y, { align: 'right' })
      doc.text(movement.note.slice(0, 27), 190, y, { align: 'right' })
      y += 7
    }
  }
  doc.save(`Ripoti-${title.replace(/\s+/g, '-')}.pdf`)
}

export async function downloadSalesWorkbook(
  sales: Sale[],
  productRows: Array<Record<string, string | number>>,
  movementRows: Array<Record<string, string | number>>,
  filename: string,
  options: { includeCost: boolean; includeProfit: boolean },
) {
  const XLSX = await import('xlsx')
  const saleRows = sales.map((sale) => {
    const row: Record<string, string | number> = {
      Namba: sale.code, Tarehe: formatDate(sale.soldAt), Muda: formatTime(sale.soldAt), Mteja: sale.customerName,
      Malipo: sale.paymentType === 'cash' ? 'Taslimu' : 'Deni', Mauzo: sale.total, Imelipwa: sale.paidAmount,
      Deni: sale.total - sale.paidAmount,
    }
    if (options.includeCost) row.Gharama = sale.lines.reduce((sum, line) => sum + line.costAtSale * line.quantity, 0)
    if (options.includeProfit) row.Faida = sale.lines.reduce((sum, line) => sum + (line.unitPrice - line.costAtSale) * line.quantity, 0)
    return row
  })
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(saleRows), 'Mauzo')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(productRows), 'Stoo')
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(movementRows), 'Mabadiliko ya stoo')
  XLSX.writeFile(workbook, filename)
}
