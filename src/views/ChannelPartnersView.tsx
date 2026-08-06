import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { ChannelPartner, Enquiry, Booking } from '../types';
import {
  Handshake,
  Plus,
  Trash2,
  Phone,
  Mail,
  MapPin,
  Building,
  User,
  Percent,
  CheckCircle,
  FileText,
  DollarSign,
  Briefcase,
  Layers,
  ArrowLeft,
  Clock,
  ChevronRight,
  TrendingUp,
  FileCheck,
  CreditCard
} from 'lucide-react';

interface ChannelPartnersViewProps {
  onViewChange: (viewId: string) => void;
}

export const ChannelPartnersView: React.FC<ChannelPartnersViewProps> = ({ onViewChange }) => {
  const { state, addRecord, updateRecord, deleteRecord, showToast } = useCRM();

  // Local state
  const [selectedPartnerId, setSelectedPartnerId] = useState<string | null>(null);
  const [showAddPartnerModal, setShowAddPartnerModal] = useState(false);
  const [partnerFilter, setPartnerFilter] = useState<'All' | 'Active' | 'Pending'>('All');

  // Partner creation form state
  const [newPartner, setNewPartner] = useState({
    name: '',
    companyName: '',
    reraId: '',
    phone: '',
    email: '',
    pan: '',
    address: '',
    brokeragePercent: '2.0',
    status: 'Active' as ChannelPartner['status']
  });

  // Brokerage overrides state (local tracker additions)
  const [commissionStatuses, setCommissionStatuses] = useState<Record<string, 'Pending' | 'Invoiced' | 'Paid'>>({});

  const partners = state.channelPartners || [];
  const enquiries = state.enquiries || [];
  const bookings = state.bookings || [];

  // Find selected partner object
  const selectedPartner = useMemo(() => {
    return partners.find((p) => p.id === selectedPartnerId);
  }, [partners, selectedPartnerId]);

  // Leads linked to this partner
  const partnerLeads = useMemo(() => {
    if (!selectedPartnerId) return [];
    return enquiries.filter((e) => e.channelPartnerId === selectedPartnerId);
  }, [enquiries, selectedPartnerId]);

  // Bookings linked to this partner
  const partnerBookings = useMemo(() => {
    if (!selectedPartnerId) return [];
    const leadIds = partnerLeads.map((l) => l.id);
    return bookings.filter((b) => b.enquiryId && leadIds.includes(b.enquiryId));
  }, [bookings, partnerLeads, selectedPartnerId]);

  // ----------------------------------------------------
  // SUBMIT HANDLERS
  // ----------------------------------------------------
  const handleCreatePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPartner.companyName || !newPartner.name || !newPartner.phone) {
      showToast('Firm Name, Contact Person, and Mobile are mandatory fields', 'warning');
      return;
    }

    const record: ChannelPartner = {
      id: `cp-${Math.random().toString(36).substring(2, 9)}`,
      name: newPartner.name,
      companyName: newPartner.companyName,
      reraId: newPartner.reraId || 'N/A',
      phone: newPartner.phone,
      email: newPartner.email,
      pan: newPartner.pan,
      address: newPartner.address,
      brokeragePercent: Number(newPartner.brokeragePercent) || 2.0,
      activeLeads: 0,
      totalBookings: 0,
      brokerageEarned: 0,
      status: newPartner.status
    };

    addRecord('channelPartners', record);
    setShowAddPartnerModal(false);
    setNewPartner({
      name: '',
      companyName: '',
      reraId: '',
      phone: '',
      email: '',
      pan: '',
      address: '',
      brokeragePercent: '2.0',
      status: 'Active'
    });
    showToast('Channel Partner firm registered successfully!', 'success');
  };

  // Filtered partners list
  const filteredPartners = useMemo(() => {
    return partners.filter((p) => {
      if (partnerFilter === 'Active') return p.status === 'Active';
      if (partnerFilter === 'Pending') return p.status.includes('Pending') || p.status === 'Draft';
      return true;
    });
  }, [partners, partnerFilter]);

  // Calculate dynamic statistics for selected partner
  const partnerStats = useMemo(() => {
    if (!selectedPartner) return { activeLeads: 0, bookingsCount: 0, totalCommissionPaid: 0, pendingInvoices: 0 };

    const leadCount = partnerLeads.length;
    const bkCount = partnerBookings.length;

    // Sum of commissions
    let totalPaid = 0;
    let pendingInvoiceAmt = 0;

    partnerBookings.forEach((b) => {
      const brokeragePct = selectedPartner.brokeragePercent || 2.0;
      const commission = b.totalValue * (brokeragePct / 100);
      const customStatus = commissionStatuses[b.id] || 'Pending';

      if (customStatus === 'Paid') {
        totalPaid += commission;
      } else if (customStatus === 'Invoiced') {
        pendingInvoiceAmt += commission;
      }
    });

    return {
      activeLeads: leadCount,
      bookingsCount: bkCount,
      totalCommissionPaid: totalPaid,
      pendingInvoices: pendingInvoiceAmt
    };
  }, [selectedPartner, partnerLeads, partnerBookings, commissionStatuses]);

  // Helper to change status of commission
  const handleUpdateCommissionStatus = (bookingId: string, status: 'Pending' | 'Invoiced' | 'Paid') => {
    setCommissionStatuses((prev) => {
      const next = { ...prev, [bookingId]: status };
      // If status is Paid, let's also update the Partner's live brokerageEarned in context!
      if (status === 'Paid' && selectedPartner) {
        const booking = partnerBookings.find((b) => b.id === bookingId);
        if (booking) {
          const brokeragePct = selectedPartner.brokeragePercent || 2.0;
          const commission = booking.totalValue * (brokeragePct / 100);
          updateRecord('channelPartners', selectedPartner.id, {
            brokerageEarned: (selectedPartner.brokerageEarned || 0) + commission,
            totalBookings: partnerBookings.length
          });
        }
      }
      return next;
    });
    showToast(`Brokerage status logged as ${status.toUpperCase()}!`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          {selectedPartner ? (
            <button
              onClick={() => setSelectedPartnerId(null)}
              className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 uppercase tracking-wider mb-2.5 bg-cyan-50 px-2.5 py-1.5 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Partner Roster</span>
            </button>
          ) : (
            <span className="text-[10px] bg-cyan-50 text-[#06b6d4] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
              Stage 5 Channel Relations
            </span>
          )}
          <h1 className="text-2xl font-black text-gray-900 mt-0.5 uppercase tracking-tight flex items-center gap-2">
            <Handshake className="w-6 h-6 text-cyan-600" />
            <span>{selectedPartner ? selectedPartner.companyName : 'Channel Partner Network (Brokers)'}</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {selectedPartner
              ? `Reviewing leads, validated bookings, and brokerage ledger bills for firm registrar.`
              : `Manage registered property agents, track external broker channels, and run commission schedules.`}
          </p>
        </div>

        {!selectedPartner && (
          <button
            onClick={() => setShowAddPartnerModal(true)}
            className="px-4 py-2 bg-[#1e3a5f] hover:bg-opacity-95 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
          >
            <Plus className="w-4 h-4 text-cyan-400" />
            <span>Add Channel Partner</span>
          </button>
        )}
      </div>

      {/* ----------------------------------------------------
          PARTNER DETAIL PAGE (Selected state)
          ---------------------------------------------------- */}
      {selectedPartner ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {/* Left Column: Firm profile info */}
          <div className="space-y-6 lg:col-span-1">
            <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-2xs space-y-5">
              <div className="pb-4 border-b border-gray-100 space-y-1.5">
                <span className="px-2.5 py-1 bg-cyan-50 text-cyan-700 rounded-full text-[9px] font-bold uppercase tracking-widest border border-cyan-150">
                  {selectedPartner.status}
                </span>
                <h3 className="font-extrabold text-base text-gray-950 pt-1">{selectedPartner.companyName}</h3>
                <p className="text-xs text-gray-400 font-mono">Agent No: {selectedPartner.reraId}</p>
              </div>

              <div className="space-y-3.5 text-xs">
                <div className="flex gap-2.5 items-center">
                  <User className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase font-bold">Contact Person</span>
                    <span className="font-bold text-gray-700">{selectedPartner.name}</span>
                  </div>
                </div>

                <div className="flex gap-2.5 items-center">
                  <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase font-bold">Mobile Phone</span>
                    <a href={`tel:${selectedPartner.phone}`} className="font-semibold text-cyan-600 hover:underline">
                      {selectedPartner.phone}
                    </a>
                  </div>
                </div>

                {selectedPartner.email && (
                  <div className="flex gap-2.5 items-center">
                    <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-gray-400 block uppercase font-bold">Email Address</span>
                      <a href={`mailto:${selectedPartner.email}`} className="font-semibold text-cyan-600 hover:underline">
                        {selectedPartner.email}
                      </a>
                    </div>
                  </div>
                )}

                {selectedPartner.pan && (
                  <div className="flex gap-2.5 items-center">
                    <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-gray-400 block uppercase font-bold">PAN Tax Number</span>
                      <span className="font-mono font-bold text-gray-700">{selectedPartner.pan}</span>
                    </div>
                  </div>
                )}

                {selectedPartner.address && (
                  <div className="flex gap-2.5 items-start">
                    <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] text-gray-400 block uppercase font-bold">Office Address</span>
                      <span className="text-gray-600 font-semibold">{selectedPartner.address}</span>
                    </div>
                  </div>
                )}

                <div className="flex gap-2.5 items-center">
                  <Percent className="w-4 h-4 text-gray-400 shrink-0" />
                  <div>
                    <span className="text-[10px] text-gray-400 block uppercase font-bold">Standard Brokerage</span>
                    <span className="font-black text-emerald-600">{selectedPartner.brokeragePercent}% Commission</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Micro Dashboard */}
            <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-2xs space-y-4">
              <h4 className="font-extrabold text-xs text-gray-800 uppercase tracking-wider">Dynamic Channel Yield</h4>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-gray-50 border border-gray-150 rounded-xl">
                  <span className="text-gray-400 block font-bold text-[9px] uppercase">Bookings</span>
                  <p className="text-xl font-black text-gray-900 mt-0.5">{partnerBookings.length}</p>
                </div>
                <div className="p-3 bg-gray-50 border border-gray-150 rounded-xl">
                  <span className="text-gray-400 block font-bold text-[9px] uppercase">Active Leads</span>
                  <p className="text-xl font-black text-gray-900 mt-0.5">{partnerLeads.length}</p>
                </div>
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl col-span-2 flex justify-between items-center">
                  <div>
                    <span className="text-emerald-700 block font-black text-[9px] uppercase">Commission Disbursed</span>
                    <p className="text-xl font-black text-emerald-700 mt-0.5">₹{selectedPartner.brokerageEarned.toFixed(2)}L</p>
                  </div>
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Leads, Bookings & Brokerage Tracker */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. BROKERAGE LEDGER TRACKER */}
            <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  <span>Real-Time Commission ledger</span>
                </h3>
                <span className="text-[10px] text-gray-400 font-bold uppercase">Automatic bookings row matching</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-100/50 text-[10px] uppercase font-bold text-gray-500 border-b border-gray-150">
                      <th className="px-4 py-3">Booking / Customer</th>
                      <th className="px-4 py-3">Booking Value</th>
                      <th className="px-4 py-3">Brokerage Rate</th>
                      <th className="px-4 py-3 text-cyan-600 font-black">Commission Due</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Ledger Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {partnerBookings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-gray-400 font-semibold italic">
                          No bookings captured from this channel partner yet. Commission tracks automatically once booking is logged!
                        </td>
                      </tr>
                    ) : (
                      partnerBookings.map((bk) => {
                        const bRate = selectedPartner.brokeragePercent || 2.0;
                        const commissionAmt = bk.totalValue * (bRate / 100);
                        const cStatus = commissionStatuses[bk.id] || 'Pending';

                        return (
                          <tr key={bk.id} className="hover:bg-gray-50/40 transition-colors">
                            <td className="px-4 py-3.5">
                              <div>
                                <p className="font-extrabold text-gray-950">Unit {bk.unitNumber}, {bk.projectName}</p>
                                <p className="text-[10px] text-gray-400 font-medium">Customer: {bk.customerName}</p>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-bold text-gray-700">₹{bk.totalValue.toFixed(2)} Lakhs</td>
                            <td className="px-4 py-3.5 font-semibold text-gray-600">{bRate}%</td>
                            <td className="px-4 py-3.5 font-black text-emerald-600 bg-emerald-50/20">
                              ₹{commissionAmt.toFixed(2)} Lakhs
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                  cStatus === 'Paid'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-150'
                                    : cStatus === 'Invoiced'
                                    ? 'bg-blue-50 text-blue-700 border-blue-150'
                                    : 'bg-amber-50 text-amber-700 border-amber-150'
                                }`}
                              >
                                {cStatus}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right space-x-1">
                              {cStatus === 'Pending' && (
                                <button
                                  onClick={() => handleUpdateCommissionStatus(bk.id, 'Invoiced')}
                                  className="px-2.5 py-1 border border-gray-200 hover:bg-gray-50 text-[10px] font-bold rounded text-gray-600 transition-all flex items-center gap-0.5 inline-flex"
                                >
                                  <FileText className="w-3 h-3 text-cyan-600" />
                                  <span>Log Invoice</span>
                                </button>
                              )}

                              {cStatus !== 'Paid' && (
                                <button
                                  onClick={() => handleUpdateCommissionStatus(bk.id, 'Paid')}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold rounded shadow-3xs transition-all inline-flex items-center gap-0.5"
                                >
                                  <CreditCard className="w-3 h-3" />
                                  <span>Mark Paid</span>
                                </button>
                              )}

                              {cStatus === 'Paid' && (
                                <span className="text-[10px] font-bold text-emerald-600 flex items-center justify-end gap-0.5">
                                  <FileCheck className="w-4 h-4" /> Settled
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 2. TABBED DETAIL: LEADS LIST */}
            <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
              <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
                <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-cyan-600" />
                  <span>Introduced Leads roster ({partnerLeads.length})</span>
                </h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-100/50 text-[10px] uppercase font-bold text-gray-500 border-b border-gray-150">
                      <th className="px-4 py-3">Lead Info</th>
                      <th className="px-4 py-3">Email / Phone</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {partnerLeads.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center py-6 text-gray-400 font-semibold italic">
                          No leads logged under this broker agent record.
                        </td>
                      </tr>
                    ) : (
                      partnerLeads.map((e) => (
                        <tr key={e.id} className="hover:bg-gray-50/40 transition-colors">
                          <td className="px-4 py-3">
                            <div>
                              <p className="font-extrabold text-gray-950">{e.customerName}</p>
                              <p className="text-[10px] text-gray-400 font-medium">Interested: {e.projectInterested}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-mono text-gray-600">{e.phone}</p>
                            <p className="text-[10px] text-gray-400">{e.email || '--'}</p>
                          </td>
                          <td className="px-4 py-3 font-mono text-gray-500">{e.date}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 text-[9px] font-bold rounded-full ${
                                e.status === 'New'
                                  ? 'bg-blue-50 text-blue-700 border border-blue-150'
                                  : e.status === 'Negotiation'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {e.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ----------------------------------------------------
            CHANNEL PARTNER LIST VIEW
            ---------------------------------------------------- */
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Roster tab filters */}
          <div className="flex gap-2 border-b border-gray-200 pb-2 bg-white px-5 py-3 rounded-xl border border-gray-100">
            {(['All', 'Active', 'Pending'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setPartnerFilter(f)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  partnerFilter === f
                    ? 'bg-[#1e3a5f] text-white shadow-2xs'
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {f} Channel Partners
              </button>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50 flex justify-between items-center">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-cyan-600" />
                <span>Brokerage Channel Registrar</span>
              </h2>
              <span className="text-xs text-gray-400 font-bold">Showing {filteredPartners.length} agent firms</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150">
                    <th className="px-5 py-3">Agent Firm</th>
                    <th className="px-5 py-3">RERA ID</th>
                    <th className="px-5 py-3">Contact Person</th>
                    <th className="px-5 py-3">Firm Mobile / Email</th>
                    <th className="px-5 py-3">Active Leads</th>
                    <th className="px-5 py-3">Sales Cleared</th>
                    <th className="px-5 py-3">Brokerage Commission</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPartners.map((cp) => {
                    const dynamicLeads = enquiries.filter((e) => e.channelPartnerId === cp.id).length;
                    const dynamicBookings = bookings.filter((b) => b.enquiryId && enquiries.some((e) => e.id === b.enquiryId && e.channelPartnerId === cp.id)).length;

                    return (
                      <tr key={cp.id} className="hover:bg-gray-50/40 transition-colors cursor-pointer" onClick={() => setSelectedPartnerId(cp.id)}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="p-2 bg-cyan-50 text-cyan-600 rounded-lg">
                              <Building className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-extrabold text-gray-950 text-sm">{cp.companyName}</p>
                              <p className="text-[10px] text-cyan-600 font-mono font-semibold">CODE: CP-{cp.id.split('-')[1]?.toUpperCase() || 'MOCK'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-mono text-gray-600 font-semibold">{cp.reraId}</td>
                        <td className="px-5 py-4 font-semibold text-gray-800">{cp.name}</td>
                        <td className="px-5 py-4">
                          <p className="font-mono text-gray-600">{cp.phone}</p>
                          <p className="text-[10px] text-gray-400">{cp.email || '--'}</p>
                        </td>
                        <td className="px-5 py-4 font-bold text-gray-900">{dynamicLeads} leads</td>
                        <td className="px-5 py-4 font-black text-[#1e3a5f]">{dynamicBookings} units</td>
                        <td className="px-5 py-4 text-emerald-600">
                          <p className="font-black">₹{cp.brokerageEarned.toFixed(2)}L</p>
                          <p className="text-[9px] text-gray-400 font-bold">{cp.brokeragePercent}% Base</p>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                              cp.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                                : 'bg-amber-50 text-amber-700 border border-amber-150'
                            }`}
                          >
                            {cp.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setSelectedPartnerId(cp.id)}
                              className="px-3 py-1.5 bg-gray-50 border border-gray-200 hover:bg-cyan-50 hover:text-cyan-600 rounded font-bold text-[10px] text-gray-600 transition-all flex items-center gap-0.5"
                            >
                              <span>Ledger</span>
                              <ChevronRight className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => {
                                deleteRecord('channelPartners', cp.id);
                                showToast('Partner deregistered', 'error');
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          MODAL: ADD CHANNEL PARTNER
          ---------------------------------------------------- */}
      {showAddPartnerModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-lg w-full overflow-hidden shadow-xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-150 flex justify-between items-center">
              <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Register Broker Agent / Partner</h3>
              <button
                onClick={() => setShowAddPartnerModal(false)}
                className="text-gray-400 hover:text-gray-600 font-extrabold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreatePartner} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3.5 text-xs">
                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Firm / Agency Name*</label>
                  <input
                    type="text"
                    required
                    value={newPartner.companyName}
                    onChange={(e) => setNewPartner({ ...newPartner, companyName: e.target.value })}
                    placeholder="e.g. Aggarwal Realty Associates"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Contact Person Name*</label>
                  <input
                    type="text"
                    required
                    value={newPartner.name}
                    onChange={(e) => setNewPartner({ ...newPartner, name: e.target.value })}
                    placeholder="e.g. Sanjay Aggarwal"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Mobile Number*</label>
                  <input
                    type="text"
                    required
                    value={newPartner.phone}
                    onChange={(e) => setNewPartner({ ...newPartner, phone: e.target.value })}
                    placeholder="e.g. +91 99123 99123"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Email Address</label>
                  <input
                    type="email"
                    value={newPartner.email}
                    onChange={(e) => setNewPartner({ ...newPartner, email: e.target.value })}
                    placeholder="e.g. contact@aggarwal.com"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">RERA Agent ID Number</label>
                  <input
                    type="text"
                    value={newPartner.reraId}
                    onChange={(e) => setNewPartner({ ...newPartner, reraId: e.target.value })}
                    placeholder="e.g. PRM/KA/RERA/1251/002"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Permanent Account Number (PAN)</label>
                  <input
                    type="text"
                    value={newPartner.pan}
                    onChange={(e) => setNewPartner({ ...newPartner, pan: e.target.value })}
                    placeholder="e.g. ABCDE1234F"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Default Brokerage (%)*</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newPartner.brokeragePercent}
                    onChange={(e) => setNewPartner({ ...newPartner, brokeragePercent: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Office Address</label>
                  <input
                    type="text"
                    value={newPartner.address}
                    onChange={(e) => setNewPartner({ ...newPartner, address: e.target.value })}
                    placeholder="Suite 401, Central Plaza"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Verification Status</label>
                  <select
                    value={newPartner.status}
                    onChange={(e) => setNewPartner({ ...newPartner, status: e.target.value as any })}
                    className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="Active">Verified Active</option>
                    <option value="Pending Verification">Pending Verification</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowAddPartnerModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-sm transition-colors"
                >
                  Register Partner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
