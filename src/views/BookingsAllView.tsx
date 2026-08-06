import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { 
  FileText, Search, Ban, CheckSquare, Printer, DollarSign, Eye, X, RefreshCw, AlertCircle
} from 'lucide-react';
import { Booking, PaymentMilestone } from '../types';

interface BookingsAllViewProps {
  onViewChange: (viewId: string) => void;
}

export const BookingsAllView: React.FC<BookingsAllViewProps> = ({ onViewChange }) => {
  const { state, updateRecord, showToast } = useCRM();

  // Search filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Cancel flow modal state
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelRefundNote, setCancelRefundNote] = useState('');

  // View Details Modal state
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);

  // Record Payment Modal state
  const [payingBooking, setPayingBooking] = useState<Booking | null>(null);
  const [selectedMilestoneId, setSelectedMilestoneId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'Cheque' | 'NEFT' | 'UPI' | 'Card'>('NEFT');
  const [paymentRef, setPaymentRef] = useState('');

  // Status adjustment state
  const [editingStatusBooking, setEditingStatusBooking] = useState<Booking | null>(null);

  // --- FILTERED DATA ---
  const filteredBookings = useMemo(() => {
    return state.bookings.filter(b => {
      const matchSearch = 
        b.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.unitNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        b.projectName.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchStatus = statusFilter === 'All' || b.status === statusFilter;

      return matchSearch && matchStatus;
    });
  }, [state.bookings, searchTerm, statusFilter]);

  // --- HELPER TO GET NEXT MILESTONE DUE ---
  const getNextMilestoneDue = (booking: Booking) => {
    if (booking.status === 'Cancelled') return { name: 'N/A', date: 'Cancelled' };
    if (!booking.paymentSchedule || booking.paymentSchedule.length === 0) return { name: 'None', date: 'None' };
    
    // Find first milestone where status is not 'Paid' and is pending
    const pending = booking.paymentSchedule.find(m => m.received < m.amount);
    if (!pending) return { name: 'Fully Paid', date: 'Done' };
    return { name: pending.name, date: pending.dueDate };
  };

  // --- HANDLERS ---

  // Cancellation handler
  const handleCancelSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellingBooking) return;
    if (!cancelReason.trim()) {
      showToast('Please state a reason for cancellation.', 'warning');
      return;
    }

    // 1. Update Booking status, cancelReason, and refundNote
    updateRecord('bookings', cancellingBooking.id, {
      status: 'Cancelled',
      cancelReason,
      cancelRefundNote,
      cancelledAt: new Date().toISOString()
    });

    // 2. Return Unit status to Available
    updateRecord('units', cancellingBooking.unitId, {
      status: 'Available'
    });

    // 3. Update associated Lead Stage back if linked
    if (cancellingBooking.enquiryId) {
      const lead = state.enquiries.find(e => e.id === cancellingBooking.enquiryId);
      if (lead) {
        const cancelLog = {
          id: `tim-bc-${Date.now()}`,
          type: 'allocation',
          title: `Booking Cancelled: Unit ${cancellingBooking.unitNumber}`,
          description: `Booking ID: ${cancellingBooking.id} cancelled. Reason: ${cancelReason}. Refund Note: ${cancelRefundNote || 'None'}. Unit set back to Available.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'Demo Executive'
        };
        updateRecord('enquiries', lead.id, {
          status: 'Contacted', // Reverts to Contacted or appropriate state
          timeline: [...(lead.timeline || []), cancelLog]
        });
      }
    }

    showToast(`Booking ${cancellingBooking.id} has been cancelled. Unit ${cancellingBooking.unitNumber} returned to Available list.`, 'error');
    setCancellingBooking(null);
    setCancelReason('');
    setCancelRefundNote('');
  };

  // Status Change directly (Active, Agreement Done, Registered)
  const handleStatusChange = (bookingId: string, newStatus: any) => {
    updateRecord('bookings', bookingId, { status: newStatus });
    showToast(`Booking status updated to ${newStatus}`, 'success');
    setEditingStatusBooking(null);
  };

  // Milestone Record Payment handler
  const handleRecordPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBooking || !selectedMilestoneId || paymentAmount <= 0) {
      showToast('Please fill in all payment details.', 'warning');
      return;
    }

    const updatedSchedule = payingBooking.paymentSchedule.map(ms => {
      if (ms.id === selectedMilestoneId) {
        const newReceived = Number((ms.received + paymentAmount).toFixed(2));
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

    const totalReceived = updatedSchedule.reduce((sum, m) => sum + m.received, 0);
    const totalBalance = Number((payingBooking.agreementValue - totalReceived).toFixed(2));
    const overallPaymentStatus = totalReceived >= payingBooking.agreementValue 
      ? 'Paid' 
      : totalReceived > 0 
      ? 'Partial' 
      : 'Pending';

    // Update booking schedule & metadata
    updateRecord('bookings', payingBooking.id, {
      paymentSchedule: updatedSchedule,
      receivedAmount: totalReceived,
      balanceAmount: totalBalance,
      paymentStatus: overallPaymentStatus
    });

    // Write a timeline log for the Enquiry
    if (payingBooking.enquiryId) {
      const lead = state.enquiries.find(e => e.id === payingBooking.enquiryId);
      if (lead) {
        const payLog = {
          id: `tim-p-${Date.now()}`,
          type: 'allocation',
          title: `Payment Received: ₹${paymentAmount}L`,
          description: `Recorded milestone payment for Booking ID: ${payingBooking.id}. Mode: ${paymentMode}. Ref: ${paymentRef || 'N/A'}. Milestone updated.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'Demo Executive'
        };
        updateRecord('enquiries', lead.id, {
          timeline: [...(lead.timeline || []), payLog]
        });
      }
    }

    showToast(`Successfully registered payment of ₹${paymentAmount} Lakhs!`, 'success');
    setPayingBooking(null);
    setSelectedMilestoneId('');
    setPaymentAmount(0);
    setPaymentRef('');
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-950 tracking-tight flex items-center gap-2">
            <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
              <FileText className="w-6 h-6" />
            </span>
            All Active Bookings
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-sans">
            Monitor reservation files, check customer agreement metrics, trigger cancellations, and record instalment disbursements.
          </p>
        </div>
        <div>
          <button
            onClick={() => onViewChange('bookings/new')}
            className="px-4 py-2 bg-cyan-600 text-white text-xs font-bold rounded-lg hover:bg-cyan-700 shadow flex items-center gap-1.5"
          >
            Create New Booking
          </button>
        </div>
      </div>

      {/* FILTER CONTROLS */}
      <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Filter customer, project, tower..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 pr-4 py-1.5 w-full text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
        </div>
        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {['All', 'Active', 'Agreement Done', 'Registered', 'Cancelled'].map(st => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 text-xs font-bold rounded-lg whitespace-nowrap transition-colors ${
                statusFilter === st 
                  ? 'bg-[#1e3a5f] text-white' 
                  : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* BOOKINGS DATATABLE */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {filteredBookings.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <AlertCircle className="w-10 h-10 text-gray-300 mx-auto" />
            <p className="text-xs text-gray-400 italic">No bookings found matching filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs divide-y divide-gray-100">
              <thead className="bg-gray-50 font-bold text-gray-700 text-[10px] uppercase font-mono tracking-wider">
                <tr>
                  <th className="p-3">Booking ID</th>
                  <th className="p-3">Customer Info</th>
                  <th className="p-3">Project / Unit</th>
                  <th className="p-3 text-right">Agreement Value</th>
                  <th className="p-3 text-right">Received</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3">Next Milestone Due</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 bg-white">
                {filteredBookings.map((b) => {
                  const nextMilestone = getNextMilestoneDue(b);
                  
                  // status colors
                  const statusColors: Record<string, string> = {
                    Active: 'bg-emerald-50 text-emerald-600 font-bold',
                    'Agreement Done': 'bg-cyan-50 text-cyan-700 font-bold',
                    Registered: 'bg-indigo-50 text-indigo-700 font-bold',
                    Cancelled: 'bg-rose-50 text-rose-600'
                  };

                  return (
                    <tr key={b.id} className="hover:bg-gray-50/50">
                      <td className="p-3 font-mono font-bold text-gray-500">{b.id}</td>
                      <td className="p-3">
                        <p className="font-bold text-gray-900">{b.customerName}</p>
                        {b.coApplicant?.name && (
                          <p className="text-[9px] text-[#1e3a5f] font-sans font-semibold">Co: {b.coApplicant.name}</p>
                        )}
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-gray-950">{b.projectName}</p>
                        <p className="text-[10px] text-gray-400 font-mono">Unit: {b.unitNumber} | {b.towerName}</p>
                      </td>
                      <td className="p-3 text-right font-bold text-gray-900 font-mono">₹{b.agreementValue || b.totalValue}L</td>
                      <td className="p-3 text-right font-bold text-emerald-600 font-mono">₹{b.receivedAmount || b.bookingAmount}L</td>
                      <td className="p-3 text-right font-bold text-rose-600 font-mono">
                        ₹{(() => {
                          const agreement = Number(b.agreementValue || b.totalValue || 0);
                          const received = Number(b.receivedAmount || b.bookingAmount || 0);
                          const bal = b.balanceAmount !== undefined ? Number(b.balanceAmount) : (agreement - received);
                          return (isNaN(bal) ? 0 : bal).toFixed(2);
                        })()}L
                      </td>
                      <td className="p-3 font-mono">
                        <div className="text-[11px]">
                          <p className="font-bold text-gray-800">{nextMilestone.name}</p>
                          <p className="text-[10px] text-gray-400">{nextMilestone.date}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 text-[10px] rounded ${statusColors[b.status]}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* View confirmation / details */}
                          <button
                            onClick={() => setViewingBooking(b)}
                            title="View Letter / Details"
                            className="p-1 text-cyan-600 hover:bg-cyan-50 rounded"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {/* Change Status */}
                          {b.status !== 'Cancelled' && (
                            <button
                              onClick={() => setEditingStatusBooking(b)}
                              title="Update Status"
                              className="p-1 text-indigo-600 hover:bg-indigo-50 rounded"
                            >
                              <RefreshCw className="w-4 h-4" />
                            </button>
                          )}

                          {/* Record payment */}
                          {b.status !== 'Cancelled' && (
                            <button
                              onClick={() => {
                                setPayingBooking(b);
                                if (b.paymentSchedule && b.paymentSchedule.length > 0) {
                                  setSelectedMilestoneId(b.paymentSchedule[0].id);
                                  setPaymentAmount(b.paymentSchedule[0].balance || b.paymentSchedule[0].amount);
                                }
                              }}
                              title="Record Payment"
                              className="p-1 text-emerald-600 hover:bg-emerald-50 rounded"
                            >
                              <DollarSign className="w-4 h-4" />
                            </button>
                          )}

                          {/* Cancel flow trigger */}
                          {b.status !== 'Cancelled' && (
                            <button
                              onClick={() => setCancellingBooking(b)}
                              title="Cancel Booking File"
                              className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* --- DIALOGS / MODALS --- */}

      {/* 1. VIEW DETAILED CONFIRMATION LETTER MODAL */}
      {viewingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl p-6 relative flex flex-col max-h-[90vh]">
            <button
              onClick={() => setViewingBooking(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-sm font-black text-gray-400 uppercase tracking-wider mb-3">Booking Summary &amp; Letter View</h3>
            
            {/* Printable Frame */}
            <div className="flex-1 overflow-y-auto p-4 border border-gray-100 rounded-xl bg-gray-50/20 mb-4 space-y-6">
              <div className="border border-gray-200 bg-white p-6 rounded-lg text-gray-900 space-y-6 font-sans">
                {/* Print Letter Header */}
                <div className="flex justify-between items-start border-b border-gray-100 pb-4">
                  <div>
                    <h3 className="text-base font-black text-gray-950">ESTATEPRO CRM LTD</h3>
                    <p className="text-[9px] text-gray-500">RERA Registration: PRJ-MUM-2026-98745</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold uppercase text-cyan-600">Allotment ID: {viewingBooking.id}</p>
                    <p className="text-[10px] text-gray-400">Date: {viewingBooking.bookingDate}</p>
                  </div>
                </div>

                {/* Salutation */}
                <div className="text-xs space-y-1">
                  <p>Customer Name:</p>
                  <p className="font-bold text-gray-900 text-sm">{viewingBooking.customerName}</p>
                  {viewingBooking.coApplicant?.name && (
                    <p className="text-gray-500">Co-applicant: <strong>{viewingBooking.coApplicant.name}</strong> ({viewingBooking.coApplicant.relation})</p>
                  )}
                  <p className="text-gray-500 pt-1 leading-relaxed">
                    This confirms the active provisional booking for project **{viewingBooking.projectName}**.
                  </p>
                </div>

                {/* Summary Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 p-3 rounded border border-gray-100 text-xs">
                  <div>
                    <p className="text-[9px] text-gray-400">Project Allotted</p>
                    <p className="font-bold">{viewingBooking.projectName}</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400">Unit No / Tower</p>
                    <p className="font-bold">{viewingBooking.unitNumber} ({viewingBooking.towerName})</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400">Agreement Value</p>
                    <p className="font-extrabold text-[#1e3a5f]">₹{viewingBooking.agreementValue || viewingBooking.totalValue}L</p>
                  </div>
                  <div>
                    <p className="text-[9px] text-gray-400">Total Received</p>
                    <p className="font-bold text-emerald-600">₹{viewingBooking.receivedAmount || viewingBooking.bookingAmount}L</p>
                  </div>
                </div>

                {/* Milestones Schedule */}
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-gray-400 font-mono uppercase tracking-wider">Installments payment Milestones</p>
                  <div className="overflow-x-auto border border-gray-100 rounded">
                    <table className="w-full text-left text-xs divide-y divide-gray-100 font-mono">
                      <thead className="bg-gray-50 text-[9px] text-gray-500">
                        <tr>
                          <th className="p-2">Milestone</th>
                          <th className="p-2 text-center">% Due</th>
                          <th className="p-2 text-right">Amount (₹L)</th>
                          <th className="p-2">Due Date</th>
                          <th className="p-2 text-right">Received</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50 text-[10px]">
                        {(viewingBooking.paymentSchedule || []).map(m => (
                          <tr key={m.id}>
                            <td className="p-2 font-sans">{m.name}</td>
                            <td className="p-2 text-center">{m.percent}%</td>
                            <td className="p-2 text-right font-bold">₹{m.amount}L</td>
                            <td className="p-2">{m.dueDate}</td>
                            <td className="p-2 text-right text-emerald-600 font-bold">₹{m.received}L</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* KYC & Cancel Details if any */}
                {viewingBooking.status === 'Cancelled' ? (
                  <div className="p-3 bg-rose-50 border border-rose-100 rounded-lg text-xs space-y-1">
                    <p className="font-extrabold text-rose-700 uppercase font-mono tracking-wider">CANCELLATION DETAILS</p>
                    <p><strong>Reason:</strong> {viewingBooking.cancelReason}</p>
                    <p><strong>Refund Note:</strong> {viewingBooking.cancelRefundNote || 'No refund declared'}</p>
                    <p className="text-[10px] text-gray-400">Cancelled at: {viewingBooking.cancelledAt || 'N/A'}</p>
                  </div>
                ) : (
                  <div className="flex justify-between items-end pt-3 text-[10px] text-gray-500 font-mono border-t border-gray-100">
                    <div>
                      <p>KYC Checklist Completed:</p>
                      <p className="font-sans font-bold text-gray-800">
                        {viewingBooking.kycChecklist?.filter(k => k.received).map(k => k.docTypeName).join(', ') || 'None Received'}
                      </p>
                    </div>
                    <p>Authorized EstatePro</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => {
                  const printContent = document.getElementById('printable-booking-letter');
                  if (printContent) {
                    window.print();
                  }
                }}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-lg hover:bg-black shadow flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Print Document
              </button>
              <button
                onClick={() => setViewingBooking(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-200"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. CANCELLATION FLOW DIALOG */}
      {cancellingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleCancelSubmit} className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setCancellingBooking(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 border-b border-rose-100 pb-3">
              <span className="p-1.5 bg-rose-50 text-rose-600 rounded-lg">
                <Ban className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-gray-950 text-sm">Cancel Booking File</h3>
                <p className="text-[10px] text-gray-400 font-mono">ID: {cancellingBooking.id} | Flat {cancellingBooking.unitNumber}</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Reason for Cancellation *</label>
                <textarea
                  required
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Loan rejection by partner bank, Personal reasons..."
                  className="w-full text-xs p-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Refund Note / Settlement Details</label>
                <input
                  type="text"
                  value={cancelRefundNote}
                  onChange={(e) => setCancelRefundNote(e.target.value)}
                  placeholder="e.g. ₹50,000 processed as refund on cheque, full settlement"
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-rose-500 bg-white"
                />
              </div>

              <div className="bg-yellow-50/60 border border-yellow-100 p-3 rounded-lg text-[11px] text-yellow-800 italic">
                <strong>Attention:</strong> Confirming cancellation will instantly return Unit **{cancellingBooking.unitNumber}** back to **Available** pool.
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={() => setCancellingBooking(null)}
                className="px-3 py-1.5 bg-gray-50 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-100"
              >
                Keep Active
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 bg-rose-600 text-white text-xs font-black rounded-lg hover:bg-rose-700 shadow"
              >
                Process Cancellation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. RECORD PAYMENT MODAL */}
      {payingBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleRecordPayment} className="bg-white rounded-2xl w-full max-w-md shadow-2xl p-6 relative space-y-4">
            <button
              type="button"
              onClick={() => setPayingBooking(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 border-b border-gray-100 pb-3">
              <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
                <DollarSign className="w-5 h-5" />
              </span>
              <div>
                <h3 className="font-black text-gray-950 text-sm">Record Milestone Payment</h3>
                <p className="text-[10px] text-gray-400">Booking: {payingBooking.id} ({payingBooking.customerName})</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Target Milestone *</label>
                <select
                  value={selectedMilestoneId}
                  onChange={(e) => {
                    setSelectedMilestoneId(e.target.value);
                    const milestone = payingBooking.paymentSchedule.find(m => m.id === e.target.value);
                    if (milestone) {
                      setPaymentAmount(milestone.balance || milestone.amount);
                    }
                  }}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                >
                  {(payingBooking.paymentSchedule || []).map(m => (
                    <option key={m.id} value={m.id}>
                      {m.name} (Due: ₹{m.amount}L | Bal: ₹{m.balance !== undefined ? m.balance : m.amount}L)
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-gray-700">Payment Amount (₹ Lakhs) *</label>
                <input
                  type="number"
                  required
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg font-bold text-gray-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                  >
                    <option value="NEFT">NEFT / Wire</option>
                    <option value="Cheque">Cheque</option>
                    <option value="UPI">UPI Digital</option>
                    <option value="Card">Card</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-gray-700">Transaction Reference</label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="UTR / Check Leaf ID"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={() => setPayingBooking(null)}
                className="px-3 py-1.5 bg-gray-50 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-100"
              >
                Cancel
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

      {/* 4. CHANGE STATUS DIRECT MODAL */}
      {editingStatusBooking && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-xs shadow-2xl p-6 relative space-y-4">
            <button
              onClick={() => setEditingStatusBooking(null)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-gray-100 pb-2">
              <h3 className="font-black text-gray-950 text-sm">Update Booking Status</h3>
              <p className="text-[10px] text-gray-400 font-mono">ID: {editingStatusBooking.id}</p>
            </div>

            <div className="space-y-2">
              {['Active', 'Agreement Done', 'Registered'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(editingStatusBooking.id, st as any)}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs font-bold transition-colors ${
                    editingStatusBooking.status === st 
                      ? 'bg-cyan-50 border-cyan-400 text-cyan-800' 
                      : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
