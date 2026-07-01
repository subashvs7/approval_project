import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import Navbar from '../components/layout/Navbar';
import Breadcrumb from '../components/layout/Breadcrumb';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="aps-shell">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="aps-main">
        <Navbar onToggleSidebar={() => setSidebarOpen((o) => !o)} />

        <div className="aps-content">
          <Breadcrumb />
          <main className="aps-page">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
