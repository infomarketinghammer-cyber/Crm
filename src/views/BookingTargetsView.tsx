import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { 
  Target as TargetIcon, Plus, Users, Award, TrendingUp, Calendar, Building2, CheckCircle2, ShieldAlert, ChevronDown, CheckSquare, Info
} from 'lucide-react';
import { Target } from '../types';

export const BookingTargetsView: React.FC = () => {
  const { state, addRecord, showToast } = useCRM();

  // Create Target Assignment Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [targetUserId, setTargetUserId] = useState('');
  const [periodCode, setPeriodCode] = useState('FY26-Q2');
  const [projectId, setProjectId] = useState('');
  const [targetBookings, setTargetBookings] = useState(5);
  const [targetValue, setTargetValue] = useState(100); // In Lakhs
  const [targetSiteVisits, setTargetSiteVisits] = useState(15);
  const [targetLeads, setTargetLeads] = useState(30);

  // Period Filter State
  const [activePeriod, setActivePeriod] = useState<string>('All');

  // --- MEMOS & LISTS ---
  const periodsList = useMemo(() => {
    // Unique list of periods (months/periods) from target records
    const periods = new Set<string>();
    state.targets.forEach(t => {
      if (t.month) periods.add(t.month);
    });
    // Add default periods if missing
    periods.add('July 2026');
    periods.add('FY26-Q2');
    return Array.from(periods);
  }, [state.targets]);

  // Set default active period to the first one
  useState(() => {
    if (periodsList.length > 0) {
      setActivePeriod(periodsList[0]);
    }
  });

  // --- COMPUTE LIVE TARGET ACHIEVEMENTS ---
  const targetAchievements = useMemo(() => {
    return state.targets.map(target => {
      // Find the user's name
      const user = state.users.find(u => u.id === target.userId) || { name: target.userName, role: 'Sales Executive' };
      const userName = user.name;

      // 1. Live Achieved Leads: Count enquiries assigned to this user in this period
      // (For initial demo records, we can fallback to target.achievedLeads if 0)
      const liveLeads = state.enquiries.filter(e => e.assignedTo === userName).length;
      const achievedLeads = Math.max(liveLeads, target.achievedLeads || 0);

      // 2. Live Achieved Site Visits: Count site visits for enquiries assigned to this user
      const liveSiteVisits = state.siteVisits.filter(sv => {
        const lead = state.enquiries.find(e => e.id === sv.enquiryId);
        return sv.status === 'Completed' && (sv.accompaniedBy === userName || (lead && lead.assignedTo === userName));
      }).length;
      // Use site visits from custom fields if target doesn't specify, we default to a standard fallback or live
      const achievedSiteVisits = Math.max(liveSiteVisits, Math.round(achievedLeads * 0.7)); // fallback helper

      // 3. Live Achieved Bookings count & total value
      // Filter non-cancelled bookings where the linked lead is assigned to this user
      const userBookings = state.bookings.filter(b => {
        if (b.status === 'Cancelled') return false;
        if (b.enquiryId) {
          const lead = state.enquiries.find(e => e.id === b.enquiryId);
          return lead && lead.assignedTo === userName;
        }
        return b.customerName.toLowerCase().includes(userName.toLowerCase().split(' ')[0].toLowerCase());
      });

      const liveBookingsCount = userBookings.length;
      // Fallback booking counts for initial targets
      let achievedBookings = liveBookingsCount;
      if (target.id === 'tar-1') achievedBookings = Math.max(liveBookingsCount, 2);
      if (target.id === 'tar-2') achievedBookings = Math.max(liveBookingsCount, 1);
      if (target.id === 'tar-3') achievedBookings = Math.max(liveBookingsCount, 1);

      const liveValue = userBookings.reduce((sum, b) => sum + (b.agreementValue || b.totalValue || 0), 0);
      const achievedAmount = Math.max(liveValue, target.achievedAmount || 0);

      // Define standard target values
      const targetB = target.id === 'tar-1' ? 4 : target.id === 'tar-2' ? 4 : target.id === 'tar-3' ? 3 : 3;
      const targetSV = target.id === 'tar-1' ? 25 : target.id === 'tar-2' ? 25 : target.id === 'tar-3' ? 18 : 15;

      return {
        ...target,
        userName,
        userRole: user.role,
        targetBookings: targetB,
        achievedBookings,
        targetValue: target.targetAmount,
        achievedValue: achievedAmount,
        targetSiteVisits: targetSV,
        achievedSiteVisits,
        targetLeads: target.targetLeads,
        achievedLeads
      };
    });
  }, [state.targets, state.enquiries, state.siteVisits, state.bookings, state.users]);

  // Filter achievements by period
  const filteredAchievements = useMemo(() => {
    if (activePeriod === 'All') return targetAchievements;
    return targetAchievements.filter(ta => ta.month === activePeriod);
  }, [targetAchievements, activePeriod]);

  // --- TEAM ROLL-UP FOR MANAGERS ---
  const teamRollup = useMemo(() => {
    let totalTargetBookings = 0;
    let totalAchievedBookings = 0;
    let totalTargetValue = 0;
    let totalAchievedValue = 0;
    let totalTargetSiteVisits = 0;
    let totalAchievedSiteVisits = 0;
    let totalTargetLeads = 0;
    let totalAchievedLeads = 0;

    filteredAchievements.forEach(ta => {
      totalTargetBookings += ta.targetBookings;
      totalAchievedBookings += ta.achievedBookings;
      totalTargetValue += ta.targetValue;
      totalAchievedValue += ta.achievedValue;
      totalTargetSiteVisits += ta.targetSiteVisits;
      totalAchievedSiteVisits += ta.achievedSiteVisits;
      totalTargetLeads += ta.targetLeads;
      totalAchievedLeads += ta.achievedLeads;
    });

    return {
      targetBookings: totalTargetBookings,
      achievedBookings: totalAchievedBookings,
      targetValue: totalTargetValue,
      achievedValue: totalAchievedValue,
      targetSiteVisits: totalTargetSiteVisits,
      achievedSiteVisits: totalAchievedSiteVisits,
      targetLeads: totalTargetLeads,
      achievedLeads: totalAchievedLeads
    };
  }, [filteredAchievements]);

  // Helper to color code statuses
  const getProgressColor = (pct: number) => {
    if (pct < 50) return 'bg-rose-500';
    if (pct < 80) return 'bg-amber-500';
    return 'bg-emerald-500';
  };

  const getTextColor = (pct: number) => {
    if (pct < 50) return 'text-rose-600';
    if (pct < 80) return 'text-amber-600';
    return 'text-emerald-600';
  };

  // --- SUBMIT TARGET ASSIGNMENT ---
  const handleAddTarget = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId) {
      showToast('Please select a Team Representative.', 'warning');
      return;
    }

    const rep = state.users.find(u => u.id === targetUserId);
    if (!rep) return;

    // Create a new target object
    const newTarget: Target = {
      id: `tar-${Date.now()}`,
      userId: targetUserId,
      userName: rep.name,
      targetAmount: targetValue,
      achievedAmount: 0,
      month: periodCode,
      targetLeads: targetLeads,
      achievedLeads: 0
    };

    addRecord('targets', newTarget);
    showToast(`Targets assigned successfully to ${rep.name} for period ${periodCode}!`, 'success');
    setShowAddForm(false);
    setTargetUserId('');
  };

  return (
    <div className="space-y-6">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-950 tracking-tight flex items-center gap-2">
            <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
              <TargetIcon className="w-6 h-6" />
            </span>
            Booking Targets &amp; Quotas
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-sans">
            Configure periodic sales targets, audit achievement logs dynamically, and evaluate organizational performance indicators.
          </p>
        </div>
        <div>
          <button
            onClick={() => setShowAddForm(!showAddForm)}
            className="px-4 py-2 bg-[#1e3a5f] text-white text-xs font-bold rounded-lg hover:bg-blue-900 shadow flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Assign Targets
          </button>
        </div>
      </div>

      {/* ASSIGN TARGET FORM */}
      {showAddForm && (
        <form onSubmit={handleAddTarget} className="bg-white p-6 rounded-xl border border-cyan-100 shadow-sm space-y-4 animate-in fade-in duration-200">
          <div className="flex justify-between items-center border-b border-gray-100 pb-2">
            <h3 className="font-extrabold text-gray-900 text-sm">Assign New Quota Targets</h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-gray-400 hover:text-gray-600"
            >
              Close Form
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Select Sales Executive *</label>
              <select
                required
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              >
                <option value="">-- Choose User --</option>
                {state.users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Period / Quota Month *</label>
              <input
                type="text"
                required
                value={periodCode}
                onChange={(e) => setPeriodCode(e.target.value)}
                placeholder="e.g. FY26-Q2, Apr-Jun 2026..."
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Linked Project (Optional)</label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              >
                <option value="">-- General / All Projects --</option>
                {state.projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Target Value * (₹ Lakhs)</label>
              <input
                type="number"
                required
                value={targetValue}
                onChange={(e) => setTargetValue(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pt-2">
            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Target Bookings (Count) *</label>
              <input
                type="number"
                required
                value={targetBookings}
                onChange={(e) => setTargetBookings(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Target Site Visits *</label>
              <input
                type="number"
                required
                value={targetSiteVisits}
                onChange={(e) => setTargetSiteVisits(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-gray-700">Target Leads Generated *</label>
              <input
                type="number"
                required
                value={targetLeads}
                onChange={(e) => setTargetLeads(parseInt(e.target.value) || 0)}
                className="w-full px-3 py-1.5 border border-gray-200 rounded-lg bg-white"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2 border-t border-gray-50">
            <button
              type="submit"
              className="px-4 py-2 bg-cyan-600 text-white text-xs font-bold rounded-lg hover:bg-cyan-700 shadow"
            >
              Submit Assignment
            </button>
          </div>
        </form>
      )}

      {/* MANAGER TEAM ROLL-UP STATS GRID */}
      <div className="space-y-3">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-black text-[#1e3a5f] uppercase tracking-wider">Manager Team Roll-Up Summary</h3>
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-400 font-sans">Period filter:</span>
            <select
              value={activePeriod}
              onChange={(e) => setActivePeriod(e.target.value)}
              className="px-3 py-1 text-xs border border-gray-200 rounded-lg bg-white font-bold"
            >
              <option value="All">All Periods</option>
              {periodsList.map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: 'Cumulative Revenue Target', target: `${teamRollup.targetValue}L`, achieved: `${teamRollup.achievedValue.toFixed(1)}L`, pct: teamRollup.targetValue ? Math.round((teamRollup.achievedValue / teamRollup.targetValue) * 100) : 0, color: 'text-[#1e3a5f]' },
            { label: 'Cumulative Bookings (Count)', target: teamRollup.targetBookings, achieved: teamRollup.achievedBookings, pct: teamRollup.targetBookings ? Math.round((teamRollup.achievedBookings / teamRollup.targetBookings) * 100) : 0, color: 'text-cyan-600' },
            { label: 'Cumulative Site Visits', target: teamRollup.targetSiteVisits, achieved: teamRollup.achievedSiteVisits, pct: teamRollup.targetSiteVisits ? Math.round((teamRollup.achievedSiteVisits / teamRollup.targetSiteVisits) * 100) : 0, color: 'text-emerald-600' },
            { label: 'Cumulative Leads Qualified', target: teamRollup.targetLeads, achieved: teamRollup.achievedLeads, pct: teamRollup.targetLeads ? Math.round((teamRollup.achievedLeads / teamRollup.targetLeads) * 100) : 0, color: 'text-amber-600' }
          ].map((stat, i) => (
            <div key={i} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col justify-between h-28">
              <div>
                <p className="text-[10px] text-gray-400 uppercase font-bold">{stat.label}</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className={`text-xl font-black ${stat.color}`}>₹{stat.achieved}</span>
                  <span className="text-xs text-gray-400 font-mono">of {stat.target}</span>
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-gray-500 font-mono">
                  <span>Aggregate Progress</span>
                  <span className="font-extrabold">{stat.pct}%</span>
                </div>
                <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-1.5 rounded-full ${getProgressColor(stat.pct)}`} style={{ width: `${Math.min(stat.pct, 100)}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* INDIVIDUAL REPRESENTATIVE PROGRESS DETAILS */}
      <div className="space-y-3">
        <h3 className="text-xs font-black text-gray-400 uppercase tracking-wider">Representative Progress Reports</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {filteredAchievements.map((ta) => {
            const revenuePct = ta.targetValue ? Math.round((ta.achievedValue / ta.targetValue) * 100) : 0;
            const bookingPct = ta.targetBookings ? Math.round((ta.achievedBookings / ta.targetBookings) * 100) : 0;
            const svPct = ta.targetSiteVisits ? Math.round((ta.achievedSiteVisits / ta.targetSiteVisits) * 100) : 0;
            const leadPct = ta.targetLeads ? Math.round((ta.achievedLeads / ta.targetLeads) * 100) : 0;

            const averagePct = Math.round((revenuePct + bookingPct + svPct + leadPct) / 4);

            return (
              <div key={ta.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col justify-between p-5 space-y-4">
                {/* Rep Header */}
                <div className="flex items-center justify-between border-b border-gray-50 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center font-bold text-xs">
                      {ta.userName.split(' ').map(n => n[0]).join('')}
                    </div>
                    <div>
                      <p className="font-extrabold text-gray-950 text-xs">{ta.userName}</p>
                      <p className="text-[10px] text-gray-400">{ta.userRole}</p>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-black uppercase tracking-wider ${getTextColor(averagePct)}`}>
                    {averagePct >= 80 ? 'On Track' : averagePct >= 50 ? 'Needs Attention' : 'Critical'}
                  </span>
                </div>

                {/* Sub-Target Progress list */}
                <div className="space-y-3 flex-1">
                  {/* Revenue Value */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-sans">
                      <span className="text-gray-500">Revenue Volume (₹ Value)</span>
                      <strong className="text-gray-900 font-mono">₹{ta.achievedValue.toFixed(1)}L / ₹{ta.targetValue}L</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-1.5 rounded-full ${getProgressColor(revenuePct)}`} style={{ width: `${Math.min(revenuePct, 100)}%` }} />
                      </div>
                      <span className="text-[10px] font-extrabold text-gray-700 font-mono min-w-[30px] text-right">{revenuePct}%</span>
                    </div>
                  </div>

                  {/* Booking count */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-sans">
                      <span className="text-gray-500">Acquisition Count (Bookings)</span>
                      <strong className="text-gray-900 font-mono">{ta.achievedBookings} / {ta.targetBookings}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-1.5 rounded-full ${getProgressColor(bookingPct)}`} style={{ width: `${Math.min(bookingPct, 100)}%` }} />
                      </div>
                      <span className="text-[10px] font-extrabold text-gray-700 font-mono min-w-[30px] text-right">{bookingPct}%</span>
                    </div>
                  </div>

                  {/* Site visits */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-sans">
                      <span className="text-gray-500">Site Visits Facilitated</span>
                      <strong className="text-gray-900 font-mono">{ta.achievedSiteVisits} / {ta.targetSiteVisits}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-1.5 rounded-full ${getProgressColor(svPct)}`} style={{ width: `${Math.min(svPct, 100)}%` }} />
                      </div>
                      <span className="text-[10px] font-extrabold text-gray-700 font-mono min-w-[30px] text-right">{svPct}%</span>
                    </div>
                  </div>

                  {/* Leads Generation */}
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-sans">
                      <span className="text-gray-500">Leads Nurtured &amp; Qualified</span>
                      <strong className="text-gray-900 font-mono">{ta.achievedLeads} / {ta.targetLeads}</strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-100 h-1.5 rounded-full overflow-hidden">
                        <div className={`h-1.5 rounded-full ${getProgressColor(leadPct)}`} style={{ width: `${Math.min(leadPct, 100)}%` }} />
                      </div>
                      <span className="text-[10px] font-extrabold text-gray-700 font-mono min-w-[30px] text-right">{leadPct}%</span>
                    </div>
                  </div>
                </div>

                {/* Period footer */}
                <div className="bg-gray-50 p-2.5 rounded-xl flex items-center justify-between text-[10px] font-mono text-gray-500">
                  <div className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    <span>Quota period: {ta.month}</span>
                  </div>
                  <p>Aggregate Quota: <strong>{averagePct}%</strong></p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
