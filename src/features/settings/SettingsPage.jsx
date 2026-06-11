import { useEffect, useRef, useState } from 'react';
import { Download, Upload, FileSpreadsheet, Trash2, HardDrive } from 'lucide-react';
import { PageHeader, Card, Button, Select, Input } from '../../components/ui';
import { CompanyForm } from './CompanyForm';
import {
  useCompanyStore,
  useClientStore,
  useServiceStore,
  useInvoiceStore,
  useJobStore,
  useTemplateStore,
  useUIStore,
} from '../../store';
import { downloadFile, todayStr, csvEscape, effectiveStatus } from '../../utils';
import { BACKUP_VERSION } from '../../constants';

export function SettingsPage() {
  const prefs = useCompanyStore((s) => s.preferences);
  const updatePreferences = useCompanyStore((s) => s.updatePreferences);
  const toast = useUIStore((s) => s.toast);
  const fileRef = useRef(null);
  const [confirmText, setConfirmText] = useState('');
  const [storage, setStorage] = useState(null);

  useEffect(() => {
    navigator.storage?.estimate?.().then(setStorage).catch(() => {});
  }, []);

  const exportJson = () => {
    const payload = {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      company: useCompanyStore.getState().company,
      clients: useClientStore.getState().clients,
      services: useServiceStore.getState().services,
      invoices: useInvoiceStore.getState().invoices,
      jobs: useJobStore.getState().jobs,
      templates: useTemplateStore.getState().templates,
    };
    downloadFile(JSON.stringify(payload, null, 2), `pawsuite-backup-${todayStr()}.json`);
    toast('Backup exported', { type: 'success' });
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data.version) throw new Error('Not a PawSuite backup');
        if (data.company) useCompanyStore.getState().updateCompany(data.company);
        if (Array.isArray(data.clients)) useClientStore.getState().replaceAll(data.clients);
        if (Array.isArray(data.services)) useServiceStore.getState().replaceAll(data.services);
        if (Array.isArray(data.invoices)) useInvoiceStore.getState().replaceAll(data.invoices);
        if (Array.isArray(data.jobs)) useJobStore.getState().replaceAll(data.jobs);
        if (Array.isArray(data.templates)) useTemplateStore.getState().replaceAll(data.templates);
        toast('Backup restored', { type: 'success' });
      } catch {
        toast('Import failed — invalid backup file', { type: 'error' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const exportCsv = () => {
    const invoices = useInvoiceStore.getState().invoices;
    const header = 'ContactName,InvoiceNumber,InvoiceDate,DueDate,Description,Quantity,UnitAmount,TaxType,Total,Status';
    const rows = invoices.flatMap((i) =>
      (i.lines.length ? i.lines : [{ description: '', qty: 1, rate: i.total }]).map((l) =>
        [
          csvEscape(i.clientName),
          csvEscape(i.id),
          i.date,
          i.due,
          csvEscape(l.description),
          l.qty,
          l.rate,
          i.vatRate > 0 ? `Output VAT (${i.vatRate}%)` : 'No VAT',
          i.total,
          effectiveStatus(i),
        ].join(',')
      )
    );
    downloadFile([header, ...rows].join('\n'), `pawsuite-invoices-${todayStr()}.csv`, 'text/csv');
    toast('Invoices exported as CSV', { type: 'success' });
  };

  const clearAll = () => {
    if (confirmText !== 'CONFIRM') return;
    useClientStore.getState().replaceAll([]);
    useServiceStore.getState().replaceAll([]);
    useInvoiceStore.getState().replaceAll([]);
    useJobStore.getState().replaceAll([]);
    useTemplateStore.getState().replaceAll([]);
    setConfirmText('');
    toast('All data cleared', { type: 'info' });
  };

  return (
    <div>
      <PageHeader title="Settings" />
      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 text-[16px] font-semibold">Company</h2>
          <CompanyForm />
        </Card>

        <Card>
          <h2 className="mb-4 text-[16px] font-semibold">Preferences</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Select
              id="pref-theme"
              label="Theme"
              value={prefs.theme}
              onChange={(e) => updatePreferences({ theme: e.target.value })}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
            <Input
              id="pref-currency"
              label="Currency symbol"
              value={prefs.currencySymbol}
              onChange={(e) => updatePreferences({ currencySymbol: e.target.value })}
            />
            <Input
              id="pref-locale"
              label="Locale"
              value={prefs.locale}
              onChange={(e) => updatePreferences({ locale: e.target.value })}
            />
            <Select
              id="pref-datefmt"
              label="Date format"
              value={prefs.dateFormat}
              onChange={(e) => updatePreferences({ dateFormat: e.target.value })}
              options={[
                { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
              ]}
            />
            <Select
              id="pref-fdow"
              label="First day of week"
              value={String(prefs.firstDayOfWeek)}
              onChange={(e) => updatePreferences({ firstDayOfWeek: Number(e.target.value) })}
              options={[
                { value: '1', label: 'Monday' },
                { value: '0', label: 'Sunday' },
              ]}
            />
            <Select
              id="pref-due"
              label="Default invoice due days"
              value={String(prefs.defaultDueDays)}
              onChange={(e) => updatePreferences({ defaultDueDays: Number(e.target.value) })}
              options={[
                { value: '7', label: '7 days' },
                { value: '14', label: '14 days' },
                { value: '30', label: '30 days' },
              ]}
            />
          </div>
          <label className="mt-4 flex cursor-pointer items-center gap-2 text-[14px]">
            <input
              type="checkbox"
              checked={prefs.autoSaveDrafts}
              onChange={(e) => updatePreferences({ autoSaveDrafts: e.target.checked })}
              className="h-4 w-4 accent-[rgb(var(--accent))]"
            />
            Auto-save invoice drafts every 30 seconds
          </label>
          {/* TODO (P2): browser notification reminders for overdue invoices at a chosen daily time */}
        </Card>

        <Card>
          <h2 className="mb-4 text-[16px] font-semibold">Data Management</h2>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={exportJson}>
              <Download size={15} strokeWidth={1.5} /> Export all data (JSON)
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              <Upload size={15} strokeWidth={1.5} /> Import from JSON
            </Button>
            <input ref={fileRef} type="file" accept=".json,application/json" onChange={importJson} className="hidden" aria-label="Import backup file" />
            <Button variant="secondary" onClick={exportCsv}>
              <FileSpreadsheet size={15} strokeWidth={1.5} /> Export invoices (CSV)
            </Button>
          </div>

          {storage && (
            <p className="mt-4 flex items-center gap-2 text-[13px] text-txt-secondary">
              <HardDrive size={15} strokeWidth={1.5} />
              Storage used: {(storage.usage / 1024 / 1024).toFixed(1)} MB of{' '}
              {(storage.quota / 1024 / 1024).toFixed(0)} MB available
            </p>
          )}

          <div className="mt-6 rounded-lg border border-[#FCA5A5] p-4 dark:border-[#7F1D1D]">
            <h3 className="mb-2 font-semibold text-[#991B1B] dark:text-[#F87171]">Danger zone</h3>
            <p className="mb-3 text-[13px] text-txt-secondary">
              Type <span className="font-mono font-semibold">CONFIRM</span> to permanently delete all data. This is irreversible.
            </p>
            <div className="flex gap-2">
              <input
                aria-label="Type CONFIRM to clear all data"
                className="input-base max-w-[180px]"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="CONFIRM"
              />
              <Button variant="danger" disabled={confirmText !== 'CONFIRM'} onClick={clearAll}>
                <Trash2 size={15} strokeWidth={1.5} /> Clear all data
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
