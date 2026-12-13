import { useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AuthPage } from './components/AuthPage';
import { Navbar, type AppTab } from './components/Navbar';
import { EventsDashboard } from './components/EventsDashboard';
import { MyBookingsPage } from './components/MyBookingsPage';
import { AdminConsole } from './components/AdminConsole';

function MainShell() {
  const { user, loading, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<AppTab>('events');

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-sm font-medium text-slate-500">Loading EventHub...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const effectiveTab: AppTab = activeTab === 'admin' && user.role !== 'admin' ? 'events' : activeTab;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar
        user={user}
        activeTab={effectiveTab}
        onSelectTab={setActiveTab}
        onLogout={() => {
          logout();
          setActiveTab('events');
        }}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {effectiveTab === 'events' && <EventsDashboard />}
        {effectiveTab === 'bookings' && <MyBookingsPage />}
        {effectiveTab === 'admin' && user.role === 'admin' && <AdminConsole />}
      </main>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <MainShell />
    </AuthProvider>
  );
}

export default App;
