/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { CRMProvider, useCRM } from './context/CRMContext';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';
import { EnquiryView } from './views/EnquiryView';
import { OtherViews } from './views/OtherViews';
import { ToastContainer } from './components/Toast';

const AppContent: React.FC = () => {
  const { state } = useCRM();
  
  // Navigation State
  const [activeView, setActiveView] = useState('dashboard/graphical');
  
  // Sidebar states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Router loading skeleton state
  const [isViewLoading, setIsViewLoading] = useState(false);

  React.useEffect(() => {
    setIsViewLoading(true);
    const timer = setTimeout(() => {
      setIsViewLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [activeView]);

  // Unauthenticated shell
  if (!state.currentUser) {
    return (
      <>
        <LoginView />
        <ToastContainer />
      </>
    );
  }

  // Active view router mapping
  const renderActiveView = () => {
    if (isViewLoading) {
      return (
        <div className="space-y-6 animate-pulse">
          {/* Header skeleton */}
          <div className="flex justify-between items-center bg-white p-5 rounded-xl border border-gray-150 shadow-xs">
            <div className="space-y-2.5 w-1/3">
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
              <div className="h-3 bg-gray-150 rounded w-1/2"></div>
            </div>
            <div className="h-8 bg-gray-200 rounded w-24"></div>
          </div>

          {/* KPI grid skeletons */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white p-5 rounded-xl border border-gray-150 h-24 space-y-3 shadow-xs">
                <div className="h-3 bg-gray-200 rounded w-1/3"></div>
                <div className="h-5 bg-gray-200 rounded w-2/3"></div>
              </div>
            ))}
          </div>

          {/* Table list skeleton */}
          <div className="bg-white rounded-xl border border-gray-150 p-6 space-y-4 shadow-xs">
            <div className="h-3.5 bg-gray-200 rounded w-1/4"></div>
            <div className="space-y-3 pt-4">
              <div className="h-3 bg-gray-100 rounded"></div>
              <div className="h-3 bg-gray-100 rounded"></div>
              <div className="h-3 bg-gray-100 rounded"></div>
              <div className="h-3 bg-gray-100 rounded"></div>
              <div className="h-3 bg-gray-100 rounded"></div>
            </div>
          </div>
        </div>
      );
    }

    if (activeView.startsWith('dashboard/')) {
      const sub = activeView.split('/')[1] as 'graphical' | 'static' | 'control-panel';
      return <DashboardView subTab={sub} onViewChange={setActiveView} />;
    }

    if (activeView.startsWith('enquiry/')) {
      const pathPart = activeView.split('/')[1];
      const sub = pathPart.includes('?') ? pathPart.split('?')[0] : pathPart;
      return <EnquiryView subTab={sub} viewId={activeView} onViewChange={setActiveView} />;
    }

    return <OtherViews viewId={activeView} onViewChange={setActiveView} />;
  };

  return (
    <div className="flex h-screen w-full bg-[#f4f6f9] overflow-hidden antialiased">
      {/* Left Navigation Sidebar */}
      <Sidebar
        activeView={activeView}
        onViewChange={setActiveView}
        isCollapsed={isSidebarCollapsed}
        setIsCollapsed={setIsSidebarCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        setIsMobileOpen={setIsMobileSidebarOpen}
      />

      {/* Right Content Panel Area */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header Controls */}
        <Header
          onMenuToggle={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          onViewChange={setActiveView}
        />

        {/* Scrollable central view port */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto w-full">
            {renderActiveView()}
          </div>
        </main>
      </div>

      {/* Global Toast notifications */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <CRMProvider>
      <AppContent />
    </CRMProvider>
  );
}
