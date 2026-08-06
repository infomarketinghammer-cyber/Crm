/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { Enquiry } from '../types';
import { DataTable } from '../components/DataTable';

// Import our newly created modular sub-components
import { NewEnquiryForm } from '../components/enquiry/NewEnquiryForm';
import { LeadDetailView } from '../components/enquiry/LeadDetailView';
import { PendingFollowups } from '../components/enquiry/PendingFollowups';
import { SiteVisits } from '../components/enquiry/SiteVisits';
import { ImportEnquiry } from '../components/enquiry/ImportEnquiry';
import { DuplicateLeads } from '../components/enquiry/DuplicateLeads';
import { CallBrowse } from '../components/enquiry/CallBrowse';
import { EnquiryAllocation } from '../components/enquiry/EnquiryAllocation';
import { QuotationWizardView } from './QuotationWizardView';

import { 
  Users, Plus, Search, Filter, Phone, Trash2, Sliders, TrendingUp, 
  Award, ShieldAlert, Star, MessageSquare, Info, ChevronRight, X
} from 'lucide-react';

interface EnquiryViewProps {
  subTab: string;
  viewId?: string;
  onViewChange?: (viewId: string) => void;
}

export const EnquiryView: React.FC<EnquiryViewProps> = ({ subTab, viewId, onViewChange }) => {
  const { state, updateRecord, deleteRecord, showToast, hasPermission } = useCRM();

  // Active Lead View state
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Consume global search lead selection
  React.useEffect(() => {
    const searchLeadId = localStorage.getItem('estatepro_search_lead_id');
    if (searchLeadId) {
      setSelectedLeadId(searchLeadId);
      localStorage.removeItem('estatepro_search_lead_id');
    }
  }, [subTab]);

  // All Enquiries Filter state
  const [filterStage, setFilterStage] = useState('');
  const [filterContactType, setFilterContactType] = useState('');
  const [filterSource, setFilterSource] = useState('');
  const [filterProject, setFilterProject] = useState('');
  const [filterAssigned, setFilterAssigned] = useState('');
  const [filterDateRange, setFilterDateRange] = useState('');

  // Delete lead state
  const [leadToDelete, setLeadToDelete] = useState<string | null>(null);

  // Handle lead deletion with soft deactivation
  const handleDeleteLead = (id: string) => {
    setLeadToDelete(id);
  };

  const confirmDeleteLead = () => {
    if (leadToDelete) {
      deleteRecord('enquiries', leadToDelete);
      showToast('Lead records deleted permanently.', 'success');
      setLeadToDelete(null);
    }
  };

  // Filter enquiries for Sales Executives to only show what is assigned to them
  const accessibleEnquiries = useMemo(() => {
    if (state.currentUser?.role === 'Sales Executive') {
      return state.enquiries.filter(e => e.assignedTo === state.currentUser?.name);
    }
    return state.enquiries;
  }, [state.enquiries, state.currentUser]);

  // 3.2: Filter and process "All Enquiries" list
  const filteredEnquiries = useMemo(() => {
    return accessibleEnquiries.filter(e => {
      if (filterStage && e.status !== filterStage) return false;
      if (filterContactType && e.contactType !== filterContactType) return false;
      if (filterSource && e.source !== filterSource) return false;
      if (filterProject && e.projectInterested !== filterProject) return false;
      if (filterAssigned && e.assignedTo !== filterAssigned) return false;
      if (filterDateRange && e.date !== filterDateRange) return false;
      return true;
    });
  }, [accessibleEnquiries, filterStage, filterContactType, filterSource, filterProject, filterAssigned, filterDateRange]);

  // Unique lists for dropdown filters
  const uniqueStages = useMemo(() => Array.from(new Set(accessibleEnquiries.map(e => e.status))), [accessibleEnquiries]);
  const uniqueSources = useMemo(() => Array.from(new Set(accessibleEnquiries.map(e => e.source))), [accessibleEnquiries]);
  const uniqueProjects = useMemo(() => Array.from(new Set(accessibleEnquiries.map(e => e.projectInterested))), [accessibleEnquiries]);
  const uniqueAgents = useMemo(() => Array.from(new Set(accessibleEnquiries.map(e => e.assignedTo))), [accessibleEnquiries]);

  // 3.1: Trigger Followup redirection
  const handleViewFollowups = (leadId?: string) => {
    if (onViewChange) {
      onViewChange(leadId ? `enquiry/followups?leadId=${leadId}` : 'enquiry/followups');
    }
  };

  // ANALYSIS ANALYTICS COMPONENT
  const renderAnalysis = () => {
    const totalCount = accessibleEnquiries.length;
    const hotCount = accessibleEnquiries.filter(e => e.contactType === 'Hot').length;
    const warmCount = accessibleEnquiries.filter(e => e.contactType === 'Warm').length;
    const coldCount = accessibleEnquiries.filter(e => e.contactType === 'Cold').length;
    
    // Stage counts
    const stageMap: Record<string, number> = {};
    accessibleEnquiries.forEach(e => {
      stageMap[e.status] = (stageMap[e.status] || 0) + 1;
    });

    return (
      <div className="space-y-6 animate-in fade-in duration-300 text-xs">
        {/* Metric summary boxes */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-2">
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Aggregate Enquiries</p>
            <p className="text-3xl font-black text-slate-900 font-mono">{totalCount}</p>
            <p className="text-[10px] font-bold text-cyan-600">Total pipeline records</p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-2">
            <p className="text-[10px] font-black text-rose-500 uppercase tracking-widest">Hot leads</p>
            <p className="text-3xl font-black text-rose-600 font-mono">{hotCount}</p>
            <p className="text-[10px] font-bold text-rose-500">Immediate purchase intent</p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-2">
            <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest">Warm leads</p>
            <p className="text-3xl font-black text-amber-600 font-mono">{warmCount}</p>
            <p className="text-[10px] font-bold text-amber-50">Nurturing callbacks</p>
          </div>

          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs space-y-2">
            <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">Conversions</p>
            <p className="text-3xl font-black text-indigo-600 font-mono">
              {state.enquiries.filter(e => e.status === 'Booked').length}
            </p>
            <p className="text-[10px] font-bold text-indigo-500">Completed bookings</p>
          </div>
        </div>

        {/* Visual Charts simulation */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stage Conversion Distribution */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
            <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Stage Conversion Funnel</h3>
            
            <div className="space-y-3 pt-2">
              {Object.keys(stageMap).map(stage => {
                const count = stageMap[stage];
                const pct = totalCount > 0 ? (count / totalCount) * 100 : 0;
                return (
                  <div key={stage} className="space-y-1">
                    <div className="flex justify-between font-bold text-gray-700">
                      <span>{stage}</span>
                      <span className="font-mono">{count} ({Math.round(pct)}%)</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div className="bg-cyan-600 h-full rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sourcing Channel Performance */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4">
            <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Lead Temp Temperature Analysis</h3>
            <div className="flex flex-col items-center justify-center p-6 space-y-4">
              
              <div className="flex items-center gap-6 w-full max-w-xs">
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between font-bold text-rose-600 border-l-4 border-rose-500 pl-2">
                    <span>Hot</span>
                    <span className="font-mono">{hotCount}</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-amber-600 border-l-4 border-amber-500 pl-2">
                    <span>Warm</span>
                    <span className="font-mono">{warmCount}</span>
                  </div>
                  <div className="flex items-center justify-between font-bold text-indigo-600 border-l-4 border-indigo-500 pl-2">
                    <span>Cold</span>
                    <span className="font-mono">{coldCount}</span>
                  </div>
                </div>

                <div className="w-24 h-24 rounded-full border-8 border-cyan-500/10 flex items-center justify-center relative">
                  <p className="text-center">
                    <span className="text-xl font-black text-cyan-700 font-mono">{Math.round((hotCount / (totalCount || 1)) * 100)}%</span>
                    <br />
                    <span className="text-[8px] font-black text-gray-400">HOT RATE</span>
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    );
  };

  // If a specific lead is selected, render the 360 Lead Detail page
  if (selectedLeadId) {
    return (
      <LeadDetailView 
        leadId={selectedLeadId} 
        onBack={() => setSelectedLeadId(null)} 
        onViewChange={onViewChange}
      />
    );
  }

  return (
    <div className="space-y-6">
      
      {/* Tab Routing Router switches */}
      {subTab === 'new' && (
        <NewEnquiryForm 
          onSuccess={() => {
            if (onViewChange) onViewChange('enquiry/all');
          }}
          onViewFollowups={handleViewFollowups}
          onCancel={() => {
            if (onViewChange) onViewChange('enquiry/all');
          }}
        />
      )}

      {subTab === 'followups' && <PendingFollowups viewId={viewId} />}

      {subTab === 'quotation' && (
        <QuotationWizardView 
          onBackToGrid={() => onViewChange?.('enquiry/all')} 
        />
      )}

      {subTab === 'site-visits' && <SiteVisits />}

      {subTab === 'import' && <ImportEnquiry />}

      {subTab === 'duplicates' && <DuplicateLeads />}

      {subTab === 'call-browse' && <CallBrowse />}

      {subTab === 'allocation' && <EnquiryAllocation />}

      {subTab === 'analysis' && renderAnalysis()}

      {subTab === 'all' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          
          {/* Custom filters panel */}
          <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-black text-gray-900 tracking-tight">
              <Filter className="w-4 h-4 text-cyan-500" />
              <span>Multi-attribute Segment Filters</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-6 gap-3 text-xs">
              {/* Stage Filter */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Lead Stage</label>
                <select
                  value={filterStage}
                  onChange={(e) => setFilterStage(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">All Stages</option>
                  {uniqueStages.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              {/* Contact Type Filter */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Heat Grade</label>
                <select
                  value={filterContactType}
                  onChange={(e) => setFilterContactType(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">All Temps</option>
                  <option value="Hot">Hot</option>
                  <option value="Warm">Warm</option>
                  <option value="Cold">Cold</option>
                </select>
              </div>

              {/* Sourcing Channel */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Sourcing Channel</label>
                <select
                  value={filterSource}
                  onChange={(e) => setFilterSource(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">All Sources</option>
                  {uniqueSources.map(src => (
                    <option key={src} value={src}>{src}</option>
                  ))}
                </select>
              </div>

              {/* Target Project */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Target Project</label>
                <select
                  value={filterProject}
                  onChange={(e) => setFilterProject(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">All Projects</option>
                  {uniqueProjects.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Assigned Desk */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Sales Executive</label>
                <select
                  value={filterAssigned}
                  onChange={(e) => setFilterAssigned(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="">All Executives</option>
                  {uniqueAgents.map(ag => (
                    <option key={ag} value={ag}>{ag}</option>
                  ))}
                </select>
              </div>

              {/* Date Filter */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] font-bold text-gray-400 uppercase">Intake Date</label>
                  {filterDateRange && (
                    <button onClick={() => setFilterDateRange('')} className="text-[9px] text-red-500 font-bold hover:underline">Clear</button>
                  )}
                </div>
                <input
                  type="date"
                  value={filterDateRange}
                  onChange={(e) => setFilterDateRange(e.target.value)}
                  className="w-full px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Enquiries data table list view */}
          <div className="h-full">
            <DataTable<Enquiry>
              data={filteredEnquiries}
              columns={[
                {
                  key: 'id',
                  label: 'Lead ID',
                  sortable: true,
                  render: (row) => (
                    <span className="font-mono font-bold text-[10px] bg-gray-100 px-1.5 py-0.5 rounded text-gray-600">
                      {row.id}
                    </span>
                  ),
                },
                {
                  key: 'customerName',
                  label: 'Client Contact Fullname',
                  sortable: true,
                  render: (row) => (
                    <div className="space-y-0.5 cursor-pointer" onClick={() => setSelectedLeadId(row.id)}>
                      <p className="font-black text-gray-900 text-xs hover:text-cyan-600 hover:underline">{row.customerName}</p>
                      <p className="text-[9px] text-gray-400 font-bold uppercase">{row.email || 'No email registered'}</p>
                    </div>
                  ),
                },
                {
                  key: 'phone',
                  label: 'Primary Phone',
                  render: (row) => (
                    <a
                      href={`tel:${row.phone}`}
                      className="text-cyan-600 font-extrabold hover:underline font-mono text-[11px] flex items-center gap-1"
                    >
                      <span>📞</span>
                      <span>{row.phone}</span>
                    </a>
                  ),
                },
                {
                  key: 'projectInterested',
                  label: 'Project Interest',
                  sortable: true,
                  render: (row) => (
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-cyan-700">{row.projectInterested}</p>
                      <p className="text-[10px] text-gray-400 font-bold uppercase">{row.unitType || '3 BHK'}</p>
                    </div>
                  ),
                },
                {
                  key: 'budget',
                  label: 'Budget Bracket',
                  sortable: true,
                },
                {
                  key: 'contactType',
                  label: 'Temp Rating',
                  render: (row) => (
                    <span className={`text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      row.contactType === 'Hot' ? 'bg-rose-50 text-rose-600 border border-rose-100' :
                      row.contactType === 'Warm' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                      'bg-sky-50 text-sky-600 border border-sky-100'
                    }`}>
                      {row.contactType || 'Warm'}
                    </span>
                  ),
                },
                {
                  key: 'status',
                  label: 'Pipeline Stage',
                  sortable: true,
                  render: (row) => (
                    <span className="text-[10px] font-black uppercase bg-cyan-50 border border-cyan-100 text-cyan-700 px-2.5 py-0.5 rounded">
                      {row.status}
                    </span>
                  ),
                },
                {
                  key: 'assignedTo',
                  label: 'Desk executive',
                  sortable: true,
                },
                {
                  key: 'date',
                  label: 'Intake Date',
                  sortable: true,
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (row) => (
                    <div className="flex justify-end gap-1.5">
                      <button
                        onClick={() => setSelectedLeadId(row.id)}
                        className="p-1 text-cyan-600 hover:bg-cyan-50 border border-cyan-100 rounded-lg"
                        title="360° Profile Details"
                      >
                        👁️
                      </button>
                      {hasPermission('enquiry', 'delete') && (
                        <button
                          onClick={() => handleDeleteLead(row.id)}
                          className="p-1 text-rose-600 hover:bg-rose-50 border border-rose-100 rounded-lg"
                          title="Purge Lead"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ),
                },
              ]}
              searchPlaceholder="Quick search name, ID, or phone..."
              searchKeys={['customerName', 'id', 'phone']}
              onAddNew={onViewChange && hasPermission('enquiry', 'add') ? () => onViewChange('enquiry/new') : undefined}
              addNewLabel="New Lead Registry"
              exportFileName={hasPermission('enquiry', 'export') ? "estate_leads_registry" : undefined}
            />
          </div>
        </div>
      )}

      {/* Custom React Delete Confirmation Dialog */}
      {leadToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setLeadToDelete(null)}
            className="fixed inset-0 bg-gray-900/45 backdrop-blur-xs"
          />
          <div className="relative bg-white rounded-xl shadow-2xl border border-gray-150 p-6 max-w-sm w-full z-50 text-center animate-in scale-in duration-200">
            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 animate-bounce" />
            </div>
            <h3 className="text-lg font-extrabold text-gray-900">Delete Lead Record?</h3>
            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              Are you sure you want to permanently delete lead <strong className="text-gray-900">"{leadToDelete}"</strong>? This will purge all associated activity timelines and logs. This action is irreversible.
            </p>
            <div className="flex gap-2.5 mt-6">
              <button
                onClick={() => setLeadToDelete(null)}
                className="w-1/2 px-4 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDeleteLead}
                className="w-1/2 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
