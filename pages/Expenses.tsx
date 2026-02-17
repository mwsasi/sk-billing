
import React, { useState, useEffect } from 'react';
import { Expense, ExpenseCategory, Branch, PurchaseOrder } from '../types';
import { dataService } from '../services/DataService';

const Expenses = () => {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [expData, poData] = await Promise.all([
        dataService.getExpenses(),
        dataService.getPurchaseOrders()
      ]);
      setExpenses(expData);
      setPurchaseOrders(poData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddExpense = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const fd = new FormData(e.currentTarget);
    const expense: Partial<Expense> = {
      description: fd.get('description') as string,
      amount: Number(fd.get('amount')),
      category: fd.get('category') as ExpenseCategory,
      branch: fd.get('branch') as Branch,
      date: fd.get('date') as string || new Date().toISOString().split('T')[0]
    };
    try {
      await dataService.createExpense(expense);
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert("Encryption error: Could not synchronize cost data.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Permanently wipe this cost record from the ledger?")) {
      await dataService.deleteExpense(id);
      loadData();
    }
  };

  // Sync with Dashboard: Total Outflow = General Expenses + Purchase Orders
  const totalOpEx = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalProcurement = purchaseOrders.reduce((sum, po) => sum + po.totalCost, 0);
  const totalGlobalOutflow = totalOpEx + totalProcurement;

  // Monthly breakdown for context
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();

  const monthlyOpEx = expenses
    .filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, e) => sum + e.amount, 0);

  const monthlyProcurement = purchaseOrders
    .filter(po => {
      const d = new Date(po.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    })
    .reduce((sum, po) => sum + po.totalCost, 0);

  const totalMonthlyOutflow = monthlyOpEx + monthlyProcurement;

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Retrieving Cost Ledger...</p>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Financial Outflow</h1>
          <p className="text-slate-500 font-medium">Monitoring total operational burn and asset procurement costs.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] shadow-lg shadow-indigo-600/20 transition-all flex items-center gap-2"
        >
          <span className="text-xl">📉</span> Log New Cost
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 blur-[50px] group-hover:bg-indigo-100 transition-all"></div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-2">Total Financial Outflow</p>
          <h2 className="text-4xl font-black text-indigo-600 tracking-tighter">${totalGlobalOutflow.toLocaleString()}</h2>
          <p className="text-[9px] text-slate-400 font-bold uppercase mt-2 tracking-widest">Exps: ${totalOpEx.toLocaleString()} | POs: ${totalProcurement.toLocaleString()}</p>
        </div>
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 blur-[50px] group-hover:bg-emerald-100 transition-all"></div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-2">Monthly Combined Burn</p>
          <h2 className="text-4xl font-black text-emerald-600 tracking-tighter">${totalMonthlyOutflow.toLocaleString()}</h2>
          <p className="text-[9px] text-slate-400 font-bold uppercase mt-2 tracking-widest">Current Fiscal Month</p>
        </div>
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200 shadow-sm relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-rose-50 blur-[50px] group-hover:bg-rose-100 transition-all"></div>
          <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em] mb-2">OpEx (General Costs)</p>
          <h2 className="text-4xl font-black text-rose-600 tracking-tighter">${totalOpEx.toLocaleString()}</h2>
          <p className="text-[9px] text-slate-400 font-bold uppercase mt-2 tracking-widest">Excluding Procurement</p>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
           <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">OpEx Transaction Ledger</h3>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest bg-slate-50 border-b border-slate-100">
              <th className="p-6">Description</th>
              <th className="p-6">Category</th>
              <th className="p-6">Origin Date</th>
              <th className="p-6">Assigned Branch</th>
              <th className="p-6 text-right">Amount</th>
              <th className="p-6"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {expenses.length > 0 ? expenses.map(exp => (
              <tr key={exp.id} className="hover:bg-slate-50 group transition-all">
                <td className="p-6">
                  <p className="font-bold text-slate-700 text-sm tracking-tight">{exp.description}</p>
                </td>
                <td className="p-6">
                  <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                    exp.category === ExpenseCategory.RENT ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                    exp.category === ExpenseCategory.SALARIES ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' :
                    exp.category === ExpenseCategory.MARKETING ? 'bg-blue-100 text-blue-700 border border-blue-200' :
                    exp.category === ExpenseCategory.UTILITIES ? 'bg-orange-100 text-orange-700 border border-orange-200' :
                    'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {exp.category}
                  </span>
                </td>
                <td className="p-6 text-slate-500 text-xs font-medium">{exp.date}</td>
                <td className="p-6 text-slate-400 text-[10px] font-black uppercase tracking-tighter">{exp.branch}</td>
                <td className="p-6 text-right font-black text-slate-900 text-lg">${exp.amount.toLocaleString()}</td>
                <td className="p-6 text-right">
                  <button onClick={() => handleDelete(exp.id)} className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all opacity-0 group-hover:opacity-100 shadow-sm border border-rose-100">🗑️</button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={6} className="p-20 text-center text-slate-400 italic text-xs font-black uppercase tracking-widest">No cost data available in cloud.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <form onSubmit={handleAddExpense} className="bg-white border border-slate-200 rounded-[3rem] p-10 max-w-lg w-full shadow-2xl animate-in zoom-in duration-300">
            <div className="text-center space-y-2 mb-8">
              <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-3xl border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-4 shadow-sm">📉</div>
              <h3 className="text-2xl font-black text-slate-900 tracking-tight">Commit Expenditure</h3>
              <p className="text-xs text-slate-400 font-medium uppercase tracking-widest">Permanent Cost Injection</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Description</label>
                <input name="description" required placeholder="e.g. AWS Cloud Instance Reservation" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all shadow-sm" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Volume ($)</label>
                  <input name="amount" type="number" step="0.01" required placeholder="0.00" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-black outline-none focus:border-indigo-600 transition-all shadow-sm" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Execution Date</label>
                  <input name="date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all shadow-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Category</label>
                  <select name="category" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all appearance-none shadow-sm">
                    {Object.values(ExpenseCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-2">Terminal Branch</label>
                  <select name="branch" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-slate-900 font-bold outline-none focus:border-indigo-600 transition-all appearance-none shadow-sm">
                    {Object.values(Branch).map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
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
                {isSubmitting ? 'Syncing...' : 'Finalize Ledger Entry'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Expenses;
