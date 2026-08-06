/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { SiteVisit, Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, CheckSquare, Clock, MapPin, Search, Star, X, Check, ArrowRight,
  Info, AlertCircle, Plus, Filter, MessageSquare, Sliders
} from 'lucide-react';

export const SiteVisits: React.FC = () => {
  const { state, updateRecord, addRecord, showToast } = useCRM();

  const [activeTab, setActiveTab] = useState<'Scheduled' | 'Completed' | 'No-Show' | 'Cancelled'>('Scheduled');
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Schedular State Toggle
  const [showScheduleForm, setShowScheduleForm] = useState(false);

  // Schedular form fields
  const [leadId, setLeadId] = useState('');
  const [visitProject, setVisitProject] = useState('');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [visitTime, setVisitTime] = useState('11:00');
  const [pickupRequired, setPickupRequired] = useState<'yes' | 'no'>('no');
  const [pickupLocation, setPickupLocation] = useState('');
  const [accompaniedBy, setAccompaniedBy] = useState('');

  // Complete Visit Modal State
  const [resolvingVisit, setResolvingVisit] = useState<SiteVisit | null>(null);
  const [feedback, setFeedback] = useState('');
  const [interestLevel, setInterestLevel] = useState<'High' | 'Medium' | 'Low' | ''>('High');
  const [selectedUnits, setSelectedUnits] = useState<string[]>([]);
  const [nextStep, setNextStep] = useState('');
  const [rating, setRating] = useState(5);

  // Default dropdown selection on lead change
  useMemo(() => {
    if (leadId) {
      const match = state.enquiries.find(e => e.id === leadId);
      if (match) {
        setVisitProject(match.projectInterested || '');
      }
    }
  }, [leadId, state.enquiries]);

  // Handle schedule submit
  const handleScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadId) {
      showToast('Please select a pipeline lead to schedule', 'error');
      return;
    }

    const leadObj = state.enquiries.find(e => e.id === leadId);
    if (!leadObj) return;

    const sv: SiteVisit = {
      id: `SV-${Date.now().toString().slice(-4)}`,
      enquiryId: leadId,
      customerName: leadObj.customerName,
      projectId: 'manual',
      projectName: visitProject,
      visitDate,
      visitTime,
      feedback: '',
      rating: 0,
      status: 'Scheduled',
      pickupRequired,
      pickupLocation: pickupRequired === 'yes' ? pickupLocation : undefined,
      accompaniedBy
    };

    addRecord('siteVisits', sv);

    // Update lead timeline
    const updatedLead: Enquiry = {
      ...leadObj,
      timeline: [
        ...(leadObj.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'site_visit',
          title: 'Site Visit Scheduled',
          description: `Tour planned on ${visitDate} at ${visitTime} for project "${visitProject}". Driver Pickup: ${pickupRequired === 'yes' ? 'Yes' : 'No'}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updatedLead);

    showToast(`Site visit scheduled successfully for ${leadObj.customerName}!`, 'success');
    setShowScheduleForm(false);
    setLeadId('');
  };

  // Complete Site Visit Resolve Save
  const handleSaveVisitResolution = () => {
    if (!resolvingVisit) return;
    if (!feedback.trim()) {
      showToast('Customer feedback remarks are required', 'error');
      return;
    }

    // 1. Update Site Visit record
    const updatedVisit: SiteVisit = {
      ...resolvingVisit,
      status: 'Completed',
      feedback,
      rating,
      interestLevel,
      unitsShown: selectedUnits,
      nextStep
    };
    updateRecord('siteVisits', updatedVisit);

    // 2. Auto update Lead stage to "Site Visit Done"
    const leadObj = state.enquiries.find(e => e.id === resolvingVisit.enquiryId);
    if (leadObj) {
      const finalUnitsStr = selectedUnits.length > 0 ? ` Units Shown: ${selectedUnits.join(', ')}.` : '';
      const updatedLead: Enquiry = {
        ...leadObj,
        status: 'Site Visit Done' as any, // Advanced stage
        timeline: [
          ...(leadObj.timeline || []),
          {
            id: Math.random().toString(36).substring(2, 9),
            type: 'site_visit',
            title: `Site Visit Completed: ${interestLevel} Interest`,
            description: `Toured "${resolvingVisit.projectName}". Feedback rating: ${rating}/5. ${feedback.trim()}.${finalUnitsStr} Next action plan: ${nextStep}`,
            timestamp: new Date().toISOString(),
            user: state.currentUser?.name || 'System'
          }
        ]
      };
      updateRecord('enquiries', updatedLead);
    }

    showToast(`Site visit successfully logged! Lead pipeline advanced to "Site Visit Done"`, 'success');
    setResolvingVisit(null);
    setFeedback('');
    setSelectedUnits([]);
    setNextStep('');
  };

  // Filter site visits
  const filteredVisits = useMemo(() => {
    return state.siteVisits.filter(sv => {
      // Filter status
      if (sv.status !== activeTab) return false;

      // Filter Date
      if (dateFilter && sv.visitDate !== dateFilter) return false;

      // Filter search
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        const clientMatch = sv.customerName.toLowerCase().includes(search);
        const projectMatch = sv.projectName.toLowerCase().includes(search);
        const hostMatch = (sv.accompaniedBy || '').toLowerCase().includes(search);
        if (!clientMatch && !projectMatch && !hostMatch) return false;
      }

      return true;
    });
  }, [state.siteVisits, activeTab, dateFilter, searchTerm]);

  // Toggle Units Multi Selection
  const handleToggleUnit = (uId: string) => {
    if (selectedUnits.includes(uId)) {
      setSelectedUnits(selectedUnits.filter(item => item !== uId));
    } else {
      setSelectedUnits([...selectedUnits, uId]);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 text-xs">
      
      {/* Upper Panel */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Site Visits Scheduler</h2>
          <p className="text-xs text-gray-500">Coordinate on-property tours, logistics/cab pickup requests, and log customer interest ratings.</p>
        </div>

        <button
          onClick={() => setShowScheduleForm(!showScheduleForm)}
          className="flex items-center gap-1.5 px-4 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-xl transition-all shadow-xs active:scale-97"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{showScheduleForm ? 'Close Schedular' : 'Schedule Site Visit'}</span>
        </button>
      </div>

      {/* Schedular Form panel */}
      {showScheduleForm && (
        <div className="bg-white rounded-2xl border border-cyan-100 p-6 shadow-sm space-y-4 max-w-2xl mx-auto animate-in slide-in-from-top-3 duration-250">
          <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-cyan-600" />
            <span>Create New Tour Reservation</span>
          </h3>

          <form onSubmit={handleScheduleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Select Lead *</label>
                <select
                  value={leadId}
                  onChange={(e) => setLeadId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                >
                  <option value="">Select Pipeline Lead...</option>
                  {state.enquiries.map(e => (
                    <option key={e.id} value={e.id}>{e.customerName} ({e.id}) - {e.projectInterested}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Interested Site/Project *</label>
                <select
                  value={visitProject}
                  onChange={(e) => setVisitProject(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  required
                >
                  {state.projects.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Date of Visit *</label>
                <input
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Time Slot *</label>
                <input
                  type="time"
                  value={visitTime}
                  onChange={(e) => setVisitTime(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Pickup Required?</label>
                <select
                  value={pickupRequired}
                  onChange={(e) => setPickupRequired(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
                >
                  <option value="no">No, Self-Drive</option>
                  <option value="yes">Yes, Needs Cab Pickup</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Accompanied Host executive</label>
                <input
                  type="text"
                  value={accompaniedBy}
                  onChange={(e) => setAccompaniedBy(e.target.value)}
                  placeholder="Sales executive name..."
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
                />
              </div>
            </div>

            {pickupRequired === 'yes' && (
              <div className="space-y-1 animate-in slide-in-from-top-1 duration-150">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Cab Pickup Location Address *</label>
                <input
                  type="text"
                  value={pickupLocation}
                  onChange={(e) => setPickupLocation(e.target.value)}
                  placeholder="Where should the cab driver pick up the client?"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold"
                  required
                />
              </div>
            )}

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowScheduleForm(false)}
                className="px-4 py-2 bg-gray-100 text-gray-700 font-bold rounded-lg hover:bg-gray-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg shadow-sm"
              >
                Schedule Reservation
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Control Bar: Filters & Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 space-y-4">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          
          {/* Tabs */}
          <div className="flex bg-gray-100/60 p-1 rounded-xl font-extrabold gap-1 max-w-sm w-full">
            {(['Scheduled', 'Completed', 'No-Show', 'Cancelled'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-1.5 rounded-lg text-center transition-all ${
                  activeTab === tab 
                    ? 'bg-white text-cyan-700 shadow-sm font-black' 
                    : 'text-gray-500 hover:text-gray-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Search filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search tour..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="bg-gray-50 border border-gray-200 pl-8 pr-3 py-1.5 rounded-lg font-semibold focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-gray-50 px-2.5 py-1.5 rounded-lg border border-gray-200 font-bold text-gray-600">
              <Filter className="w-3.5 h-3.5" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-transparent border-none text-[11px] focus:outline-none"
              />
              {dateFilter && (
                <button onClick={() => setDateFilter('')} className="p-0.5 text-gray-400 hover:text-gray-700">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

        </div>

        {/* List table */}
        <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
              <tr>
                <th className="p-3">Client Detail</th>
                <th className="p-3">Target Project</th>
                <th className="p-3">Visit Date & Slot</th>
                <th className="p-3">Cab Logistic status</th>
                <th className="p-3">Accompanied By</th>
                {activeTab === 'Completed' ? <th className="p-3">Rating / Feedback</th> : <th className="p-3 text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredVisits.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-gray-400 font-medium">
                    No site tours logged under "{activeTab}" filter.
                  </td>
                </tr>
              ) : (
                filteredVisits.map(visit => {
                  return (
                    <tr key={visit.id} className="hover:bg-gray-50/40">
                      <td className="p-3 space-y-1">
                        <p className="font-extrabold text-gray-900">{visit.customerName}</p>
                        <span className="font-mono text-[9px] bg-cyan-50 border border-cyan-100 px-1 py-0.2 rounded text-cyan-600">{visit.enquiryId}</span>
                      </td>
                      <td className="p-3 font-bold text-cyan-700">{visit.projectName}</td>
                      <td className="p-3 font-mono font-bold text-gray-700">
                        <div className="space-y-0.5">
                          <p>{visit.visitDate}</p>
                          <p className="text-[10px] text-gray-400">{visit.visitTime || '11:00 AM'}</p>
                        </div>
                      </td>
                      <td className="p-3">
                        {visit.pickupRequired === 'yes' ? (
                          <div className="space-y-0.5" title={visit.pickupLocation}>
                            <p className="text-emerald-700 font-extrabold flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span>Cab Scheduled</span>
                            </p>
                            <p className="text-[10px] text-gray-400 truncate max-w-[150px] font-medium">{visit.pickupLocation}</p>
                          </div>
                        ) : (
                          <p className="text-gray-400 font-medium">Self Driving</p>
                        )}
                      </td>
                      <td className="p-3 font-bold text-gray-700">{visit.accompaniedBy || 'Host Executive'}</td>
                      
                      {activeTab === 'Completed' ? (
                        <td className="p-3 space-y-1 max-w-xs">
                          <div className="flex items-center gap-1.5 text-[10px] font-bold">
                            <div className="flex text-amber-400">
                              {Array.from({ length: visit.rating || 5 }).map((_, i) => (
                                <Star key={i} className="w-3.5 h-3.5 fill-current" />
                              ))}
                            </div>
                            <span className="bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded font-black text-[9px]">{visit.interestLevel || 'High'} Interest</span>
                          </div>
                          <p className="text-gray-500 italic truncate" title={visit.feedback}>"{visit.feedback || 'Outstanding tour.'}"</p>
                        </td>
                      ) : (
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                const leadObj = state.enquiries.find(e => e.id === visit.enquiryId);
                                if (leadObj) {
                                  updateRecord('siteVisits', { ...visit, status: 'Cancelled' });
                                  updateRecord('enquiries', {
                                    ...leadObj,
                                    timeline: [
                                      ...(leadObj.timeline || []),
                                      {
                                        id: Math.random().toString(36).substring(2, 9),
                                        type: 'site_visit',
                                        title: 'Site Visit Cancelled',
                                        description: 'Site visit booking cancelled by agent.',
                                        timestamp: new Date().toISOString(),
                                        user: state.currentUser?.name || 'System'
                                      }
                                    ]
                                  });
                                }
                                showToast('Site visit reservation cancelled.', 'error');
                              }}
                              className="px-2.5 py-1.5 bg-gray-50 border border-gray-200 text-gray-500 font-bold rounded-lg hover:bg-gray-100"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => setResolvingVisit(visit)}
                              className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg active:scale-97 transition-all shadow-xs"
                            >
                              Log Completed Tour
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Resolve Complete Visit Dialog Modal */}
      <AnimatePresence>
        {resolvingVisit && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight flex items-center gap-1.5">
                    <CheckSquare className="w-5 h-5 text-emerald-500" />
                    <span>Tour Completion Feedbacks</span>
                  </h3>
                  <p className="text-[10px] text-gray-400">Log results of site tour for {resolvingVisit.customerName}</p>
                </div>
                <button onClick={() => setResolvingVisit(null)} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Rating stars */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[9px]">Visitor Rating Feedback</label>
                <div className="flex text-amber-400 gap-1.5">
                  {[1, 2, 3, 4, 5].map(stars => (
                    <button
                      type="button"
                      key={stars}
                      onClick={() => setRating(stars)}
                      className="p-1 hover:scale-115 transition-transform"
                    >
                      <Star className={`w-6 h-6 ${stars <= rating ? 'fill-current text-amber-400' : 'text-gray-200'}`} />
                    </button>
                  ))}
                </div>
              </div>

              {/* Interest Level */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[9px]">Lead Interest Level</label>
                <div className="flex gap-2">
                  {(['High', 'Medium', 'Low'] as const).map(level => {
                    const colors = {
                      High: 'bg-rose-50 border-rose-300 text-rose-700 font-extrabold',
                      Medium: 'bg-amber-50 border-amber-300 text-amber-700 font-extrabold',
                      Low: 'bg-sky-50 border-sky-300 text-sky-700 font-extrabold'
                    };
                    const isSelected = interestLevel === level;
                    return (
                      <button
                        type="button"
                        key={level}
                        onClick={() => setInterestLevel(level)}
                        className={`flex-1 py-1.5 rounded-lg border font-bold transition-all text-center ${
                          isSelected ? colors[level] + ' scale-102 ring-2 ring-cyan-500/20' : 'bg-white border-gray-200 text-gray-500'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Units Shown Multi Select */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[9px]">Units/Config Shown during tour</label>
                <div className="flex flex-wrap gap-1.5 pt-1 max-h-[80px] overflow-y-auto">
                  {state.units?.map(unit => {
                    const isSelected = selectedUnits.includes(unit.id);
                    return (
                      <button
                        type="button"
                        key={unit.id}
                        onClick={() => handleToggleUnit(unit.id)}
                        className={`px-2 py-1 rounded border text-[10px] font-bold flex items-center gap-1 transition-all ${
                          isSelected 
                            ? 'bg-cyan-500 border-cyan-600 text-white font-extrabold' 
                            : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                        <span>Unit {unit.number} ({unit.configuration})</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback remarks */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Detailed Customer Feedback *</label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Query raised? Quote requested? Liked the view? Mention layout specific criticisms..."
                  rows={2}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              {/* Next Step */}
              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Action Plan / Next step</label>
                <input
                  type="text"
                  value={nextStep}
                  onChange={(e) => setNextStep(e.target.value)}
                  placeholder="e.g. Schedule meeting with bank advisor for loans, negotiate discount..."
                  className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingVisit(null)}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveVisitResolution}
                  className="py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg transition-colors"
                >
                  Save Feedback Profile
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
