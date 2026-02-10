
import React, { useState } from 'react';
import { MOCK_INVOICES, MOCK_CUSTOMERS } from '../constants';
import { Invoice, PaymentStatus } from '../types';

const Billing = () => {
  const [invoices, setInvoices] = useState<Invoice[]>(MOCK_INVOICES);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState(0);

  const handleOpenPayment = (inv: Invoice) => {
    setSelectedInvoice(inv);
    setShowPaymentModal(true);
    setPaymentAmount(inv.totalAmount - inv.paidAmount);
  };

  const submitPayment = () => {
    if (!selectedInvoice) return;
    
    const updatedInvoices = invoices.map(inv => {
      if (inv.id === selectedInvoice.id) {
        const newPaid = inv.paidAmount + paymentAmount;
        let newStatus: PaymentStatus = PaymentStatus.PARTIAL;
        if (newPaid >= inv.totalAmount) newStatus = PaymentStatus.PAID;
        if (newPaid === 0) newStatus = PaymentStatus.UNPAID;

        return {
          ...inv,
          paidAmount: newPaid,
          status: newStatus,
          payments: [
            ...inv.payments,
            { id: Date.now().toString(), amount: paymentAmount, date: new Date().toISOString(), method: 'Manual Entry' }
          ]
        };
      }
      return inv;
    });

    setInvoices(updatedInvoices);
    setShowPaymentModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Billing & Invoices</h1>
          <p className="text-gray-500 text-sm">Manage receivables, part-payments, and overdue accounts.</p>
        </div>
        <button className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-700 shadow-md transition-all">
          Create New Invoice
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full border-collapse">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <th className="p-5">Invoice #</th>
              <th className="p-5">Customer</th>
              <th className="p-5">Date / Due</th>
              <th className="p-5">Total</th>
              <th className="p-5">Paid</th>
              <th className="p-5">Balance</th>
              <th className="p-5">Status</th>
              <th className="p-5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {invoices.map(inv => (
              <tr key={inv.id} className="hover:bg-gray-50/50 transition-colors">
                <td className="p-5 font-bold text-blue-600">{inv.id}</td>
                <td className="p-5 text-gray-800 font-medium">{inv.customerName}</td>
                <td className="p-5">
                  <div className="flex flex-col">
                    <span className="text-sm text-gray-600">{inv.date}</span>
                    <span className="text-[10px] text-red-400">Due: {inv.dueDate}</span>
                  </div>
                </td>
                <td className="p-5 font-bold">${inv.totalAmount.toLocaleString()}</td>
                <td className="p-5 text-green-600">${inv.paidAmount.toLocaleString()}</td>
                <td className="p-5 text-orange-600 font-bold">
                  ${(inv.totalAmount - inv.paidAmount).toLocaleString()}
                </td>
                <td className="p-5">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                    inv.status === PaymentStatus.PAID ? 'bg-green-100 text-green-700' :
                    inv.status === PaymentStatus.PARTIAL ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {inv.status}
                  </span>
                </td>
                <td className="p-5">
                  <button 
                    onClick={() => handleOpenPayment(inv)}
                    disabled={inv.status === PaymentStatus.PAID}
                    className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-all ${
                      inv.status === PaymentStatus.PAID 
                      ? 'border-gray-100 text-gray-300 cursor-not-allowed' 
                      : 'border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white'
                    }`}
                  >
                    Add Payment
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showPaymentModal && selectedInvoice && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">Record Payment</h3>
              <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl">&times;</button>
            </div>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-xl">
                <p className="text-xs text-gray-500 uppercase font-bold tracking-widest mb-1">Invoice Info</p>
                <div className="flex justify-between font-semibold">
                  <span>{selectedInvoice.id}</span>
                  <span className="text-gray-400">{selectedInvoice.customerName}</span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Amount ($)</label>
                <input 
                  type="number" 
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:outline-none"
                />
                <p className="text-xs text-orange-500 mt-2 font-medium italic">Max Balance: ${(selectedInvoice.totalAmount - selectedInvoice.paidAmount).toLocaleString()}</p>
              </div>

              <div className="pt-4 flex gap-4">
                <button 
                  onClick={() => setShowPaymentModal(false)}
                  className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button 
                  onClick={submitPayment}
                  className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 shadow-lg shadow-blue-200"
                >
                  Save Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Billing;
