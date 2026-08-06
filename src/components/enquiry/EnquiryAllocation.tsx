/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Check, RefreshCw, Sliders, CheckSquare, Square, ShieldAlert,
  ArrowRight, Search, Play, UserCheck, AlertCircle, Info
} from 'lucide-react';

export const EnquiryAllocation: React.FC = () => {
  const { state, updateRecord, showToast } = useCRM();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [selectedAgent, setSelectedAgent] = useState('');

  // 1. Identify unassigned leads or leads assigned to "System" or blank
  const unassignedLeads = useMemo(() => {
    return state.enquiries.filter(e => {
      const isUnassigned = !e.assignedTo || e.assignedTo === 'Unassigned' || e.assignedTo === 'System';
      if (!isUnassigned) return false;

      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const clientMatch = e.customerName.toLowerCase().includes(term);
        const projectMatch = e.projectInterested.toLowerCase().includes(term);
        if (!clientMatch && !projectMatch) return false;
      }

      return true;
    });
  }, [state.enquiries, searchTerm]);

  // 2. Active Sales Executives list with current load counter (count of active open leads)
  const executivesWithLoad = useMemo(() => {
    const executives = state.users.filter(u => u.role === 'Sales Executive' && u.status === 'Active');

    return executives.map(exec => {
      // Count open leads assigned to this executive (status not Booked and not Lost)
      const openCount = state.enquiries.filter(e => 
        e.assignedTo === exec.name && e.status !== 'Booked' && e.status !== 'Lost'
      ).length;

      return {
        ...exec,
        openCount
      };
    });
  }, [state.users, state.enquiries]);

  // Toggle selection checkbox for a lead
  const handleToggleLeadSelection = (id: string) => {
    if (selectedLeadIds.includes(id)) {
      setSelectedLeadIds(selectedLeadIds.filter(item => item !== id));
    } else {
      setSelectedLeadIds([...selectedLeadIds, id]);
    }
  };

  // Select/Unselect All visible unassigned leads
  const handleToggleSelectAll = () => {
    if (selectedLeadIds.length === unassignedLeads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(unassignedLeads.map(l => l.id));
    }
  };

  // Perform bulk manual assignment to selected agent
  const handleBulkAssign = () => {
    if (selectedLeadIds.length === 0) {
      showToast('Please select at least one unassigned lead', 'error');
      return;
    }
    if (!selectedAgent) {
      showToast('Please select a target executive for allotment', 'error');
      return;
    }

    selectedLeadIds.forEach(id => {
      const lead = state.enquiries.find(e => e.id === id);
      if (lead) {
        const updatedLead: Enquiry = {
          ...lead,
          assignedTo: selectedAgent,
          timeline: [
            ...(lead.timeline || []),
            {
              id: Math.random().toString(36).substring(2, 9),
              type: 'allocation',
              title: 'Lead Allocated Manually',
              description: `Lead allocated to Sales Executive: ${selectedAgent}.`,
              timestamp: new Date().toISOString(),
              user: state.currentUser?.name || 'System'
            }
          ]
        };
        updateRecord('enquiries', updatedLead);
      }
    });

    showToast(`Successfully assigned ${selectedLeadIds.length} leads to ${selectedAgent}!`, 'success');
    setSelectedLeadIds([]);
    setSelectedAgent('');
  };

  // Perform round robin automatic distribution
  const handleRoundRobinAllocate = () => {
    if (selectedLeadIds.length === 0) {
      showToast('Please select at least one unassigned lead', 'error');
      return;
    }
    if (executivesWithLoad.length === 0) {
      showToast('No active Sales Executives available in database for round-robin', 'error');
      return;
    }

    // Distribute selectedLeadIds equally among active executives
    selectedLeadIds.forEach((id, index) => {
      const execIndex = index % executivesWithLoad.length;
      const targetExec = executivesWithLoad[execIndex];

      const lead = state.enquiries.find(e => e.id === id);
      if (lead && targetExec) {
        const updatedLead: Enquiry = {
          ...lead,
          assignedTo: targetExec.name,
          timeline: [
            ...(lead.timeline || []),
            {
              id: Math.random().toString(36).substring(2, 9),
              type: 'allocation',
              title: 'Auto Distributed (Round-Robin)',
              description: `Allotted to agent ${targetExec.name} via auto load-balancing balancer.`,
              timestamp: new Date().toISOString(),
              user: state.currentUser?.name || 'System'
            }
          ]
        };
        updateRecord('enquiries', updatedLead);
      }
    });

    showToast(`Distributed ${selectedLeadIds.length} leads equally among ${executivesWithLoad.length} active executives!`, 'success');
    setSelectedLeadIds([]);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 animate-in fade-in duration-300 text-xs shadow-xs max-w-4xl mx-auto">
      
      {/* Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-500 shrink-0" />
            <span>Load-Balanced Lead Distributor</span>
          </h2>
          <p className="text-xs text-gray-400">Allocate inbound walk-ins and web-leads to sales desks manually, or let the round-robin balance executive workloads.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left column: Unallocated checklist */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <h3 className="font-extrabold text-gray-800 text-sm flex items-center gap-1.5">
              <span>Unassigned pipeline leads</span>
              <span className="bg-cyan-50 border border-cyan-100 px-1.5 py-0.2 rounded font-mono font-bold text-[9px] text-cyan-600">{unassignedLeads.length} remaining</span>
            </h3>

            {/* Check/uncheck toggle */}
            {unassignedLeads.length > 0 && (
              <button
                onClick={handleToggleSelectAll}
                className="text-cyan-600 font-extrabold text-[10px] hover:underline"
              >
                {selectedLeadIds.length === unassignedLeads.length ? 'Deselect All' : 'Select All'}
              </button>
            )}
          </div>

          <div className="relative max-w-xs">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2.5" />
            <input
              type="text"
              placeholder="Search unassigned..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-gray-50 border border-gray-200 pl-8 pr-3 py-1.5 rounded-lg font-semibold focus:outline-none w-full"
            />
          </div>

          {/* List display */}
          <div className="border border-gray-100 rounded-xl max-h-[350px] overflow-y-auto text-xs divide-y divide-gray-50">
            {unassignedLeads.length === 0 ? (
              <div className="p-12 text-center text-gray-400 font-medium">
                All leads are currently assigned to active sales desks. Outstanding pipeline efficiency!
              </div>
            ) : (
              unassignedLeads.map(lead => {
                const isSelected = selectedLeadIds.includes(lead.id);
                return (
                  <div 
                    key={lead.id} 
                    onClick={() => handleToggleLeadSelection(lead.id)}
                    className={`p-3.5 flex items-center justify-between hover:bg-gray-50/50 cursor-pointer transition-colors ${
                      isSelected ? 'bg-cyan-50/20' : ''
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5">
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-cyan-600" />
                        ) : (
                          <Square className="w-4 h-4 text-gray-300" />
                        )}
                      </div>
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-gray-900">{lead.customerName}</p>
                        <div className="flex items-center gap-1.5 text-[9px] font-bold">
                          <span className="font-mono text-cyan-600">{lead.id}</span>
                          <span className="text-gray-400 uppercase">Project: {lead.projectInterested}</span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right space-y-0.5">
                      <p className="font-bold text-gray-800">{lead.budget}</p>
                      <p className="text-[9px] text-gray-400 font-mono">{lead.date}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right column: Target agents with workload indicator */}
        <div className="lg:col-span-5 space-y-4">
          <h3 className="font-extrabold text-gray-800 text-sm">Active sales executives</h3>

          <div className="border border-gray-100 rounded-xl p-4 divide-y divide-gray-100 text-xs bg-gray-50/35 space-y-3">
            {executivesWithLoad.map(exec => {
              // Determine workload category color
              const loadColor = exec.openCount > 10 ? 'text-rose-600 font-black' : exec.openCount > 5 ? 'text-amber-600 font-bold' : 'text-emerald-600 font-black';
              return (
                <div 
                  key={exec.id} 
                  onClick={() => setSelectedAgent(exec.name)}
                  className={`py-2.5 flex items-center justify-between first:pt-0 last:pb-0 cursor-pointer p-2 rounded-lg transition-all ${
                    selectedAgent === exec.name ? 'bg-cyan-50/60 ring-1 ring-cyan-200' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-gray-900 flex items-center gap-1.5">
                      <span>{exec.name}</span>
                      {selectedAgent === exec.name && <span className="bg-cyan-600 w-1.5 h-1.5 rounded-full" />}
                    </p>
                    <p className="text-[10px] text-gray-400 font-bold uppercase">{exec.team || 'Sales Desk'}</p>
                  </div>

                  <div className="text-right space-y-0.5">
                    <p className={`font-mono text-[11px] ${loadColor}`}>{exec.openCount} leads</p>
                    <p className="text-[9px] text-gray-400 font-bold">CURRENT WORKLOAD</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Allocation controls */}
          <div className="bg-gray-50 p-4 border border-gray-100 rounded-2xl text-xs space-y-4">
            <div className="space-y-1">
              <p className="font-extrabold text-gray-800">Assign Selected Leads ({selectedLeadIds.length} Selected)</p>
              <p className="text-[10px] text-gray-400">Allot checklist entries to a designated executive manually or run round-robin balancing.</p>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                onClick={handleBulkAssign}
                disabled={selectedLeadIds.length === 0 || !selectedAgent}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-xl transition-all shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
              >
                <UserCheck className="w-4 h-4" />
                <span>Bulk Allot to Selected Rep</span>
              </button>

              <button
                onClick={handleRoundRobinAllocate}
                disabled={selectedLeadIds.length === 0}
                className="w-full py-2.5 bg-white border border-cyan-200 text-cyan-700 font-black rounded-xl hover:bg-cyan-50/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
              >
                <RefreshCw className="w-4 h-4 shrink-0" />
                <span>Auto Balance workload (Round Robin)</span>
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
