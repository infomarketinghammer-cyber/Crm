/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCRM } from '../context/CRMContext';
import {
  LayoutDashboard,
  Users,
  Target,
  Megaphone,
  Globe,
  Building2,
  FileCheck,
  Handshake,
  Grid3X3,
  PieChart,
  Shield,
  Settings,
  ChevronDown,
  Menu,
  ChevronRight,
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  onViewChange: (viewId: string) => void;
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (val: boolean) => void;
}

export interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  subItems?: { id: string; label: string }[];
}

export const sidebarMenu: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    subItems: [
      { id: 'dashboard/graphical', label: 'Graphical Dashboard' },
      { id: 'dashboard/static', label: 'Static Dashboard' },
      { id: 'dashboard/control-panel', label: 'Control Panel' },
    ],
  },
  {
    id: 'enquiry',
    label: 'Enquiry / Leads',
    icon: Users,
    subItems: [
      { id: 'enquiry/new', label: 'New Enquiry' },
      { id: 'enquiry/all', label: 'All Enquiries' },
      { id: 'enquiry/analysis', label: 'Enquiry Analysis' },
      { id: 'enquiry/followups', label: 'Pending Followups' },
      { id: 'enquiry/site-visits', label: 'Site Visits' },
      { id: 'enquiry/import', label: 'Import Enquiry' },
      { id: 'enquiry/call-browse', label: 'Call Browse' },
      { id: 'enquiry/quotation', label: 'Quotation' },
      { id: 'enquiry/allocation', label: 'Enquiry Allocation' },
      { id: 'enquiry/duplicates', label: 'Duplicate Leads' },
    ],
  },
  {
    id: 'target',
    label: 'Booking Target',
    icon: Target,
    subItems: [
      { id: 'target/code', label: 'Target Code' },
      { id: 'target/assignment', label: 'Target Assignment' },
      { id: 'target/achievement', label: 'Target vs Achievement' },
    ],
  },
  {
    id: 'campaign',
    label: 'Campaign',
    icon: Megaphone,
    subItems: [
      { id: 'campaign/list', label: 'Campaign' },
      { id: 'campaign/media', label: 'Media' },
      { id: 'campaign/agency', label: 'Agency' },
      { id: 'campaign/sources', label: 'Source of Information' },
      { id: 'campaign/bills', label: 'Media Bills' },
      { id: 'campaign/analysis', label: 'Campaign Analysis' },
    ],
  },
  {
    id: 'digital',
    label: 'Digital Marketing',
    icon: Globe,
    subItems: [
      { id: 'digital/alert-queue', label: 'Alert Queue' },
      { id: 'digital/contact-type', label: 'Contact Type' },
      { id: 'digital/import-excel', label: 'Import Excel' },
      { id: 'digital/api-test', label: 'API Test Manager' },
      { id: 'digital/lead-integration', label: 'Lead Source Integration' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    icon: Building2,
    subItems: [
      { id: 'inventory/projects', label: 'Projects' },
      { id: 'inventory/towers', label: 'Towers / Wings' },
      { id: 'inventory/units', label: 'Units' },
      { id: 'inventory/grid', label: 'Availability Grid' },
      { id: 'inventory/price-list', label: 'Price List' },
    ],
  },
  {
    id: 'bookings',
    label: 'Bookings',
    icon: FileCheck,
    subItems: [
      { id: 'bookings/new', label: 'New Booking' },
      { id: 'bookings/all', label: 'All Bookings' },
      { id: 'bookings/cost-sheet', label: 'Cost Sheet Generator' },
      { id: 'bookings/schedule', label: 'Payment Schedule' },
    ],
  },
  {
    id: 'channel-partners',
    label: 'Channel Partners',
    icon: Handshake,
    subItems: [
      { id: 'channel-partners/list', label: 'Partner List' },
      { id: 'channel-partners/leads', label: 'Partner Leads' },
      { id: 'channel-partners/brokerage', label: 'Brokerage Tracker' },
    ],
  },
  {
    id: 'masters',
    label: 'Masters',
    icon: Grid3X3,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: PieChart,
  },
  {
    id: 'users',
    label: 'Users & Roles',
    icon: Shield,
    subItems: [
      { id: 'users/list', label: 'Users' },
      { id: 'users/permissions', label: 'Roles & Permissions' },
      { id: 'users/teams', label: 'Teams' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
  },
];

const itemPermissionMap: Record<string, string> = {
  'dashboard': 'dashboard',
  'enquiry': 'enquiry',
  'target': 'target',
  'campaign': 'campaign',
  'digital': 'digital',
  'inventory': 'inventory',
  'bookings': 'bookings',
  'channel-partners': 'partners',
  'masters': 'masters',
  'reports': 'reports',
  'users': 'settings',
  'settings': 'settings'
};

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onViewChange,
  isCollapsed,
  setIsCollapsed,
  isMobileOpen,
  setIsMobileOpen,
}) => {
  const { state, hasPermission } = useCRM();
  const userRole = state.currentUser?.role;

  // Filter sidebar menu based on permissions and role
  const filteredMenu = sidebarMenu.filter(item => {
    if (item.id === 'inventory') return false; // Hide inventory from panel currently
    const permKey = itemPermissionMap[item.id] || item.id;
    return hasPermission(permKey, 'view');
  }).map(item => {
    // If it has sub-items, filter sub-items based on specific role rules
    if (item.subItems) {
      let filteredSubs = [...item.subItems];
      if (userRole === 'Telecaller') {
        if (item.id === 'enquiry') {
          filteredSubs = item.subItems.filter(sub => 
            sub.id === 'enquiry/new' || sub.id === 'enquiry/followups'
          );
        }
      } else if (userRole === 'Sales Executive') {
        if (item.id === 'enquiry') {
          filteredSubs = item.subItems.filter(sub => 
            sub.id !== 'enquiry/import' && 
            sub.id !== 'enquiry/allocation' && 
            sub.id !== 'enquiry/duplicates' &&
            sub.id !== 'enquiry/analysis'
          );
        }
      }
      return { ...item, subItems: filteredSubs };
    }
    return item;
  });

  // Store expanded parent IDs
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>(() => {
    // Expand parent corresponding to current activeView
    const activeParent = filteredMenu.find((item) =>
      item.subItems?.some((sub) => sub.id === activeView)
    );
    return activeParent ? { [activeParent.id]: true } : {};
  });

  const toggleParent = (parentId: string) => {
    if (isCollapsed) {
      setIsCollapsed(false); // expand sidebar first if it was collapsed
    }
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId],
    }));
  };

  const handleSubItemClick = (id: string) => {
    onViewChange(id);
    setIsMobileOpen(false); // close drawer on mobile after clicking
  };

  const handleSingleItemClick = (id: string) => {
    onViewChange(id);
    setIsMobileOpen(false);
  };

  const isParentActive = (item: MenuItem) => {
    if (item.subItems) {
      return item.subItems.some((sub) => sub.id === activeView);
    }
    return activeView === item.id || activeView.startsWith(item.id + '/');
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#1e3a5f] text-gray-100 select-none">
      {/* Brand logo bar */}
      <div className="flex items-center justify-between p-4 border-b border-blue-900/40 h-16 shrink-0 bg-blue-950/20">
        {!isCollapsed && (
          <div className="flex items-center gap-2">
            <Building2 className="w-6 h-6 text-cyan-400" />
            <span className="font-bold text-lg text-white tracking-wider">EstatePro <span className="text-cyan-400">CRM</span></span>
          </div>
        )}
        {isCollapsed && (
          <Building2 className="w-6 h-6 text-cyan-400 mx-auto" />
        )}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="hidden lg:flex p-1 hover:bg-blue-900/50 rounded text-gray-300 hover:text-white transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>

      {/* Nav List */}
      <div className="flex-1 overflow-y-auto py-4 space-y-1 scrollbar-thin scrollbar-thumb-blue-900/50">
        {filteredMenu.map((item) => {
          const Icon = item.icon;
          const hasSub = !!item.subItems;
          const isExpanded = expandedParents[item.id] && !isCollapsed;
          const isActive = isParentActive(item);

          return (
            <div key={item.id} className="px-2">
              {hasSub ? (
                // Accordion Header
                <div>
                  <button
                    onClick={() => toggleParent(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-blue-900/40 text-white'
                        : 'text-gray-300 hover:bg-blue-900/20 hover:text-white'
                    }`}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-gray-400'}`} />
                      {!isCollapsed && <span className="truncate">{item.label}</span>}
                    </div>
                    {!isCollapsed && (
                      <motion.div
                        animate={{ rotate: isExpanded ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      </motion.div>
                    )}
                  </button>

                  {/* Accordion Sub items */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden mt-1 pl-4 space-y-0.5"
                      >
                        {item.subItems!.map((sub) => {
                          const isSubActive = activeView === sub.id;
                          return (
                            <button
                              key={sub.id}
                              onClick={() => handleSubItemClick(sub.id)}
                              className={`w-full text-left px-3 py-2 rounded-md text-xs font-medium border-l-2 transition-all ${
                                isSubActive
                                  ? 'border-cyan-400 bg-blue-950/40 text-cyan-300 font-semibold'
                                  : 'border-transparent text-gray-400 hover:text-white hover:bg-blue-900/10'
                              }`}
                            >
                              {sub.label}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                // Single Item Link
                <button
                  onClick={() => handleSingleItemClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-blue-950/40 text-cyan-300 border-l-2 border-cyan-400 font-semibold'
                      : 'text-gray-300 hover:bg-blue-900/20 hover:text-white border-l-2 border-transparent'
                  }`}
                  title={isCollapsed ? item.label : undefined}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-cyan-400' : 'text-gray-400'}`} />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer / Mock user status info */}
      <div className="p-4 border-t border-blue-900/40 shrink-0 text-xs text-blue-300/80 bg-blue-950/20">
        {!isCollapsed ? (
          <div className="space-y-1">
            <p className="font-semibold text-white">SYSTEM STATUS: READY</p>
            <p>Version 4.0 (Stage 4)</p>
          </div>
        ) : (
          <div className="text-center font-bold text-cyan-400">Rdy</div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop view */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-300 ${
          isCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        <div className="h-full sticky top-0">{SidebarContent}</div>
      </aside>

      {/* Mobile Backdrop overlay */}
      <AnimatePresence>
        {isMobileOpen && (
          <div className="fixed inset-0 z-30 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileOpen(false)}
              className="absolute inset-0 bg-gray-900/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'tween', duration: 0.25 }}
              className="absolute left-0 top-0 bottom-0 w-64 max-w-[80vw]"
            >
              {SidebarContent}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
