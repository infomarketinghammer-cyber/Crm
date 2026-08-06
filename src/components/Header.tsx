/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { Bell, Search, LogOut, User, Settings, Menu, ShieldCheck } from 'lucide-react';

interface HeaderProps {
  onMenuToggle: () => void;
  onViewChange: (viewId: string) => void;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle, onViewChange }) => {
  const { state, logout, showToast } = useCRM();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    showToast(`Searching for leads matching: "${searchQuery}"`, 'info');
    onViewChange('enquiry/all');
    setShowSearchResults(false);
  };

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return null;
    const q = searchQuery.toLowerCase();

    // 1. Search Leads
    const leads = state.enquiries.filter(e => {
      return (
        e.customerName.toLowerCase().includes(q) ||
        (e.phone && e.phone.includes(q)) ||
        e.id.toLowerCase().includes(q)
      );
    }).slice(0, 4);

    // 2. Search Bookings
    const bookings = (state.bookings || []).filter(b => {
      return (
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        (b.phone && b.phone.includes(q))
      );
    }).slice(0, 4);

    // 3. Search Units
    const units = state.units.filter(u => {
      return (
        u.unitNumber.toLowerCase().includes(q) ||
        u.projectName.toLowerCase().includes(q)
      );
    }).slice(0, 4);

    return { leads, bookings, units };
  }, [searchQuery, state.enquiries, state.bookings, state.units]);

  const computedNotifications = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      description: string;
      time: string;
      unread: boolean;
      viewId: string;
    }> = [];

    if (!state.currentUser) return list;
    const userRole = state.currentUser.role;
    const userName = state.currentUser.name;

    // Anchor Date: System date (default or '2026-07-20')
    const todayStr = '2026-07-20';

    // 1. Overdue followups:
    const overdueFollowups = state.followups.filter(f => {
      if (f.status !== 'Pending') return false;
      if (f.date >= todayStr) return false;
      if (userRole === 'Sales Executive') {
        const lead = state.enquiries.find(e => e.id === f.enquiryId);
        return lead?.assignedTo === userName;
      }
      return true;
    });

    overdueFollowups.forEach(f => {
      list.push({
        id: `overdue-${f.id}`,
        title: '⚠️ Overdue Followup',
        description: `${f.customerName} (due: ${f.date})`,
        time: 'Urgent',
        unread: true,
        viewId: 'enquiry/followups'
      });
    });

    // 2. Site visits today:
    const siteVisitsToday = state.siteVisits.filter(sv => {
      if (sv.visitDate !== todayStr) return false;
      if (userRole === 'Sales Executive') {
        const lead = state.enquiries.find(e => e.id === sv.enquiryId);
        return lead?.assignedTo === userName;
      }
      return true;
    });

    siteVisitsToday.forEach(sv => {
      list.push({
        id: `sv-${sv.id}`,
        title: '📅 Site Visit Today',
        description: `${sv.customerName} at ${sv.visitTime || 'TBD'}`,
        time: 'Today',
        unread: true,
        viewId: 'enquiry/site-visits'
      });
    });

    // 3. New leads assigned to me:
    const newLeadsAssigned = state.enquiries.filter(e => {
      return e.status === 'New' && e.assignedTo === userName;
    });

    newLeadsAssigned.forEach(e => {
      list.push({
        id: `new-${e.id}`,
        title: '✨ New Lead Assigned',
        description: `${e.customerName} has been assigned to you`,
        time: 'New',
        unread: true,
        viewId: 'enquiry/all'
      });
    });

    // 4. Payment milestones due this week:
    const oneWeekLater = new Date(todayStr);
    oneWeekLater.setDate(oneWeekLater.getDate() + 7);
    const oneWeekLaterStr = oneWeekLater.toISOString().split('T')[0];

    const bookings = state.bookings || [];
    bookings.forEach(b => {
      if (userRole === 'Sales Executive') {
        const lead = state.enquiries.find(e => e.id === b.enquiryId || e.customerName === b.customerName);
        if (lead && lead.assignedTo !== userName) return;
      }

      if (b.paymentSchedule) {
        b.paymentSchedule.forEach((m: any, idx: number) => {
          if (m.status === 'Pending' && m.dueDate && m.dueDate >= todayStr && m.dueDate <= oneWeekLaterStr) {
            list.push({
              id: `milestone-${b.id}-${idx}`,
              title: '💰 Milestone Due',
              description: `₹${m.amount.toLocaleString('en-IN')} - ${b.customerName} (${m.milestoneName})`,
              time: m.dueDate,
              unread: true,
              viewId: 'bookings'
            });
          }
        });
      }
    });

    // 5. Holds expiring:
    const fortyEightHoursLater = new Date(todayStr);
    fortyEightHoursLater.setHours(fortyEightHoursLater.getHours() + 48);
    const fortyEightHoursLaterStr = fortyEightHoursLater.toISOString().split('T')[0];

    const heldUnits = state.units.filter(u => (u.status === 'Hold' || u.status === 'On Hold') && u.holdExpiry);
    heldUnits.forEach(u => {
      const holdExpiryDate = u.holdExpiry!.split('T')[0];
      if (holdExpiryDate <= fortyEightHoursLaterStr) {
        list.push({
          id: `hold-${u.id}`,
          title: '⏳ Hold Expiring',
          description: `Unit ${u.unitNumber} (${u.projectName}) expires soon`,
          time: holdExpiryDate,
          unread: true,
          viewId: 'inventory'
        });
      }
    });

    // If empty, return a nice default notice
    if (list.length === 0) {
      list.push({
        id: 'empty',
        title: 'All Caught Up!',
        description: 'No pending followups, visits, or milestones.',
        time: 'Now',
        unread: false,
        viewId: 'dashboard'
      });
    }

    return list;
  }, [state.followups, state.siteVisits, state.enquiries, state.bookings, state.units, state.currentUser]);

  const unreadCount = computedNotifications.filter(n => n.unread).length;

  return (
    <header className="sticky top-0 z-20 flex h-16 w-full items-center justify-between bg-gradient-to-r from-[#06b6d4] to-[#1e3a5f] px-4 shadow-md text-white select-none">
      {/* Left items: Mobile Menu button & Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="p-2 hover:bg-white/10 rounded-lg lg:hidden transition-colors"
          title="Toggle Navigation Menu"
        >
          <Menu className="w-6 h-6" />
        </button>

        <div className="flex items-center gap-2 lg:hidden">
          <span className="font-bold tracking-wider text-white text-lg">EstatePro CRM</span>
        </div>
      </div>

      {/* Global Search Bar */}
      <form ref={searchRef} onSubmit={handleGlobalSearch} className="hidden md:flex flex-1 max-w-md mx-6">
        <div className="relative w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="h-4 w-4 text-cyan-200" />
          </span>
          <input
            type="text"
            placeholder="Type name, mobile, ID to search..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowSearchResults(true);
            }}
            onFocus={() => setShowSearchResults(true)}
            className="w-full pl-9 pr-4 py-1.5 text-sm bg-white/10 hover:bg-white/15 focus:bg-white text-white focus:text-gray-900 border border-white/20 rounded-lg placeholder-cyan-100/70 focus:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-cyan-300 focus:border-transparent transition-all"
          />

          {/* Floating Grouped Instant Search Results */}
          {showSearchResults && searchResults && (
            <div className="absolute left-0 mt-2 w-full rounded-xl bg-white text-gray-800 shadow-2xl border border-gray-150 overflow-hidden z-50 py-2 divide-y divide-gray-100 max-h-96 overflow-y-auto">
              {/* Leads */}
              {searchResults.leads.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-black uppercase text-gray-400 px-3 py-1 tracking-wider">Leads</p>
                  {searchResults.leads.map(lead => (
                    <button
                      key={lead.id}
                      type="button"
                      onClick={() => {
                        localStorage.setItem('estatepro_search_lead_id', lead.id);
                        onViewChange('enquiry/all');
                        setSearchQuery('');
                        setShowSearchResults(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-cyan-50/50 flex flex-col transition-all cursor-pointer"
                    >
                      <span className="font-bold text-xs text-slate-800">{lead.customerName}</span>
                      <span className="text-[10px] text-gray-400 font-mono">ID: {lead.id} | 📞 {lead.phone || 'N/A'}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Bookings */}
              {searchResults.bookings.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-black uppercase text-gray-400 px-3 py-1 tracking-wider">Bookings</p>
                  {searchResults.bookings.map(b => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        onViewChange('bookings/all');
                        setSearchQuery('');
                        setShowSearchResults(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-cyan-50/50 flex flex-col transition-all cursor-pointer"
                    >
                      <span className="font-bold text-xs text-slate-800">{b.customerName}</span>
                      <span className="text-[10px] text-gray-400 font-mono">Booking ID: {b.id} | Unit: {b.unitNumber || 'TBD'}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Units */}
              {searchResults.units.length > 0 && (
                <div className="p-2">
                  <p className="text-[10px] font-black uppercase text-gray-400 px-3 py-1 tracking-wider">Inventory Units</p>
                  {searchResults.units.map(u => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => {
                        onViewChange('inventory/units');
                        setSearchQuery('');
                        setShowSearchResults(false);
                      }}
                      className="w-full text-left px-3 py-2 rounded-lg hover:bg-cyan-50/50 flex flex-col transition-all cursor-pointer"
                    >
                      <span className="font-bold text-xs text-slate-800">Unit {u.unitNumber} - {u.projectName}</span>
                      <span className="text-[10px] text-gray-400 font-mono">Tower: {u.towerName} | Floor: {u.floor}</span>
                    </button>
                  ))}
                </div>
              )}

              {searchResults.leads.length === 0 && searchResults.bookings.length === 0 && searchResults.units.length === 0 && (
                <div className="p-4 text-center text-xs text-gray-400 font-medium">
                  No matching records found.
                </div>
              )}
            </div>
          )}
        </div>
      </form>

      {/* Right control panel */}
      <div className="flex items-center gap-4">
        {/* Notifications list */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 hover:bg-white/10 rounded-full transition-colors"
            title="Notification Center"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white border-2 border-[#1e3a5f]">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 rounded-xl bg-white text-gray-800 shadow-2xl border border-gray-100 overflow-hidden py-1 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
              <div className="px-4 py-2.5 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                <span className="font-bold text-sm text-gray-900">Notifications</span>
                <span className="text-xs text-cyan-600 font-semibold">{unreadCount} unread</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-gray-50">
                {computedNotifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (n.viewId) {
                        onViewChange(n.viewId);
                        setShowNotifications(false);
                      }
                    }}
                    className={`p-3 hover:bg-gray-50 cursor-pointer transition-colors ${n.unread ? 'bg-cyan-50/20' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-semibold text-xs text-gray-900">{n.title}</span>
                      <span className="text-[10px] text-gray-400 font-mono">{n.time}</span>
                    </div>
                    <p className="text-xs text-gray-600 line-clamp-2">{n.description}</p>
                  </div>
                ))}
              </div>
              <div className="p-2 border-t border-gray-100 bg-gray-50 text-center">
                <button
                  onClick={() => {
                    setShowNotifications(false);
                    showToast('Cleared all notifications', 'info');
                  }}
                  className="text-xs text-cyan-600 font-semibold hover:text-cyan-700 hover:underline"
                >
                  Mark all as read
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User profile actions */}
        <div className="relative" ref={profileMenuRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-2 hover:bg-white/10 pl-2 pr-3 py-1 rounded-full transition-colors focus:outline-none"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-600 border border-white font-bold text-sm text-white shadow-inner">
              {state.currentUser?.avatarInitials || 'DA'}
            </div>
            <div className="hidden sm:block text-left select-none">
              <p className="text-xs font-semibold leading-tight text-white">{state.currentUser?.name}</p>
              <p className="text-[10px] text-cyan-100 leading-none">{state.currentUser?.role}</p>
            </div>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white text-gray-800 shadow-2xl border border-gray-100 py-1.5 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
              <div className="px-4 py-2 border-b border-gray-100">
                <p className="font-bold text-sm text-gray-900">{state.currentUser?.name}</p>
                <p className="text-xs text-gray-400">{state.currentUser?.email}</p>
                <div className="mt-1.5 flex items-center gap-1 text-[10px] bg-cyan-50 text-cyan-700 font-semibold rounded px-1.5 py-0.5 w-fit">
                  <ShieldCheck className="w-3 h-3" />
                  <span>{state.currentUser?.role} Mode</span>
                </div>
              </div>

              <div className="py-1">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    onViewChange('users/list');
                  }}
                  className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-50 hover:text-gray-900 flex items-center gap-2.5"
                >
                  <User className="w-4 h-4 text-gray-400" />
                  <span>My Profile</span>
                </button>
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    onViewChange('settings');
                  }}
                  className="w-full px-4 py-2 text-sm text-left text-gray-700 hover:bg-gray-50 hover:text-gray-900 flex items-center gap-2.5"
                >
                  <Settings className="w-4 h-4 text-gray-400" />
                  <span>Settings</span>
                </button>
              </div>

              <div className="border-t border-gray-100 pt-1">
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full px-4 py-2 text-sm text-left text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 font-medium"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
