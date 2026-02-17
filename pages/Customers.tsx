
import React, { useState, useEffect } from 'react';
import { Customer } from '../types';
import { dataService } from '../services/DataService';

const Customers = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await dataService.getCustomers();
      setCustomers(data);
    } catch (err) {
      console.error("CRM Sync Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const customer: Partial<Customer> = {
      id: editingCustomer?.id,
      name: fd.get('name') as string,
      email: fd.get('email') as string,
      phone: fd.get('phone') as string,
      creditLimit: Number(fd.get('creditLimit')),
      advanceBalance: Number(fd.get('advance')) || 0
    };
    
    try {
      await dataService.upsertCustomer(customer);
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert("Failed to synchronize client profile to cloud.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Permanently wipe this client profile from the enterprise registry?")) {
      await dataService.deleteCustomer(id);
      loadData();
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Retrieving CRM Registry...</p>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Client CRM</h1>
          <p className="text-slate-500 font-medium">Manage enterprise relationships and credit parameters.</p>
        </div>
        <button 
          onClick={() => { setEditingCustomer(null); setIsModalOpen(true); }} 
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          <span>👤</span> Register New Client
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b border-slate-100">
                <th className="p-6">Client Identity</th>
                <th className="p-6">Contact Channels</th>
                <th className="p-6">Credit Limit</th>
                <th className="p-6">Advance Balance</th>
                <th className="p-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length > 0 ? customers.map(c => (
                <tr key={c.id} className="hover:bg-slate-50 group transition-all">
                  <td className="p-6">
                    <div className="font-black text-slate-900 text-sm tracking-tight">{c.name}</div>
                    <div className="text-[10px] text-indigo-600 font-black tracking-widest mt-0.5">ID: {c.id.slice(0,8).toUpperCase()}</div>
                  </td>
                  <td className="p-6">
                    <div className="text-xs font-bold text-slate-700">{c.email || 'No Email'}</div>
                    <div className="text-[10px] font-medium text-slate-400 mt-1 tracking-wider">{c.phone || 'No Phone'}</div>
                  </td>
                  <td className="p-6">
                    <span className="px-3 py-1 bg-blue-50 text-blue-700 border border-blue-100 rounded-lg text-xs font-black">
                      ${c.creditLimit.toLocaleString()}
                    </span>
                  </td>
                  <td className="p-6">
                    <span className={`px-3 py-1 rounded-lg text-xs font-black border ${
                      c.advanceBalance > 0 ? 'bg-emerald-50 text-emerald-700 border-emerald-100' : 'bg-slate-50 text-slate-400 border-slate-100'
                    }`}>
                      ${c.advanceBalance.toLocaleString()}
                    </span>
                  </td>
                  <td className="p-6 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => { setEditingCustomer(c); setIsModalOpen(true); }} className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center hover:bg-indigo-600 hover:text-white transition-all shadow-sm border border-indigo-100">✏️</button>
                      <button onClick={() => handleDelete(c.id)} className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all shadow-sm border border-rose-100">🗑️</button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={5} className="p-20 text-center text-slate-400 italic text-xs font-black uppercase tracking-widest">No client records found in cloud database.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-[3rem] p-10 max-w-lg w-full shadow-2xl animate-in zoom-in duration-300 relative overflow-hidden">
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 blur-[50px] -mr-16 -mt-16"></div>
            
            <div className="relative z-10">
              <div className="text-center mb-8">
                <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl flex items-center justify-center text-3xl mx-auto mb-4 border border-indigo-100 shadow-sm">
                  {editingCustomer ? '✏️' : '👤'}
                </div>
                <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                  {editingCustomer ? 'Update Profile' : 'Register Client'}
                </h3>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">Enterprise CRM v2.1</p>
              </div>

              <div className="space-y-6">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Legal Name / Organization</label>
                  <input name="name" required placeholder="e.g. Acme Corporation" defaultValue={editingCustomer?.name} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:bg-white focus:border-indigo-600 transition-all shadow-sm" />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Email Address</label>
                    <input name="email" type="email" placeholder="billing@client.com" defaultValue={editingCustomer?.email} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium outline-none focus:bg-white focus:border-indigo-600 transition-all shadow-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Contact Phone</label>
                    <input name="phone" placeholder="+1 (555) 000-0000" defaultValue={editingCustomer?.phone} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-medium outline-none focus:bg-white focus:border-indigo-600 transition-all shadow-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 p-6 bg-slate-50 border border-slate-100 rounded-3xl">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Credit Limit ($)</label>
                    <input name="creditLimit" type="number" defaultValue={editingCustomer?.creditLimit || 1000} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-indigo-600 font-black text-center outline-none focus:border-indigo-600 transition-all shadow-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Advance Bal ($)</label>
                    <input name="advance" type="number" defaultValue={editingCustomer?.advanceBalance || 0} className="w-full p-3 bg-white border border-slate-200 rounded-xl text-emerald-600 font-black text-center outline-none focus:border-indigo-600 transition-all shadow-sm" />
                  </div>
                </div>
              </div>

              <div className="flex gap-4 pt-10">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 py-4 bg-slate-50 text-slate-500 rounded-2xl font-bold uppercase tracking-widest text-[10px] hover:bg-slate-100 transition-all border border-slate-100 shadow-sm">Abort</button>
                <button 
                  type="submit" 
                  disabled={isSubmitting}
                  className="flex-1 py-4 bg-indigo-600 text-white rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-xl shadow-indigo-600/20 hover:bg-indigo-700 transition-all disabled:opacity-50"
                >
                  {isSubmitting ? 'Syncing...' : 'Save Profile'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Customers;
