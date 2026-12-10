import type { AppData, Customer, Product, Sale, StockMovement, DebtPayment } from './model'

const todayAt = (hours: number, daysAgo = 0) => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  date.setHours(hours, 10, 0, 0)
  return date.toISOString()
}

export const seedProducts: Product[] = [
  { id: 'p-rice', name: 'Mchele wa Mbeya', category: 'Vyakula', unit: 'kg', price: 3200, cost: 2500, stock: 48, minStock: 12, barcode: '62010001001', icon: '🌾', tone: 'sand' },
  { id: 'p-oil', name: 'Mafuta ya Alizeti', category: 'Vyakula', unit: 'L', price: 7800, cost: 6300, stock: 7, minStock: 10, expiryDate: '2027-02-18', barcode: '62010001002', icon: '🫒', tone: 'amber' },
  { id: 'p-sugar', name: 'Sukari Kilombero', category: 'Vyakula', unit: 'kg', price: 3000, cost: 2350, stock: 31, minStock: 10, barcode: '62010001003', icon: '🍚', tone: 'rose' },
  { id: 'p-soda', name: 'Soda ya Tangawizi', category: 'Vinywaji', unit: 'chupa', price: 1500, cost: 900, stock: 5, minStock: 12, expiryDate: '2026-12-30', barcode: '62010001004', icon: '🥤', tone: 'purple' },
  { id: 'p-water', name: 'Maji Safi 1.5L', category: 'Vinywaji', unit: 'chupa', price: 1200, cost: 650, stock: 42, minStock: 12, barcode: '62010001005', icon: '💧', tone: 'blue' },
  { id: 'p-soap', name: 'Sabuni ya Unga', category: 'Usafi', unit: 'pakiti', price: 4500, cost: 3400, stock: 18, minStock: 6, barcode: '62010001006', icon: '🧼', tone: 'cyan' },
  { id: 'p-flour', name: 'Unga wa Sembe', category: 'Vyakula', unit: 'kg', price: 2200, cost: 1650, stock: 23, minStock: 8, barcode: '62010001007', icon: '🌽', tone: 'yellow' },
  { id: 'p-eggs', name: 'Mayai ya Kienyeji', category: 'Vyakula', unit: 'tray', price: 12000, cost: 9700, stock: 4, minStock: 5, expiryDate: '2026-12-22', barcode: '62010001008', icon: '🥚', tone: 'cream' },
  { id: 'p-bread', name: 'Mkate wa Asubuhi', category: 'Vyakula', unit: 'mkate', price: 2500, cost: 1750, stock: 14, minStock: 5, expiryDate: '2026-12-14', barcode: '62010001009', icon: '🍞', tone: 'orange' },
  { id: 'p-coffee', name: 'Kahawa ya Chungu', category: 'Vinywaji', unit: 'pakiti', price: 6000, cost: 4400, stock: 10, minStock: 4, barcode: '62010001010', icon: '☕', tone: 'brown' },
  { id: 'p-battery', name: 'Betri AA (jozi)', category: 'Nyumbani', unit: 'jozi', price: 2800, cost: 1800, stock: 26, minStock: 8, barcode: '62010001011', icon: '🔋', tone: 'lime' },
  { id: 'p-toothpaste', name: 'Dawa ya Meno', category: 'Usafi', unit: 'tube', price: 3500, cost: 2600, stock: 3, minStock: 6, barcode: '62010001012', icon: '🪥', tone: 'mint' },
]

export const seedCustomers: Customer[] = [
  { id: 'c-amina', name: 'Amina Juma', phone: '+255712345678', balance: 18500, totalSpent: 246000, joinedAt: todayAt(9, 82) },
  { id: 'c-john', name: 'John Mwakalinga', phone: '+255754321987', balance: 0, totalSpent: 182500, joinedAt: todayAt(9, 61) },
  { id: 'c-neema', name: 'Neema Peter', phone: '+255687654321', balance: 7800, totalSpent: 97400, joinedAt: todayAt(9, 44) },
  { id: 'c-hassan', name: 'Hassan Ally', phone: '+255713579246', balance: 0, totalSpent: 328000, joinedAt: todayAt(9, 28) },
]

const demoSale = (id: string, code: string, daysAgo: number, hour: number, name: string, price: number, cost: number, quantity: number, customerName = 'Mteja wa dukani'): Sale => ({
  id, code, soldAt: todayAt(hour, daysAgo), customerName,
  lines: [{ id: `${id}-1`, productId: 'p-water', productName: name, quantity, unitPrice: price, listPrice: price, costAtSale: cost, negotiated: false }],
  total: price * quantity, paidAmount: price * quantity, paymentType: 'cash', status: 'paid',
})

export const seedSales: Sale[] = [
  demoSale('s-01', 'DUK-2601', 0, 14, 'Maji Safi 1.5L', 1200, 650, 2),
  demoSale('s-02', 'DUK-2602', 0, 13, 'Mchele wa Mbeya', 3200, 2500, 3, 'John Mwakalinga'),
  demoSale('s-03', 'DUK-2597', 0, 11, 'Sukari Kilombero', 3000, 2350, 2),
  demoSale('s-04', 'DUK-2594', 0, 9, 'Sabuni ya Unga', 4500, 3400, 1, 'Amina Juma'),
  demoSale('s-05', 'DUK-2582', 1, 16, 'Mafuta ya Alizeti', 7800, 6300, 1),
  demoSale('s-06', 'DUK-2573', 1, 12, 'Unga wa Sembe', 2200, 1650, 4),
  demoSale('s-07', 'DUK-2556', 2, 10, 'Soda ya Tangawizi', 1500, 900, 3, 'Neema Peter'),
  demoSale('s-08', 'DUK-2542', 4, 15, 'Mayai ya Kienyeji', 12000, 9700, 1),
  demoSale('s-09', 'DUK-2520', 8, 11, 'Mkate wa Asubuhi', 2500, 1750, 2),
  demoSale('s-10', 'DUK-2494', 17, 12, 'Kahawa ya Chungu', 6000, 4400, 1),
].sort((a, b) => b.soldAt.localeCompare(a.soldAt))

export const seedMovements: StockMovement[] = [
  { id: 'm-1', productId: 'p-oil', productName: 'Mafuta ya Alizeti', type: 'sale', quantityChange: -1, occurredAt: todayAt(13), note: 'DUK-2600' },
  { id: 'm-2', productId: 'p-eggs', productName: 'Mayai ya Kienyeji', type: 'restock', quantityChange: 12, occurredAt: todayAt(10, 1), note: 'Mauzo ya jumla' },
  { id: 'm-3', productId: 'p-soda', productName: 'Soda ya Tangawizi', type: 'sale', quantityChange: -3, occurredAt: todayAt(16, 1), note: 'DUK-2589' },
  { id: 'm-4', productId: 'p-water', productName: 'Maji Safi 1.5L', type: 'restock', quantityChange: 24, occurredAt: todayAt(9, 2), note: 'Mizigo imepokelewa' },
]

export const seedPayments: DebtPayment[] = [
  { id: 'dp-1', customerId: 'c-amina', amount: 6000, paidAt: todayAt(10, 1), method: 'mobile money', note: 'Malipo ya sehemu' },
  { id: 'dp-2', customerId: 'c-neema', amount: 4000, paidAt: todayAt(12, 3), method: 'cash', note: 'Malipo ya deni' },
]

export const createSeedData = (): AppData => ({
  storeName: 'Duka la Mtaa', ownerName: 'Mariam', ownerPhone: '+255712000000', ownerEmail: 'mariam@example.com',
  role: 'owner', permissions: { stockEditing: true, viewWholesaleCost: true, viewProfit: true, deleteTransactions: true },
  products: structuredClone(seedProducts), customers: structuredClone(seedCustomers), sales: structuredClone(seedSales),
  stockMovements: structuredClone(seedMovements), debtPayments: structuredClone(seedPayments),
})
