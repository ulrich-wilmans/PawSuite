import { create } from 'zustand';
import { addDays, addWeeks, addMonths, format } from 'date-fns';
import { generateId } from '../utils';
import { saveKey } from './persist';

const persist = (templates) => saveKey('templates', templates);

/** Compute the next date for a frequency step. */
function stepDate(date, freq, n) {
  switch (freq) {
    case 'daily':
      return addDays(date, n);
    case 'weekly':
      return addWeeks(date, n);
    case 'biweekly':
      return addWeeks(date, n * 2);
    case 'monthly':
      return addMonths(date, n);
    default:
      return addDays(date, n);
  }
}

export const useTemplateStore = create((set, get) => ({
  templates: [],
  hydrated: false,

  hydrate: (templates) => set({ templates: templates || [], hydrated: true }),

  addTemplate: (data) => {
    const template = {
      id: generateId(),
      name: '',
      clientId: '',
      clientName: '',
      serviceId: '',
      serviceName: '',
      startTime: '09:00',
      endTime: '10:00',
      frequency: 'weekly',
      autoApply: false, // TODO (P2): rolling auto-apply — generate the next job when the last one passes
      lastAppliedAt: '',
      createdAt: new Date().toISOString(),
      ...data,
    };
    set((s) => {
      const templates = [...s.templates, template];
      persist(templates);
      return { templates };
    });
    return template;
  },

  updateTemplate: (id, patch) =>
    set((s) => {
      const templates = s.templates.map((t) => (t.id === id ? { ...t, ...patch } : t));
      persist(templates);
      return { templates };
    }),

  removeTemplate: (id) =>
    set((s) => {
      const templates = s.templates.filter((t) => t.id !== id);
      persist(templates);
      return { templates };
    }),

  restoreTemplate: (template) =>
    set((s) => {
      const templates = [...s.templates, template];
      persist(templates);
      return { templates };
    }),

  /** Generate job payloads from a template — caller passes them to useJobStore.addJobs. */
  generateJobs: (templateId, { startDate, count, startTime, endTime }) => {
    const t = get().templates.find((x) => x.id === templateId);
    if (!t) return [];
    const base = startDate ? new Date(`${startDate}T00:00:00`) : new Date();
    const jobs = [];
    for (let i = 0; i < count; i++) {
      jobs.push({
        clientId: t.clientId,
        clientName: t.clientName,
        serviceId: t.serviceId,
        serviceName: t.serviceName,
        date: format(stepDate(base, t.frequency, i), 'yyyy-MM-dd'),
        startTime: startTime || t.startTime,
        endTime: endTime || t.endTime,
        recurring: true,
        recurrFreq: t.frequency,
        templateId: t.id,
      });
    }
    get().updateTemplate(templateId, { lastAppliedAt: new Date().toISOString() });
    return jobs;
  },

  replaceAll: (templates) =>
    set(() => {
      persist(templates);
      return { templates };
    }),
}));
