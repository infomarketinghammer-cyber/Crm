/**
 * EstatePro CRM API Client
 * Connects frontend React components to the Express backend API (/api/*)
 */

const API_BASE_URL = '/api';

/**
 * Retrieve authorization token or current user header from localStorage
 */
function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('estatepro_auth_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Also support fallback header for rapid role switching in development
    const storedState = localStorage.getItem('estatepro_crm_state');
    if (storedState) {
      try {
        const parsed = JSON.parse(storedState);
        if (parsed?.currentUser?.email) {
          headers['X-User-Email'] = parsed.currentUser.email;
          headers['X-User-Role'] = parsed.currentUser.role || 'Admin';
        }
      } catch (e) {
        // ignore parse error
      }
    }
  }

  return headers;
}

/**
 * Core HTTP fetch wrapper with error handling
 */
async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    ...getAuthHeaders(),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });

  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    try {
      const errorJson = await response.json();
      if (errorJson.message) errorMessage = errorJson.message;
      else if (errorJson.error) errorMessage = errorJson.error;
    } catch (e) {
      // payload not JSON
    }
    throw new Error(errorMessage);
  }

  return response.json();
}

export const api = {
  // --- AUTH ---
  login: (email: string, role?: string, password?: string) =>
    request<{ user: any; token: string }>('/users/login', {
      method: 'POST',
      body: JSON.stringify({ email, role, password }),
    }),

  // --- DASHBOARD ---
  getDashboard: (params?: { range?: string; from?: string; to?: string }) => {
    const query = new URLSearchParams(params as any).toString();
    return request<any>(`/dashboard${query ? `?${query}` : ''}`);
  },

  // --- ENQUIRIES ---
  getEnquiries: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ enquiries: any[]; totalRecords?: number; page?: number }>(`/enquiries${query ? `?${query}` : ''}`);
  },
  getEnquiryById: (id: string) => request<{ enquiry: any; timeline: any[]; followups: any[]; siteVisits: any[] }>(`/enquiries/${id}`),
  createEnquiry: (data: any) => request<any>('/enquiries', { method: 'POST', body: JSON.stringify(data) }),
  updateEnquiry: (id: string, updates: any) => request<any>(`/enquiries/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  deleteEnquiry: (id: string) => request<any>(`/enquiries/${id}`, { method: 'DELETE' }),

  // --- FOLLOWUPS ---
  getFollowups: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ followups: any[] }>(`/followups${query ? `?${query}` : ''}`);
  },
  createFollowup: (data: any) => request<any>('/followups', { method: 'POST', body: JSON.stringify(data) }),
  completeFollowup: (id: string, data: { outcome: string; nextFollowupDate?: string; nextFollowupTime?: string; notes?: string }) =>
    request<any>(`/followups/${id}/complete`, { method: 'POST', body: JSON.stringify(data) }),

  // --- SITE VISITS ---
  getSiteVisits: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ siteVisits: any[] }>(`/site-visits${query ? `?${query}` : ''}`);
  },
  createSiteVisit: (data: any) => request<any>('/site-visits', { method: 'POST', body: JSON.stringify(data) }),
  updateSiteVisit: (id: string, updates: any) => request<any>(`/site-visits/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),

  // --- INVENTORY ---
  getProjects: () => request<{ projects: any[] }>('/projects'),
  getTowers: (projectId?: string) => request<{ towers: any[] }>(`/projects/${projectId || 'all'}/towers`),
  getUnits: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ units: any[] }>(`/units${query ? `?${query}` : ''}`);
  },
  holdUnit: (unitId: string, data: { holdDurationMinutes?: number; enquiryId?: string; customerName?: string; notes?: string }) =>
    request<any>(`/units/${unitId}/hold`, { method: 'POST', body: JSON.stringify(data) }),
  blockUnit: (unitId: string, data: { enquiryId?: string; customerName?: string; notes?: string }) =>
    request<any>(`/units/${unitId}/block`, { method: 'POST', body: JSON.stringify(data) }),
  unholdUnit: (unitId: string) => request<any>(`/units/${unitId}/unhold`, { method: 'POST' }),

  // --- QUOTATIONS ---
  getQuotations: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ quotations: any[] }>(`/quotations${query ? `?${query}` : ''}`);
  },
  createQuotation: (data: any) => request<any>('/quotations', { method: 'POST', body: JSON.stringify(data) }),

  // --- BOOKINGS ---
  getBookings: (params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<{ bookings: any[] }>(`/bookings${query ? `?${query}` : ''}`);
  },
  createBooking: (data: any) => request<any>('/bookings', { method: 'POST', body: JSON.stringify(data) }),
  approveBooking: (id: string) => request<any>(`/bookings/${id}/approve`, { method: 'POST' }),
  rejectBooking: (id: string, reason: string) => request<any>(`/bookings/${id}/reject`, { method: 'POST', body: JSON.stringify({ reason }) }),

  // --- CAMPAIGNS & MARKETING ---
  getCampaigns: () => request<{ campaigns: any[] }>('/campaigns'),
  createCampaign: (data: any) => request<any>('/campaigns', { method: 'POST', body: JSON.stringify(data) }),
  getMediaBills: () => request<{ mediaBills: any[] }>('/campaigns/media-bills'),
  createMediaBill: (data: any) => request<any>('/campaigns/media-bills', { method: 'POST', body: JSON.stringify(data) }),

  // --- CHANNEL PARTNERS ---
  getChannelPartners: () => request<{ partners: any[] }>('/channel-partners'),
  createChannelPartner: (data: any) => request<any>('/channel-partners', { method: 'POST', body: JSON.stringify(data) }),
  updateChannelPartner: (id: string, updates: any) => request<any>(`/channel-partners/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),

  // --- TARGETS & USERS ---
  getTargets: (month?: string) => request<{ targets: any[] }>(`/targets${month ? `?month=${month}` : ''}`),
  getUsers: () => request<{ users: any[] }>('/users'),
  createUser: (data: any) => request<any>('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, updates: any) => request<any>(`/users/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),

  // --- MASTERS ---
  getMasterCategories: () => request<{ categories: any[] }>('/masters/categories'),
  getMasterItems: (categoryCode: string) => request<{ items: any[] }>(`/masters/items/${categoryCode}`),
  createMasterItem: (categoryCode: string, data: any) => request<any>(`/masters/items/${categoryCode}`, { method: 'POST', body: JSON.stringify(data) }),

  // --- UNPROCESSED LEADS & INTEGRATIONS ---
  getUnprocessedLeads: () => request<{ unprocessedLeads: any[] }>('/unprocessed-leads'),
  processUnprocessedLead: (id: string) => request<any>(`/unprocessed-leads/${id}/process`, { method: 'POST' }),
  getLeadSourceConfigs: () => request<{ configs: any[] }>('/lead-source-configs'),
  updateLeadSourceConfig: (id: string, updates: any) => request<any>(`/lead-source-configs/${id}`, { method: 'PUT', body: JSON.stringify(updates) }),
  testLeadSourceConnection: (id: string) => request<any>(`/lead-source-configs/${id}/test-connection`, { method: 'POST' }),

  // --- DEV SEED ---
  seedDatabase: () => request<any>('/dev/seed', { method: 'POST' }),

  // --- REPORTS ---
  getReport: (reportName: string, params?: Record<string, any>) => {
    const query = new URLSearchParams(params).toString();
    return request<any>(`/reports/${reportName}${query ? `?${query}` : ''}`);
  },
  exportReportCsvUrl: (reportName: string, params?: Record<string, any>) => {
    const query = new URLSearchParams({ ...params, format: 'csv' }).toString();
    return `${API_BASE_URL}/reports/${reportName}?${query}`;
  },
};
