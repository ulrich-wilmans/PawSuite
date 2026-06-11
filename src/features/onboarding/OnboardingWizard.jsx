import { useState } from 'react';
import { motion } from 'framer-motion';
import { addDays, format } from 'date-fns';
import { PawPrint } from 'lucide-react';
import { Input, Button } from '../../components/ui';
import {
  useCompanyStore,
  useClientStore,
  useServiceStore,
  useInvoiceStore,
  useUIStore,
} from '../../store';
import { generateId, todayStr } from '../../utils';

const STEPS = ['Company details', 'First client', 'First service'];

/** 3-step first-launch wizard. Skippable; generates a demo invoice on completion. */
export function OnboardingWizard() {
  const setOnboarded = useCompanyStore((s) => s.setOnboarded);
  const updateCompany = useCompanyStore((s) => s.updateCompany);
  const company = useCompanyStore((s) => s.company);
  const addClient = useClientStore((s) => s.addClient);
  const addService = useServiceStore((s) => s.addService);
  const services = useServiceStore((s) => s.services);
  const addInvoice = useInvoiceStore((s) => s.addInvoice);
  const toast = useUIStore((s) => s.toast);

  const [step, setStep] = useState(0);
  const [co, setCo] = useState({ businessName: '', email: '', phone: '' });
  const [client, setClient] = useState({ name: '', email: '', address: '' });
  const [service, setService] = useState({ name: 'Dog Walk', rate: 150 });

  const finish = (skipped = false) => {
    let createdClient = null;
    let createdService = null;
    if (!skipped) {
      updateCompany(co);
      if (client.name.trim()) createdClient = addClient(client);
      if (service.name.trim()) {
        const existing = services.find((s) => s.name === service.name);
        createdService = existing || addService({ ...service, rate: Number(service.rate) || 0, unit: 'per walk' });
      }
      // Demo invoice so the user sees the full output immediately
      if (createdClient && createdService) {
        addInvoice(
          {
            clientId: createdClient.id,
            clientName: createdClient.name,
            clientEmail: createdClient.email || '',
            clientAddress: createdClient.address || '',
            due: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
            vatRate: company.defaultVatRate || 0,
            lines: [
              {
                id: generateId(),
                description: `${createdService.name} (demo)`,
                date: todayStr(),
                startTime: '09:00',
                endTime: '10:00',
                qty: 1,
                rate: createdService.rate,
              },
            ],
            notes: 'This is a demo invoice generated during onboarding — feel free to delete it.',
          },
          company.invoicePrefix
        );
        toast('Demo invoice created — check the Invoices page!', { type: 'success' });
      }
    }
    setOnboarded(true);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-bg-primary p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="card w-full max-w-md p-6"
      >
        <div className="mb-5 flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white dark:text-bg-primary">
            <PawPrint size={22} strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-[18px] font-bold">Welcome to PawSuite</h1>
            <p className="text-[12px] text-txt-muted">Let&apos;s set you up in 3 quick steps</p>
          </div>
        </div>

        <div className="mb-5 flex gap-1.5" aria-label={`Step ${step + 1} of 3: ${STEPS[step]}`}>
          {STEPS.map((s, i) => (
            <div key={s} className={`h-1.5 flex-1 rounded-full ${i <= step ? 'bg-accent' : 'bg-bg-alt'}`} />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <h2 className="font-semibold">{STEPS[0]}</h2>
            <Input id="ob-name" label="Business name" value={co.businessName} onChange={(e) => setCo({ ...co, businessName: e.target.value })} />
            <Input id="ob-email" label="Email" type="email" value={co.email} onChange={(e) => setCo({ ...co, email: e.target.value })} />
            <Input id="ob-phone" label="Phone" type="tel" value={co.phone} onChange={(e) => setCo({ ...co, phone: e.target.value })} />
          </div>
        )}
        {step === 1 && (
          <div className="space-y-3">
            <h2 className="font-semibold">{STEPS[1]}</h2>
            <Input id="ob-cname" label="Client name" value={client.name} onChange={(e) => setClient({ ...client, name: e.target.value })} />
            <Input id="ob-cemail" label="Client email" type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} />
            <Input id="ob-caddr" label="Address" value={client.address} onChange={(e) => setClient({ ...client, address: e.target.value })} />
          </div>
        )}
        {step === 2 && (
          <div className="space-y-3">
            <h2 className="font-semibold">{STEPS[2]}</h2>
            <Input id="ob-sname" label="Service name" value={service.name} onChange={(e) => setService({ ...service, name: e.target.value })} />
            <Input id="ob-srate" label="Rate" type="number" min="0" value={service.rate} onChange={(e) => setService({ ...service, rate: e.target.value })} />
            <p className="text-[12px] text-txt-muted">
              We&apos;ve already scaffolded 4 common services — you can edit them anytime.
            </p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between">
          <button onClick={() => finish(true)} className="text-[13px] text-txt-muted hover:text-txt-primary">
            Skip for now
          </button>
          <div className="flex gap-2">
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep(step - 1)}>
                Back
              </Button>
            )}
            {step < 2 ? (
              <Button onClick={() => setStep(step + 1)}>Next</Button>
            ) : (
              <Button onClick={() => finish(false)}>Finish Setup</Button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
