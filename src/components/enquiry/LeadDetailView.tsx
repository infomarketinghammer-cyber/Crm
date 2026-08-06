/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Enquiry, TimelineEvent, Followup, SiteVisit } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Phone, Mail, Calendar, AlertCircle, CheckCircle2, MapPin, Clock, 
  UserCheck, Edit3, Save, ArrowLeft, Send, Check, Heart, Sliders, 
  DollarSign, RefreshCw, X, Shield, Star, BookOpen, Volume2, Play, Download
} from 'lucide-react';

interface LeadDetailViewProps {
  leadId: string;
  onBack: () => void;
  onViewChange?: (viewId: string) => void;
}

export const LeadDetailView: React.FC<LeadDetailViewProps> = ({ leadId, onBack, onViewChange }) => {
  const { state, updateRecord, addRecord, deleteRecord, showToast } = useCRM();

  // Find lead
  const lead = useMemo(() => {
    return state.enquiries.find(e => e.id === leadId);
  }, [state.enquiries, leadId]);

  const [isEditing, setIsEditing] = useState(false);

  // Edit fields
  const [firstName, setFirstName] = useState(lead?.firstName || '');
  const [lastName, setLastName] = useState(lead?.lastName || '');
  const [email, setEmail] = useState(lead?.email || '');
  const [phone, setPhone] = useState(lead?.phone || '');
  const [projectInterested, setProjectInterested] = useState(lead?.projectInterested || '');
  const [budget, setBudget] = useState(lead?.budget || '');
  const [assignedTo, setAssignedTo] = useState(lead?.assignedTo || '');
  const [notes, setNotes] = useState(lead?.notes || '');
  const [contactType, setContactType] = useState(lead?.contactType || 'Warm');

  // Modals state
  const [activeModal, setActiveModal] = useState<'none' | 'call' | 'followup' | 'visit' | 'quote' | 'booking' | 'lost'>('none');

  // Dialer State
  const [dialerState, setDialerState] = useState<'dialing' | 'connected' | 'ended'>('dialing');
  const [callNotes, setCallNotes] = useState('');
  const [callDuration, setCallDuration] = useState(0);

  // Followup State
  const [followupDate, setFollowupDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [followupTime, setFollowupTime] = useState('11:00');
  const [followupMode, setFollowupMode] = useState<'Call' | 'WhatsApp' | 'Email' | 'In-Person'>('Call');
  const [followupNotes, setFollowupNotes] = useState('');

  // Site Visit State
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [visitTime, setVisitTime] = useState('14:00');
  const [visitProject, setVisitProject] = useState(lead?.projectInterested || '');
  const [pickupRequired, setPickupRequired] = useState<'yes' | 'no'>('no');
  const [pickupLocation, setPickupLocation] = useState('');
  const [accompaniedBy, setAccompaniedBy] = useState('');

  // Quotation State
  const [quoteSuperArea, setQuoteSuperArea] = useState(1450);
  const [quoteRate, setQuoteRate] = useState(6500);
  const [quotePLC, setQuotePLC] = useState(150); // Preferential Location Charge
  const [quoteDiscount, setQuoteDiscount] = useState(100);
  const [quoteTaxRate, setQuoteTaxRate] = useState(5); // GST%

  // Booking State
  const [bookingUnitId, setBookingUnitId] = useState('');
  const [bookingAmount, setBookingAmount] = useState(100000);
  const [bookingPaymentPlan, setBookingPaymentPlan] = useState('Construction Linked Plan (CLP)');

  // Lost State
  const [lostReason, setLostReason] = useState('');
  const [lostRemarks, setLostRemarks] = useState('');

  if (!lead) {
    return (
      <div className="text-center p-12 bg-white rounded-2xl border border-gray-100">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-black text-gray-800">Lead Record Not Found</h3>
        <p className="text-xs text-gray-500 mt-1">This lead may have been deleted or merged.</p>
        <button onClick={onBack} className="mt-4 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200">
          Return to Pipeline
        </button>
      </div>
    );
  }

  // Unified activity timeline generator (Logs, completed followups, site visits)
  const unifiedTimeline = useMemo(() => {
    const list: TimelineEvent[] = [];

    // 1. Core Timeline Logs
    if (lead.timeline) {
      list.push(...lead.timeline);
    }

    // 2. Completed Followups
    const followups = state.followups.filter(f => f.enquiryId === lead.id && f.status === 'Completed');
    followups.forEach(f => {
      list.push({
        id: `f-${f.id}`,
        type: 'followup',
        title: `Followup Completed via ${f.mode}`,
        description: `Outcome: ${f.outcome || 'N/A'}. Remark: ${f.notes}`,
        timestamp: f.completedAt || f.date + 'T12:00:00Z',
        user: f.owner || lead.assignedTo || 'System'
      });
    });

    // 3. Site Visits
    const visits = state.siteVisits.filter(sv => sv.enquiryId === lead.id);
    visits.forEach(sv => {
      list.push({
        id: `sv-${sv.id}`,
        type: 'site_visit',
        title: `Site Visit: ${sv.status}`,
        description: `Project: ${sv.projectName}. Feedback: ${sv.feedback || 'Scheduled'}${sv.interestLevel ? ` | Level: ${sv.interestLevel}` : ''}`,
        timestamp: sv.visitDate + 'T12:00:00Z',
        user: sv.accompaniedBy || lead.assignedTo || 'System'
      });
    });

    // Sort descending by timestamp
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [lead.timeline, state.followups, state.siteVisits, lead.id]);

  const handleToggleEdit = () => {
    if (isEditing) {
      // Save
      const fullName = `${lead.salutation || 'Mr'} ${firstName.trim()} ${lastName.trim()}`.trim();
      
      const updated: Enquiry = {
        ...lead,
        firstName,
        lastName,
        customerName: fullName,
        email,
        phone,
        projectInterested,
        budget,
        assignedTo,
        notes,
        contactType: contactType as any,
        timeline: [
          ...(lead.timeline || []),
          {
            id: Math.random().toString(36).substring(2, 9),
            type: 'remark',
            title: 'Lead Profile Updated',
            description: 'Lead credentials and requirement filters updated manually by agent.',
            timestamp: new Date().toISOString(),
            user: state.currentUser?.name || 'System'
          }
        ]
      };
      updateRecord('enquiries', updated);
      showToast('Lead profile saved successfully!', 'success');
      setIsEditing(false);
    } else {
      setFirstName(lead.firstName || '');
      setLastName(lead.lastName || '');
      setEmail(lead.email || '');
      setPhone(lead.phone || '');
      setProjectInterested(lead.projectInterested || '');
      setBudget(lead.budget || '');
      setAssignedTo(lead.assignedTo || '');
      setNotes(lead.notes || '');
      setContactType(lead.contactType || 'Warm');
      setIsEditing(true);
    }
  };

  // Stage advancement click
  const handleStageChange = (newStage: string) => {
    const updated: Enquiry = {
      ...lead,
      status: newStage as any,
      timeline: [
        ...(lead.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'stage_change',
          title: `Stage Changed to "${newStage}"`,
          description: `Stage shifted from ${lead.status} to ${newStage}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updated);
    showToast(`Lead advanced to stage "${newStage}"!`, 'success');
  };

  // WhatsApp Nudge
  const handleWhatsAppNudge = () => {
    const cleanPhone = lead.phone.replace(/[^0-9]/g, '');
    const msg = `Hello ${lead.customerName}, this is ${state.currentUser?.name || 'EstatePro CRM Team'}. I wanted to follow up regarding your interest in our premium real estate project: ${lead.projectInterested}. When is a good time to connect?`;
    window.open(`https://wa.me/91${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // Dialer Connection Timer Simulator
  React.useEffect(() => {
    let interval: any;
    if (activeModal === 'call' && dialerState === 'connected') {
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(interval);
  }, [activeModal, dialerState]);

  // Start Dialer Simulator
  const handleStartCall = () => {
    setActiveModal('call');
    setDialerState('dialing');
    setCallNotes('');
    setTimeout(() => {
      setDialerState('connected');
    }, 2000);
  };

  // End Dialer Call
  const handleEndCall = () => {
    setDialerState('ended');
  };

  // Save Call Remarks
  const handleSaveCallLog = () => {
    // Write completed followup
    const flRecord: Followup = {
      id: `FL-${Date.now().toString().slice(-4)}`,
      enquiryId: lead.id,
      customerName: lead.customerName,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toTimeString().slice(0, 5),
      mode: 'Call',
      notes: `Outbound Call Simulation (${Math.floor(callDuration / 60)}m ${callDuration % 60}s). Agent Remarks: ${callNotes || 'No notes left.'}`,
      outcome: 'Connected',
      status: 'Completed',
      owner: state.currentUser?.name || 'System',
      completedAt: new Date().toISOString()
    };
    addRecord('followups', flRecord);
    
    // Schedule a default next pending followup in 3 days
    const nextDate = new Date();
    nextDate.setDate(nextDate.getDate() + 3);
    const nextFl: Followup = {
      id: `FL-${(Date.now() + 1).toString().slice(-4)}`,
      enquiryId: lead.id,
      customerName: lead.customerName,
      date: nextDate.toISOString().split('T')[0],
      time: '11:00',
      mode: 'Call',
      notes: 'Automated followup created after call simulation.',
      outcome: '',
      status: 'Pending',
      owner: state.currentUser?.name || lead.assignedTo || 'System'
    };
    addRecord('followups', nextFl);

    showToast('Call session logged and next callback scheduled in 3 days!', 'success');
    setActiveModal('none');
  };

  // Schedule Followup Manual
  const handleSaveManualFollowup = () => {
    if (!followupNotes.trim()) {
      showToast('Please add followup description remarks', 'error');
      return;
    }
    const flRecord: Followup = {
      id: `FL-${Date.now().toString().slice(-4)}`,
      enquiryId: lead.id,
      customerName: lead.customerName,
      date: followupDate,
      time: followupTime,
      mode: followupMode,
      notes: followupNotes.trim(),
      outcome: '',
      status: 'Pending',
      owner: state.currentUser?.name || lead.assignedTo || 'System'
    };
    addRecord('followups', flRecord);
    showToast('Followup callback scheduled successfully!', 'success');
    setActiveModal('none');
    setFollowupNotes('');
  };

  // Schedule Site Visit
  const handleSaveSiteVisit = () => {
    const svRecord: SiteVisit = {
      id: `SV-${Date.now().toString().slice(-4)}`,
      enquiryId: lead.id,
      customerName: lead.customerName,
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
    addRecord('siteVisits', svRecord);

    // Auto update stage
    const updated: Enquiry = {
      ...lead,
      status: 'Site Visit',
      timeline: [
        ...(lead.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'site_visit',
          title: 'Site Visit Scheduled',
          description: `Site visit scheduled for ${visitDate} at ${visitTime}. Project: ${visitProject}. Accompanied by: ${accompaniedBy}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updated);

    showToast(`Site visit scheduled and lead stage updated to "Site Visit Scheduled"!`, 'success');
    setActiveModal('none');
  };

  // Convert to Booking Engine
  const handleSaveBooking = () => {
    if (!bookingUnitId) {
      showToast('Please select a configuration unit to allocate', 'error');
      return;
    }

    // Add booking
    const bookingId = `BKG-${Date.now().toString().slice(-4)}`;
    addRecord('bookings', {
      id: bookingId,
      enquiryId: lead.id,
      customerName: lead.customerName,
      unitId: bookingUnitId,
      bookingAmount,
      bookingDate: new Date().toISOString().split('T')[0],
      paymentPlan: bookingPaymentPlan,
      status: 'Booking Confirmed'
    });

    // Update unit status
    const unitObj = state.units?.find(u => u.id === bookingUnitId);
    if (unitObj) {
      updateRecord('units', {
        ...unitObj,
        status: 'Sold'
      });
    }

    // Update Enquiry Stage to Booked
    const updated: Enquiry = {
      ...lead,
      status: 'Booked',
      timeline: [
        ...(lead.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'stage_change',
          title: 'CONVERTED TO BOOKING 🎉',
          description: `Lead converted to active customer! Allotted Unit: ${bookingUnitId}. Booking amount: ₹${bookingAmount.toLocaleString()}. Plan: ${bookingPaymentPlan}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updated);

    showToast(`CONGRATULATIONS! Lead converted to booking successfully! Unit ${bookingUnitId} is marked Sold.`, 'success');
    setActiveModal('none');
  };

  // Mark Lost
  const handleSaveLost = () => {
    if (!lostReason) {
      showToast('Please select a Reason for Lost status', 'error');
      return;
    }

    const updated: Enquiry = {
      ...lead,
      status: 'Lost',
      timeline: [
        ...(lead.timeline || []),
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'stage_change',
          title: 'Lead Marked Lost',
          description: `Reason: ${lostReason}. Agent Remarks: ${lostRemarks}`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };
    updateRecord('enquiries', updated);
    showToast('Lead marked as Lost. Removed from active pipeline.', 'success');
    setActiveModal('none');
  };

  // Calculated Quotation values
  const rawBase = quoteSuperArea * quoteRate;
  const rawPLC = quoteSuperArea * quotePLC;
  const rawDiscount = quoteSuperArea * quoteDiscount;
  const subTotal = rawBase + rawPLC - rawDiscount;
  const tax = (subTotal * quoteTaxRate) / 100;
  const netTotal = subTotal + tax;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Detail header bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            onClick={onBack}
            className="p-2 text-gray-500 hover:text-gray-800 hover:bg-gray-50 rounded-xl transition-all border border-gray-100"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] bg-cyan-50 text-cyan-700 font-bold px-2 py-0.5 rounded border border-cyan-100">{lead.id}</span>
              <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded ${
                lead.contactType === 'Hot' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                lead.contactType === 'Warm' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                'bg-sky-50 text-sky-600 border border-sky-100'
              }`}>{lead.contactType || 'Warm'}</span>
            </div>
            <h1 className="text-xl font-black text-gray-900 tracking-tight">{lead.customerName}</h1>
          </div>
        </div>

        {/* Action controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            onClick={handleStartCall}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 text-emerald-700 font-black rounded-lg border border-emerald-100 hover:bg-emerald-100 active:scale-97 transition-all"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call Customer</span>
          </button>

          <button
            onClick={handleWhatsAppNudge}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 text-white font-extrabold rounded-lg hover:bg-emerald-700 active:scale-97 transition-all"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>WhatsApp Direct</span>
          </button>

          <a
            href={`mailto:${lead.email}`}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-gray-50 text-gray-700 font-bold rounded-lg border border-gray-200 hover:bg-gray-100 transition-all"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>Email</span>
          </a>

          <button
            onClick={() => setActiveModal('followup')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white text-cyan-700 font-black rounded-lg border border-cyan-100 hover:bg-cyan-50/50 transition-all"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Add Followup</span>
          </button>

          <button
            onClick={() => setActiveModal('visit')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-50/50 text-cyan-800 font-black rounded-lg border border-cyan-100 hover:bg-cyan-100/50 transition-all"
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Schedule Visit</span>
          </button>

          <button
            onClick={() => {
              if (onViewChange) {
                onViewChange('bookings/cost-sheet');
              } else {
                setActiveModal('quote');
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 text-amber-800 font-black rounded-lg border border-amber-100 hover:bg-amber-100 transition-all"
          >
            <DollarSign className="w-3.5 h-3.5" />
            <span>Pricing Quote</span>
          </button>

          {lead.status !== 'Booked' && lead.status !== 'Lost' && (
            <>
              <button
                onClick={() => setActiveModal('booking')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 text-white font-black rounded-lg hover:bg-cyan-700 shadow-sm hover:shadow active:scale-97 transition-all"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Convert to Booking</span>
              </button>

              <button
                onClick={() => setActiveModal('lost')}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-rose-50 text-rose-700 border border-rose-100 font-bold rounded-lg hover:bg-rose-100 transition-all"
              >
                <X className="w-3.5 h-3.5" />
                <span>Mark Lost</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stage Stepper Progress bar */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 overflow-x-auto">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-2.5">Pipeline Stage Advancement</p>
        <div className="flex items-center min-w-max gap-1">
          {state.masters_leadStage?.map((s, idx) => {
            const isCompleted = state.masters_leadStage.findIndex(item => item.name === lead.status) >= idx;
            const isCurrent = lead.status === s.name;
            return (
              <React.Fragment key={s.id}>
                <button
                  onClick={() => handleStageChange(s.name)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    isCurrent 
                      ? 'bg-cyan-600 text-white font-black ring-2 ring-cyan-500/20' 
                      : isCompleted 
                      ? 'bg-cyan-50 text-cyan-700 border border-cyan-100' 
                      : 'bg-gray-50 text-gray-400 border border-transparent hover:bg-gray-100 hover:text-gray-600'
                  }`}
                >
                  {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <span className="w-3.5 h-3.5 rounded-full border border-gray-300 flex items-center justify-center text-[8px] font-black">{idx + 1}</span>}
                  <span>{s.name}</span>
                </button>
                {idx < state.masters_leadStage.length - 1 && (
                  <div className={`h-0.5 w-6 ${isCompleted ? 'bg-cyan-200' : 'bg-gray-100'}`} />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Grid: Details VS Activities Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left column: Demographic & editable panels */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50/50">
            <h2 className="text-sm font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-500" />
              <span>Demographic & Requirement Profiling</span>
            </h2>
            <button
              onClick={handleToggleEdit}
              className="flex items-center gap-1 px-3 py-1 border border-gray-200 hover:bg-white bg-gray-100 text-[11px] font-bold text-gray-700 rounded-lg transition-all active:scale-95"
            >
              {isEditing ? <Save className="w-3.5 h-3.5 text-cyan-600" /> : <Edit3 className="w-3.5 h-3.5" />}
              <span>{isEditing ? 'Save Changes' : 'Edit Details'}</span>
            </button>
          </div>

          <div className="p-5 space-y-6 text-xs">
            {isEditing ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">First Name</label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Last Name</label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Mobile Number</label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Project Interested</label>
                    <select
                      value={projectInterested}
                      onChange={(e) => setProjectInterested(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50"
                    >
                      {state.projects.map(p => (
                        <option key={p.id} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Budget Range</label>
                    <select
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50"
                    >
                      {state.masters_budgetRange?.map(br => (
                        <option key={br.id} value={br.name}>{br.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Assigned To</label>
                    <select
                      value={assignedTo}
                      onChange={(e) => setAssignedTo(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50"
                    >
                      {state.users.filter(u => u.role === 'Sales Executive').map(u => (
                        <option key={u.id} value={u.name}>{u.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-400 uppercase">Heat Classification</label>
                    <select
                      value={contactType}
                      onChange={(e) => setContactType(e.target.value as any)}
                      className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50"
                    >
                      <option value="Hot">Hot</option>
                      <option value="Warm">Warm</option>
                      <option value="Cold">Cold</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Executive Notes / Remarks</label>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={4}
                    className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg font-semibold bg-gray-50 focus:bg-white"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Section A - Personal details read */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-cyan-600 uppercase tracking-widest border-b border-gray-100 pb-1">Section A: Personal Details</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-4">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Alternate Mobile</p>
                      <p className="font-extrabold text-gray-800">{lead.alternatePhone || 'None'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Date of Birth</p>
                      <p className="font-extrabold text-gray-800">{lead.dob ? new Date(lead.dob).toLocaleDateString() : 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Nationality</p>
                      <p className="font-extrabold text-gray-800">{lead.nationality || 'Indian'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">City / Location</p>
                      <p className="font-extrabold text-gray-800">{lead.city || 'Bangalore'} ({lead.area || 'Whitefield'})</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Address</p>
                      <p className="font-medium text-gray-700">{lead.address || 'Not specified'}</p>
                    </div>
                  </div>
                </div>

                {/* Section B - Professional details read */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-cyan-600 uppercase tracking-widest border-b border-gray-100 pb-1">Section B: Professional details</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-4">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Occupation</p>
                      <p className="font-extrabold text-gray-800">{lead.occupation || 'Salaried Employee'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Organization</p>
                      <p className="font-extrabold text-gray-800">{lead.organization || 'Corporate'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Designation / Role</p>
                      <p className="font-extrabold text-gray-800">{lead.position || 'Manager'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Annual Income Range</p>
                      <p className="font-extrabold text-gray-800">{lead.annualIncome || '5-10 LPA'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Education</p>
                      <p className="font-extrabold text-gray-800">{lead.education || 'Graduate'}</p>
                    </div>
                  </div>
                </div>

                {/* Section C - Requirement details read */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-cyan-600 uppercase tracking-widest border-b border-gray-100 pb-1">Section C: Requirement Details</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-4">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Project Interested</p>
                      <p className="font-black text-cyan-700">{lead.projectInterested}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Unit Configuration</p>
                      <p className="font-extrabold text-gray-800">{lead.unitType || '3 BHK'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Budget Range</p>
                      <p className="font-extrabold text-gray-800">{lead.budget}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Funding Source</p>
                      <p className="font-extrabold text-gray-800">{lead.fundingSource || 'Self Funded'}</p>
                    </div>
                    {lead.bankName && (
                      <div>
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Preferred Home Loan Bank</p>
                        <p className="font-extrabold text-gray-800">{lead.bankName}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Timeline of Purchase</p>
                      <p className="font-extrabold text-gray-800">{lead.possessionTimeline || 'Immediate (Ready)'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Purpose of Buy</p>
                      <p className="font-extrabold text-gray-800">{lead.purpose || 'Self Use'}</p>
                    </div>
                    {lead.preferredLocations && lead.preferredLocations.length > 0 && (
                      <div className="col-span-2">
                        <p className="text-[10px] font-bold text-gray-400 uppercase">Preferred Micro Locations</p>
                        <p className="font-extrabold text-gray-800">{lead.preferredLocations.join(', ')}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section D - Meta logs */}
                <div className="space-y-2.5">
                  <p className="text-[10px] font-black text-cyan-600 uppercase tracking-widest border-b border-gray-100 pb-1">Section D: Lead Intake Meta</p>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-y-3 gap-x-4">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Intake Channel</p>
                      <p className="font-extrabold text-gray-800">{lead.enquiryType || 'Inbound Walk-In'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Source Channel</p>
                      <p className="font-extrabold text-gray-800">{lead.source}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Grade Rating</p>
                      <p className="font-extrabold text-gray-800">{lead.prospectGrade || 'A'}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Assigned Agent</p>
                      <p className="font-black text-gray-800">{lead.assignedTo}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Intake Date</p>
                      <p className="font-extrabold text-gray-800">{lead.date}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase">Created By</p>
                      <p className="font-extrabold text-gray-800">{lead.createdBy || 'System'}</p>
                    </div>
                  </div>
                </div>

                {/* Executive notes read */}
                <div className="space-y-2.5 bg-cyan-50/40 p-4 rounded-xl border border-cyan-100/40">
                  <p className="text-[10px] font-black text-cyan-700 uppercase tracking-widest">Executive Profile Summary Remarks</p>
                  <p className="font-medium text-gray-700 leading-relaxed italic">"{lead.notes || 'No remarks provided.'}"</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right column: activity timeline */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm flex flex-col h-full max-h-[600px]">
          <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex items-center justify-between">
            <h2 className="text-sm font-black text-gray-900 tracking-tight flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-500" />
              <span>360° Activity Timeline</span>
            </h2>
            <span className="font-mono text-[9px] bg-gray-100 text-gray-500 font-bold px-1.5 py-0.5 rounded">{unifiedTimeline.length} events</span>
          </div>

          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {unifiedTimeline.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-8">No timeline entries found for this lead.</p>
            ) : (
              unifiedTimeline.map((item, index) => {
                const colors = {
                  created: 'bg-emerald-50 text-emerald-600 border-emerald-100',
                  stage_change: 'bg-cyan-50 text-cyan-600 border-cyan-100',
                  followup: 'bg-indigo-50 text-indigo-600 border-indigo-100',
                  site_visit: 'bg-amber-50 text-amber-600 border-amber-100',
                  quotation: 'bg-purple-50 text-purple-600 border-purple-100',
                  allocation: 'bg-teal-50 text-teal-600 border-teal-100',
                  remark: 'bg-gray-50 text-gray-600 border-gray-100',
                  merge: 'bg-rose-50 text-rose-600 border-rose-100'
                };
                return (
                  <div key={item.id} className="flex gap-3 relative">
                    {index < unifiedTimeline.length - 1 && (
                      <div className="absolute left-[13px] top-[26px] bottom-[-22px] w-0.5 bg-gray-100" />
                    )}
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 border text-[10px] font-black ${colors[item.type] || colors.remark}`}>
                      {item.type === 'created' ? '★' : 
                       item.type === 'stage_change' ? '⚡' : 
                       item.type === 'followup' ? '📞' : 
                       item.type === 'site_visit' ? '🏠' : 
                       item.type === 'quotation' ? '₹' : 
                       item.type === 'allocation' ? '👤' : '📝'}
                    </div>
                    <div className="space-y-1 pt-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-extrabold text-gray-800 text-xs">{item.title}</p>
                        <span className="text-[9px] text-gray-400 font-medium">by {item.user}</span>
                      </div>
                      <p className="text-[11px] text-gray-600 leading-relaxed">{item.description}</p>
                      <p className="text-[9px] text-gray-400 font-mono">{new Date(item.timestamp).toLocaleString()}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* MODALS RENDER */}
      <AnimatePresence>
        
        {/* 1. Dialer Simulation Modal */}
        {activeModal === 'call' && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 text-white rounded-3xl p-6 max-w-sm w-full border border-slate-800 text-center space-y-6"
            >
              <div className="space-y-2">
                <p className="text-[10px] font-black text-cyan-400 tracking-wider uppercase">OUTBOUND SIMULATED CALL</p>
                <h3 className="text-lg font-black">{lead.customerName}</h3>
                <p className="text-xs text-slate-400 font-mono">{lead.phone}</p>
              </div>

              {/* Status Animation state */}
              <div className="py-6 flex flex-col items-center justify-center gap-2">
                {dialerState === 'dialing' ? (
                  <div className="space-y-3">
                    <div className="w-14 h-14 bg-cyan-500/20 text-cyan-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
                      <Phone className="w-6 h-6 animate-bounce" />
                    </div>
                    <p className="text-xs font-bold text-cyan-400">Ringing customer...</p>
                  </div>
                ) : dialerState === 'connected' ? (
                  <div className="space-y-3">
                    <div className="w-14 h-14 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto animate-pulse">
                      <Volume2 className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-emerald-400">Connected</p>
                    <p className="text-xl font-mono font-bold">
                      {Math.floor(callDuration / 60)}:{String(callDuration % 60).padStart(2, '0')}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="w-14 h-14 bg-rose-500/20 text-rose-400 rounded-full flex items-center justify-center mx-auto">
                      <Phone className="w-6 h-6 rotate-135" />
                    </div>
                    <p className="text-xs font-bold text-rose-400">Call Ended</p>
                  </div>
                )}
              </div>

              {/* Call logs notes */}
              {dialerState === 'ended' ? (
                <div className="space-y-3 text-left">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Write Outbound Call Notes *</label>
                  <textarea
                    value={callNotes}
                    onChange={(e) => setCallNotes(e.target.value)}
                    placeholder="Brief outcome description..."
                    rows={3}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    onClick={handleSaveCallLog}
                    className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-600 font-extrabold text-slate-950 text-xs rounded-xl transition-all"
                  >
                    Save Call Log & Auto-Reschedule
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleEndCall}
                  className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 font-black text-white text-xs rounded-xl transition-all flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-4 h-4 rotate-135" />
                  <span>Hang Up</span>
                </button>
              )}
            </motion.div>
          </div>
        )}

        {/* 2. Manual Followup Modal */}
        {activeModal === 'followup' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Schedule New Followup</h3>
                <button onClick={() => setActiveModal('none')} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Date</label>
                  <input
                    type="date"
                    value={followupDate}
                    onChange={(e) => setFollowupDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Time</label>
                  <input
                    type="time"
                    value={followupTime}
                    onChange={(e) => setFollowupTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Interaction Mode</label>
                <div className="flex gap-2">
                  {(['Call', 'WhatsApp', 'Email', 'In-Person'] as const).map(mode => (
                    <button
                      type="button"
                      key={mode}
                      onClick={() => setFollowupMode(mode)}
                      className={`flex-1 py-1.5 rounded-lg border font-bold transition-all ${
                        followupMode === mode ? 'bg-cyan-50 border-cyan-300 text-cyan-700' : 'bg-white border-gray-200 text-gray-500'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Agenda / Objective Remarks *</label>
                <textarea
                  value={followupNotes}
                  onChange={(e) => setFollowupNotes(e.target.value)}
                  placeholder="What is the objective of this callback?"
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveManualFollowup}
                  className="py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg transition-colors"
                >
                  Schedule Action
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 3. Schedule Site Visit Modal */}
        {activeModal === 'visit' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Schedule Site Visit</h3>
                <button onClick={() => setActiveModal('none')} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Date of Visit</label>
                  <input
                    type="date"
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Time Slot</label>
                  <input
                    type="time"
                    value={visitTime}
                    onChange={(e) => setVisitTime(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Interested Site/Project</label>
                <select
                  value={visitProject}
                  onChange={(e) => setVisitProject(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                >
                  {state.projects.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Cab Pickup Required?</label>
                  <select
                    value={pickupRequired}
                    onChange={(e) => setPickupRequired(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  >
                    <option value="no">No, Self-Drive</option>
                    <option value="yes">Yes, Needs Cab</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Accompanied Sales Rep</label>
                  <input
                    type="text"
                    value={accompaniedBy}
                    onChange={(e) => setAccompaniedBy(e.target.value)}
                    placeholder="Enter sales host name"
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
              </div>

              {pickupRequired === 'yes' && (
                <div className="space-y-1 animate-in slide-in-from-top-1 duration-150">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Cab Pickup Location Address</label>
                  <input
                    type="text"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder="Full pickup coordinates..."
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  />
                </div>
              )}

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSiteVisit}
                  className="py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg transition-colors"
                >
                  Schedule Site Visit
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 4. PDF pricing quotation worksheet modal */}
        {activeModal === 'quote' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 max-w-2xl w-full border border-gray-100 space-y-6 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">pricing quotation simulator</h3>
                  <p className="text-[10px] text-gray-400">Generate instantly calculated price estimates for interested units</p>
                </div>
                <button onClick={() => setActiveModal('none')} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Grid controls */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[9px]">Super Area (sq.ft)</label>
                  <input
                    type="number"
                    value={quoteSuperArea}
                    onChange={(e) => setQuoteSuperArea(Number(e.target.value))}
                    className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[9px]">Base Rate (₹/sq.ft)</label>
                  <input
                    type="number"
                    value={quoteRate}
                    onChange={(e) => setQuoteRate(Number(e.target.value))}
                    className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[9px]">PLC Premium (₹/sq.ft)</label>
                  <input
                    type="number"
                    value={quotePLC}
                    onChange={(e) => setQuotePLC(Number(e.target.value))}
                    className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[9px]">Discount (₹/sq.ft)</label>
                  <input
                    type="number"
                    value={quoteDiscount}
                    onChange={(e) => setQuoteDiscount(Number(e.target.value))}
                    className="w-full px-2 py-1 bg-white border border-gray-200 rounded-lg font-mono font-bold"
                  />
                </div>
              </div>

              {/* Quotation preview */}
              <div className="border border-dashed border-gray-200 p-5 rounded-2xl space-y-4 bg-white/50 relative overflow-hidden">
                <div className="absolute right-[-24px] top-4 rotate-45 bg-amber-500 text-slate-950 px-8 py-1 font-black text-[9px] uppercase tracking-wider text-center">
                  Simulator
                </div>
                
                <div className="text-center space-y-1 pb-2 border-b border-gray-100">
                  <h4 className="font-black text-gray-900 tracking-wider uppercase text-xs">ESTATEPRO DEVELOPERS</h4>
                  <p className="text-[9px] text-gray-400">Sector 150, Noida Express Highway, NCR</p>
                </div>

                <div className="grid grid-cols-2 text-[10px] gap-2 pt-2 text-gray-600">
                  <p>Client: <span className="font-bold text-gray-900">{lead.customerName}</span></p>
                  <p className="text-right">Project: <span className="font-bold text-cyan-600">{lead.projectInterested}</span></p>
                  <p>Allotted Spec: <span className="font-bold text-gray-900">{lead.unitType || '3 BHK'} Premium Suite</span></p>
                  <p className="text-right">Quote Date: <span className="font-bold text-gray-900">{new Date().toLocaleDateString()}</span></p>
                </div>

                {/* Calculation sheet */}
                <table className="w-full text-left border-t border-b border-gray-100 text-[10px] my-3">
                  <thead>
                    <tr className="text-gray-400 font-bold border-b border-gray-50 uppercase text-[8px] tracking-wider">
                      <th className="py-2">Description Item</th>
                      <th className="text-right py-2">Calculation Base</th>
                      <th className="text-right py-2">Total Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50 font-medium">
                    <tr>
                      <td className="py-2 font-bold text-gray-800">Basic Sale Price (BSP)</td>
                      <td className="text-right py-2">{quoteSuperArea} sq.ft × ₹{quoteRate}/sq.ft</td>
                      <td className="text-right py-2 font-mono">₹{rawBase.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-gray-600">Preferential Location Charge (PLC)</td>
                      <td className="text-right py-2">{quoteSuperArea} sq.ft × ₹{quotePLC}/sq.ft</td>
                      <td className="text-right py-2 text-cyan-600 font-mono">₹{rawPLC.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-emerald-600">Special Promotion Discount</td>
                      <td className="text-right py-2 text-emerald-600">-{quoteSuperArea} sq.ft × ₹{quoteDiscount}/sq.ft</td>
                      <td className="text-right py-2 text-emerald-600 font-mono">-₹{rawDiscount.toLocaleString()}</td>
                    </tr>
                    <tr className="font-extrabold bg-gray-50/50">
                      <td className="py-2.5 text-gray-900">Total Net Cost Charge</td>
                      <td className="text-right py-2.5">-</td>
                      <td className="text-right py-2.5 text-gray-900 font-mono">₹{subTotal.toLocaleString()}</td>
                    </tr>
                    <tr>
                      <td className="py-2 text-gray-500">Service Tax / GST ({quoteTaxRate}%)</td>
                      <td className="text-right py-2">{quoteTaxRate}% of subtotal</td>
                      <td className="text-right py-2 font-mono">₹{tax.toLocaleString()}</td>
                    </tr>
                    <tr className="font-black text-xs text-cyan-700 bg-cyan-50/50 border-t border-cyan-100">
                      <td className="py-3 uppercase">Net Payable Price (Inclusive)</td>
                      <td className="text-right py-3">-</td>
                      <td className="text-right py-3 font-mono text-cyan-700">₹{netTotal.toLocaleString()}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="pt-2 flex items-center justify-between gap-3">
                <span className="text-[10px] text-gray-400 italic font-medium">Auto-generated quote will be logged into customer pipeline</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveModal('none')}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg"
                  >
                    Close Sheet
                  </button>
                  <button
                    onClick={() => {
                      const updated: Enquiry = {
                        ...lead,
                        timeline: [
                          ...(lead.timeline || []),
                          {
                            id: Math.random().toString(36).substring(2, 9),
                            type: 'quotation',
                            title: 'Pricing Quotation Sim Generated',
                            description: `BSP: ₹${rawBase.toLocaleString()} | Area: ${quoteSuperArea}sqft | Net Value: ₹${netTotal.toLocaleString()} (incl GST).`,
                            timestamp: new Date().toISOString(),
                            user: state.currentUser?.name || 'System'
                          }
                        ]
                      };
                      updateRecord('enquiries', updated);
                      showToast('Quotation logged to activity timeline!', 'success');
                      setActiveModal('none');
                    }}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-black rounded-lg flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Log to Timeline</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* 5. Convert to Booking Modal */}
        {activeModal === 'booking' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs animate-in zoom-in-95 duration-150"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight flex items-center gap-1">
                  <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  <span>Convert to Confirmed Booking</span>
                </h3>
                <button onClick={() => setActiveModal('none')} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Select Available Unit Allotment</label>
                <select
                  value={bookingUnitId}
                  onChange={(e) => setBookingUnitId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-mono font-black"
                >
                  <option value="">Choose Unit...</option>
                  {state.units?.filter(u => u.status === 'Available').map(u => (
                    <option key={u.id} value={u.id}>Unit {u.number} - {u.project} ({u.configuration} - Size: {u.superArea} sqft) - ₹{u.price.toLocaleString()}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Booking Token Amount (₹) *</label>
                  <input
                    type="number"
                    value={bookingAmount}
                    onChange={(e) => setBookingAmount(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-mono font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-gray-400 uppercase text-[10px]">Payment Plan Configuration</label>
                  <select
                    value={bookingPaymentPlan}
                    onChange={(e) => setBookingPaymentPlan(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                  >
                    <option value="Construction Linked Plan (CLP)">Construction Linked Plan (CLP)</option>
                    <option value="Down Payment Plan (DP)">Down Payment Plan (DP)</option>
                    <option value="Possession Linked Payment Plan (PLP)">Possession Linked Payment Plan (PLP)</option>
                    <option value="Flexi Payment Plan (FPP)">Flexi Payment Plan (FPP)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBooking}
                  className="py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold rounded-lg transition-colors shadow"
                >
                  Confirm Customer Conversion
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* 6. Mark Lost Modal */}
        {activeModal === 'lost' && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-md w-full border border-gray-100 space-y-4 shadow-2xl text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Deactivate / Mark Lead Lost</h3>
                <button onClick={() => setActiveModal('none')} className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Reason for Drop *</label>
                <select
                  value={lostReason}
                  onChange={(e) => setLostReason(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                >
                  <option value="">Select Reason...</option>
                  {state.masters_lostReason?.map(lr => (
                    <option key={lr.id} value={lr.name}>{lr.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-400 uppercase text-[10px]">Agent Closure Remarks</label>
                <textarea
                  value={lostRemarks}
                  onChange={(e) => setLostRemarks(e.target.value)}
                  placeholder="Detail why the lead could not be converted..."
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg font-semibold"
                />
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveModal('none')}
                  className="py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveLost}
                  className="py-2 bg-rose-600 hover:bg-rose-700 text-white font-extrabold rounded-lg transition-colors"
                >
                  Deactivate Lead
                </button>
              </div>
            </motion.div>
          </div>
        )}

      </AnimatePresence>

    </div>
  );
};
