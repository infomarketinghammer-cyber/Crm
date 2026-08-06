/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useCRM } from '../context/CRMContext';
import { User } from '../types';
import {
  Shield,
  Users as UsersIcon,
  UserCheck,
  UserPlus,
  Trash2,
  Edit2,
  Check,
  X,
  Lock,
  Eye,
  Plus,
  Download,
  Building2,
  Smartphone,
  Mail,
  UserCheck2,
  AlertTriangle,
} from 'lucide-react';

interface UsersRolesViewProps {
  subTab: 'list' | 'permissions' | 'teams';
  onViewChange: (viewId: string) => void;
}

// Pre-defined modules for permissions matrix
const MODULES_LIST = [
  { id: 'dashboard', name: 'Dashboard Insights' },
  { id: 'enquiry', name: 'Enquiry / Leads' },
  { id: 'followup', name: 'Followups & Callbacks' },
  { id: 'site_visit', name: 'Site Visits' },
  { id: 'quotation', name: 'Quotations & Price Sheets' },
  { id: 'target', name: 'Booking Targets' },
  { id: 'campaign', name: 'Marketing Campaigns' },
  { id: 'digital', name: 'Digital Lead Integration' },
  { id: 'inventory', name: 'Property Inventory' },
  { id: 'bookings', name: 'Bookings & Contracts' },
  { id: 'partners', name: 'Channel Partners' },
  { id: 'masters', name: 'System Masters' },
  { id: 'reports', name: 'Reports & Export' },
  { id: 'settings', name: 'Settings & Administration' },
];

const COLUMNS_LIST = [
  { id: 'view', name: 'View' },
  { id: 'add', name: 'Add' },
  { id: 'edit', name: 'Edit' },
  { id: 'delete', name: 'Delete' },
  { id: 'export', name: 'Export' },
];

export const UsersRolesView: React.FC<UsersRolesViewProps> = ({ subTab, onViewChange }) => {
  const { state, showToast, addRecord, updateRecord, deleteRecord } = useCRM();

  // -------------------------------------------------------------
  // STATE: Users List & Modal
  // -------------------------------------------------------------
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<User | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'Admin' | 'Sales Manager' | 'Sales Executive' | 'Telecaller'>('Sales Executive');
  const [team, setTeam] = useState('Team Alpha');
  const [reportingManager, setReportingManager] = useState('');
  const [salesPoint, setSalesPoint] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  // -------------------------------------------------------------
  // STATE: Permissions Matrix
  // -------------------------------------------------------------
  const [activeMatrixRole, setActiveMatrixRole] = useState<'Admin' | 'Sales Manager' | 'Sales Executive' | 'Telecaller'>('Sales Executive');
  const [rolePermissions, setRolePermissions] = useState<Record<string, Record<string, boolean>>>({});

  // -------------------------------------------------------------
  // STATE: Teams Management
  // -------------------------------------------------------------
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [teamManager, setTeamManager] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [deleteConfirmTeam, setDeleteConfirmTeam] = useState<string | null>(null);

  // Load permissions from localStorage or load seeded values
  useEffect(() => {
    const saved = localStorage.getItem('estatepro_role_permissions');
    if (saved) {
      try {
        setRolePermissions(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Failed to parse permissions', e);
      }
    }

    // Default permissions matrix seeds
    const defaultMatrix: Record<string, Record<string, boolean>> = {
      Admin: MODULES_LIST.reduce((acc, mod) => {
        acc[mod.id] = { view: true, add: true, edit: true, delete: true, export: true };
        return acc;
      }, {} as any),

      'Sales Manager': MODULES_LIST.reduce((acc, mod) => {
        const isSettings = mod.id === 'settings';
        acc[mod.id] = {
          view: !isSettings,
          add: !isSettings,
          edit: !isSettings,
          delete: !isSettings,
          export: !isSettings,
        };
        return acc;
      }, {} as any),

      'Sales Executive': MODULES_LIST.reduce((acc, mod) => {
        const allowed = ['dashboard', 'enquiry', 'followup', 'site_visit', 'quotation', 'inventory', 'bookings'];
        const isAllowed = allowed.includes(mod.id);
        acc[mod.id] = {
          view: isAllowed,
          add: isAllowed,
          edit: isAllowed,
          delete: false, // strictly no delete
          export: isAllowed && mod.id !== 'bookings', // can export some leads but no bookings export
        };
        return acc;
      }, {} as any),

      Telecaller: MODULES_LIST.reduce((acc, mod) => {
        const isEnq = mod.id === 'enquiry';
        const isFol = mod.id === 'followup';
        acc[mod.id] = {
          view: isEnq || isFol,
          add: isEnq || isFol,
          edit: isFol,
          delete: false,
          export: false,
        };
        return acc;
      }, {} as any),
    };

    setRolePermissions(defaultMatrix);
    localStorage.setItem('estatepro_role_permissions', JSON.stringify(defaultMatrix));
  }, []);

  // Save Permissions Handler
  const handleSavePermissions = () => {
    localStorage.setItem('estatepro_role_permissions', JSON.stringify(rolePermissions));
    showToast(`Role permissions for ${activeMatrixRole} successfully updated!`, 'success');
  };

  const handleTogglePermission = (modId: string, colId: string) => {
    setRolePermissions((prev) => {
      const updated = { ...prev };
      if (!updated[activeMatrixRole]) {
        updated[activeMatrixRole] = {};
      }
      if (!updated[activeMatrixRole][modId]) {
        updated[activeMatrixRole][modId] = { view: false, add: false, edit: false, delete: false, export: false };
      }
      const current = updated[activeMatrixRole][modId] as any;
      updated[activeMatrixRole][modId] = {
        ...current,
        [colId]: !current[colId],
      };
      return updated;
    });
  };

  // Open modal for user
  const openUserModal = (user: User | null = null) => {
    if (user) {
      setEditingUser(user);
      setName(user.name);
      setMobile(user.mobile || '');
      setEmail(user.email);
      setRole(user.role);
      setTeam(user.team || '');
      setReportingManager(user.reportingManager || '');
      setSalesPoint(user.salesPoint || '');
      setStatus(user.status || 'Active');
    } else {
      setEditingUser(null);
      setName('');
      setMobile('');
      setEmail('');
      setRole('Sales Executive');
      setTeam('Team Alpha');
      setReportingManager('');
      setSalesPoint('');
      setStatus('Active');
    }
    setIsUserModalOpen(true);
  };

  // Save User (Create/Update)
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !mobile.trim() || !email.trim() || !role) {
      showToast('Please fill in all required fields marked with *', 'error');
      return;
    }

    const userData = {
      name,
      mobile,
      email,
      role,
      team,
      reportingManager,
      salesPoint,
      status,
    };

    if (editingUser) {
      updateRecord('users', editingUser.id, userData);
      showToast(`User ${name} profile updated successfully`, 'success');
    } else {
      const newUser = {
        id: `usr-${Math.random().toString(36).substring(2, 9)}`,
        ...userData,
      };
      addRecord('users', newUser);
      showToast(`User ${name} registered successfully`, 'success');
    }

    setIsUserModalOpen(false);
  };

  // Toggle user status active/inactive
  const handleToggleUserStatus = (user: User) => {
    const nextStatus = user.status === 'Active' ? 'Inactive' : 'Active';
    updateRecord('users', user.id, { status: nextStatus });
    showToast(`User ${user.name} is now ${nextStatus}`, 'info');
  };

  // Delete User
  const handleDeleteUser = () => {
    if (deleteConfirmUser) {
      deleteRecord('users', deleteConfirmUser.id);
      showToast(`User ${deleteConfirmUser.name} deleted successfully`, 'error');
      setDeleteConfirmUser(null);
    }
  };

  // -------------------------------------------------------------
  // TEAMS LOGIC
  // -------------------------------------------------------------
  const [teamsList, setTeamsList] = useState<{ id: string; name: string; manager: string; members: string[] }[]>(() => {
    const saved = localStorage.getItem('estatepro_teams_list');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    return [
      { id: 'team-1', name: 'Team Alpha', manager: 'Rahul Deshmukh', members: ['Priya Sharma', 'Anjali Patel'] },
      { id: 'team-2', name: 'Team Beta', manager: 'Rahul Deshmukh', members: ['Vikram Singh'] },
    ];
  });

  useEffect(() => {
    localStorage.setItem('estatepro_teams_list', JSON.stringify(teamsList));
  }, [teamsList]);

  const openTeamModal = () => {
    setTeamName('');
    setTeamManager('');
    setSelectedMembers([]);
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim() || !teamManager) {
      showToast('Team Name and Reporting Manager are required', 'error');
      return;
    }

    const newTeam = {
      id: `team-${Math.random().toString(36).substring(2, 9)}`,
      name: teamName,
      manager: teamManager,
      members: selectedMembers,
    };

    setTeamsList([...teamsList, newTeam]);
    showToast(`Team ${teamName} created successfully!`, 'success');
    setIsTeamModalOpen(false);
  };

  const handleDeleteTeam = (teamId: string) => {
    setTeamsList(teamsList.filter((t) => t.id !== teamId));
    showToast('Team removed successfully', 'error');
    setDeleteConfirmTeam(null);
  };

  return (
    <div className="space-y-6">
      {/* Upper Navigation Tabs */}
      <div className="flex border-b border-gray-100 bg-white p-2 rounded-xl shadow-xs gap-2">
        <button
          onClick={() => onViewChange('users/list')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'list' ? 'bg-cyan-600 text-white shadow-xs' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <UsersIcon className="w-4 h-4" />
          <span>System Users</span>
        </button>
        <button
          onClick={() => onViewChange('users/permissions')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'permissions' ? 'bg-cyan-600 text-white shadow-xs' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <Shield className="w-4 h-4" />
          <span>Roles & Permissions Matrix</span>
        </button>
        <button
          onClick={() => onViewChange('users/teams')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all ${
            subTab === 'teams' ? 'bg-cyan-600 text-white shadow-xs' : 'text-gray-500 hover:bg-gray-50'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>Sales Teams</span>
        </button>
      </div>

      {/* -------------------------------------------------------------
          TAB 1: USERS LIST
         ------------------------------------------------------------- */}
      {subTab === 'list' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <div>
              <h3 className="font-black text-gray-900 text-sm">System Users Catalog</h3>
              <p className="text-[11px] text-gray-500 mt-0.5">Configure active sales agents, admin operators, and reporting hierarchies.</p>
            </div>
            <button
              onClick={() => openUserModal()}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>Add User</span>
            </button>
          </div>

          {/* Users Grid Card Layout */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {state.users.map((user) => {
              const initials = user.name
                .split(' ')
                .map((n) => n[0])
                .join('')
                .toUpperCase()
                .slice(0, 2);

              return (
                <div key={user.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs hover:shadow-md transition-all space-y-4 relative group">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-cyan-50 text-cyan-600 font-black text-sm flex items-center justify-center border border-cyan-100 shadow-inner">
                        {initials}
                      </div>
                      <div>
                        <h4 className="font-extrabold text-gray-900 text-sm leading-snug">{user.name}</h4>
                        <span className={`inline-block text-[10px] font-black px-2 py-0.5 mt-1 rounded-sm uppercase tracking-wider ${
                          user.role === 'Admin' ? 'bg-red-50 text-red-600 border border-red-100' :
                          user.role === 'Sales Manager' ? 'bg-blue-50 text-blue-600 border border-blue-100' :
                          user.role === 'Sales Executive' ? 'bg-purple-50 text-purple-600 border border-purple-100' :
                          'bg-amber-50 text-amber-600 border border-amber-100'
                        }`}>
                          {user.role}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openUserModal(user)}
                        className="p-1.5 bg-gray-50 hover:bg-gray-100 rounded text-gray-500 hover:text-gray-900 transition-colors"
                        title="Edit User"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setDeleteConfirmUser(user)}
                        className="p-1.5 bg-rose-50 hover:bg-rose-100 rounded text-rose-500 hover:text-rose-700 transition-colors"
                        title="Delete User"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-gray-600 border-t border-gray-50 pt-3">
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-3.5 h-3.5 text-gray-400" />
                      <span className="font-mono">{user.mobile || '+91 99000 88776'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-3.5 h-3.5 text-gray-400" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    <div className="flex justify-between items-center text-[11px] pt-1 text-gray-500">
                      <span>Team: <strong className="text-gray-700 font-bold">{user.team || 'N/A'}</strong></span>
                      <span>Site: <strong className="text-gray-700 font-bold">{user.salesPoint || 'HQ'}</strong></span>
                    </div>
                    {user.reportingManager && (
                      <p className="text-[10px] text-gray-400 mt-1">Reports to: <strong>{user.reportingManager}</strong></p>
                    )}
                  </div>

                  {/* Active Toggle */}
                  <div className="border-t border-gray-50 pt-3 flex justify-between items-center text-xs">
                    <span className="text-gray-400 font-medium">Account Access status:</span>
                    <button
                      onClick={() => handleToggleUserStatus(user)}
                      className={`px-3 py-1 text-[11px] font-black rounded-lg border transition-all ${
                        user.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-gray-50 text-gray-400 border-gray-200'
                      }`}
                    >
                      {user.status === 'Active' ? '● ACTIVE' : '○ INACTIVE'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          TAB 2: ROLES & PERMISSIONS MATRIX
         ------------------------------------------------------------- */}
      {subTab === 'permissions' && (
        <div className="bg-white rounded-xl border border-gray-100 p-6 space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100">
            <div>
              <h3 className="font-black text-gray-900 text-sm">Roles & System Authorization Matrix</h3>
              <p className="text-xs text-gray-500 mt-0.5">Control feature scopes and action rights for default operational system profiles.</p>
            </div>
            
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-bold text-gray-500">Select Profile:</span>
              <select
                value={activeMatrixRole}
                onChange={(e) => setActiveMatrixRole(e.target.value as any)}
                className="px-3 py-1.5 text-xs bg-gray-50 focus:bg-white text-gray-800 font-black rounded-lg border border-gray-200 outline-hidden"
              >
                <option value="Admin">Admin</option>
                <option value="Sales Manager">Sales Manager</option>
                <option value="Sales Executive">Sales Executive</option>
                <option value="Telecaller">Telecaller</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto border border-gray-100 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-50 text-gray-600 font-bold border-b border-gray-100 uppercase text-[10px] tracking-wider">
                  <th className="p-4 w-1/3">System Module</th>
                  {COLUMNS_LIST.map((col) => (
                    <th key={col.id} className="p-4 text-center">{col.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {MODULES_LIST.map((mod) => {
                  const currentMods = rolePermissions[activeMatrixRole] || {};
                  const actions = currentMods[mod.id] || { view: false, add: false, edit: false, delete: false, export: false };

                  return (
                    <tr key={mod.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="p-4">
                        <p className="font-extrabold text-gray-900 text-xs">{mod.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono mt-0.5">Module ID: {mod.id}</p>
                      </td>
                      {COLUMNS_LIST.map((col) => {
                        const isChecked = !!(actions as any)[col.id];
                        const isDisabled = activeMatrixRole === 'Admin'; // Admin stays locked to all true

                        return (
                          <td key={col.id} className="p-4 text-center">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isDisabled}
                              onChange={() => handleTogglePermission(mod.id, col.id)}
                              className="w-4 h-4 text-cyan-600 border-gray-300 rounded focus:ring-cyan-500 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center pt-4 border-t border-gray-50">
            <div className="flex items-center gap-2 text-[11px] text-amber-600 font-semibold bg-amber-50/70 border border-amber-200 px-3 py-1.5 rounded-lg">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Modifying permissions changes access rules dynamically across client shells.</span>
            </div>
            
            <button
              onClick={handleSavePermissions}
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-lg transition-all shadow-md flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Save Permissions</span>
            </button>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          TAB 3: TEAMS
         ------------------------------------------------------------- */}
      {subTab === 'teams' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-gray-100 shadow-xs">
            <div>
              <h3 className="font-black text-gray-900 text-sm">Sales Teams</h3>
              <p className="text-[11px] text-gray-500 mt-0.5">Organize executives into distinct geographic or campaign sales teams.</p>
            </div>
            <button
              onClick={() => openTeamModal()}
              className="px-3.5 py-2 bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold rounded-lg flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Create Team</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teamsList.map((tm) => (
              <div key={tm.id} className="bg-white p-5 rounded-xl border border-gray-100 shadow-xs space-y-4 relative group">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-extrabold text-gray-900 text-sm">{tm.name}</h4>
                    <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider font-black">Manager: <strong className="text-cyan-700">{tm.manager}</strong></p>
                  </div>
                  <button
                    onClick={() => setDeleteConfirmTeam(tm.id)}
                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-500 rounded transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-gray-400 uppercase font-bold block">Allocated Members:</span>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {tm.members.map((m) => (
                      <span key={m} className="px-2.5 py-1 bg-gray-50 text-gray-700 font-bold rounded-lg text-xs border border-gray-200">
                        {m}
                      </span>
                    ))}
                    {tm.members.length === 0 && (
                      <span className="text-xs italic text-gray-400">No members assigned.</span>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          USER MODAL
         ------------------------------------------------------------- */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 w-full max-w-lg overflow-hidden flex flex-col">
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-black text-gray-900 text-sm">{editingUser ? 'Edit User Details' : 'Register New User'}</h3>
              <button onClick={() => setIsUserModalOpen(false)} className="text-gray-400 hover:text-gray-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-5 space-y-4 overflow-y-auto max-h-[70vh] text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 space-y-1">
                  <label className="font-bold text-gray-700">Full Name <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. Priyesh Vora"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Mobile Number <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. +91 98987 65432"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Email Address <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. priyesh@estatepro.in"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Security Profile Role <span className="text-red-500">*</span></label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as any)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800"
                  >
                    <option value="Admin">Admin</option>
                    <option value="Sales Manager">Sales Manager</option>
                    <option value="Sales Executive">Sales Executive</option>
                    <option value="Telecaller">Telecaller</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Allocated Team</label>
                  <input
                    type="text"
                    value={team}
                    onChange={(e) => setTeam(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. Team Alpha"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Reporting Manager</label>
                  <select
                    value={reportingManager}
                    onChange={(e) => setReportingManager(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  >
                    <option value="">No Manager Assigned</option>
                    {state.users
                      .filter((u) => u.role === 'Admin' || u.role === 'Sales Manager')
                      .map((u) => (
                        <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-gray-700">Sales Point (Site Location)</label>
                  <input
                    type="text"
                    value={salesPoint}
                    onChange={(e) => setSalesPoint(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                    placeholder="e.g. Whitefield Site"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-md"
                >
                  Save User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          TEAM CREATE MODAL
         ------------------------------------------------------------- */}
      {isTeamModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-black text-gray-900 text-sm">Create New Team</h3>
              <button onClick={() => setIsTeamModalOpen(false)} className="text-gray-400 hover:text-gray-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTeam} className="p-5 space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-gray-700">Team Name *</label>
                <input
                  type="text"
                  required
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                  placeholder="e.g. Team Gamma"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700">Team Manager *</label>
                <select
                  required
                  value={teamManager}
                  onChange={(e) => setTeamManager(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                >
                  <option value="">Select Manager</option>
                  {state.users
                    .filter((u) => u.role === 'Admin' || u.role === 'Sales Manager')
                    .map((u) => (
                      <option key={u.id} value={u.name}>{u.name}</option>
                    ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-gray-700">Assign Executive Members</label>
                <div className="border border-gray-200 rounded-lg p-2 max-h-40 overflow-y-auto space-y-1.5">
                  {state.users
                    .filter((u) => u.role === 'Sales Executive' || u.role === 'Telecaller')
                    .map((u) => {
                      const isChecked = selectedMembers.includes(u.name);
                      return (
                        <label key={u.id} className="flex items-center gap-2 font-bold text-gray-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => {
                              if (isChecked) {
                                setSelectedMembers(selectedMembers.filter((m) => m !== u.name));
                              } else {
                                setSelectedMembers([...selectedMembers, u.name]);
                              }
                            }}
                            className="text-cyan-600 rounded border-gray-300"
                          />
                          <span>{u.name} ({u.role})</span>
                        </label>
                      );
                    })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsTeamModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-600 font-bold rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-md"
                >
                  Create Team
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------
          DELETE CONFIRMATION MODALS (8.4 Polish checklist requirement)
         ------------------------------------------------------------- */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="p-2 bg-red-50 text-red-600 rounded-lg">
                <AlertTriangle className="w-6 h-6" />
              </span>
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm">Remove System User?</h3>
                <p className="text-xs text-gray-500 mt-1">Are you sure you want to delete user <strong>{deleteConfirmUser.name}</strong>? This action cannot be reversed.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="px-3.5 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg font-bold"
              >
                No, Keep User
              </button>
              <button
                onClick={handleDeleteUser}
                className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md animate-bounce"
              >
                Yes, Delete User
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteConfirmTeam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-xl shadow-2xl border border-gray-100 max-w-sm w-full p-5 space-y-4">
            <div className="flex items-start gap-3">
              <span className="p-2 bg-red-50 text-red-600 rounded-lg">
                <AlertTriangle className="w-6 h-6" />
              </span>
              <div>
                <h3 className="font-extrabold text-gray-900 text-sm">Disband Sales Team?</h3>
                <p className="text-xs text-gray-500 mt-1">Are you sure you want to disband this sales team? Existing members will remain as individual operators.</p>
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button
                onClick={() => setDeleteConfirmTeam(null)}
                className="px-3.5 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded-lg font-bold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteTeam(deleteConfirmTeam)}
                className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md"
              >
                Disband Team
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
