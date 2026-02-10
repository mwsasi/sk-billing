
import { Branch, PaymentStatus, Product, Customer, Invoice, PurchaseOrder } from './types';

export const MOCK_PRODUCTS: Product[] = [
  {
    id: '1',
    sku: 'LAP-001',
    name: 'ThinkPad X1 Carbon',
    category: 'Laptops',
    brand: 'Lenovo',
    costPrice: 1200,
    sellingPrice: 1599,
    stockLevels: {
      [Branch.MAIN]: 25,
      [Branch.BRANCH_A]: 5,
      [Branch.BRANCH_B]: 0
    },
    lowStockThreshold: 5
  },
  {
    id: '2',
    sku: 'MOU-102',
    name: 'MX Master 3S',
    category: 'Accessories',
    brand: 'Logitech',
    costPrice: 65,
    sellingPrice: 99,
    stockLevels: {
      [Branch.MAIN]: 100,
      [Branch.BRANCH_A]: 12,
      [Branch.BRANCH_B]: 8
    },
    lowStockThreshold: 10
  }
];

export const MOCK_CUSTOMERS: Customer[] = [
  {
    id: 'c1',
    name: 'Acme Corp',
    email: 'billing@acme.com',
    phone: '+1 555-010-999',
    advanceBalance: 500,
    creditLimit: 5000
  },
  {
    id: 'c2',
    name: 'Global Tech Solutions',
    email: 'procurement@globaltech.io',
    phone: '+1 555-022-888',
    advanceBalance: 0,
    creditLimit: 10000
  }
];

export const MOCK_INVOICES: Invoice[] = [
  {
    id: 'INV-2024-001',
    customerId: 'c1',
    customerName: 'Acme Corp',
    date: '2024-05-10',
    dueDate: '2024-06-10',
    branch: Branch.MAIN,
    totalAmount: 3198,
    paidAmount: 1500,
    status: PaymentStatus.PARTIAL,
    items: [
      { productId: '1', name: 'ThinkPad X1 Carbon', quantity: 2, unitPrice: 1599, total: 3198 }
    ],
    payments: [
      { id: 'p1', amount: 1500, date: '2024-05-12', method: 'Bank Transfer' }
    ]
  },
  {
    id: 'INV-2024-002',
    customerId: 'c2',
    customerName: 'Global Tech Solutions',
    date: '2024-05-15',
    dueDate: '2024-05-20',
    branch: Branch.BRANCH_A,
    totalAmount: 198,
    paidAmount: 198,
    status: PaymentStatus.PAID,
    items: [
      { productId: '2', name: 'MX Master 3S', quantity: 2, unitPrice: 99, total: 198 }
    ],
    payments: [
      { id: 'p2', amount: 198, date: '2024-05-15', method: 'Credit Card' }
    ]
  }
];

export const MOCK_PURCHASES: PurchaseOrder[] = [
  {
    id: 'PO-2024-101',
    supplierName: 'Lenovo Distribution',
    date: '2024-05-01',
    branch: Branch.MAIN,
    totalCost: 12000,
    status: 'Received',
    items: [
      { productId: '1', name: 'ThinkPad X1 Carbon', quantity: 10, unitPrice: 1200, total: 12000 }
    ]
  }
];
