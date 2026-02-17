
import React, { useEffect, useState } from 'react';
import { geminiService } from '../services/gemini';
import { dataService } from '../services/DataService';
import { Product, Invoice, Expense, PurchaseOrder } from '../types';

const StatCard = ({ title, value, subtext, gradient, icon, isNegative }: any) => (
  <div className="relative group overflow-hidden bg-white border border-slate-200 p-8 rounded-[2rem] shadow-sm hover:shadow-md transition-all">
    <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${isNegative ? 'from-rose-500 to-red-600' : gradient} opacity-5 blur-[50px] group-hover:opacity-10 transition-opacity`}></div>
    <div className="relative z-10">
      <div className="flex justify-between items-start mb-4">
        <p className="text-[10px] font-black uppercase text-slate-400 tracking-[0.2em]">{title}</p>
        <span className={`text-2xl transition-opacity ${isNegative ? 'opacity-100 text-rose-500' : 'opacity-50 group-hover:opacity-100'}`}>{isNegative ? '⚠️' : icon}</span>
      </div>
      <h3 className={`text-4xl font-black tracking-tighter mb-1 ${isNegative ? 'text-rose-600' : 'text-slate-900'}`}>
        {value}
      </h3>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${isNegative ? 'text-rose-400' : 'text-slate-500'}`}>{subtext}</p>
    </div>
  </div>
);

const Dashboard = () => {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [insights, setInsights] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);

  // Unified Financial Logic
  const totalSales = invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalReceivables = invoices.reduce((sum, inv) => sum + (inv.totalAmount - inv.paidAmount), 0);
  
  const generalExpensesTotal = expenses.reduce((sum, exp) => sum + exp.amount, 0);
  const inventoryProcurementTotal = purchaseOrders.reduce((sum, po) => sum + po.totalCost, 0);
  const totalExpenses = generalExpensesTotal + inventoryProcurementTotal;
  
  const netProfit = totalSales - totalExpenses;
  const isLoss = netProfit < 0;
  const profitMargin = totalSales > 0 ? (netProfit / totalSales) * 100 : 0;
  
  const totalStockItems = products.length;

  useEffect(() => {
    const load = async () => {
      try {
        const [invs, prods, exps, pos] = await Promise.all([
          dataService.getInvoices(), 
          dataService.getProducts(),
          dataService.getExpenses(),
          dataService.getPurchaseOrders()
        ]);
        setInvoices(invs);
        setProducts(prods);
        setExpenses(exps);
        setPurchaseOrders(pos);
        
        setLoadingAI(true);
        const result = await geminiService.getInventoryInsights(prods, invs);
        
        if (result === "AI_ERROR_QUOTA") {
          setIsQuotaExceeded(true);
          setInsights(null);
        } else {
          setInsights(result);
          setIsQuotaExceeded(false);
        }
      } catch (err) {
        console.error("Dashboard Load Error:", err);
      } finally {
        setLoadingData(false);
        setLoadingAI(false);
      }
    };
    load();
  }, []);

  if (loadingData) return <div className="p-20 text-center animate-pulse text-slate-400 font-black uppercase tracking-widest text-xs">Accessing Cloud Core...</div>;

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Executive Dashboard</h1>
        <p className="text-slate-500 font-medium">Real-time enterprise metrics and AI-driven business intelligence.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <StatCard title="Gross Sales" value={`$${totalSales.toLocaleString()}`} subtext="Aggregated Revenue" gradient="from-blue-500 to-indigo-600" icon="💹" />
        <StatCard title="Total Expenses" value={`$${totalExpenses.toLocaleString()}`} subtext="OpEx + Procurement" gradient="from-rose-500 to-orange-600" icon="📉" />
        <StatCard title="Receivables" value={`$${totalReceivables.toLocaleString()}`} subtext="Pending Collection" gradient="from-fuchsia-500 to-pink-600" icon="⏳" />
        <StatCard title="Inventory" value={totalStockItems.toString()} subtext="SKU Diversity" gradient="from-emerald-500 to-teal-600" icon="📦" />
        <StatCard 
          title={isLoss ? "Net Loss" : "Net Profit"} 
          value={`$${Math.abs(netProfit).toLocaleString()}`} 
          subtext={`${profitMargin.toFixed(1)}% Margin`} 
          gradient="from-emerald-500 to-teal-600" 
          icon="⚡" 
          isNegative={isLoss}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-[2.5rem] p-10 shadow-sm">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-xl font-black text-slate-900">Recent Transactions</h3>
            <button className="text-[10px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 transition-colors">View All Archive</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="text-left text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                  <th className="pb-4">Reference</th>
                  <th className="pb-4">Customer</th>
                  <th className="pb-4 text-right">Volume</th>
                  <th className="pb-4 text-right">Protocol</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.slice(0, 5).map((inv) => (
                  <tr key={inv.id} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-5 font-bold text-indigo-600">{inv.id}</td>
                    <td className="py-5 text-slate-700 font-medium">{inv.customerName}</td>
                    <td className="py-5 text-right font-black text-slate-900">${inv.totalAmount.toLocaleString()}</td>
                    <td className="py-5 text-right">
                      <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                        inv.status === 'Paid' ? 'bg-emerald-100 text-emerald-700' : 'bg-orange-100 text-orange-700'
                      }`}>
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 blur-[100px] -mr-32 -mt-32"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-2xl border border-indigo-100">✨</div>
              <div>
                <h3 className="text-xl font-black text-slate-900 tracking-tight">AI Advisor</h3>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Gemini 3 Flash</p>
              </div>
            </div>
            
            {loadingAI ? (
              <div className="space-y-4 animate-pulse">
                <div className="h-4 bg-slate-100 rounded-full w-full"></div>
                <div className="h-4 bg-slate-100 rounded-full w-5/6"></div>
                <div className="h-4 bg-slate-100 rounded-full w-4/6"></div>
              </div>
            ) : isQuotaExceeded ? (
              <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100 text-center space-y-3">
                <p className="text-xl">⏳</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-800">API Quota Exhausted</p>
                <p className="text-xs text-amber-600 font-medium leading-relaxed">
                  The AI processing unit is currently over capacity. Please check back in a few minutes or upgrade your API plan.
                </p>
              </div>
            ) : (
              <div className="text-sm text-slate-600 leading-relaxed font-medium space-y-4">
                {insights ? insights.split('\n').map((line, i) => (
                  <p key={i}>{line}</p>
                )) : "Synchronizing business intelligence data..."}
              </div>
            )}
            
            <div className="mt-10 pt-10 border-t border-slate-100">
              <button 
                onClick={() => window.location.reload()}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-lg shadow-indigo-600/20 transition-all"
              >
                Refresh Insights
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
