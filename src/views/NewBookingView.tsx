import React, { useState, useMemo, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import { 
  Search, Users, CreditCard, CheckSquare, CheckCircle2, 
  ArrowRight, ArrowLeft, Printer, Building2, Layers, Info, Calendar, FileText
} from 'lucide-react';
import { Enquiry, Unit, Booking, PaymentMilestone, KYCItem } from '../types';

interface NewBookingViewProps {
  onViewChange: (viewId: string) => void;
}

export const NewBookingView: React.FC<NewBookingViewProps> = ({ onViewChange }) => {
  const { state, addRecord, updateRecord, showToast } = useCRM();
  
  const [step, setStep] = useState(1);
  
  // Step 1: Customer / Lead Selector & Co-applicant State
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [coApplicant, setCoApplicant] = useState({
    name: '',
    relation: '',
    pan: '',
    mobile: ''
  });

  // Step 2: Unit Picker State
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedTowerId, setSelectedTowerId] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [selectedQuotationId, setSelectedQuotationId] = useState('');
  const [customAgreementValue, setCustomAgreementValue] = useState<number>(0);

  // Step 3: Payment State
  const [bookingAmount, setBookingAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'Cheque' | 'NEFT' | 'UPI' | 'Card'>('NEFT');
  const [referenceNo, setReferenceNo] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [milestoneDueDates, setMilestoneDueDates] = useState<Record<string, string>>({});

  // Step 4: KYC State
  const [kycReceived, setKycReceived] = useState<Record<string, boolean>>({});

  // Success Booking Reference
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null);

  // --- MEMOS & SELECTORS ---
  
  // Filter leads/enquiries that are active and not lost
  const availableLeads = useMemo(() => {
    return state.enquiries.filter(e => e.status !== 'Lost' && e.status !== 'Booked');
  }, [state.enquiries]);

  // Search filter
  const filteredLeads = useMemo(() => {
    if (!leadSearch.trim()) return [];
    const term = leadSearch.toLowerCase();
    return availableLeads.filter(
      lead => 
        lead.customerName.toLowerCase().includes(term) || 
        lead.phone.includes(term) ||
        (lead.email && lead.email.toLowerCase().includes(term))
    );
  }, [availableLeads, leadSearch]);

  const selectedLead = useMemo(() => {
    return state.enquiries.find(e => e.id === selectedLeadId);
  }, [state.enquiries, selectedLeadId]);

  // If a lead is selected, pre-fill project filter if lead has projectInterest
  useEffect(() => {
    if (selectedLead && selectedLead.projectInterested) {
      const matchedProj = state.projects.find(p => p.name === selectedLead.projectInterested);
      if (matchedProj) {
        setSelectedProjectId(matchedProj.id);
      }
    }
  }, [selectedLead, state.projects]);

  // Filters for Project, Tower, Unit
  const availableProjects = useMemo(() => state.projects, [state.projects]);
  const availableTowers = useMemo(() => {
    if (!selectedProjectId) return [];
    return state.towers.filter(t => t.projectId === selectedProjectId);
  }, [state.towers, selectedProjectId]);

  const availableUnits = useMemo(() => {
    if (!selectedTowerId) return [];
    // pull Available or Held units
    return state.units.filter(u => u.towerId === selectedTowerId && ['Available', 'Hold', 'On Hold'].includes(u.status));
  }, [state.units, selectedTowerId]);

  const selectedUnit = useMemo(() => {
    return state.units.find(u => u.id === selectedUnitId);
  }, [state.units, selectedUnitId]);

  // Pull Quotations generated for this lead
  const leadQuotations = useMemo(() => {
    if (!selectedLeadId) return [];
    return state.quotations.filter(q => q.enquiryId === selectedLeadId);
  }, [state.quotations, selectedLeadId]);

  // Auto-select unit if quotation is selected
  useEffect(() => {
    if (selectedQuotationId) {
      const quote = state.quotations.find(q => q.id === selectedQuotationId);
      if (quote) {
        setSelectedUnitId(quote.unitId);
        // Find matching tower and project
        const ut = state.units.find(u => u.id === quote.unitId);
        if (ut) {
          setSelectedTowerId(ut.towerId);
          setSelectedProjectId(ut.projectId);
        }
        setCustomAgreementValue(quote.grandTotal);
      }
    }
  }, [selectedQuotationId, state.quotations, state.units]);

  // Default agreement value calculation if no quotation is selected
  useEffect(() => {
    if (selectedUnit && !selectedQuotationId) {
      // Calculate a rough grand total in Lakhs
      // basePrice is already in Lakhs. Let's make sure customAgreementValue is set in Lakhs
      setCustomAgreementValue(selectedUnit.basePrice || 0);
    }
  }, [selectedUnit, selectedQuotationId]);

  // Payment plans
  const paymentPlans = useMemo(() => {
    return state.masters_paymentPlan || [];
  }, [state.masters_paymentPlan]);

  const activePlan = useMemo(() => {
    return paymentPlans.find(p => p.id === selectedPlanId) || paymentPlans[0];
  }, [paymentPlans, selectedPlanId]);

  // Auto-select first plan if available
  useEffect(() => {
    if (paymentPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(paymentPlans[0].id);
    }
  }, [paymentPlans, selectedPlanId]);

  // Generate payment milestones
  const computedMilestones = useMemo<PaymentMilestone[]>(() => {
    if (!activePlan || !customAgreementValue) return [];
    
    const planName = activePlan.name.toLowerCase();
    let schema: { milestone: string; percent: number }[] = [];

    if (planName.includes('construction') || planName.includes('clp')) {
      schema = [
        { milestone: 'On Reservation Booking (Token)', percent: 10 },
        { milestone: 'On Completion of Excavation Foundation', percent: 15 },
        { milestone: 'On Casting of Ground Floor Slab', percent: 15 },
        { milestone: 'On Casting of 5th Floor Slab level', percent: 15 },
        { milestone: 'On Completion of Interior Brickwork/Plaster', percent: 15 },
        { milestone: 'On Completion of Plumbing & Flooring', percent: 10 },
        { milestone: 'On Possession Handover Notice', percent: 20 }
      ];
    } else if (planName.includes('down') || planName.includes('dpp') || planName.includes('payment')) {
      schema = [
        { milestone: 'On Reservation Booking (Token)', percent: 10 },
        { milestone: 'Within 45 Days of Booking Agreement', percent: 80 },
        { milestone: 'On Final Possession Notice', percent: 10 }
      ];
    } else {
      schema = [
        { milestone: 'On Token Booking Confirmation', percent: 10 },
        { milestone: 'Within 90 Days Agreement', percent: 40 },
        { milestone: 'On Structural Shell Completion', percent: 40 },
        { milestone: 'On Handover Possession', percent: 10 }
      ];
    }

    let accumulatedDate = new Date(paymentDate);

    return schema.map((item, index) => {
      const milestoneAmount = Number(((customAgreementValue * item.percent) / 100).toFixed(2));
      const milestoneId = `ms-${index + 1}`;
      
      // Auto-assign due dates: successive +30 days, +90 days, etc.
      let offsetDays = 30;
      if (index === 0) offsetDays = 0;
      else if (index === 1) offsetDays = 45;
      else if (index > 1) offsetDays = 90 * (index - 1);
      
      const milestoneDate = new Date(paymentDate);
      milestoneDate.setDate(milestoneDate.getDate() + offsetDays);
      const formattedDate = milestoneDate.toISOString().split('T')[0];

      // Merge with custom edited due date if exists
      const finalDueDate = milestoneDueDates[milestoneId] || formattedDate;

      // Calculate received and balance for each milestone
      let received = 0;
      let status: 'Pending' | 'Paid' | 'Overdue' = 'Pending';
      
      if (index === 0) {
        // The first milestone receives the booking amount
        received = Math.min(bookingAmount, milestoneAmount);
        if (received >= milestoneAmount) {
          status = 'Paid';
        } else if (received > 0) {
          status = 'Pending'; // Or Partial
        }
      }

      const balance = Number((milestoneAmount - received).toFixed(2));

      return {
        id: milestoneId,
        name: item.milestone,
        percent: item.percent,
        amount: milestoneAmount,
        dueDate: finalDueDate,
        received,
        balance,
        status
      };
    });
  }, [activePlan, customAgreementValue, paymentDate, bookingAmount, milestoneDueDates]);

  // Initialize KYC toggles when document type master is available
  useEffect(() => {
    if (state.masters_documentType && state.masters_documentType.length > 0) {
      const initialKyc: Record<string, boolean> = {};
      state.masters_documentType.forEach(doc => {
        initialKyc[doc.id] = false;
      });
      setKycReceived(initialKyc);
    }
  }, [state.masters_documentType]);

  // --- HANDLERS & STEP NAVIGATION ---

  const validateStep = (currentStep: number): boolean => {
    if (currentStep === 1) {
      if (!selectedLeadId) {
        showToast('Please select a Lead first.', 'error');
        return false;
      }
    } else if (currentStep === 2) {
      if (!selectedUnitId) {
        showToast('Please select a Unit for booking.', 'error');
        return false;
      }
      if (customAgreementValue <= 0) {
        showToast('Agreement value must be greater than zero.', 'error');
        return false;
      }
    } else if (currentStep === 3) {
      if (bookingAmount <= 0) {
        showToast('Booking Amount Received is required and must be greater than zero.', 'error');
        return false;
      }
      if (!selectedPlanId) {
        showToast('Please select a Payment Plan.', 'error');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    setStep(prev => prev - 1);
  };

  const handleLeadSelect = (lead: Enquiry) => {
    setSelectedLeadId(lead.id);
    setLeadSearch('');
    showToast(`Lead chosen: ${lead.customerName}`, 'info');
  };

  const handleConfirmBooking = () => {
    if (!selectedLead || !selectedUnit) {
      showToast('Lead or Unit data is missing.', 'error');
      return;
    }

    // Compute unique booking code
    const existingCount = state.bookings.length;
    const bookingSeq = String(existingCount + 1).padStart(4, '0');
    const bookingId = `BK-2026-${bookingSeq}`;

    // Compile KYC checklist
    const kycChecklist: KYCItem[] = (state.masters_documentType || []).map(doc => ({
      docTypeId: doc.id,
      docTypeName: doc.name,
      received: !!kycReceived[doc.id]
    }));

    // Construct final booking object
    const newBooking: Booking = {
      id: bookingId,
      enquiryId: selectedLead.id,
      customerName: selectedLead.customerName,
      customerPhone: selectedLead.phone,
      customerEmail: selectedLead.email || '',
      customerPan: selectedLead.pan || coApplicant.pan || '',
      coApplicant: coApplicant.name ? { ...coApplicant } : undefined,
      projectId: selectedUnit.projectId,
      projectName: selectedUnit.projectName,
      towerId: selectedUnit.towerId,
      towerName: selectedUnit.towerName,
      unitId: selectedUnit.id,
      unitNumber: selectedUnit.unitNumber,
      agreementValue: customAgreementValue,
      bookingDate: paymentDate,
      bookingAmount: bookingAmount,
      totalValue: customAgreementValue, // Use agreement value as total value
      paymentStatus: 'Partial',
      paymentMode: paymentMode,
      referenceNo: referenceNo || 'DIRECT-UPI',
      paymentDate: paymentDate,
      paymentPlanId: activePlan?.id || '',
      paymentPlanName: activePlan?.name || '',
      paymentSchedule: computedMilestones,
      kycChecklist,
      receivedAmount: bookingAmount,
      balanceAmount: Number((customAgreementValue - bookingAmount).toFixed(2)),
      status: 'Active'
    };

    // 1. Save Booking
    addRecord('bookings', newBooking);

    // 2. Update Unit Status to Booked
    updateRecord('units', selectedUnit.id, { status: 'Booked' });

    // 3. Update Lead Status and timeline
    const timelineLog = {
      id: `tim-b-${Date.now()}`,
      type: 'allocation',
      title: `Booking Confirmed: Unit ${selectedUnit.unitNumber}`,
      description: `Unit registered under Booking ID: ${bookingId}. Agreement Value: ₹${customAgreementValue.toFixed(2)} Lakhs. Paid Token: ₹${bookingAmount} Lakhs received via ${paymentMode} (Ref: ${referenceNo || 'N/A'}). Co-applicant: ${coApplicant.name || 'None'}.`,
      timestamp: new Date().toISOString(),
      user: state.currentUser?.name || 'Demo Executive'
    };

    updateRecord('enquiries', selectedLead.id, {
      status: 'Booked',
      timeline: [...(selectedLead.timeline || []), timelineLog]
    });

    // Save newly created booking for the printable letter screen
    setCreatedBooking(newBooking);
    showToast(`Booking ${bookingId} successfully finalized!`, 'success');
    setStep(5); // Go to Success Screen
  };

  const handlePrint = () => {
    window.print();
  };

  // --- RENDER SCREEN ---

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5">
        <div>
          <h1 className="text-2xl font-black text-gray-950 tracking-tight flex items-center gap-2">
            <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
              <FileText className="w-6 h-6" />
            </span>
            New Booking Wizard
          </h1>
          <p className="text-xs text-gray-500 mt-1 font-sans">
            Formalize inventory acquisitions, link CRM lead profiles, map co-applicants, and issue instant confirmation schedules.
          </p>
        </div>
        <div>
          <button
            onClick={() => onViewChange('bookings/all')}
            className="px-3 py-1.5 bg-gray-50 text-gray-700 text-xs font-bold rounded-lg border border-gray-200 hover:bg-gray-100"
          >
            Cancel &amp; Exit
          </button>
        </div>
      </div>

      {/* STEP PROGRESS INDICATOR */}
      {step <= 4 && (
        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
          <div className="flex items-center justify-between max-w-3xl mx-auto relative">
            {/* Background Line */}
            <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-gray-100 -z-0" />
            
            {/* Active Highlight Line */}
            <div 
              className="absolute left-6 top-1/2 -translate-y-1/2 h-0.5 bg-cyan-500 transition-all duration-300 -z-0" 
              style={{ width: `${((step - 1) / 3) * 100}%`, maxWidth: '100%' }}
            />

            {[
              { num: 1, label: 'Customer', icon: Users },
              { num: 2, label: 'Unit details', icon: Building2 },
              { num: 3, label: 'Payment Terms', icon: CreditCard },
              { num: 4, label: 'KYC Checklist', icon: CheckSquare }
            ].map(s => {
              const IconComp = s.icon;
              const isCompleted = step > s.num;
              const isActive = step === s.num;
              return (
                <div key={s.num} className="flex flex-col items-center relative z-10">
                  <div 
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200 ${
                      isCompleted 
                        ? 'bg-cyan-500 text-white shadow' 
                        : isActive 
                        ? 'bg-[#1e3a5f] text-white ring-4 ring-cyan-50' 
                        : 'bg-white text-gray-400 border-2 border-gray-200'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : <IconComp className="w-4 h-4" />}
                  </div>
                  <span className={`text-[10px] font-bold mt-1 ${isActive ? 'text-gray-900 font-black' : 'text-gray-400'}`}>
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* STEP CONTENTS */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden min-h-[400px]">
        {/* STEP 1: CUSTOMER & CO-APPLICANT */}
        {step === 1 && (
          <div className="p-6 space-y-6">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-gray-900">Step 1 — Customer Lead Registration</h2>
              <p className="text-xs text-gray-500">Pick an active lead client from CRM records and optionally set up a co-applicant profile.</p>
            </div>

            {/* Lead Search & Select */}
            <div className="space-y-3">
              <label className="block text-xs font-bold text-gray-700">Select Booking Client *</label>
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search lead by customer name or phone number..."
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 w-full text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              {/* Search Dropdown Suggestion Results */}
              {leadSearch && (
                <div className="border border-gray-100 rounded-lg shadow-md max-h-48 overflow-y-auto bg-white divide-y divide-gray-50">
                  {filteredLeads.length === 0 ? (
                    <p className="p-3 text-xs text-gray-400 italic">No matches found. Check active lead stage.</p>
                  ) : (
                    filteredLeads.map(lead => (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => handleLeadSelect(lead)}
                        className="w-full text-left p-2.5 hover:bg-cyan-50/50 flex items-center justify-between transition-colors"
                      >
                        <div>
                          <p className="text-xs font-bold text-gray-900">{lead.customerName}</p>
                          <p className="text-[10px] text-gray-500">{lead.phone} | {lead.email || 'No email'}</p>
                        </div>
                        <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[9px] font-bold rounded">
                          {lead.projectInterested || 'No Project Listed'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}

              {/* Chosen Lead Details Sheet */}
              {selectedLead ? (
                <div className="bg-cyan-50/20 border border-cyan-100 p-4 rounded-xl flex flex-col md:flex-row justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs text-cyan-700 font-extrabold uppercase tracking-wider font-mono">Linked Customer Profile</p>
                    <p className="text-base font-black text-gray-900">{selectedLead.customerName}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-1 pt-1 text-xs text-gray-600">
                      <p><strong>Mobile:</strong> {selectedLead.phone}</p>
                      <p><strong>Email:</strong> {selectedLead.email || 'N/A'}</p>
                      <p><strong>Lead Status:</strong> {selectedLead.status}</p>
                      <p><strong>Assigned To:</strong> {selectedLead.assignedTo || 'Unassigned'}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedLeadId('')}
                    className="self-start text-[11px] font-bold text-red-600 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-md transition-colors"
                  >
                    Change Lead
                  </button>
                </div>
              ) : (
                <div className="bg-yellow-50/40 border border-yellow-100 p-4 rounded-xl text-center">
                  <Info className="w-5 h-5 text-yellow-600 mx-auto mb-1" />
                  <p className="text-xs font-semibold text-yellow-800">No Lead Selected</p>
                  <p className="text-[10px] text-gray-500">Please type above to lookup and link an existing CRM customer.</p>
                </div>
              )}
            </div>

            {/* Co-applicant Form Card */}
            <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/30 space-y-4">
              <div className="flex items-center gap-2 border-b border-gray-100 pb-2">
                <Users className="w-4 h-4 text-[#1e3a5f]" />
                <h3 className="text-xs font-black text-[#1e3a5f] uppercase tracking-wider">Co-Applicant Details (Optional)</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase">Co-applicant Name</label>
                  <input
                    type="text"
                    value={coApplicant.name}
                    onChange={(e) => setCoApplicant({ ...coApplicant, name: e.target.value })}
                    placeholder="Enter full name"
                    className="w-full text-xs px-3 py-1.5 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase">Relation</label>
                  <input
                    type="text"
                    value={coApplicant.relation}
                    onChange={(e) => setCoApplicant({ ...coApplicant, relation: e.target.value })}
                    placeholder="e.g. Spouse, Son, Father"
                    className="w-full text-xs px-3 py-1.5 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase">PAN Card Number</label>
                  <input
                    type="text"
                    value={coApplicant.pan}
                    onChange={(e) => setCoApplicant({ ...coApplicant, pan: e.target.value.toUpperCase() })}
                    placeholder="e.g. ABCDE1234F"
                    maxLength={10}
                    className="w-full text-xs px-3 py-1.5 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-500 uppercase">Mobile Number</label>
                  <input
                    type="text"
                    value={coApplicant.mobile}
                    onChange={(e) => setCoApplicant({ ...coApplicant, mobile: e.target.value })}
                    placeholder="Co-applicant mobile"
                    className="w-full text-xs px-3 py-1.5 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: UNIT PICKER & COST SHEET */}
        {step === 2 && (
          <div className="p-6 space-y-6">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-gray-900">Step 2 — Inventory Allocations &amp; Final Costs</h2>
              <p className="text-xs text-gray-500">Pick an active available or held unit, pull the latest quotations, or compute base pricing instantly.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Dropdown pickers */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Project</label>
                  <select
                    value={selectedProjectId}
                    onChange={(e) => {
                      setSelectedProjectId(e.target.value);
                      setSelectedTowerId('');
                      setSelectedUnitId('');
                    }}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                  >
                    <option value="">-- Choose Project --</option>
                    {availableProjects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Tower / Wing</label>
                  <select
                    value={selectedTowerId}
                    onChange={(e) => {
                      setSelectedTowerId(e.target.value);
                      setSelectedUnitId('');
                    }}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none disabled:bg-gray-50 disabled:text-gray-400"
                    disabled={!selectedProjectId}
                  >
                    <option value="">-- Choose Tower --</option>
                    {availableTowers.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Unit Number *</label>
                  <select
                    value={selectedUnitId}
                    onChange={(e) => {
                      setSelectedUnitId(e.target.value);
                      setSelectedQuotationId('');
                    }}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none disabled:bg-gray-50"
                    disabled={!selectedTowerId}
                  >
                    <option value="">-- Choose Available Unit --</option>
                    {availableUnits.map(u => (
                      <option key={u.id} value={u.id}>{u.unitNumber} ({u.type} - {u.status})</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quotations Pull Section */}
              <div className="md:col-span-2 space-y-4 border-l border-gray-100 pl-0 md:pl-6">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-2">Pull Existing Quotations (Suggested)</label>
                  {leadQuotations.length === 0 ? (
                    <div className="p-3 bg-gray-50 rounded-lg border border-gray-100 text-[11px] text-gray-400 italic">
                      No matching registered quotation sheets found for this Lead. Pricing will fallback to the Unit Base Price.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10px] text-cyan-600 font-bold">Select a Quotation to pre-fill the cost sheet:</p>
                      <div className="grid grid-cols-1 gap-2">
                        {leadQuotations.map(quote => (
                          <label
                            key={quote.id}
                            className={`flex items-center justify-between p-2 border rounded-lg cursor-pointer text-xs transition-colors ${
                              selectedQuotationId === quote.id 
                                ? 'bg-cyan-50 border-cyan-300' 
                                : 'hover:bg-gray-50 border-gray-200'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <input
                                type="radio"
                                name="quotation_selector"
                                checked={selectedQuotationId === quote.id}
                                onChange={() => setSelectedQuotationId(quote.id)}
                                className="text-cyan-600 focus:ring-cyan-500"
                              />
                              <div>
                                <span className="font-extrabold text-gray-900">Quotation v{quote.version}</span>
                                <span className="text-[10px] text-gray-400 font-mono ml-2">({quote.createdOn})</span>
                                <p className="text-[10px] text-gray-500">Unit {quote.unitNumber} | {quote.projectName}</p>
                              </div>
                            </div>
                            <span className="font-black text-cyan-700">₹{quote.grandTotal} Lakhs</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Agreement Value Summary Card */}
                {selectedUnit && (
                  <div className="border border-gray-100 rounded-xl p-4 bg-gray-50/50 space-y-3">
                    <div className="flex justify-between items-center">
                      <p className="text-xs font-bold text-gray-800">Unit Summary Details</p>
                      <span className="text-[10px] bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded">
                        {selectedUnit.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-gray-600 font-mono">
                      <p><strong>Flat:</strong> {selectedUnit.unitNumber}</p>
                      <p><strong>Type:</strong> {selectedUnit.type}</p>
                      <p><strong>Floor:</strong> {selectedUnit.floor}</p>
                      <p><strong>Carpet:</strong> {selectedUnit.carpetArea || 'N/A'} sqft</p>
                    </div>

                    <div className="border-t border-gray-100 pt-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-gray-900 flex items-center gap-1">
                          Booking Agreement Value (₹ Lakhs) *
                          <span className="text-[10px] text-gray-400 font-normal">(Editable)</span>
                        </label>
                        <input
                          type="number"
                          value={customAgreementValue}
                          onChange={(e) => setCustomAgreementValue(parseFloat(e.target.value) || 0)}
                          className="w-28 text-right text-xs font-bold px-2 py-1 border border-gray-200 rounded focus:outline-none"
                        />
                      </div>
                      <p className="text-[10px] text-gray-400 italic">
                        By default, this maps the base unit price of **₹{selectedUnit.basePrice} Lakhs** or pulling calculations from your linked client quotation sheet.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: PAYMENT TERMS & SCHEDULE GENERATOR */}
        {step === 3 && (
          <div className="p-6 space-y-6">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-gray-900">Step 3 — Token Booking Payment &amp; Schedule</h2>
              <p className="text-xs text-gray-500">Record initial transaction values and assign a Payment Plan structure to generate milestone goals.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Payment Details Form */}
              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Booking Amount Received * (₹ Lakhs)</label>
                  <input
                    type="number"
                    value={bookingAmount}
                    onChange={(e) => setBookingAmount(parseFloat(e.target.value) || 0)}
                    placeholder="Enter received token booking amount"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500 font-bold text-gray-950"
                  />
                  <p className="text-[10px] text-gray-400">Specify the amount collected physically or digitally to bind the contract.</p>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Payment Mode *</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                  >
                    <option value="NEFT">NEFT / Bank Transfer</option>
                    <option value="Cheque">Cheque Payment</option>
                    <option value="UPI">UPI Digital Payment</option>
                    <option value="Card">Credit/Debit Card</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-bold text-gray-700">Reference / Cheque Number</label>
                  <input
                    type="text"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    placeholder="UTR No / Cheque Leaf ID"
                    className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700">Receipt Date</label>
                    <input
                      type="date"
                      value={paymentDate}
                      onChange={(e) => setPaymentDate(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-cyan-500 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-bold text-gray-700">Payment Plan (Master)</label>
                    <select
                      value={selectedPlanId}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                      className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none"
                    >
                      {paymentPlans.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Milestone schedule generator */}
              <div className="lg:col-span-2 space-y-4 border-l border-gray-100 pl-0 lg:pl-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="text-xs font-bold text-gray-800">Generated Payment Schedule</h3>
                    <p className="text-[10px] text-gray-400">Milestones generated dynamically against your Agreement value of **₹{customAgreementValue} Lakhs**.</p>
                  </div>
                  <span className="text-[10px] bg-cyan-50 text-cyan-700 font-mono font-bold px-2 py-0.5 rounded">
                    Plan: {activePlan?.name || 'Standard'}
                  </span>
                </div>

                <div className="overflow-x-auto border border-gray-100 rounded-lg">
                  <table className="w-full text-left text-xs divide-y divide-gray-100">
                    <thead className="bg-gray-50 font-bold text-gray-700 text-[10px] uppercase font-mono">
                      <tr>
                        <th className="p-3">Milestone Goal Name</th>
                        <th className="p-3 text-center">% Rate</th>
                        <th className="p-3 text-right">Amount (₹L)</th>
                        <th className="p-3">Due Date (Adjustable)</th>
                        <th className="p-3 text-right">Received</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 bg-white">
                      {computedMilestones.map((ms, index) => (
                        <tr key={ms.id} className="hover:bg-gray-50/50">
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 bg-gray-100 text-gray-600 rounded-full flex items-center justify-center text-[10px] font-mono">
                                {index + 1}
                              </span>
                              <span className="font-medium text-gray-900">{ms.name}</span>
                            </div>
                          </td>
                          <td className="p-3 text-center font-bold text-cyan-600 font-mono">{ms.percent}%</td>
                          <td className="p-3 text-right font-bold text-[#1e3a5f] font-mono">₹{ms.amount}L</td>
                          <td className="p-3">
                            <input
                              type="date"
                              value={ms.dueDate}
                              onChange={(e) => {
                                setMilestoneDueDates({
                                  ...milestoneDueDates,
                                  [ms.id]: e.target.value
                                });
                              }}
                              className="px-2 py-0.5 border border-gray-200 rounded font-mono text-[11px] focus:outline-none focus:ring-1 focus:ring-cyan-500 bg-white"
                            />
                          </td>
                          <td className="p-3 text-right font-bold text-emerald-600 font-mono">
                            ₹{ms.received}L
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-cyan-50/30 border border-cyan-100/50 rounded-lg p-3 flex justify-between items-center text-xs">
                  <p className="text-gray-600">
                    Token Booking coverage: <strong className="text-cyan-700">₹{bookingAmount} Lakhs</strong> recorded of <strong className="text-cyan-700">₹{computedMilestones[0]?.amount || 0} Lakhs</strong> Booking Milestones.
                  </p>
                  <p className="font-bold text-cyan-900">
                    Remaining unpaid balance: ₹{(customAgreementValue - bookingAmount).toFixed(2)} Lakhs
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: KYC CHECKLIST */}
        {step === 4 && (
          <div className="p-6 space-y-6">
            <div className="border-b border-gray-100 pb-3">
              <h2 className="text-base font-bold text-gray-900">Step 4 — KYC Document Verification</h2>
              <p className="text-xs text-gray-500">Track and toggle mandatory verification documents submitted by the client for booking authorization.</p>
            </div>

            <div className="max-w-2xl mx-auto space-y-4">
              <div className="p-4 bg-gray-50/50 border border-gray-100 rounded-xl space-y-3">
                <p className="text-xs font-bold text-gray-700">KYC Checklist Checklist (Pulling Document Types)</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(state.masters_documentType || []).map((doc) => (
                    <label
                      key={doc.id}
                      className={`flex items-center gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${
                        kycReceived[doc.id] 
                          ? 'bg-cyan-50/30 border-cyan-200 text-cyan-900 font-semibold' 
                          : 'bg-white border-gray-200 text-gray-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={!!kycReceived[doc.id]}
                        onChange={(e) => {
                          setKycReceived({
                            ...kycReceived,
                            [doc.id]: e.target.checked
                          });
                        }}
                        className="rounded text-cyan-600 focus:ring-cyan-500 h-4 w-4"
                      />
                      <div className="flex-1">
                        <p className="text-xs">{doc.name}</p>
                        <p className="text-[9px] text-gray-400 font-mono">Status: {kycReceived[doc.id] ? 'Received' : 'Pending'}</p>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Review summary box */}
              <div className="border border-[#1e3a5f]/20 bg-[#1e3a5f]/5 p-5 rounded-2xl space-y-3 text-xs">
                <h4 className="font-extrabold text-[#1e3a5f] uppercase tracking-wider font-sans">Final Verification Summary</h4>
                <div className="grid grid-cols-2 gap-y-2 gap-x-6">
                  <p><span className="text-gray-500">Booking Lead Customer:</span> <strong className="text-gray-900">{selectedLead?.customerName}</strong></p>
                  <p><span className="text-gray-500">Co-applicant:</span> <strong className="text-gray-900">{coApplicant.name || 'None Declared'}</strong></p>
                  <p><span className="text-gray-500">Allotted Unit:</span> <strong className="text-gray-900">Flat {selectedUnit?.unitNumber} ({selectedUnit?.projectName})</strong></p>
                  <p><span className="text-gray-500">Booking Amount (Token):</span> <strong className="text-cyan-700">₹{bookingAmount} Lakhs ({paymentMode})</strong></p>
                  <p><span className="text-gray-500">Agreement Grand Total:</span> <strong className="text-emerald-700">₹{customAgreementValue} Lakhs</strong></p>
                  <p><span className="text-gray-500">KYC Status:</span> <strong className="text-gray-900">{Object.values(kycReceived).filter(Boolean).length} of {state.masters_documentType?.length} Submitted</strong></p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: SUCCESS & PRINTABLE BOOKING LETTER */}
        {step === 5 && createdBooking && (
          <div className="p-6 space-y-6">
            <div className="text-center space-y-3 max-w-xl mx-auto py-4">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-xl font-black text-gray-950 tracking-tight">Booking Successfully Finalized!</h2>
              <p className="text-xs text-gray-500">
                Unit **{createdBooking.unitNumber}** has been successfully transitioned to <span className="px-1.5 py-0.5 bg-rose-50 text-rose-600 rounded font-bold">Booked</span> and lead stage promoted. Below is the official Printable Booking Confirmation Letter.
              </p>
            </div>

            {/* Print Confirmation Document Wrapper */}
            <div className="max-w-3xl mx-auto border border-gray-200 bg-white shadow-lg p-8 rounded-xl font-sans text-gray-900 space-y-8" id="printable-booking-letter">
              {/* Letter Header */}
              <div className="flex justify-between items-start border-b border-gray-100 pb-6">
                <div>
                  <h3 className="text-lg font-black text-gray-950 tracking-tight">ESTATEPRO CRM LTD</h3>
                  <p className="text-[10px] text-gray-500">Head Office: 504 Apex Business Hub, BKC, Mumbai</p>
                  <p className="text-[10px] text-gray-500">RERA Registration: PRJ-MUM-2026-98745</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-gray-950 uppercase">Booking Confirmation Letter</p>
                  <p className="text-xs font-mono text-cyan-600 font-bold mt-1">ID: {createdBooking.id}</p>
                  <p className="text-[10px] text-gray-400">Date: {createdBooking.bookingDate}</p>
                </div>
              </div>

              {/* Salutations and Greeting */}
              <div className="space-y-2 text-xs">
                <p>To,</p>
                <p className="font-extrabold text-base text-gray-900">{createdBooking.customerName}</p>
                {createdBooking.coApplicant?.name && (
                  <p className="text-gray-500">And Co-applicant: <strong>{createdBooking.coApplicant.name}</strong> ({createdBooking.coApplicant.relation})</p>
                )}
                <p className="text-gray-500 pt-2 leading-relaxed">
                  We are extremely delighted to confirm the provisional booking allotment of your residential dream dwelling in our prestigious real estate project **{createdBooking.projectName}**. Thank you for partnering with EstatePro CRM.
                </p>
              </div>

              {/* Unit Specifications Table */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold uppercase text-gray-400 tracking-wider font-mono">1. Allotment Specifications</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-gray-50 p-3 rounded-lg border border-gray-100 text-xs">
                  <div>
                    <p className="text-[10px] text-gray-400">Project Allotted</p>
                    <p className="font-bold">{createdBooking.projectName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400">Tower / Wing</p>
                    <p className="font-bold">{createdBooking.towerName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400">Flat Number</p>
                    <p className="font-black text-cyan-700">{createdBooking.unitNumber}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400">Agreement Value</p>
                    <p className="font-extrabold text-[#1e3a5f]">₹{createdBooking.agreementValue} Lakhs</p>
                  </div>
                </div>
              </div>

              {/* Payment Receipt Specifications */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold uppercase text-gray-400 tracking-wider font-mono">2. Token Payment Receipt details</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-gray-100 p-3 rounded-lg text-xs font-mono">
                  <div>
                    <p className="text-[10px] text-gray-400">Amount Received</p>
                    <p className="font-bold text-emerald-600">₹{createdBooking.bookingAmount} Lakhs</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400">Transaction Mode</p>
                    <p className="font-bold">{createdBooking.paymentMode}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-400">Ref / Check Number</p>
                    <p className="font-bold">{createdBooking.referenceNo}</p>
                  </div>
                </div>
              </div>

              {/* Payment milestones breakdown */}
              <div className="space-y-2">
                <h4 className="text-[10px] font-bold uppercase text-gray-400 tracking-wider font-mono">3. Allotted Payment Schedule</h4>
                <div className="overflow-x-auto border border-gray-100 rounded-lg">
                  <table className="w-full text-left text-xs divide-y divide-gray-100 font-mono">
                    <thead className="bg-gray-50 text-gray-500 text-[9px] uppercase">
                      <tr>
                        <th className="p-2">Milestone Stage</th>
                        <th className="p-2 text-center">% Due</th>
                        <th className="p-2 text-right">Amount (₹L)</th>
                        <th className="p-2">Due Date</th>
                        <th className="p-2 text-right">Received</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 text-[11px]">
                      {createdBooking.paymentSchedule.map((milestone) => (
                        <tr key={milestone.id}>
                          <td className="p-2 font-sans font-medium">{milestone.name}</td>
                          <td className="p-2 text-center">{milestone.percent}%</td>
                          <td className="p-2 text-right">₹{milestone.amount}L</td>
                          <td className="p-2">{milestone.dueDate}</td>
                          <td className="p-2 text-right text-emerald-600">₹{milestone.received}L</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* KYC and Signatures */}
              <div className="flex flex-col md:flex-row justify-between items-end gap-12 pt-6 border-t border-gray-100 text-xs">
                <div>
                  <p className="text-[10px] text-gray-400 font-mono uppercase tracking-wider">Submitted Documents Verification</p>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1 font-mono text-[10px] text-gray-600">
                    {createdBooking.kycChecklist.map(doc => (
                      <p key={doc.docTypeId}>
                        {doc.received ? '✓' : '✗'} {doc.docTypeName}
                      </p>
                    ))}
                  </div>
                </div>
                <div className="text-center min-w-[150px] border-t border-gray-200 pt-3">
                  <p className="font-bold text-gray-800">Authorized Signatory</p>
                  <p className="text-[10px] text-gray-400 mt-1">EstatePro Sales Division</p>
                </div>
              </div>
            </div>

            {/* Wizard Actions Footer */}
            <div className="flex justify-center gap-3 pt-4">
              <button
                onClick={handlePrint}
                className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-lg hover:bg-black shadow flex items-center gap-2"
              >
                <Printer className="w-4 h-4" /> Print Confirmation Letter
              </button>
              <button
                onClick={() => onViewChange('bookings/all')}
                className="px-4 py-2 bg-cyan-600 text-white text-xs font-bold rounded-lg hover:bg-cyan-700 shadow"
              >
                View All Bookings
              </button>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER BUTTONS FOR STEP-BY-STEP */}
      {step <= 4 && (
        <div className="flex justify-between items-center bg-gray-50 p-4 rounded-xl border border-gray-100">
          <button
            type="button"
            onClick={handlePrev}
            className="px-4 py-2 bg-white border border-gray-200 text-gray-700 text-xs font-bold rounded-lg hover:bg-gray-50 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={step === 1}
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          
          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 bg-cyan-600 text-white text-xs font-bold rounded-lg hover:bg-cyan-700 shadow flex items-center gap-1.5"
            >
              Next Step <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleConfirmBooking}
              className="px-5 py-2 bg-emerald-600 text-white text-xs font-black rounded-lg hover:bg-emerald-700 shadow flex items-center gap-1.5"
            >
              Confirm &amp; Issue Booking <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
