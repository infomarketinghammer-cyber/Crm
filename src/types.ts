/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface TimelineEvent {
  id: string;
  type: 'created' | 'stage_change' | 'followup' | 'site_visit' | 'quotation' | 'allocation' | 'remark' | 'merge';
  title: string;
  description: string;
  timestamp: string;
  user: string;
}

export interface Enquiry {
  id: string;
  customerName: string;
  email: string;
  phone: string;
  source: string;
  status: 'New' | 'Contacted' | 'Pending Followup' | 'Site Visit' | 'Booked' | 'Lost';
  projectInterested: string;
  budget: string; // e.g. "75L - 1Cr"
  date: string;
  assignedTo: string;
  notes: string;

  // Section A — Personal Details
  salutation?: 'Mr' | 'Mrs' | 'Ms' | 'Dr' | '';
  firstName?: string;
  lastName?: string;
  alternatePhone?: string;
  whatsappSameAsMobile?: boolean;
  dob?: string;
  nationality?: string;
  country?: string;
  state?: string;
  city?: string;
  area?: string;
  address?: string;

  // Section B — Professional Details
  occupation?: string;
  organization?: string;
  position?: string;
  education?: string;
  annualIncome?: string;

  // Section C — Requirement Details
  unitType?: string;
  purpose?: string;
  possessionTimeline?: string;
  preferredLocations?: string[];
  parking?: string;
  fundingSource?: string;
  bankName?: string;
  firstQuestion?: string;

  // Section D — Lead Meta
  enquiryType?: string;
  campaignId?: string;
  channelPartnerId?: string;
  contactType?: 'Hot' | 'Warm' | 'Cold' | '';
  prospectGrade?: string;
  salesPoint?: string;

  // System Audit
  createdBy?: string;
  createdAt?: string;
  timeline?: TimelineEvent[];
}

export interface Followup {
  id: string;
  enquiryId: string;
  customerName: string;
  date: string;
  time?: string; // added
  mode: 'Call' | 'Email' | 'In-Person' | 'WhatsApp' | 'SMS' | 'Video Call';
  notes: string;
  outcome: string;
  nextFollowupDate?: string;
  nextFollowupTime?: string; // added
  nextFollowupMode?: string; // added
  status: 'Pending' | 'Completed';
  owner?: string; // added
  leadStage?: string; // added
  completedAt?: string; // added
}

export interface SiteVisit {
  id: string;
  enquiryId: string;
  customerName: string;
  projectId: string;
  projectName: string;
  visitDate: string;
  visitTime?: string; // added
  feedback: string;
  rating: number; // 1 to 5
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'No-Show' | 'Rescheduled';
  pickupRequired?: 'yes' | 'no'; // added
  pickupLocation?: string; // added
  accompaniedBy?: string; // added
  interestLevel?: 'High' | 'Medium' | 'Low' | ''; // added
  unitsShown?: string[]; // added
  nextStep?: string; // added
}

export interface Project {
  id: string;
  name: string;
  reraNumber?: string;
  developerName?: string;
  location: string; // matches master_location area name or string
  address?: string;
  type: 'Residential' | 'Commercial' | 'Mixed' | 'Plotted';
  amenities?: string[]; // array of masters_amenities IDs
  possessionDate?: string;
  status: 'Upcoming' | 'Under Construction' | 'Ready' | 'Sold Out' | 'Pre-Launch' | 'Ready to Move';
  description?: string;
  totalLandArea?: string;
  totalTowers: number;
  totalUnits: number;
  minPrice: string;
  coverImage?: string;
  brochureUrl?: string;
}

export interface Tower {
  id: string;
  projectId: string;
  projectName: string;
  name: string;
  totalFloors: number;
  unitsPerFloor?: number;
  liftCount?: number;
  possessionDate?: string;
  totalUnits: number;
  status: 'Construction Started' | 'Slab Completed' | 'Finishing' | 'Ready';
}

export interface Unit {
  id: string;
  towerId: string;
  towerName: string;
  projectId: string;
  projectName: string;
  unitNumber: string;
  floor: number;
  type: string; // matches masters_unitType name (e.g. "1BHK", "2BHK", etc.)
  carpetArea?: number; // in sqft
  builtUpArea?: number; // in sqft
  facing?: 'East' | 'West' | 'North' | 'South' | 'Garden' | 'Road';
  baseRate?: number; // base rate per sqft
  floorRiseCharge?: number;
  plcCharge?: number; // preferential location charge
  parkingIncluded?: boolean;
  parkingCharge?: number;
  superArea: number; // keep for backward compatibility
  basePrice: number; // computed price or base price in Lakhs
  status: 'Available' | 'Hold' | 'Blocked' | 'Booked' | 'Sold' | 'Not for Sale' | 'On Hold';
  holdExpiry?: string; // ISO datetime string when held
  holdNotes?: string;
}

export interface QuotationLineItem {
  id: string;
  name: string;
  amount: number;
  isEditable?: boolean;
}

export interface Quotation {
  id: string;
  version: number; // version number: 1, 2, 3... corresponding to Q1, Q2, Q3...
  enquiryId: string;
  enquiryName: string;
  unitId: string;
  unitNumber: string;
  projectName: string;
  towerName: string;
  
  carpetArea: number;
  baseRate: number;
  agreementValue: number; // carpetArea * baseRate
  
  floorRiseCharge: number;
  plcCharge: number;
  parkingCharge: number;
  otherCharges: QuotationLineItem[]; // e.g. Legal, Society, Infra charges
  discountType: 'percent' | 'amount';
  discountValue: number;
  discountAmount: number;
  approvedBy?: string;
  
  gstPercent: number;
  gstAmount: number;
  stampDutyPercent: number;
  stampDutyAmount: number;
  registrationCharge: number;
  
  grandTotal: number;
  paymentPlanId?: string;
  paymentPlanName?: string;
  installments: { milestone: string; percent: number; amount: number }[];
  
  createdOn: string;
  createdBy: string;
}

export interface PaymentMilestone {
  id: string;
  name: string;
  percent: number;
  amount: number;
  received: number;
  balance: number;
  dueDate: string;
  status: 'Pending' | 'Paid';
}

export interface KYCItem {
  docTypeId: string;
  docTypeName: string;
  received: boolean;
}

export interface Booking {
  id: string;
  enquiryId?: string;
  customerName: string;
  projectId: string;
  projectName: string;
  towerId: string;
  towerName: string;
  unitId: string;
  unitNumber: string;
  bookingDate: string;
  bookingAmount: number; // in Lakhs
  totalValue: number; // in Lakhs
  paymentStatus: 'Paid' | 'Partial' | 'Pending';
  status: 'Approved' | 'Pending Approval' | 'Cancelled' | 'Active' | 'Agreement Done' | 'Registered';
  coApplicant?: {
    name: string;
    relation: string;
    pan: string;
    mobile: string;
  };
  paymentPlanId?: string;
  paymentPlanName?: string;
  paymentSchedule?: PaymentMilestone[];
  kycChecklist?: KYCItem[];
  agreementValue?: number;
  receivedAmount?: number;
  balanceAmount?: number;
  customerPhone?: string;
  customerEmail?: string;
  customerPan?: string;
  paymentMode?: string;
  referenceNo?: string;
  paymentDate?: string;
  cancelledAt?: string;
  cancelReason?: string;
  cancelRefundNote?: string;
}

export interface Campaign {
  id: string;
  name: string;
  code: string; // e.g. "CMP-001"
  projectId: string; // linked project
  media: string; // e.g. "Facebook", "Newspaper", "Hoarding"
  agency: string;
  source?: string;
  budget: number; // in Lakhs
  targetLeads: number; // target number of leads
  leadsGenerated: number;
  costPerLead: number; // in INR
  startDate: string;
  endDate: string;
  description?: string;
  status: 'Planned' | 'Running' | 'Completed' | 'Paused' | 'Active'; // Support Running as requested, keep Active for compatibility
}

export interface ChannelPartner {
  id: string;
  name: string; // Contact Person
  companyName: string; // Firm Name
  reraId: string;
  phone: string;
  email: string;
  pan?: string; // PAN Number
  address?: string; // Address
  brokeragePercent: number; // Default 2%
  activeLeads: number;
  totalBookings: number;
  brokerageEarned: number; // in Lakhs
  status: 'Active' | 'Pending Verification' | 'Inactive';
}

export interface User {
  id: string;
  name: string;
  email: string;
  mobile?: string;
  role: 'Admin' | 'Sales Manager' | 'Sales Executive' | 'Telecaller';
  team: string; // e.g. "Team Alpha", "Team Beta"
  reportingManager?: string;
  salesPoint?: string;
  status: 'Active' | 'Inactive';
}

export interface Target {
  id: string;
  userId: string;
  userName: string;
  targetAmount: number; // in Lakhs
  achievedAmount: number; // in Lakhs
  month: string; // e.g. "July 2026"
  targetLeads: number;
  achievedLeads: number;
}

export interface MediaBill {
  id: string;
  campaignId: string;
  campaignName: string;
  billNo: string;
  billDate: string;
  agency: string;
  amount: number; // In Lakhs
  gstPercent: number; // e.g. 18
  total: number; // total cost in Lakhs (amount * (1 + gstPercent/100))
  paymentStatus: 'Pending' | 'Paid';
  paidDate?: string;
  createdOn?: string;
}

export interface LeadSourceConfig {
  id: string; // "facebook", "google", "magicbricks", "99acres", "housing", "website"
  name: string;
  enabled: boolean;
  apiKey: string;
  webhookUrl: string;
  fieldMapping: Record<string, string>; // e.g., { "full_name": "customerName", "email_address": "email" }
  defaultAssignmentType: 'round-robin' | 'user';
  defaultAssignmentUser?: string; // userId or empty
}

export interface UnprocessedLead {
  id: string;
  source: string; // e.g., "Facebook Lead Ads"
  payload: Record<string, any>;
  status: 'Unprocessed' | 'Processed';
  createdOn: string;
}

export interface MasterRecord {
  id: string;
  name: string;
  isActive: boolean;
  createdOn: string;
  [key: string]: any;
}

export interface CRMState {
  currentUser: {
    name: string;
    role: string;
    email: string;
    avatarInitials: string;
  } | null;
  enquiries: Enquiry[];
  followups: Followup[];
  siteVisits: SiteVisit[];
  projects: Project[];
  towers: Tower[];
  units: Unit[];
  bookings: Booking[];
  campaigns: Campaign[];
  channelPartners: ChannelPartner[];
  mediaBills: MediaBill[];
  leadSourceConfigs: LeadSourceConfig[];
  unprocessedLeads: UnprocessedLead[];
  users: User[];
  targets: Target[];
  masters: {
    contactTypes: string[];
    agencies: string[];
    mediaTypes: string[];
    leadSources: string[];
  };
  toasts: Toast[];
  quotations: Quotation[];
  // Stage 2: 28 Top-Level Master Collections
  masters_enquiryType: MasterRecord[];
  masters_sourceOfInformation: MasterRecord[];
  masters_contactType: MasterRecord[];
  masters_prospectGrade: MasterRecord[];
  masters_leadStage: MasterRecord[];
  masters_lostReason: MasterRecord[];
  masters_firstQuestion: MasterRecord[];
  masters_followupMode: MasterRecord[];
  masters_occupation: MasterRecord[];
  masters_organization: MasterRecord[];
  masters_designation: MasterRecord[];
  masters_education: MasterRecord[];
  masters_nationality: MasterRecord[];
  masters_fundingSource: MasterRecord[];
  masters_bank: MasterRecord[];
  masters_location: MasterRecord[];
  masters_prospectLocation: MasterRecord[];
  masters_budgetRange: MasterRecord[];
  masters_unitType: MasterRecord[];
  masters_possessionTimeline: MasterRecord[];
  masters_purposeOfPurchase: MasterRecord[];
  masters_parking: MasterRecord[];
  masters_salesPoint: MasterRecord[];
  masters_media: MasterRecord[];
  masters_agency: MasterRecord[];
  masters_amenities: MasterRecord[];
  masters_documentType: MasterRecord[];
  masters_paymentPlan: MasterRecord[];
  masters_mandatoryFields: Record<string, boolean>;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
}

export type CRMAction =
  | { type: 'LOGIN'; payload: { name: string; role: string; email: string; avatarInitials: string } }
  | { type: 'LOGOUT' }
  | { type: 'ADD_TOAST'; payload: Omit<Toast, 'id'> }
  | { type: 'REMOVE_TOAST'; payload: string }
  // Entity CRUD
  | { type: 'ADD_RECORD'; payload: { collection: keyof CRMState; record: any } }
  | { type: 'UPDATE_RECORD'; payload: { collection: keyof CRMState; id: string; updates: any } }
  | { type: 'DELETE_RECORD'; payload: { collection: keyof CRMState; id: string } }
  | { type: 'UPDATE_MANDATORY_FIELDS'; payload: Record<string, boolean> };
