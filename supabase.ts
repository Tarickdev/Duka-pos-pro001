import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { CashierPermissions, Customer, DebtPayment, Product, Sale, SaleLine, StockMovement } from './model'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
export const supabaseConfigured = Boolean(url && anonKey)

export const supabase: SupabaseClient | null = supabaseConfigured
  ? createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null

export interface SupabaseSnapshot {
  products: Product[]
  customers: Customer[]
  sales: Sale[]
  stockMovements: StockMovement[]
  debtPayments: DebtPayment[]
  permissions?: CashierPermissions
}

type Row = Record<string, unknown>
const str = (row: Row, key: string, fallback = '') => typeof row[key] === 'string' ? row[key] as string : fallback
const num = (row: Row, key: string, fallback = 0) => typeof row[key] === 'number' ? row[key] as number : Number(row[key] ?? fallback)

type TableName = 'products' | 'customers' | 'transactions' | 'transaction_items' | 'stock_movements' | 'debt_payments' | 'cashier_permissions'
async function fetchAllRows(table: TableName): Promise<Row[]> {
  if (!supabase) return []
  const pageSize = 1000
  const rows: Row[] = []
  let from = 0
  while (true) {
    const { data, error, count } = await supabase.from(table).select('*', { count: 'exact' }).range(from, from + pageSize - 1)
    if (error) throw error
    const page = (data ?? []) as unknown as Row[]
    rows.push(...page)
    from += page.length
    if (!page.length || (count !== null && count !== undefined && from >= count) || page.length < pageSize) break
  }
  return rows
}

export async function loadSupabaseSnapshot(): Promise<SupabaseSnapshot | null> {
  if (!supabase) return null
  const [productRows, customerRows, txRows, lineRows, moveRows, paymentRows, permissionRows] = await Promise.all([
    fetchAllRows('products'), fetchAllRows('customers'), fetchAllRows('transactions'), fetchAllRows('transaction_items'),
    fetchAllRows('stock_movements'), fetchAllRows('debt_payments'), fetchAllRows('cashier_permissions'),
  ])
  const permissionRow = permissionRows.find((row) => str(row, 'id') === 'store')
  const productNames = new Map(productRows.map((row) => [str(row, 'id'), str(row, 'name')]))
  const mappedProducts: Product[] = productRows.map((row) => ({
    id: str(row, 'id'), name: str(row, 'name'), category: str(row, 'category', 'Nyingine'), unit: str(row, 'unit', 'kipande'),
    price: num(row, 'price'), cost: num(row, 'cost_price'), stock: num(row, 'stock'), minStock: num(row, 'min_stock'),
    expiryDate: str(row, 'expiry_date') || undefined, barcode: str(row, 'barcode') || undefined,
    icon: str(row, 'icon', '📦'), tone: str(row, 'tone', 'mint'),
  }))
  const mappedCustomers: Customer[] = customerRows.map((row) => ({
    id: str(row, 'id'), name: str(row, 'name'), phone: str(row, 'phone'), balance: num(row, 'balance'),
    totalSpent: num(row, 'total_spent'), joinedAt: str(row, 'created_at', new Date().toISOString()),
  }))
  const mappedSales: Sale[] = txRows.map((row) => {
    const id = str(row, 'id')
    const saleLines: SaleLine[] = lineRows.filter((line) => str(line, 'transaction_id') === id).map((line) => ({
      id: str(line, 'id'), productId: str(line, 'product_id'), productName: str(line, 'product_name', productNames.get(str(line, 'product_id')) ?? 'Bidhaa'),
      quantity: num(line, 'quantity'), unitPrice: num(line, 'unit_price'), listPrice: num(line, 'list_price', num(line, 'unit_price')),
      costAtSale: num(line, 'cost_at_sale'), negotiated: Boolean(line.negotiated),
    }))
    const paid = num(row, 'paid_amount')
    const total = num(row, 'total')
    return {
      id, code: str(row, 'code', id.slice(0, 8)), soldAt: str(row, 'sold_at', new Date().toISOString()),
      customerId: str(row, 'customer_id') || undefined, customerName: str(row, 'customer_name', 'Mteja wa dukani'), lines: saleLines,
      total, paidAmount: paid, paymentType: str(row, 'payment_type', paid < total ? 'credit' : 'cash') as Sale['paymentType'],
      status: str(row, 'status', paid >= total ? 'paid' : paid > 0 ? 'partial' : 'credit') as Sale['status'],
    }
  })
  const mappedMovements: StockMovement[] = moveRows.map((row) => ({
    id: str(row, 'id'), productId: str(row, 'product_id'), productName: str(row, 'product_name', productNames.get(str(row, 'product_id')) ?? 'Bidhaa'),
    type: str(row, 'movement_type', 'adjustment') as StockMovement['type'], quantityChange: num(row, 'quantity_change'),
    occurredAt: str(row, 'occurred_at', new Date().toISOString()), note: str(row, 'note'),
  }))
  const mappedPayments: DebtPayment[] = paymentRows.map((row) => ({
    id: str(row, 'id'), customerId: str(row, 'customer_id'), amount: num(row, 'amount'), paidAt: str(row, 'paid_at'),
    method: str(row, 'method', 'cash') as DebtPayment['method'], note: str(row, 'note') || undefined,
  }))
  const mappedPermissions = permissionRow ? {
    stockEditing: Boolean(permissionRow.stockEditing), viewWholesaleCost: Boolean(permissionRow.viewWholesaleCost),
    viewProfit: Boolean(permissionRow.viewProfit), deleteTransactions: Boolean(permissionRow.deleteTransactions),
  } : undefined
  return { products: mappedProducts, customers: mappedCustomers, sales: mappedSales, stockMovements: mappedMovements, debtPayments: mappedPayments, permissions: mappedPermissions }
}

const productRows = (products: Product[]) => products.map((product) => ({
  id: product.id, name: product.name, category: product.category, unit: product.unit, price: product.price, cost_price: product.cost,
  stock: product.stock, min_stock: product.minStock, expiry_date: product.expiryDate ?? null, barcode: product.barcode ?? null,
  icon: product.icon, tone: product.tone,
}))

export async function persistSaleToSupabase(sale: Sale, products: Product[], customer?: Customer, movements: StockMovement[] = []) {
  if (!supabase) return
  const tx = await supabase.from('transactions').upsert({
    id: sale.id, code: sale.code, sold_at: sale.soldAt, customer_id: sale.customerId ?? null, customer_name: sale.customerName,
    total: sale.total, paid_amount: sale.paidAmount, payment_type: sale.paymentType, status: sale.status,
  })
  if (tx.error) throw tx.error
  const items = await supabase.from('transaction_items').upsert(sale.lines.map((line) => ({
    id: line.id, transaction_id: sale.id, product_id: line.productId, product_name: line.productName,
    quantity: line.quantity, unit_price: line.unitPrice, list_price: line.listPrice, cost_at_sale: line.costAtSale, negotiated: line.negotiated,
  })))
  if (items.error) throw items.error
  if (products.length) {
    const productWrite = await supabase.from('products').upsert(productRows(products))
    if (productWrite.error) throw productWrite.error
  }
  if (customer) {
    const customerWrite = await supabase.from('customers').upsert({
      id: customer.id, name: customer.name, phone: customer.phone, balance: customer.balance, total_spent: customer.totalSpent,
    })
    if (customerWrite.error) throw customerWrite.error
  }
  if (movements.length) {
    const movementWrite = await supabase.from('stock_movements').upsert(movements.map((movement) => ({
      id: movement.id, product_id: movement.productId, product_name: movement.productName, movement_type: movement.type,
      quantity_change: movement.quantityChange, occurred_at: movement.occurredAt, note: movement.note,
    })))
    if (movementWrite.error) throw movementWrite.error
  }
}

export async function persistProductsToSupabase(products: Product[]) {
  if (!supabase) return
  const result = await supabase.from('products').upsert(productRows(products))
  if (result.error) throw result.error
}

export async function persistStockMovementsToSupabase(movements: StockMovement[]) {
  if (!supabase || !movements.length) return
  const result = await supabase.from('stock_movements').upsert(movements.map((movement) => ({
    id: movement.id, product_id: movement.productId, product_name: movement.productName, movement_type: movement.type,
    quantity_change: movement.quantityChange, occurred_at: movement.occurredAt, note: movement.note,
  })))
  if (result.error) throw result.error
}

export async function persistCustomerToSupabase(customer: Customer) {
  if (!supabase) return
  const result = await supabase.from('customers').upsert({ id: customer.id, name: customer.name, phone: customer.phone, balance: customer.balance, total_spent: customer.totalSpent })
  if (result.error) throw result.error
}

export async function persistDebtPaymentToSupabase(payment: DebtPayment, customer: Customer) {
  if (!supabase) return
  const [customerResult, paymentResult] = await Promise.all([
    supabase.from('customers').upsert({ id: customer.id, name: customer.name, phone: customer.phone, balance: customer.balance, total_spent: customer.totalSpent }),
    supabase.from('debt_payments').upsert({ id: payment.id, customer_id: payment.customerId, amount: payment.amount, paid_at: payment.paidAt, method: payment.method, note: payment.note ?? null }),
  ])
  if (customerResult.error) throw customerResult.error
  if (paymentResult.error) throw paymentResult.error
}

export async function persistCashierPermissionsToSupabase(permissions: CashierPermissions) {
  if (!supabase) return
  const result = await supabase.from('cashier_permissions').upsert({
    id: 'store', stockEditing: permissions.stockEditing, viewWholesaleCost: permissions.viewWholesaleCost,
    viewProfit: permissions.viewProfit, deleteTransactions: permissions.deleteTransactions,
  })
  if (result.error) throw result.error
}

export async function deleteSaleFromSupabase(saleId: string) {
  if (!supabase) return
  const result = await supabase.from('transactions').delete().eq('id', saleId)
  if (result.error) throw result.error
}
