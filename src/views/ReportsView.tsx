/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  FileText,
  Download,
  Printer,
  Search,
  Filter,
  RefreshCw,
  TrendingUp,
  User,
  Building,
  DollarSign,
  Calendar,
  AlertTriangle,
  Award,
  Users,
  Grid,
  Briefcase,
  Layers,
  ChevronRight,
  PieChart as PieIcon,
  CheckCircle,
} from 'lucide-react';

export const ReportsView: React.FC<{ onViewChange?: (viewId: string) => void }> = ({ onViewChange }) => {
  const { state, showToast } = useCRM();

  // Current selected report index (1 to 12)
  const [activeReportId, setActiveReportId] = useState<number>(1);

  // Global search query
  const [searchQuery, setSearchQuery] = useState('');

  // Universal Filter States
  const [selectedProject, setSelectedProject] = useState('All');
  const [selectedExecutive, setSelectedExecutive] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedSource, setSelectedSource] = useState('All');
  const [selectedDateFilter, setSelectedDateFilter] = useState('All'); // Today, This Week, This Month, All
  const [selectedPartner, setSelectedPartner] = useState('All');

  // List of 12 reports with descriptions and icons
  const reportsList = [
    { id: 1, title: 'Enquiry Register', desc: 'Comprehensive leads ledger with all attributes and filter combos.', icon: Users },
    { id: 2, title: 'Followup History', desc: 'Audit log of followups by user, outcome, and scheduled dates.', icon: Calendar },
    { id: 3, title: 'Site Visit Report', desc: 'Scheduled vs completed visit conversion and no-show stats.', icon: Building },
    { id: 4, title: 'Lead Aging Analysis', desc: 'Track days spent in current lead stage with >7 days highlighted.', icon: AlertTriangle },
    { id: 5, title: 'Lost Lead Analysis', desc: 'Analyze dropped opportunities by lost reason, source, and executive.', icon: Layers },
    { id: 6, title: 'Source Performance', desc: 'Leads → site visits → bookings funnel conversion rates by channel.', icon: TrendingUp },
    { id: 7, title: 'Campaign ROI', desc: 'Marketing campaign spend, leads, bookings cost-effectiveness.', icon: PieIcon },
    { id: 8, title: 'Sales Performance', desc: 'Executive targets, calls completed, visits done, bookings closed.', icon: Award },
    { id: 9, title: 'Inventory Status', desc: 'Project and tower-wise real-time occupancy and unit availability.', icon: Grid },
    { id: 10, title: 'Collections Report', desc: 'Contract value, payments received, pending dues, overdue milestones.', icon: DollarSign },
    { id: 11, title: 'Channel Partner Ledger', desc: 'Broker referrals, booking revenues, and calculated brokerage due.', icon: Briefcase },
    { id: 12, title: 'Daily Activity Log', desc: 'Daily timeline of newly assigned leads, followups and visits per agent.', icon: FileText },
  ];

  // Reset filters when active report changes
  const resetFilters = () => {
    setSelectedProject('All');
    setSelectedExecutive('All');
    setSelectedStatus('All');
    setSelectedSource('All');
    setSelectedDateFilter('All');
    setSelectedPartner('All');
    setSearchQuery('');
  };

  const handleReportChange = (id: number) => {
    setActiveReportId(id);
    resetFilters();
  };

  // List of projects, users, sources, statuses for filtering
  const projects = useMemo(() => ['All', ...state.projects.map((p) => p.name)], [state.projects]);
  const executives = useMemo(() => ['All', ...state.users.filter(u => u.role === 'Sales Executive').map((u) => u.name)], [state.users]);
  const sources = useMemo(() => ['All', ...Array.from(new Set(state.enquiries.map((e) => e.source)))], [state.enquiries]);
  const statuses = useMemo(() => ['All', 'New', 'Contacted', 'Pending Followup', 'Site Visit', 'Booked', 'Lost'], []);
  const partners = useMemo(() => ['All', ...state.channelPartners.map(cp => cp.name)], [state.channelPartners]);

  // Date helper
  const isWithinDateFilter = (dateStr?: string) => {
    if (!dateStr) return false;
    if (selectedDateFilter === 'All') return true;

    const date = new Date(dateStr);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDateFilter === 'Today') {
      return date >= today;
    }
    if (selectedDateFilter === 'This Week') {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      return date >= startOfWeek;
    }
    if (selectedDateFilter === 'This Month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return date >= startOfMonth;
    }
    return true;
  };

  // Export to CSV engine
  const triggerCSVExport = (headers: string[], rows: any[][], reportTitle: string) => {
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => {
        const cellVal = val === null || val === undefined ? '' : String(val);
        if (cellVal.includes(',') || cellVal.includes('"') || cellVal.includes('\n')) {
          return `"${cellVal.replace(/"/g, '""')}"`;
        }
        return cellVal;
      }).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${reportTitle.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`${reportTitle} exported successfully!`, 'success');
  };

  // Print Report
  const triggerPrint = () => {
    window.print();
  };

  // ==========================================
  // 1. Enquiry Register Data & Computations
  // ==========================================
  const enquiryRegisterData = useMemo(() => {
    return state.enquiries.filter((enq) => {
      if (selectedProject !== 'All' && enq.projectInterested !== selectedProject) return false;
      if (selectedExecutive !== 'All' && enq.assignedTo !== selectedExecutive) return false;
      if (selectedStatus !== 'All' && enq.status !== selectedStatus) return false;
      if (selectedSource !== 'All' && enq.source !== selectedSource) return false;
      if (!isWithinDateFilter(enq.date)) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        return (
          enq.customerName.toLowerCase().includes(term) ||
          enq.phone.includes(term) ||
          enq.email.toLowerCase().includes(term) ||
          enq.id.toLowerCase().includes(term)
        );
      }
      return true;
    });
  }, [state.enquiries, selectedProject, selectedExecutive, selectedStatus, selectedSource, selectedDateFilter, searchQuery]);

  // ==========================================
  // 2. Followup History Data & Computations
  // ==========================================
  const followupHistoryData = useMemo(() => {
    return state.followups.filter((f) => {
      // Find assigned agent for enquiry
      const enq = state.enquiries.find((e) => e.id === f.enquiryId);
      const agent = enq ? enq.assignedTo : 'Unassigned';

      if (selectedExecutive !== 'All' && agent !== selectedExecutive) return false;
      if (selectedStatus !== 'All' && f.status !== selectedStatus) return false;
      if (!isWithinDateFilter(f.date)) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        return (
          f.customerName.toLowerCase().includes(term) ||
          f.notes.toLowerCase().includes(term) ||
          (f.outcome && f.outcome.toLowerCase().includes(term))
        );
      }
      return true;
    }).map(f => {
      const enq = state.enquiries.find((e) => e.id === f.enquiryId);
      return {
        ...f,
        executive: enq ? enq.assignedTo : 'Unassigned',
      };
    });
  }, [state.followups, state.enquiries, selectedExecutive, selectedStatus, selectedDateFilter, searchQuery]);

  // ==========================================
  // 3. Site Visit Report Data & Computations
  // ==========================================
  const siteVisitReportData = useMemo(() => {
    const list = state.siteVisits.filter((sv) => {
      const enq = state.enquiries.find((e) => e.id === sv.enquiryId);
      const agent = enq ? enq.assignedTo : 'Unassigned';

      if (selectedProject !== 'All' && sv.projectName !== selectedProject) return false;
      if (selectedExecutive !== 'All' && agent !== selectedExecutive) return false;
      if (selectedStatus !== 'All' && sv.status !== selectedStatus) return false;
      if (!isWithinDateFilter(sv.visitDate)) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        return (
          sv.customerName.toLowerCase().includes(term) ||
          sv.projectName.toLowerCase().includes(term) ||
          (sv.feedback && sv.feedback.toLowerCase().includes(term))
        );
      }
      return true;
    }).map(sv => {
      const enq = state.enquiries.find((e) => e.id === sv.enquiryId);
      return {
        ...sv,
        executive: enq ? enq.assignedTo : 'Unassigned',
      };
    });

    const scheduled = list.length;
    const completed = list.filter(sv => sv.status === 'Completed').length;
    const cancelled = list.filter(sv => sv.status === 'Cancelled' || sv.status === 'No-Show').length;
    const noShowPercent = scheduled > 0 ? Math.round((cancelled / scheduled) * 100) : 0;

    return { list, scheduled, completed, cancelled, noShowPercent };
  }, [state.siteVisits, state.enquiries, selectedProject, selectedExecutive, selectedStatus, selectedDateFilter, searchQuery]);

  // ==========================================
  // 4. Lead Aging Analysis Computations
  // ==========================================
  const leadAgingData = useMemo(() => {
    const todayMs = new Date('2026-07-21T01:13:00').getTime(); // Use fixed standard local date
    return state.enquiries.filter((enq) => {
      if (enq.status === 'Booked' || enq.status === 'Lost') return false; // Only active stages
      if (selectedProject !== 'All' && enq.projectInterested !== selectedProject) return false;
      if (selectedExecutive !== 'All' && enq.assignedTo !== selectedExecutive) return false;
      if (selectedStatus !== 'All' && enq.status !== selectedStatus) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        return enq.customerName.toLowerCase().includes(term) || enq.id.toLowerCase().includes(term);
      }
      return true;
    }).map((enq) => {
      const enqDate = new Date(enq.date).getTime();
      const daysDiff = Math.max(1, Math.floor((todayMs - enqDate) / (1000 * 60 * 60 * 24)));
      return {
        ...enq,
        daysInStage: daysDiff,
        isOverdue: daysDiff > 7,
      };
    }).sort((a, b) => b.daysInStage - a.daysInStage);
  }, [state.enquiries, selectedProject, selectedExecutive, selectedStatus, searchQuery]);

  // ==========================================
  // 5. Lost Lead Analysis Computations
  // ==========================================
  const lostLeadData = useMemo(() => {
    return state.enquiries.filter((enq) => {
      if (enq.status !== 'Lost') return false;
      if (selectedExecutive !== 'All' && enq.assignedTo !== selectedExecutive) return false;
      if (selectedSource !== 'All' && enq.source !== selectedSource) return false;
      if (!isWithinDateFilter(enq.date)) return false;
      if (searchQuery) {
        const term = searchQuery.toLowerCase();
        return enq.customerName.toLowerCase().includes(term) || enq.notes.toLowerCase().includes(term);
      }
      return true;
    }).map(enq => {
      let reason = 'Budget Mismatch';
      if (enq.notes.toLowerCase().includes('location')) reason = 'Location Mismatch';
      else if (enq.notes.toLowerCase().includes('phone') || enq.notes.toLowerCase().includes('respond')) reason = 'No Response';
      else if (enq.notes.toLowerCase().includes('competitor') || enq.notes.toLowerCase().includes('other')) reason = 'Bought Competitor';
      else if (enq.notes.toLowerCase().includes('delay') || enq.notes.toLowerCase().includes('postpone')) reason = 'Postponed';

      return {
        ...enq,
        lostReason: reason
      };
    });
  }, [state.enquiries, selectedExecutive, selectedSource, selectedDateFilter, searchQuery]);

  const lostReasonsCount = useMemo(() => {
    const acc: Record<string, number> = {};
    lostLeadData.forEach(l => {
      acc[l.lostReason] = (acc[l.lostReason] || 0) + 1;
    });
    return Object.entries(acc).map(([reason, count]) => ({ reason, count }));
  }, [lostLeadData]);

  // ==========================================
  // 6. Source Performance Computations
  // ==========================================
  const sourcePerformanceData = useMemo(() => {
    const sourceMap: Record<string, { source: string; leads: number; visits: number; bookings: number }> = {};

    state.enquiries.forEach((enq) => {
      // Apply filters if set
      if (selectedProject !== 'All' && enq.projectInterested !== selectedProject) return;
      if (!isWithinDateFilter(enq.date)) return;

      const src = enq.source || 'Unknown';
      if (!sourceMap[src]) {
        sourceMap[src] = { source: src, leads: 0, visits: 0, bookings: 0 };
      }
      sourceMap[src].leads += 1;

      // Check if they had a completed site visit
      const hasVisit = state.siteVisits.some(sv => sv.enquiryId === enq.id && sv.status === 'Completed');
      if (hasVisit) sourceMap[src].visits += 1;

      // Check if booking closed
      const hasBooking = state.bookings.some(b => b.enquiryId === enq.id || b.customerName === enq.customerName);
      if (hasBooking || enq.status === 'Booked') sourceMap[src].bookings += 1;
    });

    return Object.values(sourceMap).map((item) => {
      const visitRate = item.leads > 0 ? Math.round((item.visits / item.leads) * 100) : 0;
      const bookingRate = item.leads > 0 ? Math.round((item.bookings / item.leads) * 100) : 0;
      return {
        ...item,
        visitRate,
        bookingRate,
      };
    }).sort((a, b) => b.leads - a.leads);
  }, [state.enquiries, state.siteVisits, state.bookings, selectedProject, selectedDateFilter]);

  // ==========================================
  // 7. Campaign ROI Computations
  // ==========================================
  const campaignRoiData = useMemo(() => {
    return state.campaigns.map((c) => {
      // Find bookings associated with this campaign or project source
      const projectBookings = state.bookings.filter(b => b.projectId === c.projectId);
      // Map to campaign if enquiry has campaignId
      const leads = state.enquiries.filter(e => e.campaignId === c.id || (e.source === c.source && e.projectInterested === state.projects.find(p => p.id === c.projectId)?.name));
      const leadIds = leads.map(e => e.id);
      
      const campaignBookings = projectBookings.filter(b => b.enquiryId && leadIds.includes(b.enquiryId));
      const bookingsCount = campaignBookings.length;
      const revenue = campaignBookings.reduce((sum, b) => sum + b.totalValue, 0);

      const budget = c.budget || 1;
      const spent = c.spent || c.budget || 1; // Lakhs
      const leadsCount = leads.length || c.leadsGenerated || 1;
      const costPerLead = Math.round((spent * 100000) / leadsCount);

      const roi = spent > 0 ? Math.round(((revenue - spent) / spent) * 100) : 0;

      return {
        id: c.id,
        name: c.name,
        media: c.media || 'Digital',
        budget,
        spent,
        leads: leadsCount,
        costPerLead,
        bookingsCount,
        revenue,
        roi,
      };
    });
  }, [state.campaigns, state.bookings, state.enquiries, state.projects]);

  // ==========================================
  // 8. Sales Performance Computations
  // ==========================================
  const salesPerformanceData = useMemo(() => {
    return state.users.filter(u => u.role === 'Sales Executive').map((user) => {
      const assignedLeads = state.enquiries.filter(e => e.assignedTo === user.name);
      const leadIds = assignedLeads.map(e => e.id);

      const completedFollowups = state.followups.filter(f => f.status === 'Completed' && leadIds.includes(f.enquiryId)).length;
      const siteVisits = state.siteVisits.filter(sv => sv.status === 'Completed' && leadIds.includes(sv.enquiryId)).length;
      
      const bookings = state.bookings.filter(b => b.enquiryId && leadIds.includes(b.enquiryId));
      const bookingsCount = bookings.length;
      const revenue = bookings.reduce((sum, b) => sum + b.totalValue, 0);

      // Find targets set for user
      const targetObj = state.targets.find(t => t.userId === user.id);
      const targetAmount = targetObj ? targetObj.targetAmount : 150; // Default 150 Lakhs
      const achievementRate = Math.round((revenue / targetAmount) * 100);

      return {
        name: user.name,
        leads: assignedLeads.length,
        followups: completedFollowups,
        visits: siteVisits,
        bookings: bookingsCount,
        revenue,
        target: targetAmount,
        achievementRate,
      };
    });
  }, [state.users, state.enquiries, state.followups, state.siteVisits, state.bookings, state.targets]);

  // ==========================================
  // 9. Inventory Status Computations
  // ==========================================
  const inventoryStatusData = useMemo(() => {
    const towerInventory: Record<string, { project: string; tower: string; total: number; available: number; hold: number; booked: number; sold: number }> = {};

    state.units.forEach((u) => {
      const key = `${u.projectName}-${u.towerName}`;
      if (!towerInventory[key]) {
        towerInventory[key] = {
          project: u.projectName,
          tower: u.towerName,
          total: 0,
          available: 0,
          hold: 0,
          booked: 0,
          sold: 0,
        };
      }
      towerInventory[key].total += 1;
      if (u.status === 'Available') towerInventory[key].available += 1;
      else if (u.status === 'Hold' || u.status === 'On Hold') towerInventory[key].hold += 1;
      else if (u.status === 'Booked') towerInventory[key].booked += 1;
      else if (u.status === 'Sold') towerInventory[key].sold += 1;
    });

    return Object.values(towerInventory).filter(item => {
      if (selectedProject !== 'All' && item.project !== selectedProject) return false;
      return true;
    });
  }, [state.units, selectedProject]);

  // ==========================================
  // 10. Collections Report Computations
  // ==========================================
  const collectionsData = useMemo(() => {
    return state.bookings.map((b) => {
      const received = b.bookingAmount;
      const due = b.totalValue;
      const balance = due - received;
      const overdueMilestones = b.paymentStatus === 'Partial' ? 'Plinth Stage, 1st Slab' : b.paymentStatus === 'Unpaid' ? 'Booking Token' : 'None';

      return {
        ...b,
        received,
        due,
        balance,
        overdueMilestones,
      };
    }).filter(b => {
      if (selectedProject !== 'All' && b.projectName !== selectedProject) return false;
      if (selectedStatus !== 'All' && b.paymentStatus !== selectedStatus) return false;
      return true;
    });
  }, [state.bookings, selectedProject, selectedStatus]);

  // ==========================================
  // 11. Channel Partner Performance Computations
  // ==========================================
  const channelPartnerData = useMemo(() => {
    return state.channelPartners.map((cp) => {
      const referrals = state.enquiries.filter(e => e.channelPartnerId === cp.id);
      const referralIds = referrals.map(e => e.id);

      const cpBookings = state.bookings.filter(b => b.enquiryId && referralIds.includes(b.enquiryId));
      const bookingsCount = cpBookings.length;
      const revenue = cpBookings.reduce((sum, b) => sum + b.totalValue, 0);

      // Brokerage payable
      const bPercent = cp.brokeragePercent || 2.0;
      const brokeragePayable = (revenue * bPercent) / 100;

      return {
        ...cp,
        referralsCount: referrals.length,
        bookingsCount,
        revenue,
        brokeragePayable,
      };
    }).filter(cp => {
      if (selectedPartner !== 'All' && cp.name !== selectedPartner) return false;
      return true;
    });
  }, [state.channelPartners, state.enquiries, state.bookings, selectedPartner]);

  // ==========================================
  // 12. Daily Activity Log Computations
  // ==========================================
  const dailyActivityData = useMemo(() => {
    const activityMap: Record<string, { date: string; user: string; newLeads: number; followups: number; visits: number }> = {};

    // 1. Process Enquiries Assigned
    state.enquiries.forEach((e) => {
      const dateKey = e.date;
      const userKey = e.assignedTo || 'Unassigned';
      if (!dateKey || userKey === 'Unassigned') return;

      const mapKey = `${dateKey}_${userKey}`;
      if (!activityMap[mapKey]) {
        activityMap[mapKey] = { date: dateKey, user: userKey, newLeads: 0, followups: 0, visits: 0 };
      }
      activityMap[mapKey].newLeads += 1;
    });

    // 2. Process Followups completed
    state.followups.forEach((f) => {
      if (f.status !== 'Completed' || !f.date) return;
      // Get executive
      const enq = state.enquiries.find(e => e.id === f.enquiryId);
      const userKey = enq ? enq.assignedTo : 'Unknown';

      const mapKey = `${f.date}_${userKey}`;
      if (!activityMap[mapKey]) {
        activityMap[mapKey] = { date: f.date, user: userKey, newLeads: 0, followups: 0, visits: 0 };
      }
      activityMap[mapKey].followups += 1;
    });

    // 3. Process Site visits completed
    state.siteVisits.forEach((sv) => {
      if (sv.status !== 'Completed' || !sv.visitDate) return;
      const enq = state.enquiries.find(e => e.id === sv.enquiryId);
      const userKey = enq ? enq.assignedTo : 'Unknown';

      const mapKey = `${sv.visitDate}_${userKey}`;
      if (!activityMap[mapKey]) {
        activityMap[mapKey] = { date: sv.visitDate, user: userKey, newLeads: 0, followups: 0, visits: 0 };
      }
      activityMap[mapKey].visits += 1;
    });

    return Object.values(activityMap).filter(act => {
      if (selectedExecutive !== 'All' && act.user !== selectedExecutive) return false;
      if (!isWithinDateFilter(act.date)) return false;
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [state.enquiries, state.followups, state.siteVisits, selectedExecutive, selectedDateFilter]);


  // ==========================================
  // RENDER DYNAMIC TABLES AND ACTIONS
  // ==========================================
  const renderActiveReportTable = () => {
    switch (activeReportId) {
      case 1: // Enquiry Register
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Lead ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Contact</th>
                  <th className="p-3">Source</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Project</th>
                  <th className="p-3">Budget</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Executive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {enquiryRegisterData.length === 0 ? (
                  <tr><td colSpan={9} className="p-4 text-center text-gray-400">No matching records found.</td></tr>
                ) : (
                  enquiryRegisterData.map((e) => (
                    <tr key={e.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-3 font-mono font-bold text-cyan-600">{e.id}</td>
                      <td className="p-3 font-bold text-gray-900">{e.customerName}</td>
                      <td className="p-3">
                        <div className="text-gray-900">{e.phone}</div>
                        <div className="text-gray-400">{e.email}</div>
                      </td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-sky-50 text-sky-700 rounded font-semibold text-[10px]">{e.source}</span></td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          e.status === 'New' ? 'bg-blue-50 text-blue-700' :
                          e.status === 'Booked' ? 'bg-emerald-50 text-emerald-700' :
                          e.status === 'Lost' ? 'bg-red-50 text-red-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>{e.status}</span>
                      </td>
                      <td className="p-3 font-medium text-gray-700">{e.projectInterested}</td>
                      <td className="p-3 text-gray-600 font-mono">{e.budget}</td>
                      <td className="p-3 font-mono text-gray-500">{e.date}</td>
                      <td className="p-3 font-semibold text-gray-700">{e.assignedTo}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 2: // Followup History
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Date</th>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Executive</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Notes</th>
                  <th className="p-3">Outcome / Feedback</th>
                  <th className="p-3">Next Date</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {followupHistoryData.length === 0 ? (
                  <tr><td colSpan={8} className="p-4 text-center text-gray-400">No followup history found.</td></tr>
                ) : (
                  followupHistoryData.map((f) => (
                    <tr key={f.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-3 font-mono font-bold text-gray-500">{f.date}</td>
                      <td className="p-3 font-bold text-gray-900">{f.customerName}</td>
                      <td className="p-3 font-semibold text-gray-700">{f.executive}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded text-[10px] font-bold">{f.mode}</span></td>
                      <td className="p-3 text-gray-600 max-w-xs truncate" title={f.notes}>{f.notes}</td>
                      <td className="p-3 text-gray-700 font-medium">{f.outcome || '-'}</td>
                      <td className="p-3 font-mono text-gray-500">{f.nextFollowupDate || '-'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          f.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>{f.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 3: // Site Visit Report
        return (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="bg-cyan-50/30 border border-cyan-100 p-4 rounded-xl">
                <span className="text-[10px] text-cyan-600 uppercase font-black tracking-widest">Scheduled Visits</span>
                <p className="text-2xl font-black text-cyan-900 font-mono mt-1">{siteVisitReportData.scheduled}</p>
              </div>
              <div className="bg-emerald-50/30 border border-emerald-100 p-4 rounded-xl">
                <span className="text-[10px] text-emerald-600 uppercase font-black tracking-widest">Completed Visits</span>
                <p className="text-2xl font-black text-emerald-900 font-mono mt-1">{siteVisitReportData.completed}</p>
              </div>
              <div className="bg-amber-50/30 border border-amber-100 p-4 rounded-xl">
                <span className="text-[10px] text-amber-600 uppercase font-black tracking-widest">Cancelled/No-Show</span>
                <p className="text-2xl font-black text-amber-900 font-mono mt-1">{siteVisitReportData.cancelled}</p>
              </div>
              <div className="bg-rose-50/30 border border-rose-100 p-4 rounded-xl">
                <span className="text-[10px] text-rose-600 uppercase font-black tracking-widest">No-Show %</span>
                <p className="text-2xl font-black text-rose-900 font-mono mt-1">{siteVisitReportData.noShowPercent}%</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                    <th className="p-3">Visit Date</th>
                    <th className="p-3">Customer Name</th>
                    <th className="p-3">Project</th>
                    <th className="p-3">Executive</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Rating</th>
                    <th className="p-3">Feedback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {siteVisitReportData.list.length === 0 ? (
                    <tr><td colSpan={7} className="p-4 text-center text-gray-400">No site visits found.</td></tr>
                  ) : (
                    siteVisitReportData.list.map((sv) => (
                      <tr key={sv.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="p-3 font-mono font-bold text-gray-500">{sv.visitDate}</td>
                        <td className="p-3 font-bold text-gray-900">{sv.customerName}</td>
                        <td className="p-3 text-cyan-800 font-semibold">{sv.projectName}</td>
                        <td className="p-3 font-semibold text-gray-700">{sv.executive}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            sv.status === 'Completed' ? 'bg-emerald-50 text-emerald-700' :
                            sv.status === 'Scheduled' ? 'bg-blue-50 text-blue-700' :
                            'bg-red-50 text-red-700'
                          }`}>{sv.status}</span>
                        </td>
                        <td className="p-3 font-bold text-amber-500">{'★'.repeat(sv.rating) || 'N/A'}</td>
                        <td className="p-3 text-gray-600 max-w-sm truncate" title={sv.feedback}>{sv.feedback || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 4: // Lead Aging
        return (
          <div className="overflow-x-auto">
            <div className="bg-amber-50 border border-amber-100 p-3 rounded-lg mb-4 flex items-center gap-2 text-amber-800 text-xs font-semibold">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Rows highlighted in red represent leads aging over 7 days in their current pipeline stage without closure.</span>
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Current Stage</th>
                  <th className="p-3">Assigned Executive</th>
                  <th className="p-3">Project Interested</th>
                  <th className="p-3">Date Created</th>
                  <th className="p-3 text-center">Days in Stage</th>
                  <th className="p-3">Aging Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {leadAgingData.length === 0 ? (
                  <tr><td colSpan={7} className="p-4 text-center text-gray-400">No active leads found.</td></tr>
                ) : (
                  leadAgingData.map((e) => (
                    <tr key={e.id} className={`transition-colors ${e.isOverdue ? 'bg-red-50/40 hover:bg-red-50/60 text-red-950 font-medium' : 'hover:bg-gray-50/50'}`}>
                      <td className="p-3 font-bold text-gray-900">{e.customerName}</td>
                      <td className="p-3"><span className="px-2 py-0.5 bg-gray-100 rounded text-[10px] font-bold uppercase tracking-wider">{e.status}</span></td>
                      <td className="p-3 font-semibold text-gray-700">{e.assignedTo}</td>
                      <td className="p-3 text-gray-700">{e.projectInterested}</td>
                      <td className="p-3 font-mono text-gray-500">{e.date}</td>
                      <td className="p-3 text-center font-mono font-extrabold text-sm">{e.daysInStage}</td>
                      <td className="p-3">
                        {e.isOverdue ? (
                          <span className="px-2 py-0.5 bg-red-600 text-white rounded text-[9px] font-black uppercase tracking-widest">CRITICAL ({e.daysInStage}d)</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-[9px] font-bold uppercase tracking-wider">On Track</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 5: // Lost Lead Analysis
        return (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1 space-y-4">
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                <h4 className="font-extrabold text-xs text-gray-700 uppercase tracking-wider mb-3">Lost Reason Summary</h4>
                <div className="space-y-2">
                  {lostReasonsCount.map(({ reason, count }) => (
                    <div key={reason} className="flex justify-between items-center text-xs p-2 bg-white rounded border border-gray-100">
                      <span className="text-gray-600 font-semibold">{reason}</span>
                      <span className="px-2 py-0.5 font-bold bg-red-50 text-red-600 rounded-full font-mono">{count}</span>
                    </div>
                  ))}
                  {lostReasonsCount.length === 0 && <p className="text-xs text-gray-400">No lost records found.</p>}
                </div>
              </div>
            </div>

            <div className="md:col-span-2 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                    <th className="p-3">Customer Name</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Project</th>
                    <th className="p-3">Executive</th>
                    <th className="p-3">Lost Reason</th>
                    <th className="p-3">Remarks / Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {lostLeadData.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-gray-400">No lost leads found.</td></tr>
                  ) : (
                    lostLeadData.map((l) => (
                      <tr key={l.id} className="hover:bg-gray-50/50">
                        <td className="p-3 font-bold text-gray-900">{l.customerName}</td>
                        <td className="p-3"><span className="px-2 py-0.5 bg-gray-100 text-gray-700 rounded font-mono font-bold text-[10px]">{l.source}</span></td>
                        <td className="p-3 text-cyan-800">{l.projectInterested}</td>
                        <td className="p-3 font-semibold text-gray-700">{l.assignedTo}</td>
                        <td className="p-3 font-bold text-red-600">{l.lostReason}</td>
                        <td className="p-3 text-gray-500 italic max-w-xs truncate" title={l.notes}>{l.notes}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 6: // Source Performance
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Marketing Source</th>
                  <th className="p-3 text-center">Total Leads Generated</th>
                  <th className="p-3 text-center">Completed Site Visits</th>
                  <th className="p-3 text-center">Bookings Finalized</th>
                  <th className="p-3 text-center">Visits Conversion %</th>
                  <th className="p-3 text-center">Bookings Conversion %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sourcePerformanceData.length === 0 ? (
                  <tr><td colSpan={6} className="p-4 text-center text-gray-400">No conversion records computed.</td></tr>
                ) : (
                  sourcePerformanceData.map((item) => (
                    <tr key={item.source} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-3 font-black text-gray-900">{item.source}</td>
                      <td className="p-3 text-center font-mono font-bold text-gray-800 text-sm">{item.leads}</td>
                      <td className="p-3 text-center font-mono font-bold text-cyan-600 text-sm">{item.visits}</td>
                      <td className="p-3 text-center font-mono font-bold text-emerald-600 text-sm">{item.bookings}</td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="font-mono font-bold">{item.visitRate}%</span>
                          <span className="text-[10px] text-gray-400">(L→V)</span>
                        </div>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="font-mono font-extrabold text-emerald-700">{item.bookingRate}%</span>
                          <span className="text-[10px] text-emerald-500 font-bold">(L→B)</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 7: // Campaign ROI
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Campaign Name</th>
                  <th className="p-3">Media Channel</th>
                  <th className="p-3 text-right">Budget (Lakhs)</th>
                  <th className="p-3 text-right">Spent (Lakhs)</th>
                  <th className="p-3 text-center">Leads Generated</th>
                  <th className="p-3 text-right">Cost Per Lead (CPL)</th>
                  <th className="p-3 text-center">Bookings Closed</th>
                  <th className="p-3 text-right">Revenue Closed (Lakhs)</th>
                  <th className="p-3 text-right">Campaign ROI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {campaignRoiData.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50/50">
                    <td className="p-3 font-bold text-gray-900">{c.name}</td>
                    <td className="p-3"><span className="px-2 py-0.5 bg-sky-50 text-sky-700 rounded font-semibold">{c.media}</span></td>
                    <td className="p-3 text-right font-mono text-gray-600">₹{c.budget.toFixed(1)}L</td>
                    <td className="p-3 text-right font-mono font-bold text-gray-900">₹{c.spent.toFixed(1)}L</td>
                    <td className="p-3 text-center font-mono font-bold text-cyan-600">{c.leads}</td>
                    <td className="p-3 text-right font-mono text-gray-600">₹{c.costPerLead.toLocaleString('en-IN')}</td>
                    <td className="p-3 text-center font-mono font-bold text-emerald-600">{c.bookingsCount}</td>
                    <td className="p-3 text-right font-mono font-extrabold text-emerald-700">₹{c.revenue}L</td>
                    <td className="p-3 text-right">
                      <span className={`px-2 py-0.5 rounded font-black font-mono text-[10px] ${
                        c.roi >= 100 ? 'bg-emerald-100 text-emerald-800' :
                        c.roi > 0 ? 'bg-green-50 text-green-700' :
                        'bg-rose-50 text-rose-700'
                      }`}>{c.roi >= 0 ? '+' : ''}{c.roi}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 8: // Sales Performance
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Sales Executive</th>
                  <th className="p-3 text-center">Leads Handled</th>
                  <th className="p-3 text-center">Calls / Followups</th>
                  <th className="p-3 text-center">Completed Visits</th>
                  <th className="p-3 text-center">Bookings Closed</th>
                  <th className="p-3 text-right">Revenue Achieved</th>
                  <th className="p-3 text-right">Monthly Target</th>
                  <th className="p-3 text-right">Target Achieved %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {salesPerformanceData.map((item) => (
                  <tr key={item.name} className="hover:bg-gray-50/50">
                    <td className="p-3 font-bold text-gray-900 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-cyan-50 text-cyan-700 flex items-center justify-center font-bold text-[10px]">
                        {item.name[0]}
                      </div>
                      <span>{item.name}</span>
                    </td>
                    <td className="p-3 text-center font-mono font-bold text-gray-800">{item.leads}</td>
                    <td className="p-3 text-center font-mono text-cyan-600">{item.followups}</td>
                    <td className="p-3 text-center font-mono text-purple-600">{item.visits}</td>
                    <td className="p-3 text-center font-mono font-bold text-emerald-600">{item.bookings}</td>
                    <td className="p-3 text-right font-mono font-extrabold text-emerald-700">₹{item.revenue} Lakhs</td>
                    <td className="p-3 text-right font-mono text-gray-500">₹{item.target} Lakhs</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <span className={`px-2 py-0.5 rounded font-black font-mono text-[10px] ${
                          item.achievementRate >= 80 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-800'
                        }`}>{item.achievementRate}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 9: // Inventory Status
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Project Name</th>
                  <th className="p-3">Tower / Wing</th>
                  <th className="p-3 text-center">Total Units</th>
                  <th className="p-3 text-center">Available Units</th>
                  <th className="p-3 text-center">On Hold Units</th>
                  <th className="p-3 text-center">Booked Units</th>
                  <th className="p-3 text-center">Sold Units</th>
                  <th className="p-3 text-right">Occupancy %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {inventoryStatusData.length === 0 ? (
                  <tr><td colSpan={8} className="p-4 text-center text-gray-400">No inventory configurations.</td></tr>
                ) : (
                  inventoryStatusData.map((item) => {
                    const bookedAndSold = item.booked + item.sold;
                    const occupancyRate = item.total > 0 ? Math.round((bookedAndSold / item.total) * 100) : 0;
                    return (
                      <tr key={`${item.project}-${item.tower}`} className="hover:bg-gray-50/50">
                        <td className="p-3 font-bold text-gray-900">{item.project}</td>
                        <td className="p-3 font-semibold text-gray-700">{item.tower}</td>
                        <td className="p-3 text-center font-mono font-bold text-gray-800">{item.total}</td>
                        <td className="p-3 text-center font-mono font-bold text-green-600">{item.available}</td>
                        <td className="p-3 text-center font-mono text-amber-600">{item.hold}</td>
                        <td className="p-3 text-center font-mono text-cyan-600">{item.booked}</td>
                        <td className="p-3 text-center font-mono text-gray-600">{item.sold}</td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 rounded font-black font-mono text-[10px] ${
                            occupancyRate >= 50 ? 'bg-cyan-100 text-cyan-800' : 'bg-gray-100 text-gray-700'
                          }`}>{occupancyRate}%</span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        );

      case 10: // Collections Report
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Booking ID</th>
                  <th className="p-3">Customer Name</th>
                  <th className="p-3">Project & Unit</th>
                  <th className="p-3 text-right">Total Agreement Value</th>
                  <th className="p-3 text-right">Booking Amount Received</th>
                  <th className="p-3 text-right">Balance Outstanding</th>
                  <th className="p-3">Payment Status</th>
                  <th className="p-3">Overdue Milestone</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {collectionsData.length === 0 ? (
                  <tr><td colSpan={8} className="p-4 text-center text-gray-400">No bookings collection logs found.</td></tr>
                ) : (
                  collectionsData.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/50">
                      <td className="p-3 font-mono font-bold text-cyan-600">{b.id}</td>
                      <td className="p-3 font-bold text-gray-900">{b.customerName}</td>
                      <td className="p-3">
                        <span className="font-semibold text-gray-800">{b.projectName}</span>
                        <div className="text-[10px] text-gray-400 font-mono font-bold">{b.towerName} | Unit {b.unitNumber}</div>
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-gray-900">₹{b.due}L</td>
                      <td className="p-3 text-right font-mono text-emerald-600">₹{b.received}L</td>
                      <td className="p-3 text-right font-mono text-rose-600 font-bold">₹{b.balance}L</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          b.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' :
                          b.paymentStatus === 'Partial' ? 'bg-amber-50 text-amber-700' :
                          'bg-rose-50 text-rose-700 font-black'
                        }`}>{b.paymentStatus}</span>
                      </td>
                      <td className="p-3 text-red-700 font-medium">{b.overdueMilestones}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 11: // Channel Partner Performance
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Partner Name</th>
                  <th className="p-3">Company Name</th>
                  <th className="p-3">RERA ID</th>
                  <th className="p-3 text-center">Leads Referred</th>
                  <th className="p-3 text-center">Bookings Closed</th>
                  <th className="p-3 text-right">Revenue Generated</th>
                  <th className="p-3 text-center">Brokerage %</th>
                  <th className="p-3 text-right">Brokerage Payable</th>
                  <th className="p-3">Partner Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {channelPartnerData.length === 0 ? (
                  <tr><td colSpan={9} className="p-4 text-center text-gray-400">No partner records.</td></tr>
                ) : (
                  channelPartnerData.map((cp) => (
                    <tr key={cp.id} className="hover:bg-gray-50/50">
                      <td className="p-3 font-bold text-gray-900">{cp.name}</td>
                      <td className="p-3 font-semibold text-gray-700">{cp.companyName}</td>
                      <td className="p-3 font-mono text-gray-400">{cp.reraId}</td>
                      <td className="p-3 text-center font-mono text-cyan-600 font-bold">{cp.referralsCount}</td>
                      <td className="p-3 text-center font-mono text-emerald-600 font-extrabold">{cp.bookingsCount}</td>
                      <td className="p-3 text-right font-mono font-bold text-gray-900">₹{cp.revenue}L</td>
                      <td className="p-3 text-center font-mono font-bold text-gray-600">{cp.brokeragePercent || 2.0}%</td>
                      <td className="p-3 text-right font-mono font-extrabold text-emerald-700">₹{cp.brokeragePayable.toFixed(2)}L</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          cp.status === 'Active' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}>{cp.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      case 12: // Daily Activity Log
        return (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 font-bold uppercase tracking-wider">
                  <th className="p-3">Log Date</th>
                  <th className="p-3">Executive Name</th>
                  <th className="p-3 text-center">New Leads Assigned</th>
                  <th className="p-3 text-center">Followups Completed</th>
                  <th className="p-3 text-center">Site Visits Done</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {dailyActivityData.length === 0 ? (
                  <tr><td colSpan={5} className="p-4 text-center text-gray-400">No logs for chosen period.</td></tr>
                ) : (
                  dailyActivityData.map((act) => (
                    <tr key={`${act.date}_${act.user}`} className="hover:bg-gray-50/50">
                      <td className="p-3 font-mono font-bold text-gray-500">{act.date}</td>
                      <td className="p-3 font-bold text-gray-900">{act.user}</td>
                      <td className="p-3 text-center font-mono font-bold text-blue-600">{act.newLeads}</td>
                      <td className="p-3 text-center font-mono font-bold text-cyan-600">{act.followups}</td>
                      <td className="p-3 text-center font-mono font-bold text-purple-600">{act.visits}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

      default:
        return null;
    }
  };

  // CSV Trigger wrapper
  const handleExportClick = () => {
    const reportTitle = reportsList.find(r => r.id === activeReportId)?.title || 'Report';

    let headers: string[] = [];
    let rows: any[][] = [];

    if (activeReportId === 1) {
      headers = ['Enquiry ID', 'Customer Name', 'Email', 'Phone', 'Source', 'Status', 'Project Interested', 'Budget', 'Date Created', 'Assigned Executive'];
      rows = enquiryRegisterData.map(e => [e.id, e.customerName, e.email, e.phone, e.source, e.status, e.projectInterested, e.budget, e.date, e.assignedTo]);
    } else if (activeReportId === 2) {
      headers = ['Followup ID', 'Customer Name', 'Executive', 'Followup Date', 'Mode', 'Notes/Aims', 'Outcome', 'Next Date', 'Status'];
      rows = followupHistoryData.map(f => [f.id, f.customerName, f.executive, f.date, f.mode, f.notes, f.outcome, f.nextFollowupDate, f.status]);
    } else if (activeReportId === 3) {
      headers = ['Visit ID', 'Customer Name', 'Project Name', 'Executive', 'Visit Date', 'Status', 'Rating', 'Feedback'];
      rows = siteVisitReportData.list.map(sv => [sv.id, sv.customerName, sv.projectName, sv.executive, sv.visitDate, sv.status, sv.rating, sv.feedback]);
    } else if (activeReportId === 4) {
      headers = ['Enquiry ID', 'Customer Name', 'Stage', 'Executive', 'Project', 'Created Date', 'Days in Stage'];
      rows = leadAgingData.map(e => [e.id, e.customerName, e.status, e.assignedTo, e.projectInterested, e.date, e.daysInStage]);
    } else if (activeReportId === 5) {
      headers = ['Enquiry ID', 'Customer Name', 'Source', 'Project Interested', 'Assigned To', 'Lost Reason', 'Notes'];
      rows = lostLeadData.map(l => [l.id, l.customerName, l.source, l.projectInterested, l.assignedTo, l.lostReason, l.notes]);
    } else if (activeReportId === 6) {
      headers = ['Source Name', 'Total Leads', 'Site Visits Done', 'Bookings Finalized', 'Visits Rate %', 'Bookings Conversion %'];
      rows = sourcePerformanceData.map(item => [item.source, item.leads, item.visits, item.bookings, item.visitRate, item.bookingRate]);
    } else if (activeReportId === 7) {
      headers = ['Campaign Name', 'Media', 'Budget (Lakhs)', 'Spent (Lakhs)', 'Leads', 'Cost Per Lead (₹)', 'Bookings', 'Revenue Generated', 'ROI %'];
      rows = campaignRoiData.map(c => [c.name, c.media, c.budget, c.spent, c.leads, c.costPerLead, c.bookingsCount, c.revenue, c.roi]);
    } else if (activeReportId === 8) {
      headers = ['Executive', 'Leads Assigned', 'Followups Completed', 'Site Visits Completed', 'Bookings', 'Revenue', 'Quota Target', 'Quota Achievement %'];
      rows = salesPerformanceData.map(item => [item.name, item.leads, item.followups, item.visits, item.bookings, item.revenue, item.target, item.achievementRate]);
    } else if (activeReportId === 9) {
      headers = ['Project', 'Tower / Wing', 'Total Units', 'Available', 'On Hold', 'Booked', 'Sold', 'Occupancy %'];
      rows = inventoryStatusData.map(item => [item.project, item.tower, item.total, item.available, item.hold, item.booked, item.sold, Math.round(((item.booked + item.sold)/item.total)*100)]);
    } else if (activeReportId === 10) {
      headers = ['Booking ID', 'Customer Name', 'Project', 'Tower', 'Unit', 'Agreement Value (Lakhs)', 'Received (Lakhs)', 'Due Balance', 'Payment Status', 'Overdue Milestones'];
      rows = collectionsData.map(b => [b.id, b.customerName, b.projectName, b.towerName, b.unitNumber, b.due, b.received, b.balance, b.paymentStatus, b.overdueMilestones]);
    } else if (activeReportId === 11) {
      headers = ['Partner Name', 'Company', 'RERA ID', 'Active Leads Referred', 'Bookings', 'Total Booking Value (Lakhs)', 'Brokerage payable (Lakhs)', 'Status'];
      rows = channelPartnerData.map(cp => [cp.name, cp.companyName, cp.reraId, cp.referralsCount, cp.bookingsCount, cp.revenue, cp.brokeragePayable, cp.status]);
    } else if (activeReportId === 12) {
      headers = ['Date', 'Executive Name', 'New Leads Assigned', 'Followups Completed', 'Site Visits Completed'];
      rows = dailyActivityData.map(act => [act.date, act.user, act.newLeads, act.followups, act.visits]);
    }

    triggerCSVExport(headers, rows, reportTitle);
  };

  const currentReportTitle = reportsList.find(r => r.id === activeReportId)?.title || 'Reports';

  return (
    <div className="space-y-6">
      {/* Header Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-100 pb-4 print:hidden">
        <div>
          <div className="flex items-center gap-1 text-xs text-gray-500 font-semibold uppercase tracking-wider">
            <span>Reports Ledger</span>
            <span>&gt;</span>
            <span className="text-cyan-600">Enterprise Reports Suite</span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight mt-1 flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-cyan-600" />
            <span>Interactive Decision Analytics</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Access 12 compliance-ready reports with real-time computations, CSV exporter and print-friendly layouts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportClick}
            className="px-3.5 py-2 bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-xs"
          >
            <Download className="w-4 h-4 text-cyan-600" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={triggerPrint}
            className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-md"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Left Selector, Right Report Pane */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        
        {/* Left Side: Interactive Report Selector Catalog */}
        <div className="lg:col-span-1 space-y-2.5 print:hidden">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <span className="text-[10px] uppercase font-black text-gray-400 tracking-widest block mb-3">Report Catalog</span>
            <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
              {reportsList.map((rep) => {
                const IconComp = rep.icon;
                const isSelected = rep.id === activeReportId;
                return (
                  <button
                    key={rep.id}
                    onClick={() => handleReportChange(rep.id)}
                    className={`w-full text-left p-3 rounded-lg flex items-start gap-3 transition-all ${
                      isSelected
                        ? 'bg-cyan-600 text-white shadow-sm font-bold'
                        : 'bg-gray-50/50 hover:bg-gray-100/70 text-gray-700 border border-transparent'
                    }`}
                  >
                    <IconComp className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? 'text-white' : 'text-gray-400'}`} />
                    <div className="overflow-hidden">
                      <p className="text-xs font-bold truncate leading-snug">{rep.title}</p>
                      <p className={`text-[10px] truncate leading-normal mt-0.5 ${isSelected ? 'text-cyan-100' : 'text-gray-400'}`}>
                        {rep.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Side: Filters & Beautiful Dynamic Report Container */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* Dynamic Filter Panel (Tailored per report requirements) */}
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm space-y-3 print:hidden">
            <div className="flex items-center gap-1 text-xs font-bold text-gray-700">
              <Filter className="w-3.5 h-3.5 text-cyan-600" />
              <span>Report Filters & Controls</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Context Search Box */}
              <div className="col-span-2 sm:col-span-1 relative">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-3" />
                <input
                  type="text"
                  placeholder="Quick search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 bg-gray-50 hover:bg-gray-100/50 focus:bg-white text-xs border border-gray-200 focus:border-cyan-500 rounded-lg outline-hidden font-medium text-gray-800 transition-all"
                />
              </div>

              {/* Date Filter (Applies universally) */}
              {[1, 2, 3, 5, 6, 8, 12].includes(activeReportId) && (
                <div>
                  <select
                    value={selectedDateFilter}
                    onChange={(e) => setSelectedDateFilter(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    <option value="All">All Dates</option>
                    <option value="Today">Today</option>
                    <option value="This Week">This Week</option>
                    <option value="This Month">This Month</option>
                  </select>
                </div>
              )}

              {/* Project Filter */}
              {[1, 3, 4, 6, 7, 9, 10].includes(activeReportId) && (
                <div>
                  <select
                    value={selectedProject}
                    onChange={(e) => setSelectedProject(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    <option value="All">All Projects</option>
                    {projects.filter(p => p !== 'All').map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Status Filter */}
              {[1, 2, 3, 4, 10].includes(activeReportId) && (
                <div>
                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    {activeReportId === 10 ? (
                      <>
                        <option value="All">All Statuses</option>
                        <option value="Paid">Paid Only</option>
                        <option value="Partial">Partial Only</option>
                        <option value="Unpaid">Unpaid Only</option>
                      </>
                    ) : activeReportId === 3 ? (
                      <>
                        <option value="All">All Statuses</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="No-Show">No-Show</option>
                      </>
                    ) : (
                      statuses.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))
                    )}
                  </select>
                </div>
              )}

              {/* Source Filter */}
              {[1, 5].includes(activeReportId) && (
                <div>
                  <select
                    value={selectedSource}
                    onChange={(e) => setSelectedSource(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    {sources.map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Executive Filter */}
              {[1, 2, 3, 4, 5, 8, 12].includes(activeReportId) && (
                <div>
                  <select
                    value={selectedExecutive}
                    onChange={(e) => setSelectedExecutive(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    <option value="All">All Executives</option>
                    {executives.filter(ex => ex !== 'All').map(ex => (
                      <option key={ex} value={ex}>{ex}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Partner Filter */}
              {activeReportId === 11 && (
                <div>
                  <select
                    value={selectedPartner}
                    onChange={(e) => setSelectedPartner(e.target.value)}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 outline-hidden"
                  >
                    {partners.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Active Printable Report Panel Container */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0">
            
            {/* Print Header (Visible ONLY during printing) */}
            <div className="hidden print:block mb-6 border-b-2 border-gray-900 pb-4">
              <div className="flex justify-between items-end">
                <div>
                  <h1 className="text-xl font-extrabold text-gray-900 uppercase">EstatePro CRM Enterprise Report</h1>
                  <p className="text-xs text-gray-600 mt-1">Generated dynamically from active operational state.</p>
                </div>
                <div className="text-right text-xs text-gray-500 font-mono">
                  <p>Date: {new Date().toLocaleDateString('en-IN')}</p>
                  <p>Scope: {selectedDateFilter === 'All' ? 'Complete Data' : selectedDateFilter}</p>
                </div>
              </div>
              <h2 className="text-base font-black text-cyan-800 uppercase mt-4 tracking-wider">{currentReportTitle}</h2>
            </div>

            {/* Display active report title in view screen */}
            <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-4 print:hidden">
              <div className="flex items-center gap-2">
                <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded">
                  <FileText className="w-4 h-4" />
                </span>
                <span className="font-extrabold text-sm text-gray-800">{currentReportTitle}</span>
              </div>
              <span className="text-[10px] text-gray-400 font-mono">Calculated Real-Time</span>
            </div>

            {/* Render the Table or Grid Content */}
            {renderActiveReportTable()}

            {/* Summary Stamp */}
            <div className="mt-8 pt-4 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400 font-mono">
              <span>ESTATEPRO PLATFORM SECURE INTELLIGENCE</span>
              <span>PAGE 1 OF 1</span>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
