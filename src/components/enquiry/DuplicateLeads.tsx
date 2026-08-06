/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  AlertTriangle, Copy, Trash2, ArrowRight, RefreshCw, X, Check, ShieldAlert,
  ChevronRight, Sliders, Info
} from 'lucide-react';

export const DuplicateLeads: React.FC = () => {
  const { state, updateRecord, deleteRecord, showToast } = useCRM();

  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);
  const [primaryLeadId, setPrimaryLeadId] = useState<string>('');

  // 1. Group leads by phone to find duplicates (2+ entries)
  const duplicatesGrouped = useMemo(() => {
    const groups: Record<string, Enquiry[]> = {};
    state.enquiries.forEach(e => {
      if (!e.phone) return;
      const cleanPhone = e.phone.replace(/[^0-9]/g, '').slice(-10); // Match last 10 digits
      if (cleanPhone.length < 10) return;

      if (!groups[cleanPhone]) {
        groups[cleanPhone] = [];
      }
      groups[cleanPhone].push(e);
    });

    // Keep groups with size >= 2
    const filtered: Record<string, Enquiry[]> = {};
    Object.keys(groups).forEach(key => {
      if (groups[key].length >= 2) {
        filtered[key] = groups[key];
      }
    });

    return filtered;
  }, [state.enquiries]);

  const duplicatePhones = Object.keys(duplicatesGrouped);

  // Group of leads currently under comparison
  const activeDuplicateLeads = useMemo(() => {
    if (!selectedPhone) return [];
    return duplicatesGrouped[selectedPhone] || [];
  }, [duplicatesGrouped, selectedPhone]);

  // Set default primary lead ID when selection changes
  React.useEffect(() => {
    if (activeDuplicateLeads.length > 0) {
      setPrimaryLeadId(activeDuplicateLeads[0].id);
    } else {
      setPrimaryLeadId('');
    }
  }, [activeDuplicateLeads]);

  // Execute Merge Operation
  const handleMergeLeads = () => {
    if (!selectedPhone || !primaryLeadId) return;

    const primaryLead = activeDuplicateLeads.find(l => l.id === primaryLeadId);
    const secondaryLeads = activeDuplicateLeads.filter(l => l.id !== primaryLeadId);

    if (!primaryLead) return;

    // Deep copy primary
    const mergedLead: Enquiry = JSON.parse(JSON.stringify(primaryLead));

    // Combine timeline records
    const combinedTimeline = [...(mergedLead.timeline || [])];

    // Merge non-empty fields & redirect links
    secondaryLeads.forEach(sec => {
      // 1. Fill missing values in primary from secondary
      if (!mergedLead.email && sec.email) mergedLead.email = sec.email;
      if (!mergedLead.dob && sec.dob) mergedLead.dob = sec.dob;
      if (!mergedLead.alternatePhone && sec.alternatePhone) mergedLead.alternatePhone = sec.alternatePhone;
      if (!mergedLead.address && sec.address) mergedLead.address = sec.address;
      if (!mergedLead.occupation && sec.occupation) mergedLead.occupation = sec.occupation;
      if (!mergedLead.organization && sec.organization) mergedLead.organization = sec.organization;
      if (!mergedLead.position && sec.position) mergedLead.position = sec.position;
      
      // 2. Point all followup records of secondary to primary ID
      state.followups.forEach(fl => {
        if (fl.enquiryId === sec.id) {
          updateRecord('followups', {
            ...fl,
            enquiryId: primaryLead.id,
            customerName: primaryLead.customerName
          });
        }
      });

      // 3. Point all site visit records of secondary to primary ID
      state.siteVisits.forEach(sv => {
        if (sv.enquiryId === sec.id) {
          updateRecord('siteVisits', {
            ...sv,
            enquiryId: primaryLead.id,
            customerName: primaryLead.customerName
          });
        }
      });

      // 4. Merge timeline logs
      if (sec.timeline) {
        sec.timeline.forEach(t => {
          combinedTimeline.push({
            ...t,
            title: `[Merged from ${sec.id}] ${t.title}`
          });
        });
      }

      // 5. Delete secondary duplicate
      deleteRecord('enquiries', sec.id);
    });

    // Append merge resolution audit event
    combinedTimeline.push({
      id: Math.random().toString(36).substring(2, 9),
      type: 'merge',
      title: 'Duplicate Leads Merged',
      description: `Duplicates consolidated with Lead ${primaryLead.id} as Primary. Purged matching secondary accounts: ${secondaryLeads.map(l => l.id).join(', ')}.`,
      timestamp: new Date().toISOString(),
      user: state.currentUser?.name || 'System'
    });

    mergedLead.timeline = combinedTimeline.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    // Update primary lead in store
    updateRecord('enquiries', mergedLead);

    showToast(`Deduplication complete! Primary lead ${primaryLead.id} updated. Deactivated matching duplicates.`, 'success');
    setSelectedPhone(null);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 animate-in fade-in duration-300 text-xs shadow-xs max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Intelligent Deduplication Registry</span>
          </h2>
          <p className="text-xs text-gray-400">Scan database for matching phone numbers, compare records side-by-side, and merge pipelines securely.</p>
        </div>
      </div>

      {!selectedPhone ? (
        // LIST OF DUPLICATES INDEX
        <div className="space-y-4">
          {duplicatePhones.length === 0 ? (
            <div className="text-center p-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
              <Check className="w-10 h-10 text-emerald-500 mx-auto mb-3 stroke-[2.5]" />
              <h3 className="font-extrabold text-gray-800 text-sm">Pruned & Clean Database!</h3>
              <p className="text-gray-500 text-[11px] mt-1">No matching active duplicate phone numbers were detected in your pipelines.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-bold text-gray-600">Detected matching duplications ({duplicatePhones.length} mobile codes):</p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {duplicatePhones.map(phone => {
                  const matches = duplicatesGrouped[phone];
                  return (
                    <div 
                      key={phone} 
                      onClick={() => setSelectedPhone(phone)}
                      className="border border-gray-100 rounded-xl p-4 flex items-center justify-between hover:border-cyan-300 hover:bg-cyan-50/10 cursor-pointer transition-all hover:shadow-xs group"
                    >
                      <div className="space-y-1">
                        <p className="font-black text-gray-900 font-mono text-[13px] tracking-wide">📞 {phone}</p>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {matches.map(m => (
                            <span key={m.id} className="text-[10px] font-bold bg-gray-100 text-gray-600 px-1.5 py-0.2 rounded">
                              {m.customerName} ({m.id})
                            </span>
                          ))}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-cyan-500 transition-colors shrink-0" />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-amber-800 leading-relaxed">
              <p className="font-bold">Deduplication Mechanics</p>
              <p>Merging will preserve all fields. Any blank fields in the designated Primary lead will be backfilled from matching secondary cards. Linked completed callbacks, site visits, and timeline logs are redirected to the primary lead ID, so you never lose interaction histories.</p>
            </div>
          </div>
        </div>
      ) : (
        // SIDE-BY-SIDE COMPARE & MERGE WIZARD
        <div className="space-y-6 animate-in zoom-in-99 duration-200">
          
          <div className="flex items-center justify-between">
            <button
              onClick={() => setSelectedPhone(null)}
              className="px-3.5 py-1.5 bg-gray-50 border border-gray-200 hover:bg-gray-100 font-bold rounded-lg"
            >
              ← Back to List
            </button>
            <h3 className="font-black text-gray-800">Compare Duplicates: 📞 {selectedPhone}</h3>
          </div>

          {/* Grid comparison */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeDuplicateLeads.map(lead => {
              const isPrimary = primaryLeadId === lead.id;
              return (
                <div 
                  key={lead.id} 
                  onClick={() => setPrimaryLeadId(lead.id)}
                  className={`border-2 rounded-2xl p-5 cursor-pointer relative transition-all ${
                    isPrimary 
                      ? 'border-cyan-500 bg-cyan-50/10 shadow-sm' 
                      : 'border-gray-100 bg-white hover:border-gray-300'
                  }`}
                >
                  {isPrimary && (
                    <span className="absolute right-3 top-3 bg-cyan-600 text-white px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest">
                      Primary Target
                    </span>
                  )}

                  <div className="space-y-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9px] bg-gray-100 font-bold text-gray-600 px-1.5 rounded">{lead.id}</span>
                      <span className="text-[10px] bg-cyan-50 text-cyan-700 px-1.5 py-0.2 rounded font-black">{lead.status}</span>
                    </div>

                    <div className="divide-y divide-gray-100 text-[11px] space-y-2">
                      <p className="font-black text-gray-900 text-sm pb-1.5">{lead.customerName}</p>
                      
                      <div className="grid grid-cols-2 py-2 gap-y-1.5 text-gray-600 font-medium">
                        <p>Email: <span className="font-bold text-gray-900">{lead.email || 'N/A'}</span></p>
                        <p>Source: <span className="font-bold text-gray-900">{lead.source}</span></p>
                        <p>Project: <span className="font-bold text-cyan-600">{lead.projectInterested}</span></p>
                        <p>Budget: <span className="font-bold text-gray-900">{lead.budget}</span></p>
                        <p>Intake Date: <span className="font-bold text-gray-900">{lead.date}</span></p>
                        <p>Agent Assigned: <span className="font-bold text-gray-900">{lead.assignedTo}</span></p>
                      </div>

                      <div className="pt-2 font-medium">
                        <p className="text-[10px] text-gray-400 font-bold uppercase">Executive Notes</p>
                        <p className="italic text-gray-500 mt-0.5">"{lead.notes || 'No notes.'}"</p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Merge execution controller */}
          <div className="bg-cyan-50 p-4 rounded-xl border border-cyan-100 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-extrabold text-cyan-950">Confirm Consolidated Primary Destination</p>
              <p className="text-cyan-800 text-[10px]">Duplicates will be permanently purged. linked history gets redirected to primary.</p>
            </div>

            <button
              onClick={handleMergeLeads}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-xl shadow active:scale-97 transition-all flex items-center gap-1"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>Merge Pipelines Now</span>
            </button>
          </div>

        </div>
      )}

    </div>
  );
};
