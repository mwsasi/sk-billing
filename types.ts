
export enum Branch {
  MAIN = 'Main Warehouse',
  BRANCH_A = 'East Side Branch',
  BRANCH_B = 'North Side Branch'
}

export enum PaymentStatus {
  UNPAID = 'Unpaid',
  PARTIAL = 'Partial',
  PAID = 'Paid',
  OVERDUE = 'Overdue'
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  brand: string;
  costPrice: number;
  sellingPrice: number;
  stockLevels: Record<Branch, number>;
  lowStockThreshold: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  advanceBalance: number;
  creditLimit: number;
}

export interface InvoiceItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  method: string;
}

export interface Invoice {
  id: string;
  customerId: string;
  customerName: string;
  date: string;
  dueDate: string;
  branch: Branch;
  items: InvoiceItem[];
  totalAmount: number;
  paidAmount: number;
  status: PaymentStatus;
  payments: PaymentRecord[];
}

export interface PurchaseOrder {
  id: string;
  supplierName: string;
  date: string;
  branch: Branch;
  items: InvoiceItem[];
  totalCost: number;
  status: 'Draft' | 'Sent' | 'Received' | 'Partially Received';
}

export interface BranchStat {
  branch: Branch;
  sales: number;
  purchases: number;
  stockValue: number;
}
