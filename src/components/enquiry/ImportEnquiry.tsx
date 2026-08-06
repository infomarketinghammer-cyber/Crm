/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../../context/CRMContext';
import { Enquiry } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, FileSpreadsheet, Check, ArrowRight, AlertTriangle, Play, Info, 
  Trash2, X, Download, AlertCircle, HelpCircle
} from 'lucide-react';

export const ImportEnquiry: React.FC = () => {
  const { state, addRecord, showToast } = useCRM();

  const [step, setStep] = useState<'upload' | 'mapping' | 'preview' | 'summary'>('upload');
  const [csvContent, setCsvContent] = useState<string[][]>([]);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [fileName, setFileName] = useState('');

  // Mapping configuration
  const [mapping, setMapping] = useState<Record<string, string>>({
    customerName: '',
    phone: '',
    email: '',
    projectInterested: '',
    budget: '',
    source: '',
    notes: ''
  });

  // Validation results
  const [validatedRows, setValidatedRows] = useState<any[]>([]);
  const [importSummary, setImportSummary] = useState({
    success: 0,
    skipped: 0,
    failedLogs: [] as string[]
  });

  // Core CRM schema fields for mapping
  const crmFields = [
    { key: 'customerName', label: 'Client / Contact Full Name *', required: true },
    { key: 'phone', label: 'Primary Mobile Phone *', required: true },
    { key: 'email', label: 'Email Address', required: false },
    { key: 'projectInterested', label: 'Target Property Interest', required: false },
    { key: 'budget', label: 'Customer Budget Range', required: false },
    { key: 'source', label: 'Enquiry Sourcing Channel', required: false },
    { key: 'notes', label: 'Customer Requirement Notes', required: false }
  ];

  // Drag and Drop files upload
  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      const rows = text.split(/\r?\n/).map(line => {
        // Simple CSV parser supporting quotes
        const matches = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
        return matches.map(val => val.replace(/^"|"$/g, '').trim());
      }).filter(row => row.length > 0 && row.some(cell => cell !== ''));

      if (rows.length < 2) {
        showToast('The CSV file does not contain enough records (header + content required).', 'error');
        return;
      }

      const headers = rows[0];
      setCsvHeaders(headers);
      setCsvContent(rows.slice(1));

      // Auto map matching header strings
      const initialMap: Record<string, string> = {};
      crmFields.forEach(f => {
        const match = headers.find(h => 
          h.toLowerCase().includes(f.key.toLowerCase()) || 
          h.toLowerCase().replace(/[^a-z]/g, '').includes(f.key.toLowerCase())
        );
        initialMap[f.key] = match || '';
      });
      setMapping(initialMap);

      setStep('mapping');
      showToast('CSV uploaded successfully! Configure column mapping.', 'success');
    };
    reader.readAsText(file);
  };

  // Run validation checks on first 10 preview rows
  const handleConfigureMapping = () => {
    if (!mapping.customerName || !mapping.phone) {
      showToast('Please map critical required fields: Full Name and Mobile Phone.', 'error');
      return;
    }

    // Get mapped indices
    const nameIdx = csvHeaders.indexOf(mapping.customerName);
    const phoneIdx = csvHeaders.indexOf(mapping.phone);
    const emailIdx = csvHeaders.indexOf(mapping.email);
    const projIdx = csvHeaders.indexOf(mapping.projectInterested);
    const budgetIdx = csvHeaders.indexOf(mapping.budget);
    const sourceIdx = csvHeaders.indexOf(mapping.source);
    const notesIdx = csvHeaders.indexOf(mapping.notes);

    const rowsCheck = csvContent.map((row, index) => {
      const rawName = row[nameIdx] || 'Imported Lead';
      const rawPhone = (row[phoneIdx] || '').replace(/[^0-9]/g, '');
      const rawEmail = row[emailIdx] || '';
      const rawProject = row[projIdx] || 'Premium Complex';
      const rawBudget = row[budgetIdx] || '75L - 1Cr';
      const rawSource = row[sourceIdx] || 'MagicBricks';
      const rawNotes = row[notesIdx] || 'Imported via CSV file.';

      // Check format
      const isPhoneValid = rawPhone.length >= 10;
      
      // Check duplicate against existing state
      const isDuplicate = state.enquiries.some(e => 
        e.phone.replace(/[^0-9]/g, '').endsWith(rawPhone.slice(-10))
      );

      const isValid = isPhoneValid && rawName.trim().length > 0;

      return {
        index: index + 1,
        name: rawName,
        phone: rawPhone,
        email: rawEmail,
        project: rawProject,
        budget: rawBudget,
        source: rawSource,
        notes: rawNotes,
        isValid,
        isDuplicate,
        error: !isPhoneValid ? 'Invalid 10-digit mobile format' : isDuplicate ? 'Duplicate phone registered' : ''
      };
    });

    setValidatedRows(rowsCheck);
    setStep('preview');
  };

  // Run full import process
  const handleCommitImport = () => {
    let successCount = 0;
    let skippedCount = 0;
    const skippedLogs: string[] = ['Index,Name,Phone,SkipReason'];

    validatedRows.forEach((row) => {
      if (!row.isValid) {
        skippedCount++;
        skippedLogs.push(`${row.index},"${row.name}",${row.phone},"Invalid Format"`);
        return;
      }

      if (row.isDuplicate) {
        skippedCount++;
        skippedLogs.push(`${row.index},"${row.name}",${row.phone},"Duplicate Found"`);
        return;
      }

      // Add to CRM state
      const year = new Date().getFullYear();
      const prefix = `ENQ-${year}-`;
      const matching = state.enquiries.filter(e => e.id.startsWith(prefix));
      let maxNum = 0;
      matching.forEach(e => {
        const num = parseInt(e.id.split('-')[2], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      });
      const newId = `${prefix}${String(maxNum + successCount + 1).padStart(4, '0')}`;

      const nameParts = row.name.split(' ');
      const fName = nameParts[0] || 'Imported';
      const lName = nameParts.slice(1).join(' ') || 'Customer';

      const eq: Enquiry = {
        id: newId,
        customerName: row.name,
        email: row.email,
        phone: row.phone,
        source: row.source,
        status: 'New',
        projectInterested: row.project,
        budget: row.budget,
        date: new Date().toISOString().split('T')[0],
        assignedTo: state.currentUser?.name || 'System',
        notes: row.notes,
        salutation: 'Mr',
        firstName: fName,
        lastName: lName,
        whatsappSameAsMobile: true,
        createdBy: state.currentUser?.name || 'CSV Bulk Import',
        createdAt: new Date().toISOString(),
        timeline: [
          {
            id: Math.random().toString(36).substring(2, 9),
            type: 'created',
            title: 'Lead Intake via CSV Import',
            description: `Leads uploaded in bulk from CSV sheet: "${fileName}".`,
            timestamp: new Date().toISOString(),
            user: state.currentUser?.name || 'System'
          }
        ]
      };

      addRecord('enquiries', eq);
      successCount++;
    });

    setImportSummary({
      success: successCount,
      skipped: skippedCount,
      failedLogs: skippedLogs
    });
    setStep('summary');
    showToast(`Bulk upload finished! ${successCount} leads imported, ${skippedCount} skipped.`, 'success');
  };

  // Download logs of skipped entries
  const handleDownloadSkippedLogs = () => {
    if (importSummary.failedLogs.length === 0) return;
    const csvContent = 'data:text/csv;charset=utf-8,' + importSummary.failedLogs.join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `import_skipped_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleReset = () => {
    setStep('upload');
    setCsvContent([]);
    setCsvHeaders([]);
    setFileName('');
    setValidatedRows([]);
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 space-y-6 animate-in fade-in duration-300 text-xs shadow-xs max-w-3xl mx-auto">
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-gray-100 pb-3">
        <div>
          <h2 className="text-xl font-black text-gray-900 tracking-tight">Bulk Upload Schedular</h2>
          <p className="text-xs text-gray-400">Import hundreds of pipeline leads from arbitrary spreadsheets via column mapping wizards.</p>
        </div>
        <span className="font-mono text-[9px] bg-cyan-50 text-cyan-700 font-bold px-2 py-0.5 rounded border border-cyan-100 uppercase">CSV Intake</span>
      </div>

      {/* Progress timeline */}
      <div className="flex items-center justify-center gap-1.5 font-bold text-gray-400">
        <span className={step === 'upload' ? 'text-cyan-600' : 'text-gray-400'}>1. Upload Sheet</span>
        <ArrowRight className="w-3 h-3" />
        <span className={step === 'mapping' ? 'text-cyan-600' : 'text-gray-400'}>2. Map Headers</span>
        <ArrowRight className="w-3 h-3" />
        <span className={step === 'preview' ? 'text-cyan-600' : 'text-gray-400'}>3. Preview Check</span>
        <ArrowRight className="w-3 h-3" />
        <span className={step === 'summary' ? 'text-cyan-600' : 'text-gray-400'}>4. Intake Summary</span>
      </div>

      {/* STEP 1: UPLOAD AREA */}
      {step === 'upload' && (
        <div className="space-y-4">
          <div className="border-2 border-dashed border-gray-200 hover:border-cyan-400 bg-gray-50/50 rounded-2xl p-10 flex flex-col items-center text-center space-y-3 transition-colors relative cursor-pointer group">
            <input
              type="file"
              accept=".csv"
              onChange={handleCSVUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="w-12 h-12 bg-white border border-gray-100 text-gray-400 group-hover:text-cyan-500 rounded-xl flex items-center justify-center shadow-xs transition-colors">
              <Upload className="w-6 h-6" />
            </div>
            <div className="space-y-0.5">
              <p className="font-black text-gray-700">Drag & Drop CRM Excel sheet (.csv)</p>
              <p className="text-[10px] text-gray-400">Supports standard UTF-8 exports from Magicbricks, Housing, or Facebook Ads</p>
            </div>
          </div>

          <div className="bg-cyan-50 p-4 rounded-xl border border-cyan-100/40 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-cyan-800 leading-relaxed">
              <p className="font-bold">Important CSV Specifications</p>
              <p>Your excel file must contain headers in the first row. We will walk you through alignment mapping, so column titles don't have to match precisely. Only 10-digit mobile phone and full names are strictly mandatory.</p>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: COLUMN ALIGNMENT MAPPING */}
      {step === 'mapping' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h3 className="font-bold text-gray-800">Align Spreadsheet headers to CRM fields</h3>
            <p className="text-gray-400">Match the excel columns from <span className="font-mono font-bold text-cyan-600">{fileName}</span> with required attributes in our pipeline.</p>
          </div>

          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 divide-y divide-gray-200/60 text-xs">
            {crmFields.map(field => {
              return (
                <div key={field.key} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                  <div className="space-y-0.5">
                    <p className="font-extrabold text-gray-800">{field.label}</p>
                    <p className="text-[10px] text-gray-400">{field.required ? 'Intake cannot proceed without mapping this row' : 'Optional details'}</p>
                  </div>
                  <select
                    value={mapping[field.key]}
                    onChange={(e) => setMapping({ ...mapping, [field.key]: e.target.value })}
                    className="bg-white border border-gray-200 px-3 py-1.5 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-cyan-500 max-w-xs w-full"
                  >
                    <option value="">-- Don't map / Ignore --</option>
                    {csvHeaders.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              onClick={handleReset}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg"
            >
              Cancel Upload
            </button>
            <button
              onClick={handleConfigureMapping}
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg shadow-sm"
            >
              Verify Spreadsheet
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: SHEET PREVIEW & REAL-TIME VALIDATION */}
      {step === 'preview' && (
        <div className="space-y-5 animate-in fade-in duration-200">
          <div className="space-y-1">
            <h3 className="font-bold text-gray-800">CSV Sheet Integrity Verification</h3>
            <p className="text-gray-400">Analyzing all <span className="font-black text-cyan-600 font-mono">{csvContent.length}</span> records for format errors and matching duplicate numbers.</p>
          </div>

          {/* Verification sheet preview */}
          <div className="border border-gray-100 rounded-xl overflow-hidden overflow-x-auto max-h-[300px]">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="p-2.5 text-center">Row</th>
                  <th className="p-2.5">Mapped Name</th>
                  <th className="p-2.5">Mapped Phone</th>
                  <th className="p-2.5">Target Project</th>
                  <th className="p-2.5">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 font-medium text-gray-600">
                {validatedRows.slice(0, 15).map(row => {
                  return (
                    <tr key={row.index} className={row.isValid && !row.isDuplicate ? 'hover:bg-gray-50' : 'bg-red-50/20 hover:bg-red-50/35'}>
                      <td className="p-2.5 text-center font-mono text-gray-400 text-[10px]">{row.index}</td>
                      <td className="p-2.5 font-bold text-gray-800">{row.name}</td>
                      <td className="p-2.5 font-mono">{row.phone}</td>
                      <td className="p-2.5">{row.project}</td>
                      <td className="p-2.5">
                        {row.isValid && !row.isDuplicate ? (
                          <span className="text-emerald-600 font-extrabold flex items-center gap-0.5">
                            <Check className="w-3.5 h-3.5" />
                            <span>Valid Entry</span>
                          </span>
                        ) : (
                          <span className="text-rose-600 font-extrabold flex items-center gap-0.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>{row.error} (Skip)</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {csvContent.length > 15 && (
            <p className="text-center font-bold text-gray-400 text-[10px]">Previewing top 15 rows of CSV dataset...</p>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
            <button
              onClick={() => setStep('mapping')}
              className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg"
            >
              Back to Mapping
            </button>
            <button
              onClick={handleCommitImport}
              className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold rounded-lg shadow-sm"
            >
              Commit bulk Import
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUMMARY REPORT */}
      {step === 'summary' && (
        <div className="text-center p-8 space-y-5 animate-in zoom-in-95 duration-200">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
            <Check className="w-7 h-7 stroke-[2.5]" />
          </div>

          <div className="space-y-1">
            <h3 className="font-black text-base text-gray-900 uppercase tracking-tight">Bulk upload complete</h3>
            <p className="text-gray-500">Your customer data ingestion has completed writing into local memory.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-gray-50 p-4 border border-gray-100 rounded-2xl text-center">
            <div className="space-y-0.5 border-r border-gray-200">
              <p className="text-2xl font-black text-emerald-600 font-mono">{importSummary.success}</p>
              <p className="font-bold text-gray-500 text-[10px]">SUCCESSFULLY IMPORTED</p>
            </div>
            <div className="space-y-0.5">
              <p className="text-2xl font-black text-rose-500 font-mono">{importSummary.skipped}</p>
              <p className="font-bold text-gray-500 text-[10px]">SKIPPED / DUPLICATES</p>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center gap-2 pt-2 max-w-sm mx-auto">
            {importSummary.skipped > 0 && (
              <button
                onClick={handleDownloadSkippedLogs}
                className="w-full py-2 bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 font-bold rounded-xl transition-all flex items-center justify-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>Download Skipped Duplicates log (.csv)</span>
              </button>
            )}

            <button
              onClick={handleReset}
              className="w-full py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-black rounded-xl transition-all"
            >
              Upload Another Spreadsheet
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
