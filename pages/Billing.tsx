
import React, { useState, useEffect, useRef } from 'react';
import { Invoice, PaymentStatus, Customer, Product, Branch, InvoiceItem } from '../types';
import { dataService } from '../services/DataService';

const Billing = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [newInvCustomer, setNewInvCustomer] = useState('');
  const [newInvBranch, setNewInvBranch] = useState<Branch>(Branch.MAIN);
  const [newInvItems, setNewInvItems] = useState<{product: Product, quantity: number}[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const receiptInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [invs, custs, prods] = await Promise.all([
        dataService.getInvoices(),
        dataService.getCustomers(),
        dataService.getProducts()
      ]);
      setInvoices(invs);
      setCustomers(custs);
      setProducts(prods);
    } catch (err) { 
      console.error("Load error:", err); 
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleOpenPayment = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setShowPaymentModal(true);
    setPaymentAmount(inv.totalAmount - inv.paidAmount);
    setSelectedFile(null);
  };

  const submitPayment = async () => {
    if (!selectedInvoice || paymentAmount <= 0) {
      alert("Invalid payment volume.");
      return;
    }
    
    setIsSubmittingPayment(true);
    try {
      const newPaid = selectedInvoice.paidAmount + paymentAmount;
      let newStatus: PaymentStatus = PaymentStatus.PARTIAL;
      if (newPaid >= selectedInvoice.totalAmount) newStatus = PaymentStatus.PAID;
      
      await dataService.updateInvoicePayment(selectedInvoice.id, newPaid, newStatus, selectedFile || undefined);
      setShowPaymentModal(false);
      await loadData();
    } catch (err) { 
      alert("Cloud synchronization failed: Ledger was not updated."); 
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const addItemToInvoice = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    setNewInvItems([...newInvItems, { product, quantity: 1 }]);
  };

  const updateItemQty = (index: number, qty: number) => {
    const updated = [...newInvItems];
    updated[index].quantity = Math.max(1, qty);
    setNewInvItems(updated);
  };

  const removeItem = (index: number) => {
    setNewInvItems(newInvItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return newInvItems.reduce((sum, item) => sum + (item.product.sellingPrice * item.quantity), 0);
  };

  const handleCreateInvoice = async () => {
    if (!newInvCustomer || newInvItems.length === 0) {
      alert("Please select a customer and at least one item.");
      return;
    }
    const customer = customers.find(c => c.id === newInvCustomer);
    const total = calculateTotal();
    const invId = `INV-${Date.now().toString().slice(-6)}`;
    const newInvoice: Partial<Invoice> = {
      id: invId,
      customerId: newInvCustomer,
      customerName: customer?.name || "Unknown",
      date: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      branch: newInvBranch,
      totalAmount: total,
      paidAmount: 0,
      status: PaymentStatus.UNPAID,
      items: newInvItems.map(item => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        unitPrice: item.product.sellingPrice,
        total: item.product.sellingPrice * item.quantity
      }))
    };
    try {
      await dataService.createInvoice(newInvoice);
      setShowCreateModal(false);
      setNewInvItems([]);
      setNewInvCustomer('');
      loadData();
    } catch (err) { alert("Failed to create invoice."); }
  };

  if (loading) return (
    <div className="min-h-[400px] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">Syncing Cloud Ledger...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Billing & Invoices</h1>
          <p className="text-sm text-slate-500">Generate and manage enterprise-grade invoices.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)}
          className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-black shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2"
        >
          <span className="text-xl">🧾</span> New Invoice
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-100">
            <tr className="text-left text-xs font-black text-slate-400 uppercase tracking-widest">
              <th className="p-5">Inv #</th>
              <th className="p-5">Customer</th>
              <th className="p-5">Amount</th>
              <th className="p-5">Balance</th>
              <th className="p-5">Files</th>
              <th className="p-5">Status</th>
              <th className="p-5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {invoices.length > 0 ? invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-slate-50 group transition-colors">
                <td className="p-5 font-bold text-indigo-600">{inv.id}</td>
                <td className="p-5 text-slate-900 font-medium">{inv.customerName}</td>
                <td className="p-5 font-bold text-slate-700">${inv.totalAmount.toLocaleString()}</td>
                <td className="p-5 text-rose-600 font-bold">${(inv.totalAmount - inv.paidAmount).toLocaleString()}</td>
                <td className="p-5">
                   {inv.attachmentSignedUrl ? (
                     <a href={inv.attachmentSignedUrl} target="_blank" className="text-indigo-600 flex items-center gap-1 hover:underline text-[10px] font-black uppercase tracking-widest">
                       📎 Receipt
                     </a>
                   ) : <span className="text-slate-300 text-[10px] font-bold uppercase tracking-widest">None</span>}
                </td>
                <td className="p-5">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                    inv.status === PaymentStatus.PAID ? 'bg-emerald-100 text-emerald-700' : 
                    inv.status === PaymentStatus.PARTIAL ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="p-5 text-right">
                  <button 
                    onClick={() => handleOpenPayment(inv)} 
                    disabled={inv.status === PaymentStatus.PAID} 
                    className="text-[10px] font-black uppercase tracking-widest px-4 py-2 rounded-lg border border-indigo-600 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-indigo-600"
                  >
                    Add Payment
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={7} className="p-20 text-center text-slate-400">
                  <div className="text-4xl mb-3">📄</div>
                  <p className="font-bold uppercase tracking-widest text-xs">No invoices found. Create your first one above.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-10 animate-in zoom-in duration-300 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 blur-[50px] -mr-16 -mt-16"></div>
            
            <div className="relative z-10">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4 border border-indigo-100">💸</div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">Record Payment</h3>
                <p className="text-xs text-slate-400 font-medium uppercase tracking-widest mt-1">Invoice {selectedInvoice.id}</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Payment Volume ($)</label>
                  <input 
                    type="number" 
                    value={paymentAmount}
                    onChange={e => setPaymentAmount(Number(e.target.value))}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-2xl font-black text-indigo-600 outline-none focus:bg-white focus:border-indigo-600 transition-all shadow-sm"
                  />
                  <div className="flex justify-between px-1 mt-1">
                    <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">Total: ${selectedInvoice.totalAmount.toLocaleString()}</p>
                    <p className="text-[9px] text-rose-500 font-black uppercase tracking-widest">Remaining: ${(selectedInvoice.totalAmount - selectedInvoice.paidAmount).toLocaleString()}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Proof of Payment (Optional)</label>
                  <div 
                    onClick={() => receiptInputRef.current?.click()}
                    className="w-full p-6 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-indigo-300 hover:bg-indigo-50/30 transition-all"
                  >
                    <span className="text-2xl text-slate-300">{selectedFile ? '📄' : '📸'}</span>
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      {selectedFile ? selectedFile.name : 'Upload Receipt / Screen Capture'}
                    </span>
                    <input 
                      type="file" 
                      ref={receiptInputRef} 
                      className="hidden" 
                      onChange={e => setSelectedFile(e.target.files?.[0] || null)}
                    />
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button 
                    onClick={() => setShowPaymentModal(false)}
                    className="flex-1 py-4 bg-slate-50 text-slate-500 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all border border-slate-100"
                  >
                    Abort
                  </button>
                  <button 
                    onClick={submitPayment}
                    disabled={isSubmittingPayment}
                    className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all disabled:opacity-50"
                  >
                    {isSubmittingPayment ? 'Processing...' : 'Finalize Payment'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-900">Invoice Builder</h3>
                <p className="text-xs text-slate-500 font-medium tracking-wide">Point of Sale & Invoicing Interface</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-2xl text-slate-300 hover:text-slate-900 transition-colors">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Customer Selection</label>
                  <select 
                    value={newInvCustomer} 
                    onChange={e => setNewInvCustomer(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white outline-none ring-2 ring-transparent focus:ring-indigo-600/10 transition-all font-bold text-slate-700"
                  >
                    <option value="">Select a Customer...</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Dispatch Branch</label>
                  <select 
                    value={newInvBranch} 
                    onChange={e => setNewInvBranch(e.target.value as Branch)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white outline-none ring-2 ring-transparent focus:ring-indigo-600/10 transition-all font-bold text-slate-700"
                  >
                    {Object.values(Branch).map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Line Items</label>
                  <select 
                    onChange={e => { if(e.target.value) { addItemToInvoice(e.target.value); e.target.value = ""; } }}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold outline-none border border-indigo-100"
                  >
                    <option value="">+ Add Product</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} - ${p.sellingPrice}</option>)}
                  </select>
                </div>

                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[10px] font-black text-slate-400 uppercase bg-slate-100/50">
                        <th className="p-4">Item Description</th>
                        <th className="p-4 text-center">Qty</th>
                        <th className="p-4 text-right">Unit Price</th>
                        <th className="p-4 text-right">Total</th>
                        <th className="p-4"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {newInvItems.length > 0 ? newInvItems.map((item, idx) => (
                        <tr key={idx} className="bg-white">
                          <td className="p-4 font-bold text-slate-700">{item.product.name}</td>
                          <td className="p-4">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => updateItemQty(idx, item.quantity - 1)} className="w-6 h-6 rounded bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">-</button>
                              <span className="w-8 text-center font-bold text-slate-900">{item.quantity}</span>
                              <button onClick={() => updateItemQty(idx, item.quantity + 1)} className="w-6 h-6 rounded bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">+</button>
                            </div>
                          </td>
                          <td className="p-4 text-right font-medium text-slate-500">${item.product.sellingPrice}</td>
                          <td className="p-4 text-right font-black text-indigo-600">${(item.product.sellingPrice * item.quantity).toLocaleString()}</td>
                          <td className="p-4 text-right">
                            <button onClick={() => removeItem(idx)} className="text-slate-300 hover:text-rose-500 transition-colors">✕</button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={5} className="p-10 text-center text-slate-400 text-[10px] uppercase font-black tracking-widest italic">
                            Search and add products to populate the invoice items.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="text-left">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Grand Total</p>
                <h4 className="text-3xl font-black text-slate-900">${calculateTotal().toLocaleString()}</h4>
              </div>
              <div className="flex gap-4">
                <button 
                  onClick={() => setShowCreateModal(false)}
                  className="px-8 py-4 bg-white border border-slate-200 text-slate-500 rounded-2xl font-bold hover:bg-slate-100 transition-all shadow-sm"
                >
                  Cancel
                </button>
                <button 
                  onClick={handleCreateInvoice}
                  className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all"
                >
                  Save & Finalize Invoice
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;
