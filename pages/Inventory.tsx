
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Branch, Product } from '../types';
import { dataService } from '../services/DataService';

const Inventory = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedBrand, setSelectedBrand] = useState('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await dataService.getProducts();
      setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const categories = useMemo(() => ['All', ...new Set(products.map(p => p.category).filter(Boolean))], [products]);
  const brands = useMemo(() => ['All', ...new Set(products.map(p => p.brand).filter(Boolean))], [products]);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
      const matchesBrand = selectedBrand === 'All' || p.brand === selectedBrand;
      return matchesSearch && matchesCategory && matchesBrand;
    });
  }, [products, searchQuery, selectedCategory, selectedBrand]);

  const handleOpenModal = (product?: Product) => {
    setEditingProduct(product || null);
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const product: Partial<Product> = {
      id: editingProduct?.id || undefined,
      sku: fd.get('sku') as string,
      name: fd.get('name') as string,
      brand: fd.get('brand') as string,
      category: fd.get('category') as string,
      costPrice: Number(fd.get('costPrice')),
      sellingPrice: Number(fd.get('sellingPrice')),
      lowStockThreshold: Number(fd.get('threshold')),
      imagePath: editingProduct?.imagePath,
      stockLevels: {
        [Branch.MAIN]: Number(fd.get('stockMain')),
        [Branch.BRANCH_A]: Number(fd.get('stockA')),
        [Branch.BRANCH_B]: Number(fd.get('stockB'))
      }
    };

    try {
      await dataService.upsertProduct(product, selectedFile || undefined);
      loadData();
      setIsModalOpen(false);
    } catch (err) { 
      alert("Error saving product catalog entry."); 
    }
  };

  const handleDelete = async (p: Product) => {
    if (confirm('Permanently decommission this SKU from the cloud?')) {
      await dataService.deleteProduct(p.id, p.imagePath);
      loadData();
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Accessing Secure Catalog...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Stock Logistics</h1>
          <p className="text-slate-500 font-medium">Manage enterprise inventory with multi-branch synchronization.</p>
        </div>
        <button 
          onClick={() => handleOpenModal()} 
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          <span>📦</span> Register New SKU
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-2">Search Catalog</label>
          <input 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by SKU or Name..." 
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:border-indigo-600 outline-none transition-all"
          />
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-2">Brand</label>
          <select 
            value={selectedBrand}
            onChange={e => setSelectedBrand(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:border-indigo-600 outline-none transition-all"
          >
            {brands.map(b => <option key={b} value={b}>{b}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-[9px] font-black uppercase text-slate-400 tracking-widest ml-2">Category</label>
          <select 
            value={selectedCategory}
            onChange={e => setSelectedCategory(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 focus:border-indigo-600 outline-none transition-all"
          >
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex items-end">
          <div className="w-full bg-indigo-50 border border-indigo-100 p-2.5 rounded-xl flex justify-between items-center">
            <span className="text-[10px] font-black text-indigo-600 uppercase ml-2">SKUs Found</span>
            <span className="text-xs font-black text-slate-900 mr-2">{filteredProducts.length}</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b border-slate-100">
                <th className="p-6">Product Information</th>
                <th className="p-6">Brand / Category</th>
                <th className="p-6 text-center">Main Stock</th>
                <th className="p-6 text-center">Branches</th>
                <th className="p-6 text-right">Pricing</th>
                <th className="p-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.map(p => (
                <tr key={p.id} className="hover:bg-slate-50 group transition-all">
                  <td className="p-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-slate-100 rounded-2xl overflow-hidden border border-slate-200 p-1">
                        {p.imageSignedUrl ? (
                          <img src={p.imageSignedUrl} className="w-full h-full object-cover rounded-xl" alt={p.name} />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xl">📦</div>
                        )}
                      </div>
                      <div>
                        <div className="font-black text-slate-900 text-sm tracking-tight">{p.name}</div>
                        <div className="text-[10px] text-indigo-600 font-black tracking-widest mt-0.5">{p.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="p-6">
                    <div className="flex flex-col gap-1">
                      <span className="text-[10px] font-black text-slate-700 uppercase tracking-tight">{p.brand || 'No Brand'}</span>
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{p.category || 'General'}</span>
                    </div>
                  </td>
                  <td className="p-6 text-center">
                    <span className={`text-sm font-black ${p.stockLevels[Branch.MAIN] <= p.lowStockThreshold ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {p.stockLevels[Branch.MAIN]}
                    </span>
                  </td>
                  <td className="p-6 text-center">
                    <div className="flex justify-center gap-4">
                      <div className="text-center">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">East</p>
                        <p className="text-xs font-bold text-slate-700">{p.stockLevels[Branch.BRANCH_A]}</p>
                      </div>
                      <div className="text-center">
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">North</p>
                        <p className="text-xs font-bold text-slate-700">{p.stockLevels[Branch.BRANCH_B]}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-6 text-right">
                    <div className="font-black text-slate-900 text-sm">${p.sellingPrice.toLocaleString()}</div>
                    <div className="text-[9px] text-slate-400 font-bold uppercase">Cost: ${p.costPrice}</div>
                  </td>
                  <td className="p-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleOpenModal(p)} className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all">✏️</button>
                      <button onClick={() => handleDelete(p)} className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all">🗑️</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-[3rem] p-10 max-w-2xl w-full shadow-2xl animate-in zoom-in duration-300 overflow-y-auto max-h-[95vh]">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">{editingProduct ? 'Update SKU Parameters' : 'Register New Asset'}</h3>
                <p className="text-xs text-slate-400 font-medium">Cloud Database Entry v2.0</p>
              </div>
              <button type="button" onClick={() => setIsModalOpen(false)} className="text-2xl text-slate-300 hover:text-slate-900">✕</button>
            </div>
            
            <div className="space-y-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Asset Visualization</label>
                <div className="flex items-center gap-6 p-6 border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50">
                  <div className="w-24 h-24 bg-white rounded-2xl border border-slate-200 flex items-center justify-center overflow-hidden shadow-sm">
                     {selectedFile ? (
                       <img src={URL.createObjectURL(selectedFile)} className="w-full h-full object-cover" />
                     ) : editingProduct?.imageSignedUrl ? (
                       <img src={editingProduct.imageSignedUrl} className="w-full h-full object-cover" />
                     ) : <span className="text-4xl text-slate-200">📸</span>}
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  />
                  <div className="space-y-2">
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="px-6 py-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-600 transition-all shadow-sm">
                      {selectedFile ? 'Swap Image' : 'Upload Texture'}
                    </button>
                    <p className="text-[9px] text-slate-400 font-medium ml-1">PNG, JPG, WEBP (Max 5MB)</p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Product Name</label>
                  <input name="name" required defaultValue={editingProduct?.name} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all" placeholder="e.g. Neural Processor X1" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Unique SKU ID</label>
                  <input name="sku" required defaultValue={editingProduct?.sku} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-indigo-600 font-black outline-none focus:border-indigo-600 transition-all" placeholder="SKU-XXXX-XXX" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Brand Identity</label>
                  <input name="brand" defaultValue={editingProduct?.brand} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all" placeholder="Manufacturer Name" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Department Category</label>
                  <input name="category" defaultValue={editingProduct?.category} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all" placeholder="Laptops, Sensors, etc." />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Unit Cost ($)</label>
                  <input name="costPrice" type="number" step="0.01" required defaultValue={editingProduct?.costPrice} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Target Sales Price ($)</label>
                  <input name="sellingPrice" type="number" step="0.01" required defaultValue={editingProduct?.sellingPrice} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-emerald-600 font-black outline-none focus:border-indigo-600 transition-all" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 p-6 bg-slate-50 border border-slate-100 rounded-3xl">
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em]">Main Stock</label>
                  <input name="stockMain" type="number" defaultValue={editingProduct?.stockLevels[Branch.MAIN] || 0} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-bold text-center" />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em]">East Branch</label>
                  <input name="stockA" type="number" defaultValue={editingProduct?.stockLevels[Branch.BRANCH_A] || 0} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-bold text-center" />
                </div>
                <div className="space-y-1">
                  <label className="text-[8px] font-black uppercase text-slate-400 tracking-[0.2em]">North Branch</label>
                  <input name="stockB" type="number" defaultValue={editingProduct?.stockLevels[Branch.BRANCH_B] || 0} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-slate-900 font-bold text-center" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Critical Stock Threshold</label>
                <input name="threshold" type="number" defaultValue={editingProduct?.lowStockThreshold || 5} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-rose-600 font-black outline-none focus:border-indigo-600 transition-all" />
              </div>
            </div>

            <div className="flex gap-4 pt-10">
              <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-50 text-slate-500 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all border border-slate-100">Abort Operation</button>
              <button type="submit" className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all">Synchronize Catalog</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Inventory;
