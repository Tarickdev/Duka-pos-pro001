export type UserRole = 'owner' | 'cashier'
export type PaymentType = 'cash' | 'credit'
export type SaleStatus = 'paid' | 'partial' | 'credit'
export type MovementType = 'sale' | 'restock' | 'adjustment'

export interface Product {
  id: string
  name: string
  category: string
  unit: string
  price: number
  cost: number
  stock: number
  minStock: number
  expiryDate?: string
  barcode?: string
  icon: string
  tone: string
}

export interface Customer {
  id: string
  name: string
  phone: string
  balance: number
  totalSpent: number
  joinedAt: string
}

export interface SaleLine {
  id: string
  productId: string
  productName: string
  quantity: number
  unitPrice: number
  listPrice: number
  costAtSale: number
  negotiated: boolean
}

export interface Sale {
  id: string
  code: string
  soldAt: string
  customerId?: string
  customerName: string
  lines: SaleLine[]
  total: number
  paidAmount: number
  paymentType: PaymentType
  status: SaleStatus
}

export interface StockMovement {
  id: string
  productId: string
  productName: string
  type: MovementType
  quantityChange: number
  occurredAt: string
  note: string
}

export interface DebtPayment {
  id: string
  customerId: string
  amount: number
  paidAt: string
  method: 'cash' | 'mobile money'
  note?: string
}

export interface CashierPermissions {
  stockEditing: boolean
  viewWholesaleCost: boolean
  viewProfit: boolean
  deleteTransactions: boolean
}

export interface AppData {
  storeName: string
  ownerName: string
  ownerPhone: string
  ownerEmail: string
  role: UserRole
  permissions: CashierPermissions
  products: Product[]
  customers: Customer[]
  sales: Sale[]
  stockMovements: StockMovement[]
  debtPayments: DebtPayment[]
}

export type ConnectionState = 'checking' | 'connected' | 'offline' | 'not-configured'
