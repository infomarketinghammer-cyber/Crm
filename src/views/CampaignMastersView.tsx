/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { DataTable } from '../components/DataTable';
import { FormModal } from '../components/FormModal';
import { 
  Tv, 
  FileSpreadsheet, 
  HelpCircle, 
  Edit2, 
  Trash2, 
  ToggleLeft, 
  ToggleRight, 
  Info,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface CampaignMastersViewProps {
  viewId: 'campaign/media' | 'campaign/agency' | 'campaign/sources';
  onViewChange: (viewId: string) => void;
}

export const CampaignMastersView: React.FC<CampaignMastersViewProps> = ({ viewId, onViewChange }) => {
  const { state, addRecord, updateRecord, deleteRecord, showToast } = useCRM();
  
  // Modal & form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any>(null);
  
  // Generic form values object
  const [formValues, setFormValues] = useState<Record<string, any>>({});

  // 1. Identify which master configuration we are managing
  const config = React.useMemo(() => {
    switch (viewId) {
      case 'campaign/media':
        return {
          collection: 'masters_media' as const,
          title: 'Media Channel Directory',
          description: 'Manage marketing media outlets, advertising boards, and publishing platforms used in marketing campaigns.',
          icon: Tv,
          color: 'text-cyan-600 bg-cyan-50 border-cyan-100',
          fields: [
            { key: 'name', label: 'Media Outlet Name', type: 'text', required: true, placeholder: 'e.g. Times of India, Radio Mirchi' },
            { 
              key: 'mediaType', 
              label: 'Media Type Category', 
              type: 'select', 
              required: true, 
              options: ['Print', 'Digital', 'Outdoor', 'Radio', 'TV'] 
            },
            { key: 'contactPerson', label: 'Representative / Contact Person', type: 'text', required: false, placeholder: 'e.g. Sonal Sharma' },
            { key: 'phone', label: 'Contact Phone Number', type: 'text', required: false, placeholder: 'e.g. +91 98765 43210' }
          ],
          searchKeys: ['name', 'mediaType', 'contactPerson']
        };
      case 'campaign/agency':
        return {
          collection: 'masters_agency' as const,
          title: 'Ad Agency Partners',
          description: 'Configure external advertising agencies, creative houses, and digital agencies along with contract commission percentages.',
          icon: FileSpreadsheet,
          color: 'text-purple-600 bg-purple-50 border-purple-100',
          fields: [
            { key: 'name', label: 'Agency Partner Name', type: 'text', required: true, placeholder: 'e.g. Ogilvy India' },
            { key: 'contactPerson', label: 'Account Manager Name', type: 'text', required: true, placeholder: 'e.g. Rajesh Kumar' },
            { key: 'phone', label: 'Contact Phone Number', type: 'text', required: true, placeholder: 'e.g. +91 99000 12345' },
            { key: 'email', label: 'Agency Email Address', type: 'email', required: false, placeholder: 'e.g. contact@agency.com' },
            { key: 'commission', label: 'Commission Percentage (%)', type: 'number', required: true, placeholder: 'e.g. 2.5' }
          ],
          searchKeys: ['name', 'contactPerson', 'email']
        };
      case 'campaign/sources':
        return {
          collection: 'masters_sourceOfInformation' as const,
          title: 'Lead Information Sources',
          description: 'Manage customer-facing source options (e.g. Newspaper, Google Ads, MagicBricks) shown in the New Enquiry form.',
          icon: HelpCircle,
          color: 'text-amber-600 bg-amber-50 border-amber-100',
          fields: [
            { key: 'name', label: 'Information Source Name', type: 'text', required: true, placeholder: 'e.g. Walk-in, Housing.com' }
          ],
          searchKeys: ['name']
        };
    }
  }, [viewId]);

  // Extract records from state safely
  const records = (state[config.collection] as any[]) || [];

  // Table columns definition
  const columns = React.useMemo(() => {
    const cols: any[] = [
      {
        key: 'name',
        label: viewId === 'campaign/sources' ? 'Source Channel' : 'Company/Channel Name',
        sortable: true,
        render: (row: any) => (
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${row.isActive ? 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]' : 'bg-gray-300'}`} />
            <span className="font-extrabold text-gray-900 text-xs sm:text-sm">{row.name}</span>
          </div>
        )
      }
    ];

    // Media-specific columns
    if (viewId === 'campaign/media') {
      cols.push(
        {
          key: 'mediaType',
          label: 'Type',
          sortable: true,
          render: (row: any) => (
            <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${
              row.mediaType === 'Digital' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
              row.mediaType === 'Print' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
              row.mediaType === 'Outdoor' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
              row.mediaType === 'Radio' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
              'bg-teal-50 text-teal-700 border border-teal-100'
            }`}>
              {row.mediaType}
            </span>
          )
        },
        {
          key: 'contactPerson',
          label: 'Contact Rep',
          sortable: true,
          render: (row: any) => (
            <div className="text-xs text-gray-700 font-medium">
              <p className="font-semibold text-gray-900">{row.contactPerson || '—'}</p>
              <p className="text-[10px] text-gray-400 font-mono font-bold">{row.phone || ''}</p>
            </div>
          )
        }
      );
    }

    // Agency-specific columns
    if (viewId === 'campaign/agency') {
      cols.push(
        {
          key: 'contactPerson',
          label: 'Account Manager',
          sortable: true,
          render: (row: any) => (
            <div className="text-xs text-gray-700">
              <p className="font-semibold text-gray-900">{row.contactPerson}</p>
              <p className="text-[10px] text-gray-400 font-mono font-bold">{row.phone}</p>
            </div>
          )
        },
        {
          key: 'email',
          label: 'Email Address',
          sortable: true,
          render: (row: any) => <span className="text-xs font-mono font-semibold text-gray-600">{row.email || '—'}</span>
        },
        {
          key: 'commission',
          label: 'Commission Rate',
          sortable: true,
          render: (row: any) => (
            <span className="px-2 py-0.5 bg-purple-50 text-purple-700 border border-purple-150 rounded text-xs font-extrabold">
              {row.commission}%
            </span>
          )
        }
      );
    }

    // Active Toggle & Action buttons
    cols.push(
      {
        key: 'isActive',
        label: 'Status Toggle',
        sortable: true,
        render: (row: any) => (
          <button
            onClick={() => {
              updateRecord(config.collection, row.id, { isActive: !row.isActive });
              showToast(
                `${row.name} is now ${!row.isActive ? 'Active' : 'Deactivated'}`,
                !row.isActive ? 'success' : 'info'
              );
            }}
            className="flex items-center gap-1.5 focus:outline-none"
            title={row.isActive ? 'Click to deactivate' : 'Click to activate'}
          >
            {row.isActive ? (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-150 hover:bg-emerald-100 transition-colors">
                <ToggleRight className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>ACTIVE</span>
              </span>
            ) : (
              <span className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100 transition-colors">
                <ToggleLeft className="w-4 h-4 text-gray-400 shrink-0" />
                <span>INACTIVE</span>
              </span>
            )}
          </button>
        )
      },
      {
        key: 'actions',
        label: 'Actions',
        render: (row: any) => (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setEditingRecord(row);
                // Pre-populate fields
                const vals: Record<string, any> = {};
                config.fields.forEach(f => {
                  vals[f.key] = row[f.key] !== undefined ? row[f.key] : '';
                });
                setFormValues(vals);
                setIsModalOpen(true);
              }}
              className="p-1.5 bg-gray-50 text-gray-600 border border-gray-150 hover:bg-cyan-50 hover:text-cyan-600 hover:border-cyan-200 rounded transition-all"
              title="Edit Details"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                if (confirm(`Are you sure you want to delete "${row.name}" from the ${config.title}?`)) {
                  deleteRecord(config.collection, row.id);
                  showToast('Record deleted permanently', 'error');
                }
              }}
              className="p-1.5 bg-gray-50 text-gray-400 border border-gray-150 hover:bg-red-50 hover:text-red-600 hover:border-red-200 rounded transition-all"
              title="Delete Permanently"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )
      }
    );

    return cols;
  }, [viewId, config]);

  const handleOpenAdd = () => {
    setEditingRecord(null);
    const initialVals: Record<string, any> = {};
    config.fields.forEach(f => {
      initialVals[f.key] = f.type === 'select' ? f.options?.[0] || '' : '';
    });
    setFormValues(initialVals);
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    let isValid = true;
    config.fields.forEach(f => {
      if (f.required && (formValues[f.key] === undefined || formValues[f.key] === '')) {
        showToast(`${f.label} is required`, 'error');
        isValid = false;
      }
    });
    if (!isValid) return;

    const recordData = {
      ...formValues,
      // Always coerce numeric commission
      commission: formValues.commission !== undefined ? Number(formValues.commission) : undefined
    };

    if (editingRecord) {
      updateRecord(config.collection, editingRecord.id, recordData);
      showToast('Record updated successfully', 'success');
    } else {
      addRecord(config.collection, {
        ...recordData,
        id: `m-rec-${Math.random().toString(36).substr(2, 9)}`,
        isActive: true,
        createdOn: new Date().toISOString().split('T')[0]
      });
      showToast('New record added successfully', 'success');
    }
    
    setIsModalOpen(false);
  };

  const activeCount = records.filter(r => r.isActive).length;
  const inactiveCount = records.length - activeCount;

  return (
    <div className="space-y-6">
      {/* Visual Banner Header */}
      <div className="bg-white p-6 sm:p-7 rounded-2xl border border-gray-150 shadow-3xs relative overflow-hidden flex flex-col md:flex-row gap-5 justify-between md:items-center">
        <div className="space-y-2 max-w-2xl relative z-10">
          <div className="flex items-center gap-2.5">
            <span className={`p-2 rounded-xl border ${config.color}`}>
              {React.createElement(config.icon, { className: 'w-5 h-5 shrink-0' })}
            </span>
            <span className="text-[10px] font-black tracking-widest text-cyan-600 uppercase">CAMPAIGN SYSTEM MASTERS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-gray-950 uppercase tracking-tight leading-none pt-1">
            {config.title}
          </h2>
          <p className="text-xs text-gray-500 leading-relaxed font-semibold">
            {config.description}
          </p>
        </div>

        {/* Dynamic Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0 relative z-10">
          <div className="bg-gray-50 border border-gray-200/60 p-3 rounded-xl text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase">Total Entries</p>
            <p className="text-lg font-black text-gray-900 mt-0.5">{records.length}</p>
          </div>
          <div className="bg-emerald-50/60 border border-emerald-150 p-3 rounded-xl text-center">
            <p className="text-[10px] font-bold text-emerald-500 uppercase">Active</p>
            <p className="text-lg font-black text-emerald-700 mt-0.5">{activeCount}</p>
          </div>
          <div className="bg-amber-50/60 border border-amber-150 p-3 rounded-xl text-center col-span-2 sm:col-span-1">
            <p className="text-[10px] font-bold text-amber-500 uppercase">Inactive</p>
            <p className="text-lg font-black text-amber-700 mt-0.5">{inactiveCount}</p>
          </div>
        </div>

        {/* Backdrop decorative accent */}
        <div className="absolute right-0 top-0 w-32 h-32 bg-cyan-100/10 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Primary Data Table Section */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-3xs overflow-hidden">
        <div className="p-1">
          <DataTable
            data={records}
            columns={columns}
            searchPlaceholder={`Search within ${config.title}...`}
            searchKeys={config.searchKeys as any[]}
            onAddNew={handleOpenAdd}
            addNewLabel={`Add New Entry`}
            exportFileName={`master_${viewId.replace('/', '_')}`}
          />
        </div>
      </div>

      {/* Inline Help Box */}
      <div className="bg-cyan-50/40 border border-cyan-150 p-4.5 rounded-2xl flex gap-3 text-xs leading-relaxed text-cyan-800">
        <Info className="w-4 h-4 shrink-0 text-cyan-600 mt-0.5" />
        <div className="space-y-1">
          <p className="font-extrabold text-cyan-950 uppercase tracking-wider text-[10px]">Dynamic CRM Live Sync Enabled</p>
          <p className="font-semibold text-cyan-800/90">
            Changes made in this directory are synchronized globally in real-time. Active channels and agencies will immediately appear as selections in active Marketing Campaigns, Media Bills, and New Intake forms.
          </p>
        </div>
      </div>

      {/* Record Creation & Edit Modal */}
      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingRecord ? `Edit Directory Record` : `Add Directory Entry`}
        onSave={handleSave}
        saveLabel={editingRecord ? 'Save Changes' : 'Create Entry'}
      >
        <div className="space-y-4">
          {config.fields.map((f) => (
            <div key={f.key} className="space-y-1.5 text-xs">
              <label className="text-[10px] font-black uppercase text-gray-400 tracking-wider flex items-center gap-1">
                <span>{f.label}</span>
                {f.required && <span className="text-red-500 font-bold">*</span>}
              </label>

              {f.type === 'select' ? (
                <select
                  value={formValues[f.key] || ''}
                  onChange={(e) => setFormValues({ ...formValues, [f.key]: e.target.value })}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                >
                  {f.options?.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : (
                <input
                  type={f.type === 'number' ? 'number' : f.type === 'email' ? 'email' : 'text'}
                  step={f.type === 'number' ? '0.01' : undefined}
                  required={f.required}
                  placeholder={f.placeholder}
                  value={formValues[f.key] !== undefined ? formValues[f.key] : ''}
                  onChange={(e) => setFormValues({ 
                    ...formValues, 
                    [f.key]: f.type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value 
                  })}
                  className="w-full px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
                />
              )}
            </div>
          ))}
        </div>
      </FormModal>
    </div>
  );
};
