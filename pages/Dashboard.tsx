
import React, { useEffect, useState } from 'react';
import { MOCK_INVOICES, MOCK_PRODUCTS } from '../constants';
import { geminiService } from '../services/gemini';

const StatCard = ({ title, value, subtext, color }: any) => (
  <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
    <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
    <h3 className={`text-3xl font-bold ${color}`}>{value}</h3>
    <p className="text-xs text-gray-400 mt-2">{subtext}</p>
  </div>
);

const Dashboard = () => {
  const [insights, setInsights] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const totalSales = MOCK_INVOICES.reduce((sum, inv) => sum + inv.totalAmount, 0);
  const totalReceivables = MOCK_INVOICES.reduce((sum, inv) => sum + (inv.totalAmount - inv.paidAmount), 0);
  const totalStockItems = MOCK_PRODUCTS.length;

  const fetchInsights = async () => {
    setLoading(true);
    const result = await geminiService.getInventoryInsights(MOCK_PRODUCTS, MOCK_INVOICES);
    setInsights(result || "No insights available.");
    setLoading(false);
  };

  useEffect(() => {
    fetchInsights();
  }, []);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Sales" 
          value={`$${totalSales.toLocaleString()}`} 
          subtext="+12% from last month" 
          color="text-blue-600"
        />
        <StatCard 
          title="Total Receivables" 
          value={`$${totalReceivables.toLocaleString()}`} 
          subtext="3 invoices overdue" 
          color="text-orange-600"
        />
        <StatCard 
          title="Products Catalog" 
          value={totalStockItems.toString()} 
          subtext="Across 3 branches" 
          color="text-purple-600"
        />
        <StatCard 
          title="Profit Margin" 
          value="32.5%" 
          subtext="Average across products" 
          color="text-green-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-800">Recent Invoices</h3>
            <button className="text-blue-600 text-sm font-semibold hover:underline">View All</button>
          </div>
          <table className="w-full">
            <thead>
              <tr className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wider border-b border-gray-100 pb-4">
                <th className="pb-4">Invoice #</th>
                <th className="pb-4">Customer</th>
                <th className="pb-4">Amount</th>
                <th className="pb-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {MOCK_INVOICES.map((inv) => (
                <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-4 font-medium text-gray-700">{inv.id}</td>
                  <td className="py-4 text-gray-600">{inv.customerName}</td>
                  <td className="py-4 font-semibold">${inv.totalAmount.toLocaleString()}</td>
                  <td className="py-4">
                    <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      inv.status === 'Paid' ? 'bg-green-100 text-green-700' : 
                      inv.status === 'Partial' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-slate-900 text-white p-8 rounded-2xl shadow-xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          <div className="flex items-center gap-3 mb-6">
            <span className="text-2xl">✨</span>
            <h3 className="text-xl font-bold">Gemini AI Advisor</h3>
          </div>
          
          {loading ? (
            <div className="space-y-4 animate-pulse">
              <div className="h-4 bg-slate-800 rounded w-3/4"></div>
              <div className="h-4 bg-slate-800 rounded w-full"></div>
              <div className="h-4 bg-slate-800 rounded w-5/6"></div>
            </div>
          ) : (
            <div className="space-y-4 text-slate-300 leading-relaxed text-sm">
              {insights ? (
                <p>{insights}</p>
              ) : (
                <p>Ready to analyze your business performance.</p>
              )}
              <button 
                onClick={fetchInsights}
                className="mt-6 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-semibold transition-all shadow-lg shadow-blue-900/40 text-xs uppercase tracking-widest"
              >
                Refresh Analysis
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
