/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  User, Briefcase, Sliders, Shield, AlertTriangle, Plus, Check, Clock 
} from 'lucide-react';

interface NewEnquiryFormProps {
  onSuccess: () => void;
  onViewFollowups: (leadId?: string) => void;
  onCancel: () => void;
}

export const NewEnquiryForm: React.FC<NewEnquiryFormProps> = ({ onSuccess, onViewFollowups, onCancel }) => {
  const { state, addRecord, showToast } = useCRM();

  const [activeTab, setActiveTab] = useState<'personal' | 'professional' | 'requirement' | 'meta'>('personal');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Section A - Personal Details
  const [salutation, setSalutation] = useState<'Mr' | 'Mrs' | 'Ms' | 'Dr' | ''>('Mr');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappSameAsMobile, setWhatsappSameAsMobile] = useState(true);
  const [dob, setDob] = useState('');
  const [nationality, setNationality] = useState('Indian');
  const [country, setCountry] = useState('India');
  const [addressState, setAddressState] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');

  // Section B - Professional Details
  const [occupation, setOccupation] = useState('');
  const [organization, setOrganization] = useState('');
  const [position, setPosition] = useState('');
  const [education, setEducation] = useState('');
  const [annualIncome, setAnnualIncome] = useState('5-10 LPA');

  // Section C - Requirement Details
  const [projectInterested, setProjectInterested] = useState('');
  const [unitType, setUnitType] = useState('');
  const [budget, setBudget] = useState('');
  const [purpose, setPurpose] = useState('');
  const [possessionTimeline, setPossessionTimeline] = useState('');
  const [preferredLocations, setPreferredLocations] = useState<string[]>([]);
  const [parking, setParking] = useState('');
  const [fundingSource, setFundingSource] = useState('Self-Funded');
  const [bankName, setBankName] = useState('');
  const [firstQuestion, setFirstQuestion] = useState('');

  // Section D - Lead Meta
  const [enquiryDate, setEnquiryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [enquiryType, setEnquiryType] = useState('');
  const [source, setSource] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [channelPartnerId, setChannelPartnerId] = useState('');
  const [contactType, setContactType] = useState<'Hot' | 'Warm' | 'Cold' | ''>('Warm');
  const [prospectGrade, setProspectGrade] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [salesPoint, setSalesPoint] = useState('');
  const [remarks, setRemarks] = useState('');

  // Inline Organization Creator State
  const [showNewOrgInput, setShowNewOrgInput] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');

  // Re-enquiry override
  const [createAnyway, setCreateAnyway] = useState(false);
  const [duplicateLead, setDuplicateLead] = useState<Enquiry | null>(null);

  // Success Follow-up prompt
  const [createdEnquiryId, setCreatedEnquiryId] = useState<string | null>(null);

  // Populate drop-down defaults from masters
  useEffect(() => {
    if (state.masters_occupation?.length > 0) setOccupation(state.masters_occupation[0].name);
    if (state.masters_organization?.length > 0) setOrganization(state.masters_organization[0].name);
    if (state.masters_designation?.length > 0) setPosition(state.masters_designation[0].name);
    if (state.masters_education?.length > 0) setEducation(state.masters_education[0].name);
    if (state.projects?.length > 0) setProjectInterested(state.projects[0].name);
    if (state.masters_unitType?.length > 0) setUnitType(state.masters_unitType[0].name);
    if (state.masters_budgetRange?.length > 0) setBudget(state.masters_budgetRange[0].name);
    if (state.masters_purposeOfPurchase?.length > 0) setPurpose(state.masters_purposeOfPurchase[0].name);
    if (state.masters_possessionTimeline?.length > 0) setPossessionTimeline(state.masters_possessionTimeline[0].name);
    if (state.masters_parking?.length > 0) setParking(state.masters_parking[0].name);
    if (state.masters_fundingSource?.length > 0) setFundingSource(state.masters_fundingSource[0].name);
    if (state.masters_bank?.length > 0) setBankName(state.masters_bank[0].name);
    if (state.masters_firstQuestion?.length > 0) setFirstQuestion(state.masters_firstQuestion[0].name);
    
    if (state.masters_enquiryType?.length > 0) setEnquiryType(state.masters_enquiryType[0].name);
    if (state.masters_sourceOfInformation?.length > 0) setSource(state.masters_sourceOfInformation[0].name);
    if (state.masters_prospectGrade?.length > 0) setProspectGrade(state.masters_prospectGrade[0].name);
    if (state.masters_salesPoint?.length > 0) setSalesPoint(state.masters_salesPoint[0].name);
    
    const executives = state.users.filter(u => u.role === 'Sales Executive' && u.status === 'Active');
    if (executives.length > 0) setAssignedTo(executives[0].name);
  }, [state]);

  // Real-time Duplicate Mobile Check
  useEffect(() => {
    if (phone.trim().length >= 10) {
      const formattedPhone = phone.trim();
      const match = state.enquiries.find(
        (e) => e.phone.replace(/[^0-9]/g, '').endsWith(formattedPhone.replace(/[^0-9]/g, '').slice(-10))
      );
      if (match) {
        setDuplicateLead(match);
      } else {
        setDuplicateLead(null);
        setCreateAnyway(false);
      }
    } else {
      setDuplicateLead(null);
      setCreateAnyway(false);
    }
  }, [phone, state.enquiries]);

  // Residence Cascading List
  const locations = state.masters_location || [];
  const countries = Array.from(new Set(locations.map(l => l.country || 'India')));
  const filteredStates = Array.from(new Set(locations.filter(l => l.country === country).map(l => l.state)));
  
  useEffect(() => {
    if (filteredStates.length > 0) {
      setAddressState(filteredStates[0]);
    } else {
      setAddressState('');
    }
  }, [country]);

  const filteredCities = Array.from(new Set(locations.filter(l => l.country === country && l.state === addressState).map(l => l.city)));
  
  useEffect(() => {
    if (filteredCities.length > 0) {
      setCity(filteredCities[0]);
    } else {
      setCity('');
    }
  }, [addressState]);

  const filteredAreas = locations.filter(l => l.country === country && l.state === addressState && l.city === city).map(l => l.name);
  
  useEffect(() => {
    if (filteredAreas.length > 0) {
      setArea(filteredAreas[0]);
    } else {
      setArea('');
    }
  }, [city]);

  // Inline Org Addition Handler
  const handleAddOrganization = () => {
    if (!newOrgName.trim()) return;
    addRecord('masters_organization', { name: newOrgName.trim(), isActive: true });
    setOrganization(newOrgName.trim());
    setNewOrgName('');
    setShowNewOrgInput(false);
    showToast(`Organization "${newOrgName.trim()}" added to masters!`, 'success');
  };

  // Multiple Choice Prospect Location Preferred
  const handleTogglePrefLocation = (locName: string) => {
    if (preferredLocations.includes(locName)) {
      setPreferredLocations(preferredLocations.filter(item => item !== locName));
    } else {
      setPreferredLocations([...preferredLocations, locName]);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};
    const reqs = state.masters_mandatoryFields || {};

    const isNameReq = reqs.customerName !== false;
    if (isNameReq && (!firstName.trim() || !lastName.trim())) {
      newErrors.firstName = 'First and Last name are required';
    }

    const isPhoneReq = reqs.phone !== false;
    if (isPhoneReq && !phone.trim()) {
      newErrors.phone = 'Mobile number is required';
    } else if (phone.trim() && phone.replace(/[^0-9]/g, '').length < 10) {
      newErrors.phone = 'Mobile must be a valid 10-digit number';
    }

    const isEmailReq = reqs.email !== false;
    if (isEmailReq && !email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (email.trim() && !/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Invalid email address format';
    }

    if (reqs.projectInterested && !projectInterested.trim()) {
      newErrors.projectInterested = 'Project interested is required';
    }

    if (reqs.budget && !budget.trim()) {
      newErrors.budget = 'Budget range is required';
    }

    if (reqs.assignedTo && !assignedTo.trim()) {
      newErrors.assignedTo = 'Sales executive assignment is required';
    }

    if (reqs.status && !contactType) {
      newErrors.contactType = 'Contact Type classification is required';
    }

    if (duplicateLead && !createAnyway) {
      newErrors.phone = 'Duplicate mobile found. Override "Create Anyway" is required to register.';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast('Please verify mandatory fields and fix validation errors', 'error');
      return;
    }

    // Auto-generate ENQ-2026-0001 formatted ID
    const year = new Date().getFullYear();
    const prefix = `ENQ-${year}-`;
    const matching = state.enquiries.filter(eq => eq.id.startsWith(prefix));
    let maxNum = 0;
    matching.forEach(eq => {
      const num = parseInt(eq.id.split('-')[2], 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    });
    const newId = `${prefix}${String(maxNum + 1).padStart(4, '0')}`;

    const fullName = `${salutation} ${firstName.trim()} ${lastName.trim()}`.trim();

    const record: Enquiry = {
      id: newId,
      customerName: fullName,
      email: email.trim(),
      phone: phone.trim(),
      source: source || 'MagicBricks',
      status: 'New',
      projectInterested,
      budget,
      date: enquiryDate,
      assignedTo,
      notes: remarks.trim() || `Interests: ${unitType}. Created on form.`,
      
      salutation,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      alternatePhone: alternatePhone.trim(),
      whatsappSameAsMobile,
      dob,
      nationality,
      country,
      state: addressState,
      city,
      area,
      address: address.trim(),

      occupation,
      organization,
      position,
      education,
      annualIncome,

      unitType,
      purpose,
      possessionTimeline,
      preferredLocations,
      parking,
      fundingSource,
      bankName: fundingSource.toLowerCase().includes('loan') ? bankName : undefined,
      firstQuestion,

      enquiryType,
      campaignId,
      channelPartnerId: enquiryType === 'Channel Partner' ? channelPartnerId : undefined,
      contactType,
      prospectGrade,
      salesPoint,

      createdBy: state.currentUser?.name || 'System',
      createdAt: new Date().toISOString(),
      timeline: [
        {
          id: Math.random().toString(36).substring(2, 9),
          type: 'created',
          title: 'Lead Intake Registered',
          description: `Lead created under ID ${newId} with 'New' stage. Assigned to ${assignedTo}.`,
          timestamp: new Date().toISOString(),
          user: state.currentUser?.name || 'System'
        }
      ]
    };

    addRecord('enquiries', record);
    setCreatedEnquiryId(newId);
    showToast(`Lead ${newId} registered successfully!`, 'success');
  };

  const handleAddFollowupNow = () => {
    if (!createdEnquiryId) return;
    onViewFollowups(createdEnquiryId);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-6 max-w-4xl mx-auto animate-in fade-in duration-300">
      
      {/* Followup scheduler popup prompt */}
      {createdEnquiryId && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4 border border-cyan-50">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-6 h-6 stroke-[3]" />
            </div>
            <div className="text-center space-y-1">
              <h3 className="font-extrabold text-lg text-gray-900">Enquiry Saved!</h3>
              <p className="text-sm text-gray-500">Lead ID <span className="font-mono font-bold text-cyan-600">{createdEnquiryId}</span> has been securely written into your estate pipeline.</p>
            </div>
            <div className="bg-gray-50 p-4 rounded-xl flex items-start gap-3 border border-gray-100">
              <Clock className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs text-gray-600 space-y-1">
                <p className="font-bold text-gray-800">Add Next Action</p>
                <p>Every successful sales rep schedules a callback or Whatsapp nudge instantly. Would you like to schedule an introductory followup now?</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => {
                  setCreatedEnquiryId(null);
                  onSuccess();
                }}
                className="w-full py-2.5 bg-gray-100 text-gray-700 hover:bg-gray-200 font-semibold text-sm rounded-xl transition-colors"
              >
                Maybe Later
              </button>
              <button
                onClick={handleAddFollowupNow}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm rounded-xl transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Add Followup</span>
                <Clock className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div>
        <h2 className="text-xl font-black text-gray-900 tracking-tight">Lead Intake Registry</h2>
        <p className="text-xs text-gray-500">Add comprehensive demographic, requirements, and metadata profiling for incoming inquiries.</p>
      </div>

      {/* Tabs list */}
      <div className="flex border-b border-gray-100 text-sm gap-2">
        <button
          onClick={() => setActiveTab('personal')}
          className={`pb-3 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'personal' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <User className="w-4 h-4" />
          <span>A: Personal</span>
        </button>
        <button
          onClick={() => setActiveTab('professional')}
          className={`pb-3 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'professional' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>B: Professional</span>
        </button>
        <button
          onClick={() => setActiveTab('requirement')}
          className={`pb-3 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'requirement' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>C: Requirement</span>
        </button>
        <button
          onClick={() => setActiveTab('meta')}
          className={`pb-3 px-3 font-bold transition-all border-b-2 flex items-center gap-1.5 ${
            activeTab === 'meta' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-gray-400 hover:text-gray-600'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>D: Lead Meta</span>
        </button>
      </div>

      {/* Form content */}
      <form onSubmit={handleSave} className="space-y-6">
        
        {/* Section A — Personal Details */}
        {activeTab === 'personal' && (
          <div className="space-y-5 animate-in fade-in duration-250">
            {/* Warning Duplicate Banner */}
            {duplicateLead && (
              <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 flex gap-3.5 items-start">
                <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-extrabold text-amber-950">Duplicate Mobile Number Detected!</p>
                  <p>Mobile <span className="font-mono font-bold">{phone}</span> matches an existing pipeline record:</p>
                  <div className="bg-white/70 border border-amber-100 p-2.5 rounded-lg font-medium space-y-1 mt-1 text-amber-900">
                    <p>• Lead Name: <span className="font-bold">{duplicateLead.customerName}</span> ({duplicateLead.id})</p>
                    <p>• Assigned Agent: <span className="font-bold">{duplicateLead.assignedTo}</span></p>
                    <p>• Current Stage: <span className="font-bold bg-amber-100/80 px-1.5 py-0.5 rounded text-amber-950">{duplicateLead.status}</span></p>
                  </div>
                  <div className="flex items-center gap-2 pt-2.5">
                    <input
                      type="checkbox"
                      id="createAnyway"
                      checked={createAnyway}
                      onChange={(e) => setCreateAnyway(e.target.checked)}
                      className="rounded border-amber-300 text-amber-600 focus:ring-amber-500 w-4 h-4"
                    />
                    <label htmlFor="createAnyway" className="font-extrabold text-amber-950 select-none">
                      Create Anyway (Re-enquiry)
                    </label>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Salutation</label>
                <select
                  value={salutation}
                  onChange={(e) => setSalutation(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="Mr">Mr.</option>
                  <option value="Mrs">Mrs.</option>
                  <option value="Ms">Ms.</option>
                  <option value="Dr">Dr.</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">First Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={`w-full px-3 py-2 bg-gray-50 border rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 ${errors.firstName ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-cyan-500'}`}
                  placeholder="e.g. Rahul"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Last Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={`w-full px-3 py-2 bg-gray-50 border rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 ${errors.firstName ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-cyan-500'}`}
                  placeholder="e.g. Verma"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Mobile Number <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={`w-full px-3 py-2 bg-gray-50 border rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 ${errors.phone ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-cyan-500'}`}
                  placeholder="10-digit mobile"
                />
                {errors.phone && <p className="text-[10px] font-bold text-red-500">{errors.phone}</p>}
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Alternate Mobile</label>
                <input
                  type="text"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  placeholder="Secondary phone"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Email Address {(state.masters_mandatoryFields?.email !== false) && <span className="text-red-500">*</span>}</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full px-3 py-2 bg-gray-50 border rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 ${errors.email ? 'border-red-400 focus:ring-red-200' : 'border-gray-200 focus:ring-cyan-500'}`}
                  placeholder="name@domain.com"
                />
                {errors.email && <p className="text-[10px] font-bold text-red-500">{errors.email}</p>}
              </div>
            </div>

            <div className="flex items-center gap-2 bg-gray-50 p-2.5 rounded-lg border border-gray-100">
              <input
                type="checkbox"
                id="whatsappSame"
                checked={whatsappSameAsMobile}
                onChange={(e) => setWhatsappSameAsMobile(e.target.checked)}
                className="rounded border-gray-300 text-cyan-600 focus:ring-cyan-500 w-4 h-4"
              />
              <label htmlFor="whatsappSame" className="text-xs font-bold text-gray-700 select-none">
                WhatsApp number same as primary mobile
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Date of Birth</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Nationality</label>
                <select
                  value={nationality}
                  onChange={(e) => setNationality(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_nationality?.map(nat => (
                    <option key={nat.id} value={nat.name}>{nat.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Country (Cascading)</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {countries.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">State</label>
                <select
                  value={addressState}
                  onChange={(e) => setAddressState(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {filteredStates.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {filteredCities.map(cty => (
                    <option key={cty} value={cty}>{cty}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Area / Neighborhood</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {filteredAreas.map(ar => (
                    <option key={ar} value={ar}>{ar}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Residence Full Address</label>
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                rows={2}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Enter flat number, street, landmark details..."
              />
            </div>
          </div>
        )}

        {/* Section B — Professional Details */}
        {activeTab === 'professional' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-250">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Occupation</label>
              <select
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {state.masters_occupation?.map(occ => (
                  <option key={occ.id} value={occ.name}>{occ.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Organization / Company</label>
                <button
                  type="button"
                  onClick={() => setShowNewOrgInput(!showNewOrgInput)}
                  className="text-[10px] font-bold text-cyan-600 hover:underline"
                >
                  {showNewOrgInput ? 'Select Existing' : '+ Add New Org'}
                </button>
              </div>

              {showNewOrgInput ? (
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newOrgName}
                    onChange={(e) => setNewOrgName(e.target.value)}
                    placeholder="Enter company name"
                    className="flex-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddOrganization}
                    className="px-3 bg-cyan-600 text-white hover:bg-cyan-700 font-bold text-xs rounded-lg flex items-center justify-center transition-colors"
                  >
                    Add
                  </button>
                </div>
              ) : (
                <select
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_organization?.map(org => (
                    <option key={org.id} value={org.name}>{org.name}</option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Position / Designation</label>
              <select
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {state.masters_designation?.map(desg => (
                  <option key={desg.id} value={desg.name}>{desg.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Education Qualification</label>
              <select
                value={education}
                onChange={(e) => setEducation(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                {state.masters_education?.map(edu => (
                  <option key={edu.id} value={edu.name}>{edu.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Annual Income Range</label>
              <select
                value={annualIncome}
                onChange={(e) => setAnnualIncome(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
              >
                <option value="Under 5 LPA">Under 5 LPA</option>
                <option value="5-10 LPA">5-10 LPA</option>
                <option value="10-20 LPA">10-20 LPA</option>
                <option value="20-50 LPA">20-50 LPA</option>
                <option value="50 LPA+">50 LPA+</option>
              </select>
            </div>
          </div>
        )}

        {/* Section C — Requirement Details */}
        {activeTab === 'requirement' && (
          <div className="space-y-5 animate-in fade-in duration-250">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Project Interested In</label>
                <select
                  value={projectInterested}
                  onChange={(e) => setProjectInterested(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.projects.map(p => (
                    <option key={p.id} value={p.name}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Unit Configuration Type *</label>
                <select
                  value={unitType}
                  onChange={(e) => setUnitType(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_unitType?.map(ut => (
                    <option key={ut.id} value={ut.name}>{ut.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Budget Range *</label>
                <select
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_budgetRange?.map(br => (
                    <option key={br.id} value={br.name}>{br.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Purpose of Purchase</label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_purposeOfPurchase?.map(pp => (
                    <option key={pp.id} value={pp.name}>{pp.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Possession Timeline</label>
                <select
                  value={possessionTimeline}
                  onChange={(e) => setPossessionTimeline(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_possessionTimeline?.map(pt => (
                    <option key={pt.id} value={pt.name}>{pt.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Parking Requirement</label>
                <select
                  value={parking}
                  onChange={(e) => setParking(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_parking?.map(pk => (
                    <option key={pk.id} value={pk.name}>{pk.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Preferred Locations (Multi-Select)</label>
              <div className="flex flex-wrap gap-2">
                {state.masters_prospectLocation?.map(pl => {
                  const selected = preferredLocations.includes(pl.name);
                  return (
                    <button
                      type="button"
                      key={pl.id}
                      onClick={() => handleTogglePrefLocation(pl.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all flex items-center gap-1 ${
                        selected 
                          ? 'bg-cyan-50 border-cyan-300 text-cyan-700 font-black' 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      <span>{pl.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Funding Source</label>
                <select
                  value={fundingSource}
                  onChange={(e) => setFundingSource(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_fundingSource?.map(fs => (
                    <option key={fs.id} value={fs.name}>{fs.name}</option>
                  ))}
                </select>
              </div>

              {fundingSource.toLowerCase().includes('loan') && (
                <div className="space-y-1 animate-in slide-in-from-left-2 duration-150">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Preferred Home Loan Bank</label>
                  <select
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {state.masters_bank?.map(bk => (
                      <option key={bk.id} value={bk.name}>{bk.name} ({bk.interestRate} ROI)</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">First Question Asked</label>
                <select
                  value={firstQuestion}
                  onChange={(e) => setFirstQuestion(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_firstQuestion?.map(fq => (
                    <option key={fq.id} value={fq.name}>{fq.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Section D — Lead Meta */}
        {activeTab === 'meta' && (
          <div className="space-y-5 animate-in fade-in duration-250">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Enquiry Date *</label>
                <input
                  type="date"
                  value={enquiryDate}
                  onChange={(e) => setEnquiryDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Enquiry Type *</label>
                <select
                  value={enquiryType}
                  onChange={(e) => setEnquiryType(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_enquiryType?.map(et => (
                    <option key={et.id} value={et.name}>{et.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Source of Information *</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_sourceOfInformation?.map(soi => (
                    <option key={soi.id} value={soi.name}>{soi.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Marketing Campaign</label>
                <select
                  value={campaignId}
                  onChange={(e) => setCampaignId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="">None / Organic</option>
                  {state.campaigns.filter(c => c.status === 'Active').map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              {enquiryType === 'Channel Partner' && (
                <div className="space-y-1 animate-in slide-in-from-left-2 duration-150">
                  <label className="text-[11px] font-bold text-gray-500 uppercase">Channel Partner Broker</label>
                  <select
                    value={channelPartnerId}
                    onChange={(e) => setChannelPartnerId(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    <option value="">Select Partner...</option>
                    {state.channelPartners.filter(cp => cp.status === 'Active').map(cp => (
                      <option key={cp.id} value={cp.id}>{cp.name} ({cp.companyName})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Prospect Grade / Temperature</label>
                <select
                  value={prospectGrade}
                  onChange={(e) => setProspectGrade(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_prospectGrade?.map(pg => (
                    <option key={pg.id} value={pg.name}>{pg.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Assigned To Agent</label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.users.filter(u => u.role === 'Sales Executive' && u.status === 'Active').map(u => (
                    <option key={u.id} value={u.name}>{u.name} ({u.team})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Sales Point / Location</label>
                <select
                  value={salesPoint}
                  onChange={(e) => setSalesPoint(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  {state.masters_salesPoint?.map(sp => (
                    <option key={sp.id} value={sp.name}>{sp.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-gray-500 uppercase">Contact Heat Type *</label>
                <div className="flex gap-2 pt-1">
                  {(['Hot', 'Warm', 'Cold'] as const).map(type => {
                    const colors = {
                      Hot: 'bg-rose-50 border-rose-200 text-rose-700 font-black',
                      Warm: 'bg-amber-50 border-amber-200 text-amber-700 font-black',
                      Cold: 'bg-sky-50 border-sky-200 text-sky-700 font-black'
                    };
                    const isSelected = contactType === type;
                    return (
                      <button
                        type="button"
                        key={type}
                        onClick={() => setContactType(type)}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          isSelected ? colors[type] + ' scale-102 ring-2 ring-cyan-500/20' : 'bg-white border-gray-200 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-500 uppercase">Remarks / Executive Notes</label>
              <textarea
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                rows={3}
                className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500"
                placeholder="Mention specific configuration preferences, floor preferences, Vastu compliance, loan requirements..."
              />
            </div>
          </div>
        )}

        {/* Tab navigation bottom buttons */}
        <div className="pt-4 border-t border-gray-100 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>

          <div className="flex gap-2">
            {activeTab !== 'personal' && (
              <button
                type="button"
                onClick={() => {
                  const sequence: ('personal' | 'professional' | 'requirement' | 'meta')[] = ['personal', 'professional', 'requirement', 'meta'];
                  const idx = sequence.indexOf(activeTab);
                  setActiveTab(sequence[idx - 1]);
                }}
                className="px-4 py-2 text-xs font-bold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg transition-colors"
              >
                Previous Section
              </button>
            )}

            {activeTab !== 'meta' ? (
              <button
                type="button"
                onClick={() => {
                  const sequence: ('personal' | 'professional' | 'requirement' | 'meta')[] = ['personal', 'professional', 'requirement', 'meta'];
                  const idx = sequence.indexOf(activeTab);
                  setActiveTab(sequence[idx + 1]);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-700 rounded-lg transition-colors"
              >
                Next Section
              </button>
            ) : (
              <button
                type="submit"
                className="px-6 py-2.5 text-xs font-extrabold text-white bg-cyan-600 hover:bg-cyan-700 active:bg-cyan-800 rounded-lg transition-colors shadow-md flex items-center gap-1.5"
              >
                <span>Complete Lead Profile</span>
                <Plus className="w-4 h-4 stroke-[3]" />
              </button>
            )}
          </div>
        </div>

      </form>
    </div>
  );
};
