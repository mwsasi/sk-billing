
import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';

const navItems = [
  { name: 'Dashboard', path: '/', icon: '📊' },
  { name: 'Inventory', path: '/inventory', icon: '📦' },
  { name: 'Purchasing', path: '/purchasing', icon: '🛒' },
  { name: 'Invoicing', path: '/invoicing', icon: '🧾' },
  { name: 'Customers', path: '/customers', icon: '👥' },
  { name: 'Reports', path: '/reports', icon: '📈' },
];

const Sidebar = () => {
  const location = useLocation();
  
  return (
    <div className="w-64 bg-slate-900 text-white min-h-screen fixed left-0 top-0 flex flex-col">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold tracking-tight text-blue-400">SK</h1>
        <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">Cloud ERP v1.0</p>
      </div>
      <nav className="flex-1 mt-6 px-4 space-y-2">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === item.path 
                ? 'bg-blue-600 text-white' 
                : 'hover:bg-slate-800 text-slate-300'
            }`}
          >
            <span className="text-xl">{item.icon}</span>
            <span className="font-medium">{item.name}</span>
          </Link>
        ))}
      </nav>
      <div className="p-4 bg-slate-800/50 m-4 rounded-xl border border-slate-700">
        <p className="text-xs text-slate-400">Subscription Status</p>
        <p className="text-sm font-semibold text-green-400">Active - Enterprise</p>
      </div>
    </div>
  );
};

const Header = () => {
  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-10 flex items-center justify-between px-8 ml-64">
      <div className="flex items-center gap-4">
        <h2 className="text-lg font-semibold text-gray-800">Welcome Back, Admin</h2>
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            <span className="text-xs font-medium text-gray-600">Cloud Sync Active</span>
        </div>
        <button className="text-gray-500 hover:text-blue-600">🔔</button>
        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold border border-blue-200">
          JD
        </div>
      </div>
    </header>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <Header />
      <main className="ml-64 p-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;
