/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import { Enquiry, Unit, Quotation, QuotationLineItem } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Home,
  FileText,
  Calculator,
  Percent,
  Printer,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Building2,
  Clock,
  Compass,
  Download,
  Info,
  DollarSign
} from 'lucide-react';

interface QuotationWizardProps {
  preSelectedUnitId?: string;
  onBackToGrid?: () => void;
}

// Robust Indian numbering system Number-to-Words converter (Lakhs, Crores)
function numberToWords(num: number): string {
  if (num === 0) return 'Zero';
  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  
  function g(n: number): string {
    if (n < 20) return a[n];
    const digit = n % 10;
    return b[Math.floor(n / 10)] + (digit ? ' ' + a[digit] : '');
  }
  
  function h(n: number): string {
    if (n >= 100) {
      return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + g(n % 100) : '');
    }
    return g(n);
  }
  
  let str = '';
  let temp = num;
  
  const crore = Math.floor(temp / 10000000);
  temp %= 10000000;
  if (crore > 0) {
    str += h(crore) + ' Crore ';
  }
  
  const lakh = Math.floor(temp / 100000);
  temp %= 100000;
  if (lakh > 0) {
    str += h(lakh) + ' Lakh ';
  }
  
  const thousand = Math.floor(temp / 1000);
  temp %= 1000;
  if (thousand > 0) {
    str += h(thousand) + ' Thousand ';
  }
  
  const remaining = Math.floor(temp);
  if (remaining > 0) {
    str += h(remaining) + ' ';
  }
  
  return str.trim() + ' Rupees Only';
}

export const QuotationWizardView: React.FC<QuotationWizardProps> = ({ preSelectedUnitId, onBackToGrid }) => {
  const { state, addRecord, updateRecord, showToast } = useCRM();

  // Wizard current active step (1 to 5)
  // Step 1: Pick Lead | Step 2: Pick Unit | Step 3: Cost Sheet Setup | Step 4: Payment Milestones | Step 5: Save/Print Preview
  const [step, setStep] = useState(1);

  // --- SELECTION STATES ---
  const [selectedLeadId, setSelectedLeadId] = useState('');
  const [selectedUnitId, setSelectedUnitId] = useState(preSelectedUnitId || '');

  // Search parameters for filters
  const [leadSearch, setLeadSearch] = useState('');
  const [unitProjFilter, setUnitProjFilter] = useState('');
  const [unitSearch, setUnitSearch] = useState('');

  // Selected lead and unit models
  const activeLead = useMemo(() => {
    return state.enquiries.find(e => e.id === selectedLeadId);
  }, [state.enquiries, selectedLeadId]);

  const activeUnit = useMemo(() => {
    return state.units.find(u => u.id === selectedUnitId);
  }, [state.units, selectedUnitId]);

  // If a unit is preselected, set default project filter and lead if possible
  useEffect(() => {
    if (preSelectedUnitId) {
      const u = state.units.find(item => item.id === preSelectedUnitId);
      if (u) {
        setSelectedUnitId(preSelectedUnitId);
        setUnitProjFilter(u.projectId);
        setStep(2); // Jump directly to Lead pick or Cost sheet
      }
    }
  }, [preSelectedUnitId, state.units]);

  // --- STEP 3: COST CALCULATION STATES ---
  const [baseRate, setBaseRate] = useState(0);
  const [floorRise, setFloorRise] = useState(0);
  const [plcCharge, setPlcCharge] = useState(0);
  const [parkingCharge, setParkingCharge] = useState(0);
  const [parkingIncluded, setParkingIncluded] = useState(false);

  // Sync pricing fields from chosen unit
  useEffect(() => {
    if (activeUnit) {
      setBaseRate(activeUnit.baseRate);
      setFloorRise(activeUnit.floorRiseCharge || 0);
      setPlcCharge(activeUnit.plcCharge || 0);
      setParkingIncluded(activeUnit.parkingIncluded || false);
      setParkingCharge(activeUnit.parkingCharge || 250000);
    }
  }, [activeUnit]);

  // Editable tax rates
  const [gstPercent, setGstPercent] = useState(5); // Default 5%
  const [stampPercent, setStampPercent] = useState(6); // Default 6%
  const [registrationCharge, setRegistrationCharge] = useState(30000); // Fixed 30K editable

  // Editable other line items (society infrastructure charges)
  const [otherCharges, setOtherCharges] = useState<QuotationLineItem[]>([
    { id: 'l1', name: 'Legal Drafting & Documentation', amount: 15000 },
    { id: 'l2', name: 'Society Handover Maintenance (1 Yr)', amount: 25000 },
    { id: 'l3', name: 'Electricity & Water Infrastructure Meters', amount: 60000 }
  ]);
  const [newChargeName, setNewChargeName] = useState('');
  const [newChargeAmount, setNewChargeAmount] = useState('');

  // Discount
  const [discountType, setDiscountType] = useState<'percent' | 'amount'>('percent');
  const [discountValue, setDiscountValue] = useState(0);
  const [approvedBy, setApprovedBy] = useState('');

  // --- CALCULATION FORMULAS ---
  const agreementValue = useMemo(() => {
    if (!activeUnit) return 0;
    return activeUnit.carpetArea * baseRate;
  }, [activeUnit, baseRate]);

  const discountAmount = useMemo(() => {
    if (discountType === 'percent') {
      return Math.round(agreementValue * (discountValue / 100));
    }
    return discountValue;
  }, [agreementValue, discountType, discountValue]);

  // Discount guard checks: More than 2% of Agreement Value requires approval note
  const isApprovalRequired = useMemo(() => {
    if (agreementValue === 0) return false;
    const pct = (discountAmount / agreementValue) * 100;
    return pct > 2;
  }, [agreementValue, discountAmount]);

  const subTotalBeforeTax = useMemo(() => {
    const pCost = parkingIncluded ? 0 : parkingCharge;
    const itemsSum = otherCharges.reduce((acc, curr) => acc + curr.amount, 0);
    return agreementValue + floorRise + plcCharge + pCost + itemsSum - discountAmount;
  }, [agreementValue, floorRise, plcCharge, parkingIncluded, parkingCharge, otherCharges, discountAmount]);

  const gstAmount = useMemo(() => {
    return Math.round(subTotalBeforeTax * (gstPercent / 100));
  }, [subTotalBeforeTax, gstPercent]);

  const stampDutyAmount = useMemo(() => {
    return Math.round(subTotalBeforeTax * (stampPercent / 100));
  }, [subTotalBeforeTax, stampPercent]);

  const grandTotal = useMemo(() => {
    return subTotalBeforeTax + gstAmount + stampDutyAmount + Number(registrationCharge);
  }, [subTotalBeforeTax, gstAmount, stampDutyAmount, registrationCharge]);


  // --- STEP 4: PAYMENT PLANS & MILESTONES ---
  const paymentPlans = useMemo(() => state.masters_paymentPlan || [], [state.masters_paymentPlan]);
  const [selectedPlanId, setSelectedPlanId] = useState('');

  const activePlan = useMemo(() => {
    return paymentPlans.find(p => p.id === selectedPlanId) || paymentPlans[0];
  }, [paymentPlans, selectedPlanId]);

  // Automatically initialize plan
  useEffect(() => {
    if (paymentPlans.length > 0 && !selectedPlanId) {
      setSelectedPlanId(paymentPlans[0].id);
    }
  }, [paymentPlans, selectedPlanId]);

  // Generate milestone structures dynamically based on plan selection
  const computedInstallments = useMemo(() => {
    if (!activePlan) return [];
    
    // Milestones schemas depending on name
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
      // Default time/custom link structure
      schema = [
        { milestone: 'On Token Booking Confirmation', percent: 10 },
        { milestone: 'Within 90 Days Agreement', percent: 40 },
        { milestone: 'On Structural Shell Completion', percent: 40 },
        { milestone: 'On Handover Possession', percent: 10 }
      ];
    }

    return schema.map(item => ({
      milestone: item.milestone,
      percent: item.percent,
      amount: Math.round((grandTotal * item.percent) / 100)
    }));
  }, [activePlan, grandTotal]);


  // --- DESK OPERATIONS ---
  const handleAddOtherCharge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChargeName.trim() || !newChargeAmount) return;
    const amountVal = Number(newChargeAmount);
    if (isNaN(amountVal) || amountVal < 0) return;

    setOtherCharges([
      ...otherCharges,
      { id: `custom-${Date.now()}`, name: newChargeName, amount: amountVal }
    ]);
    setNewChargeName('');
    setNewChargeAmount('');
  };

  const handleRemoveOtherCharge = (id: string) => {
    setOtherCharges(otherCharges.filter(item => item.id !== id));
  };

  // Final Action: SAVE & LOG
  const [savedQuotationId, setSavedQuotationId] = useState<string | null>(null);

  const handleSaveQuotation = () => {
    if (!activeLead || !activeUnit) {
      showToast('Lead or Unit context is missing', 'error');
      return;
    }

    if (isApprovalRequired && !approvedBy.trim()) {
      showToast('Discounts greater than 2% require Management Approver notes!', 'error');
      return;
    }

    // Determine quotation index/version count for this lead
    const leadQuotes = (state.quotations || []).filter(q => q.enquiryId === activeLead.id);
    const nextVersion = leadQuotes.length + 1;

    const quoteId = `quo-${Math.random().toString(36).substring(2, 9)}`;
    
    const quotationObj: Quotation = {
      id: quoteId,
      version: nextVersion,
      enquiryId: activeLead.id,
      enquiryName: activeLead.customerName,
      unitId: activeUnit.id,
      unitNumber: activeUnit.unitNumber,
      projectName: activeUnit.projectName,
      towerName: activeUnit.towerName,
      carpetArea: activeUnit.carpetArea,
      baseRate,
      agreementValue,
      floorRiseCharge: floorRise,
      plcCharge,
      parkingCharge: parkingIncluded ? 0 : parkingCharge,
      otherCharges,
      discountType,
      discountValue,
      discountAmount,
      approvedBy: isApprovalRequired ? approvedBy : undefined,
      gstPercent,
      gstAmount,
      stampDutyPercent: stampPercent,
      stampDutyAmount,
      registrationCharge,
      grandTotal,
      paymentPlanId: selectedPlanId,
      paymentPlanName: activePlan?.name || 'Standard CLP Plan',
      installments: computedInstallments,
      createdOn: new Date().toISOString().split('T')[0],
      createdBy: state.currentUser?.name || 'Demo Executive'
    };

    // 1. Save quotation record in global state
    addRecord('quotations', quotationObj);

    // 2. Append timeline event to lead profile
    const timelineLog = {
      id: `tim-q-${Date.now()}`,
      type: 'quotation',
      title: `Generated Quotation Sheet Q${nextVersion}`,
      description: `Quotation calculated with Carpet Area ${activeUnit.carpetArea} sqft, Unit No ${activeUnit.unitNumber}. Agreement Value: ₹${(agreementValue/100000).toFixed(2)}L, Grand Total Cost: ₹${(grandTotal/100000).toFixed(2)}L. Status: Saved.`,
      timestamp: new Date().toISOString(),
      user: state.currentUser?.name || 'Demo Executive'
    };

    updateRecord('enquiries', activeLead.id, {
      timeline: [...(activeLead.timeline || []), timelineLog]
    });

    setSavedQuotationId(quoteId);
    showToast(`Successfully registered cost sheet Q${nextVersion} for ${activeLead.customerName}!`, 'success');
    setStep(5); // Advance to preview step
  };


  // --- FILTERED PIPELINE RECORDS ---
  const filteredLeadsList = useMemo(() => {
    return state.enquiries.filter(e => {
      if (leadSearch) {
        return (
          e.customerName.toLowerCase().includes(leadSearch.toLowerCase()) ||
          e.id.toLowerCase().includes(leadSearch.toLowerCase()) ||
          e.phone.includes(leadSearch)
        );
      }
      return true;
    });
  }, [state.enquiries, leadSearch]);

  const filteredUnitsList = useMemo(() => {
    return state.units.filter(u => {
      // Show available or held units primarily for quoting
      if (u.status !== 'Available' && u.status !== 'Hold') return false;
      if (unitProjFilter && u.projectId !== unitProjFilter) return false;
      if (unitSearch) {
        return u.unitNumber.toLowerCase().includes(unitSearch.toLowerCase()) || u.towerName.toLowerCase().includes(unitSearch.toLowerCase());
      }
      return true;
    });
  }, [state.units, unitProjFilter, unitSearch]);


  // ==========================================
  // VIEW RENDERER
  // ==========================================

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      
      {/* HEADER PROGRESS WIZARD INDICATOR */}
      <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs no-print">
        <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
          <div>
            <h3 className="text-base font-black text-gray-900 uppercase tracking-tight flex items-center gap-1.5">
              <Calculator className="w-5 h-5 text-cyan-600" />
              <span>Quotation & Cost Sheet Generator</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">Wizard calculates itemized taxations, markups, discounts, and payment milestone plan distributions.</p>
          </div>
          {onBackToGrid && (
            <button
              onClick={onBackToGrid}
              className="px-3 py-1.5 text-gray-600 hover:bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold"
            >
              Return to Grid
            </button>
          )}
        </div>

        {/* Staggered progress steps */}
        {step < 5 && (
          <div className="grid grid-cols-4 gap-2 pt-6 select-none max-w-2xl text-[10px] font-black uppercase text-center">
            <div className={`py-2 rounded-lg border transition-all ${step >= 1 ? 'bg-cyan-50 border-cyan-200 text-cyan-700' : 'bg-gray-50 border-gray-100 text-gray-400'}`}>
              1. Lead pick
            </div>
            <div className={`py-2 rounded-lg border transition-all ${step >= 2 ? 'bg-cyan-50 border-cyan-200 text-cyan-700' : 'bg-gray-50 border-gray-100 text-gray-400'}`}>
              2. Unit Selection
            </div>
            <div className={`py-2 rounded-lg border transition-all ${step >= 3 ? 'bg-cyan-50 border-cyan-200 text-cyan-700' : 'bg-gray-50 border-gray-100 text-gray-400'}`}>
              3. Cost Breakdown
            </div>
            <div className={`py-2 rounded-lg border transition-all ${step >= 4 ? 'bg-cyan-50 border-cyan-200 text-cyan-700' : 'bg-gray-50 border-gray-100 text-gray-400'}`}>
              4. Installments CLP
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COMPONENT MAIN WIZARD BODY */}
        <div className="lg:col-span-2 space-y-6">

          {/* STEP 1: SELECT LEAD */}
          {step === 1 && (
            <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs space-y-5 animate-in fade-in duration-200">
              <div className="space-y-1 pb-3 border-b border-gray-100">
                <h4 className="font-black text-slate-900 text-sm uppercase">Step 1: Associate Customer Lead</h4>
                <p className="text-xs text-gray-400">Search and map the quotation worksheet to an active prospect in the CRM.</p>
              </div>

              {/* Lead search input */}
              <div className="relative">
                <Users className="w-4 h-4 text-gray-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl font-semibold text-xs focus:bg-white"
                  placeholder="Type client name, lead ID, or mobile number..."
                />
              </div>

              {/* Scrolled list of Enquiries */}
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {filteredLeadsList.length === 0 ? (
                  <div className="text-center p-8 text-gray-400">No matching leads found. Register one in Pipeline tab.</div>
                ) : (
                  filteredLeadsList.map((lead) => {
                    const isSelected = selectedLeadId === lead.id;
                    return (
                      <div
                        key={lead.id}
                        onClick={() => setSelectedLeadId(lead.id)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all flex justify-between items-center ${
                          isSelected 
                            ? 'bg-cyan-50 border-cyan-300 shadow-3xs' 
                            : 'bg-white border-gray-150 hover:bg-gray-50'
                        }`}
                      >
                        <div className="space-y-1">
                          <span className="font-mono text-[9px] bg-slate-100 px-1.5 py-0.5 rounded text-gray-500 font-bold">{lead.id}</span>
                          <h5 className="font-extrabold text-slate-950 text-xs mt-1">{lead.customerName}</h5>
                          <div className="flex gap-4 text-[10px] text-gray-400 font-semibold pt-1">
                            <span>📞 {lead.phone}</span>
                            <span>Interest: <strong className="text-cyan-700">{lead.projectInterested}</strong></span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-50 border border-cyan-100 text-cyan-700">
                            {lead.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-between items-center pt-2">
                <span className="text-[10px] text-gray-400 font-bold">
                  {selectedLeadId ? '🟢 Lead Associated successfully' : '🔴 Please pick a lead to proceed'}
                </span>
                <button
                  disabled={!selectedLeadId}
                  onClick={() => setStep(2)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-white font-black uppercase tracking-wider text-[10px] rounded-lg transition-all flex items-center gap-1"
                >
                  <span>Select Unit</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 2: SELECT UNIT */}
          {step === 2 && (
            <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs space-y-5 animate-in fade-in duration-200">
              <div className="space-y-1 pb-3 border-b border-gray-100 flex justify-between items-start">
                <div>
                  <h4 className="font-black text-slate-900 text-sm uppercase">Step 2: Map Inventory Unit</h4>
                  <p className="text-xs text-gray-400">Pick an active flat from the available project towers index.</p>
                </div>
                {activeLead && (
                  <div className="text-right text-[10px] bg-gray-50 p-2 border rounded-xl">
                    <span>MAPPED LEAD: </span> <br/>
                    <strong className="text-slate-950">{activeLead.customerName}</strong>
                  </div>
                )}
              </div>

              {/* Project & Unit search bar */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-400 uppercase">Project filter</label>
                  <select
                    value={unitProjFilter}
                    onChange={(e) => setUnitProjFilter(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-bold"
                  >
                    <option value="">All Projects</option>
                    {state.projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-gray-400 uppercase">Search Flat No / Wing</label>
                  <input
                    type="text"
                    value={unitSearch}
                    onChange={(e) => setUnitSearch(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. A-102 or Tower Beta"
                  />
                </div>
              </div>

              {/* Units List */}
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {filteredUnitsList.length === 0 ? (
                  <div className="text-center p-8 text-gray-400">No available or held units found. Generate them in Inventory.</div>
                ) : (
                  filteredUnitsList.map((unit) => {
                    const isSelected = selectedUnitId === unit.id;
                    return (
                      <div
                        key={unit.id}
                        onClick={() => setSelectedUnitId(unit.id)}
                        className={`p-4 rounded-xl border cursor-pointer transition-all flex justify-between items-center ${
                          isSelected 
                            ? 'bg-cyan-50 border-cyan-300 shadow-3xs' 
                            : 'bg-white border-gray-150 hover:bg-gray-50'
                        }`}
                      >
                        <div className="space-y-1">
                          <h5 className="font-extrabold text-slate-950 text-xs">Unit {unit.unitNumber} &rarr; {unit.towerName}</h5>
                          <p className="text-[10px] text-gray-400 font-bold uppercase">{unit.projectName}</p>
                          <div className="flex gap-4 text-[10px] text-gray-400 font-semibold pt-1">
                            <span>📐 {unit.carpetArea} sqft</span>
                            <span>Facing: <strong className="text-gray-700">{unit.facing || 'East'}</strong></span>
                            <span>Rate: <strong className="text-cyan-700">₹{unit.baseRate}/sqft</strong></span>
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-black font-mono text-[#1e3a5f]">₹{unit.basePrice} L+</span>
                          <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mt-1">EST. BASICS</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <button
                  onClick={() => setStep(1)}
                  className="px-3 py-1.5 bg-white border hover:bg-gray-50 rounded-lg font-bold transition-all flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  disabled={!selectedUnitId}
                  onClick={() => setStep(3)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-white font-black uppercase tracking-wider text-[10px] rounded-lg transition-all flex items-center gap-1"
                >
                  <span>Build Cost Sheet</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: INTERACTIVE COST SHEET BUILDER */}
          {step === 3 && activeUnit && (
            <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1 pb-3 border-b border-gray-100">
                <h4 className="font-black text-slate-900 text-sm uppercase">Step 3: Setup Cost Sheet Variable Modifiers</h4>
                <p className="text-xs text-gray-400">Modify base prices, additional surcharges, other maintenance liabilities, and tax percentages.</p>
              </div>

              {/* Surcharges Panel */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-extrabold text-gray-600 uppercase">Base Rate (₹ per sqft)</label>
                  <input type="number" value={isNaN(baseRate) ? "" : baseRate} onChange={(e) => setBaseRate(Number(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-200 rounded font-mono font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-gray-600 uppercase">Floor Rise Charge (₹ flat)</label>
                  <input type="number" value={isNaN(floorRise) ? "" : floorRise} onChange={(e) => setFloorRise(Number(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-200 rounded font-mono font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-gray-600 uppercase">PLC Premium Surcharge (₹)</label>
                  <input type="number" value={isNaN(plcCharge) ? "" : plcCharge} onChange={(e) => setPlcCharge(Number(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-200 rounded font-mono font-bold" />
                </div>
                <div className="space-y-1">
                  <label className="font-extrabold text-gray-600 uppercase">Car Parking Space Cost (₹)</label>
                  <input type="number" value={isNaN(parkingCharge) ? "" : parkingCharge} onChange={(e) => setParkingCharge(Number(e.target.value) || 0)} className="w-full px-3 py-2 border border-gray-200 rounded font-mono font-bold" disabled={parkingIncluded} />
                </div>
              </div>

              {/* Taxation & Fixed Liabilities */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-150 space-y-4">
                <p className="font-black text-gray-900 uppercase text-[9px] tracking-wider">Stamp Duty, GST & Fixed Government Liabilities</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1 bg-white p-2.5 rounded border border-gray-150">
                    <label className="font-bold text-gray-400 uppercase text-[8px] block">GST rate (%)</label>
                    <input type="number" value={isNaN(gstPercent) ? "" : gstPercent} onChange={(e) => setGstPercent(Number(e.target.value) || 0)} className="w-full bg-transparent border-0 font-mono font-bold focus:ring-0 p-0 text-xs mt-1" />
                  </div>
                  <div className="space-y-1 bg-white p-2.5 rounded border border-gray-150">
                    <label className="font-bold text-gray-400 uppercase text-[8px] block">Stamp Duty (%)</label>
                    <input type="number" value={isNaN(stampPercent) ? "" : stampPercent} onChange={(e) => setStampPercent(Number(e.target.value) || 0)} className="w-full bg-transparent border-0 font-mono font-bold focus:ring-0 p-0 text-xs mt-1" />
                  </div>
                  <div className="space-y-1 bg-white p-2.5 rounded border border-gray-150">
                    <label className="font-bold text-gray-400 uppercase text-[8px] block">Registration Fee (₹)</label>
                    <input type="number" value={isNaN(registrationCharge) ? "" : registrationCharge} onChange={(e) => setRegistrationCharge(Number(e.target.value) || 0)} className="w-full bg-transparent border-0 font-mono font-bold focus:ring-0 p-0 text-xs mt-1" />
                  </div>
                </div>
              </div>

              {/* Other Maintenance Charges Builder */}
              <div className="space-y-3">
                <p className="font-black text-gray-900 uppercase text-[9px] tracking-wider">Legal, Infrastructure & Handover Society Liabilities</p>
                
                <table className="w-full text-left border text-[10px] font-medium rounded-lg overflow-hidden divide-y divide-gray-100">
                  <thead className="bg-gray-50 text-gray-400 uppercase text-[8px]">
                    <tr>
                      <th className="p-2">Item Liability Title</th>
                      <th className="text-right p-2">Amount Due (₹)</th>
                      <th className="text-right p-2 w-16">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {otherCharges.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="p-2 font-bold text-gray-700">{item.name}</td>
                        <td className="p-2 text-right font-mono text-gray-900 font-bold">₹{item.amount.toLocaleString()}</td>
                        <td className="p-2 text-right">
                          <button onClick={() => handleRemoveOtherCharge(item.id)} className="text-red-500 hover:bg-red-50 p-1 rounded">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Add inline charge row form */}
                <div className="flex gap-2 items-center text-xs">
                  <input
                    type="text"
                    value={newChargeName}
                    onChange={(e) => setNewChargeName(e.target.value)}
                    className="flex-1 px-3 py-1.5 border border-gray-200 rounded"
                    placeholder="Describe custom line item..."
                  />
                  <input
                    type="number"
                    value={newChargeAmount}
                    onChange={(e) => setNewChargeAmount(e.target.value)}
                    className="w-28 px-3 py-1.5 border border-gray-200 rounded font-mono font-bold"
                    placeholder="₹ Surcharge"
                  />
                  <button
                    onClick={handleAddOtherCharge}
                    className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Item</span>
                  </button>
                </div>
              </div>

              {/* Discount Guardrails section */}
              <div className="bg-gray-50 p-4 rounded-xl border border-gray-150 space-y-4">
                <p className="font-black text-gray-900 uppercase text-[9px] tracking-wider">Rebate / Promo Discounts Guardrails</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 items-center">
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase">Discount Type</label>
                    <select value={discountType} onChange={(e) => setDiscountType(e.target.value as any)} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg">
                      <option value="percent">Percentage (%)</option>
                      <option value="amount">Flat Amount (₹)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold text-gray-400 uppercase">Discount Value</label>
                    <input type="number" value={isNaN(discountValue) ? "" : discountValue} onChange={(e) => setDiscountValue(Number(e.target.value) || 0)} className="w-full px-2.5 py-1.5 bg-white border border-gray-200 rounded-lg font-mono font-bold" />
                  </div>
                  <div className="col-span-2 sm:col-span-1 text-right text-[11px] font-black text-rose-600">
                    Net Discount: ₹{discountAmount.toLocaleString()}
                  </div>
                </div>

                {isApprovalRequired && (
                  <div className="p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-100 flex gap-2.5 items-start">
                    <AlertCircle className="w-4.5 h-4.5 text-rose-500 shrink-0 mt-0.5 animate-bounce" />
                    <div className="space-y-1.5 flex-1">
                      <p className="font-black text-[9px] uppercase tracking-wide">Managerial Approvals Overrides Required</p>
                      <p className="text-[10px] text-rose-700 font-semibold">
                        Discount is <strong>{((discountAmount / agreementValue) * 100).toFixed(1)}%</strong> of BSP, which exceeds the authorized <strong>2.0% threshold limit</strong>. You must state who authorized this override.
                      </p>
                      <input
                        required
                        type="text"
                        value={approvedBy}
                        onChange={(e) => setApprovedBy(e.target.value)}
                        className="w-full px-3 py-1.5 bg-white border border-rose-200 rounded text-xs text-rose-900 placeholder-rose-400 font-extrabold focus:outline-none"
                        placeholder="Authorized Approver Name (e.g. VP Sales, Regional Head)"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Navigation button toggles */}
              <div className="flex justify-between items-center pt-2 border-t border-gray-100">
                <button
                  onClick={() => setStep(2)}
                  className="px-3 py-1.5 bg-white border hover:bg-gray-50 rounded-lg font-bold transition-all flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  disabled={isApprovalRequired && !approvedBy.trim()}
                  onClick={() => setStep(4)}
                  className="px-4 py-2 bg-slate-950 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-white font-black uppercase tracking-wider text-[10px] rounded-lg transition-all flex items-center gap-1"
                >
                  <span>Build Installments</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4: PAYMENT PLANS & MILESTONES */}
          {step === 4 && (
            <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs space-y-6 animate-in fade-in duration-200">
              <div className="space-y-1 pb-3 border-b border-gray-100">
                <h4 className="font-black text-slate-900 text-sm uppercase">Step 4: Milestones installment breakup</h4>
                <p className="text-xs text-gray-400">Choose a payment schedule framework and verify milestone distribution breakdowns.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div className="space-y-1 text-xs">
                  <label className="font-extrabold text-gray-600 uppercase">Select Payment Plan Structure</label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded text-sm font-bold"
                  >
                    {paymentPlans.map(plan => (
                      <option key={plan.id} value={plan.id}>{plan.name}</option>
                    ))}
                  </select>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 font-black uppercase block tracking-wider">Computed Grand Total</span>
                  <span className="text-xl font-black font-mono text-[#1e3a5f]">₹{grandTotal.toLocaleString()}</span>
                </div>
              </div>

              {/* Breakup schedule render table */}
              <div className="border border-gray-150 rounded-2xl overflow-hidden shadow-3xs text-xs">
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-150 flex justify-between font-black text-gray-900 uppercase text-[9px] tracking-wider">
                  <span>Construction Stage Milestones</span>
                  <span>Installments Breakups</span>
                </div>

                <div className="divide-y divide-gray-100 font-semibold text-gray-600">
                  {computedInstallments.map((inst, index) => (
                    <div key={index} className="flex justify-between items-center px-4 py-3 hover:bg-gray-50">
                      <div>
                        <p className="text-[11px] font-bold text-gray-950">{inst.milestone}</p>
                        <p className="text-[9px] text-gray-400 font-mono font-bold mt-0.5">Stage milestone weightage: {inst.percent}%</p>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-black text-slate-950">₹{inst.amount.toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-slate-900 text-white px-4 py-3 flex justify-between font-black text-[10px] uppercase">
                  <span>AGGREGATE PLAN BREAKUPS WEIGHT</span>
                  <span>100% = ₹{grandTotal.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  onClick={() => setStep(3)}
                  className="px-3 py-1.5 bg-white border hover:bg-gray-50 rounded-lg font-bold transition-all flex items-center gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  onClick={handleSaveQuotation}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-wider text-[10px] rounded-lg shadow-sm transition-all flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Generate Quotation Record</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 5: SAVE SUCCESS & A4 REAL-ESTATE PRINT SHEET SCREEN */}
          {step === 5 && (
            <div className="space-y-6">
              
              {/* PRINT FLOATER ACTION BAR */}
              <div className="bg-emerald-50 text-emerald-800 p-5 rounded-2xl border border-emerald-150 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 text-xs animate-in fade-in duration-200 no-print">
                <div className="flex gap-2.5 items-start">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-black uppercase tracking-wider text-xs">Cost Sheet Registered Successfully</h4>
                    <p className="text-[10px] text-emerald-700 leading-relaxed mt-0.5 font-bold">
                      Record logged inside database collections. Associated events automatically populated inside the Client Lead Profile timeline.
                    </p>
                  </div>
                </div>

                <button
                  onClick={handlePrint}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-wider rounded-lg flex items-center gap-1.5 shrink-0 shadow-sm transition-all"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Cost Sheet / PDF</span>
                </button>
              </div>

              {/* A4 PRINT LAYOUT CANVAS (STRICT CSS COMPLIANT) */}
              <div id="quotation-print-canvas" className="bg-white rounded-3xl border border-gray-200 shadow-xl p-8 max-w-full overflow-x-auto">
                <div className="min-w-[650px] space-y-6 text-slate-800 leading-relaxed font-sans text-xs">
                  
                  {/* Header Letterhead */}
                  <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
                    <div>
                      <h1 className="text-xl font-black text-slate-950 uppercase tracking-widest font-sans">ESTATEPRO DEVELOPERS</h1>
                      <p className="text-[10px] text-gray-500 font-black mt-1 uppercase">Symphony Towers Complex, Whitefield, Bangalore, IN</p>
                      <p className="text-[9px] text-cyan-600 font-bold font-mono uppercase">RERA APPROVED BRAND | ESTD 2018</p>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="bg-slate-950 text-white px-3 py-1 font-black uppercase text-[10px] tracking-widest rounded-md">COST ESTIMATION SHEET</div>
                      <p className="text-[10px] text-gray-500 font-bold">REF NO: {savedQuotationId || 'quo-draft-15'}</p>
                      <p className="text-[9px] text-gray-400 font-mono">DATE: {new Date().toLocaleDateString()}</p>
                    </div>
                  </div>

                  {/* Customer and unit profile details split */}
                  <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-gray-150 p-4 rounded-xl text-[11px] font-semibold">
                    <div className="space-y-1">
                      <p className="text-[9px] text-gray-400 uppercase font-black">PROSPECT CLIENT DETAILS</p>
                      <p className="text-xs font-black text-slate-950">{activeLead?.customerName}</p>
                      <p>Phone: <span className="font-mono font-bold text-gray-700">{activeLead?.phone}</span></p>
                      {activeLead?.email && <p>Email: <span className="font-bold text-gray-700">{activeLead?.email}</span></p>}
                    </div>
                    <div className="space-y-1 text-right">
                      <p className="text-[9px] text-gray-400 uppercase font-black">ALLOTTED PROPERTY FACTSHEET</p>
                      <p className="text-xs font-black text-cyan-700">Flat {activeUnit?.unitNumber} &rarr; {activeUnit?.towerName}</p>
                      <p>Project: <span className="font-extrabold text-slate-950">{activeUnit?.projectName}</span></p>
                      <p className="font-mono">Carpet Area: {activeUnit?.carpetArea} SQFT | Floor Level: L{activeUnit?.floor}</p>
                    </div>
                  </div>

                  {/* Pricing breakups invoice statement */}
                  <div className="space-y-2">
                    <p className="text-[9px] text-gray-400 font-black uppercase tracking-wider">Itemized pricing breakdown worksheet</p>
                    <table className="w-full text-left border rounded-lg text-[11px] font-medium divide-y divide-gray-100">
                      <thead className="bg-slate-100 font-black text-slate-900 uppercase text-[9px] tracking-wider">
                        <tr>
                          <th className="p-2.5">Billing description parameter</th>
                          <th className="text-right p-2.5">Valuation formula</th>
                          <th className="text-right p-2.5 w-40">Amount due (INR)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 text-slate-700">
                        <tr>
                          <td className="p-2.5 font-bold text-slate-950">Basic Sale Price (BSP) of Flat</td>
                          <td className="p-2.5 text-right font-mono">{activeUnit?.carpetArea} sqft × ₹{baseRate.toLocaleString()}/sqft</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{agreementValue.toLocaleString()}.00</td>
                        </tr>
                        {floorRise > 0 && (
                          <tr>
                            <td className="p-2.5">Floor Rise Premium Charges</td>
                            <td className="p-2.5 text-right font-mono">Stage markups level L{activeUnit?.floor}</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{floorRise.toLocaleString()}.00</td>
                          </tr>
                        )}
                        {plcCharge > 0 && (
                          <tr>
                            <td className="p-2.5">Preferential Location Charge (PLC) Surcharge</td>
                            <td className="p-2.5 text-right font-mono">Premium facings view markup</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{plcCharge.toLocaleString()}.00</td>
                          </tr>
                        )}
                        {!parkingIncluded && parkingCharge > 0 && (
                          <tr>
                            <td className="p-2.5">Dedicated Covered Car Parking Area Slot</td>
                            <td className="p-2.5 text-right font-mono">Assigned slot space charges</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{parkingCharge.toLocaleString()}.00</td>
                          </tr>
                        )}
                        {otherCharges.map(item => (
                          <tr key={item.id}>
                            <td className="p-2.5">{item.name}</td>
                            <td className="p-2.5 text-right text-gray-400 font-semibold">Bundled developer liability</td>
                            <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{item.amount.toLocaleString()}.00</td>
                          </tr>
                        ))}
                        {discountAmount > 0 && (
                          <tr className="text-rose-600 bg-rose-50/40">
                            <td className="p-2.5 font-bold">Authorized Loyalty / Promotional Rebate Discount</td>
                            <td className="p-2.5 text-right font-mono">-{discountValue}{discountType === 'percent' ? '%' : ' flat'}BSP</td>
                            <td className="p-2.5 text-right font-mono font-black">- ₹{discountAmount.toLocaleString()}.00</td>
                          </tr>
                        )}
                        <tr className="bg-slate-50 font-black text-slate-950 border-t border-slate-200">
                          <td className="p-2.5 uppercase text-[10px]">Taxable sub-total value (Agreement BSP)</td>
                          <td className="p-2.5 text-right">&nbsp;</td>
                          <td className="p-2.5 text-right font-mono text-[12px]">₹{subTotalBeforeTax.toLocaleString()}.00</td>
                        </tr>
                        <tr>
                          <td className="p-2.5">CGST + SGST Combined Government Taxes</td>
                          <td className="p-2.5 text-right font-mono">GST rate: {gstPercent}% flat BSP</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{gstAmount.toLocaleString()}.00</td>
                        </tr>
                        <tr>
                          <td className="p-2.5">Stamp Duty Legal Registration Duties</td>
                          <td className="p-2.5 text-right font-mono">Government markups rate: {stampPercent}%</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{stampDutyAmount.toLocaleString()}.00</td>
                        </tr>
                        <tr>
                          <td className="p-2.5">Court Registration Fixed Fees</td>
                          <td className="p-2.5 text-right font-mono">Fixed Government court charges</td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-950">₹{registrationCharge.toLocaleString()}.00</td>
                        </tr>
                        <tr className="bg-slate-900 text-white font-black border-t-2 border-slate-950 text-[13px]">
                          <td className="p-3 uppercase tracking-wider text-[11px]">GRAND TOTAL NET PAYABLE PRICE (ALL-IN)</td>
                          <td className="p-3 text-right">&nbsp;</td>
                          <td className="p-3 text-right font-mono text-[14px]">₹{grandTotal.toLocaleString()}.00</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Currency grand total words translation */}
                  <div className="bg-slate-50 p-3.5 rounded-xl border border-dashed border-gray-300 font-bold text-slate-950 flex justify-between items-center text-[11px]">
                    <span>NET VALUE IN WORDS:</span>
                    <span className="text-cyan-700 font-black font-serif text-right uppercase italic tracking-wide">{numberToWords(grandTotal)}</span>
                  </div>

                  {/* Payment Milestone installment breakdown preview */}
                  <div className="space-y-2.5">
                    <p className="text-[9px] text-gray-400 font-black uppercase tracking-wider">Payment installment milestones &middot; {activePlan?.name || 'Construction Linked CLP schedule'}</p>
                    <div className="grid grid-cols-2 gap-3 text-[11px] font-semibold text-slate-700 border p-4 rounded-xl">
                      {computedInstallments.map((inst, index) => (
                        <div key={index} className="flex justify-between items-center border-b border-gray-100 pb-2 last:border-0 last:pb-0">
                          <span className="truncate max-w-[240px] text-slate-900 font-bold">{index + 1}. {inst.milestone} ({inst.percent}%)</span>
                          <span className="font-mono text-slate-950 font-black shrink-0">₹{inst.amount.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Legal footer caveats */}
                  <div className="space-y-3 border-t border-gray-100 pt-5 text-[9px] text-gray-400 font-medium leading-relaxed">
                    <p className="font-bold text-gray-500 uppercase">Legal Disclaimers & Booking Caveats:</p>
                    <p>
                      1. This cost worksheet constitutes a pricing estimation calculated based on live market indices. Real-estate values remain volatile until a formal Booking Agreement is executed. <br />
                      2. Government taxation parameters, court stamp duty, and CGST allocations remain subject to legal amendments, and will adopt the actual rates prevailing on registration date. <br />
                      3. All reservations, locks, and hold status configurations are subject to standard auto-release guidelines upon hold expiration timers.
                    </p>

                    {/* Stamp Signatures */}
                    <div className="grid grid-cols-2 gap-8 pt-8 text-center text-[10px] text-slate-950 font-bold">
                      <div className="space-y-12">
                        <div className="border-b border-gray-300 w-44 mx-auto" />
                        <p className="uppercase">PROSPECT CLIENT SIGNATURE</p>
                      </div>
                      <div className="space-y-12">
                        <div className="border-b border-gray-300 w-44 mx-auto" />
                        <p className="uppercase">AUTHORIZED BRAND DESK STAMP</p>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

        </div>

        {/* RIGHT COMPONENT DETAIL SIDEFACT SHEET CARD */}
        <div className="space-y-6 no-print">
          
          {/* MAPPED CONTEXT PREVIEWS CARD */}
          <div className="bg-white rounded-2xl border border-gray-150 p-5 shadow-xs space-y-4 text-xs font-semibold">
            <h4 className="font-black text-slate-950 uppercase tracking-tight text-xs">Summary Details Factsheet</h4>
            
            <div className="space-y-3.5 text-gray-500 font-bold">
              {/* Lead detail */}
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 uppercase font-black block tracking-wider">Prospect Lead Contact</span>
                {activeLead ? (
                  <div className="bg-cyan-50/50 p-3 rounded-xl border border-cyan-100/60 flex items-start gap-2 text-slate-950">
                    <Users className="w-5 h-5 text-cyan-600 mt-0.5 shrink-0" />
                    <div>
                      <h5 className="font-black text-xs leading-none">{activeLead.customerName}</h5>
                      <p className="text-[10px] text-gray-400 font-bold font-mono mt-1">ID: {activeLead.id} | Mob: {activeLead.phone}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 border border-gray-100 text-gray-400 rounded-xl">No lead mapped yet in step 1.</div>
                )}
              </div>

              {/* Unit detail */}
              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 uppercase font-black block tracking-wider">Mapped Property Flat</span>
                {activeUnit ? (
                  <div className="bg-emerald-50/40 p-3 rounded-xl border border-emerald-100/50 flex items-start gap-2 text-slate-950">
                    <Home className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <h5 className="font-black text-xs leading-none">Flat No {activeUnit.unitNumber}</h5>
                      <p className="text-[10px] text-emerald-600 font-extrabold mt-1">{activeUnit.towerName} &middot; {activeUnit.projectName}</p>
                      <p className="text-[9px] text-gray-400 font-bold mt-0.5 uppercase">Carpet Area: {activeUnit.carpetArea} sqft | facing: {activeUnit.facing}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-gray-50 border border-gray-100 text-gray-400 rounded-xl">No physical unit mapped yet in step 2.</div>
                )}
              </div>

              {/* Live Price Calculator Breakdown */}
              {activeUnit && (
                <div className="space-y-2 border-t border-gray-100 pt-3.5 text-slate-900 font-black">
                  <span className="text-[10px] text-gray-400 uppercase font-black block tracking-wider mb-2">Live Price Calculation Summary</span>
                  
                  <div className="flex justify-between font-bold text-gray-600">
                    <span>Agreement BSP Price:</span>
                    <span className="font-mono text-slate-950">₹{agreementValue.toLocaleString()}</span>
                  </div>
                  {floorRise > 0 && (
                    <div className="flex justify-between font-bold text-gray-600">
                      <span>Floor Rise Markup:</span>
                      <span className="font-mono text-slate-950">₹{floorRise.toLocaleString()}</span>
                    </div>
                  )}
                  {plcCharge > 0 && (
                    <div className="flex justify-between font-bold text-gray-600">
                      <span>Facing PLC Premium:</span>
                      <span className="font-mono text-slate-950">₹{plcCharge.toLocaleString()}</span>
                    </div>
                  )}
                  {!parkingIncluded && parkingCharge > 0 && (
                    <div className="flex justify-between font-bold text-gray-600">
                      <span>Dedicated Parking:</span>
                      <span className="font-mono text-slate-950">₹{parkingCharge.toLocaleString()}</span>
                    </div>
                  )}
                  {otherCharges.length > 0 && (
                    <div className="flex justify-between font-bold text-gray-600">
                      <span>Legal & Maintenance:</span>
                      <span className="font-mono text-slate-950">₹{otherCharges.reduce((a,c) => a + c.amount, 0).toLocaleString()}</span>
                    </div>
                  )}
                  {discountAmount > 0 && (
                    <div className="flex justify-between font-bold text-rose-600">
                      <span>Net Rebate Discount:</span>
                      <span className="font-mono font-extrabold">- ₹{discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[11px] font-extrabold text-cyan-800 bg-cyan-50/50 p-2.5 rounded-xl border border-cyan-100/60 mt-1">
                    <span>Taxable Subtotal BSP:</span>
                    <span className="font-mono">₹{subTotalBeforeTax.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-600 pt-1 text-[11px]">
                    <span>Taxes & stamp duty (Est):</span>
                    <span className="font-mono text-slate-950">₹{(gstAmount + stampDutyAmount + Number(registrationCharge)).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs font-black text-slate-950 border-t border-gray-200 pt-2.5 text-base">
                    <span className="text-sm">GRAND TOTAL DUE:</span>
                    <span className="font-mono text-[#1e3a5f]">₹{grandTotal.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* QUICK REACTION ACCORDION TIPS */}
          <div className="bg-[#1e3a5f] text-white rounded-2xl p-5 border border-blue-950/20 shadow-xs text-xs space-y-3 font-semibold">
            <h5 className="font-black uppercase tracking-wider text-cyan-300 flex items-center gap-1">
              <Info className="w-4 h-4 shrink-0" />
              <span>Executive Guidelines</span>
            </h5>
            <ul className="space-y-2 list-disc pl-4 text-blue-200/90 leading-relaxed font-bold">
              <li>Save a versioned Q-sheet for every customer iteration. Q1, Q2, etc., are saved permanently under Lead history.</li>
              <li>You can download or print directly to standard A4 sheets for walk-in client handing.</li>
              <li>Always check if parking is included in the project plan config before adding charges.</li>
            </ul>
          </div>

        </div>

      </div>

    </div>
  );
};
