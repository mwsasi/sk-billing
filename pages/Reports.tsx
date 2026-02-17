
import React, { useState, useEffect } from 'react';
import { dataService } from '../services/DataService';
import { Branch } from '../types';
import * as XLSX from 'xlsx';

type ReportTab = 'performance' | 'export';
type ExportType = 'invoices' | 'expenses' | 'inventory' | 'supply' | 'clients' | 'pnl' | 'master';

const Reports = () => {
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ReportTab>('performance');
  const [exporting, setExporting] = useState<ExportType | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await dataService.getAnalyticsSummary();
      setSummary(res);
    } finally {
      setLoading(false);
    }
  };

  const fetchDataForExport = async (type: ExportType) => {
    const now = new Date();
    const exportDate = now.toLocaleDateString();
    const exportTime = now.toLocaleTimeString();
    
    switch (type) {
      case 'pnl':
        const pnl = await dataService.getAnalyticsSummary();
        return [
          { "Category": "A. GROSS REVENUE", "Detail": "Total Invoice Value", "Amount": pnl.totalRevenue, "Export Date": exportDate, "Export Time": exportTime },
          { "Category": "B. COST OF GOODS", "Detail": "Inventory Procurement (POs)", "Amount": pnl.inventoryCosts, "Export Date": exportDate, "Export Time": exportTime },
          { "Category": "C. GROSS PROFIT", "Detail": "(A - B)", "Amount": pnl.totalRevenue - pnl.inventoryCosts, "Export Date": exportDate, "Export Time": exportTime },
          { "Category": "D. OPERATING EXPENSES", "Detail": "General Business Costs", "Amount": pnl.generalExpenses, "Export Date": exportDate, "Export Time": exportTime },
          { "Category": "E. NET PROFIT / LOSS", "Detail": "Final Bottom Line", "Amount": pnl.profit, "Export Date": exportDate, "Export Time": exportTime },
          { "Category": "F. ASSET VALUATION", "Detail": "Current Stock at Cost", "Amount": pnl.stockValue, "Export Date": exportDate, "Export Time": exportTime }
        ];
      case 'inventory':
        const prodRes = await dataService.getProducts();
        return prodRes.map(p => ({ 
          "Export Date": exportDate,
          "Export Time": exportTime,
          "Product Information": `${p.name} [${p.sku}]`, 
          "Brand / Category": `${p.brand || 'N/A'} / ${p.category || 'N/A'}`, 
          "Main Stock": p.stockLevels?.[Branch.MAIN] || 0,
          "Branches": (p.stockLevels?.[Branch.BRANCH_A] || 0) + (p.stockLevels?.[Branch.BRANCH_B] || 0),
          "Pricing": `Cost: $${p.costPrice} | Retail: $${p.sellingPrice}`
        }));
      case 'supply':
        const poRes = await dataService.getPurchaseOrders();
        return poRes.map(po => ({
          "Export Date": exportDate,
          "Export Time": exportTime,
          "PO Reference": po.id,
          "Supplier": po.supplierName,
          "Date": po.date,
          "Branch": po.branch,
          "Investment": po.totalCost,
          "Status": po.status
        }));
      case 'invoices':
        const invRes = await dataService.getInvoices();
        return invRes.map(i => ({ 
          "Export Date": exportDate,
          "Export Time": exportTime,
          "Inv #": i.id, 
          "Customer": i.customerName, 
          "Amount": i.totalAmount, 
          "Balance": i.totalAmount - i.paidAmount,
          "Files": i.attachmentSignedUrl || "No Attachment",
          "Status": i.status
        }));
      case 'expenses':
        const expRes = await dataService.getExpenses();
        return expRes.map(e => ({ 
          "Export Date": exportDate,
          "Export Time": exportTime,
          "Description": e.description, 
          "Category": e.category, 
          "Origin Date": e.date, 
          "Assigned Branch": e.branch,
          "Amount": e.amount
        }));
      case 'clients':
        const custRes = await dataService.getCustomers();
        return custRes.map(c => ({
          "Export Date": exportDate,
          "Export Time": exportTime,
          "Name": c.name,
          "Contact": `${c.email} / ${c.phone}`,
          "Credit Limit": c.creditLimit,
          "Advance Bal": c.advanceBalance
        }));
      default:
        return [];
    }
  };

  const handleExport = async (type: ExportType) => {
    setExporting(type);
    try {
      const wb = XLSX.utils.book_new();

      if (type === 'master') {
        const [stock, supply, billing, cost, clients, pnl] = await Promise.all([
          fetchDataForExport('inventory'),
          fetchDataForExport('supply'),
          fetchDataForExport('invoices'),
          fetchDataForExport('expenses'),
          fetchDataForExport('clients'),
          fetchDataForExport('pnl')
        ]);

        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pnl), 'Profit and Loss');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stock), 'Stock');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(supply), 'Supply');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billing), 'Billing');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cost), 'Cost');
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(clients), 'Clients');

        XLSX.writeFile(wb, `SK_Enterprise_Master_${new Date().toISOString().split('T')[0]}.xlsx`);
      } else {
        const data = await fetchDataForExport(type);
        if (data.length === 0) {
          alert("No records found for extraction.");
          return;
        }
        
        const sheetName = type === 'pnl' ? 'PNL_Statement' : (type.charAt(0).toUpperCase() + type.slice(1));
        XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), sheetName);
        XLSX.writeFile(wb, `SK_${sheetName}_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
      }
    } catch (err) {
      console.error("Export Error:", err);
      alert("Extraction failed. Connection to cloud data core interrupted.");
    } finally {
      setExporting(null);
    }
  };

  if (loading) return (
    <div className="p-20 text-center flex flex-col items-center gap-4">
      <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Syncing Intelligence Core...</p>
    </div>
  );

  return (
    <div className="space-y-10 animate-in fade-in duration-700">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight">Analytics & Intelligence</h1>
          <p className="text-slate-500 font-medium">Enterprise metrics and multi-module Excel extraction.</p>
        </div>

        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 flex gap-1 shadow-sm">
          <button 
            onClick={() => setActiveTab('performance')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeTab === 'performance' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-slate-900'
            }`}
          >
            Performance
          </button>
          <button 
            onClick={() => setActiveTab('export')}
            className={`px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeTab === 'export' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-slate-400 hover:text-slate-900'
            }`}
          >
            Export Center
          </button>
        </div>
      </div>

      {activeTab === 'performance' ? (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 group hover:border-indigo-200 transition-colors">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Revenue</p>
              <h2 className="text-3xl font-black text-indigo-600 tracking-tighter">${summary.totalRevenue.toLocaleString()}</h2>
            </div>
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 group hover:border-rose-200 transition-colors">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Total Expenses</p>
              <h2 className="text-3xl font-black text-rose-600 tracking-tighter">${summary.totalExpenses.toLocaleString()}</h2>
            </div>
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 group hover:border-emerald-200 transition-colors">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Net Profit / Loss</p>
              <h2 className={`text-3xl font-black tracking-tighter ${summary.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                ${Math.abs(summary.profit).toLocaleString()}
                <span className="text-xs ml-1 font-bold">{summary.profit >= 0 ? '(Profit)' : '(Loss)'}</span>
              </h2>
            </div>
            <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 group hover:border-purple-200 transition-colors">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Stock Valuation</p>
              <h2 className="text-3xl font-black text-purple-600 tracking-tighter">${summary.stockValue.toLocaleString()}</h2>
            </div>
          </div>

          <div className="bg-slate-900 text-white p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-10">
              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/20 text-blue-400 rounded-lg text-[9px] font-black uppercase tracking-[0.2em] border border-blue-500/30">
                  Cloud Audit Active
                </div>
                <h3 className="text-4xl font-black tracking-tighter leading-none">Enterprise Health Check</h3>
                <p className="text-slate-400 max-w-md leading-relaxed font-medium">
                  Operating margin optimized at <span className="text-blue-400 font-black">{summary.totalRevenue > 0 ? ((summary.profit / summary.totalRevenue) * 100).toFixed(1) : 0}%</span>. 
                  Efficiency is within enterprise target parameters for current fiscal cycle.
                </p>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="w-40 h-40 bg-gradient-to-tr from-indigo-600 to-blue-500 rounded-full flex items-center justify-center border-8 border-slate-800 shadow-2xl">
                  <span className="text-5xl font-black italic tracking-tighter">{summary.profit >= 0 ? 'A+' : 'C'}</span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">System Rating</p>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -mr-64 -mt-64"></div>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
          {/* Master Export Hero */}
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[3rem] p-12 text-white shadow-2xl shadow-indigo-600/20 flex flex-col md:flex-row items-center justify-between gap-8 group">
            <div className="space-y-4 max-w-lg">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-2xl backdrop-blur-md border border-white/20">💎</div>
              <h2 className="text-3xl font-black tracking-tight">Enterprise Master Excel</h2>
              <p className="text-indigo-100 text-sm font-medium leading-relaxed">
                Compile all business sectors—P&L Statement, Stock, Supply, Billing, Cost, and Clients—into a single multi-sheet Excel document.
              </p>
            </div>
            <button 
              onClick={() => handleExport('master')}
              disabled={!!exporting}
              className="bg-white text-indigo-600 px-10 py-5 rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-black/10 hover:scale-105 active:scale-95 transition-all flex items-center gap-3 disabled:opacity-50"
            >
              {exporting === 'master' ? (
                <span className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <><span>📦</span> Export All Modules</>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { id: 'pnl', title: 'P&L Statement', icon: '⚖️', desc: 'Revenue, COGS, Gross Profit, OpEx, and final Net Profit/Loss analysis.' },
              { id: 'inventory', title: 'Stock Manifest', icon: '📦', desc: 'Date, Time, Product Info, Brand/Category, Main Stock, Branches, Pricing.' },
              { id: 'supply', title: 'Supply Chain', icon: '🛰️', desc: 'Date, Time, PO Ref, Supplier, Date, Branch, Investment, Status.' },
              { id: 'invoices', title: 'Billing Archive', icon: '🧾', desc: 'Date, Time, Inv #, Customer, Amount, Balance, Files, Status.' },
              { id: 'expenses', title: 'Cost Ledger', icon: '📉', desc: 'Date, Time, Description, Category, Origin Date, Assigned Branch, Amount.' },
              { id: 'clients', title: 'Client CRM', icon: '👤', desc: 'Date, Time, Name, Contact, Credit Limit, Advance Bal.' }
            ].map((card) => (
              <div key={card.id} className="bg-white border border-slate-200 rounded-[2.5rem] p-10 flex flex-col items-center text-center space-y-6 shadow-sm hover:shadow-md transition-all group">
                <div className={`w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-4xl border border-slate-100 transition-colors ${card.id === 'pnl' ? 'group-hover:bg-emerald-50 group-hover:border-emerald-100' : 'group-hover:bg-indigo-50 group-hover:border-indigo-100'}`}>
                  {card.icon}
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-slate-900 tracking-tight">{card.title}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest leading-relaxed px-4">{card.desc}</p>
                </div>
                <button 
                  onClick={() => handleExport(card.id as ExportType)}
                  disabled={!!exporting}
                  className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                    card.id === 'pnl' 
                    ? 'bg-emerald-50 hover:bg-emerald-600 text-emerald-600 hover:text-white border-emerald-100 hover:border-emerald-600' 
                    : 'bg-slate-50 hover:bg-indigo-600 text-slate-500 hover:text-white border border-slate-100 hover:border-indigo-600'
                  }`}
                >
                  {exporting === card.id ? (
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></span>
                  ) : (
                    <><span>📥</span> Export Sheet</>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;
