const YaumiyyahApp = lazy(() => import('./yaumiyyah/YaumiyyahApp'));
import {campus,campusName} from './lib/ekosistem';
import {BottomNavigation} from './components/layout/BottomNavigation';
import {isIntegrated} from './lib/ekosistem';
import {EkosistemGate} from './components/EkosistemGate';
import React, { useState, useEffect, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopNavigation } from './components/layout/TopNavigation';
const DashboardView = lazy(() => import('./components/views/DashboardView').then(m => ({default:m.DashboardView})));
const RekapPelanggaranView = lazy(() => import('./components/views/RekapPelanggaranView').then(m => ({default:m.RekapPelanggaranView})));
const DataSantriView = lazy(() => import('./components/views/DataSantriView').then(m => ({default:m.DataSantriView})));
const DataPelanggaranView = lazy(() => import('./components/views/DataPelanggaranView').then(m => ({default:m.DataPelanggaranView})));
const CatatPelanggaranView = lazy(() => import('./components/views/CatatPelanggaranView').then(m => ({default:m.CatatPelanggaranView})));
const DataPembinaanView = lazy(() => import('./components/views/DataPembinaanView').then(m => ({default:m.DataPembinaanView})));
const RiwayatPembinaanView = lazy(() => import('./components/views/RiwayatPembinaanView').then(m => ({default:m.RiwayatPembinaanView})));
const LaporanPembinaanView = lazy(() => import('./components/views/LaporanPembinaanView').then(m => ({default:m.LaporanPembinaanView})));
const AkunView = lazy(() => import('./components/views/AkunView').then(m => ({default:m.AkunView})));
const ManajemenUserView = lazy(() => import('./components/views/ManajemenUserView').then(m => ({default:m.ManajemenUserView})));
const InputMutabaahView = lazy(() => import('./components/views/InputMutabaahView').then(m => ({default:m.InputMutabaahView})));
const LoginView = lazy(() => import('./components/views/LoginView').then(m => ({default:m.LoginView})));
import { DetailSantriModal } from './components/common/DetailSantriModal';
import { ToastContainer } from './components/common/Toast';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { canRoleAccessRoute, getDefaultRouteForRole } from './lib/auth';

const DatabaseSettingsModal = lazy(() =>
  import('./components/common/DatabaseSettingsModal').then((module) => ({ default: module.DatabaseSettingsModal }))
);

const AppContent: React.FC = () => {
  const { currentRoute, isAuthenticated, user, isDatabaseModalOpen, closeDatabaseModal, refreshData } = useApp();
  const { setAppAuthenticated } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const officialTitle = `SIMKA.ID ${campus} - Sistem Monitoring Karakter & Akhlak Santri ${campusName}`;
    if (document.title !== officialTitle) {
      document.title = officialTitle;
    }
  }, [currentRoute, isAuthenticated]);

  useEffect(() => {
    setAppAuthenticated(Boolean(isAuthenticated && user));
  }, [isAuthenticated, user, setAppAuthenticated]);

  // If not logged in, show the simple username/password Login screen
  if (!isAuthenticated || !user) {
    return <Suspense fallback={<p role="status">Memuat halaman masuk…</p>}><LoginView /></Suspense>;
  }

  const renderActiveView = () => {
    // Route guard check: if user cannot access currentRoute, redirect to allowed default
    const isAllowed = canRoleAccessRoute(user.role, currentRoute);
    const activeRoute = isAllowed ? currentRoute : getDefaultRouteForRole(user.role);

    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView />;
      case 'rekap-pelanggaran':
        return <RekapPelanggaranView />;
      case 'data-santri':
        return <DataSantriView />;
      case 'data-pelanggaran':
      case 'kamus-pelanggaran':
        return <DataPelanggaranView />;
      case 'catat-pelanggaran':
        return <CatatPelanggaranView />;
      case 'input-mutabaah':
        return <InputMutabaahView />;
      case 'data-pembinaan':
        return <DataPembinaanView />;
      case 'riwayat-pembinaan':
        return <RiwayatPembinaanView />;
      case 'laporan-pembinaan':
        return <LaporanPembinaanView />;
      case 'manajemen-user':
        return isIntegrated ? <CentralAccount /> : <ManajemenUserView />;
      case 'akun':
        return isIntegrated ? <CentralAccount /> : <AkunView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="nuris-simka min-h-screen bg-[#F7F9FC] dark:bg-[#07101F] text-[#0F172A] dark:text-[#F8FAFC] flex flex-col lg:flex-row antialiased transition-colors duration-200">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-w-0 min-h-screen">
        {/* Top Navigation Bar */}
        <TopNavigation onOpenSidebar={() => setSidebarOpen(true)} />

        {/* Dynamic Page Content */}
        <main className="nuris-content flex-1 p-4 sm:p-6 lg:p-8 max-w-[1180px] w-full mx-auto">
          <ErrorBoundary fallbackTitle="Terjadi Kendala Memuat Halaman">
            <Suspense fallback={<p role="status">Memuat halaman…</p>}>{renderActiveView()}</Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <BottomNavigation onOpenMenu={() => setSidebarOpen(true)} />
      {/* Modals & Notification Containers */}
      <DetailSantriModal />
      {isDatabaseModalOpen && (
        <ErrorBoundary fallbackTitle="Terjadi Kendala Memuat Pengaturan Database">
          <Suspense fallback={<p role="status">Memuat pengaturan database…</p>}>
            <DatabaseSettingsModal
              isOpen={isDatabaseModalOpen}
              onClose={closeDatabaseModal}
              onConfigUpdated={refreshData}
            />
          </Suspense>
        </ErrorBoundary>
      )}
      <ToastContainer />
    </div>
  );
};

function CentralAccount(){return <section className="p-6 rounded-2xl bg-white dark:bg-slate-900"><h1 className="text-xl font-bold">Akun Kepesantrenan</h1><p className="my-4">Username, password, dan data santri mengikuti Mutabaah Tahfidz. Hubungi pimpinan untuk perubahan akun.</p><a href="/#mutabaah" target="_top" className="text-emerald-700 underline">Buka Mutabaah</a></section>;}

function SimkaApp() {
  return (
    <ThemeProvider>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ThemeProvider>
  );
}

export default function App(){if(location.pathname.startsWith('/yaumiyyah'))return <Suspense fallback={<p role="status">Memuat Yaumiyyah…</p>}><YaumiyyahApp/></Suspense>;return isIntegrated?<EkosistemGate><SimkaApp/></EkosistemGate>:<SimkaApp/>;}
