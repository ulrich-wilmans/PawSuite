import { create } from 'zustand';
import { generateId, calcDurationMinutes, todayStr } from '../utils';
import { JOB_STATUS } from '../constants';
import { saveKey } from './persist';

const persist = (jobs) => saveKey('jobs', jobs);

export const useJobStore = create((set, get) => ({
  jobs: [],
  hydrated: false,

  hydrate: (jobs) => set({ jobs: jobs || [], hydrated: true }),

  addJob: (data) => {
    const job = {
      id: generateId(),
      clientId: '',
      clientName: '',
      serviceId: '',
      serviceName: '',
      date: todayStr(),
      startTime: '09:00',
      endTime: '10:00',
      status: JOB_STATUS.SCHEDULED,
      notes: '',
      recurring: false,
      recurrFreq: 'weekly',
      templateId: '',
      invoiceId: '',
      createdAt: new Date().toISOString(),
      ...data,
    };
    job.durationMinutes = calcDurationMinutes(job.startTime, job.endTime);
    set((s) => {
      const jobs = [...s.jobs, job];
      persist(jobs);
      return { jobs };
    });
    return job;
  },

  addJobs: (list) => {
    const created = list.map((data) => {
      const job = {
        id: generateId(),
        status: JOB_STATUS.SCHEDULED,
        notes: '',
        recurring: false,
        recurrFreq: 'weekly',
        templateId: '',
        invoiceId: '',
        createdAt: new Date().toISOString(),
        ...data,
      };
      job.durationMinutes = calcDurationMinutes(job.startTime, job.endTime);
      return job;
    });
    set((s) => {
      const jobs = [...s.jobs, ...created];
      persist(jobs);
      return { jobs };
    });
    return created;
  },

  updateJob: (id, patch) =>
    set((s) => {
      const jobs = s.jobs.map((j) => {
        if (j.id !== id) return j;
        const next = { ...j, ...patch };
        next.durationMinutes = calcDurationMinutes(next.startTime, next.endTime);
        return next;
      });
      persist(jobs);
      return { jobs };
    }),

  removeJob: (id) =>
    set((s) => {
      const jobs = s.jobs.filter((j) => j.id !== id);
      persist(jobs);
      return { jobs };
    }),

  restoreJob: (job) =>
    set((s) => {
      const jobs = [...s.jobs, job];
      persist(jobs);
      return { jobs };
    }),

  markDone: (id) => get().updateJob(id, { status: JOB_STATUS.COMPLETED }),

  uninvoicedCompletedForClient: (clientId) =>
    get().jobs.filter(
      (j) => j.clientId === clientId && j.status === JOB_STATUS.COMPLETED && !j.invoiceId
    ),

  replaceAll: (jobs) =>
    set(() => {
      persist(jobs);
      return { jobs };
    }),
}));
