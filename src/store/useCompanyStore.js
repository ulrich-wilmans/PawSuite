import { create } from 'zustand';
import { DEFAULT_COMPANY, DEFAULT_PREFERENCES } from '../constants';
import { saveKey } from './persist';

export const useCompanyStore = create((set) => ({
  company: { ...DEFAULT_COMPANY },
  preferences: { ...DEFAULT_PREFERENCES },
  onboarded: false,
  hydrated: false,

  hydrate: (data) =>
    set({
      company: { ...DEFAULT_COMPANY, ...(data?.company || {}) },
      preferences: { ...DEFAULT_PREFERENCES, ...(data?.preferences || {}) },
      onboarded: Boolean(data?.onboarded),
      hydrated: true,
    }),

  updateCompany: (patch) =>
    set((s) => {
      const company = { ...s.company, ...patch };
      saveKey('settings', { company, preferences: s.preferences, onboarded: s.onboarded });
      return { company };
    }),

  updatePreferences: (patch) =>
    set((s) => {
      const preferences = { ...s.preferences, ...patch };
      saveKey('settings', { company: s.company, preferences, onboarded: s.onboarded });
      return { preferences };
    }),

  setOnboarded: (onboarded) =>
    set((s) => {
      saveKey('settings', { company: s.company, preferences: s.preferences, onboarded });
      return { onboarded };
    }),
}));
