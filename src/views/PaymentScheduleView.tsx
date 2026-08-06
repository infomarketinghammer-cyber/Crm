import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { 
  FileText, Search, DollarSign, Calendar, AlertCircle, CheckCircle2, ChevronRight, X, Clock
} from 'lucide-react';
import { Booking, PaymentMilestone } from '../types';

export const PaymentScheduleView: React.FC = () => {
  const { state, updateRecord, showToast } = useCRM();

  // Dual tab state
  const [activeTab, setActiveTab] = useState<'collections' | 'per-booking'>('collections');

  // Search filter inside global collections tab
  const [globalSearch, setGlobalSearch] = useState('');
  const [showOverdueOnly, setShowOverdueOnly] = useState(false);

  // Per booking state
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [bookingSearch, setBookingSearch] = useState('');

  // Record Payment Dialog state
  const [paymentModal, setPaymentModal] = useState<{
    booking: Booking;
    milestone: PaymentMilestone;
  } | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'Cheque' | 'NEFT' | 'UPI' | 'Card'>('NEFT');
  const [paymentRef, setPaymentRef] = useState('');

  // Today string for overdue checking
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // --- COMPUTE GLOBAL COLLECTIONS DUE ---
  const collectionsDue = useMemo(() => {
    const list: Array<{
      booking: Booking;
      milestone: PaymentMilestone;
      isOverdue: boolean;
    }> = [];

    state.bookings.forEach(booking => {
      if (booking.status === 'Cancelled') return;
      
      const schedule = booking.paymentSchedule || [];
      schedule.forEach(milestone => {
        // A milestone is due if there's still a balance
        const balance = milestone.balance !== undefined ? milestone.balance : (milestone.amount - milestone.received);
        if (balance > 0) {
          const isOverdue = milestone.dueDate < todayStr;
          list.push({
            booking,
            milestone,
            isOverdue
          });
        }
      });
    });

    // Sort: Overdue first, then by due date
    return list.sort((a, b) => {
      if (a.isOverdue && !b.isOverdue) return -1;
      if (!a.isOverdue && b.isOverdue) return 1;
      return a.milestone.dueDate.localeCompare(b.milestone.dueDate);
    });
  }, [state.bookings, todayStr]);

  // Filter global collections
  const filteredCollections = useMemo(() => {
    return collectionsDue.filter(item => {
      const matchSearch = 
        item.booking.customerName.toLowerCase().includes(globalSearch.toLowerCase()) ||
        item.booking.id.toLowerCase().includes(globalSearch.toLowerCase()) ||
        item.booking.projectName.toLowerCase().includes(globalSearch.toLowerCase()) ||
        item.milestone.name.toLowerCase().includes(globalSearch.toLowerCase());
      
      const matchOverdue = !showOverdueOnly || item.isOverdue;

      return matchSearch && matchOverdue;
    });
  }, [collectionsDue, globalSearch, showOverdueOnly]);

  // --- PER BOOKING SELECTOR MEMOS ---
  const activeBookings = useMemo(() => {
    return state.bookings.filter(b => b.status !== 'Cancelled');
  }, [state.bookings]);

  const filteredBookingDropdown = useMemo(() => {
    if (!bookingSearch.trim()) return [];
    return activeBookings.filter(b => 
      b.customerName.toLowerCase().includes(bookingSearch.toLowerCase()) ||
      b.id.toLowerCase().includes(bookingSearch.toLowerCase()) ||
      b.unitNumber.includes(bookingSearch)
    );
  }, [activeBookings, bookingSearch]);

  const selectedBooking = useMemo(() => {
    return state.bookings.find(b => b.id === selectedBookingId);
  }, [state.bookings, selectedBookingId]);

  // --- RECORD PAYMENT HANDLER ---
  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal || paymentAmount <= 0) {
      showToast('Please specify a valid payment amount.', 'warning');
      return;
    }

    const { booking, milestone } = paymentModal;

    // Map new values on the schedule
    const updatedSchedule = booking.paymentSchedule.map(ms => {
      if (ms.id === milestone.id) {
        const currentRec = ms.received || 0;
        const newReceived = Number((currentRec + paymentAmount).toFixed(2));
        const newBalance = Number((ms.amount - newReceived).toFixed(2));
        const status = newReceived >= ms.amount ? 'Paid' : 'Pending';
        return {
          ...ms,
          received: newReceived,
          balance: newBalance,
          status
        };
      }
      return ms;
    });

    const totalReceived = updatedSchedule.reduce((sum, m) => sum + (m.received || 0), 0);
    const totalBalance = Number((booking.agreementValue - totalReceived).toFixed(2));
    const overallPaymentStatus = totalReceived >= booking.agreementValue 
      ? 'Paid' 
      : totalReceived > 0 
      ? 'Partial' 
      : 'Pending';

    // Save record updates
    updateRecord('bookings', booking.id, {
      paymentSchedule: updatedSchedule,
      receivedAmount: totalReceived,
      balanceAmount: totalBalance,
      paymentStatus: overallPaymentStatus
    });

    // Write Enquiry timeline event if linked
    if (booking.enquiryId) {
      const lead = state.enquiries.find(e => e.id === booking.enquiryId);
      if (lead) {
        const payLog = {
          id: `tim-p-${Date.now()}`,
          type: 'allocation',
          title: `Milestone Payment: ₹${paymentAmount}L`,
          description: `Disbursed ₹${paymentAmount} Lakhs for milestone "${milestone.name}" under Booking File ${booking.id}. Ref: ${paymentRef || 'N/A'}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'Demo Executive'
        };
        updateRecord('enquiries', lead.id, {
          timeline: [...(lead.timeline || []), payLog]
        });
      }
    }

    showToast(`Successfully registered payment of ₹${paymentAmount} Lakhs!`, 'success');
    setPaymentModal(null);
    setPaymentAmount(0);
    setPaymentRef('');
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="border-b border-gray-100 pb-5">
        <h1 className="text-2xl font-black text-gray-950 tracking-tight flex items-center gap-2">
          <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
            <Calendar className="w-6 h-6" />
          </span>
          Collections &amp; Installment Schedules
        </h1>
        <p className="text-xs text-gray-500 mt-1 font-sans">
          Audit upcoming milestones, chase overdue collections globally, or update payments on single buyer ledger accounts.
        </p>
      </div>

      {/* TAB NAVIGATION */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('collections')}
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'collections'
              ? 'border-cyan-500 text-cyan-700 font-extrabold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Global Collections Due ({collectionsDue.length} Pending)
        </button>
        <button
          onClick={() => setActiveTab('per-booking')}
          className={`px-5 py-3 text-xs font-bold border-b-2 transition-all ${
            activeTab === 'per-booking'
              ? 'border-cyan-500 text-cyan-700 font-extrabold'
              : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Lookup Single Booking Ledger
        </button>
      </div>

      {/* TAB 1: GLOBAL COLLECTIONS DUE */}
      {activeTab === 'collections' && (
        <div className="space-y-4">
          {/* Filters Row */}
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by customer, booking ID, project..."
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                className="pl-9 pr-4 py-1.5 w-full text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="overdue_only"
                checked={showOverdueOnly}
                onChange={(e) => setShowOverdueOnly(e.target.checked)}
                className="rounded text-cyan-600 focus:ring-cyan-500 h-4 w-4"
              />
              <label htmlFor="overdue_only" className="text-xs font-bold text-rose-600 cursor-pointer flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> Highlight Overdue Milestones Only
              </label>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
            {filteredCollections.length === 0 ? (
              <div className="p-12 text-center text-gray-400 italic text-xs">
                No active pending collections found matching criteria. Keep up the high collections!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs divide-y divide-gray-100">
                  <thead className="bg-gray-50 font-bold text-gray-700 text-[10px] uppercase font-mono tracking-wider">
                    <tr>
                      <th className="p-3">Booking Reference</th>
                      <th className="p-3">Customer Client</th>
                      <th className="p-3">Project / Flat</th>
                      <th className="p-3">Milestone Goal</th>
                      <th className="p-3 text-right">Net Value</th>
                      <th className="p-3 text-right">Balance Due</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {filteredCollections.map(({ booking, milestone, isOverdue }) => {
                      const rawBalance = milestone.balance !== undefined ? milestone.balance : ((milestone.amount || 0) - (milestone.received || 0));
                      const balance = isNaN(rawBalance) ? 0 : rawBalance;
                      
                      return (
                        <tr key={`${booking.id}-${milestone.id}`} className={isOverdue ? "bg-rose-50/10 hover:bg-rose-50/20" : "hover:bg-gray-50/50"}>
                          <td className="p-3 font-mono font-bold text-gray-500">{booking.id}</td>
                          <td className="p-3 font-bold text-gray-900">{booking.customerName}</td>
                          <td className="p-3">
                            <p className="font-medium text-gray-800">{booking.projectName}</p>
                            <p className="text-[10px] text-gray-400 font-mono">Flat {booking.unitNumber}</p>
                          </td>
                          <td className="p-3 font-medium text-gray-700">{milestone.name}</td>
                          <td className="p-3 text-right font-bold text-gray-900 font-mono">₹{milestone.amount}L</td>
                          <td className="p-3 text-right font-black text-[#1e3a5f] font-mono">₹{balance.toFixed(2)}L</td>
                          <td className="p-3 font-mono">
                            <div className="flex items-center gap-1 text-gray-600">
                              <Clock className="w-3.5 h-3.5 text-gray-400" />
                              <span>{milestone.dueDate}</span>
                            </div>
                          </td>
                          <td className="p-3">
                            {isOverdue ? (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[9px] font-black rounded-full uppercase tracking-wider animate-pulse">
                                Overdue
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 text-[9px] font-bold rounded-full uppercase tracking-wider">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setPaymentModal({ booking, milestone });
                                setPaymentAmount(balance);
                              }}
                              className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-black rounded transition-colors"
                            >
                              Collect Payment
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PER BOOKING SCHEDULER LOOKUP */}
      {activeTab === 'per-booking' && (
        <div className="space-y-6">
          {/* Booking Lookup Selector */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm max-w-xl mx-auto space-y-4">
            <label className="block text-xs font-bold text-gray-700">Search and Select Customer Booking Ledger</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search active bookings by name, Flat number or ID..."
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                className="pl-9 pr-4 py-2 w-full text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
              />
            </div>

            {/* Results dropdown */}
            {bookingSearch && (
              <div className="border border-gray-100 rounded-lg max-h-40 overflow-y-auto divide-y divide-gray-50 bg-white shadow-md">
                {filteredBookingDropdown.length === 0 ? (
                  <p className="p-3 text-xs text-gray-400 italic">No bookings found matching query.</p>
                ) : (
                  filteredBookingDropdown.map(b => (
                    <button
                      key={b.id}
                      onClick={() => {
                        setSelectedBookingId(b.id);
                        setBookingSearch('');
                      }}
                      className="w-full text-left p-2 hover:bg-cyan-50/40 text-xs flex justify-between items-center transition-colors"
                    >
                      <div>
                        <p className="font-bold text-gray-900">{b.customerName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">{b.id} | Unit {b.unitNumber}</p>
                      </div>
                      <span className="text-[10px] bg-cyan-50 text-cyan-700 font-semibold px-2 py-0.5 rounded">
                        {b.projectName}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}

            {selectedBooking ? (
              <div className="p-4 bg-cyan-50/20 border border-cyan-100 rounded-xl flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-cyan-700 font-mono uppercase tracking-wider">Active Selector Link</p>
                  <p className="font-extrabold text-gray-950 text-base">{selectedBooking.customerName}</p>
                  <p className="text-xs text-gray-500 font-mono">Booking File: {selectedBooking.id} | {selectedBooking.projectName} Flat {selectedBooking.unitNumber}</p>
                </div>
                <button
                  onClick={() => setSelectedBookingId('')}
                  className="text-xs text-red-600 hover:underline"
                >
                  Clear Selection
                </button>
              </div>
            ) : (
              <div className="text-center py-6 text-gray-400 italic text-xs">
                Please type above and select a booking to load the ledger details.
              </div>
            )}
          </div>

          {/* Ledger Table if selected */}
          {selectedBooking && (
            <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-4">
              <div className="flex flex-col md:flex-row justify-between md:items-center border-b border-gray-100 pb-4 gap-4">
                <div>
                  <h3 className="font-bold text-gray-900">Payment Milestone Ledger</h3>
                  <p className="text-xs text-gray-500">Plan Associated: <strong>{selectedBooking.paymentPlanName || 'Standard Plan'}</strong></p>
                </div>
                <div className="grid grid-cols-3 gap-4 text-xs font-mono bg-gray-50 p-3 rounded-lg border border-gray-100">
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase">Agreement Total</p>
                    <p className="font-bold text-gray-950">₹{selectedBooking.agreementValue}L</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase">Total Collected</p>
                    <p className="font-bold text-emerald-600">₹{selectedBooking.receivedAmount}L</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400 uppercase">Net Balance</p>
                    <p className="font-bold text-rose-600">₹{selectedBooking.balanceAmount}L</p>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto border border-gray-100 rounded-lg">
                <table className="w-full text-left text-xs divide-y divide-gray-100">
                  <thead className="bg-gray-50 font-bold text-gray-700 text-[10px] uppercase font-mono">
                    <tr>
                      <th className="p-3">Milestone Goal Name</th>
                      <th className="p-3 text-center">% Due</th>
                      <th className="p-3 text-right">Required Amount</th>
                      <th className="p-3 text-right">Received Amount</th>
                      <th className="p-3 text-right">Balance Outstanding</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 bg-white">
                    {(selectedBooking.paymentSchedule || []).map((ms, index) => {
                      const rawBalance = ms.balance !== undefined ? ms.balance : ((ms.amount || 0) - (ms.received || 0));
                      const balance = isNaN(rawBalance) ? 0 : rawBalance;
                      const isOverdue = balance > 0 && ms.dueDate < todayStr;
                      
                      return (
                        <tr key={ms.id} className={isOverdue ? "bg-rose-50/20 hover:bg-rose-50/30" : "hover:bg-gray-50/50"}>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 bg-gray-100 text-gray-600 rounded-full flex items-center justify-center font-mono text-[10px]">
                                {index + 1}
                              </span>
                              <span className="font-medium text-gray-950">{ms.name}</span>
                            </div>
                          </td>
                          <td className="p-3 text-center text-cyan-600 font-bold font-mono">{ms.percent}%</td>
                          <td className="p-3 text-right text-gray-900 font-bold font-mono">₹{ms.amount}L</td>
                          <td className="p-3 text-right text-emerald-600 font-bold font-mono">₹{ms.received}L</td>
                          <td className="p-3 text-right text-rose-600 font-black font-mono">₹{balance.toFixed(2)}L</td>
                          <td className="p-3 font-mono">{ms.dueDate}</td>
                          <td className="p-3">
                            {balance <= 0 ? (
                              <span className="px-2 py-0.5 bg-emerald-50 text-emerald-600 text-[9px] font-bold rounded-full uppercase">
                                Paid
                              </span>
                            ) : isOverdue ? (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[9px] font-black rounded-full uppercase tracking-wider animate-pulse">
                                Overdue
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 text-[9px] font-bold rounded-full uppercase">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-center">
                            {balance > 0 ? (
                              <button
                                onClick={() => {
                                  setPaymentModal({ booking: selectedBooking, milestone: ms });
                                  setPaymentAmount(balance);
                                }}
                                className="px-2 py-1 bg-[#1e3a5f] text-white hover:bg-blue-900 font-bold text-[10px] rounded transition-colors shadow-xs"
                              >
                                Record Payment
                              </button>
                            ) : (
                              <span className="text-emerald-600 text-[10px] font-bold flex items-center justify-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Settled
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {paymentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handlePaymentSubmit} className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setPaymentModal(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
                <DollarSign className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-gray-950 text-sm">Disburse Milestone Payment</h3>
                <p className="text-[10px] text-gray-400 font-mono">Milestone: {paymentModal.milestone.name}</p>
                <p className="text-[10px] text-cyan-600">Booking: {paymentModal.booking.id} ({paymentModal.booking.customerName})</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Outstanding Balance (₹ Lakhs)</label>
                <input
                  type="number"
                  disabled
                  value={(() => {
                    const b = paymentModal.milestone.balance !== undefined 
                      ? paymentModal.milestone.balance 
                      : ((paymentModal.milestone.amount || 0) - (paymentModal.milestone.received || 0));
                    const val = Number(b.toFixed(2));
                    return isNaN(val) ? 0 : val;
                  })()}
                  className="w-full text-xs px-3 py-2 border border-gray-100 rounded-lg bg-gray-50 text-gray-500 font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Amount Collected (₹ Lakhs) *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={isNaN(paymentAmount) ? 0 : paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg font-black text-gray-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Transaction Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                  >
                    <option value="NEFT">NEFT / Bank Transfer</option>
                    <option value="Cheque">Cheque Leaf</option>
                    <option value="UPI">UPI Digital Payment</option>
                    <option value="Card">Card Swipe</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Reference Number</label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="UTR / Check Leaf ID"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={() => setPaymentModal(null)}
                className="px-3 py-1.5 bg-gray-50 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-100"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-emerald-600 text-white text-xs font-black rounded-lg hover:bg-emerald-700 shadow"
              >
                Submit Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
