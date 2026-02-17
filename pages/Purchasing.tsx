
import React, { useState, useEffect } from 'react';
import { Branch, PurchaseOrder, Product } from '../types';
import { alertService } from '../services/AlertService';
import { dataService } from '../services/DataService';

const Purchasing = () => {
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Builder State
  const [supplier, setSupplier] = useState('');
  const [selectedBranch, setSelectedBranch] = useState<Branch>(Branch.MAIN);
  const [newPOItems, setNewPOItems] = useState<{product: Product, quantity: number}[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [pos, prods] = await Promise.all([
        dataService.getPurchaseOrders(),
        dataService.getProducts()
      ]);
      setPurchaseOrders(pos);
      setProducts(prods);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addItemToPO = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    setNewPOItems([...newPOItems, { product, quantity: 1 }]);
  };

  const updateItemQty = (index: number, qty: number) => {
    const updated = [...newPOItems];
    updated[index].quantity = Math.max(1, qty);
    setNewPOItems(updated);
  };

  const removeItem = (index: number) => {
    setNewPOItems(newPOItems.filter((_, i) => i !== index));
  };

  const calculateTotal = () => {
    return newPOItems.reduce((sum, item) => sum + (item.product.costPrice * item.quantity), 0);
  };

  const handleCreatePO = async () => {
    if (!supplier || newPOItems.length === 0) {
      alert("Please provide a supplier and at least one item.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const orderId = `PO-${Date.now().toString().slice(-6)}`;
      const totalCost = calculateTotal();
      
      await dataService.createPurchaseOrder({
        id: orderId,
        supplierName: supplier,
        date: new Date().toISOString().split('T')[0],
        branch: selectedBranch,
        totalCost: totalCost,
        status: 'Draft',
        items: newPOItems.map(item => ({
          productId: item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.costPrice,
          total: item.product.costPrice * item.quantity
        }))
      });

      if (totalCost >= 5000) await alertService.notifyLargeOrder(orderId, supplier, totalCost);
      
      setShowCreateModal(false);
      setSupplier('');
      setNewPOItems([]);
      loadData();
    } catch (err) {
      alert("Failed to create purchase order.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateStatus = async (poNumber: string, status: string) => {
    try {
      await dataService.updatePurchaseOrderStatus(poNumber, status);
      loadData();
    } catch (err) {
      alert("Failed to update status.");
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Accessing Supply Chain...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Supply & Procurement</h1>
          <p className="text-slate-500 font-medium">Manage vendor relations and incoming asset logistics.</p>
        </div>
        <button 
          onClick={() => setShowCreateModal(true)} 
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          <span>🛰️</span> Create Purchase Order
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b border-slate-100">
                <th className="p-6">PO Reference</th>
                <th className="p-6">Supplier</th>
                <th className="p-6">Date</th>
                <th className="p-6">Branch</th>
                <th className="p-6 text-right">Investment</th>
                <th className="p-6">Status</th>
                <th className="p-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {purchaseOrders.length > 0 ? purchaseOrders.map(po => (
                <tr key={po.id} className="hover:bg-slate-50 group transition-all">
                  <td className="p-6 font-black text-indigo-600 text-sm tracking-tight">{po.id}</td>
                  <td className="p-6 text-slate-700 font-bold">{po.supplierName}</td>
                  <td className="p-6 text-slate-500 text-xs">{po.date}</td>
                  <td className="p-6 text-slate-400 text-[10px] font-black uppercase tracking-tighter">{po.branch}</td>
                  <td className="p-6 text-right font-black text-slate-900 text-sm">${po.totalCost.toLocaleString()}</td>
                  <td className="p-6">
                    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                      po.status === 'Received' ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                      po.status === 'Sent' ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                      'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}>
                      {po.status}
                    </span>
                  </td>
                  <td className="p-6 text-right">
                    <select 
                      onChange={(e) => handleUpdateStatus(po.id, e.target.value)}
                      value={po.status}
                      className="bg-white border border-slate-200 rounded-lg text-[9px] font-black uppercase px-2 py-1 outline-none cursor-pointer"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Sent">Sent</option>
                      <option value="Received">Received</option>
                    </select>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="p-20 text-center text-slate-400 italic text-xs font-black uppercase tracking-widest">No purchase records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">New Purchase Order</h3>
                <p className="text-xs text-slate-500 font-medium tracking-wide">Procurement Builder v1.2</p>
              </div>
              <button onClick={() => setShowCreateModal(false)} className="text-2xl text-slate-300 hover:text-slate-900 transition-colors">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto p-8 space-y-8">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Supplier / Vendor</label>
                  <input 
                    value={supplier} 
                    onChange={e => setSupplier(e.target.value)}
                    placeholder="Enter Vendor Name..."
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white outline-none ring-2 ring-transparent focus:ring-indigo-600/10 transition-all font-bold text-slate-700"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Target Branch</label>
                  <select 
                    value={selectedBranch} 
                    onChange={e => setSelectedBranch(e.target.value as Branch)}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white outline-none ring-2 ring-transparent focus:ring-indigo-600/10 transition-all font-bold text-slate-700"
                  >
                    {Object.values(Branch).map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Order Items</label>
                  <select 
                    onChange={e => { if(e.target.value) { addItemToPO(e.target.value); e.target.value = ""; } }}
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-xs font-bold outline-none border border-indigo-100"
                  >
                    <option value="">+ Select SKU</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name} (Cost: ${p.costPrice})</option>)}
                  </select>
                </div>

                <div className="bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-[10px] font-black text-slate-400 uppercase bg-slate-100/50">
                        <th className="p-4">SKU Information</th>
                        <th className="p-4 text-center">Procure Qty</th>
                        <th className="p-4 text-right">Unit Cost</th>
                        <th className="p-4 text-right">Subtotal</th>
                        <th className="p-4"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {newPOItems.length > 0 ? newPOItems.map((item, idx) => (
                        <tr key={idx} className="bg-white">
                          <td className="p-4">
                            <p className="font-bold text-slate-700">{item.product.name}</p>
                            <p className="text-[9px] font-black text-indigo-500 uppercase">{item.product.sku}</p>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-center gap-2">
                              <button onClick={() => updateItemQty(idx, item.quantity - 1)} className="w-6 h-6 rounded bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">-</button>
                              <span className="w-8 text-center font-bold text-slate-900">{item.quantity}</span>
                              <button onClick={() => updateItemQty(idx, item.quantity + 1)} className="w-6 h-6 rounded bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">+</button>
                            </div>
                          </td>
                          <td className="p-4 text-right font-medium text-slate-500">${item.product.costPrice}</td>
                          <td className="p-4 text-right font-black text-indigo-600">${(item.product.costPrice * item.quantity).toLocaleString()}</td>
                          <td className="p-4 text-right">
                            <button onClick={() => removeItem(idx)} className="text-slate-300 hover:text-rose-500 transition-colors">✕</button>
                          </td>
                        </tr>
                      )) : (
                        <tr>
                          <td colSpan={5} className="p-10 text-center text-slate-400 text-[10px] uppercase font-black tracking-widest italic">
                            Search and add products to build the supply order.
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
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Investment</p>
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
                  onClick={handleCreatePO}
                  disabled={isSubmitting}
                  className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Syncing...' : 'Submit Purchase Order'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchasing;
