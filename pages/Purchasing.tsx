
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Branch } from '../types';

interface PendingItem {
  productId: string;
  name: string;
  sku: string;
  unitPrice: number;
  quantity: number;
}

const Purchasing = () => {
  const [items, setItems] = useState<PendingItem[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<Branch>(Branch.MAIN);
  const [supplier, setSupplier] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('pending_po_items');
    if (saved) {
      setItems(JSON.parse(saved));
    }
  }, []);

  const updateQuantity = (id: string, delta: number) => {
    setItems(prev => {
      const updated = prev.map(item => {
        if (item.productId === id) {
          return { ...item, quantity: Math.max(1, item.quantity + delta) };
        }
        return item;
      });
      localStorage.setItem('pending_po_items', JSON.stringify(updated));
      return updated;
    });
  };

  const removeItem = (id: string) => {
    setItems(prev => {
      const updated = prev.filter(item => item.productId !== id);
      localStorage.setItem('pending_po_items', JSON.stringify(updated));
      return updated;
    });
  };

  const totalCost = items.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);

  const handleGeneratePO = () => {
    if (!supplier) {
      alert('Please enter a supplier name.');
      return;
    }
    alert(`Purchase Order for $${totalCost.toLocaleString()} generated successfully!`);
    setItems([]);
    localStorage.removeItem('pending_po_items');
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
        <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center text-4xl grayscale opacity-50">🛒</div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Your PO Builder is Empty</h2>
          <p className="text-gray-500 max-w-md mx-auto mt-2">Add products from your Inventory to start building a new Purchase Order for your suppliers.</p>
        </div>
        <Link to="/inventory" className="bg-blue-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all">
          Go to Inventory
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Purchase Order Builder</h1>
          <p className="text-gray-500 text-sm">Review items, set quantities, and finalize procurement requests.</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm text-right">
          <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mb-1">Estimated Total</p>
          <h2 className="text-3xl font-black text-blue-600">${totalCost.toLocaleString()}</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
            <table className="w-full border-collapse">
              <thead className="bg-gray-50/50 border-b border-gray-100">
                <tr className="text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  <th className="p-5">Product Details</th>
                  <th className="p-5 text-center">Unit Cost</th>
                  <th className="p-5 text-center">Quantity</th>
                  <th className="p-5 text-right">Subtotal</th>
                  <th className="p-5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map(item => (
                  <tr key={item.productId} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-5">
                      <div className="flex flex-col">
                        <span className="font-bold text-gray-800">{item.name}</span>
                        <span className="text-[10px] font-mono text-gray-400">{item.sku}</span>
                      </div>
                    </td>
                    <td className="p-5 text-center text-sm font-medium text-gray-600">
                      ${item.unitPrice.toLocaleString()}
                    </td>
                    <td className="p-5">
                      <div className="flex items-center justify-center gap-3">
                        <button onClick={() => updateQuantity(item.productId, -1)} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold transition-colors">-</button>
                        <span className="w-8 text-center font-bold text-gray-800">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.productId, 1)} className="w-8 h-8 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 font-bold transition-colors">+</button>
                      </div>
                    </td>
                    <td className="p-5 text-right font-bold text-gray-700">
                      ${(item.unitPrice * item.quantity).toLocaleString()}
                    </td>
                    <td className="p-5 text-right">
                      <button onClick={() => removeItem(item.productId)} className="text-gray-300 hover:text-red-500 transition-colors text-lg">×</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => setItems([])} className="text-xs text-gray-400 hover:text-red-500 font-bold uppercase tracking-widest">
            Clear all items
          </button>
        </div>

        <div className="space-y-6">
          <div className="bg-white p-8 rounded-2xl border border-gray-100 shadow-sm space-y-6">
            <h3 className="text-lg font-bold text-gray-800">Order Configuration</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Supplier</label>
                <input 
                  type="text" 
                  placeholder="Enter Supplier Name..." 
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 outline-none transition-all"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Destination Branch</label>
                <div className="space-y-2">
                  {Object.values(Branch).map(b => (
                    <label key={b} className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${selectedBranch === b ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-100 hover:bg-gray-100'}`}>
                      <input 
                        type="radio" 
                        name="branch" 
                        checked={selectedBranch === b} 
                        onChange={() => setSelectedBranch(b)}
                        className="accent-blue-600"
                      />
                      <span className={`text-sm font-semibold ${selectedBranch === b ? 'text-blue-700' : 'text-gray-600'}`}>{b}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <button 
              onClick={handleGeneratePO}
              className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 shadow-xl shadow-slate-200 transition-all flex items-center justify-center gap-3 transform active:scale-95"
            >
              <span>📄</span> Generate Purchase Order
            </button>
          </div>
          
          <div className="p-6 bg-blue-600 text-white rounded-2xl shadow-xl shadow-blue-100">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-xl">💡</span>
              <h4 className="font-bold">Pro Tip</h4>
            </div>
            <p className="text-xs text-blue-100 leading-relaxed">
              Consolidating orders from multiple branches can help you negotiate better bulk pricing with suppliers like <strong>Lenovo Distribution</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Purchasing;
