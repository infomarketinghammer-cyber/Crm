/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { DataTable } from '../components/DataTable';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  CheckCircle, 
  Clock, 
  FileText, 
  ChevronRight, 
  Filter,
  DollarSign,
  Briefcase,
  AlertCircle
} from 'lucide-react';

interface ChannelPartnerReportsViewProps {
  viewId: 'channel-partners/leads' | 'channel-partners/brokerage';
  onViewChange: (viewId: string) => void;
}

export const ChannelPartnerReportsView: React.FC<ChannelPartnerReportsViewProps> = ({ viewId, onViewChange }) => {
  const { state, updateRecord, showToast } = useCRM();

  // Filters state
  const [partnerFilter, setPartnerFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [projectFilter, setProjectFilter] = useState('');

  // 1. Fetch related tables from state
  const enquiries = state.enquiries || [];
  const bookings = state.bookings || [];
  const partners = state.channelPartners || [];
  const projects = state.projects || [];

  // Helper: map partner ID to partner object
  const partnerMap = React.useMemo(() => {
    const map: Record<string, typeof partners[0]> = {};
    partners.forEach(p => {
      map[p.id] = p;
    });
    return map;
  }, [partners]);

  // --------------------------------------------------------
  // TAB A: PARTNER LEADS (channel-partners/leads)
  // --------------------------------------------------------
  const partnerLeadsData = React.useMemo(() => {
    // Filter enquiries that are referred by any CP
    const cpLeads = enquiries.filter(e => e.channelPartnerId);
    
    // Process leads data to include partner company name for search/display
    return cpLeads.map(lead => {
      const partner = lead.channelPartnerId ? partnerMap[lead.channelPartnerId] : null;
      return {
        ...lead,
        partnerName: partner ? partner.companyName : 'Unknown Partner',
        partnerRep: partner ? partner.name : '',
        partnerPhone: partner ? partner.phone : '',
      };
    });
  }, [enquiries, partnerMap]);

  // Filtered Leads data
  const filteredLeads = React.useMemo(() => {
    return partnerLeadsData.filter(lead => {
      const matchPartner = !partnerFilter || lead.channelPartnerId === partnerFilter;
      const matchStatus = !statusFilter || lead.status === statusFilter;
      const matchProject = !projectFilter || lead.projectInterested === projectFilter;
      return matchPartner && matchStatus && matchProject;
    });
  }, [partnerLeadsData, partnerFilter, statusFilter, projectFilter]);

  // Lead columns
  const leadColumns = [
    {
      key: 'createdAt',
      label: 'Intake Date',
      sortable: true,
      render: (row: any) => <span className="text-xs font-mono font-bold text-gray-500">{row.createdAt?.split('T')[0] || row.date || '—'}</span>
    },
    {
      key: 'customerName',
      label: 'Lead Customer',
      sortable: true,
      render: (row: any) => (
        <div className="text-xs">
          <p className="font-extrabold text-gray-900">{row.customerName}</p>
          <p className="text-[10px] text-gray-400 font-mono font-semibold">{row.phone}</p>
        </div>
      )
    },
    {
      key: 'partnerName',
      label: 'Referring Partner Agent',
      sortable: true,
      render: (row: any) => (
        <div className="text-xs text-cyan-800">
          <p className="font-bold text-gray-950">{row.partnerName}</p>
          <p className="text-[10px] text-cyan-600 font-semibold">{row.partnerRep} ({row.partnerPhone})</p>
        </div>
      )
    },
    {
      key: 'projectInterested',
      label: 'Project Interested',
      sortable: true,
      render: (row: any) => (
        <span className="px-2 py-0.5 bg-gray-50 border border-gray-200 text-gray-700 text-xs font-semibold rounded">
          {row.projectInterested}
        </span>
      )
    },
    {
      key: 'status',
      label: 'Lead Stage',
      sortable: true,
      render: (row: any) => {
        const s = row.status;
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight border ${
            s === 'Booked' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
            s === 'New' ? 'bg-sky-50 text-sky-700 border-sky-150 animate-pulse' :
            s === 'Contacted' ? 'bg-indigo-50 text-indigo-700 border-indigo-150' :
            s === 'Pending Followup' ? 'bg-amber-50 text-amber-700 border-amber-150' :
            s === 'Site Visit' ? 'bg-purple-50 text-purple-700 border-purple-150' :
            'bg-gray-50 text-gray-500 border-gray-200'
          }`}>
            {s}
          </span>
        );
      }
    }
  ];

  // --------------------------------------------------------
  // TAB B: BROKERAGE TRACKER (channel-partners/brokerage)
  // --------------------------------------------------------
  const brokerageData = React.useMemo(() => {
    // Sift through bookings.
    // Try to find if the booking's customer is linked to an enquiry referred by CP
    return bookings.map(b => {
      // Find the associated enquiry
      const linkedEnquiry = b.enquiryId ? enquiries.find(e => e.id === b.enquiryId) : null;
      // If no explicit linked enquiry, try to match by customerName
      const refEnquiry = linkedEnquiry || enquiries.find(e => e.customerName.toLowerCase() === b.customerName.toLowerCase() && e.channelPartnerId);
      
      const partner = refEnquiry?.channelPartnerId ? partnerMap[refEnquiry.channelPartnerId] : null;
      
      // Persisted brokerage status on booking, or default to 'Pending'
      const status = (b as any).brokerageStatus || 'Pending';
      const pct = partner ? partner.brokeragePercent : 0;
      const val = b.totalValue || b.agreementValue || 0; // Lakhs
      const earned = Number(((val * pct) / 100).toFixed(2)); // Lakhs

      return {
        ...b,
        partnerId: partner?.id || '',
        partnerName: partner ? partner.companyName : 'Direct Booking (In-House)',
        partnerRep: partner ? partner.name : '—',
        partnerPhone: partner ? partner.phone : '',
        reraId: partner ? partner.reraId : '',
        brokeragePercent: pct,
        brokerageEarned: earned,
        brokerageStatus: status,
      };
    });
  }, [bookings, enquiries, partnerMap]);

  // Filtered Brokerage deals
  const filteredBrokerage = React.useMemo(() => {
    return brokerageData.filter(deal => {
      const matchPartner = !partnerFilter || deal.partnerId === partnerFilter;
      const matchStatus = !statusFilter || deal.brokerageStatus === statusFilter;
      const matchProject = !projectFilter || deal.projectId === projectFilter;
      return matchPartner && matchStatus && matchProject;
    });
  }, [brokerageData, partnerFilter, statusFilter, projectFilter]);

  // Brokerage columns
  const brokerageColumns = [
    {
      key: 'bookingDate',
      label: 'Booking Date',
      sortable: true,
      render: (row: any) => <span className="text-xs font-mono font-bold text-gray-500">{row.bookingDate || '—'}</span>
    },
    {
      key: 'customerName',
      label: 'Dealt Unit & Customer',
      sortable: true,
      render: (row: any) => (
        <div className="text-xs">
          <p className="font-extrabold text-gray-900">{row.customerName}</p>
          <p className="text-[10px] text-gray-500 font-semibold">{row.projectName} • Unit {row.unitNumber}</p>
        </div>
      )
    },
    {
      key: 'partnerName',
      label: 'Partner Agent',
      sortable: true,
      render: (row: any) => (
        <div className="text-xs">
          {row.partnerId ? (
            <>
              <p className="font-extrabold text-gray-950 text-cyan-800">{row.partnerName}</p>
              <p className="text-[10px] text-cyan-600 font-semibold">RERA: {row.reraId || '—'}</p>
            </>
          ) : (
            <span className="text-xs font-bold text-gray-400 italic">Direct Deal (0% Commission)</span>
          )}
        </div>
      )
    },
    {
      key: 'totalValue',
      label: 'Deal Value',
      sortable: true,
      render: (row: any) => (
        <span className="font-bold text-gray-900 text-xs">
          ₹{(row.totalValue || row.agreementValue || 0).toFixed(2)} Lakhs
        </span>
      )
    },
    {
      key: 'brokerageEarned',
      label: 'Brokerage Fee',
      sortable: true,
      render: (row: any) => {
        if (!row.partnerId) return <span className="text-xs text-gray-300 font-semibold">—</span>;
        return (
          <div className="text-xs text-emerald-700">
            <p className="font-black">₹{row.brokerageEarned.toFixed(2)} Lakhs</p>
            <p className="text-[9px] text-gray-400 font-bold">{row.brokeragePercent}% Commission</p>
          </div>
        );
      }
    },
    {
      key: 'brokerageStatus',
      label: 'Payment Ledger',
      sortable: true,
      render: (row: any) => {
        if (!row.partnerId) return <span className="text-xs text-gray-300 font-semibold">—</span>;
        const s = row.brokerageStatus;
        return (
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border tracking-tight ${
            s === 'Paid' ? 'bg-emerald-50 text-emerald-700 border-emerald-150' :
            s === 'Invoiced' ? 'bg-blue-50 text-blue-700 border-blue-150' :
            'bg-amber-50 text-amber-700 border-amber-150'
          }`}>
            {s.toUpperCase()}
          </span>
        );
      }
    },
    {
      key: 'actions',
      label: 'Ledger Actions',
      render: (row: any) => {
        if (!row.partnerId) return null;
        const currentStatus = row.brokerageStatus;
        return (
          <div className="flex items-center gap-1">
            {currentStatus === 'Pending' && (
              <button
                onClick={() => {
                  updateRecord('bookings', row.id, { brokerageStatus: 'Invoiced' });
                  showToast(`Commission for ${row.customerName} marked as INVOICED`, 'info');
                }}
                className="px-2 py-1 bg-blue-50 text-blue-700 border border-blue-100 hover:bg-blue-100 rounded text-[9px] font-black transition-all"
              >
                Invoiced
              </button>
            )}
            {(currentStatus === 'Pending' || currentStatus === 'Invoiced') && (
              <button
                onClick={() => {
                  updateRecord('bookings', row.id, { brokerageStatus: 'Paid' });
                  showToast(`Commission for ${row.customerName} processed as PAID`, 'success');
                }}
                className="px-2 py-1 bg-emerald-50 text-emerald-700 border border-emerald-100 hover:bg-emerald-100 rounded text-[9px] font-black transition-all"
              >
                Mark Paid
              </button>
            )}
            {currentStatus === 'Paid' && (
              <span className="text-[10px] text-emerald-500 font-bold flex items-center gap-0.5">
                <CheckCircle className="w-3.5 h-3.5" />
                <span>Cleared</span>
              </span>
            )}
          </div>
        );
      }
    }
  ];

  // --------------------------------------------------------
  // METRICS & STATS
  // --------------------------------------------------------
  const totalLeadsCount = partnerLeadsData.length;
  const convertedLeadsCount = partnerLeadsData.filter(l => l.status === 'Booked').length;
  const conversionRate = totalLeadsCount > 0 ? ((convertedLeadsCount / totalLeadsCount) * 100).toFixed(1) : '0.0';

  const cpBookings = brokerageData.filter(d => d.partnerId);
  const totalBrokeragePayable = cpBookings.reduce((sum, d) => sum + d.brokerageEarned, 0);
  const brokeragePaid = cpBookings.filter(d => d.brokerageStatus === 'Paid').reduce((sum, d) => sum + d.brokerageEarned, 0);
  const brokeragePending = totalBrokeragePayable - brokeragePaid;

  const isBrokerageTab = viewId === 'channel-partners/brokerage';

  return (
    <div className="space-y-6">
      {/* 1. View Header */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-gray-150 shadow-3xs relative overflow-hidden flex flex-col md:flex-row gap-5 justify-between md:items-center">
        <div className="space-y-2 max-w-2xl relative z-10">
          <div className="flex items-center gap-2.5">
            <span className={`p-2 rounded-xl border ${isBrokerageTab ? 'text-emerald-600 bg-emerald-50 border-emerald-100' : 'text-cyan-600 bg-cyan-50 border-cyan-100'}`}>
              {isBrokerageTab ? <IndianRupee className="w-5 h-5 shrink-0" /> : <Users className="w-5 h-5 shrink-0" />}
            </span>
            <span className="text-[10px] font-black tracking-widest text-cyan-600 uppercase">CHANNEL PARTNER REPORTING</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-gray-950 uppercase tracking-tight leading-none pt-1">
            {isBrokerageTab ? 'Brokerage & Commission Tracker' : 'Partner Sourced Leads Roster'}
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed font-semibold">
            {isBrokerageTab 
              ? 'Monitor and manage commission payouts, invoices, and ledger settlements across all broker-referred property sales bookings.'
              : 'Audit comprehensive CRM profiles of all client leads introduced to our properties by registered broker agents.'}
          </p>
        </div>

        {/* Dynamic Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0 relative z-10">
          {isBrokerageTab ? (
            <>
              <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-center">
                <p className="text-[10px] font-bold text-gray-400 uppercase">Sourced Deals</p>
                <p className="text-lg font-black text-gray-900 mt-0.5">{cpBookings.length}</p>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-150 p-3 rounded-xl text-center">
                <p className="text-[10px] font-bold text-emerald-500 uppercase">Total Settled</p>
                <p className="text-lg font-black text-emerald-700 mt-0.5">₹{brokeragePaid.toFixed(2)}L</p>
              </div>
              <div className="bg-amber-50/60 border border-amber-150 p-3 rounded-xl text-center col-span-2 sm:col-span-1">
                <p className="text-[10px] font-bold text-amber-500 uppercase">Outstanding</p>
                <p className="text-lg font-black text-amber-700 mt-0.5">₹{brokeragePending.toFixed(2)}L</p>
              </div>
            </>
          ) : (
            <>
              <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-center">
                <p className="text-[10px] font-bold text-gray-400 uppercase">Sourced Leads</p>
                <p className="text-lg font-black text-gray-900 mt-0.5">{totalLeadsCount}</p>
              </div>
              <div className="bg-emerald-50/60 border border-emerald-150 p-3 rounded-xl text-center">
                <p className="text-[10px] font-bold text-emerald-500 uppercase">Converted</p>
                <p className="text-lg font-black text-emerald-700 mt-0.5">{convertedLeadsCount}</p>
              </div>
              <div className="bg-cyan-50/60 border border-cyan-150 p-3 rounded-xl text-center col-span-2 sm:col-span-1">
                <p className="text-[10px] font-bold text-cyan-500 uppercase">Conversion %</p>
                <p className="text-lg font-black text-cyan-700 mt-0.5">{conversionRate}%</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 2. Unified Filters Panel */}
      <div className="bg-white p-4 rounded-2xl border border-gray-150 shadow-3xs flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 text-xs font-black uppercase text-gray-400 shrink-0">
          <Filter className="w-4 h-4 text-cyan-600" />
          <span>Active Filter Rails:</span>
        </div>

        {/* Partner Select */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-bold text-gray-500">Partner:</span>
          <select
            value={partnerFilter}
            onChange={(e) => setPartnerFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-bold text-gray-700 text-xs cursor-pointer focus:bg-white focus:outline-none"
          >
            <option value="">-- All Registered Partners --</option>
            {partners.map(p => (
              <option key={p.id} value={p.id}>{p.companyName}</option>
            ))}
          </select>
        </div>

        {/* Project Select */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-bold text-gray-500">Project:</span>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-bold text-gray-700 text-xs cursor-pointer focus:bg-white focus:outline-none"
          >
            <option value="">-- All Projects --</option>
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Conditional Status Select */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="font-bold text-gray-500">Status:</span>
          {isBrokerageTab ? (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-bold text-gray-700 text-xs cursor-pointer focus:bg-white focus:outline-none"
            >
              <option value="">-- All Ledgers --</option>
              <option value="Pending">Pending Commission</option>
              <option value="Invoiced">Invoiced Commission</option>
              <option value="Paid">Cleared / Paid Commission</option>
            </select>
          ) : (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-bold text-gray-700 text-xs cursor-pointer focus:bg-white focus:outline-none"
            >
              <option value="">-- All Lead Stages --</option>
              <option value="New">New Intake</option>
              <option value="Contacted">Contacted</option>
              <option value="Pending Followup">Pending Followup</option>
              <option value="Site Visit">Site Visit</option>
              <option value="Booked">Converted (Booked)</option>
              <option value="Lost">Lost</option>
            </select>
          )}
        </div>

        {/* Reset Buttons */}
        {(partnerFilter || statusFilter || projectFilter) && (
          <button
            onClick={() => {
              setPartnerFilter('');
              setStatusFilter('');
              setProjectFilter('');
            }}
            className="ml-auto text-xs text-red-500 font-bold hover:underline"
          >
            Clear Filters ×
          </button>
        )}
      </div>

      {/* 3. Primary Data Table */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-3xs overflow-hidden">
        <div className="p-1">
          {isBrokerageTab ? (
            <DataTable
              data={filteredBrokerage}
              columns={brokerageColumns}
              searchPlaceholder="Search brokerage transactions (Customer name, Project, Partner)..."
              searchKeys={['customerName', 'projectName', 'partnerName', 'partnerRep']}
              exportFileName="brokerage_commission_report"
            />
          ) : (
            <DataTable
              data={filteredLeads}
              columns={leadColumns}
              searchPlaceholder="Search partner leads roster (Customer name, Project, Partner)..."
              searchKeys={['customerName', 'projectInterested', 'partnerName', 'partnerRep']}
              exportFileName="partner_sourced_leads_report"
            />
          )}
        </div>
      </div>

      {/* 4. Inline Tip */}
      <div className="bg-emerald-50/40 border border-emerald-150 p-4.5 rounded-2xl flex gap-3 text-xs leading-relaxed text-emerald-800">
        <AlertCircle className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold text-emerald-950 uppercase tracking-wider text-[10px]">Settlement Compliance Notice</p>
          <p className="font-semibold text-emerald-800/90">
            Ensure brokerage invoices are formally submitted with PAN/GST details in RERA conformance before processing payment clearance. Paid commissions will be registered in the partner ledger history automatically.
          </p>
        </div>
      </div>
    </div>
  );
};
