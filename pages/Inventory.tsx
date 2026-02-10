
import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MOCK_PRODUCTS } from '../constants';
import { Branch, Product } from '../types';

type SortKey = 'name' | 'sku' | 'brand' | 'sellingPrice' | 'stockMain' | 'stockA' | 'stockB';
type SortDirection = 'asc' | 'desc' | null;

interface SortConfig {
  key: SortKey;
  direction: SortDirection;
}

const Inventory = () => {
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<Branch | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'asc' });
  const [showToast, setShowToast] = useState<string | null>(null);
  const [pendingPOCount, setPendingPOCount] = useState(0);

  useEffect(() => {
    // Kept key name as 'inventolo_products' to prevent data loss, 
    // but the UI will reflect 'SK' brand.
    const saved = localStorage.getItem('inventolo_products');
    if (saved) {
      setProducts(JSON.parse(saved));
    } else {
      setProducts(MOCK_PRODUCTS);
    }
    
    // Initial count for pending PO items
    const pendingRaw = localStorage.getItem('pending_po_items');
    if (pendingRaw) {
      setPendingPOCount(JSON.parse(pendingRaw).length);
    }
  }, []);

  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('inventolo_products', JSON.stringify(products));
    }
  }, [products]);

  const requestSort = (key: SortKey) => {
    let direction: SortDirection = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    } else if (sortConfig.key === key && sortConfig.direction === 'desc') {
      direction = null;
    }
    setSortConfig({ key, direction });
  };

  const sortedProducts = useMemo(() => {
    let sortableItems = [...products].filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            p.brand.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });

    if (sortConfig.direction !== null) {
      sortableItems.sort((a, b) => {
        let aValue: any;
        let bValue: any;

        switch (sortConfig.key) {
          case 'name': aValue = a.name; bValue = b.name; break;
          case 'sku': aValue = a.sku; bValue = b.sku; break;
          case 'brand': aValue = a.brand; bValue = b.brand; break;
          case 'sellingPrice': aValue = a.sellingPrice; bValue = b.sellingPrice; break;
          case 'stockMain': aValue = a.stockLevels[Branch.MAIN]; bValue = b.stockLevels[Branch.MAIN]; break;
          case 'stockA': aValue = a.stockLevels[Branch.BRANCH_A]; bValue = b.stockLevels[Branch.BRANCH_A]; break;
          case 'stockB': aValue = a.stockLevels[Branch.BRANCH_B]; bValue = b.stockLevels[Branch.BRANCH_B]; break;
          default: return 0;
        }

        if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return sortableItems;
  }, [products, searchQuery, sortConfig]);

  const handleOpenModal = (product?: Product) => {
    setEditingProduct(product || null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingProduct(null);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      setProducts(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleAddToPO = (product: Product, navigateNow = false) => {
    const pendingRaw = localStorage.getItem('pending_po_items');
    const pending = pendingRaw ? JSON.parse(pendingRaw) : [];
    
    const exists = pending.find((item: any) => item.productId === product.id);
    if (!exists) {
      const newItem = {
        productId: product.id,
        name: product.name,
        sku: product.sku,
        unitPrice: product.costPrice,
        quantity: Math.max(1, (product.lowStockThreshold * 2) - product.stockLevels[Branch.MAIN]) // Suggested quantity
      };
      const updated = [...pending, newItem];
      localStorage.setItem('pending_po_items', JSON.stringify(updated));
      setPendingPOCount(updated.length);
    }
    
    if (navigateNow) {
      navigate('/purchasing');
    } else {
      setShowToast(`${product.name} added to Draft PO`);
      setTimeout(() => setShowToast(null), 3000);
    }
  };

  const getStockBadgeClass = (count: number, threshold: number) => {
    return count <= threshold 
      ? 'bg-red-50 text-red-600 border border-red-100 font-bold' 
      : 'bg-gray-50 text-gray-600 border border-gray-100 font-medium';
  };

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    const newProduct: Product = {
      id: editingProduct?.id || Date.now().toString(),
      sku: formData.get('sku') as string,
      name: formData.get('name') as string,
      category: formData.get('category') as string,
      brand: formData.get('brand') as string,
      costPrice: Number(formData.get('costPrice')),
      sellingPrice: Number(formData.get('sellingPrice')),
      lowStockThreshold: Number(formData.get('threshold')),
      stockLevels: {
        [Branch.MAIN]: Number(formData.get('stockMain')),
        [Branch.BRANCH_A]: Number(formData.get('stockA')),
        [Branch.BRANCH_B]: Number(formData.get('stockB')),
      }
    };

    if (editingProduct) {
      setProducts(prev => prev.map(p => p.id === editingProduct.id ? newProduct : p));
    } else {
      setProducts(prev => [...prev, newProduct]);
    }
    handleCloseModal();
  };

  const SortIndicator = ({ column }: { column: SortKey }) => {
    if (sortConfig.key !== column) return <span className="ml-1 text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">↕</span>;
    if (sortConfig.direction === 'asc') return <span className="ml-1 text-blue-600">↑</span>;
    if (sortConfig.direction === 'desc') return <span className="ml-1 text-blue-600">↓</span>;
    return <span className="ml-1 text-gray-300">↕</span>;
  };

  return (
    <div className="space-y-6 relative pb-20">
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-20 right-8 z-[100] bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-right-10 border border-slate-700">
          <div className="bg-emerald-500 w-8 h-8 rounded-full flex items-center justify-center text-lg">🛒</div>
          <div>
            <p className="font-bold text-sm">{showToast}</p>
            <button onClick={() => navigate('/purchasing')} className="text-emerald-400 text-xs font-bold hover:underline">Go to Purchasing Builder →</button>
          </div>
        </div>
      )}

      {/* Floating PO Draft Button */}
      {pendingPOCount > 0 && (
        <button 
          onClick={() => navigate('/purchasing')}
          className="fixed bottom-8 right-8 z-40 bg-emerald-600 text-white px-6 py-4 rounded-2xl shadow-2xl shadow-emerald-200 flex items-center gap-3 hover:bg-emerald-700 transition-all transform hover:-translate-y-1 active:scale-95 group"
        >
          <span className="text-2xl group-hover:rotate-12 transition-transform">🛒</span>
          <div className="text-left">
            <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Draft Purchase Order</p>
            <p className="text-sm font-black">{pendingPOCount} Items Staged</p>
          </div>
          <span className="bg-white/20 px-2 py-1 rounded-lg text-xs font-bold ml-2">Review →</span>
        </button>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">Inventory Catalog</h1>
          <p className="text-gray-500 text-sm">Real-time stock management across your global branches.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all flex items-center gap-2 transform active:scale-95"
        >
          <span className="text-xl">+</span> Add New Product
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <input 
            type="text" 
            placeholder="Search SKU, name, or brand..." 
            className="w-full pl-11 pr-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <span className="absolute left-4 top-3 text-gray-400">🔍</span>
        </div>
        <div className="flex gap-2 p-1 bg-gray-50 rounded-xl">
            {(['All', ...Object.values(Branch)] as const).map(b => (
              <button
                key={b}
                onClick={() => setSelectedBranch(b)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                  selectedBranch === b 
                  ? 'bg-white text-blue-600 shadow-sm border border-gray-100' 
                  : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {b}
              </button>
            ))}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead className="bg-gray-50/50 border-b border-gray-100">
              <tr className="text-left text-[10px] font-bold text-gray-400 uppercase tracking-[0.1em]">
                <th className="p-5">
                  <div className="flex items-center gap-4">
                    <button onClick={() => requestSort('name')} className="hover:text-gray-600 flex items-center group">
                      Name <SortIndicator column="name" />
                    </button>
                    <span className="text-gray-200">|</span>
                    <button onClick={() => requestSort('sku')} className="hover:text-gray-600 flex items-center group">
                      SKU <SortIndicator column="sku" />
                    </button>
                    <span className="text-gray-200">|</span>
                    <button onClick={() => requestSort('brand')} className="hover:text-gray-600 flex items-center group">
                      Brand <SortIndicator column="brand" />
                    </button>
                  </div>
                </th>
                <th className="p-5 text-center">
                  <button onClick={() => requestSort('stockMain')} className="hover:text-gray-600 inline-flex items-center group">
                    Main Stock <SortIndicator column="stockMain" />
                  </button>
                </th>
                <th className="p-5 text-center">
                   <button onClick={() => requestSort('stockA')} className="hover:text-gray-600 inline-flex items-center group">
                    East Stock <SortIndicator column="stockA" />
                  </button>
                </th>
                <th className="p-5 text-center">
                   <button onClick={() => requestSort('stockB')} className="hover:text-gray-600 inline-flex items-center group">
                    North Stock <SortIndicator column="stockB" />
                  </button>
                </th>
                <th className="p-5">
                   <button onClick={() => requestSort('sellingPrice')} className="hover:text-gray-600 flex items-center group">
                    Unit Price <SortIndicator column="sellingPrice" />
                  </button>
                </th>
                <th className="p-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {sortedProducts.length > 0 ? sortedProducts.map(product => {
                const isLowStockMain = product.stockLevels[Branch.MAIN] <= product.lowStockThreshold;
                const isLowStockA = product.stockLevels[Branch.BRANCH_A] <= product.lowStockThreshold;
                const isLowStockB = product.stockLevels[Branch.BRANCH_B] <= product.lowStockThreshold;
                const isLowStockSomewhere = isLowStockMain || isLowStockA || isLowStockB;

                return (
                  <tr key={product.id} className={`transition-all group ${isLowStockSomewhere ? 'bg-red-50/40 hover:bg-red-50/60' : 'hover:bg-blue-50/30'}`}>
                    <td className="p-5">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold transition-colors ${isLowStockSomewhere ? 'text-red-700' : 'text-gray-800 group-hover:text-blue-700'}`}>
                            {product.name}
                          </span>
                          {isLowStockSomewhere && (
                            <span className="px-1.5 py-0.5 bg-red-600 text-white text-[9px] font-black uppercase rounded tracking-wider flex items-center gap-1 shadow-sm shadow-red-200">
                              ⚠️ Low Stock
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="px-1.5 py-0.5 bg-white/60 border border-gray-100 text-[10px] font-mono font-bold text-gray-500 rounded">{product.sku}</span>
                          <span className="text-[10px] text-gray-400 uppercase tracking-wider">{product.brand} • {product.category}</span>
                        </div>
                      </div>
                    </td>
                    <td className="p-5 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${getStockBadgeClass(product.stockLevels[Branch.MAIN], product.lowStockThreshold)}`}>
                          {product.stockLevels[Branch.MAIN]}
                        </div>
                        {isLowStockMain && (
                          <button 
                            onClick={() => handleAddToPO(product)} 
                            className="text-[9px] font-black text-emerald-600 uppercase hover:underline"
                          >
                            Restock
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="p-5 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${getStockBadgeClass(product.stockLevels[Branch.BRANCH_A], product.lowStockThreshold)}`}>
                          {product.stockLevels[Branch.BRANCH_A]}
                        </div>
                        {isLowStockA && (
                          <button 
                            onClick={() => handleAddToPO(product)} 
                            className="text-[9px] font-black text-emerald-600 uppercase hover:underline"
                          >
                            Restock
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="p-5 text-center">
                      <div className="flex flex-col items-center gap-2">
                        <div className={`inline-flex items-center justify-center w-9 h-9 rounded-full text-sm ${getStockBadgeClass(product.stockLevels[Branch.BRANCH_B], product.lowStockThreshold)}`}>
                          {product.stockLevels[Branch.BRANCH_B]}
                        </div>
                        {isLowStockB && (
                          <button 
                            onClick={() => handleAddToPO(product)} 
                            className="text-[9px] font-black text-emerald-600 uppercase hover:underline"
                          >
                            Restock
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="flex flex-col">
                        <span className="text-sm font-extrabold text-blue-600">${product.sellingPrice.toLocaleString()}</span>
                        <span className="text-[10px] text-gray-400">Cost: ${product.costPrice}</span>
                      </div>
                    </td>
                    <td className="p-5">
                      <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleAddToPO(product, true)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                          title="Purchase Order Builder"
                        >
                          🛒
                        </button>
                        <button 
                          onClick={() => handleOpenModal(product)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Edit Product"
                        >
                          ✏️
                        </button>
                        <button 
                          onClick={() => handleDelete(product.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                          title="Delete Product"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr>
                  <td colSpan={6} className="p-20 text-center">
                    <div className="flex flex-col items-center">
                      <span className="text-4xl mb-4">🔎</span>
                      <p className="text-gray-400 font-medium">No products found matching your criteria.</p>
                      <button 
                        onClick={() => setSearchQuery('')}
                        className="mt-2 text-blue-600 text-sm font-bold hover:underline"
                      >
                        Clear search filters
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto overflow-x-hidden p-8 space-y-6">
            <div className="flex justify-between items-center border-b border-gray-100 pb-4">
              <div>
                <h3 className="text-xl font-bold text-gray-800">
                  {editingProduct ? 'Edit Product Details' : 'Create New Inventory Item'}
                </h3>
                <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-bold">System ID: {editingProduct?.id || 'New'}</p>
              </div>
              <button onClick={handleCloseModal} className="text-gray-400 hover:text-gray-600 text-3xl transition-colors">&times;</button>
            </div>
            
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">General Information</h4>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5">Product Name</label>
                    <input name="name" defaultValue={editingProduct?.name} required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5">SKU / Code</label>
                    <input name="sku" defaultValue={editingProduct?.sku} required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none font-mono" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Brand</label>
                      <input name="brand" defaultValue={editingProduct?.brand} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Category</label>
                      <input name="category" defaultValue={editingProduct?.category} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold text-green-600 uppercase tracking-widest">Financials & Alerts</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Cost Price ($)</label>
                      <input name="costPrice" type="number" step="0.01" defaultValue={editingProduct?.costPrice} required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-500 mb-1.5">Selling Price ($)</label>
                      <input name="sellingPrice" type="number" step="0.01" defaultValue={editingProduct?.sellingPrice} required className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 mb-1.5">Low Stock Threshold</label>
                    <input name="threshold" type="number" defaultValue={editingProduct?.lowStockThreshold || 5} className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:ring-4 focus:ring-blue-500/10 focus:outline-none text-red-600 font-bold" />
                  </div>
                </div>
              </div>

              <div className="space-y-4 pt-4 border-t border-gray-100">
                <h4 className="text-[10px] font-bold text-orange-600 uppercase tracking-widest">Current Stock Levels</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 mb-1.5">Main Whse</label>
                    <input name="stockMain" type="number" defaultValue={editingProduct?.stockLevels[Branch.MAIN] || 0} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 mb-1.5">East Branch</label>
                    <input name="stockA" type="number" defaultValue={editingProduct?.stockLevels[Branch.BRANCH_A] || 0} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-gray-400 mb-1.5">North Branch</label>
                    <input name="stockB" type="number" defaultValue={editingProduct?.stockLevels[Branch.BRANCH_B] || 0} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-100 rounded-xl focus:bg-white focus:outline-none" />
                  </div>
                </div>
              </div>

              <div className="pt-6 flex gap-4">
                <button type="button" onClick={handleCloseModal} className="flex-1 px-6 py-3.5 bg-gray-100 text-gray-600 rounded-2xl font-bold hover:bg-gray-200 transition-all">Discard Changes</button>
                <button type="submit" className="flex-1 px-6 py-3.5 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 shadow-xl shadow-blue-200 transition-all transform active:scale-95">
                  {editingProduct ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
