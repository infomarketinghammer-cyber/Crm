/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Search, Download, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';

interface Column<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchPlaceholder?: string;
  searchKeys?: (keyof T)[];
  onAddNew?: () => void;
  addNewLabel?: string;
  exportFileName?: string;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchPlaceholder = 'Search records...',
  searchKeys = [],
  onAddNew,
  addNewLabel = 'Add New',
  exportFileName = 'crm_data_export',
}: DataTableProps<T>) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Filter Data
  const filteredData = useMemo(() => {
    if (!searchTerm || searchKeys.length === 0) return data;
    const term = searchTerm.toLowerCase();
    return data.filter((row) =>
      searchKeys.some((key) => {
        const val = row[key];
        if (val === undefined || val === null) return false;
        return String(val).toLowerCase().includes(term);
      })
    );
  }, [data, searchTerm, searchKeys]);

  // Sort Data
  const sortedData = useMemo(() => {
    if (!sortKey) return filteredData;

    const sorted = [...filteredData].sort((a, b) => {
      let aVal = a[sortKey];
      let bVal = b[sortKey];

      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [filteredData, sortKey, sortOrder]);

  // Paginate Data
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1;
  const paginatedData = useMemo(() => {
    const startIdx = (currentPage - 1) * pageSize;
    return sortedData.slice(startIdx, startIdx + pageSize);
  }, [sortedData, currentPage, pageSize]);

  // Adjust page if data size changes and current page is out of bounds
  React.useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortOrder('asc');
    }
    setCurrentPage(1);
  };

  const handleExportCSV = () => {
    if (filteredData.length === 0) return;

    // Build header row
    const headers = columns.map((col) => `"${col.label.replace(/"/g, '""')}"`).join(',');

    // Build data rows
    const rows = filteredData.map((row) =>
      columns
        .map((col) => {
          const rawVal = row[col.key];
          const valString = rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
          return `"${valString.replace(/"/g, '""')}"`;
        })
        .join(',')
    );

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${exportFileName}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col h-full">
      {/* Table controls bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between p-4 gap-3 bg-gray-50/50 border-b border-gray-100">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </span>
          <input
            type="text"
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-colors"
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <button
            onClick={handleExportCSV}
            disabled={filteredData.length === 0}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 active:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-xs"
            title="Export filtered records to CSV"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          {onAddNew && (
            <button
              onClick={onAddNew}
              className="flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-cyan-600 hover:bg-cyan-700 active:bg-cyan-800 rounded-lg transition-colors shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>{addNewLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Grid container */}
      <div className="overflow-x-auto flex-1 min-h-[250px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider border-b border-gray-100">
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                  className={`px-6 py-3.5 select-none ${col.sortable !== false ? 'cursor-pointer hover:bg-gray-100/80 transition-colors' : ''}`}
                >
                  <div className="flex items-center gap-1">
                    <span>{col.label}</span>
                    {col.sortable !== false && sortKey === col.key && (
                      sortOrder === 'asc' ? <ChevronUp className="h-3 w-3 text-cyan-600" /> : <ChevronDown className="h-3 w-3 text-cyan-600" />
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-sm text-gray-700 bg-white">
            {paginatedData.length > 0 ? (
              paginatedData.map((row, rowIdx) => (
                <tr key={row.id || rowIdx} className="hover:bg-gray-50/70 transition-colors">
                  {columns.map((col) => {
                    let cellContent: React.ReactNode = '-';
                    if (col.render) {
                      cellContent = col.render(row);
                    } else if (row[col.key] !== undefined && row[col.key] !== null) {
                      const val = row[col.key];
                      if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) {
                        const parts = val.split('-');
                        cellContent = <span className="font-mono text-xs">{`${parts[2]}-${parts[1]}-${parts[0]}`}</span>;
                      } else if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) {
                        const datePart = val.split('T')[0];
                        const parts = datePart.split('-');
                        cellContent = <span className="font-mono text-xs">{`${parts[2]}-${parts[1]}-${parts[0]}`}</span>;
                      } else {
                        cellContent = String(val);
                      }
                    }
                    return (
                      <td key={col.key} className="px-6 py-3.5 whitespace-nowrap">
                        {cellContent}
                      </td>
                    );
                  })}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={columns.length} className="px-6 py-16 text-center">
                  <div className="max-w-md mx-auto flex flex-col items-center justify-center space-y-4">
                    <div className="w-16 h-16 bg-cyan-50 text-[#06b6d4] rounded-full flex items-center justify-center shadow-inner">
                      <Search className="w-8 h-8" />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-extrabold text-sm text-gray-900 uppercase tracking-tight">No Matching Records Found</h4>
                      <p className="text-xs text-gray-400 max-w-xs mx-auto leading-relaxed">
                        We couldn't locate any records. Try clearing your filters or create a brand new entry below to get started.
                      </p>
                    </div>
                    {onAddNew && (
                      <button
                        onClick={onAddNew}
                        className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-cyan-600 hover:bg-cyan-700 rounded-lg shadow-md transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{addNewLabel}</span>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      <div className="flex flex-col sm:flex-row items-center justify-between p-4 gap-4 bg-gray-50/30 border-t border-gray-100">
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <span>Show</span>
          <select
            className="px-2 py-1 bg-white border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-cyan-500"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={10}>10</option>
            <option value={25}>25</option>
            <option value={50}>50</option>
          </select>
          <span>records per page</span>
          <span className="mx-2">|</span>
          <span>
            Showing {filteredData.length > 0 ? (currentPage - 1) * pageSize + 1 : 0} to{' '}
            {Math.min(currentPage * pageSize, filteredData.length)} of {filteredData.length} records
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-1.5 bg-white border border-gray-200 rounded-md hover:bg-gray-50 active:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4 text-gray-600" />
          </button>

          {Array.from({ length: totalPages }).map((_, idx) => {
            const pageNum = idx + 1;
            // Show first page, last page, current page, and pages around current page
            if (
              pageNum === 1 ||
              pageNum === totalPages ||
              Math.abs(pageNum - currentPage) <= 1
            ) {
              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
                    currentPage === pageNum
                      ? 'bg-cyan-600 text-white font-semibold'
                      : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </button>
              );
            }
            if (pageNum === 2 || pageNum === totalPages - 1) {
              return (
                <span key={pageNum} className="text-gray-400 px-1 select-none">
                  ...
                </span>
              );
            }
            return null;
          })}

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-1.5 bg-white border border-gray-200 rounded-md hover:bg-gray-50 active:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-4 w-4 text-gray-600" />
          </button>
        </div>
      </div>
    </div>
  );
}
