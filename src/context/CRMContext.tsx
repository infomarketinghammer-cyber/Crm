/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { CRMState, CRMAction, Enquiry, Followup, SiteVisit, Project, Tower, Unit, Booking, Campaign, ChannelPartner, User, Target, Toast, MediaBill, LeadSourceConfig, UnprocessedLead } from '../types';
import { api } from '../services/api';

const STORAGE_KEY = 'estatepro_crm_state';

const initialProjects: Project[] = [
  { id: 'proj-1', name: 'Royal Orchids Garden', location: 'Whitefield, Bangalore', status: 'Under Construction', type: 'Residential', totalTowers: 4, totalUnits: 320, minPrice: '75L' },
  { id: 'proj-2', name: 'Giga Heights', location: 'DLF Phase 5, Gurgaon', status: 'Pre-Launch', type: 'Commercial', totalTowers: 2, totalUnits: 150, minPrice: '1.2Cr' },
  { id: 'proj-3', name: 'Regency Woods', location: 'Thane, Mumbai', status: 'Ready to Move', type: 'Residential', totalTowers: 6, totalUnits: 480, minPrice: '1.5Cr' },
  { id: 'proj-4', name: 'Sylvan Meadows', location: 'Gachibowli, Hyderabad', status: 'Under Construction', type: 'Residential', totalTowers: 3, totalUnits: 240, minPrice: '90L' },
  { id: 'proj-5', name: 'Marina Breeze', location: 'Hinjewadi, Pune', status: 'Ready to Move', type: 'Residential', totalTowers: 5, totalUnits: 400, minPrice: '65L' },
  { id: 'proj-6', name: 'Elite Terraces', location: 'Sector 62, Noida', status: 'Pre-Launch', type: 'Mixed', totalTowers: 3, totalUnits: 180, minPrice: '85L' },
];

const initialTowers: Tower[] = [
  { id: 'tow-1', projectId: 'proj-1', projectName: 'Royal Orchids Garden', name: 'Tower A', totalFloors: 20, totalUnits: 80, status: 'Slab Completed' },
  { id: 'tow-2', projectId: 'proj-1', projectName: 'Royal Orchids Garden', name: 'Tower B', totalFloors: 20, totalUnits: 80, status: 'Finishing' },
  { id: 'tow-3', projectId: 'proj-3', projectName: 'Regency Woods', name: 'Wing Alpha', totalFloors: 15, totalUnits: 60, status: 'Ready' },
  { id: 'tow-4', projectId: 'proj-3', projectName: 'Regency Woods', name: 'Wing Beta', totalFloors: 15, totalUnits: 60, status: 'Ready' },
  { id: 'tow-5', projectId: 'proj-4', projectName: 'Sylvan Meadows', name: 'Block 1', totalFloors: 25, totalUnits: 100, status: 'Construction Started' },
];

const initialUnits: Unit[] = [
  { id: 'uni-1', towerId: 'tow-1', towerName: 'Tower A', projectId: 'proj-1', projectName: 'Royal Orchids Garden', unitNumber: '101', floor: 1, type: '2 BHK', superArea: 1200, basePrice: 78, status: 'Available' },
  { id: 'uni-2', towerId: 'tow-1', towerName: 'Tower A', projectId: 'proj-1', projectName: 'Royal Orchids Garden', unitNumber: '502', floor: 5, type: '3 BHK', superArea: 1650, basePrice: 105, status: 'Booked' },
  { id: 'uni-3', towerId: 'tow-2', towerName: 'Tower B', projectId: 'proj-1', projectName: 'Royal Orchids Garden', unitNumber: '1203', floor: 12, type: '3 BHK', superArea: 1650, basePrice: 110, status: 'Available' },
  { id: 'uni-4', towerId: 'tow-3', towerName: 'Wing Alpha', projectId: 'proj-3', projectName: 'Regency Woods', unitNumber: '204', floor: 2, type: '4 BHK', superArea: 2400, basePrice: 180, status: 'Available' },
  { id: 'uni-5', towerId: 'tow-3', towerName: 'Wing Alpha', projectId: 'proj-3', projectName: 'Regency Woods', unitNumber: '1101', floor: 11, type: '2 BHK', superArea: 1350, basePrice: 155, status: 'On Hold' },
  { id: 'uni-6', towerId: 'tow-5', towerName: 'Block 1', projectId: 'proj-4', projectName: 'Sylvan Meadows', unitNumber: '1405', floor: 14, type: '2 BHK', superArea: 1180, basePrice: 92, status: 'Available' },
  { id: 'uni-7', towerId: 'tow-4', towerName: 'Wing Beta', projectId: 'proj-3', projectName: 'Regency Woods', unitNumber: '702', floor: 7, type: '3 BHK', superArea: 1850, basePrice: 168, status: 'Booked' },
];

const initialEnquiries: Enquiry[] = [
  { id: 'enq-1', customerName: 'Rajesh Malhotra', email: 'rajesh.m@gmail.com', phone: '+91 98765 43210', source: 'MagicBricks', status: 'New', projectInterested: 'Royal Orchids Garden', budget: '75L - 1Cr', date: '2026-07-18', assignedTo: 'Priya Sharma', notes: 'Interested in 2 BHK in Tower A. Budget matches perfectly.' },
  { id: 'enq-2', customerName: 'Sunita Deshmukh', email: 'sunita.d@yahoo.com', phone: '+91 98123 45678', source: 'Facebook Ads', status: 'Contacted', projectInterested: 'Regency Woods', budget: '1.5Cr - 2Cr', date: '2026-07-19', assignedTo: 'Vikram Singh', notes: 'Wants ready to move 3 or 4 BHK flat. Arranging callback tomorrow.' },
  { id: 'enq-3', customerName: 'Arjun Reddy', email: 'arjun.reddy@outlook.com', phone: '+91 88888 77777', source: 'Google Search', status: 'Site Visit', projectInterested: 'Sylvan Meadows', budget: '80L - 1.2Cr', date: '2026-07-15', assignedTo: 'Anjali Patel', notes: 'Site visit scheduled for upcoming Sunday. Highly interested.' },
  { id: 'enq-4', customerName: 'Meera Nair', email: 'meera.nair@gmail.com', phone: '+91 94444 33333', source: '99acres', status: 'Pending Followup', projectInterested: 'Marina Breeze', budget: '60L - 80L', date: '2026-07-17', assignedTo: 'Anjali Patel', notes: 'Discussed base price list. Requested floor plan layout options.' },
  { id: 'enq-5', customerName: 'Amit Shah', email: 'amit.shah@corporatemail.com', phone: '+91 99999 11111', source: 'Referral', status: 'Booked', projectInterested: 'Regency Woods', budget: '2Cr+', date: '2026-07-10', assignedTo: 'Priya Sharma', notes: 'Booked Unit 702 in Wing Beta. Documentation under process.' },
  { id: 'enq-6', customerName: 'Vijay Mallya', email: 'v.mallya@highfly.com', phone: '+91 91111 22222', source: 'Walk-in', status: 'Lost', projectInterested: 'Giga Heights', budget: '2Cr+', date: '2026-07-05', assignedTo: 'Vikram Singh', notes: 'Budget issues. Looking for commercial units in other suburbs.' },
  { id: 'enq-7', customerName: 'Karan Johar', email: 'karan@dharma.com', phone: '+91 93333 55555', source: 'Housing.com', status: 'New', projectInterested: 'Elite Terraces', budget: '80L - 1.2Cr', date: '2026-07-20', assignedTo: 'Priya Sharma', notes: 'Inquired through web API integration. Prefers higher floor premium views.' },
];

const initialFollowups: Followup[] = [
  { id: 'fol-1', enquiryId: 'enq-2', customerName: 'Sunita Deshmukh', date: '2026-07-20', mode: 'Call', notes: 'Discussed project features. Client requested email with pricing brochure.', outcome: 'Emailed brochure. Callback on 22nd July.', nextFollowupDate: '2026-07-22', status: 'Completed' },
  { id: 'fol-2', enquiryId: 'enq-4', customerName: 'Meera Nair', date: '2026-07-21', mode: 'WhatsApp', notes: 'Send floor plans of 2 BHK configurations in Marina Breeze.', outcome: 'Pending feedback from client.', nextFollowupDate: '2026-07-23', status: 'Pending' },
  { id: 'fol-3', enquiryId: 'enq-1', customerName: 'Rajesh Malhotra', date: '2026-07-20', mode: 'Call', notes: 'Introduced Royal Orchids project details and payment plans.', outcome: 'Agreed for virtual call session with spouse.', nextFollowupDate: '2026-07-22', status: 'Pending' },
  { id: 'fol-4', enquiryId: 'enq-7', customerName: 'Karan Johar', date: '2026-07-21', mode: 'Email', notes: 'Awaiting acknowledgment of the welcome call.', outcome: 'Sent standard introductory deck.', nextFollowupDate: '2026-07-22', status: 'Pending' },
];

const initialSiteVisits: SiteVisit[] = [
  { id: 'sv-1', enquiryId: 'enq-3', customerName: 'Arjun Reddy', projectId: 'proj-4', projectName: 'Sylvan Meadows', visitDate: '2026-07-26', feedback: 'To show Sample flat and Clubhouse amenities', rating: 0, status: 'Scheduled' },
  { id: 'sv-2', enquiryId: 'enq-5', customerName: 'Amit Shah', projectId: 'proj-3', projectName: 'Regency Woods', visitDate: '2026-07-14', feedback: 'Extremely happy with carpet area and modern amenities. Proceeded for booking.', rating: 5, status: 'Completed' },
  { id: 'sv-3', enquiryId: 'enq-1', customerName: 'Rajesh Malhotra', projectId: 'proj-1', projectName: 'Royal Orchids Garden', visitDate: '2026-07-20', feedback: 'Loved the green spaces. Asked for loan approval partner details.', rating: 4, status: 'Completed' },
];

const initialBookings: Booking[] = [
  { id: 'bk-1', enquiryId: 'enq-5', customerName: 'Amit Shah', projectId: 'proj-3', projectName: 'Regency Woods', towerId: 'tow-4', towerName: 'Wing Beta', unitId: 'uni-7', unitNumber: '702', bookingDate: '2026-07-15', bookingAmount: 15, totalValue: 168, paymentStatus: 'Paid', status: 'Approved' },
  { id: 'bk-2', customerName: 'Vikram Seth', projectId: 'proj-1', projectName: 'Royal Orchids Garden', towerId: 'tow-1', towerName: 'Tower A', unitId: 'uni-2', unitNumber: '502', bookingDate: '2026-07-12', bookingAmount: 10, totalValue: 105, paymentStatus: 'Partial', status: 'Approved' },
];

const initialCampaigns: Campaign[] = [
  { id: 'cam-1', name: 'Monsoon Mega Discount Offer', code: 'CMP-001', projectId: 'proj-1', media: 'Facebook Ads', agency: 'Highrise Marketing', source: 'Facebook', budget: 3.5, targetLeads: 150, leadsGenerated: 124, costPerLead: 282, startDate: '2026-06-01', endDate: '2026-07-15', status: 'Completed', description: 'Monsoon campaign targeting home buyers with cash discounts.' },
  { id: 'cam-2', name: 'Premium Ready-Move Banner Campaign', code: 'CMP-002', projectId: 'proj-2', media: 'Google Search', agency: 'Alpha Digitizing', source: 'Google', budget: 5.0, targetLeads: 200, leadsGenerated: 186, costPerLead: 268, startDate: '2026-07-01', endDate: '2026-07-31', status: 'Running', description: 'Search ad campaign focusing on ready-to-move-in inventory.' },
  { id: 'cam-3', name: 'Metro Station Signboard Branding', code: 'CMP-003', projectId: 'proj-3', media: 'Outdoor Signage', agency: 'Outdoors India Ltd', source: 'Hoarding', budget: 8.0, targetLeads: 50, leadsGenerated: 42, costPerLead: 1904, startDate: '2026-05-15', endDate: '2026-08-15', status: 'Running', description: 'Physical outdoor boards on high traffic metro line.' },
  { id: 'cam-4', name: 'Premium Segment Targeting (HT Estates)', code: 'CMP-004', projectId: 'proj-4', media: 'Newspaper Print', agency: 'LINTAS Ads', source: 'HT Estates', budget: 12.0, targetLeads: 100, leadsGenerated: 68, costPerLead: 1764, startDate: '2026-07-10', endDate: '2026-07-17', status: 'Completed', description: 'Print media insertion in leading saturday real estate supplement.' },
];

const initialChannelPartners: ChannelPartner[] = [
  { id: 'cp-1', name: 'Sanjay Aggarwal', companyName: 'Aggarwal Realty Associates', reraId: 'PRM/KA/RERA/1251/002', phone: '+91 99123 99123', email: 'sanjay@aggarwalrealty.com', activeLeads: 18, totalBookings: 6, brokerageEarned: 8.5, status: 'Active', brokeragePercent: 2, pan: 'ABCDE1234F', address: 'Suite 401, Central Plaza, Bangalore' },
  { id: 'cp-2', name: 'Rohan Saluja', companyName: 'Saluja Housing Consultants', reraId: 'PRM/HR/RERA/489/101', phone: '+91 98222 11222', email: 'rohan@salujahousing.com', activeLeads: 12, totalBookings: 3, brokerageEarned: 4.2, status: 'Active', brokeragePercent: 2.5, pan: 'FGHIJ5678K', address: 'Shop 12, Galleria Market, Gurgaon' },
  { id: 'cp-3', name: 'Kavita Iyer', companyName: 'Iyer Prime Properties', reraId: 'PRM/MH/RERA/876/010', phone: '+91 97666 44555', email: 'contact@iyerprime.in', activeLeads: 5, totalBookings: 0, brokerageEarned: 0, status: 'Pending Verification', brokeragePercent: 2, pan: 'LMNOP9012Q', address: 'Bandra West, Mumbai' },
];

const initialMediaBills: MediaBill[] = [
  { id: 'bill-1', campaignId: 'cam-1', campaignName: 'Monsoon Mega Discount Offer', billNo: 'INV/2026/101', billDate: '2026-06-15', agency: 'Highrise Marketing', amount: 2.5, gstPercent: 18, total: 2.95, paymentStatus: 'Paid', paidDate: '2026-06-20', createdOn: '2026-06-15' },
  { id: 'bill-2', campaignId: 'cam-1', campaignName: 'Monsoon Mega Discount Offer', billNo: 'INV/2026/152', billDate: '2026-07-01', agency: 'Highrise Marketing', amount: 0.8, gstPercent: 18, total: 0.944, paymentStatus: 'Paid', paidDate: '2026-07-05', createdOn: '2026-07-01' },
  { id: 'bill-3', campaignId: 'cam-2', campaignName: 'Premium Ready-Move Banner Campaign', billNo: 'AD/2026/902', billDate: '2026-07-10', agency: 'Alpha Digitizing', amount: 3.0, gstPercent: 18, total: 3.54, paymentStatus: 'Paid', paidDate: '2026-07-15', createdOn: '2026-07-10' },
  { id: 'bill-4', campaignId: 'cam-2', campaignName: 'Premium Ready-Move Banner Campaign', billNo: 'AD/2026/1042', billDate: '2026-07-20', agency: 'Alpha Digitizing', amount: 1.5, gstPercent: 18, total: 1.77, paymentStatus: 'Pending', createdOn: '2026-07-20' },
  { id: 'bill-5', campaignId: 'cam-3', campaignName: 'Metro Station Signboard Branding', billNo: 'OOD/OUT/551', billDate: '2026-06-01', agency: 'Outdoors India Ltd', amount: 6.0, gstPercent: 18, total: 7.08, paymentStatus: 'Paid', paidDate: '2026-06-10', createdOn: '2026-06-01' },
];

const initialLeadSourceConfigs: LeadSourceConfig[] = [
  { id: 'facebook', name: 'Facebook Lead Ads', enabled: true, apiKey: 'fb_live_token_71fa990b', webhookUrl: 'https://estatepro.in/api/webhooks/facebook', fieldMapping: { 'full_name': 'customerName', 'email_address': 'email', 'phone_number': 'phone', 'ad_name': 'notes' }, defaultAssignmentType: 'round-robin' },
  { id: 'google', name: 'Google Ads', enabled: true, apiKey: 'gads_secret_key_881caef9', webhookUrl: 'https://estatepro.in/api/webhooks/google', fieldMapping: { 'name': 'customerName', 'email': 'email', 'phone': 'phone', 'gclid': 'notes' }, defaultAssignmentType: 'user', defaultAssignmentUser: 'usr-1' },
  { id: 'magicbricks', name: 'MagicBricks', enabled: false, apiKey: '', webhookUrl: 'https://estatepro.in/api/webhooks/magicbricks', fieldMapping: { 'LeadName': 'customerName', 'LeadEmail': 'email', 'LeadMobile': 'phone', 'QueryText': 'notes' }, defaultAssignmentType: 'round-robin' },
  { id: '99acres', name: '99acres', enabled: false, apiKey: '', webhookUrl: 'https://estatepro.in/api/webhooks/99acres', fieldMapping: { 'name': 'customerName', 'email': 'email', 'mobile': 'phone', 'requirement': 'notes' }, defaultAssignmentType: 'round-robin' },
  { id: 'housing', name: 'Housing.com', enabled: false, apiKey: '', webhookUrl: 'https://estatepro.in/api/webhooks/housing', fieldMapping: { 'customer_name': 'customerName', 'email': 'email', 'phone': 'phone', 'message': 'notes' }, defaultAssignmentType: 'round-robin' },
  { id: 'website', name: 'Website Form', enabled: true, apiKey: 'webform_public_token_224b1a', webhookUrl: 'https://estatepro.in/api/webhooks/website', fieldMapping: { 'contact_name': 'customerName', 'contact_email': 'email', 'contact_phone': 'phone', 'user_message': 'notes' }, defaultAssignmentType: 'round-robin' },
];

const initialUnprocessedLeads: UnprocessedLead[] = [
  { id: 'upl-1', source: 'Facebook Lead Ads', payload: { full_name: 'Rajesh Sharma', email_address: 'rajesh.sharma99@gmail.com', phone_number: '+91 98765 43210', ad_name: 'Premium 3BHK Monsoon Offer - Ad Variant B' }, status: 'Unprocessed', createdOn: '2026-07-20' },
  { id: 'upl-2', source: 'Google Ads', payload: { name: 'Kiran Desai', email: 'kiran.desai@outlook.com', phone: '+91 91234 56789', gclid: 'gclid_88231fa_ready_to_move_2bhk' }, status: 'Unprocessed', createdOn: '2026-07-20' },
];

const initialUsers: User[] = [
  { id: 'usr-1', name: 'Priya Sharma', email: 'priya.sharma@estatepro.in', role: 'Sales Executive', team: 'Team Alpha', status: 'Active' },
  { id: 'usr-2', name: 'Vikram Singh', email: 'vikram.singh@estatepro.in', role: 'Sales Executive', team: 'Team Beta', status: 'Active' },
  { id: 'usr-3', name: 'Anjali Patel', email: 'anjali.patel@estatepro.in', role: 'Sales Executive', team: 'Team Alpha', status: 'Active' },
  { id: 'usr-4', name: 'Rahul Deshmukh', email: 'rahul.d@estatepro.in', role: 'Sales Manager', team: 'Global Sales', status: 'Active' },
  { id: 'usr-5', name: 'Demo Admin', email: 'admin@estatepro.com', role: 'Admin', team: 'Management', status: 'Active' },
];

const initialTargets: Target[] = [
  { id: 'tar-1', userId: 'usr-1', userName: 'Priya Sharma', targetAmount: 200, achievedAmount: 168, month: 'July 2026', targetLeads: 40, achievedLeads: 32 },
  { id: 'tar-2', userId: 'usr-2', userName: 'Vikram Singh', targetAmount: 200, achievedAmount: 105, month: 'July 2026', targetLeads: 40, achievedLeads: 25 },
  { id: 'tar-3', userId: 'usr-3', userName: 'Anjali Patel', targetAmount: 150, achievedAmount: 92, month: 'July 2026', targetLeads: 30, achievedLeads: 22 },
];

const initialEnquiryType = [
  { id: 'et-1', name: 'Walk-in', isActive: true, createdOn: '2026-07-01' },
  { id: 'et-2', name: 'Phone', isActive: true, createdOn: '2026-07-01' },
  { id: 'et-3', name: 'Website', isActive: true, createdOn: '2026-07-01' },
  { id: 'et-4', name: 'Referral', isActive: true, createdOn: '2026-07-01' },
  { id: 'et-5', name: 'Exhibition', isActive: true, createdOn: '2026-07-01' },
  { id: 'et-6', name: 'Channel Partner', isActive: true, createdOn: '2026-07-01' },
];

const initialSourceOfInformation = [
  { id: 'soi-1', name: 'Newspaper', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-2', name: 'Hoarding', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-3', name: 'Facebook', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-4', name: 'Google Ads', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-5', name: 'MagicBricks', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-6', name: '99acres', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-7', name: 'Housing.com', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-8', name: 'Friend/Family', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-9', name: 'Site Branding', isActive: true, createdOn: '2026-07-01' },
  { id: 'soi-10', name: 'Walk-in', isActive: true, createdOn: '2026-07-01' },
];

const initialContactType = [
  { id: 'ct-1', name: 'Hot', isActive: true, createdOn: '2026-07-01', color: '#ef4444' },
  { id: 'ct-2', name: 'Warm', isActive: true, createdOn: '2026-07-01', color: '#f97316' },
  { id: 'ct-3', name: 'Cold', isActive: true, createdOn: '2026-07-01', color: '#3b82f6' },
];

const initialProspectGrade = [
  { id: 'pg-1', name: 'A (Ready to buy <30 days)', isActive: true, createdOn: '2026-07-01' },
  { id: 'pg-2', name: 'B (1–3 months)', isActive: true, createdOn: '2026-07-01' },
  { id: 'pg-3', name: 'C (3–6 months)', isActive: true, createdOn: '2026-07-01' },
  { id: 'pg-4', name: 'D (Just exploring)', isActive: true, createdOn: '2026-07-01' },
];

const initialLeadStage = [
  { id: 'ls-1', name: 'New', isActive: true, createdOn: '2026-07-01', color: '#3b82f6' },
  { id: 'ls-2', name: 'Contacted', isActive: true, createdOn: '2026-07-01', color: '#8b5cf6' },
  { id: 'ls-3', name: 'Qualified', isActive: true, createdOn: '2026-07-01', color: '#06b6d4' },
  { id: 'ls-4', name: 'Site Visit Scheduled', isActive: true, createdOn: '2026-07-01', color: '#eab308' },
  { id: 'ls-5', name: 'Site Visit Done', isActive: true, createdOn: '2026-07-01', color: '#10b981' },
  { id: 'ls-6', name: 'Negotiation', isActive: true, createdOn: '2026-07-01', color: '#f97316' },
  { id: 'ls-7', name: 'Booking', isActive: true, createdOn: '2026-07-01', color: '#ec4899' },
  { id: 'ls-8', name: 'Lost', isActive: true, createdOn: '2026-07-01', color: '#6b7280' },
  { id: 'ls-9', name: 'Not Interested', isActive: true, createdOn: '2026-07-01', color: '#ef4444' },
];

const initialLostReason = [
  { id: 'lr-1', name: 'Booked', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-2', name: 'Budget Mismatch', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-3', name: 'Location Issue', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-4', name: 'Bought Elsewhere', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-5', name: 'Loan Rejected', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-6', name: 'Not Responding', isActive: true, createdOn: '2026-07-01' },
  { id: 'lr-7', name: 'Postponed', isActive: true, createdOn: '2026-07-01' },
];

const initialFirstQuestion = [
  { id: 'fq-1', name: 'Price', isActive: true, createdOn: '2026-07-01' },
  { id: 'fq-2', name: 'Possession Date', isActive: true, createdOn: '2026-07-01' },
  { id: 'fq-3', name: 'Location', isActive: true, createdOn: '2026-07-01' },
  { id: 'fq-4', name: 'Loan', isActive: true, createdOn: '2026-07-01' },
  { id: 'fq-5', name: 'Amenities', isActive: true, createdOn: '2026-07-01' },
];

const initialFollowupMode = [
  { id: 'fm-1', name: 'Call', isActive: true, createdOn: '2026-07-01' },
  { id: 'fm-2', name: 'WhatsApp', isActive: true, createdOn: '2026-07-01' },
  { id: 'fm-3', name: 'Email', isActive: true, createdOn: '2026-07-01' },
  { id: 'fm-4', name: 'SMS', isActive: true, createdOn: '2026-07-01' },
  { id: 'fm-5', name: 'In-Person Meeting', isActive: true, createdOn: '2026-07-01' },
  { id: 'fm-6', name: 'Video Call', isActive: true, createdOn: '2026-07-01' },
];

const initialOccupation = [
  { id: 'oc-1', name: 'Salaried', isActive: true, createdOn: '2026-07-01' },
  { id: 'oc-2', name: 'Business', isActive: true, createdOn: '2026-07-01' },
  { id: 'oc-3', name: 'Self-Employed Professional', isActive: true, createdOn: '2026-07-01' },
  { id: 'oc-4', name: 'Government', isActive: true, createdOn: '2026-07-01' },
  { id: 'oc-5', name: 'NRI', isActive: true, createdOn: '2026-07-01' },
  { id: 'oc-6', name: 'Retired', isActive: true, createdOn: '2026-07-01' },
];

const initialOrganization = [
  { id: 'or-1', name: 'Tata Consultancy Services (TCS)', isActive: true, createdOn: '2026-07-01' },
  { id: 'or-2', name: 'Infosys Technologies', isActive: true, createdOn: '2026-07-01' },
  { id: 'or-3', name: 'Reliance Industries', isActive: true, createdOn: '2026-07-01' },
  { id: 'or-4', name: 'Wipro Limited', isActive: true, createdOn: '2026-07-01' },
  { id: 'or-5', name: 'ICICI Bank', isActive: true, createdOn: '2026-07-01' },
  { id: 'or-6', name: 'HDFC Bank', isActive: true, createdOn: '2026-07-01' },
];

const initialDesignation = [
  { id: 'de-1', name: 'Manager', isActive: true, createdOn: '2026-07-01' },
  { id: 'de-2', name: 'Director', isActive: true, createdOn: '2026-07-01' },
  { id: 'de-3', name: 'Owner', isActive: true, createdOn: '2026-07-01' },
  { id: 'de-4', name: 'Vice President (VP)', isActive: true, createdOn: '2026-07-01' },
  { id: 'de-5', name: 'Senior Consultant', isActive: true, createdOn: '2026-07-01' },
  { id: 'de-6', name: 'Associate Partner', isActive: true, createdOn: '2026-07-01' },
];

const initialEducation = [
  { id: 'ed-1', name: 'Graduate', isActive: true, createdOn: '2026-07-01' },
  { id: 'ed-2', name: 'Post-Graduate', isActive: true, createdOn: '2026-07-01' },
  { id: 'ed-3', name: 'Doctorate', isActive: true, createdOn: '2026-07-01' },
  { id: 'ed-4', name: 'Other', isActive: true, createdOn: '2026-07-01' },
];

const initialNationality = [
  { id: 'na-1', name: 'Indian', isActive: true, createdOn: '2026-07-01' },
  { id: 'na-2', name: 'NRI', isActive: true, createdOn: '2026-07-01' },
  { id: 'na-3', name: 'Foreign National', isActive: true, createdOn: '2026-07-01' },
];

const initialFundingSource = [
  { id: 'fs-1', name: 'Self-Funded', isActive: true, createdOn: '2026-07-01' },
  { id: 'fs-2', name: 'Home Loan', isActive: true, createdOn: '2026-07-01' },
  { id: 'fs-3', name: 'Loan + Self', isActive: true, createdOn: '2026-07-01' },
  { id: 'fs-4', name: 'Company Funding', isActive: true, createdOn: '2026-07-01' },
];

const initialBank = [
  { id: 'ba-1', name: 'SBI', isActive: true, createdOn: '2026-07-01', interestRate: '8.40%' },
  { id: 'ba-2', name: 'HDFC', isActive: true, createdOn: '2026-07-01', interestRate: '8.50%' },
  { id: 'ba-3', name: 'ICICI', isActive: true, createdOn: '2026-07-01', interestRate: '8.70%' },
  { id: 'ba-4', name: 'Axis', isActive: true, createdOn: '2026-07-01', interestRate: '8.75%' },
  { id: 'ba-5', name: 'LIC HFL', isActive: true, createdOn: '2026-07-01', interestRate: '8.45%' },
];

const initialLocation = [
  { id: 'lo-1', name: 'Whitefield', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Karnataka', city: 'Bangalore' },
  { id: 'lo-2', name: 'Indiranagar', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Karnataka', city: 'Bangalore' },
  { id: 'lo-3', name: 'DLF Phase 5', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Delhi NCR', city: 'Gurgaon' },
  { id: 'lo-4', name: 'Thane', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Maharashtra', city: 'Mumbai' },
  { id: 'lo-5', name: 'Gachibowli', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Telangana', city: 'Hyderabad' },
  { id: 'lo-6', name: 'Hinjewadi', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Maharashtra', city: 'Pune' },
  { id: 'lo-7', name: 'Sector 62', isActive: true, createdOn: '2026-07-01', country: 'India', state: 'Delhi NCR', city: 'Noida' },
];

const initialProspectLocation = [
  { id: 'pl-1', name: 'Whitefield', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-2', name: 'Indiranagar', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-3', name: 'DLF Phase 5', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-4', name: 'Thane', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-5', name: 'Gachibowli', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-6', name: 'Hinjewadi', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-7', name: 'Sector 62', isActive: true, createdOn: '2026-07-01' },
  { id: 'pl-8', name: 'Baner', isActive: true, createdOn: '2026-07-01' },
];

const initialBudgetRange = [
  { id: 'br-1', name: '25–50L', isActive: true, createdOn: '2026-07-01', minBudget: 25, maxBudget: 50 },
  { id: 'br-2', name: '50–75L', isActive: true, createdOn: '2026-07-01', minBudget: 50, maxBudget: 75 },
  { id: 'br-3', name: '75L–1Cr', isActive: true, createdOn: '2026-07-01', minBudget: 75, maxBudget: 100 },
  { id: 'br-4', name: '1–1.5Cr', isActive: true, createdOn: '2026-07-01', minBudget: 100, maxBudget: 150 },
  { id: 'br-5', name: '1.5Cr+', isActive: true, createdOn: '2026-07-01', minBudget: 150, maxBudget: 1000 },
];

const initialUnitType = [
  { id: 'ut-1', name: '1BHK', isActive: true, createdOn: '2026-07-01', minCarpetArea: 450, maxCarpetArea: 600 },
  { id: 'ut-2', name: '2BHK', isActive: true, createdOn: '2026-07-01', minCarpetArea: 750, maxCarpetArea: 1000 },
  { id: 'ut-3', name: '2.5BHK', isActive: true, createdOn: '2026-07-01', minCarpetArea: 1000, maxCarpetArea: 1200 },
  { id: 'ut-4', name: '3BHK', isActive: true, createdOn: '2026-07-01', minCarpetArea: 1250, maxCarpetArea: 1650 },
  { id: 'ut-5', name: '4BHK', isActive: true, createdOn: '2026-07-01', minCarpetArea: 1800, maxCarpetArea: 2400 },
  { id: 'ut-6', name: 'Villa', isActive: true, createdOn: '2026-07-01', minCarpetArea: 2500, maxCarpetArea: 4500 },
  { id: 'ut-7', name: 'Plot', isActive: true, createdOn: '2026-07-01', minCarpetArea: 1200, maxCarpetArea: 4000 },
  { id: 'ut-8', name: 'Shop', isActive: true, createdOn: '2026-07-01', minCarpetArea: 200, maxCarpetArea: 800 },
  { id: 'ut-9', name: 'Office', isActive: true, createdOn: '2026-07-01', minCarpetArea: 500, maxCarpetArea: 5000 },
];

const initialPossessionTimeline = [
  { id: 'pt-1', name: 'Ready to Move', isActive: true, createdOn: '2026-07-01' },
  { id: 'pt-2', name: 'Within 1 Year', isActive: true, createdOn: '2026-07-01' },
  { id: 'pt-3', name: '1–2 Years', isActive: true, createdOn: '2026-07-01' },
  { id: 'pt-4', name: 'Under Construction OK', isActive: true, createdOn: '2026-07-01' },
];

const initialPurposeOfPurchase = [
  { id: 'pp-1', name: 'End Use', isActive: true, createdOn: '2026-07-01' },
  { id: 'pp-2', name: 'Investment', isActive: true, createdOn: '2026-07-01' },
  { id: 'pp-3', name: 'Both', isActive: true, createdOn: '2026-07-01' },
];

const initialParking = [
  { id: 'pa-1', name: 'None', isActive: true, createdOn: '2026-07-01' },
  { id: 'pa-2', name: '1 Covered', isActive: true, createdOn: '2026-07-01' },
  { id: 'pa-3', name: '2 Covered', isActive: true, createdOn: '2026-07-01' },
  { id: 'pa-4', name: 'Open', isActive: true, createdOn: '2026-07-01' },
];

const initialSalesPoint = [
  { id: 'sp-1', name: 'Corporate HQ', isActive: true, createdOn: '2026-07-01', address: '101 MG Road, Bangalore', phone: '+91 80 4123 4567' },
  { id: 'sp-2', name: 'Whitefield Site Office', isActive: true, createdOn: '2026-07-01', address: 'Royal Orchids Site, Whitefield', phone: '+91 99000 11223' },
  { id: 'sp-3', name: 'Gurgaon Experience Center', isActive: true, createdOn: '2026-07-01', address: 'DLF Phase 5 Retail Galleria, Gurgaon', phone: '+91 124 555 6789' },
  { id: 'sp-4', name: 'Thane Site Lounge', isActive: true, createdOn: '2026-07-01', address: 'Regency Woods, Ghodbunder Rd, Thane', phone: '+91 22 2588 9900' },
];

const initialMedia = [
  { id: 'me-1', name: 'Times of India', isActive: true, createdOn: '2026-07-01', mediaType: 'Print', contactPerson: 'Rohan Gupta', phone: '+91 98333 44444' },
  { id: 'me-2', name: 'Facebook Ads', isActive: true, createdOn: '2026-07-01', mediaType: 'Digital', contactPerson: 'Meta Ads Team', phone: '+1 650-543-4800' },
  { id: 'me-3', name: 'Google Search Ads', isActive: true, createdOn: '2026-07-01', mediaType: 'Digital', contactPerson: 'AdWords Support', phone: '1800-419-0909' },
  { id: 'me-4', name: 'Local Hoarding Co.', isActive: true, createdOn: '2026-07-01', mediaType: 'Outdoor', contactPerson: 'Suresh Advertisers', phone: '+91 91222 33333' },
  { id: 'me-5', name: 'Radio Mirchi', isActive: true, createdOn: '2026-07-01', mediaType: 'Radio', contactPerson: 'Mirchi RJ Team', phone: '+91 22 6666 9350' },
  { id: 'me-6', name: 'National TV Ads', isActive: true, createdOn: '2026-07-01', mediaType: 'TV', contactPerson: 'Star Ad Sales', phone: '+91 11 4455 6677' },
];

const initialAgency = [
  { id: 'ag-1', name: 'Highrise Marketing', isActive: true, createdOn: '2026-07-01', contactPerson: 'Anand Deshpande', phone: '+91 98555 12345', email: 'contact@highrise.in', commission: 2.0 },
  { id: 'ag-2', name: 'Alpha Digitizing', isActive: true, createdOn: '2026-07-01', contactPerson: 'Siddharth Sen', phone: '+91 99111 88888', email: 'info@alphadigitizing.com', commission: 1.5 },
  { id: 'ag-3', name: 'Outdoors India Ltd', isActive: true, createdOn: '2026-07-01', contactPerson: 'Karan Malhotra', phone: '+91 94444 88888', email: 'sales@outdoorsindia.com', commission: 2.5 },
  { id: 'ag-4', name: 'LINTAS Ads', isActive: true, createdOn: '2026-07-01', contactPerson: 'Sunita Roy', phone: '+91 98222 55555', email: 'sunita@lintas.com', commission: 3.0 },
];

const initialAmenities = [
  { id: 'am-1', name: 'Swimming Pool', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-2', name: 'Gym', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-3', name: 'Clubhouse', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-4', name: 'Kids Play Area', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-5', name: 'Jogging Track', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-6', name: 'Tennis Court', isActive: true, createdOn: '2026-07-01' },
  { id: 'am-7', name: '24x7 Security', isActive: true, createdOn: '2026-07-01' },
];

const initialDocumentType = [
  { id: 'dt-1', name: 'Aadhaar Card', isActive: true, createdOn: '2026-07-01' },
  { id: 'dt-2', name: 'PAN Card', isActive: true, createdOn: '2026-07-01' },
  { id: 'dt-3', name: 'Passport', isActive: true, createdOn: '2026-07-01' },
  { id: 'dt-4', name: 'Cheque Leaf', isActive: true, createdOn: '2026-07-01' },
  { id: 'dt-5', name: 'Photo Graph', isActive: true, createdOn: '2026-07-01' },
  { id: 'dt-6', name: 'Bank Statement', isActive: true, createdOn: '2026-07-01' },
];

const initialPaymentPlan = [
  { id: 'ppl-1', name: 'CLP (Construction Linked)', isActive: true, createdOn: '2026-07-01', description: 'Payments are tied to construction stages like slab casting, plastering.' },
  { id: 'ppl-2', name: 'Down Payment Plan', isActive: true, createdOn: '2026-07-01', description: 'Pay 10% on booking, 85% within 30 days, and 5% on possession with major discount.' },
  { id: 'ppl-3', name: 'Flexi Payment Plan', isActive: true, createdOn: '2026-07-01', description: 'Combination of timeline and construction stages, 40:40:20 structure.' },
  { id: 'ppl-4', name: 'Subvention Plan', isActive: true, createdOn: '2026-07-01', description: 'Buyer pays booking amount, bank pays rest; builder pays EMI till possession.' },
];

const initialMandatoryFields: Record<string, boolean> = {
  customerName: true,
  email: true,
  phone: true,
  source: false,
  status: false,
  projectInterested: false,
  budget: false,
  assignedTo: false,
  notes: false,
};

const defaultState: CRMState = {
  currentUser: {
    name: 'Demo Admin',
    role: 'Admin',
    email: 'admin@estatepro.com',
    avatarInitials: 'DA',
  },
  enquiries: initialEnquiries,
  followups: initialFollowups,
  siteVisits: initialSiteVisits,
  projects: initialProjects,
  towers: initialTowers,
  units: initialUnits,
  bookings: initialBookings,
  campaigns: initialCampaigns,
  channelPartners: initialChannelPartners,
  mediaBills: initialMediaBills,
  leadSourceConfigs: initialLeadSourceConfigs,
  unprocessedLeads: initialUnprocessedLeads,
  users: initialUsers,
  targets: initialTargets,
  masters: {
    contactTypes: ['Individual Buyer', 'Investor', 'Channel Partner Refer', 'Corporate Booking'],
    agencies: ['Highrise Marketing', 'Alpha Digitizing', 'Outdoors India Ltd', 'LINTAS Ads'],
    mediaTypes: ['Facebook', 'Google Ads', '99acres Listing', 'MagicBricks Premium', 'Hoardings', 'Local Radio'],
    leadSources: ['Facebook Ads', 'Google Search', 'MagicBricks', '99acres', 'Housing.com', 'Walk-In', 'Referral'],
  },
  toasts: [],
  quotations: [],
  // Stage 2: 28 Top-Level Master Collections
  masters_enquiryType: initialEnquiryType,
  masters_sourceOfInformation: initialSourceOfInformation,
  masters_contactType: initialContactType,
  masters_prospectGrade: initialProspectGrade,
  masters_leadStage: initialLeadStage,
  masters_lostReason: initialLostReason,
  masters_firstQuestion: initialFirstQuestion,
  masters_followupMode: initialFollowupMode,
  masters_occupation: initialOccupation,
  masters_organization: initialOrganization,
  masters_designation: initialDesignation,
  masters_education: initialEducation,
  masters_nationality: initialNationality,
  masters_fundingSource: initialFundingSource,
  masters_bank: initialBank,
  masters_location: initialLocation,
  masters_prospectLocation: initialProspectLocation,
  masters_budgetRange: initialBudgetRange,
  masters_unitType: initialUnitType,
  masters_possessionTimeline: initialPossessionTimeline,
  masters_purposeOfPurchase: initialPurposeOfPurchase,
  masters_parking: initialParking,
  masters_salesPoint: initialSalesPoint,
  masters_media: initialMedia,
  masters_agency: initialAgency,
  masters_amenities: initialAmenities,
  masters_documentType: initialDocumentType,
  masters_paymentPlan: initialPaymentPlan,
  masters_mandatoryFields: initialMandatoryFields,
};

const crmReducer = (state: CRMState, action: CRMAction): CRMState => {
  switch (action.type) {
    case 'LOGIN':
      return {
        ...state,
        currentUser: action.payload,
      };
    case 'LOGOUT':
      return {
        ...state,
        currentUser: null,
      };
    case 'ADD_TOAST': {
      const id = Math.random().toString(36).substring(2, 9);
      return {
        ...state,
        toasts: [...state.toasts, { ...action.payload, id }],
      };
    }
    case 'REMOVE_TOAST':
      return {
        ...state,
        toasts: state.toasts.filter((t) => t.id !== action.payload),
      };
    case 'ADD_RECORD': {
      const { collection, record } = action.payload;
      const newRecord = {
        ...record,
        id: record.id || `${String(collection).slice(0, 3)}-${Math.random().toString(36).substring(2, 9)}`,
        isActive: record.isActive !== undefined ? record.isActive : true,
        createdOn: record.createdOn || new Date().toISOString().split('T')[0],
      };
      return {
        ...state,
        [collection]: [...(state[collection] as any[]), newRecord],
      };
    }
    case 'UPDATE_RECORD': {
      const { collection, id, updates } = action.payload;
      return {
        ...state,
        [collection]: (state[collection] as any[]).map((rec) =>
          rec.id === id ? { ...rec, ...updates } : rec
        ),
      };
    }
    case 'DELETE_RECORD': {
      const { collection, id } = action.payload;
      return {
        ...state,
        [collection]: (state[collection] as any[]).filter((rec) => rec.id !== id),
      };
    }
    case 'UPDATE_MANDATORY_FIELDS': {
      return {
        ...state,
        masters_mandatoryFields: action.payload,
      };
    }
    default:
      return state;
  }
};

interface CRMContextType {
  state: CRMState;
  addRecord: (collection: keyof CRMState, record: any) => void;
  updateRecord: (collection: keyof CRMState, id: string, updates: any) => void;
  deleteRecord: (collection: keyof CRMState, id: string) => void;
  updateMandatoryFields: (fields: Record<string, boolean>) => void;
  login: (email: string, role: string, name: string) => void;
  logout: () => void;
  showToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;
  hasPermission: (module: string, action: 'view' | 'add' | 'edit' | 'delete' | 'export') => boolean;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(crmReducer, defaultState, (initial) => {
    // Try to load from localStorage
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          // Keep toasts clean on reload, but merge in initial defaults for newly introduced keys
          return {
            ...initial,
            ...parsed,
            toasts: [],
            mediaBills: parsed.mediaBills || initial.mediaBills,
            leadSourceConfigs: parsed.leadSourceConfigs || initial.leadSourceConfigs,
            unprocessedLeads: parsed.unprocessedLeads || initial.unprocessedLeads,
            campaigns: parsed.campaigns && parsed.campaigns.length > 0 ? parsed.campaigns.map((c: any, i: number) => ({
              ...initial.campaigns[i],
              ...c,
              code: c.code || `CMP-00${i+1}`,
              projectId: c.projectId || `proj-${(i % 4) + 1}`,
              targetLeads: c.targetLeads || 100
            })) : initial.campaigns,
            channelPartners: parsed.channelPartners && parsed.channelPartners.length > 0 ? parsed.channelPartners.map((cp: any, i: number) => ({
              ...initial.channelPartners[i],
              ...cp,
              brokeragePercent: cp.brokeragePercent || 2
            })) : initial.channelPartners
          };
        }
      } catch (e) {
        console.error('Failed to parse saved CRM state', e);
      }
    }
    return initial;
  });

  // Save state on change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save CRM state', e);
    }
  }, [state]);

  // Initial fetch from backend API if available
  useEffect(() => {
    let isMounted = true;
    async function loadBackendData() {
      try {
        const [enqRes, folRes, svRes, projRes, unitsRes, bookRes] = await Promise.allSettled([
          api.getEnquiries(),
          api.getFollowups(),
          api.getSiteVisits(),
          api.getProjects(),
          api.getUnits(),
          api.getBookings(),
        ]);

        if (!isMounted) return;

        if (enqRes.status === 'fulfilled' && enqRes.value.enquiries?.length > 0) {
          enqRes.value.enquiries.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'enquiries', id: item.id, updates: item } });
          });
        }
        if (folRes.status === 'fulfilled' && folRes.value.followups?.length > 0) {
          folRes.value.followups.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'followups', id: item.id, updates: item } });
          });
        }
        if (svRes.status === 'fulfilled' && svRes.value.siteVisits?.length > 0) {
          svRes.value.siteVisits.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'siteVisits', id: item.id, updates: item } });
          });
        }
        if (projRes.status === 'fulfilled' && projRes.value.projects?.length > 0) {
          projRes.value.projects.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'projects', id: item.id, updates: item } });
          });
        }
        if (unitsRes.status === 'fulfilled' && unitsRes.value.units?.length > 0) {
          unitsRes.value.units.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'units', id: item.id, updates: item } });
          });
        }
        if (bookRes.status === 'fulfilled' && bookRes.value.bookings?.length > 0) {
          bookRes.value.bookings.forEach((item: any) => {
            dispatch({ type: 'UPDATE_RECORD', payload: { collection: 'bookings', id: item.id, updates: item } });
          });
        }
      } catch (err) {
        console.warn('Backend API sync offline or initializing:', err);
      }
    }
    loadBackendData();
    return () => { isMounted = false; };
  }, []);

  const addRecord = (collection: keyof CRMState, record: any) => {
    dispatch({ type: 'ADD_RECORD', payload: { collection, record } });
    showToast(`Successfully added record to ${String(collection)}`, 'success');

    // Async backend sync
    (async () => {
      try {
        if (collection === 'enquiries') await api.createEnquiry(record);
        else if (collection === 'followups') await api.createFollowup(record);
        else if (collection === 'siteVisits') await api.createSiteVisit(record);
        else if (collection === 'bookings') await api.createBooking(record);
        else if (collection === 'campaigns') await api.createCampaign(record);
        else if (collection === 'channelPartners') await api.createChannelPartner(record);
        else if (collection === 'mediaBills') await api.createMediaBill(record);
        else if (collection === 'users') await api.createUser(record);
        else if (collection === 'quotations') await api.createQuotation(record);
      } catch (err: any) {
        console.warn(`Backend sync notice for ${String(collection)}:`, err.message);
      }
    })();
  };

  const updateRecord = (collection: keyof CRMState, id: string, updates: any) => {
    dispatch({ type: 'UPDATE_RECORD', payload: { collection, id, updates } });
    showToast(`Successfully updated record in ${String(collection)}`, 'success');

    // Async backend sync
    (async () => {
      try {
        if (collection === 'enquiries') await api.updateEnquiry(id, updates);
        else if (collection === 'siteVisits') await api.updateSiteVisit(id, updates);
        else if (collection === 'channelPartners') await api.updateChannelPartner(id, updates);
        else if (collection === 'users') await api.updateUser(id, updates);
      } catch (err: any) {
        console.warn(`Backend update sync notice for ${String(collection)}:`, err.message);
      }
    })();
  };

  const deleteRecord = (collection: keyof CRMState, id: string) => {
    dispatch({ type: 'DELETE_RECORD', payload: { collection, id } });
    showToast(`Successfully deleted record from ${String(collection)}`, 'error');

    // Async backend sync
    (async () => {
      try {
        if (collection === 'enquiries') await api.deleteEnquiry(id);
      } catch (err: any) {
        console.warn(`Backend delete sync notice for ${String(collection)}:`, err.message);
      }
    })();
  };

  const updateMandatoryFields = (fields: Record<string, boolean>) => {
    dispatch({ type: 'UPDATE_MANDATORY_FIELDS', payload: fields });
    showToast('Mandatory fields configuration saved successfully', 'success');
  };

  const login = (email: string, role: string, name: string) => {
    const avatarInitials = name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
    dispatch({
      type: 'LOGIN',
      payload: { email, role, name, avatarInitials },
    });
    showToast(`Welcome back, ${name}! Logged in as ${role}`, 'success');
  };

  const logout = () => {
    dispatch({ type: 'LOGOUT' });
    showToast('Logged out successfully', 'info');
  };

  const showToast = (message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    dispatch({ type: 'ADD_TOAST', payload: { message, type } });
  };

  const removeToast = (id: string) => {
    dispatch({ type: 'REMOVE_TOAST', payload: id });
  };

  const hasPermission = (module: string, action: 'view' | 'add' | 'edit' | 'delete' | 'export'): boolean => {
    if (!state.currentUser) return false;
    const role = state.currentUser.role;
    if (role === 'Admin') return true;

    // Load custom permissions from localStorage if available
    try {
      const saved = localStorage.getItem('estatepro_role_permissions');
      if (saved) {
        const matrix = JSON.parse(saved);
        if (matrix[role] && matrix[role][module]) {
          return !!matrix[role][module][action];
        }
      }
    } catch (e) {
      console.error('Error checking permission', e);
    }

    // Default Fallbacks
    if (role === 'Sales Manager') {
      return module !== 'settings' && module !== 'users';
    }

    if (role === 'Sales Executive') {
      const allowedModules = ['dashboard', 'enquiry', 'followup', 'site_visit', 'quotation', 'inventory', 'bookings'];
      if (!allowedModules.includes(module)) return false;
      if (action === 'delete') return false;
      if (module === 'bookings' && action === 'export') return false;
      return true;
    }

    if (role === 'Telecaller') {
      if (module === 'enquiry') {
        return action === 'view' || action === 'add';
      }
      if (module === 'followup') {
        return action === 'view' || action === 'add' || action === 'edit';
      }
      return false;
    }

    return false;
  };

  return (
    <CRMContext.Provider
      value={{
        state,
        addRecord,
        updateRecord,
        deleteRecord,
        updateMandatoryFields,
        login,
        logout,
        showToast,
        removeToast,
        hasPermission,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export const useCRM = () => {
  const context = useContext(CRMContext);
  if (!context) {
    throw new Error('useCRM must be used within a CRMProvider');
  }
  return context;
};
