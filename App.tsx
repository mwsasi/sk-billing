
import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Billing from './pages/Billing';
import Purchasing from './pages/Purchasing';

// Placeholder components for other pages
const Placeholder = ({ name }: { name: string }) => (
  <div className="flex flex-col items-center justify-center h-96 bg-gray-50 border-2 border-dashed border-gray-200 rounded-3xl">
    <div className="text-6xl mb-4">🚧</div>
    <h1 className="text-2xl font-bold text-gray-400">{name} Module</h1>
    <p className="text-gray-400">This feature is currently under construction.</p>
  </div>
);

const App: React.FC = () => {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/purchasing" element={<Purchasing />} />
          <Route path="/invoicing" element={<Billing />} />
          <Route path="/customers" element={<Placeholder name="Customer CRM" />} />
          <Route path="/reports" element={<Placeholder name="Reporting & P&L" />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
};

export default App;
