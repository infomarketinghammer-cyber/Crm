/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Followup, Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, AlertTriangle, CheckCircle, RefreshCw, X, Search, Phone, 
  MessageSquare, Calendar, Mail, Check, Star, Plus, User 
} from 'lucide-react';

interface PendingFollowupsProps {
  viewId?: string;
}

export const PendingFollowups: React.FC<PendingFollowupsProps> = ({ viewId }) => {
  const { state, updateRecord, addRecord, showToast } = useCRM();

  const [activeTab, setActiveTab] = useState<'overdue' | 'today' | 'upcoming'>('today');
  const [searchTerm, setSearchTerm] = useState('');

  // Resolution modal state
  const [resolvingFollowup, setResolvingFollowup] = useState<Followup | null>(null);
  const [outcome, setOutcome] = useState<'Connected' | 'Not Reachable' | 'Busy' | 'Wrong Number'>('Connected');
  const [remarks, setRemarks] = useState('');
  const [scheduleNext, setScheduleNext] = useState(true);
  
  // Next callback details
  const [nextDate, setNextDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [nextTime, setNextTime] = useState('11:00');
  const [nextMode, setNextMode] = useState<'Call' | 'WhatsApp' | 'Email' | 'In-Person'>('Call');

  // New Followup creation state
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedLeadForNew, setSelectedLeadForNew] = useState<string>('');
  const [newFollowupDate, setNewFollowupDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });
  const [newFollowupTime, setNewFollowupTime] = useState('11:00');
  const [newFollowupMode, setNewFollowupMode] = useState<'Call' | 'WhatsApp' | 'Email' | 'In-Person'>('Call');
  const [newFollowupNotes, setNewFollowupNotes] = useState('');
  const [newFollowupOwner, setNewFollowupOwner] = useState('');

  const todayStr = '2026-07-20'; // Current system anchor date

  // Pre-fill / Auto-open modal if leadId is passed in URL/viewId
  useEffect(() => {
    if (viewId) {
      const match = viewId.match(/leadId=([^&]+)/);
      if (match && match[1]) {
        const leadId = match[1];
        const lead = state.enquiries.find(e => e.id === leadId);
        if (lead) {
          setSelectedLeadForNew(leadId);
          setNewFollowupOwner(lead.assignedTo || state.currentUser?.name || 'System');
          setNewFollowupNotes('Introductory callback / First followup action.');
          setIsScheduleModalOpen(true);
        }
      }
    }
  }, [viewId, state.enquiries, state.currentUser]);

  // Filter & classify pending followups
  const classifiedFollowups = useMemo(() => {
    const pending = state.followups.filter(f => f.status === 'Pending');

    const result = {
      overdue: [] as Followup[],
      today: [] as Followup[],
      upcoming: [] as Followup[]
    };

    pending.forEach(f => {
      // Check search match
      const leadName = f.customerName.toLowerCase();
      const leadId = (f.enquiryId || '').toLowerCase();
      const notes = (f.notes || '').toLowerCase();
      const search = searchTerm.toLowerCase();

      const isMatch = leadName.includes(search) || leadId.includes(search) || notes.includes(search);
      if (!isMatch) return;

      if (f.date < todayStr) {
        result.overdue.push(f);
      } else if (f.date === todayStr) {
        result.today.push(f);
      } else {
        result.upcoming.push(f);
      }
    });

    return result;
  }, [state.followups, searchTerm]);

  // Complete followup action
  const handleCompleteFollowup = () => {
    if (!resolvingFollowup) return;
    if (!remarks.trim()) {
      showToast('Resolution remarks are required to close the callback', 'error');
      return;
    }

    // 1. Update old followup
    const updatedFl: Followup = {
      ...resolvingFollowup,
      status: 'Completed',
      outcome,
      notes: `${resolvingFollowup.notes} | Closed Outcome: ${outcome}. Agent Notes: ${remarks.trim()}`,
      completedAt: new Date().toISOString()
    };
    updateRecord('followups', updatedFl);

    // 2. Find the lead to log the timeline & possibly update state
    const lead = state.enquiries.find(e => e.id === resolvingFollowup.enquiryId);
    if (lead) {
      const updatedLead: Enquiry = {
        ...lead,
        status: lead.status === 'New' ? 'Contacted' : lead.status, // Auto advance to Contacted if new
        timeline: [
          ...(lead.timeline || []),
          {
            id: Math.random().toString(36).substring(2, 9),
            type: 'followup',
            title: `Followup Completed: ${outcome}`,
            description: `Outcome: ${outcome}. Agent Notes: ${remarks.trim()}`,
            timestamp: new Date().toISOString(),
            user: state.currentUser?.name || 'System'
          }
        ]
      };
      updateRecord('enquiries', updatedLead);
    }

    // 3. Create next followup if enabled
    if (scheduleNext) {
      const nextFl: Followup = {
        id: `FL-${Date.now().toString().slice(-4)}`,
        enquiryId: resolvingFollowup.enquiryId,
        customerName: resolvingFollowup.customerName,
        date: nextDate,
        time: nextTime,
        mode: nextMode as any,
        notes: `Followup action auto-rescheduled. Target: ${nextMode}.`,
        outcome: '',
        status: 'Pending',
        owner: state.currentUser?.name || lead?.assignedTo || 'System'
      };
      addRecord('followups', nextFl);

      // Log next followup scheduled to timeline
      if (lead) {
        const leadWithNext = state.enquiries.find(e => e.id === resolvingFollowup.enquiryId);
        if (leadWithNext) {
          updateRecord('enquiries', {
            ...leadWithNext,
            timeline: [
              ...(leadWithNext.timeline || []),
              {
                id: Math.random().toString(36).substring(2, 9),
                type: 'followup',
                title: `Next Followup Scheduled`,
                description: `Next interaction planned via ${nextMode} on ${nextDate} at ${nextTime}.`,
                timestamp: new Date().toISOString(),
                user: state.currentUser?.name || 'System'
              }
            ]
          });
        }
      }
    }

    showToast(`Followup resolved! ${scheduleNext ? 'Next callback scheduled.' : ''}`, 'success');
    setResolvingFollowup(null);
    setRemarks('');
  };

  const handleScheduleNewFollowup = (e: React.FormEvent) => {
    e.preventDefault();
    const lead = state.enquiries.find(en => en.id === selectedLeadForNew);
    if (!lead) {
      showToast('Please select a valid client lead', 'error');
      return;
    }
    if (!newFollowupNotes.trim()) {
      showToast('Callback schedule notes/remarks are required', 'error');
      return;
    }

    const nextFl: Followup = {
      id: `FL-${Date.now().toString().slice(-4)}`,
      enquiryId: lead.id,
      customerName: lead.customerName,
      date: newFollowupDate,
      time: newFollowupTime,
      mode: newFollowupMode as any,
      notes: newFollowupNotes.trim(),
      outcome: '',
      status: 'Pending',
      owner: newFollowupOwner || lead.assignedTo || state.currentUser?.name || 'System'
    };
    addRecord('followups', nextFl);

    // Update lead timeline
    const updatedLead: Enquiry = {
      ...lead,
      status: lead.status === 'New' ? 'Pending Followup' : lead.status, // Move to Pending Followup state
      timeline: [
        ...(lead.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'followup',
          title: `Followup Scheduled`,
          description: `Scheduled callback via ${newFollowupMode} on ${newFollowupDate} at ${newFollowupTime}. Notes: ${newFollowupNotes.trim()}`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updatedLead);

    showToast(`Followup callback scheduled successfully for ${lead.customerName}!`, 'success');
    setIsScheduleModalOpen(false);
    setSelectedLeadForNew('');
    setNewFollowupNotes('');
  };

  const activeList = classifiedFollowups[activeTab];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 animate-in fade-in duration-300 shadow-xs">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Callback Action Center</h2>
          <p className="text-xs text-gray-500">Track and log client follow-ups due today, scheduled for the future, or overdue.</p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
          {/* Schedule New Callback Button */}
          <button
            onClick={() => {
              setSelectedLeadForNew('');
              setNewFollowupNotes('');
              setNewFollowupOwner(state.currentUser?.name || '');
              setIsScheduleModalOpen(true);
            }}
            className="w-full sm:w-auto px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-xl transition-all active:scale-97 text-xs flex items-center justify-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Schedule New Callback</span>
          </button>

          {/* Search */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search lead or remarks..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 pl-9 pr-4 py-2 text-xs font-semibold rounded-xl focus:outline-none focus:ring-2 focus:ring-cyan-500"
            />
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex bg-gray-100/60 p-1 rounded-xl text-xs font-extrabold max-w-md gap-1">
        <button
          onClick={() => setActiveTab('overdue')}
          className={`flex-1 py-2 rounded-lg text-center transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'overdue' 
              ? 'bg-white text-rose-700 shadow-sm font-black' 
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Overdue ({classifiedFollowups.overdue.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('today')}
          className={`flex-1 py-2 rounded-lg text-center transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'today' 
              ? 'bg-white text-cyan-700 shadow-sm font-black' 
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Today ({classifiedFollowups.today.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex-1 py-2 rounded-lg text-center transition-all flex items-center justify-center gap-1.5 ${
            activeTab === 'upcoming' 
              ? 'bg-white text-indigo-700 shadow-sm font-black' 
              : 'text-gray-500 hover:text-gray-800'
          }`}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Upcoming ({classifiedFollowups.upcoming.length})</span>
        </button>
      </div>

      {/* Table view */}
      <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto text-xs">
        <table className="w-full text-left">
          <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
            <tr>
              <th className="p-3">Client details</th>
              <th className="p-3">Interaction mode</th>
              <th className="p-3">Last Scheduled Remarks</th>
              <th className="p-3">Callback Due</th>
              <th className="p-3">Assigned Owner</th>
              <th className="p-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {activeList.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-gray-400 font-medium">
                  No pending follow-ups in this queue. Everything looks clean!
                </td>
              </tr>
            ) : (
              activeList.map(item => {
                // Determine if lead matches active pipeline info
                const lead = state.enquiries.find(e => e.id === item.enquiryId);
                const isOverdue = activeTab === 'overdue';

                return (
                  <tr key={item.id} className={`hover:bg-gray-50/50 transition-colors ${isOverdue ? 'bg-rose-50/20' : ''}`}>
                    <td className="p-3 space-y-1">
                      <p className="font-extrabold text-gray-900">{item.customerName}</p>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[9px] bg-cyan-50 border border-cyan-100 px-1 py-0.2 rounded text-cyan-600">{item.enquiryId}</span>
                        <span className="text-[9px] text-gray-400 font-bold bg-gray-100 px-1.5 rounded uppercase">{lead?.status || 'Contacted'}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase flex items-center gap-1 w-fit ${
                        item.mode === 'Call' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                        item.mode === 'WhatsApp' ? 'bg-emerald-500 text-white font-extrabold' :
                        item.mode === 'Email' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                        'bg-amber-50 text-amber-700 border border-amber-100'
                      }`}>
                        {item.mode === 'Call' ? <Phone className="w-3 h-3 shrink-0" /> : 
                         item.mode === 'WhatsApp' ? <MessageSquare className="w-3 h-3 shrink-0" /> : 
                         item.mode === 'Email' ? <Mail className="w-3 h-3 shrink-0" /> : 
                         <Calendar className="w-3 h-3 shrink-0" />}
                        <span>{item.mode}</span>
                      </span>
                    </td>
                    <td className="p-3 max-w-xs truncate font-medium text-gray-600" title={item.notes}>
                      {item.notes}
                    </td>
                    <td className="p-3 font-mono font-bold text-gray-700">
                      <div className="space-y-0.5">
                        <p className={isOverdue ? 'text-rose-600 font-black' : ''}>{item.date}</p>
                        <p className="text-[10px] text-gray-400">{item.time || '11:00 AM'}</p>
                      </div>
                    </td>
                    <td className="p-3 font-bold text-gray-700">{item.owner || lead?.assignedTo || 'Unassigned'}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => setResolvingFollowup(item)}
                        className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg hover:shadow-xs transition-all active:scale-97 text-[11px]"
                      >
                        Complete Call
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Resolution Dialog Modal */}
      <AnimatePresence>
        {resolvingFollowup && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight flex items-center gap-1">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    <span>Complete Callback Interaction</span>
                  </h3>
                  <p className="text-[10px] text-gray-400">Log result and reschedule for {resolvingFollowup.customerName}</p>
                </div>
                <button onClick={() => setResolvingFollowup(null)} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Outcome select */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Interaction Outcome</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Connected', 'Not Reachable', 'Busy', 'Wrong Number'] as const).map(out => (
                    <button
                      type="button"
                      key={out}
                      onClick={() => setOutcome(out)}
                      className={`py-1.5 border rounded-lg text-center font-bold transition-all ${
                        outcome === out ? 'bg-cyan-50 border-cyan-300 text-cyan-700' : 'bg-white border-gray-200 text-gray-500'
                      }`}
                    >
                      {out}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Call Remarks / Outcome Details *</label>
                <textarea
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Detail what was discussed, what unit configuration was queried, or reasons for delay..."
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              {/* Reschedule toggle */}
              <div className="flex items-center gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
                <input
                  type="checkbox"
                  id="scheduleNext"
                  checked={scheduleNext}
                  onChange={(e) => setScheduleNext(e.target.checked)}
                  className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 w-4 h-4"
                />
                <label htmlFor="scheduleNext" className="font-bold text-gray-700 select-none">
                  Automatically Schedule Next Followup action
                </label>
              </div>

              {/* Reschedule forms */}
              {scheduleNext && (
                <div className="space-y-3 p-3 bg-cyan-50/30 rounded-xl border border-cyan-100/40 animate-in slide-in-from-top-1 duration-150">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label className="font-bold text-gray-400 uppercase text-[9px]">Date</label>
                      <input
                        type="date"
                        value={nextDate}
                        onChange={(e) => setNextDate(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-gray-400 uppercase text-[9px]">Time</label>
                      <input
                        type="time"
                        value={nextTime}
                        onChange={(e) => setNextTime(e.target.value)}
                        className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-gray-400 uppercase text-[9px]">Next Mode</label>
                    <div className="flex gap-1.5">
                      {(['Call', 'WhatsApp', 'Email', 'In-Person'] as const).map(mode => (
                        <button
                          type="button"
                          key={mode}
                          onClick={() => setNextMode(mode)}
                          className={`flex-1 py-1 rounded border font-bold text-[10px] transition-all ${
                            nextMode === mode ? 'bg-cyan-500 text-white border-cyan-600' : 'bg-white border-gray-200 text-gray-500'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingFollowup(null)}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCompleteFollowup}
                  className="py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg transition-colors"
                >
                  Resolve Interaction
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {isScheduleModalOpen && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.form
              onSubmit={handleScheduleNewFollowup}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight flex items-center gap-1">
                    <Calendar className="w-5 h-5 text-cyan-600" />
                    <span>Schedule Callback Interaction</span>
                  </h3>
                  <p className="text-[10px] text-gray-400">Plan and register a future client follow-up call or WhatsApp nudge</p>
                </div>
                <button 
                  type="button" 
                  onClick={() => setIsScheduleModalOpen(false)} 
                  className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Lead/Client Selector */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Select Client Lead *</label>
                {selectedLeadForNew ? (
                  (() => {
                    const lead = state.enquiries.find(e => e.id === selectedLeadForNew);
                    return (
                      <div className="p-3 bg-gray-50 rounded-xl border border-gray-150 flex items-center justify-between">
                        <div>
                          <p className="font-extrabold text-gray-900">{lead?.customerName || 'Selected Lead'}</p>
                          <p className="font-mono text-[10px] text-cyan-600 font-bold">{selectedLeadForNew}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-cyan-100 text-cyan-800 text-[9px] font-bold rounded-full uppercase">
                          {lead?.status || 'Active'}
                        </span>
                      </div>
                    );
                  })()
                ) : (
                  <select
                    required
                    value={selectedLeadForNew}
                    onChange={(e) => {
                      setSelectedLeadForNew(e.target.value);
                      const l = state.enquiries.find(en => en.id === e.target.value);
                      if (l) {
                        setNewFollowupOwner(l.assignedTo || state.currentUser?.name || '');
                      }
                    }}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                  >
                    <option value="">-- Choose a Client Lead --</option>
                    {state.enquiries.map(en => (
                      <option key={en.id} value={en.id}>
                        {en.customerName} ({en.id}) - {en.phone}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Date and Time Fields */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Followup Date *</label>
                  <input
                    required
                    type="date"
                    value={newFollowupDate}
                    onChange={(e) => setNewFollowupDate(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Due Time</label>
                  <input
                    type="time"
                    value={newFollowupTime}
                    onChange={(e) => setNewFollowupTime(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              {/* Mode Selector */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Interaction Mode *</label>
                <div className="flex gap-1.5">
                  {(['Call', 'WhatsApp', 'Email', 'In-Person'] as const).map(m => (
                    <button
                      type="button"
                      key={m}
                      onClick={() => setNewFollowupMode(m)}
                      className={`flex-1 py-2 rounded-lg border font-bold text-xs transition-all ${
                        newFollowupMode === m 
                          ? 'bg-cyan-600 text-white border-cyan-700 shadow-sm' 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Owner Selector */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Assigned Owner</label>
                <select
                  value={newFollowupOwner}
                  onChange={(e) => setNewFollowupOwner(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">-- Assign to --</option>
                  {state.users.map(u => (
                    <option key={u.id} value={u.name}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* Notes */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Callback Notes & Agenda *</label>
                <textarea
                  required
                  value={newFollowupNotes}
                  onChange={(e) => setNewFollowupNotes(e.target.value)}
                  placeholder="Introductory call, pricing pitch, or brochure follow-up schedule..."
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg transition-colors cursor-pointer"
                >
                  Schedule Callback
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
