/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { useCRM } from '../context/CRMContext';
import { Project, Tower, Unit, CRMState } from '../types';
import { DataTable } from '../components/DataTable';
import { FormModal } from '../components/FormModal';
import { motion, AnimatePresence } from 'motion/react';
import {
  Building2,
  Layers,
  Home,
  Plus,
  Search,
  Filter,
  Sparkles,
  Upload,
  Download,
  RefreshCw,
  Sliders,
  Check,
  CheckCircle2,
  AlertCircle,
  Calendar,
  DollarSign,
  X,
  MapPin,
  Grid3X3,
  ChevronDown,
  Clock,
  Compass,
  ArrowRight,
  Info
} from 'lucide-react';

interface InventoryViewProps {
  subTab: 'projects' | 'towers' | 'units' | 'grid' | 'price-list';
  onViewChange: (viewId: string) => void;
  // State from parent to pre-select grid filters if redirected
  selectedProjectId?: string;
  selectedTowerId?: string;
}

export const InventoryView: React.FC<InventoryViewProps> = ({ subTab, onViewChange }) => {
  const { state, addRecord, updateRecord, deleteRecord, showToast } = useCRM();

  // --- VIEW TRANSITION STATED FILTERS ---
  const [gridProjId, setGridProjId] = useState<string>(state.projects[0]?.id || '');
  const [gridTowerId, setGridTowerId] = useState<string>('');

  // Sync tower filter on project change in Grid
  const gridTowers = useMemo(() => {
    return state.towers.filter(t => t.projectId === gridProjId);
  }, [state.towers, gridProjId]);

  // Handle setting default tower for project
  React.useEffect(() => {
    if (gridTowers.length > 0) {
      setGridTowerId(gridTowers[0].id);
    } else {
      setGridTowerId('');
    }
  }, [gridProjId, gridTowers]);

  // --- INVENTORY -> PROJECTS STATE ---
  const [isProjModalOpen, setIsProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<Project | null>(null);
  
  // Project Form Fields
  const [projName, setProjName] = useState('');
  const [projRera, setProjRera] = useState('');
  const [projDevName, setProjDevName] = useState('');
  const [projLocation, setProjLocation] = useState('');
  const [projAddress, setProjAddress] = useState('');
  const [projType, setProjType] = useState<'Residential' | 'Commercial' | 'Mixed' | 'Plotted'>('Residential');
  const [projAmenities, setProjAmenities] = useState<string[]>([]);
  const [projPossession, setProjPossession] = useState('');
  const [projStatus, setProjStatus] = useState<'Upcoming' | 'Under Construction' | 'Ready' | 'Sold Out'>('Under Construction');
  const [projDesc, setProjDesc] = useState('');
  const [projLandArea, setProjLandArea] = useState('');
  const [projNumTowers, setProjNumTowers] = useState(1);
  const [projMinPrice, setProjMinPrice] = useState('');

  // --- INVENTORY -> TOWERS STATE ---
  const [isTowerModalOpen, setIsTowerModalOpen] = useState(false);
  const [editingTower, setEditingTower] = useState<Tower | null>(null);
  const [towProjId, setTowProjId] = useState('');
  const [towName, setTowName] = useState('');
  const [towFloors, setTowFloors] = useState(10);
  const [towUnitsPerFloor, setTowUnitsPerFloor] = useState(4);
  const [towLifts, setTowLifts] = useState(2);
  const [towPossession, setTowPossession] = useState('');
  const [towStatus, setTowStatus] = useState<'Construction Started' | 'Slab Completed' | 'Finishing' | 'Ready'>('Slab Completed');

  // Naming pattern generation modal
  const [isGenUnitsModalOpen, setIsGenUnitsModalOpen] = useState(false);
  const [genTower, setGenTower] = useState<Tower | null>(null);
  const [genPrefix, setGenPrefix] = useState('A-');
  const [genBaseRate, setGenBaseRate] = useState(5500);
  const [genCarpetArea, setGenCarpetArea] = useState(1150);
  const [genUnitType, setGenUnitType] = useState('2BHK');
  const [genFacing, setGenFacing] = useState<'East' | 'West' | 'North' | 'South' | 'Garden' | 'Road'>('East');

  // --- INVENTORY -> UNITS STATE ---
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [unitProjId, setUnitProjId] = useState('');
  const [unitTowerId, setUnitTowerId] = useState('');
  const [unitNum, setUnitNum] = useState('');
  const [unitFloor, setUnitFloor] = useState(1);
  const [unitType, setUnitType] = useState('2BHK');
  const [unitCarpet, setUnitCarpet] = useState(1050);
  const [unitBuiltUp, setUnitBuiltUp] = useState(1250);
  const [unitFacing, setUnitFacing] = useState<'East' | 'West' | 'North' | 'South' | 'Garden' | 'Road'>('East');
  const [unitRate, setUnitRate] = useState(5500);
  const [unitFloorRise, setUnitFloorRise] = useState(50000);
  const [unitPlc, setUnitPlc] = useState(100000);
  const [unitParkingIncl, setUnitParkingIncl] = useState(false);
  const [unitParkingCharge, setUnitParkingCharge] = useState(300000);
  const [unitStatus, setUnitStatus] = useState<'Available' | 'Hold' | 'Blocked' | 'Booked' | 'Sold' | 'Not for Sale'>('Available');
  const [unitHoldExpiry, setUnitHoldExpiry] = useState('');
  const [unitHoldNotes, setUnitHoldNotes] = useState('');

  // Filter state for Units view
  const [uFilterProj, setUFilterProj] = useState('');
  const [uFilterTower, setUFilterTower] = useState('');
  const [uFilterStatus, setUFilterStatus] = useState('');
  const [uFilterType, setUFilterType] = useState('');

  // --- AVAILABILITY GRID POPUP STATE ---
  const [selectedGridUnit, setSelectedGridUnit] = useState<Unit | null>(null);
  const [isGridActionOpen, setIsGridActionOpen] = useState(false);
  const [holdHours, setHoldHours] = useState('24');
  const [holdReason, setHoldReason] = useState('');

  // --- PRICE LIST BULK STATE ---
  const [priceProjId, setPriceProjId] = useState<string>(state.projects[0]?.id || '');
  const [bulkTowerId, setBulkTowerId] = useState<string>('all');
  const [bulkMinFloor, setBulkMinFloor] = useState<number>(1);
  const [bulkMaxFloor, setBulkMaxFloor] = useState<number>(25);
  const [bulkUpdateType, setBulkUpdateType] = useState<'percent' | 'amount'>('percent');
  const [bulkUpdateValue, setBulkUpdateValue] = useState<number>(5);
  const [bulkFieldTarget, setBulkFieldTarget] = useState<'baseRate' | 'floorRiseCharge'>('baseRate');

  // --- HANDLERS FOR PROJECTS ---
  const handleOpenProjModal = (p: Project | null) => {
    if (p) {
      setEditingProj(p);
      setProjName(p.name);
      setProjRera(p.reraNumber || '');
      setProjDevName(p.developerName || '');
      setProjLocation(p.location);
      setProjAddress(p.address || '');
      setProjType(p.type);
      setProjAmenities(p.amenities || []);
      setProjPossession(p.possessionDate || '');
      setProjStatus(p.status);
      setProjDesc(p.description || '');
      setProjLandArea(p.totalLandArea || '');
      setProjNumTowers(p.totalTowers || 1);
      setProjMinPrice(p.minPrice);
    } else {
      setEditingProj(null);
      setProjName('');
      setProjRera('');
      setProjDevName('EstatePro Developers');
      setProjLocation(state.masters_location[0]?.name || '');
      setProjAddress('');
      setProjType('Residential');
      setProjAmenities([]);
      setProjPossession(new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0]); // 1 year from now
      setProjStatus('Under Construction');
      setProjDesc('');
      setProjLandArea('4.5 Acres');
      setProjNumTowers(3);
      setProjMinPrice('75L');
    }
    setIsProjModalOpen(true);
  };

  const handleSaveProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projName.trim()) {
      showToast('Project Name is required', 'error');
      return;
    }

    const payload: Omit<Project, 'id'> = {
      name: projName,
      reraNumber: projRera,
      developerName: projDevName,
      location: projLocation,
      address: projAddress,
      type: projType,
      amenities: projAmenities,
      possessionDate: projPossession,
      status: projStatus,
      description: projDesc,
      totalLandArea: projLandArea,
      totalTowers: Number(projNumTowers),
      totalUnits: editingProj ? editingProj.totalUnits : 0, // dynamic count
      minPrice: projMinPrice,
      coverImage: editingProj?.coverImage || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80',
      brochureUrl: editingProj?.brochureUrl || '#'
    };

    if (editingProj) {
      updateRecord('projects', editingProj.id, payload);
      showToast(`Successfully updated project: ${projName}`, 'success');
    } else {
      addRecord('projects', payload);
      showToast(`Successfully created project: ${projName}`, 'success');
    }
    setIsProjModalOpen(false);
  };

  // --- HANDLERS FOR TOWERS ---
  const handleOpenTowerModal = (t: Tower | null) => {
    if (t) {
      setEditingTower(t);
      setTowProjId(t.projectId);
      setTowName(t.name);
      setTowFloors(t.totalFloors);
      setTowUnitsPerFloor(t.unitsPerFloor || 4);
      setTowLifts(t.liftCount || 2);
      setTowPossession(t.possessionDate || '');
      setTowStatus(t.status);
    } else {
      setEditingTower(null);
      setTowProjId(state.projects[0]?.id || '');
      setTowName('');
      setTowFloors(12);
      setTowUnitsPerFloor(4);
      setTowLifts(2);
      setTowPossession(new Date(Date.now() + 365*24*60*60*1000).toISOString().split('T')[0]);
      setTowStatus('Construction Started');
    }
    setIsTowerModalOpen(true);
  };

  const handleSaveTower = (e: React.FormEvent) => {
    e.preventDefault();
    if (!towName.trim()) {
      showToast('Tower Name is required', 'error');
      return;
    }
    const associatedProj = state.projects.find(p => p.id === towProjId);
    if (!associatedProj) return;

    const payload: Omit<Tower, 'id'> = {
      projectId: towProjId,
      projectName: associatedProj.name,
      name: towName,
      totalFloors: Number(towFloors),
      unitsPerFloor: Number(towUnitsPerFloor),
      liftCount: Number(towLifts),
      possessionDate: towPossession,
      totalUnits: Number(towFloors) * Number(towUnitsPerFloor),
      status: towStatus
    };

    if (editingTower) {
      updateRecord('towers', editingTower.id, payload);
      showToast(`Successfully updated tower: ${towName}`, 'success');
    } else {
      addRecord('towers', payload);
      showToast(`Successfully created tower: ${towName}`, 'success');
    }
    setIsTowerModalOpen(false);
  };

  // --- AUTO UNIT GENERATOR FOR TOWERS ---
  const handleOpenGenUnitsModal = (t: Tower) => {
    setGenTower(t);
    setGenPrefix(t.name.split(' ')[1] ? `${t.name.split(' ')[1]}-` : 'T-');
    setIsGenUnitsModalOpen(true);
  };

  const handleGenerateUnitsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!genTower) return;

    const associatedProj = state.projects.find(p => p.id === genTower.projectId);
    if (!associatedProj) return;

    const floors = genTower.totalFloors;
    const unitsPerFloor = genTower.unitsPerFloor || 4;
    let unitsAddedCount = 0;

    // Check if any units already exist for this tower
    const existingUnits = state.units.filter(u => u.towerId === genTower.id);
    if (existingUnits.length > 0) {
      if (!confirm(`Tower already has ${existingUnits.length} registered units. Do you want to generate additional units? Naming conflicts may occur.`)) {
        return;
      }
    }

    // Generate Unit Records
    for (let f = 1; f <= floors; f++) {
      for (let u = 1; u <= unitsPerFloor; u++) {
        // Naming pattern e.g., Prefix + Floor*100 + UnitIndex (e.g. A-101, A-102...)
        const unitNumString = `${genPrefix}${f * 100 + u}`;
        
        const unitData: Unit = {
          id: `uni-gen-${Math.random().toString(36).substring(2, 9)}`,
          towerId: genTower.id,
          towerName: genTower.name,
          projectId: genTower.projectId,
          projectName: genTower.projectName,
          unitNumber: unitNumString,
          floor: f,
          type: genUnitType,
          carpetArea: Number(genCarpetArea),
          builtUpArea: Math.round(Number(genCarpetArea) * 1.22),
          facing: genFacing,
          baseRate: Number(genBaseRate),
          floorRiseCharge: (f - 1) * 15000, // standard floor rise per level
          plcCharge: genFacing === 'Garden' || genFacing === 'East' ? 75000 : 0, // premium facing PLC
          parkingIncluded: false,
          parkingCharge: 250000,
          superArea: Math.round(Number(genCarpetArea) * 1.25), // backward compatibility
          basePrice: Math.round(((Number(genCarpetArea) * Number(genBaseRate)) + ((f - 1) * 15000) + (genFacing === 'Garden' || genFacing === 'East' ? 75000 : 0)) / 100000), // In Lakhs
          status: 'Available'
        };

        // Dispatch ADD_RECORD dynamically
        addRecord('units', unitData);
        unitsAddedCount++;
      }
    }

    // Update totalUnits in tower
    updateRecord('towers', genTower.id, {
      totalUnits: existingUnits.length + unitsAddedCount
    });

    showToast(`Successfully auto-generated ${unitsAddedCount} unit records for ${genTower.name}!`, 'success');
    setIsGenUnitsModalOpen(false);
  };

  // --- HANDLERS FOR INDIVIDUAL UNITS ---
  const handleOpenUnitModal = (u: Unit | null) => {
    if (u) {
      setEditingUnit(u);
      setUnitProjId(u.projectId);
      setUnitTowerId(u.towerId);
      setUnitNum(u.unitNumber);
      setUnitFloor(u.floor);
      setUnitType(u.type);
      setUnitCarpet(u.carpetArea);
      setUnitBuiltUp(u.builtUpArea || Math.round(u.carpetArea * 1.22));
      setUnitFacing(u.facing || 'East');
      setUnitRate(u.baseRate);
      setUnitFloorRise(u.floorRiseCharge || 0);
      setUnitPlc(u.plcCharge || 0);
      setUnitParkingIncl(u.parkingIncluded || false);
      setUnitParkingCharge(u.parkingCharge || 250000);
      setUnitStatus(u.status);
      setUnitHoldExpiry(u.holdExpiry || '');
      setUnitHoldNotes(u.holdNotes || '');
    } else {
      setEditingUnit(null);
      setUnitProjId(state.projects[0]?.id || '');
      setUnitTowerId(state.towers[0]?.id || '');
      setUnitNum('');
      setUnitFloor(1);
      setUnitType(state.masters_unitType[0]?.name || '2BHK');
      setUnitCarpet(1050);
      setUnitBuiltUp(1250);
      setUnitFacing('East');
      setUnitRate(5500);
      setUnitFloorRise(25000);
      setUnitPlc(50000);
      setUnitParkingIncl(false);
      setUnitParkingCharge(250000);
      setUnitStatus('Available');
      setUnitHoldExpiry('');
      setUnitHoldNotes('');
    }
    setIsUnitModalOpen(true);
  };

  const handleSaveUnit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!unitNum.trim()) {
      showToast('Unit Number is required', 'error');
      return;
    }
    const assocProj = state.projects.find(p => p.id === unitProjId);
    const assocTower = state.towers.find(t => t.id === unitTowerId);
    if (!assocProj || !assocTower) {
      showToast('Project and Tower selection is required', 'error');
      return;
    }

    // Computed Base Price in Lakhs
    const totalCostINR = (Number(unitRate) * Number(unitCarpet)) + Number(unitFloorRise) + Number(unitPlc) + (unitParkingIncl ? 0 : Number(unitParkingCharge));
    const priceLakhs = Number((totalCostINR / 100000).toFixed(2));

    const payload: Omit<Unit, 'id'> = {
      projectId: unitProjId,
      projectName: assocProj.name,
      towerId: unitTowerId,
      towerName: assocTower.name,
      unitNumber: unitNum,
      floor: Number(unitFloor),
      type: unitType,
      carpetArea: Number(unitCarpet),
      builtUpArea: Number(unitBuiltUp),
      facing: unitFacing,
      baseRate: Number(unitRate),
      floorRiseCharge: Number(unitFloorRise),
      plcCharge: Number(unitPlc),
      parkingIncluded: unitParkingIncl,
      parkingCharge: Number(unitParkingCharge),
      superArea: Number(unitBuiltUp), // backward compatibility fallback
      basePrice: priceLakhs,
      status: unitStatus,
      holdExpiry: unitStatus === 'Hold' ? unitHoldExpiry : undefined,
      holdNotes: unitStatus === 'Hold' ? unitHoldNotes : undefined
    };

    if (editingUnit) {
      updateRecord('units', editingUnit.id, payload);
      showToast(`Successfully updated flat: ${unitNum}`, 'success');
    } else {
      addRecord('units', payload);
      showToast(`Successfully created flat: ${unitNum}`, 'success');
    }
    setIsUnitModalOpen(false);
  };

  // --- GRID INTERACTIVE TRANSITION ACTIONS ---
  const handleGridCellClick = (unit: Unit) => {
    setSelectedGridUnit(unit);
    setHoldHours('24');
    setHoldReason('');
    setIsGridActionOpen(true);
  };

  const handleSetHold = () => {
    if (!selectedGridUnit) return;
    const hours = Number(holdHours);
    if (isNaN(hours) || hours <= 0) {
      showToast('Please enter a valid hours count', 'error');
      return;
    }
    
    const expiryDate = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    updateRecord('units', selectedGridUnit.id, {
      status: 'Hold',
      holdExpiry: expiryDate,
      holdNotes: holdReason || 'Held by agent'
    });
    
    showToast(`Unit ${selectedGridUnit.unitNumber} set on Hold for ${hours} hours.`, 'warning');
    setIsGridActionOpen(false);
  };

  const handleSetBlock = () => {
    if (!selectedGridUnit) return;
    updateRecord('units', selectedGridUnit.id, {
      status: 'Blocked',
      holdExpiry: undefined,
      holdNotes: 'Blocked by Admin / Management'
    });
    showToast(`Unit ${selectedGridUnit.unitNumber} has been Blocked.`, 'error');
    setIsGridActionOpen(false);
  };

  const handleSetBookNow = () => {
    if (!selectedGridUnit) return;
    updateRecord('units', selectedGridUnit.id, {
      status: 'Booked',
      holdExpiry: undefined,
      holdNotes: undefined
    });
    showToast(`Unit ${selectedGridUnit.unitNumber} has been booked. Redirecting to bookings list.`, 'success');
    setIsGridActionOpen(false);
    onViewChange('bookings/all');
  };

  // --- BULK PRICE UPDATES ---
  const handleBulkPriceUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const activeProject = state.projects.find(p => p.id === priceProjId);
    if (!activeProject) return;

    // Filter units matching project, tower, and floor range
    const filteredUnits = state.units.filter(u => {
      if (u.projectId !== priceProjId) return false;
      if (bulkTowerId !== 'all' && u.towerId !== bulkTowerId) return false;
      if (u.floor < bulkMinFloor || u.floor > bulkMaxFloor) return false;
      // Do not update already sold units
      if (u.status === 'Sold' || u.status === 'Booked') return false;
      return true;
    });

    if (filteredUnits.length === 0) {
      showToast('No active units matched the specified bulk update parameters.', 'warning');
      return;
    }

    if (!confirm(`Apply bulk pricing update? This will modify the pricing structure of ${filteredUnits.length} units in ${activeProject.name}.`)) {
      return;
    }

    let updatedCount = 0;
    filteredUnits.forEach(u => {
      let currentVal = u[bulkFieldTarget] || 0;
      let nextVal = currentVal;

      if (bulkUpdateType === 'percent') {
        nextVal = Math.round(currentVal * (1 + bulkUpdateValue / 100));
      } else {
        nextVal = currentVal + bulkUpdateValue;
      }

      // Compute new flat price
      const updatedUnitObj = {
        ...u,
        [bulkFieldTarget]: nextVal
      };

      const finalCostINR = (Number(updatedUnitObj.baseRate) * Number(updatedUnitObj.carpetArea)) + 
                           Number(updatedUnitObj.floorRiseCharge || 0) + 
                           Number(updatedUnitObj.plcCharge || 0) + 
                           (updatedUnitObj.parkingIncluded ? 0 : Number(updatedUnitObj.parkingCharge || 250000));
      const finalPriceLakhs = Number((finalCostINR / 100000).toFixed(2));

      updateRecord('units', u.id, {
        [bulkFieldTarget]: nextVal,
        basePrice: finalPriceLakhs
      });
      updatedCount++;
    });

    showToast(`Bulk update successful! Upgraded ${updatedCount} units pricing.`, 'success');
  };


  // ==========================================
  // RENDER CONTROLLER FOR EACH INVENTORY SUB-TAB
  // ==========================================

  // Live count helper for a project
  const getProjectAvailabilitySummary = (projId: string) => {
    const projectUnits = state.units.filter(u => u.projectId === projId);
    const total = projectUnits.length;
    const available = projectUnits.filter(u => u.status === 'Available').length;
    
    // Default fallback if no units generated yet
    if (total === 0) {
      return { available: 142, total: 320, text: "142 / 320 available" };
    }
    return { available, total, text: `${available} / ${total} available` };
  };

  return (
    <div className="space-y-6">
      
      {/* 4.1 PROJECTS PANEL */}
      {subTab === 'projects' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
            <div>
              <h3 className="text-base font-black text-gray-900 uppercase tracking-tight">Active Real Estate Projects</h3>
              <p className="text-xs text-gray-500 mt-1">Manage luxury housing development, Plotted locations and Commercial estates.</p>
            </div>
            <button
              onClick={() => handleOpenProjModal(null)}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Project</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {state.projects.map((proj) => {
              const summary = getProjectAvailabilitySummary(proj.id);
              const pct = summary.total > 0 ? (summary.available / summary.total) * 100 : 44;
              
              const statusColors = {
                'Upcoming': 'bg-blue-50 text-blue-600 border border-blue-100',
                'Under Construction': 'bg-amber-50 text-amber-600 border border-amber-100',
                'Ready': 'bg-emerald-50 text-emerald-600 border border-emerald-100',
                'Sold Out': 'bg-gray-100 text-gray-500 border border-gray-200'
              };

              return (
                <div key={proj.id} className="bg-white rounded-2xl border border-gray-150 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between">
                  {/* Image banner & Status */}
                  <div className="relative h-44 bg-gray-100">
                    <img 
                      src={proj.coverImage || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80'} 
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover" 
                      alt={proj.name} 
                    />
                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${statusColors[proj.status] || 'bg-cyan-50 text-cyan-600'}`}>
                        {proj.status}
                      </span>
                    </div>
                    {proj.reraNumber && (
                      <div className="absolute bottom-3 left-3 bg-slate-900/75 backdrop-blur-xs text-white px-2 py-0.5 rounded text-[9px] font-mono font-bold tracking-wide">
                        RERA: {proj.reraNumber}
                      </div>
                    )}
                  </div>

                  {/* Body Details */}
                  <div className="p-5 space-y-4 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="text-[10px] text-cyan-600 font-extrabold font-mono tracking-wider uppercase">{proj.type}</p>
                          <h4 className="font-black text-gray-900 text-base mt-0.5">{proj.name}</h4>
                        </div>
                        <span className="text-sm font-black font-mono text-[#1e3a5f]">₹{proj.minPrice}+</span>
                      </div>
                      
                      <div className="flex items-center gap-1.5 text-xs text-gray-500 mt-2">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                        <span className="truncate">{proj.location}</span>
                      </div>

                      {proj.description && (
                        <p className="text-xs text-gray-400 mt-3 line-clamp-2 leading-relaxed">
                          {proj.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-3 pt-2">
                      {/* Availability status bar */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-[11px] font-bold text-gray-500">
                          <span>Unit Availability</span>
                          <span className="font-mono text-gray-800">{summary.text}</span>
                        </div>
                        <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${pct < 20 ? 'bg-red-500' : pct < 50 ? 'bg-amber-500' : 'bg-emerald-500'}`} 
                            style={{ width: `${pct}%` }} 
                          />
                        </div>
                      </div>

                      {/* Info footer row */}
                      <div className="grid grid-cols-2 gap-2 text-[10px] text-gray-500 font-bold border-t border-gray-100/60 pt-3">
                        <div>DEV: <span className="text-gray-900 font-extrabold">{proj.developerName || 'EstatePro Ltd'}</span></div>
                        <div className="text-right">TOWERS: <span className="text-gray-900 font-extrabold">{proj.totalTowers} Units</span></div>
                      </div>
                    </div>
                  </div>

                  {/* Actions Bar */}
                  <div className="bg-gray-50 px-5 py-3 border-t border-gray-150 flex justify-between gap-2">
                    <a 
                      href={proj.brochureUrl || '#'} 
                      className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 rounded text-[10px] font-bold flex items-center gap-1 transition-all"
                      title="Download PDF Brochure"
                    >
                      <Download className="w-3 h-3 text-gray-400" />
                      <span>Brochure</span>
                    </a>
                    
                    <div className="flex gap-1.5">
                      <button 
                        onClick={() => handleOpenProjModal(proj)} 
                        className="px-3 py-1.5 bg-white hover:bg-cyan-50 text-cyan-600 border border-cyan-100 rounded text-[10px] font-black uppercase transition-all"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => { if (confirm(`Are you sure you want to permanently delete project: ${proj.name}?`)) deleteRecord('projects', proj.id); }} 
                        className="p-1.5 hover:bg-red-50 text-red-600 rounded border border-transparent hover:border-red-100 transition-all"
                        title="Delete project"
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* PROJECT MODAL */}
          <FormModal
            isOpen={isProjModalOpen}
            onClose={() => setIsProjModalOpen(false)}
            title={editingProj ? `Edit Project: ${editingProj.name}` : 'Register New Real Estate Project'}
            onSave={handleSaveProject}
            saveLabel={editingProj ? 'Save Changes' : 'Create Project'}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1 md:col-span-2">
                <label className="font-extrabold text-gray-600 uppercase">Project Name <span className="text-red-500">*</span></label>
                <input required type="text" value={projName} onChange={(e) => setProjName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" placeholder="e.g. Royal Orchids Garden" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">RERA ID / License No</label>
                <input type="text" value={projRera} onChange={(e) => setProjRera(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" placeholder="e.g. PRM/KA/RERA/1251" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Developer Entity Name</label>
                <input type="text" value={projDevName} onChange={(e) => setProjDevName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Location Area (Master) <span className="text-red-500">*</span></label>
                <select value={projLocation} onChange={(e) => setProjLocation(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500">
                  {state.masters_location.map((loc) => (
                    <option key={loc.id} value={loc.name}>{loc.name} ({loc.city})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Project Category</label>
                <select value={projType} onChange={(e) => setProjType(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500">
                  <option value="Residential">Residential Housing</option>
                  <option value="Commercial">Commercial/Retail Complex</option>
                  <option value="Mixed">Mixed Development</option>
                  <option value="Plotted">Plotted Land Development</option>
                </select>
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-extrabold text-gray-600 uppercase">Site Physical Address</label>
                <input type="text" value={projAddress} onChange={(e) => setProjAddress(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" placeholder="e.g. Near Metro, Whitefield Main Road" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Possession Target Date</label>
                <input type="date" value={projPossession} onChange={(e) => setProjPossession(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Development Stage</label>
                <select value={projStatus} onChange={(e) => setProjStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500">
                  <option value="Upcoming">Upcoming / Pre-Launch</option>
                  <option value="Under Construction">Under Construction</option>
                  <option value="Ready">Ready / Handover Commenced</option>
                  <option value="Sold Out">Sold Out</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Total Site Land Area</label>
                <input type="text" value={projLandArea} onChange={(e) => setProjLandArea(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. 5.5 Acres" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Number of Towers / Blocks</label>
                <input type="number" value={projNumTowers} onChange={(e) => setProjNumTowers(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-extrabold text-gray-600 uppercase">Project Description Details</label>
                <textarea rows={3} value={projDesc} onChange={(e) => setProjDesc(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500" placeholder="Describe clubhouse features, landscape metrics..." />
              </div>
              <div className="space-y-1 md:col-span-2">
                <label className="font-extrabold text-gray-600 uppercase mb-1 block">Project Amenities (Multi-Select)</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-gray-50 p-3 rounded-lg border border-gray-200 max-h-36 overflow-y-auto">
                  {state.masters_amenities.map((am) => {
                    const checked = projAmenities.includes(am.id);
                    return (
                      <label key={am.id} className="flex items-center gap-1.5 cursor-pointer font-bold text-gray-700">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) {
                              setProjAmenities(projAmenities.filter(id => id !== am.id));
                            } else {
                              setProjAmenities([...projAmenities, am.id]);
                            }
                          }}
                          className="rounded text-cyan-600 focus:ring-cyan-500"
                        />
                        <span className="truncate text-[11px]">{am.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          </FormModal>
        </div>
      )}

      {/* 4.2 TOWERS & WINGS PANEL */}
      {subTab === 'towers' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
            <div>
              <h3 className="text-base font-black text-gray-900 uppercase tracking-tight">Towers / Wings Directory</h3>
              <p className="text-xs text-gray-500 mt-1">Manage individual architectural towers within a residential or commercial project.</p>
            </div>
            <button
              onClick={() => handleOpenTowerModal(null)}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Tower</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-150 shadow-xs overflow-hidden p-4">
            <DataTable<Tower>
              data={state.towers}
              columns={[
                {
                  key: 'name',
                  label: 'Tower/Wing',
                  render: (row) => (
                    <div className="flex items-center gap-2">
                      <Layers className="w-8 h-8 text-cyan-600 bg-cyan-50 p-1.5 rounded-xl border border-cyan-100" />
                      <div>
                        <p className="font-black text-gray-900 text-xs">{row.name}</p>
                        <p className="text-[10px] text-gray-400 font-mono font-bold">POSSESSION: {row.possessionDate || 'Q4 2027'}</p>
                      </div>
                    </div>
                  )
                },
                { key: 'projectName', label: 'Associated Project', sortable: true },
                { key: 'totalFloors', label: 'Total Floors', sortable: true },
                { key: 'unitsPerFloor', label: 'Units per Floor', render: (row) => <span>{row.unitsPerFloor || 4} units</span> },
                { key: 'liftCount', label: 'Lifts count', render: (row) => <span>{row.liftCount || 2} Elevators</span> },
                {
                  key: 'totalUnits',
                  label: 'Total Flats',
                  render: (row) => {
                    const generatedCount = state.units.filter(u => u.towerId === row.id).length;
                    return (
                      <div className="space-y-1">
                        <span className="font-bold text-gray-950 text-xs">{generatedCount} generated</span>
                        <p className="text-[9px] text-gray-400 font-bold">{row.totalFloors * (row.unitsPerFloor || 4)} capacity</p>
                      </div>
                    );
                  }
                },
                {
                  key: 'status',
                  label: 'Construction State',
                  render: (row) => (
                    <span className="px-2 py-0.5 text-[9px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200 rounded-full">
                      {row.status}
                    </span>
                  )
                },
                {
                  key: 'generator',
                  label: 'Mass Operations',
                  sortable: false,
                  render: (row) => {
                    const isGenerated = state.units.some(u => u.towerId === row.id);
                    return (
                      <button
                        onClick={() => handleOpenGenUnitsModal(row)}
                        className={`px-3 py-1.5 rounded text-[10px] font-black uppercase tracking-wide transition-all border ${
                          isGenerated 
                            ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white border-transparent'
                        }`}
                      >
                        {isGenerated ? 'Re-Gen Units' : 'Generate Units'}
                      </button>
                    );
                  }
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (row) => (
                    <div className="flex gap-1">
                      <button onClick={() => handleOpenTowerModal(row)} className="px-2 py-1 text-cyan-600 hover:bg-cyan-50 rounded font-bold text-[10px] uppercase">Edit</button>
                      <button onClick={() => { if (confirm(`Purge tower ${row.name}?`)) deleteRecord('towers', row.id); }} className="px-2 py-1 text-red-600 hover:bg-red-50 rounded font-bold text-[10px] uppercase">Del</button>
                    </div>
                  )
                }
              ]}
              searchPlaceholder="Search towers/wings..."
              searchKeys={['name', 'projectName']}
            />
          </div>

          {/* ADD/EDIT TOWER MODAL */}
          <FormModal
            isOpen={isTowerModalOpen}
            onClose={() => setIsTowerModalOpen(false)}
            title={editingTower ? `Modify Tower: ${editingTower.name}` : 'Register New Tower / Wing Block'}
            onSave={handleSaveTower}
          >
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="col-span-2 space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Target Project</label>
                <select value={towProjId} onChange={(e) => setTowProjId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm focus:outline-none focus:ring-1 focus:ring-cyan-500">
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Tower / Wing Name <span className="text-red-500">*</span></label>
                <input required type="text" value={towName} onChange={(e) => setTowName(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Tower Alpha" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Construction Target Date</label>
                <input type="date" value={towPossession} onChange={(e) => setTowPossession(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Total Floors <span className="text-red-500">*</span></label>
                <input required type="number" min={1} value={towFloors} onChange={(e) => setTowFloors(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Units per Floor <span className="text-red-500">*</span></label>
                <input required type="number" min={1} value={towUnitsPerFloor} onChange={(e) => setTowUnitsPerFloor(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Lifts / Elevator Count</label>
                <input type="number" value={towLifts} onChange={(e) => setTowLifts(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Construction Stage Status</label>
                <select value={towStatus} onChange={(e) => setTowStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  <option value="Construction Started">Construction Started</option>
                  <option value="Slab Completed">Slab Completed</option>
                  <option value="Finishing">Finishing / Fit-outs</option>
                  <option value="Ready">Ready to Occupy</option>
                </select>
              </div>
            </div>
          </FormModal>

          {/* UNIT AUTO-GENERATION PARAMETERS MODAL */}
          <FormModal
            isOpen={isGenUnitsModalOpen}
            onClose={() => setIsGenUnitsModalOpen(false)}
            title={`Mass-Generate Units: ${genTower?.name}`}
            onSave={handleGenerateUnitsSubmit}
            saveLabel="Generate Unit State Records"
          >
            {genTower && (
              <div className="space-y-4 text-xs">
                <div className="bg-cyan-50 text-cyan-800 p-3.5 rounded-xl border border-cyan-100 flex gap-2">
                  <Sparkles className="w-5 h-5 text-cyan-600 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-black text-xs uppercase tracking-wider">Unit Auto-Creation Utility</h5>
                    <p className="text-[10px] text-cyan-700/90 leading-relaxed mt-0.5">
                      This will automatically generate <strong>{genTower.totalFloors * (genTower.unitsPerFloor || 4)} units</strong> records in local database for <strong>{genTower.name}</strong> of <strong>{genTower.projectName}</strong>. 
                      Unit numbering will adopt Floor-based numbering like: <strong>{genPrefix}101, {genPrefix}102... up to {genPrefix}{genTower.totalFloors}0{genTower.unitsPerFloor}</strong>.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Flat Prefix (e.g. A-)</label>
                    <input type="text" value={genPrefix} onChange={(e) => setGenPrefix(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Unit Config Type (Master)</label>
                    <select value={genUnitType} onChange={(e) => setGenUnitType(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                      {state.masters_unitType.map((ut) => (
                        <option key={ut.id} value={ut.name}>{ut.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Average Carpet Area (sqft)</label>
                    <input type="number" value={genCarpetArea} onChange={(e) => setGenCarpetArea(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Base Price Rate (₹/sqft)</label>
                    <input type="number" value={genBaseRate} onChange={(e) => setGenBaseRate(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
                  </div>
                  <div className="space-y-1 col-span-2">
                    <label className="font-extrabold text-gray-600 uppercase">Default Flat Facing View</label>
                    <select value={genFacing} onChange={(e) => setGenFacing(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                      <option value="East">East (Vastu Compliant)</option>
                      <option value="West">West</option>
                      <option value="North">North</option>
                      <option value="South">South</option>
                      <option value="Garden">Garden Facing View (Premium)</option>
                      <option value="Road">Road Facing</option>
                    </select>
                  </div>
                </div>
              </div>
            )}
          </FormModal>
        </div>
      )}

      {/* 4.3 INDIVIDUAL UNITS PANEL */}
      {subTab === 'units' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
            <div>
              <h3 className="text-base font-black text-gray-900 uppercase tracking-tight">Units & Flats Database</h3>
              <p className="text-xs text-gray-500 mt-1">Access the physical flat records, floor numbers, facing profiles, base rates, and booking status.</p>
            </div>
            <button
              onClick={() => handleOpenUnitModal(null)}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg text-xs transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Register Single Unit</span>
            </button>
          </div>

          {/* Dropdown Filters row */}
          <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-xs font-black text-gray-900 tracking-tight">
              <Filter className="w-4 h-4 text-cyan-500" />
              <span>Filter Property Inventory</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Project</label>
                <select value={uFilterProj} onChange={(e) => { setUFilterProj(e.target.value); setUFilterTower(''); }} className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                  <option value="">All Projects</option>
                  {state.projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Tower / Wing</label>
                <select value={uFilterTower} onChange={(e) => setUFilterTower(e.target.value)} className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                  <option value="">All Towers</option>
                  {state.towers.filter(t => !uFilterProj || t.projectId === uFilterProj).map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.projectName})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Config</label>
                <select value={uFilterType} onChange={(e) => setUFilterType(e.target.value)} className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                  <option value="">All Types</option>
                  {state.masters_unitType.map(ut => (
                    <option key={ut.id} value={ut.name}>{ut.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase">Availability Status</label>
                <select value={uFilterStatus} onChange={(e) => setUFilterStatus(e.target.value)} className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg">
                  <option value="">All Statuses</option>
                  {['Available', 'Hold', 'Blocked', 'Booked', 'Sold', 'Not for Sale'].map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-150 shadow-xs p-4">
            <DataTable<Unit>
              data={state.units.filter((u) => {
                if (uFilterProj && u.projectId !== uFilterProj) return false;
                if (uFilterTower && u.towerId !== uFilterTower) return false;
                if (uFilterType && u.type !== uFilterType) return false;
                if (uFilterStatus && u.status !== uFilterStatus) return false;
                return true;
              })}
              columns={[
                {
                  key: 'unitNumber',
                  label: 'Flat / Unit No',
                  sortable: true,
                  render: (row) => (
                    <div className="flex items-center gap-2">
                      <Home className="w-8 h-8 text-cyan-600 bg-cyan-50 p-2 rounded-lg border border-cyan-100 shrink-0" />
                      <div>
                        <p className="font-extrabold text-gray-900 text-xs">{row.unitNumber}</p>
                        <p className="text-[10px] text-gray-400 font-bold">Floor {row.floor}</p>
                      </div>
                    </div>
                  )
                },
                { key: 'projectName', label: 'Project Location', sortable: true },
                { key: 'towerName', label: 'Tower/Wing', sortable: true },
                { key: 'type', label: 'Unit Config', sortable: true },
                {
                  key: 'area',
                  label: 'Carpet Area',
                  render: (row) => <span className="font-semibold text-gray-800">{row.carpetArea} sqft</span>
                },
                {
                  key: 'facing',
                  label: 'Facing Spec',
                  render: (row) => (
                    <div className="flex items-center gap-1 font-mono font-bold text-[10px] text-gray-500">
                      <Compass className="w-3.5 h-3.5 text-cyan-500" />
                      <span>{row.facing || 'East'}</span>
                    </div>
                  )
                },
                {
                  key: 'basePrice',
                  label: 'Computed Valuation',
                  sortable: true,
                  render: (row) => <span className="font-extrabold text-[#1e3a5f] text-xs">₹{row.basePrice} L</span>
                },
                {
                  key: 'status',
                  label: 'Availability Status',
                  sortable: true,
                  render: (row) => {
                    const statusStyles = {
                      'Available': 'bg-emerald-50 text-emerald-600 border border-emerald-200',
                      'Hold': 'bg-amber-50 text-amber-600 border border-amber-200',
                      'Blocked': 'bg-orange-50 text-orange-600 border border-orange-200',
                      'Booked': 'bg-rose-50 text-rose-600 border border-rose-200',
                      'Sold': 'bg-slate-100 text-slate-500 border border-slate-200',
                      'Not for Sale': 'bg-purple-50 text-purple-600 border border-purple-200'
                    };

                    return (
                      <div className="space-y-1 text-center">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${statusStyles[row.status] || 'bg-gray-100 text-gray-600'}`}>
                          {row.status}
                        </span>
                        {row.status === 'Hold' && row.holdExpiry && (
                          <p className="text-[8px] text-amber-600 font-mono font-bold">
                            Exp: {new Date(row.holdExpiry).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    );
                  }
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (row) => (
                    <div className="flex gap-1">
                      <button onClick={() => handleOpenUnitModal(row)} className="px-2 py-1 text-cyan-600 hover:bg-cyan-50 rounded font-bold text-[10px] uppercase">Edit</button>
                      <button onClick={() => { if (confirm(`Remove Flat ${row.unitNumber}?`)) deleteRecord('units', row.id); }} className="px-2 py-1 text-red-600 hover:bg-red-50 rounded font-bold text-[10px] uppercase">Del</button>
                    </div>
                  )
                }
              ]}
              searchPlaceholder="Quick search flat numbers..."
              searchKeys={['unitNumber', 'projectName', 'towerName']}
            />
          </div>

          {/* INDIVIDUAL UNIT ADD/EDIT MODAL */}
          <FormModal
            isOpen={isUnitModalOpen}
            onClose={() => setIsUnitModalOpen(false)}
            title={editingUnit ? `Modify Flat No: ${editingUnit.unitNumber}` : 'Register Single Real Estate Flat'}
            onSave={handleSaveUnit}
          >
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Project</label>
                <select value={unitProjId} onChange={(e) => setUnitProjId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  {state.projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Tower / Block</label>
                <select value={unitTowerId} onChange={(e) => setUnitTowerId(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  {state.towers.filter(t => t.projectId === unitProjId).map((t) => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Unit Number <span className="text-red-500">*</span></label>
                <input required type="text" value={unitNum} onChange={(e) => setUnitNum(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. A-102" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Floor Number</label>
                <input type="number" value={unitFloor} onChange={(e) => setUnitFloor(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Configuration Type (Master)</label>
                <select value={unitType} onChange={(e) => setUnitType(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  {state.masters_unitType.map((ut) => (
                    <option key={ut.id} value={ut.name}>{ut.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Flat Facing View</label>
                <select value={unitFacing} onChange={(e) => setUnitFacing(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  <option value="East">East</option>
                  <option value="West">West</option>
                  <option value="North">North</option>
                  <option value="South">South</option>
                  <option value="Garden">Garden Facing</option>
                  <option value="Road">Road Facing</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Carpet Area (sqft)</label>
                <input type="number" value={unitCarpet} onChange={(e) => setUnitCarpet(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Built-up Area (sqft)</label>
                <input type="number" value={unitBuiltUp} onChange={(e) => setUnitBuiltUp(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Base Price Rate (₹ per sqft)</label>
                <input type="number" value={unitRate} onChange={(e) => setUnitRate(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Floor Rise Surcharge (₹)</label>
                <input type="number" value={unitFloorRise} onChange={(e) => setUnitFloorRise(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">PLC Surcharge (₹)</label>
                <input type="number" value={unitPlc} onChange={(e) => setUnitPlc(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
              </div>
              <div className="space-y-1">
                <label className="font-extrabold text-gray-600 uppercase">Car Parking Cost (₹)</label>
                <input type="number" value={unitParkingCharge} onChange={(e) => setUnitParkingCharge(Number(e.target.value))} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" disabled={unitParkingIncl} />
              </div>
              <div className="col-span-2 flex items-center gap-2 py-1.5 bg-gray-50 px-3 rounded-lg border border-gray-200 mt-1">
                <input type="checkbox" id="p_incl" checked={unitParkingIncl} onChange={(e) => setUnitParkingIncl(e.target.checked)} className="rounded text-cyan-600 focus:ring-cyan-500" />
                <label htmlFor="p_incl" className="font-bold text-gray-700 cursor-pointer">Parking space is bundled / included in base rate</label>
              </div>
              <div className="space-y-1 col-span-2">
                <label className="font-extrabold text-gray-600 uppercase">Active Status</label>
                <select value={unitStatus} onChange={(e) => setUnitStatus(e.target.value as any)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm">
                  <option value="Available">Available (Green)</option>
                  <option value="Hold">On Hold (Yellow)</option>
                  <option value="Blocked">Blocked (Orange)</option>
                  <option value="Booked">Booked (Red)</option>
                  <option value="Sold">Sold Out (Gray)</option>
                  <option value="Not for Sale">Not for Sale (Purple)</option>
                </select>
              </div>
              {unitStatus === 'Hold' && (
                <div className="col-span-2 grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Hold Expiration Target</label>
                    <input type="datetime-local" value={unitHoldExpiry} onChange={(e) => setUnitHoldExpiry(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" />
                  </div>
                  <div className="space-y-1">
                    <label className="font-extrabold text-gray-600 uppercase">Hold Agent / Client Remarks</label>
                    <input type="text" value={unitHoldNotes} onChange={(e) => setUnitHoldNotes(e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded text-sm" placeholder="e.g. Mr Saxena visiting sunday" />
                  </div>
                </div>
              )}
            </div>
          </FormModal>
        </div>
      )}

      {/* 4.4 SIGNATURE AVAILABILITY GRID */}
      {subTab === 'grid' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* Filtering control bar */}
          <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
              <div className="space-y-1 shrink-0 w-full sm:w-56">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Select Project</label>
                <select
                  value={gridProjId}
                  onChange={(e) => setGridProjId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-xs focus:bg-white"
                >
                  {state.projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1 shrink-0 w-full sm:w-56">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Select Tower / Wing</label>
                <select
                  value={gridTowerId}
                  onChange={(e) => setGridTowerId(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl font-bold text-xs focus:bg-white"
                >
                  <option value="">-- Choose Wing --</option>
                  {gridTowers.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.totalFloors} Floors)</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] text-gray-400 font-extrabold font-mono uppercase tracking-wider">ACTIVE INVENTORY GRID</p>
              <h3 className="font-black text-slate-900 text-sm mt-0.5">
                {state.projects.find(p => p.id === gridProjId)?.name || 'Select Project'} &rarr; {state.towers.find(t => t.id === gridTowerId)?.name || 'Select Wing'}
              </h3>
            </div>
          </div>

          {gridTowerId ? (
            (() => {
              const wingUnits = state.units.filter(u => u.towerId === gridTowerId);
              
              // Status counts live calculations
              const availCount = wingUnits.filter(u => u.status === 'Available').length;
              const holdCountLive = wingUnits.filter(u => u.status === 'Hold').length;
              const blockCount = wingUnits.filter(u => u.status === 'Blocked').length;
              const bookCount = wingUnits.filter(u => u.status === 'Booked').length;
              const soldCount = wingUnits.filter(u => u.status === 'Sold').length;
              const nfsCount = wingUnits.filter(u => u.status === 'Not for Sale').length;

              // Extract unique floor indices and sort descending (highest floor first)
              const floorsList = (Array.from(new Set(wingUnits.map(u => u.floor))) as number[]).sort((a: number, b: number) => b - a);

              return (
                <div className="space-y-6">
                  {/* Status Legend & Counts */}
                  <div className="bg-white p-5 rounded-2xl border border-gray-150 shadow-xs">
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider mb-3">Availability Status Legend & Live Metrics</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      <div className="flex items-center gap-2.5 p-2 bg-emerald-50 border border-emerald-100/60 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-emerald-500 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Available</p>
                          <p className="font-mono text-base font-black text-emerald-700">{availCount}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 bg-amber-50 border border-amber-100/60 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-amber-400 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">On Hold</p>
                          <p className="font-mono text-base font-black text-amber-700">{holdCountLive}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 bg-orange-50 border border-orange-100/60 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-orange-500 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Blocked</p>
                          <p className="font-mono text-base font-black text-orange-700">{blockCount}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 bg-rose-50 border border-rose-100/60 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-rose-500 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Booked</p>
                          <p className="font-mono text-base font-black text-rose-700">{bookCount}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 bg-gray-50 border border-gray-150 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-gray-400 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Sold Out</p>
                          <p className="font-mono text-base font-black text-gray-600">{soldCount}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 p-2 bg-purple-50 border border-purple-100/60 rounded-xl">
                        <span className="w-3.5 h-3.5 rounded-md bg-purple-500 shrink-0" />
                        <div>
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider">Not For Sale</p>
                          <p className="font-mono text-base font-black text-purple-700">{nfsCount}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Cinema seat style floor grid */}
                  <div className="bg-white p-6 rounded-2xl border border-gray-150 shadow-xs overflow-hidden">
                    {floorsList.length === 0 ? (
                      <div className="text-center p-12 space-y-3">
                        <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
                        <h4 className="font-bold text-gray-800">No generated units found in this wing</h4>
                        <p className="text-xs text-gray-500">Go to the <strong>Towers / Wings</strong> tab and click <strong>Generate Units</strong> for this tower to initialize records.</p>
                        <button
                          onClick={() => onViewChange('inventory/towers')}
                          className="mt-2 px-4 py-2 bg-cyan-600 text-white rounded-lg text-xs font-bold hover:bg-cyan-700"
                        >
                          Go to Towers
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3 max-w-full overflow-x-auto pb-4">
                        {floorsList.map((floorNum) => {
                          // Get units for this floor
                          const floorUnits = wingUnits
                            .filter(u => u.floor === floorNum)
                            .sort((a, b) => a.unitNumber.localeCompare(b.unitNumber));

                          return (
                            <div key={floorNum} className="flex items-center gap-4 min-w-[750px] border-b border-gray-50 pb-2.5 last:border-0 last:pb-0">
                              {/* Floor column header */}
                              <div className="w-20 font-mono text-xs font-black text-slate-400 uppercase select-none shrink-0 flex items-center gap-1 bg-slate-50 py-1.5 px-2.5 rounded-lg border border-slate-100">
                                <Layers className="w-3.5 h-3.5" />
                                <span>FL {floorNum}</span>
                              </div>

                              {/* Grid Units row */}
                              <div className="flex-1 flex gap-3">
                                {floorUnits.map((u) => {
                                  const cellColors = {
                                    'Available': 'bg-emerald-500 text-white hover:bg-emerald-600 border border-emerald-600',
                                    'Hold': 'bg-amber-400 text-slate-900 hover:bg-amber-500 border border-amber-500 animate-pulse',
                                    'Blocked': 'bg-orange-500 text-white hover:bg-orange-600 border border-orange-600',
                                    'Booked': 'bg-rose-500 text-white hover:bg-rose-600 border border-rose-600',
                                    'Sold': 'bg-gray-400 text-white hover:bg-gray-500 border border-gray-500',
                                    'Not for Sale': 'bg-purple-600 text-white hover:bg-purple-700 border border-purple-700'
                                  };

                                  return (
                                    <button
                                      key={u.id}
                                      onClick={() => handleGridCellClick(u)}
                                      className={`w-24 py-3 rounded-xl flex flex-col justify-center items-center gap-0.5 shadow-3xs cursor-pointer select-none transition-all active:scale-95 ${cellColors[u.status] || 'bg-gray-200 text-gray-700'}`}
                                      title={`Flat ${u.unitNumber} | ${u.type} | ₹${u.basePrice}L`}
                                    >
                                      <span className="text-[11px] font-black tracking-wide font-mono">{u.unitNumber}</span>
                                      <span className="text-[8px] font-bold opacity-80 uppercase tracking-wider">{u.type}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="bg-white p-12 rounded-2xl border border-gray-150 text-center text-xs space-y-2">
              <Building2 className="w-10 h-10 text-cyan-500 mx-auto bg-cyan-50 p-2 rounded-full" />
              <h4 className="font-extrabold text-slate-800">Select Project and Wing/Tower</h4>
              <p className="text-gray-400 max-w-xs mx-auto">Please use the dropdown selectors at the top to load a specific physical tower availability layout.</p>
            </div>
          )}

          {/* GRID CELL POP-OVER DETAILED MODAL */}
          <AnimatePresence>
            {isGridActionOpen && selectedGridUnit && (
              <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsGridActionOpen(false)}
                  className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="relative bg-white rounded-3xl shadow-2xl border border-gray-150 p-6 max-w-md w-full z-50 space-y-5 text-xs"
                >
                  <div className="flex justify-between items-start border-b border-gray-100 pb-3">
                    <div>
                      <p className="text-[9px] text-cyan-600 font-extrabold font-mono uppercase tracking-wider">{selectedGridUnit.projectName}</p>
                      <h3 className="text-base font-black text-slate-950 mt-0.5">Flat {selectedGridUnit.unitNumber} &rarr; {selectedGridUnit.towerName}</h3>
                    </div>
                    <button
                      onClick={() => setIsGridActionOpen(false)}
                      className="p-1.5 text-gray-400 hover:bg-gray-50 rounded-lg"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Fact sheet details */}
                  <div className="grid grid-cols-2 gap-3 bg-gray-50 p-3.5 rounded-2xl border border-gray-150 text-gray-600 font-bold">
                    <div>Floor level: <span className="text-gray-900 font-black font-mono">L{selectedGridUnit.floor}</span></div>
                    <div>Facing view: <span className="text-gray-900 font-black">{selectedGridUnit.facing || 'East'}</span></div>
                    <div>Configuration: <span className="text-gray-900 font-black">{selectedGridUnit.type}</span></div>
                    <div>Carpet Area: <span className="text-gray-900 font-black font-mono">{selectedGridUnit.carpetArea} sqft</span></div>
                    <div className="col-span-2 text-sm border-t border-gray-200/60 pt-2 flex justify-between items-center text-slate-900 font-black">
                      <span>Agreement Price (Est):</span>
                      <span className="text-cyan-600 font-black font-mono text-base">₹{selectedGridUnit.basePrice} Lakhs</span>
                    </div>
                  </div>

                  {/* Live status panel */}
                  {selectedGridUnit.status === 'Hold' && (
                    <div className="p-3 bg-amber-50 text-amber-800 rounded-xl border border-amber-200/50 flex gap-2">
                      <Clock className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5 animate-spin" />
                      <div>
                        <p className="font-extrabold uppercase text-[9px] tracking-wide">ACTIVE RESERVATION HOLD</p>
                        <p className="text-[10px] text-amber-700/90 leading-relaxed mt-0.5 font-semibold">
                          Expiry: {selectedGridUnit.holdExpiry ? new Date(selectedGridUnit.holdExpiry).toLocaleString() : 'N/A'} <br/>
                          Note: {selectedGridUnit.holdNotes || 'Held by marketing desk.'}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Operational Action workflow panel */}
                  <div className="space-y-4 pt-1">
                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-wider">Execute Desk Actions</p>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handleSetBlock}
                        className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-black uppercase rounded-xl tracking-wider text-[10px] transition-colors"
                      >
                        Block Unit
                      </button>
                      <button
                        onClick={handleSetBookNow}
                        className="px-3 py-2 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase rounded-xl tracking-wider text-[10px] transition-colors"
                      >
                        Book Now
                      </button>
                    </div>

                    <div className="border-t border-gray-100 pt-3 flex flex-col gap-3">
                      {/* Hold fields */}
                      <div className="flex gap-2 items-center">
                        <div className="w-20 shrink-0">
                          <select
                            value={holdHours}
                            onChange={(e) => setHoldHours(e.target.value)}
                            className="w-full px-2 py-1.5 bg-gray-50 border border-gray-200 rounded font-bold text-[11px]"
                          >
                            <option value="2">2 Hours</option>
                            <option value="12">12 Hours</option>
                            <option value="24">24 Hours</option>
                            <option value="48">48 Hours</option>
                          </select>
                        </div>
                        <input
                          type="text"
                          value={holdReason}
                          onChange={(e) => setHoldReason(e.target.value)}
                          className="flex-1 px-3 py-1.5 bg-gray-50 border border-gray-200 rounded text-[11px]"
                          placeholder="Hold note (e.g. spouse reviewing)"
                        />
                        <button
                          onClick={handleSetHold}
                          className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-black uppercase rounded text-[10px] shrink-0"
                        >
                          Hold Unit
                        </button>
                      </div>

                      {/* REDIRECT TO QUOTATION BUILDER */}
                      <button
                        onClick={() => {
                          setIsGridActionOpen(false);
                          // Route to wizard
                          onViewChange(`bookings/cost-sheet?preUnit=${selectedGridUnit.id}`);
                        }}
                        className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-700 text-white font-black uppercase rounded-xl text-[10px] tracking-wider transition-colors flex items-center justify-center gap-1 shadow-sm"
                      >
                        <span>Create Quotation / Cost Sheet</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* 4.5 PRICE LIST PANEL & BULK ADJUSTMENTS */}
      {subTab === 'price-list' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          
          {/* BULK PRICING UPDATE WIDGET PANEL */}
          <div className="bg-[#1e3a5f] text-white p-5 rounded-2xl border border-blue-950/20 shadow-md">
            <h4 className="text-sm font-black uppercase tracking-wider flex items-center gap-2 text-cyan-300">
              <Sliders className="w-4 h-4" />
              <span>Bulk Property Price Indexer Tool</span>
            </h4>
            <p className="text-[11px] text-blue-200 mt-1">Adjust base rates per square foot or floor rise charges across specific tower/floor scopes instantly.</p>

            <form onSubmit={handleBulkPriceUpdate} className="grid grid-cols-2 md:grid-cols-6 gap-3 pt-4 text-xs">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-cyan-200 uppercase tracking-wider">Select Project</label>
                <select
                  value={priceProjId}
                  onChange={(e) => { setPriceProjId(e.target.value); setBulkTowerId('all'); }}
                  className="w-full px-2.5 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded-lg text-white font-bold"
                >
                  {state.projects.map(p => (
                    <option key={p.id} value={p.id} className="text-slate-900 font-bold">{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-cyan-200 uppercase tracking-wider">Select Tower Scope</label>
                <select
                  value={bulkTowerId}
                  onChange={(e) => setBulkTowerId(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded-lg text-white font-bold"
                >
                  <option value="all" className="text-slate-900 font-bold">All Towers</option>
                  {state.towers.filter(t => t.projectId === priceProjId).map(t => (
                    <option key={t.id} value={t.id} className="text-slate-900 font-bold">{t.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-cyan-200 uppercase tracking-wider">Floors (Min to Max)</label>
                <div className="flex gap-1.5 items-center">
                  <input
                    type="number"
                    min={1}
                    value={bulkMinFloor}
                    onChange={(e) => setBulkMinFloor(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded text-center"
                  />
                  <span className="text-blue-300">to</span>
                  <input
                    type="number"
                    min={1}
                    value={bulkMaxFloor}
                    onChange={(e) => setBulkMaxFloor(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded text-center"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-cyan-200 uppercase tracking-wider">Target Variable</label>
                <select
                  value={bulkFieldTarget}
                  onChange={(e) => setBulkFieldTarget(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded-lg text-white"
                >
                  <option value="baseRate" className="text-slate-900">Base Rate (₹/sqft)</option>
                  <option value="floorRiseCharge" className="text-slate-900">Floor Rise (₹ flat)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-cyan-200 uppercase tracking-wider">Markup Value</label>
                <div className="flex gap-1">
                  <select
                    value={bulkUpdateType}
                    onChange={(e) => setBulkUpdateType(e.target.value as any)}
                    className="px-1 bg-blue-950/40 border border-blue-900/60 rounded font-bold"
                  >
                    <option value="percent" className="text-slate-900">%</option>
                    <option value="amount" className="text-slate-900">₹ Flat</option>
                  </select>
                  <input
                    type="number"
                    value={bulkUpdateValue}
                    onChange={(e) => setBulkUpdateValue(Number(e.target.value))}
                    className="w-full px-2 py-1.5 bg-blue-950/40 border border-blue-900/60 rounded font-bold text-center"
                  />
                </div>
              </div>
              <div className="space-y-1 pt-4">
                <button
                  type="submit"
                  className="w-full py-1.5 bg-cyan-400 hover:bg-cyan-500 text-[#1e3a5f] font-black uppercase tracking-wider rounded-lg text-[10px] transition-colors"
                >
                  Apply Markups
                </button>
              </div>
            </form>
          </div>

          {/* TABLE OF COMPUTED PRICE LIST */}
          <div className="bg-white rounded-2xl border border-gray-150 shadow-xs p-5 space-y-4">
            <div className="flex justify-between items-center pb-2">
              <h3 className="font-black text-gray-900 text-sm">Computed All-Inclusive Flat Valuation Table</h3>
              <p className="text-[10px] text-gray-400 font-mono font-bold">VALUATION FORMULA: (Base Rate × Carpet Area) + Floor Rise + PLC + Parking</p>
            </div>

            <DataTable<Unit>
              data={state.units.filter(u => u.projectId === priceProjId)}
              columns={[
                { key: 'unitNumber', label: 'Unit Flat', sortable: true },
                { key: 'towerName', label: 'Tower Wing', sortable: true },
                { key: 'floor', label: 'Floor Level', sortable: true },
                { key: 'type', label: 'Config' },
                { key: 'carpetArea', label: 'Carpet Area (sqft)' },
                {
                  key: 'baseRate',
                  label: 'Base Rate',
                  render: (row) => <span className="font-mono text-gray-600 font-bold">₹{row.baseRate}/sqft</span>
                },
                {
                  key: 'floorRiseCharge',
                  label: 'Floor Rise',
                  render: (row) => <span className="font-mono text-gray-500">₹{(row.floorRiseCharge || 0).toLocaleString()}</span>
                },
                {
                  key: 'plcCharge',
                  label: 'PLC Premium',
                  render: (row) => <span className="font-mono text-gray-500">₹{(row.plcCharge || 0).toLocaleString()}</span>
                },
                {
                  key: 'parkingCharge',
                  label: 'Parking Cost',
                  render: (row) => <span className="font-mono text-gray-500">{row.parkingIncluded ? 'Included' : `₹${(row.parkingCharge || 0).toLocaleString()}`}</span>
                },
                {
                  key: 'basePrice',
                  label: 'All-In Valuation Price',
                  sortable: true,
                  render: (row) => (
                    <span className="text-cyan-700 font-black font-mono">
                      ₹{row.basePrice} Lakhs
                    </span>
                  )
                }
              ]}
              searchPlaceholder="Filter by flat no or tower..."
              searchKeys={['unitNumber', 'towerName']}
            />
          </div>
        </div>
      )}

    </div>
  );
};
