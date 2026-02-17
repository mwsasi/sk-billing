
import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { alertService, AppAlert } from '../services/AlertService';

const navItems = [
  { name: 'Overview', path: '/', icon: '🏮', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Stock', path: '/inventory', icon: '💎', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Supply', path: '/purchasing', icon: '🛰️', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Billing', path: '/invoicing', icon: '💳', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Costs', path: '/expenses', icon: '📉', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Clients', path: '/customers', icon: '👤', roles: ['Admin', 'Editor', 'Viewer'] },
  { name: 'Analytics', path: '/reports', icon: '🔮', roles: ['Admin', 'Editor', 'Viewer'] },
];

const Sidebar = () => {
  const location = useLocation();
  const { user } = useAuth();
  
  const filteredNavItems = navItems.filter(item => 
    user?.role && item.roles.includes(user.role)
  );
  
  return (
    <div className="w-64 bg-white border-r border-slate-200 h-screen fixed left-0 top-0 flex flex-col z-50">
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-tr from-indigo-600 to-indigo-400 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
          <span className="text-white font-black">SK</span>
        </div>
        <div>
          <h1 className="text-lg font-black tracking-tighter text-slate-900">SK CLOUD</h1>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Enterprise ERP</p>
        </div>
      </div>
      
      <nav className="flex-1 px-4 space-y-1 mt-4">
        {filteredNavItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${
                isActive 
                  ? 'bg-indigo-50 text-indigo-600 border-l-4 border-indigo-600' 
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className={`text-xl transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-110'}`}>
                {item.icon}
              </span>
              <span className="font-bold text-sm tracking-tight">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-6">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-indigo-600 text-xs font-bold shadow-sm">
              {user?.role[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-slate-900 truncate">{user?.name}</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{user?.role}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Header = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [alerts, setAlerts] = useState<AppAlert[]>([]);

  useEffect(() => {
    const updateAlerts = () => setAlerts(alertService.getAlerts());
    updateAlerts();
    window.addEventListener('sk-alert-triggered', updateAlerts);
    window.addEventListener('sk-alerts-updated', updateAlerts);
    return () => {
      window.removeEventListener('sk-alert-triggered', updateAlerts);
      window.removeEventListener('sk-alerts-updated', updateAlerts);
    };
  }, []);

  const unreadCount = alerts.filter(a => !a.isRead).length;

  return (
    <header className="h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200 sticky top-0 z-40 flex items-center justify-between px-10 ml-64">
      <div className="flex items-center gap-4">
        <div className="h-8 w-[1px] bg-slate-200 mx-2 hidden lg:block"></div>
        <div className="text-xs font-medium text-slate-500 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"></span>
          Cloud System Online
        </div>
      </div>

      <div className="flex items-center gap-8">
        <div className="relative group">
          <button className="text-slate-400 hover:text-slate-900 transition-colors relative">
            <span className="text-2xl">🔔</span>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 rounded-full text-[9px] font-black text-white flex items-center justify-center shadow-lg shadow-indigo-600/30">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        <button 
          onClick={() => { logout(); navigate('/login'); }}
          className="bg-slate-50 hover:bg-slate-100 border border-slate-200 px-6 py-2.5 rounded-xl text-xs font-bold text-slate-600 transition-all flex items-center gap-2"
        >
          <span>🚪</span> Sign Out
        </button>
      </div>
    </header>
  );
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <Header />
      <main className="ml-64 p-10">
        {children}
      </main>
    </div>
  );
};

export default Layout;
