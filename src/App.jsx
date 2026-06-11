import { useEffect, useState } from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Layout } from './features/shell/Layout';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { SchedulePage } from './features/schedule/SchedulePage';
import { InvoicesPage } from './features/invoices/InvoicesPage';
import { InvoiceDetailPage } from './features/invoices/InvoiceDetailPage';
import { ClientsPage } from './features/clients/ClientsPage';
import { ClientProfilePage } from './features/clients/ClientProfilePage';
import { ServicesPage } from './features/services/ServicesPage';
import { TemplatesPage } from './features/templates/TemplatesPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { TimelinePage } from './features/timeline/TimelinePage';
import { OnboardingWizard } from './features/onboarding/OnboardingWizard';
import { Skeleton } from './components/ui';
import { hydrateAllStores, useCompanyStore } from './store';
import { useTheme } from './hooks/useTheme';

function AppShell() {
  useTheme();
  const onboarded = useCompanyStore((s) => s.onboarded);

  return (
    <>
      {!onboarded && <OnboardingWizard />}
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/clients/:id" element={<ClientProfilePage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/templates" element={<TemplatesPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/timeline" element={<TimelinePage />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    hydrateAllStores().then(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-8">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <HashRouter>
      <AppShell />
    </HashRouter>
  );
}
