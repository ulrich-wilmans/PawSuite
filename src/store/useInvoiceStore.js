import { create } from 'zustand';
import { generateId, generateInvoiceId, calcTotals, todayStr } from '../utils';
import { INVOICE_STATUS } from '../constants';
import { saveKey } from './persist';

const persist = (invoices) => saveKey('invoices', invoices);

export const useInvoiceStore = create((set, get) => ({
  invoices: [],
  hydrated: false,

  hydrate: (invoices) => set({ invoices: invoices || [], hydrated: true }),

  addInvoice: (data, prefix = 'INV') => {
    const invoice = {
      id: generateInvoiceId(prefix),
      status: INVOICE_STATUS.DRAFT,
      clientId: '',
      clientName: '',
      clientEmail: '',
      clientAddress: '',
      date: todayStr(),
      due: todayStr(),
      lines: [],
      vatRate: 0,
      vatAmt: 0,
      sub: 0,
      total: 0,
      notes: '',
      sentAt: '',
      paidAt: '',
      createdAt: new Date().toISOString(),
      ...data,
    };
    const totals = calcTotals(invoice.lines, invoice.vatRate);
    Object.assign(invoice, totals);
    set((s) => {
      const invoices = [...s.invoices, invoice];
      persist(invoices);
      return { invoices };
    });
    return invoice;
  },

  updateInvoice: (id, patch) =>
    set((s) => {
      const invoices = s.invoices.map((inv) => {
        if (inv.id !== id) return inv;
        const next = { ...inv, ...patch };
        const totals = calcTotals(next.lines || [], next.vatRate);
        return { ...next, ...totals };
      });
      persist(invoices);
      return { invoices };
    }),

  markSent: (id) =>
    get().updateInvoice(id, { status: INVOICE_STATUS.SENT, sentAt: new Date().toISOString() }),

  markPaid: (id) =>
    get().updateInvoice(id, { status: INVOICE_STATUS.PAID, paidAt: new Date().toISOString() }),

  removeInvoice: (id) =>
    set((s) => {
      const invoices = s.invoices.filter((inv) => inv.id !== id);
      persist(invoices);
      return { invoices };
    }),

  restoreInvoice: (invoice) =>
    set((s) => {
      const invoices = [...s.invoices, invoice];
      persist(invoices);
      return { invoices };
    }),

  getInvoice: (id) => get().invoices.find((inv) => inv.id === id),

  /** Build a line item from a job record. */
  lineFromJob: (job) => ({
    id: generateId(),
    description: `${job.serviceName} — ${job.clientName}`,
    date: job.date,
    startTime: job.startTime,
    endTime: job.endTime,
    qty: 1,
    rate: 0,
    jobId: job.id,
  }),

  replaceAll: (invoices) =>
    set(() => {
      persist(invoices);
      return { invoices };
    }),
}));
