import { create } from 'zustand'
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware'
import type { AppData, CashierPermissions, ConnectionState, Customer, DebtPayment, Product, Sale, StockMovement } from './model'
import { createSeedData } from './seed'
import { deleteSaleFromSupabase, loadSupabaseSnapshot, persistCashierPermissionsToSupabase, persistCustomerToSupabase, persistDebtPaymentToSupabase, persistProductsToSupabase, persistSaleToSupabase, persistStockMovementsToSupabase, supabaseConfigured } from './supabase'

interface PendingSync {
  products: Product[]
  customers: Customer[]
  sales: Sale[]
  stockMovements: StockMovement[]
  debtPayments: DebtPayment[]
  deletedSaleIds: string[]
  permissions?: CashierPermissions
}

interface AppState extends AppData {
  pendingSync: PendingSync
  connectionStatus: ConnectionState
  connectionMessage: string
  hydrated: boolean
  setRole: (role: AppData['role']) => void
  setPermission: (key: keyof CashierPermissions, value: boolean) => void
  updateStoreProfile: (storeName: string, ownerName: string, ownerPhone: string, ownerEmail: string) => void
  setConnection: (status: ConnectionState, message?: string) => void
  setHydrated: (value: boolean) => void
  importSnapshot: (snapshot: { products: Product[]; customers: Customer[]; sales: Sale[]; stockMovements: StockMovement[]; debtPayments: DebtPayment[]; permissions?: CashierPermissions }) => void
  saveProduct: (product: Product) => void
  adjustStock: (productId: string, quantityChange: number, note: string, type?: StockMovement['type']) => void
  recordSale: (sale: Sale) => boolean
  recordDebtPayment: (payment: DebtPayment) => void
  deleteSale: (saleId: string) => boolean
  addCustomer: (customer: Customer) => void
}

const emptyPendingSync = (): PendingSync => ({ products: [], customers: [], sales: [], stockMovements: [], debtPayments: [], deletedSaleIds: [] })
const mergeById = <T extends { id: string }>(current: T[], updated: T[]) => {
  const merged = new Map(current.map((item) => [item.id, item]))
  updated.forEach((item) => merged.set(item.id, item))
  return [...merged.values()]
}
const removeSynced = <T extends { id: string }>(current: T[], synced: T[]) => {
  const sent = new Map(synced.map((item) => [item.id, JSON.stringify(item)]))
  return current.filter((item) => sent.get(item.id) !== JSON.stringify(item))
}
const hasPendingWork = (pending: PendingSync) => Boolean(
  pending.products.length || pending.customers.length || pending.sales.length || pending.stockMovements.length ||
  pending.debtPayments.length || pending.deletedSaleIds.length || pending.permissions,
)

const memoryValues = new Map<string, string>()
const memoryStorage: StateStorage = {
  getItem: (name) => memoryValues.get(name) ?? null,
  setItem: (name, value) => { memoryValues.set(name, value) },
  removeItem: (name) => { memoryValues.delete(name) },
}
const storage = createJSONStorage(() => {
  try {
    const browserStorage = window.localStorage
    browserStorage.getItem('__duka_storage_probe__')
    return browserStorage
  } catch {
    return memoryStorage
  }
})
const seed = createSeedData()

export const useAppStore = create<AppState>()(persist((set, get) => ({
  ...seed,
  pendingSync: emptyPendingSync(),
  connectionStatus: 'checking', connectionMessage: 'Inaanza duka lako…', hydrated: false,
  setRole: (role) => set({ role }),
  setPermission: (key, value) => {
    set((state) => {
      const permissions = { ...state.permissions, [key]: value }
      return { permissions, pendingSync: { ...state.pendingSync, permissions } }
    })
    syncQueuedChanges()
  },
  updateStoreProfile: (storeName, ownerName, ownerPhone, ownerEmail) => set({ storeName, ownerName, ownerPhone, ownerEmail }),
  setConnection: (connectionStatus, connectionMessage = '') => set({ connectionStatus, connectionMessage }),
  setHydrated: (hydrated) => set({ hydrated }),
  importSnapshot: (snapshot) => set((state) => ({
    products: snapshot.products,
    customers: snapshot.customers,
    sales: snapshot.sales,
    stockMovements: snapshot.stockMovements,
    debtPayments: snapshot.debtPayments,
    permissions: snapshot.permissions ?? state.permissions,
  })),
  saveProduct: (product) => {
    const state = get()
    const previous = state.products.find((item) => item.id === product.id)
    const products = previous
      ? state.products.map((item) => item.id === product.id ? product : item)
      : [product, ...state.products]
    const stockDelta = product.stock - (previous?.stock ?? 0)
    const movement: StockMovement | undefined = stockDelta !== 0 ? {
      id: crypto.randomUUID(), productId: product.id, productName: product.name,
      type: previous ? 'adjustment' : 'restock', quantityChange: stockDelta, occurredAt: new Date().toISOString(),
      note: previous ? 'Marekebisho ya kiasi kupitia fomu ya bidhaa' : 'Kiasi cha mwanzo cha bidhaa',
    } : undefined
    const stockMovements = movement ? [movement, ...state.stockMovements] : state.stockMovements
    set({
      products, stockMovements,
      pendingSync: {
        ...state.pendingSync,
        products: mergeById(state.pendingSync.products, [product]),
        stockMovements: movement ? mergeById(state.pendingSync.stockMovements, [movement]) : state.pendingSync.stockMovements,
      },
    })
    syncQueuedChanges()
  },
  adjustStock: (productId, quantityChange, note, type = quantityChange >= 0 ? 'restock' : 'adjustment') => {
    const state = get()
    const product = state.products.find((item) => item.id === productId)
    if (!product || quantityChange === 0) return
    const updatedProduct = { ...product, stock: Math.max(0, product.stock + quantityChange) }
    const actualChange = updatedProduct.stock - product.stock
    if (actualChange === 0) return
    const products = state.products.map((item) => item.id === productId ? updatedProduct : item)
    const movement: StockMovement = { id: crypto.randomUUID(), productId, productName: product.name, type, quantityChange: actualChange, occurredAt: new Date().toISOString(), note }
    set({
      products, stockMovements: [movement, ...state.stockMovements],
      pendingSync: {
        ...state.pendingSync,
        products: mergeById(state.pendingSync.products, [updatedProduct]),
        stockMovements: mergeById(state.pendingSync.stockMovements, [movement]),
      },
    })
    syncQueuedChanges()
  },
  recordSale: (sale) => {
    const state = get()
    if (!sale.lines.length || !Number.isFinite(sale.total) || sale.total < 0 || sale.paidAmount < 0 || sale.paidAmount > sale.total) return false
    const soldByProduct = new Map<string, number>()
    for (const line of sale.lines) {
      if (!Number.isInteger(line.quantity) || line.quantity < 1 || !Number.isFinite(line.unitPrice) || line.unitPrice < 0) return false
      soldByProduct.set(line.productId, (soldByProduct.get(line.productId) ?? 0) + line.quantity)
    }
    for (const [productId, quantity] of soldByProduct) {
      const product = state.products.find((item) => item.id === productId)
      if (!product || product.stock < quantity) return false
    }
    if (sale.customerId && !state.customers.some((customer) => customer.id === sale.customerId)) return false

    const products = state.products.map((product) => {
      const sold = soldByProduct.get(product.id) ?? 0
      return sold ? { ...product, stock: product.stock - sold } : product
    })
    const movements = sale.lines.map((line): StockMovement => ({ id: crypto.randomUUID(), productId: line.productId, productName: line.productName, type: 'sale', quantityChange: -line.quantity, occurredAt: sale.soldAt, note: sale.code }))
    let savedCustomer: Customer | undefined
    const customers = sale.customerId ? state.customers.map((customer) => {
      if (customer.id !== sale.customerId) return customer
      savedCustomer = { ...customer, totalSpent: customer.totalSpent + sale.total, balance: customer.balance + Math.max(0, sale.total - sale.paidAmount) }
      return savedCustomer
    }) : state.customers
    const changedProducts = products.filter((product) => soldByProduct.has(product.id))
    set({
      sales: [sale, ...state.sales], products, customers, stockMovements: [...movements, ...state.stockMovements],
      pendingSync: {
        ...state.pendingSync,
        products: mergeById(state.pendingSync.products, changedProducts),
        customers: savedCustomer ? mergeById(state.pendingSync.customers, [savedCustomer]) : state.pendingSync.customers,
        sales: mergeById(state.pendingSync.sales, [sale]),
        stockMovements: mergeById(state.pendingSync.stockMovements, movements),
      },
    })
    syncQueuedChanges()
    return true
  },
  recordDebtPayment: (payment) => {
    const state = get()
    let savedCustomer: Customer | undefined
    const customers = state.customers.map((customer) => {
      if (customer.id !== payment.customerId) return customer
      savedCustomer = { ...customer, balance: Math.max(0, customer.balance - payment.amount) }
      return savedCustomer
    })
    if (!savedCustomer || !Number.isFinite(payment.amount) || payment.amount <= 0) return
    set({
      customers, debtPayments: [payment, ...state.debtPayments],
      pendingSync: {
        ...state.pendingSync,
        customers: mergeById(state.pendingSync.customers, [savedCustomer]),
        debtPayments: mergeById(state.pendingSync.debtPayments, [payment]),
      },
    })
    syncQueuedChanges()
  },
  deleteSale: (saleId) => {
    const state = get()
    const sale = state.sales.find((item) => item.id === saleId)
    if (!sale) return false
    const quantities = new Map<string, { productName: string; quantity: number }>()
    for (const line of sale.lines) {
      const previous = quantities.get(line.productId)
      quantities.set(line.productId, { productName: line.productName, quantity: (previous?.quantity ?? 0) + line.quantity })
    }
    const products = state.products.map((product) => {
      const restored = quantities.get(product.id)?.quantity ?? 0
      return restored ? { ...product, stock: product.stock + restored } : product
    })
    const reversalMovements = [...quantities.entries()].map(([productId, value]): StockMovement => ({
      id: crypto.randomUUID(), productId, productName: value.productName, type: 'restock', quantityChange: value.quantity,
      occurredAt: new Date().toISOString(), note: `Rejesho baada ya kufuta ${sale.code}`,
    }))
    let savedCustomer: Customer | undefined
    const customers = sale.customerId ? state.customers.map((customer) => {
      if (customer.id !== sale.customerId) return customer
      savedCustomer = {
        ...customer,
        totalSpent: Math.max(0, customer.totalSpent - sale.total),
        balance: Math.max(0, customer.balance - Math.max(0, sale.total - sale.paidAmount)),
      }
      return savedCustomer
    }) : state.customers
    const changedProductIds = new Set(quantities.keys())
    const changedProducts = products.filter((product) => changedProductIds.has(product.id))
    set({
      sales: state.sales.filter((item) => item.id !== saleId), products, customers,
      stockMovements: [...reversalMovements, ...state.stockMovements],
      pendingSync: {
        ...state.pendingSync,
        products: mergeById(state.pendingSync.products, changedProducts),
        customers: savedCustomer ? mergeById(state.pendingSync.customers, [savedCustomer]) : state.pendingSync.customers,
        sales: state.pendingSync.sales.filter((item) => item.id !== saleId),
        stockMovements: mergeById(state.pendingSync.stockMovements, reversalMovements),
        deletedSaleIds: [...new Set([...state.pendingSync.deletedSaleIds, saleId])],
      },
    })
    syncQueuedChanges()
    return true
  },
  addCustomer: (customer) => {
    const state = get()
    set({
      customers: [customer, ...state.customers],
      pendingSync: { ...state.pendingSync, customers: mergeById(state.pendingSync.customers, [customer]) },
    })
    syncQueuedChanges()
  },
}), {
  name: 'duka-pos-pro-v1', storage,
  partialize: (state) => ({
    storeName: state.storeName, ownerName: state.ownerName, ownerPhone: state.ownerPhone, ownerEmail: state.ownerEmail,
    role: state.role, permissions: state.permissions, products: state.products, customers: state.customers,
    sales: state.sales, stockMovements: state.stockMovements, debtPayments: state.debtPayments, pendingSync: state.pendingSync,
  }),
  merge: (persisted, current) => {
    const saved = persisted as Partial<AppState>
    return {
      ...current, ...saved,
      pendingSync: { ...emptyPendingSync(), ...(saved.pendingSync ?? {}) },
      connectionStatus: current.connectionStatus, connectionMessage: current.connectionMessage, hydrated: current.hydrated,
    }
  },
  onRehydrateStorage: () => (state) => { state?.setHydrated(true) },
}))

let syncInFlight: Promise<void> | undefined
export async function syncPendingChanges(): Promise<void> {
  if (!supabaseConfigured) return
  if (syncInFlight) {
    await syncInFlight
    return syncPendingChanges()
  }
  const captured = structuredClone(useAppStore.getState().pendingSync)
  if (!hasPendingWork(captured)) return

  const batch = (async () => {
    if (captured.products.length) await persistProductsToSupabase(captured.products)
    if (captured.customers.length) {
      for (const customer of captured.customers) await persistCustomerToSupabase(customer)
    }
    if (captured.deletedSaleIds.length) {
      for (const saleId of captured.deletedSaleIds) await deleteSaleFromSupabase(saleId)
    }
    if (captured.sales.length) {
      for (const sale of captured.sales) await persistSaleToSupabase(sale, [])
    }
    if (captured.debtPayments.length) {
      for (const payment of captured.debtPayments) {
        const customer = useAppStore.getState().customers.find((item) => item.id === payment.customerId)
        if (!customer) throw new Error(`Missing customer ${payment.customerId} for a pending debt payment.`)
        await persistDebtPaymentToSupabase(payment, customer)
      }
    }
    if (captured.stockMovements.length) await persistStockMovementsToSupabase(captured.stockMovements)
    if (captured.permissions) await persistCashierPermissionsToSupabase(captured.permissions)
    useAppStore.setState((state) => ({
      pendingSync: {
        products: removeSynced(state.pendingSync.products, captured.products),
        customers: removeSynced(state.pendingSync.customers, captured.customers),
        sales: removeSynced(state.pendingSync.sales, captured.sales),
        stockMovements: removeSynced(state.pendingSync.stockMovements, captured.stockMovements),
        debtPayments: removeSynced(state.pendingSync.debtPayments, captured.debtPayments),
        deletedSaleIds: state.pendingSync.deletedSaleIds.filter((id) => !captured.deletedSaleIds.includes(id)),
        permissions: JSON.stringify(state.pendingSync.permissions) === JSON.stringify(captured.permissions) ? undefined : state.pendingSync.permissions,
      },
    }))
  })()
  syncInFlight = batch
  try {
    await batch
  } finally {
    if (syncInFlight === batch) syncInFlight = undefined
  }
  if (hasPendingWork(useAppStore.getState().pendingSync)) return syncPendingChanges()
}

function syncQueuedChanges() {
  if (!supabaseConfigured) return
  void syncPendingChanges().then(() => {
    useAppStore.getState().setConnection('connected', 'Mabadiliko yamesawazishwa.')
  }).catch((error: unknown) => {
    useAppStore.getState().setConnection('offline', 'Mabadiliko yamehifadhiwa kwenye kifaa hiki; usawazishaji haupatikani.')
    console.info('Pending changes remain saved locally and will retry on reconnect.', error)
  })
}

export async function refreshFromSupabase() {
  if (!supabaseConfigured) {
    useAppStore.getState().setConnection('not-configured', 'Demo ya ndani • weka Supabase ili kusawazisha vifaa.')
    return
  }
  useAppStore.getState().setConnection('checking', 'Inaangalia muunganisho wa Supabase…')
  try {
    await syncPendingChanges()
    let snapshot = await loadSupabaseSnapshot()
    if (!snapshot) throw new Error('Supabase is configured but returned no snapshot.')
    if (hasPendingWork(useAppStore.getState().pendingSync)) {
      await syncPendingChanges()
      snapshot = await loadSupabaseSnapshot()
      if (!snapshot) throw new Error('Supabase is configured but returned no snapshot after sync.')
    }
    useAppStore.getState().importSnapshot(snapshot)
    useAppStore.getState().setConnection('connected', 'Supabase imeunganishwa.')
  } catch (error) {
    useAppStore.getState().setConnection('offline', 'Hali ya ndani • angalia Supabase Auth na RLS.')
    console.info('Supabase is unavailable; local data and queued changes remain active.', error)
  }
}
