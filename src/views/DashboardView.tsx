/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import {
  TrendingUp,
  Users,
  Target,
  Megaphone,
  DollarSign,
  Building,
  Handshake,
  CheckCircle2,
  Calendar,
  AlertCircle,
  Database,
  RefreshCw,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Printer,
  ChevronRight,
  Sparkles,
  UserCheck,
  CheckSquare,
  Search,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';

interface DashboardProps {
  subTab: 'graphical' | 'static' | 'control-panel';
  onViewChange?: (viewId: string) => void;
}

export const DashboardView: React.FC<DashboardProps> = ({ subTab, onViewChange }) => {
  const { state, showToast, addRecord } = useCRM();

  // -------------------------------------------------------------
  // STATE: Global Date Range & Filter Settings
  // -------------------------------------------------------------
  const [dateFilter, setDateFilter] = useState<'Today' | 'This Week' | 'This Month' | 'Quarter' | 'Custom'>('This Month');
  const [customStart, setCustomStart] = useState('2026-07-01');
  const [customEnd, setCustomEnd] = useState('2026-07-31');

  // Interactive Project Selection for the Inventory Donut Chart
  const [donutProjectId, setDonutProjectId] = useState<string>('proj-1');

  // -------------------------------------------------------------
  // STATE: 7.3 Control Panel Settings (Persisted in localStorage)
  // -------------------------------------------------------------
  const [defaultFollowupGap, setDefaultFollowupGap] = useState<number>(3);
  const [autoReleaseHoldHours, setAutoReleaseHoldHours] = useState<number>(24);
  const [duplicateCheck, setDuplicateCheck] = useState<boolean>(true);
  const [leadAssignmentRule, setLeadAssignmentRule] = useState<string>('Round Robin');
  const [workingHoursStart, setWorkingHoursStart] = useState<string>('09:00');
  const [workingHoursEnd, setWorkingHoursEnd] = useState<string>('18:00');
  const [currencyFormat, setCurrencyFormat] = useState<string>('INR (₹ Lakhs)');
  const [dateFormat, setDateFormat] = useState<string>('DD-MM-YYYY');

  // Load persisted admin settings on mount
  useEffect(() => {
    const savedGap = localStorage.getItem('ep_followup_gap');
    if (savedGap) setDefaultFollowupGap(Number(savedGap));

    const savedHold = localStorage.getItem('ep_hold_hours');
    if (savedHold) setAutoReleaseHoldHours(Number(savedHold));

    const savedDup = localStorage.getItem('ep_dup_check');
    if (savedDup) setDuplicateCheck(savedDup === 'true');

    const savedRule = localStorage.getItem('ep_assign_rule');
    if (savedRule) setLeadAssignmentRule(savedRule);

    const savedHrsStart = localStorage.getItem('ep_hrs_start');
    if (savedHrsStart) setWorkingHoursStart(savedHrsStart);

    const savedHrsEnd = localStorage.getItem('ep_hrs_end');
    if (savedHrsEnd) setWorkingHoursEnd(savedHrsEnd);

    const savedCurr = localStorage.getItem('ep_currency_fmt');
    if (savedCurr) setCurrencyFormat(savedCurr);

    const savedDateFmt = localStorage.getItem('ep_date_fmt');
    if (savedDateFmt) setDateFormat(savedDateFmt);
  }, []);

  // Save Config handler
  const handleSaveConfig = (key: string, val: any) => {
    localStorage.setItem(key, String(val));
    showToast('Admin configuration saved and applied!', 'success');
  };

  // -------------------------------------------------------------
  // DATE FILTER EVALUATION LOGIC (Standard local date context: 2026-07-21)
  // -------------------------------------------------------------
  const baseToday = useMemo(() => new Date('2026-07-21T01:13:00'), []);

  const filterByDateRange = (dateStr?: string) => {
    if (!dateStr) return false;
    const date = new Date(dateStr);
    const today = new Date(baseToday);
    today.setHours(0, 0, 0, 0);

    if (dateFilter === 'Today') {
      return date >= today;
    }
    if (dateFilter === 'This Week') {
      const startOfWeek = new Date(today);
      startOfWeek.setDate(today.getDate() - today.getDay());
      return date >= startOfWeek;
    }
    if (dateFilter === 'This Month') {
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      return date >= startOfMonth;
    }
    if (dateFilter === 'Quarter') {
      const quarterMonth = Math.floor(today.getMonth() / 3) * 3;
      const startOfQuarter = new Date(today.getFullYear(), quarterMonth, 1);
      return date >= startOfQuarter;
    }
    if (dateFilter === 'Custom' && customStart && customEnd) {
      const start = new Date(customStart);
      const end = new Date(customEnd);
      end.setHours(23, 59, 59, 999);
      return date >= start && date <= end;
    }
    return true; // All default
  };

  // -------------------------------------------------------------
  // DYNAMIC COMPUTATIONS & METRICS
  // -------------------------------------------------------------

  // 1. Leads
  const filteredLeads = useMemo(() => {
    return state.enquiries.filter((e) => filterByDateRange(e.date));
  }, [state.enquiries, dateFilter, customStart, customEnd]);

  // Lead growth vs last month
  const leadGrowthStats = useMemo(() => {
    const thisMonthStart = new Date(baseToday.getFullYear(), baseToday.getMonth(), 1);
    const lastMonthStart = new Date(baseToday.getFullYear(), baseToday.getMonth() - 1, 1);
    const lastMonthEnd = new Date(baseToday.getFullYear(), baseToday.getMonth(), 0);

    const leadsThisMonth = state.enquiries.filter((e) => {
      const d = new Date(e.date);
      return d >= thisMonthStart && d <= baseToday;
    }).length;

    const leadsLastMonth = state.enquiries.filter((e) => {
      const d = new Date(e.date);
      return d >= lastMonthStart && d <= lastMonthEnd;
    }).length;

    const percent = leadsLastMonth > 0 ? Math.round(((leadsThisMonth - leadsLastMonth) / leadsLastMonth) * 100) : 100;
    return { thisMonth: leadsThisMonth, lastMonth: leadsLastMonth, percent };
  }, [state.enquiries, baseToday]);

  // 2. Site Visits
  const filteredSiteVisitsCount = useMemo(() => {
    return state.siteVisits.filter((sv) => filterByDateRange(sv.visitDate) && sv.status === 'Completed').length;
  }, [state.siteVisits, dateFilter, customStart, customEnd]);

  // 3. Bookings
  const filteredBookings = useMemo(() => {
    return state.bookings.filter((b) => filterByDateRange(b.bookingDate));
  }, [state.bookings, dateFilter, customStart, customEnd]);

  const bookingCount = filteredBookings.length;

  // 4. Booking Revenue Value ₹
  const totalBookingValue = useMemo(() => {
    return filteredBookings.reduce((sum, b) => sum + b.totalValue, 0);
  }, [filteredBookings]);

  // 5. Pending Followups Today (Red if > 0)
  const pendingFollowupsToday = useMemo(() => {
    const todayStr = baseToday.toISOString().split('T')[0];
    return state.followups.filter((f) => f.status === 'Pending' && f.nextFollowupDate === todayStr).length;
  }, [state.followups, baseToday]);

  // 6. Conversion Rate %
  const conversionRate = useMemo(() => {
    const totalCount = filteredLeads.length;
    if (totalCount === 0) return 0;
    return Math.round((bookingCount / totalCount) * 100);
  }, [filteredLeads, bookingCount]);

  // -------------------------------------------------------------
  // CHART DATA COMPILATION
  // -------------------------------------------------------------

  // (1) Lead Funnel Data
  const leadFunnelData = useMemo(() => {
    const counts = {
      'New': 0,
      'Contacted': 0,
      'Pending Followup': 0,
      'Site Visit': 0,
      'Booked': 0,
      'Lost': 0,
    };
    filteredLeads.forEach((e) => {
      if (counts[e.status] !== undefined) {
        counts[e.status]++;
      }
    });

    return [
      { stage: '1. New Leads', value: counts['New'], fill: '#2563eb' },
      { stage: '2. Contacted', value: counts['Contacted'], fill: '#3b82f6' },
      { stage: '3. Qualified', value: counts['Pending Followup'], fill: '#06b6d4' },
      { stage: '4. Site Visit', value: counts['Site Visit'], fill: '#eab308' },
      { stage: '5. Booked', value: counts['Booked'], fill: '#10b981' },
    ];
  }, [filteredLeads]);

  // (2) Leads by Source Pie Chart
  const leadSourcePieData = useMemo(() => {
    const sourceMap: Record<string, number> = {};
    filteredLeads.forEach((e) => {
      sourceMap[e.source] = (sourceMap[e.source] || 0) + 1;
    });
    return Object.entries(sourceMap).map(([name, value]) => ({ name, value }));
  }, [filteredLeads]);

  const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'];

  // (3) Historical Month Trend Line (Last 6 Months calculated dynamically)
  const monthlyTrendData = useMemo(() => {
    const trend = [];
    for (let i = 5; i >= 0; i--) {
      const dateOffset = new Date(baseToday.getFullYear(), baseToday.getMonth() - i, 1);
      const monthNum = dateOffset.getMonth();
      const year = dateOffset.getFullYear();
      const monthLabel = dateOffset.toLocaleString('default', { month: 'short' });

      const monthlyLeads = state.enquiries.filter((e) => {
        const d = new Date(e.date);
        return d.getMonth() === monthNum && d.getFullYear() === year;
      }).length;

      const monthlyBookings = state.bookings.filter((b) => {
        const d = new Date(b.bookingDate);
        return d.getMonth() === monthNum && d.getFullYear() === year;
      }).length;

      trend.push({
        month: `${monthLabel} ${year}`,
        Leads: monthlyLeads,
        Bookings: monthlyBookings,
      });
    }
    return trend;
  }, [state.enquiries, state.bookings, baseToday]);

  // (4) Sales Team Leaderboard (Bookings value by user)
  const salesLeaderboardData = useMemo(() => {
    return state.users
      .filter((u) => u.role === 'Sales Executive')
      .map((user) => {
        const leads = state.enquiries.filter((e) => e.assignedTo === user.name).map((e) => e.id);
        const revenue = state.bookings
          .filter((b) => b.enquiryId && leads.includes(b.enquiryId))
          .reduce((sum, b) => sum + b.totalValue, 0);

        return {
          name: user.name.split(' ')[0],
          'Booking Value (Lakhs)': revenue,
        };
      })
      .sort((a, b) => b['Booking Value (Lakhs)'] - a['Booking Value (Lakhs)']);
  }, [state.users, state.enquiries, state.bookings]);

  // (5) Inventory Donut Chart per Project
  const selectedProjectObj = useMemo(() => {
    return state.projects.find((p) => p.id === donutProjectId) || state.projects[0];
  }, [state.projects, donutProjectId]);

  const inventoryDonutData = useMemo(() => {
    const counts = { Available: 0, Hold: 0, Booked: 0, Sold: 0 };
    state.units
      .filter((u) => u.projectId === donutProjectId)
      .forEach((u) => {
        const statusKey = u.status === 'On Hold' ? 'Hold' : u.status === 'Available' ? 'Available' : u.status === 'Booked' ? 'Booked' : 'Sold';
        if (counts[statusKey] !== undefined) counts[statusKey]++;
      });

    return [
      { name: 'Available', value: counts.Available, fill: '#10b981' },
      { name: 'On Hold', value: counts.Hold, fill: '#f59e0b' },
      { name: 'Booked', value: counts.Booked, fill: '#06b6d4' },
      { name: 'Sold', value: counts.Sold, fill: '#64748b' },
    ].filter((item) => item.value > 0);
  }, [state.units, donutProjectId]);

  // (6) Today's Panels Lists
  const todayFollowupsList = useMemo(() => {
    const todayStr = baseToday.toISOString().split('T')[0];
    return state.followups.filter((f) => f.status === 'Pending' && f.nextFollowupDate === todayStr).slice(0, 5);
  }, [state.followups, baseToday]);

  const todaySiteVisitsList = useMemo(() => {
    const todayStr = baseToday.toISOString().split('T')[0];
    return state.siteVisits.filter((sv) => sv.status === 'Scheduled' && sv.visitDate === todayStr).slice(0, 5);
  }, [state.siteVisits, baseToday]);


  // -------------------------------------------------------------
  // STATIC PRINT-READY CALCULATIONS (7.2)
  // -------------------------------------------------------------
  const staticCounts = useMemo(() => {
    // 1. Source wise
    const srcMap: Record<string, { leads: number; bookings: number; value: number }> = {};
    state.enquiries.forEach((e) => {
      if (!filterByDateRange(e.date)) return;
      if (!srcMap[e.source]) srcMap[e.source] = { leads: 0, bookings: 0, value: 0 };
      srcMap[e.source].leads++;
      if (e.status === 'Booked') srcMap[e.source].bookings++;
    });
    state.bookings.forEach((b) => {
      if (!filterByDateRange(b.bookingDate)) return;
      const enq = state.enquiries.find((e) => e.id === b.enquiryId);
      const src = enq ? enq.source : 'Direct/Walk-in';
      if (!srcMap[src]) srcMap[src] = { leads: 0, bookings: 0, value: 0 };
      srcMap[src].value += b.totalValue;
    });

    // 2. Project wise
    const projMap: Record<string, { leads: number; bookings: number; value: number }> = {};
    state.enquiries.forEach((e) => {
      if (!filterByDateRange(e.date)) return;
      const proj = e.projectInterested;
      if (!projMap[proj]) projMap[proj] = { leads: 0, bookings: 0, value: 0 };
      projMap[proj].leads++;
    });
    state.bookings.forEach((b) => {
      if (!filterByDateRange(b.bookingDate)) return;
      const proj = b.projectName;
      if (!projMap[proj]) projMap[proj] = { leads: 0, bookings: 0, value: 0 };
      projMap[proj].bookings++;
      projMap[proj].value += b.totalValue;
    });

    // 3. User wise
    const userMap: Record<string, { leads: number; followups: number; bookings: number }> = {};
    state.enquiries.forEach((e) => {
      if (!filterByDateRange(e.date)) return;
      const usr = e.assignedTo || 'Unassigned';
      if (!userMap[usr]) userMap[usr] = { leads: 0, followups: 0, bookings: 0 };
      userMap[usr].leads++;
      if (e.status === 'Booked') userMap[usr].bookings++;
    });
    state.followups.forEach((f) => {
      if (!filterByDateRange(f.date)) return;
      const enq = state.enquiries.find((e) => e.id === f.enquiryId);
      const usr = enq ? enq.assignedTo : 'System';
      if (usr) {
        if (!userMap[usr]) userMap[usr] = { leads: 0, followups: 0, bookings: 0 };
        userMap[usr].followups++;
      }
    });

    // 4. Stage wise
    const stageMap: Record<string, number> = {
      New: 0,
      Contacted: 0,
      'Pending Followup': 0,
      'Site Visit': 0,
      Booked: 0,
      Lost: 0,
    };
    state.enquiries.forEach((e) => {
      if (!filterByDateRange(e.date)) return;
      if (stageMap[e.status] !== undefined) stageMap[e.status]++;
    });

    return {
      sources: Object.entries(srcMap).map(([source, val]) => ({ source, ...val })),
      projects: Object.entries(projMap).map(([project, val]) => ({ project, ...val })),
      users: Object.entries(userMap).map(([user, val]) => ({ user, ...val })),
      stages: Object.entries(stageMap).map(([stage, count]) => ({ stage, count })),
    };
  }, [state.enquiries, state.bookings, state.followups, dateFilter, customStart, customEnd]);


  return (
    <div className="space-y-6">
      {/* -------------------------------------------------------------
          TOP BAR: TITLE & GLOBAL DATE RANGE SELECTOR
         ------------------------------------------------------------- */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4 print:hidden">
        <div>
          <div className="flex items-center gap-1 text-xs text-gray-500 font-bold uppercase tracking-wider">
            <span>Home</span>
            <span>&gt;</span>
            <span className="text-cyan-600">
              {subTab === 'graphical' ? 'Visual Insights' : subTab === 'static' ? 'Dense Tabular summary' : 'System Administration'}
            </span>
          </div>
          <h2 className="text-2xl font-black text-gray-900 tracking-tight mt-1">
            {subTab === 'graphical' ? 'Performance Insights' : subTab === 'static' ? 'Static Operations Summary' : 'Control Panel & Rules'}
          </h2>
        </div>

        {/* Global Date Filter Options (Visible on Graphical and Static) */}
        {subTab !== 'control-panel' && (
          <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-xl border border-gray-100 shadow-xs self-start">
            {(['Today', 'This Week', 'This Month', 'Quarter', 'Custom'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setDateFilter(filter)}
                className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                  dateFilter === filter ? 'bg-cyan-600 text-white shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                {filter}
              </button>
            ))}

            {dateFilter === 'Custom' && (
              <div className="flex items-center gap-1.5 ml-2 border-l border-gray-100 pl-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="px-2 py-0.5 border border-gray-200 rounded text-xs font-semibold text-gray-700 outline-hidden"
                />
                <span className="text-gray-400 text-xs">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="px-2 py-0.5 border border-gray-200 rounded text-xs font-semibold text-gray-700 outline-hidden"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* -------------------------------------------------------------
          RENDER 1: GRAPHICAL DASHBOARD (7.1)
         ------------------------------------------------------------- */}
      {subTab === 'graphical' && (
        <div className="space-y-6">
          {/* Top KPI Cards (Clickable) */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            
            {/* Total Leads Card */}
            <div
              onClick={() => onViewChange?.('enquiry/all')}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Leads</span>
                <Users className="w-4 h-4 text-cyan-600 group-hover:scale-110 transition-transform" />
              </div>
              <div className="mt-2.5">
                <p className="text-2xl font-black text-gray-900 font-mono">{filteredLeads.length}</p>
                <div className="flex items-center gap-1 mt-1 text-[10px]">
                  {leadGrowthStats.percent >= 0 ? (
                    <span className="text-emerald-600 font-bold flex items-center">
                      <ArrowUpRight className="w-3 h-3" />
                      +{leadGrowthStats.percent}%
                    </span>
                  ) : (
                    <span className="text-rose-600 font-bold flex items-center">
                      <ArrowDownRight className="w-3 h-3" />
                      {leadGrowthStats.percent}%
                    </span>
                  )}
                  <span className="text-gray-400">vs last month</span>
                </div>
              </div>
            </div>

            {/* Site Visits Card */}
            <div
              onClick={() => onViewChange?.('enquiry/site-visits')}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Site Visits</span>
                <Building className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
              </div>
              <div className="mt-2.5">
                <p className="text-2xl font-black text-gray-900 font-mono">{filteredSiteVisitsCount}</p>
                <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                  <span>Completed visits</span>
                </p>
              </div>
            </div>

            {/* Bookings Card */}
            <div
              onClick={() => onViewChange?.('bookings/all')}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Bookings</span>
                <CheckSquare className="w-4 h-4 text-blue-600 group-hover:scale-110 transition-transform" />
              </div>
              <div className="mt-2.5">
                <p className="text-2xl font-black text-gray-900 font-mono">{bookingCount}</p>
                <p className="text-[10px] text-gray-400 mt-1">Acquired contracts</p>
              </div>
            </div>

            {/* Booking Value Card */}
            <div
              onClick={() => onViewChange?.('bookings/all')}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Booking Value</span>
                <DollarSign className="w-4 h-4 text-emerald-600 group-hover:scale-110 transition-transform" />
              </div>
              <div className="mt-2.5">
                <p className="text-2xl font-black text-emerald-700 font-mono">₹{totalBookingValue}L</p>
                <p className="text-[10px] text-gray-400 mt-1">Indian Rupee (Lakhs)</p>
              </div>
            </div>

            {/* Pending Followups Card (Red if > 0) */}
            <div
              onClick={() => onViewChange?.('enquiry/followups')}
              className={`p-4 rounded-xl border shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group ${
                pendingFollowupsToday > 0
                  ? 'bg-red-50/50 border-red-200 text-red-900'
                  : 'bg-white border-gray-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${pendingFollowupsToday > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  Followups Today
                </span>
                <Clock className={`w-4 h-4 group-hover:scale-110 transition-transform ${pendingFollowupsToday > 0 ? 'text-red-600' : 'text-gray-400'}`} />
              </div>
              <div className="mt-2.5">
                <p className={`text-2xl font-black font-mono ${pendingFollowupsToday > 0 ? 'text-red-700 font-black' : 'text-gray-900'}`}>
                  {pendingFollowupsToday}
                </p>
                <p className={`text-[10px] mt-1 ${pendingFollowupsToday > 0 ? 'text-red-600/90 font-bold animate-pulse' : 'text-gray-400'}`}>
                  {pendingFollowupsToday > 0 ? 'Immediate action required!' : 'Up to date'}
                </p>
              </div>
            </div>

            {/* Conversion % Card */}
            <div
              onClick={() => onViewChange?.('enquiry/all')}
              className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs hover:shadow-md cursor-pointer transition-all flex flex-col justify-between group"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Conversion %</span>
                <Target className="w-4 h-4 text-purple-600 group-hover:scale-110 transition-transform" />
              </div>
              <div className="mt-2.5">
                <p className="text-2xl font-black text-gray-900 font-mono">{conversionRate}%</p>
                <p className="text-[10px] text-gray-400 mt-1">Bookings / leads ratio</p>
              </div>
            </div>

          </div>

          {/* Visual Graphs Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            
            {/* Chart (1): Lead Funnel Stage Distribution */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-cyan-600" />
                  <span>Lead Pipeline Funnel</span>
                </h3>
                <p className="text-[10px] text-gray-400">Total count distribution across incremental pipeline stages</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={leadFunnelData} layout="vertical" margin={{ left: 10, right: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f3f4f6" />
                    <XAxis type="number" fontSize={11} stroke="#9ca3af" />
                    <YAxis dataKey="stage" type="category" fontSize={11} stroke="#9ca3af" width={80} />
                    <Tooltip cursor={{ fill: '#f8fafc' }} />
                    <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                      {leadFunnelData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart (2): Lead by Source Donut */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                  <Megaphone className="w-4 h-4 text-cyan-600" />
                  <span>Leads by Marketing Source</span>
                </h3>
                <p className="text-[10px] text-gray-400">Attributing acquired leads to active marketing channels</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="h-56 sm:col-span-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={leadSourcePieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {leadSourcePieData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-7 space-y-1.5">
                  {leadSourcePieData.length === 0 ? (
                    <p className="text-xs text-gray-400">No lead sources recorded in period.</p>
                  ) : (
                    leadSourcePieData.map((item, index) => (
                      <div key={item.name} className="flex items-center justify-between p-1.5 border border-gray-50 bg-gray-50/20 rounded-lg text-xs">
                        <div className="flex items-center gap-2 truncate">
                          <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                          <span className="font-bold text-gray-700 truncate">{item.name}</span>
                        </div>
                        <span className="font-mono font-black text-gray-900">{item.value} ({Math.round((item.value / filteredLeads.length) * 100)}%)</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Chart (3): 6-Month Trend Line (Leads vs Bookings) */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-cyan-600" />
                  <span>6-Month Trend Trajectory</span>
                </h3>
                <p className="text-[10px] text-gray-400">Comparing leads generated against closed bookings over the last 6 months</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={monthlyTrendData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="month" fontSize={11} stroke="#9ca3af" />
                    <YAxis fontSize={11} stroke="#9ca3af" />
                    <Tooltip />
                    <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                    <Line type="monotone" dataKey="Leads" stroke="#06b6d4" strokeWidth={2.5} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="Bookings" stroke="#10b981" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart (4): Sales Leaderboard */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-cyan-600" />
                  <span>Sales Team Leaderboard</span>
                </h3>
                <p className="text-[10px] text-gray-400">Total booking values attributed per Sales Executive (Lakhs)</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesLeaderboardData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="name" fontSize={11} stroke="#9ca3af" />
                    <YAxis fontSize={11} stroke="#9ca3af" />
                    <Tooltip />
                    <Bar dataKey="Booking Value (Lakhs)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart (5): Inventory Donut per Project (Interactive dropdown) */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                    <Building className="w-4 h-4 text-cyan-600" />
                    <span>Inventory Status per Project</span>
                  </h3>
                  <p className="text-[10px] text-gray-400">Occupancy and unit availability donut representation</p>
                </div>
                <select
                  value={donutProjectId}
                  onChange={(e) => setDonutProjectId(e.target.value)}
                  className="px-2.5 py-1 text-xs border border-gray-200 bg-gray-50 focus:bg-white text-gray-700 font-bold rounded-lg outline-hidden"
                >
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="h-56 sm:col-span-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={inventoryDonutData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {inventoryDonutData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.fill} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-7 space-y-2">
                  <p className="text-xs font-black text-cyan-900 border-b border-gray-50 pb-1 uppercase">{selectedProjectObj.name}</p>
                  {inventoryDonutData.length === 0 ? (
                    <p className="text-xs text-gray-400">No unit catalog found for project.</p>
                  ) : (
                    inventoryDonutData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between p-1 border-b border-gray-50 text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.fill }} />
                          <span className="font-semibold text-gray-600">{item.name}</span>
                        </div>
                        <span className="font-mono font-bold text-gray-900">{item.value} units</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Today's Panel (6) (Scheduled followups + Scheduled site visits) */}
            <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs md:col-span-6 space-y-4">
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-600" />
                  <span>Today's Log Panel</span>
                </h3>
                <p className="text-[10px] text-gray-400">Action items and schedules logged for today: 2026-07-21</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Followups Column */}
                <div className="space-y-2">
                  <span className="text-[10px] text-cyan-600 uppercase font-black tracking-widest block">Followups Today</span>
                  <div className="space-y-1.5">
                    {todayFollowupsList.map((f) => (
                      <div key={f.id} className="p-2 border border-gray-100 bg-gray-50/50 rounded-lg text-xs">
                        <p className="font-bold text-gray-800">{f.customerName}</p>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-gray-400">
                          <span className="px-1.5 py-0.2 bg-purple-100 text-purple-700 rounded font-bold">{f.mode}</span>
                          <span>- {f.notes.slice(0, 30)}...</span>
                        </div>
                      </div>
                    ))}
                    {todayFollowupsList.length === 0 && (
                      <p className="text-[11px] text-gray-400 italic">No followups scheduled for today.</p>
                    )}
                  </div>
                </div>

                {/* Site Visits Column */}
                <div className="space-y-2">
                  <span className="text-[10px] text-emerald-600 uppercase font-black tracking-widest block">Site Visits Today</span>
                  <div className="space-y-1.5">
                    {todaySiteVisitsList.map((sv) => (
                      <div key={sv.id} className="p-2 border border-gray-100 bg-gray-50/50 rounded-lg text-xs">
                        <p className="font-bold text-gray-800">{sv.customerName}</p>
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-gray-400">
                          <span className="px-1.5 py-0.2 bg-emerald-100 text-emerald-700 rounded font-bold uppercase">{sv.status}</span>
                          <span className="truncate">{sv.projectName}</span>
                        </div>
                      </div>
                    ))}
                    {todaySiteVisitsList.length === 0 && (
                      <p className="text-[11px] text-gray-400 italic">No site visits scheduled for today.</p>
                    )}
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          RENDER 2: STATIC OPERATIONAL SUMMARY (7.2)
         ------------------------------------------------------------- */}
      {subTab === 'static' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs print:hidden">
            <span className="text-xs text-gray-500 font-medium">
              Below is a dense operational tabular summary compiled for printing. Hit <strong>Print summary</strong> to generate a clean page.
            </span>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all shadow-md shrink-0"
            >
              <Printer className="w-4 h-4" />
              <span>Print Summary</span>
            </button>
          </div>

          {/* Printable Dense Layout Container */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-xs print:border-none print:shadow-none print:p-0 space-y-6">
            
            {/* Header section (Visible during printing) */}
            <div className="hidden print:block border-b-2 border-gray-900 pb-4">
              <h1 className="text-lg font-black text-gray-900 uppercase">EstatePro CRM - Dense Operational Summary</h1>
              <p className="text-xs text-gray-500 mt-1">Compiled on {new Date().toLocaleDateString('en-IN')} for the selected reporting period.</p>
            </div>

            <div className="flex items-center gap-2 pb-2 border-b border-gray-100 print:hidden">
              <Sparkles className="w-4 h-4 text-cyan-600" />
              <span className="font-extrabold text-sm text-gray-800">Operational Summary Matrix</span>
            </div>

            {/* Dense 2x2 Tabular Matrix */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Table A: Source-wise */}
              <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/25">
                <span className="text-[10px] text-cyan-700 uppercase font-black tracking-widest block">A. Source-Wise Attributions</span>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600 font-bold uppercase">
                      <th className="py-1.5">Source Channel</th>
                      <th className="py-1.5 text-center">Leads Count</th>
                      <th className="py-1.5 text-center">Bookings Count</th>
                      <th className="py-1.5 text-right">Revenue (Lakhs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staticCounts.sources.map((item) => (
                      <tr key={item.source}>
                        <td className="py-1.5 font-bold text-gray-800">{item.source}</td>
                        <td className="py-1.5 text-center font-mono font-bold text-gray-600">{item.leads}</td>
                        <td className="py-1.5 text-center font-mono font-bold text-emerald-600">{item.bookings}</td>
                        <td className="py-1.5 text-right font-mono font-black text-gray-900">₹{item.value}L</td>
                      </tr>
                    ))}
                    {staticCounts.sources.length === 0 && (
                      <tr><td colSpan={4} className="py-2 text-center text-gray-400">No source counts computed.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table B: Project-wise */}
              <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/25">
                <span className="text-[10px] text-emerald-700 uppercase font-black tracking-widest block">B. Project Performance Summary</span>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600 font-bold uppercase">
                      <th className="py-1.5">Project Name</th>
                      <th className="py-1.5 text-center">Interested Leads</th>
                      <th className="py-1.5 text-center">Bookings Closed</th>
                      <th className="py-1.5 text-right">Value Closed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staticCounts.projects.map((item) => (
                      <tr key={item.project}>
                        <td className="py-1.5 font-bold text-gray-800">{item.project}</td>
                        <td className="py-1.5 text-center font-mono font-bold text-gray-600">{item.leads}</td>
                        <td className="py-1.5 text-center font-mono font-bold text-emerald-600">{item.bookings}</td>
                        <td className="py-1.5 text-right font-mono font-black text-gray-900">₹{item.value}L</td>
                      </tr>
                    ))}
                    {staticCounts.projects.length === 0 && (
                      <tr><td colSpan={4} className="py-2 text-center text-gray-400">No project logs generated.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table C: User-wise */}
              <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/25">
                <span className="text-[10px] text-blue-700 uppercase font-black tracking-widest block">C. User & Team Efficiency Log</span>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600 font-bold uppercase">
                      <th className="py-1.5">Sales Executive</th>
                      <th className="py-1.5 text-center">Leads Handled</th>
                      <th className="py-1.5 text-center">Completed Calls</th>
                      <th className="py-1.5 text-center">Bookings Achieved</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staticCounts.users.map((item) => (
                      <tr key={item.user}>
                        <td className="py-1.5 font-bold text-gray-800">{item.user}</td>
                        <td className="py-1.5 text-center font-mono text-gray-600 font-bold">{item.leads}</td>
                        <td className="py-1.5 text-center font-mono text-cyan-600">{item.followups}</td>
                        <td className="py-1.5 text-center font-mono text-emerald-600 font-bold">{item.bookings}</td>
                      </tr>
                    ))}
                    {staticCounts.users.length === 0 && (
                      <tr><td colSpan={4} className="py-2 text-center text-gray-400">No user performance compiled.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table D: Stage-wise */}
              <div className="space-y-2 border border-gray-100 p-4 rounded-xl bg-gray-50/25">
                <span className="text-[10px] text-purple-700 uppercase font-black tracking-widest block">D. Pipeline Stage Counts</span>
                <table className="w-full text-left border-collapse text-[10px]">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-600 font-bold uppercase">
                      <th className="py-1.5">Lead Stage</th>
                      <th className="py-1.5 text-center">Count</th>
                      <th className="py-1.5 text-center">Pipeline Share (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {staticCounts.stages.map((item) => {
                      const share = filteredLeads.length > 0 ? Math.round((item.count / filteredLeads.length) * 100) : 0;
                      return (
                        <tr key={item.stage}>
                          <td className="py-1.5 font-bold text-gray-800">{item.stage}</td>
                          <td className="py-1.5 text-center font-mono font-bold text-gray-900">{item.count}</td>
                          <td className="py-1.5 text-center font-mono text-gray-400">{share}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

            </div>

            <div className="pt-4 border-t border-gray-100 text-[9px] text-gray-400 font-mono text-center">
              * CONFIDENTIAL REPORT - INTERNAL ESTATEPRO INTELLIGENCE USE ONLY *
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          RENDER 3: CONTROL PANEL (7.3)
         ------------------------------------------------------------- */}
      {subTab === 'control-panel' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
          <div className="flex items-start gap-4 pb-4 border-b border-gray-100">
            <span className="p-3 bg-cyan-50 text-cyan-600 rounded-xl inline-block shrink-0">
              <Database className="w-6 h-6" />
            </span>
            <div>
              <h3 className="font-black text-gray-900 text-base">Administrative Controls & Rules</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Manage automated logic rules, default followups gap, release hold timers, format configurations, and data simulation logs.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left: Administrative Config Form */}
            <div className="space-y-4">
              <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-widest">Automation Rules</h4>
              
              {/* Default Followup Gap */}
              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700 block">Default Follow-up Gap (Days)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={defaultFollowupGap}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setDefaultFollowupGap(val);
                      handleSaveConfig('ep_followup_gap', val);
                    }}
                    className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 outline-hidden w-24"
                  />
                  <p className="text-[11px] text-gray-400 self-center">Days allocated automatically for new followup callbacks.</p>
                </div>
              </div>

              {/* Auto-Release Hold Hours */}
              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700 block">Auto-Release Hold (Hours)</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={autoReleaseHoldHours}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setAutoReleaseHoldHours(val);
                      handleSaveConfig('ep_hold_hours', val);
                    }}
                    className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 outline-hidden w-24"
                  />
                  <p className="text-[11px] text-gray-400 self-center">Hours before held inventory units are automatically released.</p>
                </div>
              </div>

              {/* Duplicate Check On/Off */}
              <div className="flex items-center justify-between p-3 border border-gray-100 rounded-lg text-xs">
                <div>
                  <label className="font-bold text-gray-700 block">Duplicate Leads Check</label>
                  <p className="text-[10px] text-gray-400">Enable strict duplicate phone/email detection on intake.</p>
                </div>
                <button
                  onClick={() => {
                    const val = !duplicateCheck;
                    setDuplicateCheck(val);
                    handleSaveConfig('ep_dup_check', val);
                  }}
                  className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                    duplicateCheck ? 'bg-emerald-600 text-white shadow-xs' : 'bg-gray-100 text-gray-400'
                  }`}
                >
                  {duplicateCheck ? 'ON' : 'OFF'}
                </button>
              </div>

              {/* Lead auto-assignment rule */}
              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700 block">Lead Auto-Assignment Rule</label>
                <select
                  value={leadAssignmentRule}
                  onChange={(e) => {
                    setLeadAssignmentRule(e.target.value);
                    handleSaveConfig('ep_assign_rule', e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-700 outline-hidden"
                >
                  <option value="Round Robin">Round Robin Allocation (Dynamic Balance)</option>
                  <option value="Load Balanced">Load Balanced (Active pipeline load)</option>
                  <option value="Manual Assignment">Manual Supervisor Allocation</option>
                </select>
              </div>
            </div>

            {/* Right: Regional & Formats Config */}
            <div className="space-y-4">
              <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-widest">Localization & Office Hours</h4>

              {/* Working Hours */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="font-bold text-gray-700 block">Working Hours Start</label>
                  <input
                    type="time"
                    value={workingHoursStart}
                    onChange={(e) => {
                      setWorkingHoursStart(e.target.value);
                      handleSaveConfig('ep_hrs_start', e.target.value);
                    }}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 outline-hidden"
                  />
                </div>
                <div>
                  <label className="font-bold text-gray-700 block">Working Hours End</label>
                  <input
                    type="time"
                    value={workingHoursEnd}
                    onChange={(e) => {
                      setWorkingHoursEnd(e.target.value);
                      handleSaveConfig('ep_hrs_end', e.target.value);
                    }}
                    className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 outline-hidden"
                  />
                </div>
              </div>

              {/* Currency & Date Format */}
              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700 block">Currency Representation</label>
                <select
                  value={currencyFormat}
                  onChange={(e) => {
                    setCurrencyFormat(e.target.value);
                    handleSaveConfig('ep_currency_fmt', e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-700 outline-hidden"
                >
                  <option value="INR (₹ Lakhs)">INR (₹ Lakhs / Crores)</option>
                  <option value="USD ($)">USD ($ Thousands / Millions)</option>
                </select>
              </div>

              <div className="space-y-1 text-xs">
                <label className="font-bold text-gray-700 block">System Date Format</label>
                <select
                  value={dateFormat}
                  onChange={(e) => {
                    setDateFormat(e.target.value);
                    handleSaveConfig('ep_date_fmt', e.target.value);
                  }}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold text-gray-700 outline-hidden"
                >
                  <option value="DD-MM-YYYY">DD-MM-YYYY (e.g. 21-07-2026)</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-07-21)</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 07/21/2026)</option>
                </select>
              </div>

              {/* Simulated backup and diagnostic scripts */}
              <div className="grid grid-cols-2 gap-3 pt-3">
                <button
                  onClick={() => {
                    showToast('Database backup successfully generated (Local storage sync done)', 'success');
                  }}
                  className="py-2 bg-white hover:bg-gray-50 active:bg-gray-100 text-gray-700 text-xs font-bold rounded-lg border border-gray-200 transition-all flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Backup State</span>
                </button>
                <button
                  onClick={() => {
                    showToast('Running diagnostic scripts: All active integrity rules compiled successfully!', 'success');
                  }}
                  className="py-2 bg-white hover:bg-gray-50 active:bg-gray-100 text-gray-700 text-xs font-bold rounded-lg border border-gray-200 transition-all flex items-center justify-center gap-1.5 shadow-xs"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Run Diagnostics</span>
                </button>
              </div>
            </div>

          </div>

          <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 flex gap-3 text-amber-800 text-xs">
            <AlertCircle className="w-5 h-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-extrabold mb-0.5">Admin Security Bound</p>
              <p className="text-amber-700/90 leading-relaxed">
                Rules toggled above affect round-robin assign algorithms and date rendering configurations. State values automatically sync with in-memory engines on lead arrival.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
