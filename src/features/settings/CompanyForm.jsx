import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { Input, Button, Textarea } from '../../components/ui';
import { useCompanyStore, useUIStore } from '../../store';

/** Shared company settings form used by the Settings page and the sidebar Company modal. */
export function CompanyForm({ onSaved }) {
  const company = useCompanyStore((s) => s.company);
  const updateCompany = useCompanyStore((s) => s.updateCompany);
  const toast = useUIStore((s) => s.toast);
  const [form, setForm] = useState(company);

  useEffect(() => setForm(company), [company]);
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const onLogo = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setField('logo', reader.result);
    reader.readAsDataURL(file);
  };

  const submit = (e) => {
    e.preventDefault();
    updateCompany({
      ...form,
      defaultVatRate: Number(form.defaultVatRate) || 0,
      paymentTermsDays: Number(form.paymentTermsDays) || 14,
    });
    toast('Company settings saved', { type: 'success' });
    onSaved?.();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input id="co-name" label="Business name" value={form.businessName} onChange={(e) => setField('businessName', e.target.value)} />
        <Input id="co-trading" label="Trading name" value={form.tradingName} onChange={(e) => setField('tradingName', e.target.value)} />
        <Input id="co-reg" label="Registration number" value={form.regNumber} onChange={(e) => setField('regNumber', e.target.value)} />
        <Input id="co-vatno" label="VAT number" value={form.vatNumber} onChange={(e) => setField('vatNumber', e.target.value)} />
        <Input id="co-email" label="Email" type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} />
        <Input id="co-phone" label="Phone" type="tel" value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
      </div>
      <Textarea id="co-address" label="Physical address" value={form.address} onChange={(e) => setField('address', e.target.value)} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input id="co-vat" label="Default VAT rate (%)" type="number" min="0" max="100" value={form.defaultVatRate} onChange={(e) => setField('defaultVatRate', e.target.value)} />
        <Input id="co-terms" label="Payment terms (days)" type="number" min="0" value={form.paymentTermsDays} onChange={(e) => setField('paymentTermsDays', e.target.value)} />
        <Input id="co-prefix" label="Invoice prefix" value={form.invoicePrefix} onChange={(e) => setField('invoicePrefix', e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input id="co-bank" label="Bank name" value={form.bankName} onChange={(e) => setField('bankName', e.target.value)} />
        <Input id="co-acc" label="Account number" value={form.accountNumber} onChange={(e) => setField('accountNumber', e.target.value)} />
        <Input id="co-branch" label="Branch code" value={form.branchCode} onChange={(e) => setField('branchCode', e.target.value)} />
        <Input id="co-acctype" label="Account type" value={form.accountType} onChange={(e) => setField('accountType', e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="co-logo" className="label-text mb-1.5 block">Company logo (PNG/JPG)</label>
          <input id="co-logo" type="file" accept="image/png,image/jpeg" onChange={onLogo} className="text-[13px]" />
          {form.logo && <img src={form.logo} alt="Logo preview" className="mt-2 h-12 object-contain" />}
        </div>
        <div>
          <label htmlFor="co-accent" className="label-text mb-1.5 block">Invoice accent colour</label>
          <input id="co-accent" type="color" value={form.invoiceAccent} onChange={(e) => setField('invoiceAccent', e.target.value)} className="h-11 w-20 cursor-pointer rounded-lg border border-bdr bg-bg-alt" />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="submit">Save Company Settings</Button>
      </div>
    </form>
  );
}
CompanyForm.propTypes = { onSaved: PropTypes.func };
