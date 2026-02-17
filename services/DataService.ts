
import { supabase } from '../supabaseClient';
import { Product, Invoice, Customer, Branch, PaymentStatus, PurchaseOrder, Expense } from '../types';

const BUCKET_NAME = 'app-file';

export const dataService = {
  // STORAGE HELPERS
  async uploadFile(file: File, featureName: string, itemId: string): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Authentication required for cloud storage.");
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${crypto.randomUUID()}.${fileExt}`;
    const filePath = `${user.id}/${featureName}/${itemId}/${fileName}`;
    
    const { error } = await supabase.storage.from(BUCKET_NAME).upload(filePath, file);
    if (error) throw error;
    return filePath;
  },

  async deleteFile(path: string) {
    if (!path) return;
    await supabase.storage.from(BUCKET_NAME).remove([path]);
  },

  // PRODUCTS
  async getProducts(): Promise<Product[]> {
    const { data, error } = await supabase.from('products').select('*').order('name');
    if (error) throw error;
    
    const products = data.map(p => ({
      id: p.id, 
      sku: p.sku, 
      name: p.name, 
      category: p.category, 
      brand: p.brand,
      costPrice: Number(p.cost_price), 
      sellingPrice: Number(p.selling_price), 
      lowStockThreshold: p.low_stock_threshold,
      imagePath: p.image_path,
      stockLevels: { 
        [Branch.MAIN]: p.stock_main, 
        [Branch.BRANCH_A]: p.stock_a, 
        [Branch.BRANCH_B]: p.stock_b 
      }
    }));

    const paths = products.filter(p => !!p.imagePath).map(p => p.imagePath!);
    if (paths.length > 0) {
      const { data: urlData } = await supabase.storage.from(BUCKET_NAME).createSignedUrls(paths, 3600);
      products.forEach(p => { 
        if (p.imagePath) p.imageSignedUrl = urlData?.find(u => u.path === p.imagePath)?.signedUrl; 
      });
    }
    return products;
  },

  async upsertProduct(product: Partial<Product>, file?: File) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    const itemId = product.id && !product.id.startsWith('temp-') ? product.id : crypto.randomUUID();
    let imagePath = product.imagePath;

    if (file) {
      if (imagePath) await this.deleteFile(imagePath);
      imagePath = await this.uploadFile(file, 'products', itemId);
    }

    const payload = {
      id: itemId,
      user_id: user.id,
      sku: product.sku,
      name: product.name,
      category: product.category,
      brand: product.brand,
      cost_price: product.costPrice,
      selling_price: product.sellingPrice,
      low_stock_threshold: product.lowStockThreshold,
      stock_main: product.stockLevels?.[Branch.MAIN] || 0,
      stock_a: product.stockLevels?.[Branch.BRANCH_A] || 0,
      stock_b: product.stockLevels?.[Branch.BRANCH_B] || 0,
      image_path: imagePath
    };

    const { error } = await supabase.from('products').upsert(payload);
    if (error) throw error;
  },

  async deleteProduct(id: string, imagePath?: string) {
    if (imagePath) await this.deleteFile(imagePath);
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw error;
  },

  // CUSTOMERS
  async getCustomers(): Promise<Customer[]> {
    const { data, error } = await supabase.from('customers').select('*').order('name');
    if (error) throw error;
    return data.map(c => ({
      id: c.id, 
      name: c.name, 
      email: c.email, 
      phone: c.phone,
      advanceBalance: Number(c.advance_balance), 
      creditLimit: Number(c.credit_limit)
    }));
  },

  async upsertCustomer(customer: Partial<Customer>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    const payload = {
      user_id: user.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      advance_balance: customer.advanceBalance || 0,
      credit_limit: customer.creditLimit || 1000
    };

    const { error } = customer.id 
      ? await supabase.from('customers').update(payload).eq('id', customer.id)
      : await supabase.from('customers').insert([payload]);
    if (error) throw error;
  },

  async deleteCustomer(id: string) {
    const { error } = await supabase.from('customers').delete().eq('id', id);
    if (error) throw error;
  },

  // INVOICES
  async getInvoices(): Promise<Invoice[]> {
    const { data, error } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    
    const invoices = data.map(i => ({
      id: i.invoice_number, 
      dbId: i.id, 
      customerId: i.customer_id, 
      customerName: i.customer_name,
      date: i.date, 
      dueDate: i.due_date, 
      branch: i.branch as Branch, 
      totalAmount: Number(i.total_amount),
      paidAmount: Number(i.paid_amount), 
      status: i.status as PaymentStatus, 
      items: i.items,
      attachmentPath: i.attachment_path, 
      payments: []
    }));

    const paths = invoices.filter(i => !!i.attachmentPath).map(i => i.attachmentPath!);
    if (paths.length > 0) {
      const { data: urlData } = await supabase.storage.from(BUCKET_NAME).createSignedUrls(paths, 3600);
      invoices.forEach(i => { 
        if (i.attachmentPath) i.attachmentSignedUrl = urlData?.find(u => u.path === i.attachmentPath)?.signedUrl; 
      });
    }
    return invoices;
  },

  async createInvoice(invoice: Partial<Invoice>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    const { error } = await supabase.from('invoices').insert([{
      user_id: user.id,
      invoice_number: invoice.id,
      customer_id: invoice.customerId,
      customer_name: invoice.customerName,
      date: invoice.date,
      due_date: invoice.dueDate,
      branch: invoice.branch,
      total_amount: invoice.totalAmount,
      paid_amount: invoice.paidAmount,
      status: invoice.status,
      items: invoice.items
    }]);
    if (error) throw error;
  },

  async updateInvoicePayment(invoiceNumber: string, newPaidAmount: number, newStatus: string, file?: File) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    let attachmentPath: string | undefined;
    const { data: inv } = await supabase.from('invoices').select('id, attachment_path').eq('invoice_number', invoiceNumber).single();
    
    if (file && inv) {
      if (inv.attachment_path) await this.deleteFile(inv.attachment_path);
      attachmentPath = await this.uploadFile(file, 'invoices', inv.id);
    }

    const payload: any = { 
      paid_amount: newPaidAmount, 
      status: newStatus 
    };
    if (attachmentPath) payload.attachment_path = attachmentPath;

    const { error } = await supabase.from('invoices').update(payload).eq('invoice_number', invoiceNumber);
    if (error) throw error;
  },

  // EXPENSES (Costs)
  async getExpenses(): Promise<Expense[]> {
    const { data, error } = await supabase.from('expenses').select('*').order('date', { ascending: false });
    if (error) throw error;
    return data.map(e => ({
      id: e.id,
      description: e.description,
      amount: Number(e.amount),
      category: e.category as any,
      date: e.date,
      branch: e.branch as any,
      createdAt: e.created_at
    }));
  },

  async createExpense(expense: Partial<Expense>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    const { error } = await supabase.from('expenses').insert([{
      user_id: user.id,
      description: expense.description,
      amount: expense.amount,
      category: expense.category,
      date: expense.date,
      branch: expense.branch
    }]);
    if (error) throw error;
  },

  async deleteExpense(id: string) {
    const { error } = await supabase.from('expenses').delete().eq('id', id);
    if (error) throw error;
  },

  // PURCHASING
  async getPurchaseOrders(): Promise<PurchaseOrder[]> {
    const { data, error } = await supabase.from('purchase_orders').select('*').order('created_at', { ascending: false });
    if (error) throw error;
    return data.map(po => ({
      id: po.po_number,
      supplierName: po.supplier_name,
      date: po.date,
      branch: po.branch as Branch,
      items: po.items,
      totalCost: Number(po.total_cost),
      status: po.status as any
    }));
  },

  async createPurchaseOrder(po: Partial<PurchaseOrder>) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Auth required");

    const { error } = await supabase.from('purchase_orders').insert([{
      user_id: user.id,
      po_number: po.id,
      supplier_name: po.supplierName,
      date: po.date,
      branch: po.branch,
      total_cost: po.totalCost,
      status: po.status,
      items: po.items
    }]);
    if (error) throw error;
  },

  async updatePurchaseOrderStatus(poNumber: string, status: string) {
    const { error } = await supabase.from('purchase_orders').update({ status }).eq('po_number', poNumber);
    if (error) throw error;
  },

  // ANALYTICS SUMMARY
  async getAnalyticsSummary() {
    // CRITICAL: Call internal methods instead of raw queries to ensure logic synchronization.
    const [invoices, pos, expenses, products] = await Promise.all([
      this.getInvoices(),
      this.getPurchaseOrders(),
      this.getExpenses(),
      this.getProducts()
    ]);

    const totalRevenue = invoices.reduce((acc, i) => acc + i.totalAmount, 0);
    const inventoryCosts = pos.reduce((acc, p) => acc + p.totalCost, 0);
    const generalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
    const totalExpenses = inventoryCosts + generalExpenses;
    
    const stockValue = products.reduce((acc, p) => {
      const qty = (p.stockLevels[Branch.MAIN] || 0) + (p.stockLevels[Branch.BRANCH_A] || 0) + (p.stockLevels[Branch.BRANCH_B] || 0);
      return acc + (p.costPrice * qty);
    }, 0);

    return { 
      totalRevenue, 
      totalExpenses, 
      inventoryCosts,
      generalExpenses,
      stockValue, 
      profit: totalRevenue - totalExpenses 
    };
  }
};
