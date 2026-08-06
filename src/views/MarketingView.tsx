import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { Campaign, MediaBill, LeadSourceConfig, UnprocessedLead, Project, User } from '../types';
import {
  Megaphone,
  TrendingUp,
  Coins,
  Database,
  Code,
  Check,
  CheckCircle,
  AlertCircle,
  Calendar,
  ArrowUpDown,
  Plus,
  Percent,
  Trash2,
  Users,
  Terminal,
  FileText,
  FileSpreadsheet,
  RefreshCw,
  Sliders,
  DollarSign,
  Activity,
  Sparkles,
  Link,
  ChevronRight,
  UserCheck,
  Download
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell
} from 'recharts';

interface MarketingViewProps {
  viewId: string;
  onViewChange: (viewId: string) => void;
}

export const MarketingView: React.FC<MarketingViewProps> = ({ viewId, onViewChange }) => {
  const { state, addRecord, updateRecord, deleteRecord, showToast } = useCRM();

  // Local states for campaign creation form
  const [showAddCampaignModal, setShowAddCampaignModal] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    projectId: '',
    media: '',
    agency: '',
    budget: '',
    targetLeads: '',
    startDate: '',
    endDate: '',
    description: '',
    status: 'Planned' as Campaign['status']
  });

  // Local states for Logging Media Bill form
  const [showAddBillModal, setShowAddBillModal] = useState(false);
  const [newBill, setNewBill] = useState({
    campaignId: '',
    billNo: '',
    billDate: '',
    amount: '',
    gstPercent: '18',
    paymentStatus: 'Pending' as MediaBill['paymentStatus'],
    paidDate: ''
  });

  // Local states for Campaign Analysis Sorting
  const [analysisSortField, setAnalysisSortField] = useState<string>('spend');
  const [analysisSortDir, setAnalysisSortDir] = useState<'asc' | 'desc'>('desc');

  // Local state for Testing connection
  const [testingConnectionId, setTestingConnectionId] = useState<string | null>(null);

  // Local state for Mapping config editing
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null);

  // Local state for API Test Manager payload
  const [selectedApiSource, setSelectedApiSource] = useState<string>('facebook');
  const [apiTestPayload, setApiTestPayload] = useState<string>(
    JSON.stringify(
      {
        full_name: 'Aditya Suryawanshi',
        email_address: 'aditya.suryawanshi@gmail.com',
        phone_number: '+91 99887 76655',
        ad_name: 'Monsoon Mega Discount Offer - Facebook Leads'
      },
      null,
      2
    )
  );
  const [apiTestResult, setApiTestResult] = useState<any>(null);

  // States for Contact Type thresholds and active rule toggles
  const [hotBudgetLimit, setHotBudgetLimit] = useState<number>(150); // in Lakhs
  const [warmBudgetLimit, setWarmBudgetLimit] = useState<number>(80); // in Lakhs
  const [autoRouteCP, setAutoRouteCP] = useState<boolean>(true);
  const [invalidPhoneFilter, setInvalidPhoneFilter] = useState<boolean>(true);
  const [seniorAssignedThreshold, setSeniorAssignedThreshold] = useState<boolean>(true);

  // States for Excel/CSV lead ingestion simulator
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string } | null>(null);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [importedRows, setImportedRows] = useState<any[]>([
    { id: 1, customerName: 'Devendra Fadnavis', phone: '98221 44556', email: 'devendra.f@vidharbha.in', project: 'Royal Orchids Garden', budget: '1.2Cr - 1.5Cr', status: 'Valid' },
    { id: 2, customerName: 'Anil Ambani', phone: '98111 22233', email: 'anil@relianceada.com', project: 'Windsor Grande', budget: '2Cr+', status: 'Valid' },
    { id: 3, customerName: 'Sachin Tendulkar', phone: '99100 00010', email: 'sachin.rt@srt10.com', project: 'Serenity Towers', budget: '2Cr+', status: 'Valid' },
    { id: 4, customerName: 'Sunil Gavaskar', phone: '900', email: 'gavaskar@sunny.com', project: 'Serenity Towers', budget: '80L - 1.2Cr', status: 'Invalid Phone Number' },
    { id: 5, customerName: 'Madhuri Dixit', phone: '98200 11223', email: 'madhuri.d@dharma.com', project: 'Royal Orchids Garden', budget: '1.5Cr - 2Cr', status: 'Valid' }
  ]);

  // Processing incoming lead modal state
  const [processingLead, setProcessingLead] = useState<UnprocessedLead | null>(null);
  const [processForm, setProcessForm] = useState({
    customerName: '',
    email: '',
    phone: '',
    source: '',
    projectInterested: '',
    budget: '',
    campaignId: '',
    notes: ''
  });

  // Get active lists
  const campaigns = state.campaigns || [];
  const projects = state.projects || [];
  const users = state.users || [];
  const bills = state.mediaBills || [];
  const configs = state.leadSourceConfigs || [];
  const unprocessedLeads = state.unprocessedLeads || [];

  // ----------------------------------------------------
  // HELPERS
  // ----------------------------------------------------
  const getLeadsForCampaign = (campaignId: string) => {
    return state.enquiries.filter((e) => e.campaignId === campaignId);
  };

  const getSiteVisitsForCampaign = (campaignId: string) => {
    const leads = getLeadsForCampaign(campaignId);
    const leadIds = leads.map((l) => l.id);
    return state.siteVisits.filter((sv) => leadIds.includes(sv.enquiryId));
  };

  const getBookingsForCampaign = (campaignId: string) => {
    const leads = getLeadsForCampaign(campaignId);
    const leadIds = leads.map((l) => l.id);
    return state.bookings.filter((bk) => bk.enquiryId && leadIds.includes(bk.enquiryId));
  };

  const getSpendForCampaign = (campaignId: string) => {
    const campaignBills = bills.filter((b) => b.campaignId === campaignId);
    return campaignBills.reduce((sum, b) => sum + b.total, 0); // Total cost in Lakhs
  };

  // Prepopulate form templates in API Test Manager
  const loadPayloadTemplate = (sourceId: string) => {
    setSelectedApiSource(sourceId);
    if (sourceId === 'facebook') {
      setApiTestPayload(
        JSON.stringify(
          {
            full_name: 'Rajesh Malhotra',
            email_address: 'rajesh.malhotra@yahoo.com',
            phone_number: '+91 98332 11223',
            ad_name: 'Monsoon Mega Discount Offer - Ad Variant B'
          },
          null,
          2
        )
      );
    } else if (sourceId === 'google') {
      setApiTestPayload(
        JSON.stringify(
          {
            name: 'Sunita Deshmukh',
            email: 'sunita.d@outlook.com',
            phone: '+91 91122 33445',
            gclid: 'gads_ready_move_search_intent_2026'
          },
          null,
          2
        )
      );
    } else if (sourceId === 'magicbricks') {
      setApiTestPayload(
        JSON.stringify(
          {
            LeadName: 'Karan Johar',
            LeadEmail: 'karan@dharma.com',
            LeadMobile: '+91 93333 55555',
            QueryText: 'Looking for 3BHK high floor with garden view'
          },
          null,
          2
        )
      );
    } else {
      setApiTestPayload(
        JSON.stringify(
          {
            name: 'Vijay Verma',
            email: 'vijay.v@gmail.com',
            phone: '+91 95555 44444',
            requirement: 'Standard 2BHK flat within 1Cr budget'
          },
          null,
          2
        )
      );
    }
    setApiTestResult(null);
  };

  // Test Mapping parsing logic
  const handleTestMapping = () => {
    try {
      const payloadObj = JSON.parse(apiTestPayload);
      const activeConfig = configs.find((c) => c.id === selectedApiSource);
      if (!activeConfig) {
        showToast('Mapping configuration not found for source', 'error');
        return;
      }

      // Map raw fields
      const mapping = activeConfig.fieldMapping;
      const result: Record<string, any> = {
        id: 'mock-test-id',
        source: activeConfig.name,
        status: 'New',
        date: new Date().toISOString().split('T')[0]
      };

      Object.entries(mapping).forEach(([payloadKey, crmKey]) => {
        const pk = payloadKey as string;
        const ck = crmKey as string;
        if (payloadObj[pk] !== undefined) {
          result[ck] = payloadObj[pk];
        }
      });

      // Default Assignment
      if (activeConfig.defaultAssignmentType === 'user') {
        const user = users.find((u) => u.id === activeConfig.defaultAssignmentUser);
        result.assignedTo = user ? user.name : 'Unassigned';
      } else {
        // Round Robin (Mock)
        result.assignedTo = 'Sales Team (Round Robin)';
      }

      setApiTestResult({
        success: true,
        mappedEnquiry: result,
        matchedFields: Object.keys(mapping).filter((k) => payloadObj[k] !== undefined)
      });
      showToast('Payload mapped successfully!', 'success');
    } catch (e: any) {
      setApiTestResult({
        success: false,
        error: e.message || 'Invalid JSON format'
      });
      showToast('Failed to parse payload. Check JSON format.', 'error');
    }
  };

  // Submit test mapped enquiry to live DB
  const handleSaveTestEnquiry = () => {
    if (!apiTestResult || !apiTestResult.success) return;
    const item = apiTestResult.mappedEnquiry;
    addRecord('enquiries', {
      ...item,
      id: `enq-${Math.random().toString(36).substring(2, 9)}`,
      status: 'New',
      notes: item.notes || `Mapped dynamically from ${item.source}`
    });
    setApiTestResult(null);
    showToast('Mapped enquiry saved to live Leads collection!', 'success');
  };

  // ----------------------------------------------------
  // SUBMIT HANDLERS
  // ----------------------------------------------------
  const handleCreateCampaignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCampaign.name || !newCampaign.projectId || !newCampaign.startDate || !newCampaign.endDate) {
      showToast('Please fill out all mandatory fields', 'warning');
      return;
    }

    const nextCodeNum = campaigns.length + 1;
    const autoCode = `CMP-00${nextCodeNum}`;

    const record: Campaign = {
      id: `cam-${Math.random().toString(36).substring(2, 9)}`,
      name: newCampaign.name,
      code: autoCode,
      projectId: newCampaign.projectId,
      media: newCampaign.media || 'Facebook Ads',
      agency: newCampaign.agency || 'In-House',
      budget: Number(newCampaign.budget) || 0,
      targetLeads: Number(newCampaign.targetLeads) || 100,
      leadsGenerated: 0,
      costPerLead: 0,
      startDate: newCampaign.startDate,
      endDate: newCampaign.endDate,
      description: newCampaign.description,
      status: newCampaign.status
    };

    addRecord('campaigns', record);
    setShowAddCampaignModal(false);
    setNewCampaign({
      name: '',
      projectId: '',
      media: '',
      agency: '',
      budget: '',
      targetLeads: '',
      startDate: '',
      endDate: '',
      description: '',
      status: 'Planned'
    });
  };

  const handleCreateBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBill.campaignId || !newBill.billNo || !newBill.amount || !newBill.billDate) {
      showToast('Please fill out all mandatory fields', 'warning');
      return;
    }

    const campaign = campaigns.find((c) => c.id === newBill.campaignId);
    if (!campaign) {
      showToast('Campaign not found', 'error');
      return;
    }

    const amt = Number(newBill.amount);
    const gstPct = Number(newBill.gstPercent);
    const totalAmt = amt * (1 + gstPct / 100);

    const record: MediaBill = {
      id: `bill-${Math.random().toString(36).substring(2, 9)}`,
      campaignId: newBill.campaignId,
      campaignName: campaign.name,
      billNo: newBill.billNo,
      billDate: newBill.billDate,
      agency: campaign.agency || 'In-House',
      amount: amt,
      gstPercent: gstPct,
      total: totalAmt,
      paymentStatus: newBill.paymentStatus,
      paidDate: newBill.paymentStatus === 'Paid' ? newBill.paidDate || newBill.billDate : undefined
    };

    addRecord('mediaBills', record);
    setShowAddBillModal(false);
    setNewBill({
      campaignId: '',
      billNo: '',
      billDate: '',
      amount: '',
      gstPercent: '18',
      paymentStatus: 'Pending',
      paidDate: ''
    });
  };

  // Test Connection loader
  const triggerTestConnection = (id: string) => {
    setTestingConnectionId(id);
    setTimeout(() => {
      setTestingConnectionId(null);
      showToast(`Successful connection established with ${id.toUpperCase()} API Portal! Webhook verified active.`, 'success');
    }, 1500);
  };

  // Simulate incoming lead injection
  const triggerSimulateLead = () => {
    const sources = ['facebook', 'google', 'website'];
    const selectedSource = sources[Math.floor(Math.random() * sources.length)];
    const names = ['Vikram Malhotra', 'Siddharth Roy', 'Amrita Sen', 'Rohan Mehra', 'Nisha Gupta'];
    const chosenName = names[Math.floor(Math.random() * names.length)];
    const randomPhone = `+91 98${Math.floor(10000000 + Math.random() * 90000000)}`;
    const randomEmail = `${chosenName.toLowerCase().replace(' ', '.')}@gmail.com`;

    let payload: Record<string, any> = {};
    let sourceName = '';

    if (selectedSource === 'facebook') {
      sourceName = 'Facebook Lead Ads';
      payload = {
        full_name: chosenName,
        email_address: randomEmail,
        phone_number: randomPhone,
        ad_name: 'Premium segments high floor focus - FB Leads'
      };
    } else if (selectedSource === 'google') {
      sourceName = 'Google Ads';
      payload = {
        name: chosenName,
        email: randomEmail,
        phone: randomPhone,
        gclid: 'gclid_google_search_intent_luxury_2026'
      };
    } else {
      sourceName = 'Website Form';
      payload = {
        contact_name: chosenName,
        contact_email: randomEmail,
        contact_phone: randomPhone,
        user_message: 'Interested in booking site visit'
      };
    }

    const newUpl: UnprocessedLead = {
      id: `upl-${Math.random().toString(36).substring(2, 9)}`,
      source: sourceName,
      payload,
      status: 'Unprocessed',
      createdOn: new Date().toISOString().split('T')[0]
    };

    addRecord('unprocessedLeads', newUpl);
    showToast(`New incoming lead simulated from ${sourceName}! Captured in Alert Queue.`, 'info');
  };

  // Process mapped alert lead to live Enquiry
  const triggerProcessLead = (lead: UnprocessedLead) => {
    const activeConfig = configs.find(
      (c) => c.name.toLowerCase().includes(lead.source.split(' ')[0].toLowerCase())
    );

    let customerName = '';
    let email = '';
    let phone = '';
    let notes = '';

    if (activeConfig) {
      const mapping = activeConfig.fieldMapping;
      Object.entries(mapping).forEach(([payloadKey, crmKey]) => {
        const pk = payloadKey as string;
        const ck = crmKey as string;
        const val = lead.payload[pk];
        if (val !== undefined) {
          if (ck === 'customerName') customerName = val;
          if (ck === 'email') email = val;
          if (ck === 'phone') phone = val;
          if (ck === 'notes') notes = val;
        }
      });
    } else {
      // Fallback
      customerName = lead.payload.full_name || lead.payload.name || '';
      email = lead.payload.email_address || lead.payload.email || '';
      phone = lead.payload.phone_number || lead.payload.phone || '';
      notes = lead.payload.ad_name || lead.payload.requirement || '';
    }

    // Attempt to map matching Campaign
    const matchedCampaign = campaigns.find((c) =>
      c.name.toLowerCase().includes(lead.source.split(' ')[0].toLowerCase()) ||
      c.media.toLowerCase().includes(lead.source.split(' ')[0].toLowerCase())
    );

    setProcessForm({
      customerName,
      email,
      phone,
      source: lead.source,
      projectInterested: projects[0]?.name || 'Royal Orchids Garden',
      budget: '80L - 1.2Cr',
      campaignId: matchedCampaign ? matchedCampaign.id : campaigns[0]?.id || '',
      notes: notes || `Direct integration lead from ${lead.source}`
    });

    setProcessingLead(lead);
  };

  const handleProcessLeadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!processForm.customerName || !processForm.phone) {
      showToast('Customer Name and Phone are mandatory', 'warning');
      return;
    }

    // Add as Enquiry
    const newEnq = {
      id: `enq-${Math.random().toString(36).substring(2, 9)}`,
      customerName: processForm.customerName,
      email: processForm.email,
      phone: processForm.phone,
      source: processForm.source,
      status: 'New',
      projectInterested: processForm.projectInterested,
      budget: processForm.budget,
      date: new Date().toISOString().split('T')[0],
      assignedTo: users[0]?.name || 'Priya Sharma',
      campaignId: processForm.campaignId,
      notes: processForm.notes
    };

    addRecord('enquiries', newEnq);

    // Update Simulated Lead generated count in campaign
    if (processForm.campaignId) {
      const camp = campaigns.find((c) => c.id === processForm.campaignId);
      if (camp) {
        updateRecord('campaigns', camp.id, {
          leadsGenerated: (camp.leadsGenerated || 0) + 1
        });
      }
    }

    // Mark processed
    if (processingLead) {
      updateRecord('unprocessedLeads', processingLead.id, { status: 'Processed' });
    }

    setProcessingLead(null);
    showToast('Lead successfully processed and logged as a central CRM Enquiry!', 'success');
  };

  // ----------------------------------------------------
  // COMPUTED ANALYSIS DATA
  // ----------------------------------------------------
  const campaignAnalysisData = useMemo(() => {
    return campaigns.map((c) => {
      const spendLakhs = getSpendForCampaign(c.id);
      const spendInr = spendLakhs * 100000;
      const leads = getLeadsForCampaign(c.id).length;
      const visits = getSiteVisitsForCampaign(c.id).length;
      const bookings = getBookingsForCampaign(c.id).length;

      const cpl = leads > 0 ? spendInr / leads : 0;
      const cpVisit = visits > 0 ? spendInr / visits : 0;
      const cpBooking = bookings > 0 ? spendInr / bookings : 0;
      const conversion = leads > 0 ? (bookings / leads) * 100 : 0;

      return {
        id: c.id,
        name: c.name,
        code: c.code,
        spendLakhs,
        spendInr,
        leads,
        visits,
        bookings,
        cpl,
        cpVisit,
        cpBooking,
        conversion
      };
    });
  }, [campaigns, bills, state.enquiries, state.siteVisits, state.bookings]);

  // Sorter
  const sortedAnalysisData = useMemo(() => {
    const dataCopy = [...campaignAnalysisData];
    dataCopy.sort((a: any, b: any) => {
      let valA = a[analysisSortField];
      let valB = b[analysisSortField];
      if (analysisSortDir === 'desc') {
        return valB - valA;
      }
      return valA - valB;
    });
    return dataCopy;
  }, [campaignAnalysisData, analysisSortField, analysisSortDir]);

  // Performer Highlighting (Lowest CPL with spend > 0 is Best, Highest CPL with spend > 0 is Worst)
  const bestPerformer = useMemo(() => {
    const valid = campaignAnalysisData.filter((d) => d.spendInr > 0 && d.leads > 0);
    if (valid.length === 0) return null;
    return valid.reduce((best, curr) => (curr.cpl < best.cpl ? curr : best), valid[0]);
  }, [campaignAnalysisData]);

  const worstPerformer = useMemo(() => {
    const valid = campaignAnalysisData.filter((d) => d.spendInr > 0 && d.leads > 0);
    if (valid.length === 0) return null;
    return valid.reduce((worst, curr) => (curr.cpl > worst.cpl ? curr : worst), valid[0]);
  }, [campaignAnalysisData]);

  const handleSortAnalysis = (field: string) => {
    if (analysisSortField === field) {
      setAnalysisSortDir(analysisSortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setAnalysisSortField(field);
      setAnalysisSortDir('desc');
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-100 pb-5">
        <div>
          <span className="text-[10px] bg-cyan-50 text-[#06b6d4] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">
            Stage 5 Marketing Portal
          </span>
          <h1 className="text-2xl font-black text-gray-900 mt-1 uppercase tracking-tight flex items-center gap-2">
            <Megaphone className="w-6 h-6 text-cyan-600" />
            <span>Digital Campaigns & Lead Source Integration</span>
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Track and trace marketing spends, media invoice billing, cost-per-lead insights, and real-time webhook portals.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {viewId === 'campaign/list' && (
            <button
              onClick={() => setShowAddCampaignModal(true)}
              className="px-4 py-2 bg-[#1e3a5f] hover:bg-opacity-95 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 text-cyan-400" />
              <span>Launch Campaign</span>
            </button>
          )}

          {viewId === 'campaign/bills' && (
            <button
              onClick={() => setShowAddBillModal(true)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 text-emerald-200" />
              <span>Log Media Invoice</span>
            </button>
          )}

          {viewId === 'digital/lead-integration' && (
            <button
              onClick={triggerSimulateLead}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-all animate-pulse"
            >
              <Sparkles className="w-4 h-4 text-amber-200" />
              <span>Simulate Webhook Lead</span>
            </button>
          )}
        </div>
      </div>

      {/* ----------------------------------------------------
          5.1 CAMPAIGN MANAGEMENT LIST VIEW
          ---------------------------------------------------- */}
      {viewId === 'campaign/list' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs flex items-center gap-4">
              <div className="p-3 bg-cyan-50 text-cyan-600 rounded-lg">
                <Megaphone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Total Campaigns</p>
                <p className="text-xl font-black text-gray-900">{campaigns.length}</p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs flex items-center gap-4">
              <div className="p-3 bg-indigo-50 text-indigo-600 rounded-lg">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Active Running</p>
                <p className="text-xl font-black text-gray-900">
                  {campaigns.filter((c) => c.status === 'Running' || c.status === 'Active').length}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs flex items-center gap-4">
              <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
                <Coins className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Spend to Date</p>
                <p className="text-xl font-black text-gray-900">
                  ₹{bills.reduce((sum, b) => sum + b.total, 0).toFixed(2)} L
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-2xs flex items-center gap-4">
              <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Alert Queue</p>
                <p className="text-xl font-black text-gray-900">
                  {unprocessedLeads.filter((l) => l.status === 'Unprocessed').length} Unsaved
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-600" />
                <span>Central Marketing Campaigns</span>
              </h2>
              <span className="text-xs text-gray-400 font-bold">Showing {campaigns.length} campaigns</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150">
                    <th className="px-5 py-3">Campaign Info</th>
                    <th className="px-5 py-3">Project Link</th>
                    <th className="px-5 py-3">Media / Agency</th>
                    <th className="px-5 py-3">Budget (Lakhs)</th>
                    <th className="px-5 py-3">Progress (Leads vs Target)</th>
                    <th className="px-5 py-3">Timeline</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {campaigns.map((c) => {
                    const actualLeads = getLeadsForCampaign(c.id).length;
                    const pct = Math.min(100, Math.round((actualLeads / c.targetLeads) * 100)) || 0;
                    const linkedProjName = projects.find((p) => p.id === c.projectId)?.name || 'Central Branding';

                    return (
                      <tr key={c.id} className="hover:bg-gray-50/40 transition-colors">
                        <td className="px-5 py-4">
                          <div>
                            <p className="font-extrabold text-gray-950 text-sm">{c.name}</p>
                            <p className="text-[10px] text-cyan-600 font-mono font-semibold mt-0.5">{c.code}</p>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-semibold text-gray-700">{linkedProjName}</td>
                        <td className="px-5 py-4 text-gray-600">
                          <p className="font-semibold">{c.media}</p>
                          <p className="text-[10px] text-gray-400">{c.agency}</p>
                        </td>
                        <td className="px-5 py-4 font-bold text-gray-900">₹{c.budget.toFixed(2)} Lakhs</td>
                        <td className="px-5 py-4">
                          <div className="max-w-[140px] space-y-1.5">
                            <div className="flex justify-between text-[10px] font-bold text-gray-500">
                              <span>{actualLeads} / {c.targetLeads} Leads</span>
                              <span>{pct}%</span>
                            </div>
                            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                              <div
                                className="bg-cyan-500 h-full rounded-full transition-all duration-500"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-gray-500">
                          <p className="font-mono">{c.startDate}</p>
                          <p className="font-mono text-[10px]">to {c.endDate}</p>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                              c.status === 'Running' || c.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                                : c.status === 'Planned'
                                ? 'bg-blue-50 text-blue-700 border border-blue-150'
                                : c.status === 'Completed'
                                ? 'bg-gray-100 text-gray-600'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => {
                              deleteRecord('campaigns', c.id);
                              showToast(`Campaign ${c.name} deleted`, 'error');
                            }}
                            className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.2 MEDIA BILLS VIEW
          ---------------------------------------------------- */}
      {viewId === 'campaign/bills' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Summary Cards of budget vs billed */}
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-2xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
              <Coins className="w-4 h-4 text-emerald-600" />
              <span>Budget vs Billed Variance Tracker</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {campaigns.map((c) => {
                const totalBilled = getSpendForCampaign(c.id);
                const variance = c.budget - totalBilled;
                const pct = c.budget > 0 ? Math.round((totalBilled / c.budget) * 100) : 0;

                return (
                  <div key={c.id} className="p-4 rounded-xl bg-gray-50 border border-gray-150 space-y-3">
                    <p className="font-extrabold text-xs text-gray-900 line-clamp-1">{c.name}</p>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <span className="text-gray-400 block uppercase font-bold text-[9px]">Budget</span>
                        <span className="font-bold text-gray-700">₹{c.budget.toFixed(2)}L</span>
                      </div>
                      <div>
                        <span className="text-gray-400 block uppercase font-bold text-[9px]">Billed</span>
                        <span className="font-bold text-emerald-600">₹{totalBilled.toFixed(2)}L</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-bold">
                        <span className="text-gray-400">Consumption</span>
                        <span className={pct > 100 ? 'text-red-600' : 'text-cyan-600'}>{pct}%</span>
                      </div>
                      <div className="w-full bg-gray-200 h-1.5 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct > 100 ? 'bg-red-500' : 'bg-emerald-500'}`}
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>

                    <div className="text-[10px] font-bold flex justify-between items-center pt-1.5 border-t border-gray-200/60">
                      <span className="text-gray-400">Balance</span>
                      <span className={variance < 0 ? 'text-red-600' : 'text-emerald-700'}>
                        {variance < 0 ? '-' : ''}₹{Math.abs(variance).toFixed(2)} Lakhs
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bills List */}
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Logged Campaign Media Bills</span>
              </h2>
              <span className="text-xs text-gray-400 font-bold">Total {bills.length} Invoices</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150">
                    <th className="px-5 py-3">Bill Number</th>
                    <th className="px-5 py-3">Campaign Allocation</th>
                    <th className="px-5 py-3">Agency</th>
                    <th className="px-5 py-3">Base Cost</th>
                    <th className="px-5 py-3">GST Tax (18%)</th>
                    <th className="px-5 py-3">Total Amount</th>
                    <th className="px-5 py-3">Bill Date</th>
                    <th className="px-5 py-3">Payment Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {bills.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/40 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <FileText className="w-4 h-4 text-gray-400" />
                          <span className="font-extrabold text-gray-950 font-mono text-sm">{b.billNo}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-bold text-gray-700">{b.campaignName}</td>
                      <td className="px-5 py-4 text-gray-600">{b.agency}</td>
                      <td className="px-5 py-4 font-semibold text-gray-800">₹{b.amount.toFixed(2)}L</td>
                      <td className="px-5 py-4 font-semibold text-gray-400">{b.gstPercent}%</td>
                      <td className="px-5 py-4 font-black text-emerald-600">₹{b.total.toFixed(3)}L</td>
                      <td className="px-5 py-4 font-mono text-gray-500">{b.billDate}</td>
                      <td className="px-5 py-4">
                        <button
                          onClick={() => {
                            const nextStatus = b.paymentStatus === 'Paid' ? 'Pending' : 'Paid';
                            updateRecord('mediaBills', b.id, {
                              paymentStatus: nextStatus,
                              paidDate: nextStatus === 'Paid' ? new Date().toISOString().split('T')[0] : undefined
                            });
                            showToast(`Status updated to ${nextStatus}`, 'success');
                          }}
                          className={`px-2.5 py-1 text-[10px] font-bold rounded-full transition-all ${
                            b.paymentStatus === 'Paid'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                              : 'bg-amber-50 text-amber-700 border border-amber-150 hover:bg-amber-100'
                          }`}
                        >
                          {b.paymentStatus}
                          {b.paidDate && <span className="block text-[8px] font-normal text-gray-400 font-mono">{b.paidDate}</span>}
                        </button>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={() => {
                            deleteRecord('mediaBills', b.id);
                            showToast('Bill invoice deleted', 'error');
                          }}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.3 CAMPAIGN ANALYSIS VIEW (COST PER LEAD)
          ---------------------------------------------------- */}
      {viewId === 'campaign/analysis' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Highlight Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bestPerformer && (
              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 p-5 rounded-2xl border border-emerald-150 shadow-3xs flex justify-between items-start">
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase text-emerald-700 tracking-widest bg-emerald-100 px-2.5 py-1 rounded-full">
                    Best CPL Performer 🌟
                  </span>
                  <h3 className="font-extrabold text-lg text-gray-950 mt-1">{bestPerformer.name}</h3>
                  <p className="text-xs text-gray-500 font-semibold font-mono">CODE: {bestPerformer.code}</p>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-black">Cost Per Lead (INR)</p>
                      <p className="text-2xl font-black text-emerald-600">₹{Math.round(bestPerformer.cpl).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-black">Conversion Rate</p>
                      <p className="text-2xl font-black text-gray-800">{bestPerformer.conversion.toFixed(1)}%</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white/80 rounded-2xl text-emerald-600 shadow-3xs border border-emerald-100">
                  <TrendingUp className="w-8 h-8" />
                </div>
              </div>
            )}

            {worstPerformer && (
              <div className="bg-gradient-to-br from-rose-50 to-orange-50 p-5 rounded-2xl border border-rose-150 shadow-3xs flex justify-between items-start">
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase text-rose-700 tracking-widest bg-rose-100 px-2.5 py-1 rounded-full">
                    High CPL Notice ⚠️
                  </span>
                  <h3 className="font-extrabold text-lg text-gray-950 mt-1">{worstPerformer.name}</h3>
                  <p className="text-xs text-gray-500 font-semibold font-mono">CODE: {worstPerformer.code}</p>
                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-black">Cost Per Lead (INR)</p>
                      <p className="text-2xl font-black text-rose-600">₹{Math.round(worstPerformer.cpl).toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-[9px] text-gray-400 uppercase font-black">Total Spend Logged</p>
                      <p className="text-2xl font-black text-gray-800">₹{worstPerformer.spendLakhs.toFixed(2)}L</p>
                    </div>
                  </div>
                </div>
                <div className="p-4 bg-white/80 rounded-2xl text-rose-600 shadow-3xs border border-rose-100">
                  <AlertCircle className="w-8 h-8" />
                </div>
              </div>
            )}
          </div>

          {/* Bar Chart section */}
          <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-2xs space-y-4">
            <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-600" />
              <span>Comparative Cost Per Lead (CPL) across Campaigns</span>
            </h3>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={campaignAnalysisData} margin={{ top: 20, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="code" tickLine={false} axisLine={false} tick={{ fontSize: 11, fontWeight: 'bold' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} label={{ value: 'INR per Lead', angle: -90, position: 'insideLeft', style: { fontSize: '10px', fill: '#9ca3af' } }} />
                  <Tooltip
                    cursor={{ fill: '#f9fafb' }}
                    formatter={(value: any) => [`₹${Math.round(value).toLocaleString()}`, 'CPL (INR)']}
                    contentStyle={{ borderRadius: '8px', border: '1px solid #e5e7eb', fontSize: '12px' }}
                  />
                  <Bar dataKey="cpl" radius={[4, 4, 0, 0]}>
                    {campaignAnalysisData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.cpl > 1500 ? '#ef4444' : '#0891b2'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Table */}
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider">
                Digital Spend Efficiency Analysis
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150 select-none">
                    <th className="px-5 py-3">Campaign</th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('spendInr')}>
                      <div className="flex items-center gap-1">
                        <span>Total Spend</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('leads')}>
                      <div className="flex items-center gap-1">
                        <span>Leads</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('visits')}>
                      <div className="flex items-center gap-1">
                        <span>Visits</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('bookings')}>
                      <div className="flex items-center gap-1">
                        <span>Bookings</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('cpl')}>
                      <div className="flex items-center gap-1 text-cyan-600">
                        <span>Cost per Lead (CPL)</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('cpVisit')}>
                      <div className="flex items-center gap-1">
                        <span>Cost per Visit</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('cpBooking')}>
                      <div className="flex items-center gap-1">
                        <span>Cost per Booking</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                    <th className="px-5 py-3 cursor-pointer hover:bg-gray-200/50" onClick={() => handleSortAnalysis('conversion')}>
                      <div className="flex items-center gap-1">
                        <span>Conversion %</span>
                        <ArrowUpDown className="w-3 h-3" />
                      </div>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {sortedAnalysisData.map((d) => (
                    <tr key={d.id} className="hover:bg-gray-50/40 transition-colors">
                      <td className="px-5 py-3.5">
                        <div>
                          <p className="font-extrabold text-gray-950">{d.name}</p>
                          <p className="text-[10px] text-gray-400 font-mono mt-0.5">{d.code}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 font-bold text-gray-700">₹{d.spendLakhs.toFixed(2)}L</td>
                      <td className="px-5 py-3.5 font-semibold text-gray-900">{d.leads}</td>
                      <td className="px-5 py-3.5 font-semibold text-gray-900">{d.visits}</td>
                      <td className="px-5 py-3.5 font-semibold text-gray-900">{d.bookings}</td>
                      <td className="px-5 py-3.5">
                        <span className="px-2 py-0.5 rounded font-bold font-mono text-cyan-600 bg-cyan-50">
                          ₹{d.leads > 0 ? Math.round(d.cpl).toLocaleString() : 'N/A'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 font-semibold font-mono">
                        {d.visits > 0 ? `₹${Math.round(d.cpVisit).toLocaleString()}` : '--'}
                      </td>
                      <td className="px-5 py-3.5 text-gray-600 font-bold font-mono">
                        {d.bookings > 0 ? `₹${Math.round(d.cpBooking).toLocaleString()}` : '--'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className={`px-2 py-0.5 rounded-full font-bold ${d.conversion > 10 ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                          {d.conversion.toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.4 LEAD SOURCE INTEGRATION CARD SCREEN
          ---------------------------------------------------- */}
      {viewId === 'digital/lead-integration' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {configs.map((cfg) => {
              const isConfigSelected = selectedConfigId === cfg.id;

              return (
                <div
                  key={cfg.id}
                  className={`bg-white rounded-2xl border transition-all duration-300 p-5 space-y-4 shadow-3xs ${
                    cfg.enabled ? 'border-l-4 border-l-emerald-500 border-gray-150' : 'border-gray-150 opacity-80'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2.5">
                      <div className={`p-2 rounded-xl bg-gray-50 text-[#1e3a5f] border border-gray-100`}>
                        <Link className="w-5 h-5 text-cyan-600" />
                      </div>
                      <div>
                        <h4 className="font-extrabold text-sm text-gray-900">{cfg.name}</h4>
                        <span className="text-[9px] uppercase font-bold text-gray-400">Webhook Integration</span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        updateRecord('leadSourceConfigs', cfg.id, { enabled: !cfg.enabled });
                        showToast(`${cfg.name} ${!cfg.enabled ? 'Enabled' : 'Disabled'}`, 'success');
                      }}
                      className={`w-11 h-6 rounded-full p-1 transition-colors duration-200 focus:outline-none ${
                        cfg.enabled ? 'bg-emerald-500' : 'bg-gray-300'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        cfg.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {cfg.enabled && (
                    <div className="space-y-3 pt-2">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-gray-400">Integration Webhook URL</label>
                        <input
                          type="text"
                          readOnly
                          value={cfg.webhookUrl}
                          className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-mono text-[10px] text-gray-500 select-all"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-gray-400">Mock API Auth Token</label>
                        <input
                          type="text"
                          value={cfg.apiKey || 'No secret set'}
                          onChange={(e) => updateRecord('leadSourceConfigs', cfg.id, { apiKey: e.target.value })}
                          placeholder="Paste API authentication key"
                          className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded font-mono text-[10px] text-gray-600 focus:bg-white"
                        />
                      </div>

                      <div className="pt-2 flex justify-between items-center gap-2">
                        <button
                          onClick={() => triggerTestConnection(cfg.id)}
                          disabled={testingConnectionId !== null}
                          className="px-3 py-1.5 border border-gray-200 hover:bg-gray-50 text-gray-600 rounded text-[10px] font-bold flex items-center gap-1.5 transition-all"
                        >
                          <RefreshCw className={`w-3 h-3 ${testingConnectionId === cfg.id ? 'animate-spin text-cyan-600' : ''}`} />
                          <span>{testingConnectionId === cfg.id ? 'Connecting...' : 'Test Connection'}</span>
                        </button>

                        <button
                          onClick={() => setSelectedConfigId(isConfigSelected ? null : cfg.id)}
                          className="text-[10px] text-cyan-600 hover:text-cyan-700 font-bold flex items-center gap-0.5"
                        >
                          <span>{isConfigSelected ? 'Close Settings' : 'Edit Mapping'}</span>
                          <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isConfigSelected ? 'rotate-90' : ''}`} />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* EDIT MAPPING EXPANDABLE SCREEN */}
                  {cfg.enabled && isConfigSelected && (
                    <div className="mt-4 p-4 rounded-xl bg-gray-100/50 border border-gray-200/80 space-y-3.5 animate-in slide-in-from-top-2 duration-200">
                      <div className="flex justify-between items-center pb-2 border-b border-gray-200/60">
                        <span className="text-[10px] font-bold text-gray-500 uppercase">Field Mapping</span>
                        <span className="text-[9px] text-gray-400 font-mono">Portal field → CRM Field</span>
                      </div>

                      <div className="space-y-2">
                        {Object.entries(cfg.fieldMapping).map(([portalField, crmField]) => (
                          <div key={portalField} className="flex gap-2 items-center text-[11px]">
                            <span className="font-mono bg-white px-2 py-1 rounded text-gray-600 border border-gray-200 flex-1 truncate">
                              {portalField}
                            </span>
                            <span className="text-gray-400">→</span>
                            <select
                              value={crmField}
                              onChange={(e) => {
                                const nextMapping = { ...cfg.fieldMapping, [portalField]: e.target.value };
                                updateRecord('leadSourceConfigs', cfg.id, { fieldMapping: nextMapping });
                              }}
                              className="bg-white border border-gray-200 text-gray-700 rounded px-1.5 py-1 text-[11px] font-semibold w-28 focus:outline-none"
                            >
                              <option value="customerName">Customer Name</option>
                              <option value="email">Email Address</option>
                              <option value="phone">Phone Number</option>
                              <option value="budget">Budget Level</option>
                              <option value="notes">Requirement Notes</option>
                            </select>
                          </div>
                        ))}
                      </div>

                      {/* Default Assignment Rule */}
                      <div className="pt-3 border-t border-gray-200/60 space-y-2">
                        <label className="text-[9px] font-black uppercase text-gray-400">Default Assignment Rule</label>
                        <div className="flex gap-2">
                          <select
                            value={cfg.defaultAssignmentType}
                            onChange={(e) => {
                              updateRecord('leadSourceConfigs', cfg.id, {
                                defaultAssignmentType: e.target.value as any
                              });
                            }}
                            className="bg-white border border-gray-200 rounded px-2.5 py-1 text-[11px] font-semibold flex-1"
                          >
                            <option value="round-robin">Round Robin to Team</option>
                            <option value="user">Assign to Specific User</option>
                          </select>

                          {cfg.defaultAssignmentType === 'user' && (
                            <select
                              value={cfg.defaultAssignmentUser || ''}
                              onChange={(e) => {
                                updateRecord('leadSourceConfigs', cfg.id, {
                                  defaultAssignmentUser: e.target.value
                                });
                              }}
                              className="bg-white border border-gray-200 rounded px-2.5 py-1 text-[11px] font-semibold w-28"
                            >
                              {users.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ALERT QUEUE SCREEN */}
          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>Integration Alert Queue (Webhook Landing)</span>
              </h2>
              <span className="text-xs font-bold px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full">
                {unprocessedLeads.filter((l) => l.status === 'Unprocessed').length} Unprocessed Leads
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150">
                    <th className="px-5 py-3">Source Portal</th>
                    <th className="px-5 py-3">Payload Inspection</th>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Mapping Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {unprocessedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-8 text-gray-400 font-semibold">
                        Alert Queue is currently empty. Simulate a lead to view webhook landing!
                      </td>
                    </tr>
                  ) : (
                    unprocessedLeads.map((upl) => (
                      <tr key={upl.id} className="hover:bg-gray-50/40 transition-colors">
                        <td className="px-5 py-4 font-bold text-gray-900">{upl.source}</td>
                        <td className="px-5 py-4">
                          <pre className="p-2.5 bg-gray-50 border border-gray-150 rounded text-[10px] font-mono text-gray-600 max-w-sm overflow-x-auto leading-relaxed">
                            {JSON.stringify(upl.payload, null, 2)}
                          </pre>
                        </td>
                        <td className="px-5 py-4 font-mono text-gray-500">{upl.createdOn}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                              upl.status === 'Processed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                                : 'bg-amber-50 text-amber-700 border border-amber-150 animate-pulse'
                            }`}
                          >
                            {upl.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {upl.status === 'Unprocessed' ? (
                            <button
                              onClick={() => triggerProcessLead(upl)}
                              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded text-[10px] shadow-3xs transition-all flex items-center gap-1 ml-auto"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Process Lead</span>
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-600 flex items-center justify-end gap-1">
                              <Check className="w-4 h-4" /> Processed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.5 API TEST MANAGER
          ---------------------------------------------------- */}
      {viewId === 'digital/api-test' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in duration-200">
          {/* Test Manager Panel */}
          <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm space-y-4">
            <h3 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-600" />
              <span>API Integration Configurator</span>
            </h3>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase">Select Target Source Portal</label>
                <select
                  value={selectedApiSource}
                  onChange={(e) => loadPayloadTemplate(e.target.value)}
                  className="w-full mt-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                >
                  <option value="facebook">Facebook Lead Ads</option>
                  <option value="google">Google Ads</option>
                  <option value="magicbricks">MagicBricks</option>
                  <option value="website">Website Form</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-gray-500 uppercase">JSON Webhook Payload Body</label>
                  <button
                    onClick={() => loadPayloadTemplate(selectedApiSource)}
                    className="text-[10px] text-cyan-600 font-bold hover:underline"
                  >
                    Reset Template
                  </button>
                </div>
                <textarea
                  rows={8}
                  value={apiTestPayload}
                  onChange={(e) => setApiTestPayload(e.target.value)}
                  className="w-full mt-1.5 p-3 bg-gray-900 text-cyan-400 font-mono text-[11px] rounded border border-gray-800 leading-relaxed focus:outline-none"
                />
              </div>

              <button
                onClick={handleTestMapping}
                className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Code className="w-4 h-4" />
                <span>Test Webhook Fields Mapping</span>
              </button>
            </div>
          </div>

          {/* Mapping results */}
          <div className="bg-[#1e3a5f] text-white p-6 rounded-xl shadow-md space-y-6 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex justify-between items-center pb-4 border-b border-blue-900/40">
                <div>
                  <p className="text-[9px] text-cyan-300 font-bold uppercase tracking-wider">MAPPED RESPONSE SIMULATION</p>
                  <h4 className="font-extrabold text-base">Enquiry Intake Preview</h4>
                </div>
                <Terminal className="w-6 h-6 text-cyan-400" />
              </div>

              {apiTestResult === null ? (
                <div className="text-center py-12 text-blue-200/50 text-xs">
                  <p>Click "Test Webhook Fields Mapping" to simulate portal mappings.</p>
                </div>
              ) : !apiTestResult.success ? (
                <div className="p-4 bg-red-950/40 border border-red-900 rounded text-xs text-red-300 space-y-1.5">
                  <p className="font-extrabold">Mapping Error</p>
                  <p className="font-mono text-[11px]">{apiTestResult.error}</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 bg-blue-950/40 border border-blue-900/30 rounded-xl space-y-3.5 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-[9px] text-gray-400 block uppercase font-bold">Customer Name</span>
                        <span className="font-black text-white">{apiTestResult.mappedEnquiry.customerName || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 block uppercase font-bold">Lead Source</span>
                        <span className="font-black text-white">{apiTestResult.mappedEnquiry.source || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 block uppercase font-bold">Email Address</span>
                        <span className="font-bold text-gray-300">{apiTestResult.mappedEnquiry.email || 'N/A'}</span>
                      </div>
                      <div>
                        <span className="text-[9px] text-gray-400 block uppercase font-bold">Mobile Phone</span>
                        <span className="font-bold text-gray-300">{apiTestResult.mappedEnquiry.phone || 'N/A'}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-blue-900/30">
                      <span className="text-[9px] text-gray-400 block uppercase font-bold">Default Assignment Link</span>
                      <span className="font-bold text-cyan-300 flex items-center gap-1.5 mt-0.5">
                        <UserCheck className="w-3.5 h-3.5" />
                        {apiTestResult.mappedEnquiry.assignedTo}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-blue-900/30">
                      <span className="text-[9px] text-gray-400 block uppercase font-bold">Captured Notes</span>
                      <p className="text-gray-300 italic mt-0.5 font-mono text-[11px]">
                        "{apiTestResult.mappedEnquiry.notes || 'No comments found.'}"
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <p className="font-bold text-cyan-300">Mapped Webhook Parameters</p>
                    <div className="flex flex-wrap gap-1.5">
                      {apiTestResult.matchedFields.map((field: string) => (
                        <span key={field} className="px-2.5 py-0.5 bg-blue-950 text-cyan-300 border border-blue-900 rounded font-mono text-[10px] font-semibold">
                          ✓ {field}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {apiTestResult && apiTestResult.success && (
              <button
                onClick={handleSaveTestEnquiry}
                className="w-full py-2.5 bg-cyan-500 hover:bg-cyan-600 active:bg-cyan-700 text-[#1e3a5f] font-bold rounded-lg text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Publish Mapping into Live Leads</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.6 DEDICATED WEBHOOK ALERT QUEUE VIEW
          ---------------------------------------------------- */}
      {viewId === 'digital/alert-queue' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-black text-base text-gray-950 uppercase tracking-tight flex items-center gap-2">
                <Terminal className="w-5 h-5 text-cyan-600" />
                <span>Integration Webhook Alert Queue</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Real-time ingestion funnel showing raw webhook payloads from connected digital property portals.
              </p>
            </div>

            <div className="flex gap-2 w-full sm:w-auto shrink-0">
              <button
                onClick={() => {
                  // Simulate an incoming webhook payload
                  const portals = ['facebook', 'magicbricks', 'google', 'website'];
                  const randomPortal = portals[Math.floor(Math.random() * portals.length)];
                  // Simulate lead function already exists in component!
                  const names = ['Kishore Kumar', 'Raveena Tandon', 'Karishma Kapoor', 'Sanjay Dutt'];
                  const chosenName = names[Math.floor(Math.random() * names.length)];
                  const randomPhone = `+91 98${Math.floor(Math.random() * 90000000 + 10000000)}`;
                  const randomEmail = `${chosenName.toLowerCase().replace(' ', '.')}@gmail.com`;
                  
                  let payload: any = {};
                  if (randomPortal === 'facebook') {
                    payload = { full_name: chosenName, email_address: randomEmail, phone_number: randomPhone, ad_name: 'Festive Campaign Facebook' };
                  } else if (randomPortal === 'magicbricks') {
                    payload = { LeadName: chosenName, LeadEmail: randomEmail, LeadMobile: randomPhone, QueryText: '3BHK ready possession' };
                  } else {
                    payload = { name: chosenName, email: randomEmail, phone: randomPhone, requirement: '2BHK affordable flat' };
                  }

                  const newUpl: UnprocessedLead = {
                    id: `upl-${Math.random().toString(36).substring(2, 9)}`,
                    source: randomPortal === 'facebook' ? 'Facebook Lead Ads' : randomPortal === 'magicbricks' ? 'MagicBricks' : 'Google Ads',
                    payload,
                    status: 'Unprocessed',
                    createdOn: new Date().toISOString().split('T')[0]
                  };

                  addRecord('unprocessedLeads', newUpl);
                  showToast(`Simulated new incoming webhook lead from ${newUpl.source}!`, 'success');
                }}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Simulate Webhook Call</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-150 shadow-2xs overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="font-extrabold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-500 animate-pulse" />
                <span>Pending Hook Payloads</span>
              </h2>
              <span className="text-xs font-bold px-2.5 py-0.5 bg-amber-50 text-amber-700 rounded-full font-mono">
                {unprocessedLeads.filter((l) => l.status === 'Unprocessed').length} Unresolved
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-100/50 text-[10px] uppercase font-bold tracking-wider text-gray-500 border-b border-gray-150 select-none">
                    <th className="px-5 py-3">Source Channel</th>
                    <th className="px-5 py-3">JSON Raw Payload Inbound</th>
                    <th className="px-5 py-3">Timestamp</th>
                    <th className="px-5 py-3">Parsing Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {unprocessedLeads.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-gray-400 font-semibold">
                        Alert Queue is currently empty. Click "Simulate Webhook Call" to trigger instant landing!
                      </td>
                    </tr>
                  ) : (
                    unprocessedLeads.map((upl) => (
                      <tr key={upl.id} className="hover:bg-gray-50/40 transition-colors">
                        <td className="px-5 py-4 font-bold text-gray-900">{upl.source}</td>
                        <td className="px-5 py-4">
                          <pre className="p-2.5 bg-gray-50 border border-gray-150 rounded text-[10px] font-mono text-gray-600 max-w-sm overflow-x-auto leading-relaxed">
                            {JSON.stringify(upl.payload, null, 2)}
                          </pre>
                        </td>
                        <td className="px-5 py-4 font-mono text-gray-500">{upl.createdOn}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`px-2.5 py-1 text-[10px] font-bold rounded-full ${
                              upl.status === 'Processed'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-150'
                                : 'bg-amber-50 text-amber-700 border border-amber-150'
                            }`}
                          >
                            {upl.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {upl.status === 'Unprocessed' ? (
                            <button
                              onClick={() => triggerProcessLead(upl)}
                              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded text-[10px] shadow-3xs transition-all flex items-center gap-1 ml-auto cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Process Lead</span>
                            </button>
                          ) : (
                            <span className="text-[10px] font-bold text-emerald-600 flex items-center justify-end gap-1">
                              <Check className="w-4 h-4" /> Processed
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.7 DYNAMIC LEAD SOURCE CONTACT TYPE CLASSIFICATION RULES
          ---------------------------------------------------- */}
      {viewId === 'digital/contact-type' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs">
            <h3 className="font-black text-base text-gray-900 uppercase tracking-tight flex items-center gap-2">
              <Sliders className="w-5 h-5 text-cyan-600" />
              <span>Lead Classification & Contact Type Rules</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Establish central system criteria to automatically classify incoming portal leads as Hot, Warm, or Cold based on interest metrics.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Rule Configuration Sliders */}
            <div className="md:col-span-2 bg-white p-6 rounded-xl border border-gray-150 shadow-xs space-y-6">
              <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-wider">Classification Thresholds</h4>

              <div className="space-y-5 text-xs font-semibold">
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Hot Classification Threshold (Budget minimum in Lakhs)</span>
                    <span className="px-2 py-0.5 bg-rose-50 text-rose-600 font-bold font-mono rounded">₹{hotBudgetLimit}L +</span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="300"
                    step="10"
                    value={hotBudgetLimit}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setHotBudgetLimit(val);
                      if (val <= warmBudgetLimit) setWarmBudgetLimit(val - 10);
                    }}
                    className="w-full accent-rose-500"
                  />
                  <p className="text-[10px] text-gray-400">Leads with budgets exceeding this are instantly tagged Hot and given priority callbacks.</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-gray-50">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-700">Warm Classification Threshold (Budget minimum in Lakhs)</span>
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-600 font-bold font-mono rounded">₹{warmBudgetLimit}L - ₹{hotBudgetLimit}L</span>
                  </div>
                  <input
                    type="range"
                    min="20"
                    max="200"
                    step="10"
                    value={warmBudgetLimit}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (val >= hotBudgetLimit) return;
                      setWarmBudgetLimit(val);
                    }}
                    className="w-full accent-amber-500"
                  />
                  <p className="text-[10px] text-gray-400">Leads within this budget range are classified as Warm. Below this are automatically tagged Cold.</p>
                </div>
              </div>

              {/* Toggle Rule List */}
              <div className="pt-6 border-t border-gray-100 space-y-4">
                <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-wider">Active Classification Toggles</h4>

                <div className="space-y-3.5 text-xs font-bold text-gray-700">
                  <div className="flex items-center justify-between p-3 bg-gray-50/60 rounded-xl border border-gray-100">
                    <div>
                      <p className="text-gray-900">Auto-route Channel Partner (CP) Leads as 'Hot'</p>
                      <p className="text-[10px] font-normal text-gray-400 mt-0.5">Regardless of budget, mark all CP referenced leads as hot/premium.</p>
                    </div>
                    <button
                      onClick={() => setAutoRouteCP(!autoRouteCP)}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${autoRouteCP ? 'bg-cyan-600' : 'bg-gray-300'}`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform ${autoRouteCP ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50/60 rounded-xl border border-gray-100">
                    <div>
                      <p className="text-gray-900">Flag invalid phone numbers as 'Cold'</p>
                      <p className="text-[10px] font-normal text-gray-400 mt-0.5">Leads with incorrect country codes or digits under 10 are classified as cold.</p>
                    </div>
                    <button
                      onClick={() => setInvalidPhoneFilter(!invalidPhoneFilter)}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${invalidPhoneFilter ? 'bg-cyan-600' : 'bg-gray-300'}`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform ${invalidPhoneFilter ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50/60 rounded-xl border border-gray-100">
                    <div>
                      <p className="text-gray-900">Route High Budget 'Hot' Leads directly to Sales Manager</p>
                      <p className="text-[10px] font-normal text-gray-400 mt-0.5">Bypass round robin to instantly assign priority leads to the team leader.</p>
                    </div>
                    <button
                      onClick={() => setSeniorAssignedThreshold(!seniorAssignedThreshold)}
                      className={`w-10 h-5 rounded-full p-0.5 transition-colors ${seniorAssignedThreshold ? 'bg-cyan-600' : 'bg-gray-300'}`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow transform transition-transform ${seniorAssignedThreshold ? 'translate-x-5' : 'translate-x-0'}`} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-150 flex justify-end">
                <button
                  onClick={() => {
                    showToast('Classification rules updated successfully!', 'success');
                  }}
                  className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Save Routing Rules
                </button>
              </div>
            </div>

            {/* Current Metrics / Preview */}
            <div className="bg-[#1e3a5f] text-white p-6 rounded-xl shadow-md flex flex-col justify-between">
              <div className="space-y-4">
                <h4 className="font-extrabold text-xs text-cyan-300 uppercase tracking-widest">Active Classifications</h4>
                
                <div className="space-y-4 pt-2">
                  <div className="p-3 bg-blue-950/40 rounded-xl border border-blue-900/30 flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-xs">Hot Enquiries</p>
                      <p className="text-[10px] text-gray-300">{"Budget >= ₹"}{hotBudgetLimit}{"L"}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-rose-500/20 text-rose-300 font-mono font-black text-xs rounded-lg border border-rose-500/30">
                      PRIORITY 1
                    </span>
                  </div>

                  <div className="p-3 bg-blue-950/40 rounded-xl border border-blue-900/30 flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-xs">Warm Enquiries</p>
                      <p className="text-[10px] text-gray-300">{"₹"}{warmBudgetLimit}{"L - ₹"}{hotBudgetLimit}{"L"}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-amber-500/20 text-amber-300 font-mono font-black text-xs rounded-lg border border-amber-500/30">
                      PRIORITY 2
                    </span>
                  </div>

                  <div className="p-3 bg-blue-950/40 rounded-xl border border-blue-900/30 flex items-center justify-between">
                    <div>
                      <p className="font-extrabold text-xs">Cold Enquiries</p>
                      <p className="text-[10px] text-gray-300">{"Budget < ₹"}{warmBudgetLimit}{"L"}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-blue-500/20 text-blue-300 font-mono font-black text-xs rounded-lg border border-blue-500/30">
                      STANDARD
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-blue-900/30 text-xs text-blue-200 leading-relaxed">
                <p className="font-semibold">✓ Live Engine Running</p>
                <p className="text-[10px] text-blue-300 mt-1">Classification rules apply to Facebook Lead Ads, Google Ads, MagicBricks, and bulk Excel spreadsheets on intake.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ----------------------------------------------------
          5.8 BULK ENQUIRY IMPORT (EXCEL / CSV ENGINE)
          ---------------------------------------------------- */}
      {viewId === 'digital/import-excel' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-black text-base text-gray-950 uppercase tracking-tight flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-cyan-600" />
                <span>Bulk Enquiry Import (Excel / CSV Engine)</span>
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Upload your external lead manifests, map spreadsheet columns, and run live validation for batch ingestion.
              </p>
            </div>

            <button
              onClick={() => {
                // Download dummy template
                showToast('Sample EstatePro_Leads_Template.xlsx downloaded!', 'info');
              }}
              className="px-3.5 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 font-extrabold text-xs rounded-xl transition-all flex items-center gap-1.5 shrink-0"
            >
              <Download className="w-4 h-4 text-cyan-600" />
              <span>Get Import Template</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Upload Area */}
            <div className="lg:col-span-1 space-y-6">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                    const f = e.dataTransfer.files[0];
                    setSelectedFile({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` });
                    setIsUploading(true);
                    setTimeout(() => {
                      setIsUploading(false);
                      showToast('Excel parsed! Mapped 5 rows of client records.', 'success');
                    }, 1200);
                  }
                }}
                className={`p-8 bg-white rounded-xl border-2 border-dashed text-center space-y-4 transition-all duration-200 ${
                  isDragOver ? 'border-cyan-500 bg-cyan-50/10' : 'border-gray-200'
                }`}
              >
                <div className="w-12 h-12 bg-cyan-50 text-cyan-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                  <Download className="w-6 h-6 rotate-180" />
                </div>
                
                <div className="space-y-1.5">
                  <p className="text-xs font-extrabold text-gray-800">
                    Drag and Drop Excel or CSV Manifest File here
                  </p>
                  <p className="text-[10px] text-gray-400 font-semibold">
                    Supports XLS, XLSX, CSV formats (Max 10MB)
                  </p>
                </div>

                <div className="relative pt-2">
                  <input
                    type="file"
                    accept=".csv, .xls, .xlsx"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        const f = e.target.files[0];
                        setSelectedFile({ name: f.name, size: `${(f.size / 1024).toFixed(1)} KB` });
                        setIsUploading(true);
                        setTimeout(() => {
                          setIsUploading(false);
                          showToast('Excel parsed! Mapped 5 rows of client records.', 'success');
                        }, 1200);
                      }
                    }}
                    className="hidden"
                    id="excel-import-picker"
                  />
                  <label
                    htmlFor="excel-import-picker"
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-[11px] rounded-lg transition-colors cursor-pointer inline-block shadow-sm"
                  >
                    Browse Local Files
                  </label>
                </div>
              </div>

              {selectedFile && (
                <div className="bg-white p-4 rounded-xl border border-cyan-150 bg-cyan-50/10 space-y-3 animate-in fade-in duration-200 text-xs">
                  <div className="flex justify-between items-start">
                    <div className="space-y-0.5">
                      <p className="font-extrabold text-gray-900 truncate max-w-[180px]">{selectedFile.name}</p>
                      <p className="text-[10px] text-gray-400 font-mono">{selectedFile.size}</p>
                    </div>
                    {isUploading ? (
                      <RefreshCw className="w-4 h-4 text-cyan-600 animate-spin" />
                    ) : (
                      <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                        Ready
                      </span>
                    )}
                  </div>

                  <div className="pt-2 border-t border-gray-100 space-y-2">
                    <p className="font-bold text-[10px] text-gray-500 uppercase">Column Mapping Status</p>
                    <div className="space-y-1 text-[11px] font-semibold text-gray-700">
                      <div className="flex justify-between">
                        <span>Lead Name column</span>
                        <span className="text-cyan-600">→ customerName ✓</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Lead Mobile column</span>
                        <span className="text-cyan-600">→ phone ✓</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Lead Email column</span>
                        <span className="text-cyan-600">→ email ✓</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Ingestion Table */}
            <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-gray-150 shadow-xs flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="font-extrabold text-xs text-gray-400 uppercase tracking-wider">Spreadsheet Row Validations</h4>
                  <span className="text-[10px] font-bold text-gray-400 font-mono">5 Records Found</span>
                </div>

                <div className="overflow-x-auto border border-gray-100 rounded-lg">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-gray-50 text-gray-500 uppercase font-bold tracking-wider border-b border-gray-150">
                        <th className="px-4 py-2.5">Name</th>
                        <th className="px-4 py-2.5">Phone</th>
                        <th className="px-4 py-2.5">Project</th>
                        <th className="px-4 py-2.5">Status Check</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 font-semibold text-gray-700">
                      {importedRows.map((row) => (
                        <tr key={row.id} className="hover:bg-gray-50/40">
                          <td className="px-4 py-3 text-gray-900 font-bold">{row.customerName}</td>
                          <td className="px-4 py-3 font-mono">{row.phone}</td>
                          <td className="px-4 py-3">{row.project}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                                row.status === 'Valid'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                                  : 'bg-rose-50 text-rose-700 border border-rose-100'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-between items-center gap-4">
                <p className="text-[10px] text-gray-400 leading-relaxed max-w-sm">
                  Rows with 'Valid' status checks are pipelined as active enquiries. Rows with errors can be resolved or skipped during batch ingestion.
                </p>
                
                <button
                  onClick={() => {
                    if (!selectedFile) {
                      showToast('Please select or upload a lead spreadsheet first', 'warning');
                      return;
                    }

                    // Ingest valid leads
                    const validLeads = importedRows.filter(r => r.status === 'Valid');
                    validLeads.forEach(l => {
                      addRecord('enquiries', {
                        id: `enq-${Math.random().toString(36).substring(2, 9)}`,
                        customerName: l.customerName,
                        email: l.email,
                        phone: l.phone,
                        source: 'Bulk Import (Excel)',
                        status: 'New',
                        projectInterested: l.project,
                        budget: l.budget,
                        date: new Date().toISOString().split('T')[0],
                        assignedTo: state.currentUser?.name || 'Priya Sharma',
                        notes: 'Batch ingested from Excel spreadsheet.'
                      });
                    });

                    showToast(`Successfully ingested ${validLeads.length} leads from spreadsheet into CRM!`, 'success');
                    setSelectedFile(null);
                  }}
                  className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold text-xs rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  Ingest & Pipeline Batch Leads
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD CAMPAIGN */}
      {showAddCampaignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-lg w-full overflow-hidden shadow-xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-150 flex justify-between items-center">
              <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Launch New Digital Campaign</h3>
              <button
                onClick={() => setShowAddCampaignModal(false)}
                className="text-gray-400 hover:text-gray-600 font-extrabold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateCampaignSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Campaign Name*</label>
                  <input
                    type="text"
                    required
                    value={newCampaign.name}
                    onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                    placeholder="e.g. Premium Segment Targeting"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Target Project*</label>
                  <select
                    required
                    value={newCampaign.projectId}
                    onChange={(e) => setNewCampaign({ ...newCampaign, projectId: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="">-- Select Project --</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Campaign Status*</label>
                  <select
                    required
                    value={newCampaign.status}
                    onChange={(e) => setNewCampaign({ ...newCampaign, status: e.target.value as any })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="Planned">Planned</option>
                    <option value="Running">Running</option>
                    <option value="Completed">Completed</option>
                    <option value="Paused">Paused</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Media Channel (master)*</label>
                  <select
                    value={newCampaign.media}
                    onChange={(e) => setNewCampaign({ ...newCampaign, media: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="">-- Select Master Channel --</option>
                    {state.masters_media?.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    )) || (
                      <>
                        <option value="Facebook Ads">Facebook Ads</option>
                        <option value="Google Search">Google Search</option>
                        <option value="Newspaper Print">Newspaper Print</option>
                        <option value="Outdoor Signage">Outdoor Signage</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Agency Handler (master)*</label>
                  <select
                    value={newCampaign.agency}
                    onChange={(e) => setNewCampaign({ ...newCampaign, agency: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="">-- Select Master Agency --</option>
                    {state.masters_agency?.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    )) || (
                      <>
                        <option value="Highrise Marketing">Highrise Marketing</option>
                        <option value="Alpha Digitizing">Alpha Digitizing</option>
                        <option value="Outdoors India Ltd">Outdoors India Ltd</option>
                        <option value="LINTAS Ads">LINTAS Ads</option>
                      </>
                    )}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Budget Amount (Lakhs)*</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newCampaign.budget}
                    onChange={(e) => setNewCampaign({ ...newCampaign, budget: e.target.value })}
                    placeholder="e.g. 5.0"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Target Leads Goal*</label>
                  <input
                    type="number"
                    required
                    value={newCampaign.targetLeads}
                    onChange={(e) => setNewCampaign({ ...newCampaign, targetLeads: e.target.value })}
                    placeholder="e.g. 100"
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Start Date*</label>
                  <input
                    type="date"
                    required
                    value={newCampaign.startDate}
                    onChange={(e) => setNewCampaign({ ...newCampaign, startDate: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">End Date*</label>
                  <input
                    type="date"
                    required
                    value={newCampaign.endDate}
                    onChange={(e) => setNewCampaign({ ...newCampaign, endDate: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                  />
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Description</label>
                  <textarea
                    rows={2}
                    value={newCampaign.description}
                    onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
                    className="w-full mt-1 p-2.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowAddCampaignModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-sm transition-colors"
                >
                  Save Campaign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: LOG MEDIA BILL */}
      {showAddBillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-md w-full overflow-hidden shadow-xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-150 flex justify-between items-center">
              <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Log Campaign Media Invoice</h3>
              <button
                onClick={() => setShowAddBillModal(false)}
                className="text-gray-400 hover:text-gray-600 font-extrabold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateBillSubmit} className="p-6 space-y-4">
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Target Campaign Allocation*</label>
                  <select
                    required
                    value={newBill.campaignId}
                    onChange={(e) => setNewBill({ ...newBill, campaignId: e.target.value })}
                    className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="">-- Select Campaign --</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Invoice / Bill No*</label>
                    <input
                      type="text"
                      required
                      value={newBill.billNo}
                      onChange={(e) => setNewBill({ ...newBill, billNo: e.target.value })}
                      placeholder="e.g. AD-2026-880"
                      className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Invoice Date*</label>
                    <input
                      type="date"
                      required
                      value={newBill.billDate}
                      onChange={(e) => setNewBill({ ...newBill, billDate: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Invoice Cost Amount (Lakhs)*</label>
                    <input
                      type="number"
                      step="0.001"
                      required
                      value={newBill.amount}
                      onChange={(e) => setNewBill({ ...newBill, amount: e.target.value })}
                      placeholder="e.g. 1.25"
                      className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Central GST (%)</label>
                    <input
                      type="number"
                      required
                      value={newBill.gstPercent}
                      onChange={(e) => setNewBill({ ...newBill, gstPercent: e.target.value })}
                      className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase text-gray-400">Payment Status*</label>
                    <select
                      required
                      value={newBill.paymentStatus}
                      onChange={(e) => setNewBill({ ...newBill, paymentStatus: e.target.value as any })}
                      className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Paid">Paid</option>
                    </select>
                  </div>

                  {newBill.paymentStatus === 'Paid' && (
                    <div>
                      <label className="text-[10px] font-black uppercase text-gray-400">Paid Date*</label>
                      <input
                        type="date"
                        required
                        value={newBill.paidDate}
                        onChange={(e) => setNewBill({ ...newBill, paidDate: e.target.value })}
                        className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setShowAddBillModal(false)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg shadow-sm transition-colors"
                >
                  Log Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: PROCESS UNPROCESSED LEAD FROM INTEGRATIONS */}
      {processingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-gray-150 max-w-lg w-full overflow-hidden shadow-xl animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-150 flex justify-between items-center">
              <div>
                <h3 className="font-black text-sm text-gray-900 uppercase tracking-tight">Process Portal Webhook Lead</h3>
                <p className="text-[10px] text-gray-400 font-mono mt-0.5">SOURCE: {processingLead.source}</p>
              </div>
              <button
                onClick={() => setProcessingLead(null)}
                className="text-gray-400 hover:text-gray-600 font-extrabold text-sm"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProcessLeadSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Customer Name*</label>
                  <input
                    type="text"
                    required
                    value={processForm.customerName}
                    onChange={(e) => setProcessForm({ ...processForm, customerName: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Phone Number*</label>
                  <input
                    type="text"
                    required
                    value={processForm.phone}
                    onChange={(e) => setProcessForm({ ...processForm, phone: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Email Address</label>
                  <input
                    type="email"
                    value={processForm.email}
                    onChange={(e) => setProcessForm({ ...processForm, email: e.target.value })}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Lead Source Attribution</label>
                  <input
                    type="text"
                    readOnly
                    value={processForm.source}
                    className="w-full mt-1 px-3 py-1.5 bg-gray-100 border border-gray-200 rounded text-xs text-gray-500 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Project Interested</label>
                  <select
                    value={processForm.projectInterested}
                    onChange={(e) => setProcessForm({ ...processForm, projectInterested: e.target.value })}
                    className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black uppercase text-gray-400">Budget Estimate</label>
                  <select
                    value={processForm.budget}
                    onChange={(e) => setProcessForm({ ...processForm, budget: e.target.value })}
                    className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="60L - 80L">60L - 80L</option>
                    <option value="80L - 1.2Cr">80L - 1.2Cr</option>
                    <option value="1.2Cr - 1.5Cr">1.2Cr - 1.5Cr</option>
                    <option value="1.5Cr - 2Cr">1.5Cr - 2Cr</option>
                    <option value="2Cr+">2Cr+</option>
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Associate with Campaign Campaign</label>
                  <select
                    value={processForm.campaignId}
                    onChange={(e) => setProcessForm({ ...processForm, campaignId: e.target.value })}
                    className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-xs"
                  >
                    <option value="">-- No Campaign Link --</option>
                    {campaigns.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2">
                  <label className="text-[10px] font-black uppercase text-gray-400">Intake Notes</label>
                  <textarea
                    rows={2}
                    value={processForm.notes}
                    onChange={(e) => setProcessForm({ ...processForm, notes: e.target.value })}
                    className="w-full mt-1 p-2.5 bg-gray-50 border border-gray-200 rounded text-xs focus:bg-white"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setProcessingLead(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition-colors"
                >
                  Cancel Reject
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Log Live Enquiry</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
