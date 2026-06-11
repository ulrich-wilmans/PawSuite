import { loadKey } from './persist';
import { useCompanyStore } from './useCompanyStore';
import { useClientStore } from './useClientStore';
import { useServiceStore } from './useServiceStore';
import { useInvoiceStore } from './useInvoiceStore';
import { useJobStore } from './useJobStore';
import { useTemplateStore } from './useTemplateStore';

/** Hydrate every domain store from IndexedDB on app mount. */
export async function hydrateAllStores() {
  const [settings, clients, services, invoices, jobs, templates] = await Promise.all([
    loadKey('settings', null),
    loadKey('clients', null),
    loadKey('services', undefined),
    loadKey('invoices', null),
    loadKey('jobs', null),
    loadKey('templates', null),
  ]);
  useCompanyStore.getState().hydrate(settings);
  useClientStore.getState().hydrate(clients);
  useServiceStore.getState().hydrate(services);
  useInvoiceStore.getState().hydrate(invoices);
  useJobStore.getState().hydrate(jobs);
  useTemplateStore.getState().hydrate(templates);
}
