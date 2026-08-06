/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useCRM } from '../context/CRMContext';
import { DataTable } from '../components/DataTable';
import { FormModal } from '../components/FormModal';
import { Project, Tower, Unit, Booking, Campaign, ChannelPartner, User, Target, CRMState } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { InventoryView } from './InventoryView';
import { QuotationWizardView } from './QuotationWizardView';
import { MarketingView } from './MarketingView';
import { ChannelPartnersView } from './ChannelPartnersView';
import { CampaignMastersView } from './CampaignMastersView';
import { ChannelPartnerReportsView } from './ChannelPartnerReportsView';
import { NewBookingView } from './NewBookingView';
import { BookingsAllView } from './BookingsAllView';
import { PaymentScheduleView } from './PaymentScheduleView';
import { BookingTargetsView } from './BookingTargetsView';
import { ReportsView } from './ReportsView';
import { UsersRolesView } from './UsersRolesView';
import {
  Building2,
  Layers,
  Home,
  CheckSquare,
  FileSpreadsheet,
  Megaphone,
  Handshake,
  Users,
  Target as TargetIcon,
  Settings,
  Grid3X3,
  Calculator,
  Download,
  DollarSign,
  Briefcase,
  Sliders,
  Shield,
  Clock,
  PlayCircle,
  HelpCircle,
  MessageSquare,
  Award,
  RefreshCw,
  AlertCircle,
  PhoneCall,
  GraduationCap,
  Globe,
  MapPin,
  Navigation,
  Wallet,
  Calendar,
  Heart,
  Car,
  Map,
  Tv,
  Sparkles,
  FileText,
  CreditCard,
  ListTodo,
  Check,
  Trash2,
  Edit2,
  UserPlus,
  Compass,
  Landmark,
  Search,
} from 'lucide-react';

export interface MasterConfig {
  id: string;
  name: string;
  category: 'Enquiry & Lead' | 'Customer Profile' | 'Location & Property' | 'Organization & System';
  icon: React.ComponentType<any>;
  description: string;
  fields: {
    name: string;
    label: string;
    type: 'text' | 'number' | 'boolean' | 'select';
    options?: string[];
    required?: boolean;
  }[];
}

export const MASTERS_CONFIG: MasterConfig[] = [
  // Category A — Enquiry & Lead Masters
  {
    id: 'masters_enquiryType',
    name: 'Enquiry Type',
    category: 'Enquiry & Lead',
    icon: MessageSquare,
    description: 'Enquiry types e.g. Walk-in, Phone, Website, Referral, CP',
    fields: [{ name: 'name', label: 'Enquiry Type Name', type: 'text', required: true }]
  },
  {
    id: 'masters_sourceOfInformation',
    name: 'Source of Information',
    category: 'Enquiry & Lead',
    icon: Megaphone,
    description: 'Newspaper, Hoarding, Facebook, MagicBricks, 99acres',
    fields: [{ name: 'name', label: 'Source Name', type: 'text', required: true }]
  },
  {
    id: 'masters_contactType',
    name: 'Contact Type (Status Color)',
    category: 'Enquiry & Lead',
    icon: Users,
    description: 'Hot, Warm, Cold segmentation with color codes',
    fields: [
      { name: 'name', label: 'Contact Type Name', type: 'text', required: true },
      { name: 'color', label: 'HEX Color Code (e.g. #ef4444)', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_prospectGrade',
    name: 'Prospect Grade',
    category: 'Enquiry & Lead',
    icon: Award,
    description: 'Grade customer readiness to buy: A (<30d), B (1-3m), C, D',
    fields: [{ name: 'name', label: 'Grade Description', type: 'text', required: true }]
  },
  {
    id: 'masters_leadStage',
    name: 'Lead Stage',
    category: 'Enquiry & Lead',
    icon: RefreshCw,
    description: 'Pipeline stages: New, Qualified, Site Visit, Booking',
    fields: [
      { name: 'name', label: 'Stage Name', type: 'text', required: true },
      { name: 'color', label: 'HEX Color Code', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_lostReason',
    name: 'Lost Reason',
    category: 'Enquiry & Lead',
    icon: AlertCircle,
    description: 'Pre-defined reasons for marking an enquiry as Lost',
    fields: [{ name: 'name', label: 'Reason Description', type: 'text', required: true }]
  },
  {
    id: 'masters_firstQuestion',
    name: 'First Question Asked',
    category: 'Enquiry & Lead',
    icon: HelpCircle,
    description: 'Client’s first query e.g. Price, Possession, Location',
    fields: [{ name: 'name', label: 'First Question text', type: 'text', required: true }]
  },
  {
    id: 'masters_followupMode',
    name: 'Followup Mode',
    category: 'Enquiry & Lead',
    icon: PhoneCall,
    description: 'Follow-up modes: Call, WhatsApp, Email, In-Person',
    fields: [{ name: 'name', label: 'Followup Mode Name', type: 'text', required: true }]
  },

  // Category B — Customer Profile Masters
  {
    id: 'masters_occupation',
    name: 'Occupation',
    category: 'Customer Profile',
    icon: Briefcase,
    description: 'Salaried, Business, Self-Employed Professional, NRI',
    fields: [{ name: 'name', label: 'Occupation Type', type: 'text', required: true }]
  },
  {
    id: 'masters_organization',
    name: 'Organization (Employer)',
    category: 'Customer Profile',
    icon: Building2,
    description: 'Client employer organizations (TCS, Infosys, Reliance)',
    fields: [{ name: 'name', label: 'Organization Name', type: 'text', required: true }]
  },
  {
    id: 'masters_designation',
    name: 'Designation',
    category: 'Customer Profile',
    icon: Shield,
    description: 'Client roles: Manager, Director, Vice President, Owner',
    fields: [{ name: 'name', label: 'Designation Title', type: 'text', required: true }]
  },
  {
    id: 'masters_education',
    name: 'Education',
    category: 'Customer Profile',
    icon: GraduationCap,
    description: 'Graduate, Post-Graduate, Doctorate, Professional Degree',
    fields: [{ name: 'name', label: 'Education Level', type: 'text', required: true }]
  },
  {
    id: 'masters_nationality',
    name: 'Nationality',
    category: 'Customer Profile',
    icon: Globe,
    description: 'Nationalities: Indian, NRI, Foreign National',
    fields: [{ name: 'name', label: 'Nationality', type: 'text', required: true }]
  },
  {
    id: 'masters_fundingSource',
    name: 'Funding Source',
    category: 'Customer Profile',
    icon: DollarSign,
    description: 'Funding options: Self-Funded, Home Loan, Loan + Self',
    fields: [{ name: 'name', label: 'Funding Source', type: 'text', required: true }]
  },

  // Category C — Location & Property Masters
  {
    id: 'masters_location',
    name: 'Location Directory',
    category: 'Location & Property',
    icon: MapPin,
    description: 'System micro-markets with City, State, Country data',
    fields: [
      { name: 'name', label: 'Location Area Name', type: 'text', required: true },
      { name: 'city', label: 'City', type: 'text', required: true },
      { name: 'state', label: 'State', type: 'text', required: true },
      { name: 'country', label: 'Country', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_prospectLocation',
    name: 'Prospect Location',
    category: 'Location & Property',
    icon: Navigation,
    description: 'Preferred sector locations where prospects look to buy',
    fields: [{ name: 'name', label: 'Location / Sector', type: 'text', required: true }]
  },
  {
    id: 'masters_budgetRange',
    name: 'Budget Range',
    category: 'Location & Property',
    icon: Wallet,
    description: 'Pre-defined bracket values (e.g. 50–75L, 1–1.5Cr)',
    fields: [
      { name: 'name', label: 'Budget Code Name', type: 'text', required: true },
      { name: 'minBudget', label: 'Minimum Budget (Lakhs)', type: 'number', required: true },
      { name: 'maxBudget', label: 'Maximum Budget (Lakhs)', type: 'number', required: true }
    ]
  },
  {
    id: 'masters_unitType',
    name: 'Unit Type (Configurations)',
    category: 'Location & Property',
    icon: Home,
    description: '1BHK, 2BHK, 3BHK, Villa, Plot carpet area ranges',
    fields: [
      { name: 'name', label: 'Unit Type Name', type: 'text', required: true },
      { name: 'minCarpetArea', label: 'Min Carpet Area (Sq.Ft)', type: 'number', required: true },
      { name: 'maxCarpetArea', label: 'Max Carpet Area (Sq.Ft)', type: 'number', required: true }
    ]
  },
  {
    id: 'masters_possessionTimeline',
    name: 'Possession Timeline',
    category: 'Location & Property',
    icon: Calendar,
    description: 'Ready to Move, Within 1 Year, 1-2 Years, Under Con',
    fields: [{ name: 'name', label: 'Timeline Description', type: 'text', required: true }]
  },
  {
    id: 'masters_purposeOfPurchase',
    name: 'Purpose of Purchase',
    category: 'Location & Property',
    icon: Heart,
    description: 'Client goals: End Use, Investment, Both',
    fields: [{ name: 'name', label: 'Purpose of Purchase', type: 'text', required: true }]
  },
  {
    id: 'masters_parking',
    name: 'Parking Requirements',
    category: 'Location & Property',
    icon: Car,
    description: 'Car parking configs: None, 1 Covered, 2 Covered, Open',
    fields: [{ name: 'name', label: 'Parking Option', type: 'text', required: true }]
  },

  // Category D — Organization & System Masters
  {
    id: 'masters_salesPoint',
    name: 'Sales Point (Lounge/Office)',
    category: 'Organization & System',
    icon: Map,
    description: 'Corporate HQ, Site Offices, Experience Centers',
    fields: [
      { name: 'name', label: 'Office/Lounge Name', type: 'text', required: true },
      { name: 'address', label: 'Complete Physical Address', type: 'text', required: true },
      { name: 'phone', label: 'Lounge Phone Number', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_media',
    name: 'Media Master',
    category: 'Organization & System',
    icon: Tv,
    description: 'Registered media channels (TOI, Radio, Digital Ads)',
    fields: [
      { name: 'name', label: 'Media Outlet Name', type: 'text', required: true },
      { name: 'mediaType', label: 'Media Type Category', type: 'select', options: ['Print', 'Digital', 'Outdoor', 'Radio'], required: true },
      { name: 'contactPerson', label: 'Media Rep Contact Person', type: 'text', required: true },
      { name: 'phone', label: 'Contact Phone', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_agency',
    name: 'Agency Master',
    category: 'Organization & System',
    icon: FileSpreadsheet,
    description: 'Partner marketing/lead-generation agencies & commission',
    fields: [
      { name: 'name', label: 'Agency Name', type: 'text', required: true },
      { name: 'contactPerson', label: 'Account Manager Name', type: 'text', required: true },
      { name: 'phone', label: 'Contact Phone', type: 'text', required: true },
      { name: 'email', label: 'Email Address', type: 'text', required: true },
      { name: 'commission', label: 'Commission Percentage (%)', type: 'number', required: true }
    ]
  },
  {
    id: 'masters_bank',
    name: 'Bank Directory',
    category: 'Organization & System',
    icon: Landmark,
    description: 'SBI, HDFC, ICICI, LIC home loan rates tracker',
    fields: [
      { name: 'name', label: 'Bank Name', type: 'text', required: true },
      { name: 'interestRate', label: 'Current Interest Rate (e.g. 8.40%)', type: 'text', required: true }
    ]
  },
  {
    id: 'masters_amenities',
    name: 'Amenities Master',
    category: 'Organization & System',
    icon: Sparkles,
    description: 'Property project amenities (Pool, Gym, Kids Area)',
    fields: [{ name: 'name', label: 'Amenity Name', type: 'text', required: true }]
  },
  {
    id: 'masters_documentType',
    name: 'Document Type',
    category: 'Organization & System',
    icon: FileText,
    description: 'Booking checklist documents (Aadhaar, PAN, Passport)',
    fields: [{ name: 'name', label: 'Document Name', type: 'text', required: true }]
  },
  {
    id: 'masters_paymentPlan',
    name: 'Payment Plan Models',
    category: 'Organization & System',
    icon: CreditCard,
    description: 'Booking payment models: CLP, Down Payment, Subvention',
    fields: [
      { name: 'name', label: 'Payment Plan Name', type: 'text', required: true },
      { name: 'description', label: 'Plan Milestones Description', type: 'text', required: true }
    ]
  }
];

export const ENQUIRY_FIELDS_CONFIG = [
  { key: 'customerName', label: 'Customer Name', description: 'The full name of the prospective customer/lead.' },
  { key: 'email', label: 'Email Address', description: 'Primary email used for digital correspondence and automated updates.' },
  { key: 'phone', label: 'Phone / Mobile', description: 'Contact phone number required for calls, SMS, and WhatsApp.' },
  { key: 'source', label: 'Acquisition Source', description: 'Where the lead originated (MagicBricks, Google Ads, etc.).' },
  { key: 'projectInterested', label: 'Project Interested', description: 'The real estate project the client is inquiring about.' },
  { key: 'budget', label: 'Budget Bracket', description: 'The client’s purchasing budget bracket selection.' },
  { key: 'assignedTo', label: 'Assigned Executive', description: 'The sales executive responsible for managing this lead.' },
  { key: 'status', label: 'Pipeline Status', description: 'The active stage of the customer in the sales funnel.' },
  { key: 'notes', label: 'Detailed Notes', description: 'Free-form text area for agent notes and custom requirements.' }
];

interface OtherViewsProps {
  viewId: string;
  onViewChange: (id: string) => void;
}

export const OtherViews: React.FC<OtherViewsProps> = ({ viewId, onViewChange }) => {
  const { state, addRecord, updateRecord, deleteRecord, updateMandatoryFields, showToast } = useCRM();

  // --- STAGE 2 MASTERS STATES ---
  const [selectedMaster, setSelectedMaster] = useState<string | null>(null);
  const [mastersSearchTerm, setMastersSearchTerm] = useState('');
  const [activeMasterTab, setActiveMasterTab] = useState<'All' | 'Enquiry & Lead' | 'Customer Profile' | 'Location & Property' | 'Organization & System'>('All');

  // Custom Modal state for dynamic Masters
  const [isMasterModalOpen, setIsMasterModalOpen] = useState(false);
  const [editingMasterRecord, setEditingMasterRecord] = useState<any | null>(null);
  const [masterFormValues, setMasterFormValues] = useState<Record<string, any>>({});

  // Deactivation confirmation dialog state
  const [deactivateConfirmRecord, setDeactivateConfirmRecord] = useState<any | null>(null);

  // --- ENTITY MODAL STATES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState('');
  const [editingItem, setEditingItem] = useState<any>(null);

  // --- DYNAMIC FORM FIELD STATES ---
  // Projects
  const [pName, setPName] = useState('');
  const [pLoc, setPLoc] = useState('');
  const [pStatus, setPStatus] = useState<'Pre-Launch' | 'Under Construction' | 'Ready to Move'>('Under Construction');
  const [pType, setPType] = useState<'Residential' | 'Commercial'>('Residential');
  const [pTowers, setPTowers] = useState(2);
  const [pUnits, setPUnits] = useState(120);
  const [pMinPrice, setPMinPrice] = useState('80L');

  // Towers
  const [tProjectId, setTProjectId] = useState('');
  const [tName, setTName] = useState('');
  const [tFloors, setTFloors] = useState(15);
  const [tUnits, setTUnits] = useState(60);
  const [tStatus, setTStatus] = useState('Finishing');

  // Units
  const [uTowerId, setUTowerId] = useState('');
  const [uProjectId, setUProjectId] = useState('');
  const [uNumber, setUNumber] = useState('');
  const [uFloor, setUFloor] = useState(1);
  const [uType, setUType] = useState<'2 BHK' | '3 BHK' | '4 BHK' | 'Studio'>('2 BHK');
  const [uArea, setUArea] = useState(1200);
  const [uPrice, setUPrice] = useState(85);
  const [uStatus, setUStatus] = useState<'Available' | 'On Hold' | 'Booked'>('Available');

  // Bookings
  const [bCustName, setBCustName] = useState('');
  const [bProjId, setBProjId] = useState('');
  const [bTowId, setBTowId] = useState('');
  const [bUnitId, setBUnitId] = useState('');
  const [bAmount, setBAmount] = useState(10);
  const [bVal, setBVal] = useState(120);
  const [bPayStatus, setBPayStatus] = useState<'Paid' | 'Partial' | 'Pending'>('Partial');

  // Cost Sheet Generator State
  const [calcProjId, setCalcProjId] = useState(state.projects[0]?.id || '');
  const [calcUnitType, setCalcUnitType] = useState<'2 BHK' | '3 BHK' | '4 BHK'>('2 BHK');
  const [calcBasePrice, setCalcBasePrice] = useState(85); // Lakhs
  const [calcCarParking, setCalcCarParking] = useState(3.5); // Lakhs
  const [calcClubhouse, setCalcClubhouse] = useState(2.0); // Lakhs
  const [calcGstPercent, setCalcGstPercent] = useState(5); // %
  const [calcStampDutyPercent, setCalcStampDutyPercent] = useState(6); // %

  // Split view breadcrumb mapper
  const getBreadcrumb = () => {
    const cleanViewId = viewId.split('?')[0];
    const parts = cleanViewId.split('/');
    const group = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    const sub = parts[1] ? parts[1].replace('-', ' ').toUpperCase() : '';
    return `Home > ${group} ${sub ? '> ' + sub : ''}`;
  };

  const getPageTitle = () => {
    const cleanViewId = viewId.split('?')[0];
    const parts = cleanViewId.split('/');
    if (!parts[1]) {
      return parts[0].toUpperCase();
    }
    return parts[1].replace('-', ' ').toUpperCase();
  };

  // --- SAVE ACTION HANDLER ---
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (modalType === 'project') {
      const pData = { name: pName, location: pLoc, status: pStatus, type: pType, totalTowers: Number(pTowers), totalUnits: Number(pUnits), minPrice: pMinPrice };
      if (editingItem) {
        updateRecord('projects', editingItem.id, pData);
      } else {
        addRecord('projects', pData);
      }
    } else if (modalType === 'tower') {
      const proj = state.projects.find(p => p.id === tProjectId);
      const tData = { projectId: tProjectId, projectName: proj?.name || 'Unknown', name: tName, totalFloors: Number(tFloors), totalUnits: Number(tUnits), status: tStatus };
      if (editingItem) {
        updateRecord('towers', editingItem.id, tData);
      } else {
        addRecord('towers', tData);
      }
    } else if (modalType === 'unit') {
      const proj = state.projects.find(p => p.id === uProjectId);
      const tow = state.towers.find(t => t.id === uTowerId);
      const uData = { towerId: uTowerId, towerName: tow?.name || 'Unknown', projectId: uProjectId, projectName: proj?.name || 'Unknown', unitNumber: uNumber, floor: Number(uFloor), type: uType, superArea: Number(uArea), basePrice: Number(uPrice), status: uStatus };
      if (editingItem) {
        updateRecord('units', editingItem.id, uData);
      } else {
        addRecord('units', uData);
      }
    } else if (modalType === 'booking') {
      const proj = state.projects.find(p => p.id === bProjId);
      const tow = state.towers.find(t => t.id === bTowId);
      const uni = state.units.find(u => u.id === bUnitId);
      const bData = { customerName: bCustName, projectId: bProjId, projectName: proj?.name || 'Unknown', towerId: bTowId, towerName: tow?.name || 'Unknown', unitId: bUnitId, unitNumber: uni?.unitNumber || 'Unknown', bookingDate: new Date().toISOString().split('T')[0], bookingAmount: Number(bAmount), totalValue: Number(bVal), paymentStatus: bPayStatus, status: 'Approved' };
      if (editingItem) {
        updateRecord('bookings', editingItem.id, bData);
      } else {
        addRecord('bookings', bData);
      }
    }
    setIsModalOpen(false);
  };

  const openAddModal = (type: string) => {
    setModalType(type);
    setEditingItem(null);
    if (type === 'project') {
      setPName('');
      setPLoc('');
      setPStatus('Under Construction');
      setPType('Residential');
      setPTowers(2);
      setPUnits(100);
      setPMinPrice('75L');
    } else if (type === 'tower') {
      setTProjectId(state.projects[0]?.id || '');
      setTName('');
      setTFloors(10);
      setTUnits(40);
      setTStatus('Finishing');
    } else if (type === 'unit') {
      setUTowerId(state.towers[0]?.id || '');
      setUProjectId(state.projects[0]?.id || '');
      setUNumber('');
      setUFloor(1);
      setUType('2 BHK');
      setUArea(1100);
      setUPrice(80);
      setUStatus('Available');
    } else if (type === 'booking') {
      setBCustName('');
      setBProjId(state.projects[0]?.id || '');
      setBTowId(state.towers[0]?.id || '');
      setBUnitId(state.units[0]?.id || '');
      setBAmount(10);
      setBVal(90);
      setBPayStatus('Partial');
    }
    setIsModalOpen(true);
  };

  const openEditModal = (type: string, item: any) => {
    setModalType(type);
    setEditingItem(item);
    if (type === 'project') {
      setPName(item.name);
      setPLoc(item.location);
      setPStatus(item.status);
      setPType(item.type);
      setPTowers(item.totalTowers);
      setPUnits(item.totalUnits);
      setPMinPrice(item.minPrice);
    } else if (type === 'tower') {
      setTProjectId(item.projectId);
      setTName(item.name);
      setTFloors(item.totalFloors);
      setTUnits(item.totalUnits);
      setTStatus(item.status);
    } else if (type === 'unit') {
      setUTowerId(item.towerId);
      setUProjectId(item.projectId);
      setUNumber(item.unitNumber);
      setUFloor(item.floor);
      setUType(item.type);
      setUArea(item.superArea);
      setUPrice(item.basePrice);
      setUStatus(item.status);
    } else if (type === 'booking') {
      setBCustName(item.customerName);
      setBProjId(item.projectId);
      setBTowId(item.towerId);
      setBUnitId(item.unitId);
      setBAmount(item.bookingAmount);
      setBVal(item.totalValue);
      setBPayStatus(item.paymentStatus);
    }
    setIsModalOpen(true);
  };

  // --- RENDER ROUTER ACCORDING TO VIEW ID ---
  return (
    <div className="space-y-6">
      {/* Page header and breadcrumb */}
      <div>
        <p className="text-xs text-gray-400 font-medium font-mono">{getBreadcrumb()}</p>
        <h2 className="text-xl font-bold text-gray-900 tracking-tight mt-1">{getPageTitle()}</h2>
      </div>

      {/* 1. INVENTORY -> PROJECTS */}
      {viewId === 'inventory/projects' && (
        <InventoryView subTab="projects" onViewChange={onViewChange} />
      )}

      {/* 2. INVENTORY -> TOWERS */}
      {viewId === 'inventory/towers' && (
        <InventoryView subTab="towers" onViewChange={onViewChange} />
      )}

      {/* 3. INVENTORY -> UNITS */}
      {viewId === 'inventory/units' && (
        <InventoryView subTab="units" onViewChange={onViewChange} />
      )}

      {/* 3.1 INVENTORY -> AVAILABILITY GRID */}
      {viewId === 'inventory/grid' && (
        <InventoryView subTab="grid" onViewChange={onViewChange} />
      )}

      {/* 3.2 INVENTORY -> PRICE LIST */}
      {viewId === 'inventory/price-list' && (
        <InventoryView subTab="price-list" onViewChange={onViewChange} />
      )}

      {/* 4. BOOKINGS -> ALL BOOKINGS */}
      {viewId === 'bookings/all' && (
        <BookingsAllView onViewChange={onViewChange} />
      )}

      {/* 5. BOOKINGS -> NEW BOOKING (Wizard) */}
      {viewId === 'bookings/new' && (
        <NewBookingView onViewChange={onViewChange} />
      )}

      {/* BOOKINGS -> PAYMENT SCHEDULES */}
      {viewId === 'bookings/schedule' && (
        <PaymentScheduleView />
      )}

      {/* 6. BOOKINGS -> COST SHEET GENERATOR */}
      {viewId.startsWith('bookings/cost-sheet') && (() => {
        const urlParts = viewId.split('?');
        let preSelectedUnitId = '';
        if (urlParts[1]) {
          const match = urlParts[1].match(/preUnit=([^&]+)/);
          if (match) preSelectedUnitId = match[1];
        }
        return (
          <QuotationWizardView
            preSelectedUnitId={preSelectedUnitId}
            onBackToGrid={() => onViewChange('inventory/grid')}
          />
        );
      })()}

      {/* 7. CAMPAIGN & DIGITAL MARKETING */}
      {['campaign/list', 'campaign/bills', 'campaign/analysis', 'digital/api-test', 'digital/lead-integration', 'digital/alert-queue', 'digital/contact-type', 'digital/import-excel'].includes(viewId) && (
        <MarketingView viewId={viewId} onViewChange={onViewChange} />
      )}

      {['campaign/media', 'campaign/agency', 'campaign/sources'].includes(viewId) && (
        <CampaignMastersView viewId={viewId as any} onViewChange={onViewChange} />
      )}

      {/* 8. CHANNEL PARTNERS */}
      {viewId === 'channel-partners/list' && (
        <ChannelPartnersView onViewChange={onViewChange} />
      )}

      {['channel-partners/leads', 'channel-partners/brokerage'].includes(viewId) && (
        <ChannelPartnerReportsView viewId={viewId as any} onViewChange={onViewChange} />
      )}

      {/* 9. MASTERS VIEW (CARD GRID & SCREENS) */}
      {viewId === 'masters' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Case 1: Masters Landing Page */}
          {selectedMaster === null && (
            <div className="space-y-6">
              {/* Filter controls */}
              <div className="flex flex-col sm:flex-row gap-4 items-center justify-between bg-white p-4 rounded-xl border border-gray-100 shadow-2xs">
                <div className="relative w-full sm:max-w-xs">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={mastersSearchTerm}
                    onChange={(e) => setMastersSearchTerm(e.target.value)}
                    placeholder="Search master categories..."
                    className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                </div>
                
                {/* Tabs */}
                <div className="flex flex-wrap gap-1 w-full sm:w-auto">
                  {(['All', 'Enquiry & Lead', 'Customer Profile', 'Location & Property', 'Organization & System'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveMasterTab(tab)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                        activeMasterTab === tab
                          ? 'bg-cyan-600 text-white shadow-xs'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grid of Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {/* Loop regular masters */}
                {MASTERS_CONFIG.filter((m) => {
                  const matchTab = activeMasterTab === 'All' || m.category === activeMasterTab;
                  const matchSearch = m.name.toLowerCase().includes(mastersSearchTerm.toLowerCase()) ||
                                      m.description.toLowerCase().includes(mastersSearchTerm.toLowerCase());
                  return matchTab && matchSearch;
                }).map((m) => {
                  const IconComponent = m.icon;
                  const records = (state[m.id as keyof CRMState] as any[]) || [];
                  const activeRecords = records.filter(r => r.isActive);
                  const activeCount = activeRecords.length;
                  const totalCount = records.length;
                  
                  return (
                    <div
                      key={m.id}
                      className="bg-white p-5 rounded-xl border border-gray-150 shadow-xs hover:shadow-md hover:border-cyan-200 transition-all flex flex-col justify-between group"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="p-2.5 bg-cyan-50 text-cyan-600 rounded-lg inline-block group-hover:bg-cyan-600 group-hover:text-white transition-all">
                            <IconComponent className="w-5 h-5" />
                          </span>
                          <span className="px-2 py-0.5 text-[10px] font-bold bg-gray-100 text-gray-500 rounded-full font-mono">
                            {activeCount}/{totalCount} Active
                          </span>
                        </div>
                        
                        <h4 className="font-extrabold text-sm text-gray-900 mt-4">{m.name}</h4>
                        <span className="text-[10px] font-bold text-cyan-600 tracking-wider uppercase mt-1 inline-block">
                          {m.category}
                        </span>
                        <p className="text-xs text-gray-500 mt-2 leading-relaxed h-10 overflow-hidden line-clamp-2">
                          {m.description}
                        </p>
                        
                        {/* Sample data badges */}
                        <div className="flex flex-wrap gap-1.5 mt-4 min-h-[22px]">
                          {activeRecords.slice(0, 3).map((rec: any) => (
                            <span
                              key={rec.id}
                              className="px-1.5 py-0.5 text-[9px] font-bold bg-gray-50 text-gray-600 rounded border border-gray-100 flex items-center gap-1"
                            >
                              {rec.color && (
                                <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: rec.color }} />
                              )}
                              {rec.name.length > 15 ? rec.name.slice(0, 15) + '...' : rec.name}
                            </span>
                          ))}
                          {activeCount > 3 && (
                            <span className="px-1.5 py-0.5 text-[9px] font-bold bg-cyan-50 text-cyan-600 rounded">
                              +{activeCount - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-50 pt-4 mt-5">
                        <button
                          onClick={() => {
                            setSelectedMaster(m.id);
                            showToast(`Opened ${m.name} directory screen`, 'info');
                          }}
                          className="text-xs font-bold text-cyan-600 hover:text-cyan-700 hover:underline flex items-center gap-1 transition-all text-left w-full"
                        >
                          Manage Directory &rarr;
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Set Mandatory Special Card */}
                {(activeMasterTab === 'All' || activeMasterTab === 'Organization & System') && (
                  <div className="bg-gradient-to-br from-indigo-50 to-cyan-50 p-5 rounded-xl border border-indigo-100 shadow-xs hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between group">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="p-2.5 bg-indigo-600 text-white rounded-lg inline-block">
                          <ListTodo className="w-5 h-5" />
                        </span>
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-indigo-100 text-indigo-700 rounded-full font-mono">
                          Config Form
                        </span>
                      </div>
                      
                      <h4 className="font-extrabold text-sm text-gray-900 mt-4">Form Mandatory Settings</h4>
                      <span className="text-[10px] font-bold text-indigo-600 tracking-wider uppercase mt-1 inline-block">
                        Dynamic CRM Controls
                      </span>
                      <p className="text-xs text-gray-500 mt-2 leading-relaxed h-10 line-clamp-2">
                        Enforce real-time mandatory validation fields for the lead intake/Enquiry form.
                      </p>
                      
                      {/* Active count details */}
                      <div className="flex items-center gap-2 mt-4 min-h-[22px]">
                        <span className="px-2 py-0.5 text-[9px] font-extrabold bg-indigo-200 text-indigo-800 rounded">
                          {Object.values(state.masters_mandatoryFields || {}).filter(Boolean).length} Required
                        </span>
                        <span className="text-[10px] text-gray-400">out of {Object.keys(state.masters_mandatoryFields || {}).length} form fields</span>
                      </div>
                    </div>

                    <div className="border-t border-indigo-100/50 pt-4 mt-5">
                      <button
                        onClick={() => setSelectedMaster('set_mandatory')}
                        className="text-xs font-bold text-indigo-700 hover:text-indigo-800 hover:underline flex items-center gap-1 transition-all text-left w-full"
                      >
                        Configure Requirements &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Case 2: Set Mandatory Configuration Screen */}
          {selectedMaster === 'set_mandatory' && (
            <div className="space-y-4">
              {/* Back breadcrumb & title bar */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-xl border border-gray-150 shadow-xs">
                <div>
                  <button
                    onClick={() => setSelectedMaster(null)}
                    className="text-xs font-extrabold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 mb-2"
                  >
                    &larr; Back to Masters
                  </button>
                  <h3 className="text-lg font-bold text-gray-900">Configure Required Enquiry Fields</h3>
                  <p className="text-xs text-gray-500 mt-1">Specify which information fields are strictly mandatory for lead registration.</p>
                </div>
                <button
                  onClick={() => setSelectedMaster(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-lg text-xs transition-colors"
                >
                  Done Configuring
                </button>
              </div>

              {/* Table of fields */}
              <div className="bg-white rounded-xl border border-gray-150 shadow-xs overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-500 text-[10px] uppercase font-bold tracking-wider border-b border-gray-100">
                      <th className="px-6 py-3.5">Field Name</th>
                      <th className="px-6 py-3.5">System Key</th>
                      <th className="px-6 py-3.5">Intake Description</th>
                      <th className="px-6 py-3.5 text-center">Mandatory Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-sm">
                    {ENQUIRY_FIELDS_CONFIG.map((field) => {
                      const isMandatory = !!state.masters_mandatoryFields[field.key];
                      return (
                        <tr key={field.key} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-950">{field.label}</td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-mono font-semibold rounded">
                              {field.key}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-gray-500 leading-relaxed max-w-sm">
                            {field.description}
                          </td>
                          <td className="px-6 py-4 text-center">
                            <button
                              onClick={() => {
                                const nextFields = {
                                  ...state.masters_mandatoryFields,
                                  [field.key]: !isMandatory,
                                };
                                updateMandatoryFields(nextFields);
                              }}
                              className={`mx-auto px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                                isMandatory
                                  ? 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100 shadow-3xs'
                                  : 'bg-gray-50 text-gray-500 border border-gray-200 hover:bg-gray-100'
                              }`}
                            >
                              {isMandatory ? (
                                <>
                                  <AlertCircle className="w-3.5 h-3.5 text-red-600" />
                                  <span>Required</span>
                                </>
                              ) : (
                                <>
                                  <Check className="w-3.5 h-3.5 text-gray-400" />
                                  <span>Optional</span>
                                </>
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Case 3: Dynamic Master Entity CRUD */}
          {selectedMaster !== null && selectedMaster !== 'set_mandatory' && (
            (() => {
              const selectedMasterConfig = MASTERS_CONFIG.find(m => m.id === selectedMaster);
              if (!selectedMasterConfig) return null;

              const getMasterColumns = () => {
                const cols: any[] = [];
                selectedMasterConfig.fields.forEach(f => {
                  cols.push({
                    key: f.name,
                    label: f.label,
                    sortable: true,
                    render: f.name === 'name' ? (row: any) => (
                      <div className="flex items-center gap-2">
                        {row.color && (
                          <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
                        )}
                        <span className="font-bold text-gray-900">{row.name}</span>
                      </div>
                    ) : undefined
                  });
                });

                cols.push({
                  key: 'isActive',
                  label: 'Status',
                  sortable: true,
                  render: (row: any) => (
                    <button
                      onClick={() => {
                        if (row.isActive) {
                          setDeactivateConfirmRecord(row);
                        } else {
                          updateRecord(selectedMaster as any, row.id, { isActive: true });
                          showToast(`Activated ${row.name}`, 'success');
                        }
                      }}
                      className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all flex items-center gap-1 ${
                        row.isActive
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                          : 'bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200'
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${row.isActive ? 'bg-emerald-500 animate-pulse' : 'bg-gray-400'}`} />
                      {row.isActive ? 'Active' : 'Deactivated'}
                    </button>
                  )
                });

                cols.push({
                  key: 'createdOn',
                  label: 'Created On',
                  sortable: true,
                  render: (row: any) => <span className="text-xs text-gray-500 font-mono">{row.createdOn}</span>
                });

                cols.push({
                  key: 'actions',
                  label: 'Actions',
                  render: (row: any) => (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditingMasterRecord(row);
                          const vals: Record<string, any> = {};
                          selectedMasterConfig.fields.forEach(f => {
                            vals[f.name] = row[f.name] !== undefined ? row[f.name] : '';
                          });
                          setMasterFormValues(vals);
                          setIsMasterModalOpen(true);
                        }}
                        className="p-1 text-gray-500 hover:text-cyan-600 hover:bg-cyan-50 rounded transition-all"
                        title="Edit"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (row.isActive) {
                            setDeactivateConfirmRecord(row);
                          } else {
                            if (confirm(`Are you sure you want to permanently delete this master record?`)) {
                              deleteRecord(selectedMaster as any, row.id);
                            }
                          }
                        }}
                        className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-all"
                        title={row.isActive ? 'Deactivate' : 'Delete'}
                      >
                        {row.isActive ? <AlertCircle className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                      </button>
                    </div>
                  )
                });

                return cols;
              };

              const handleOpenAddMaster = () => {
                setEditingMasterRecord(null);
                const initialVals: Record<string, any> = {};
                selectedMasterConfig.fields.forEach(f => {
                  initialVals[f.name] = f.type === 'number' ? 0 : f.type === 'select' ? f.options?.[0] || '' : '';
                });
                setMasterFormValues(initialVals);
                setIsMasterModalOpen(true);
              };

              const handleSaveMaster = (e: React.FormEvent) => {
                e.preventDefault();
                let isValid = true;
                selectedMasterConfig.fields.forEach(f => {
                  if (f.required && !String(masterFormValues[f.name] ?? '').trim()) {
                    showToast(`${f.label} is required`, 'error');
                    isValid = false;
                  }
                });
                if (!isValid) return;

                if (editingMasterRecord) {
                  updateRecord(selectedMaster as any, editingMasterRecord.id, masterFormValues);
                } else {
                  addRecord(selectedMaster as any, {
                    ...masterFormValues,
                    isActive: true,
                    createdOn: new Date().toISOString().split('T')[0]
                  });
                }
                setIsMasterModalOpen(false);
              };

              return (
                <div className="space-y-4">
                  {/* Back breadcrumb & title bar */}
                  <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-xl border border-gray-150 shadow-xs">
                    <div>
                      <button
                        onClick={() => setSelectedMaster(null)}
                        className="text-xs font-extrabold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 mb-2"
                      >
                        &larr; Back to Masters Dashboard
                      </button>
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 bg-cyan-50 text-cyan-600 rounded">
                          {React.createElement(selectedMasterConfig.icon, { className: 'w-5 h-5' })}
                        </span>
                        <h3 className="text-lg font-bold text-gray-900">{selectedMasterConfig.name}</h3>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{selectedMasterConfig.description}</p>
                    </div>
                    
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedMaster(null)}
                        className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-lg text-xs transition-colors"
                      >
                        Exit Screen
                      </button>
                    </div>
                  </div>

                  {/* Data Table block */}
                  <div className="animate-in fade-in duration-200">
                    <DataTable
                      data={(state[selectedMaster as keyof CRMState] as any[]) || []}
                      columns={getMasterColumns()}
                      searchPlaceholder={`Search ${selectedMasterConfig.name} records...`}
                      searchKeys={['name']}
                      onAddNew={handleOpenAddMaster}
                      addNewLabel={`Add ${selectedMasterConfig.name}`}
                      exportFileName={`estatepro_master_${selectedMasterConfig.id}`}
                    />
                  </div>

                  {/* Master Record Add/Edit Form Modal */}
                  <FormModal
                    isOpen={isMasterModalOpen}
                    onClose={() => setIsMasterModalOpen(false)}
                    title={editingMasterRecord ? `Edit ${selectedMasterConfig.name} Record` : `Add New ${selectedMasterConfig.name}`}
                    onSave={handleSaveMaster}
                    saveLabel={editingMasterRecord ? 'Save Changes' : 'Create Record'}
                  >
                    {selectedMasterConfig.fields.map((f) => (
                      <div key={f.name} className="space-y-1.5">
                        <label className="text-xs font-extrabold text-gray-700 uppercase tracking-wider flex items-center gap-1">
                          {f.label}
                          {f.required && <span className="text-red-500">*</span>}
                        </label>
                        
                        {f.type === 'select' ? (
                          <select
                            value={masterFormValues[f.name] || ''}
                            onChange={(e) => setMasterFormValues({ ...masterFormValues, [f.name]: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                          >
                            {f.options?.map(opt => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </select>
                        ) : f.type === 'number' ? (
                          <input
                            type="number"
                            step="any"
                            value={masterFormValues[f.name] !== undefined ? masterFormValues[f.name] : ''}
                            onChange={(e) => setMasterFormValues({ ...masterFormValues, [f.name]: e.target.value === '' ? '' : Number(e.target.value) })}
                            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            placeholder={`Enter numeric ${f.label}`}
                          />
                        ) : (
                          <input
                            type="text"
                            value={masterFormValues[f.name] || ''}
                            onChange={(e) => setMasterFormValues({ ...masterFormValues, [f.name]: e.target.value })}
                            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            placeholder={`Enter ${f.label.toLowerCase()}`}
                          />
                        )}
                      </div>
                    ))}
                  </FormModal>

                  {/* Soft-Deactivation confirmation modal overlay */}
                  <AnimatePresence>
                    {deactivateConfirmRecord && (
                      <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          onClick={() => setDeactivateConfirmRecord(null)}
                          className="fixed inset-0 bg-gray-900/45 backdrop-blur-xs"
                        />
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          className="relative bg-white rounded-xl shadow-2xl border border-gray-150 p-6 max-w-sm w-full z-50 text-center"
                        >
                          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <AlertCircle className="w-6 h-6 animate-bounce" />
                          </div>
                          <h3 className="text-lg font-extrabold text-gray-900">Deactivate Record?</h3>
                          <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                            Are you sure you want to soft-deactivate <strong className="text-gray-900">"{deactivateConfirmRecord.name}"</strong>? This will toggle its status to inactive.
                          </p>
                          <div className="flex gap-2.5 mt-6">
                            <button
                              onClick={() => setDeactivateConfirmRecord(null)}
                              className="w-1/2 px-4 py-2 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => {
                                updateRecord(selectedMaster as any, deactivateConfirmRecord.id, { isActive: false });
                                showToast(`Deactivated ${deactivateConfirmRecord.name}`, 'warning');
                                setDeactivateConfirmRecord(null);
                              }}
                              className="w-1/2 px-4 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                            >
                              Deactivate
                            </button>
                          </div>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* 10. BOOKING TARGETS */}
      {viewId.startsWith('target/') && (
        <BookingTargetsView />
      )}

      {/* 11. USERS & ROLES */}
      {viewId.startsWith('users/') && (
        (() => {
          const sub = viewId.split('/')[1] as 'list' | 'permissions' | 'teams' || 'list';
          return <UsersRolesView subTab={sub} onViewChange={onViewChange} />;
        })()
      )}

      {/* 12. REPORTS DASHBOARD */}
      {viewId === 'reports' && (
        <ReportsView onViewChange={onViewChange} />
      )}

      {/* 13. SETTINGS */}
      {viewId === 'settings' && (
        <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm max-w-xl mx-auto space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center gap-2 pb-4 border-b border-gray-100">
            <Settings className="w-5 h-5 text-cyan-600" />
            <h3 className="font-bold text-gray-900 text-base">Configuration Settings</h3>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-gray-600 uppercase">Agency Name</label>
              <input type="text" className="w-full mt-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm" defaultValue="EstatePro Solutions" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-gray-600 uppercase">Locale Currency</label>
                <select className="w-full mt-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm">
                  <option>INR (₹ Lakhs / Crores)</option>
                  <option>USD ($ Thousands / Millions)</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-gray-600 uppercase">UTC Session Zone</label>
                <select className="w-full mt-1.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded text-sm">
                  <option>IST (UTC+05:30)</option>
                  <option>GMT (UTC+00:00)</option>
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
              <button onClick={() => showToast('Configurations successfully saved', 'success')} className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg transition-colors shadow-sm text-sm">
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- ALL OTHER SIDEBAR PLACEHOLDER PAGES --- */}
      {!['inventory/projects', 'inventory/towers', 'inventory/units', 'inventory/grid', 'inventory/price-list', 'bookings/all', 'bookings/new', 'bookings/cost-sheet', 'bookings/schedule', 'campaign/list', 'campaign/bills', 'campaign/analysis', 'campaign/media', 'campaign/agency', 'campaign/sources', 'digital/api-test', 'digital/lead-integration', 'digital/alert-queue', 'digital/contact-type', 'digital/import-excel', 'channel-partners/list', 'channel-partners/leads', 'channel-partners/brokerage', 'masters', 'reports', 'settings'].some(v => viewId === v || (viewId.startsWith('target/') && v === 'target/') || (viewId.startsWith('users/') && v === 'users/')) && (
        <div className="bg-white p-12 rounded-xl border border-gray-100 shadow-sm text-center max-w-2xl mx-auto space-y-4 animate-in fade-in duration-200">
          <div className="w-16 h-16 bg-cyan-50 text-[#06b6d4] rounded-full flex items-center justify-center mx-auto shadow-inner">
            <HelpCircle className="w-8 h-8" />
          </div>
          <div>
            <h3 className="font-extrabold text-lg text-gray-900 uppercase tracking-tight">
              {getPageTitle()} view
            </h3>
            <p className="text-xs text-gray-400 mt-1 font-mono font-bold">
              Breadcrumb: {getBreadcrumb()}
            </p>
            <p className="text-sm text-gray-500 leading-relaxed max-w-md mx-auto mt-3">
              This panel is fully configured in Stage 1 and connected to the central in-memory state manager. Standard data endpoints and API mocks are in place to seamlessly support full functional builds in Stage 2.
            </p>
          </div>
          <div className="pt-4 border-t border-gray-50 flex items-center justify-center gap-3">
            <button
              onClick={() => onViewChange('dashboard/graphical')}
              className="px-4 py-2 text-xs font-bold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 rounded-lg transition-colors"
            >
              Back to Dashboard Insights
            </button>
            <button
              onClick={() => showToast(`Triggered diagnostic checks for ${viewId}`, 'info')}
              className="px-4 py-2 text-xs font-semibold text-gray-600 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg transition-colors"
            >
              Verify Endpoint Integrity
            </button>
          </div>
        </div>
      )}

      {/* --- ENTITY CRUD FORM MODAL --- */}
      <FormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? `Modify ${modalType.toUpperCase()} Record` : `Register ${modalType.toUpperCase()}`}
        onSave={handleSave}
      >
        {/* Project Form fields */}
        {modalType === 'project' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Project Name <span className="text-red-500">*</span></label>
              <input type="text" value={pName} onChange={(e) => setPName(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Royal Meadows" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Location <span className="text-red-500">*</span></label>
              <input type="text" value={pLoc} onChange={(e) => setPLoc(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Thane, Mumbai" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Min Cost</label>
              <input type="text" value={pMinPrice} onChange={(e) => setPMinPrice(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. 75L" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Project Category</label>
              <select value={pType} onChange={(e) => setPType(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                <option value="Residential">Residential</option>
                <option value="Commercial">Commercial</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Pipeline Status</label>
              <select value={pStatus} onChange={(e) => setPStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                <option value="Pre-Launch">Pre-Launch</option>
                <option value="Under Construction">Under Construction</option>
                <option value="Ready to Move">Ready to Move</option>
              </select>
            </div>
          </div>
        )}

        {/* Tower Form fields */}
        {modalType === 'tower' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Associated Project</label>
              <select value={tProjectId} onChange={(e) => setTProjectId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Tower / Wing Name <span className="text-red-500">*</span></label>
              <input type="text" value={tName} onChange={(e) => setTName(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Wing B" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Floors Count</label>
              <input type="number" value={tFloors} onChange={(e) => setTFloors(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Total Units capacity</label>
              <input type="number" value={tUnits} onChange={(e) => setTUnits(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
          </div>
        )}

        {/* Unit Form fields */}
        {modalType === 'unit' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Select Project</label>
              <select value={uProjectId} onChange={(e) => setUProjectId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Associated Tower</label>
              <select value={uTowerId} onChange={(e) => setUTowerId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.towers.filter(t => t.projectId === uProjectId).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Unit / Flat No <span className="text-red-500">*</span></label>
              <input type="text" value={uNumber} onChange={(e) => setUNumber(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. 503" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Floor No</label>
              <input type="number" value={uFloor} onChange={(e) => setUFloor(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Area (Sqft)</label>
              <input type="number" value={uArea} onChange={(e) => setUArea(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Base Price (Lakhs)</label>
              <input type="number" value={uPrice} onChange={(e) => setUPrice(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Configuration</label>
              <select value={uType} onChange={(e) => setUType(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                <option value="2 BHK">2 BHK</option>
                <option value="3 BHK">3 BHK</option>
                <option value="4 BHK">4 BHK</option>
                <option value="Studio">Studio</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Availability Status</label>
              <select value={uStatus} onChange={(e) => setUStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                <option value="Available">Available</option>
                <option value="On Hold">On Hold</option>
                <option value="Booked">Booked</option>
              </select>
            </div>
          </div>
        )}

        {/* Booking Form fields */}
        {modalType === 'booking' && (
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Client Customer Name <span className="text-red-500">*</span></label>
              <input type="text" value={bCustName} onChange={(e) => setBCustName(e.target.value)} required className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Ramesh Saxena" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Associated Project</label>
              <select value={bProjId} onChange={(e) => setBProjId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Select Wing/Tower</label>
              <select value={bTowId} onChange={(e) => setBTowId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.towers.filter(t => t.projectId === bProjId).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 uppercase">Select Unit</label>
              <select value={bUnitId} onChange={(e) => setBUnitId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                {state.units.filter(u => u.projectId === bProjId && u.status === 'Available').map((u) => (
                  <option key={u.id} value={u.id}>Flat {u.unitNumber} ({u.type})</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2 col-span-2">
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-600 uppercase">Token Amount (Lakhs)</label>
                <input type="number" value={bAmount} onChange={(e) => setBAmount(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-gray-600 uppercase">Total Agreed Value (Lakhs)</label>
                <input type="number" value={bVal} onChange={(e) => setBVal(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
            </div>
          </div>
        )}
      </FormModal>
    </div>
  );
};
