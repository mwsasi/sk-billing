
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

export enum ExpenseCategory {
  UTILITIES = 'Utilities',
  RENT = 'Rent',
  SALARIES = 'Salaries',
  MARKETING = 'Marketing',
  MAINTENANCE = 'Maintenance',
  TRANSPORT = 'Transport',
  OTHER = 'Other'
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  branch: Branch;
  createdAt?: string;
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
  imagePath?: string; // Supabase Storage path
  imageSignedUrl?: string; // Temporary UI URL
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
  dbId?: string;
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
  attachmentPath?: string; // Supabase Storage path (e.g. receipt)
  attachmentSignedUrl?: string; // Temporary UI URL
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
