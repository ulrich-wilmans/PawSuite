import { create } from 'zustand';
import { generateId } from '../utils';
import { DEFAULT_SERVICES } from '../constants';
import { saveKey } from './persist';

const persist = (services) => saveKey('services', services);

export const useServiceStore = create((set, get) => ({
  services: [],
  hydrated: false,

  hydrate: (services) => {
    // Scaffold the default rate card on first launch.
    if (!services) {
      const seeded = DEFAULT_SERVICES.map((sv) => ({
        id: generateId(),
        ...sv,
        createdAt: new Date().toISOString(),
      }));
      persist(seeded);
      set({ services: seeded, hydrated: true });
      return;
    }
    set({ services, hydrated: true });
  },

  addService: (data) => {
    const service = {
      id: generateId(),
      emoji: '🐾',
      name: '',
      description: '',
      rate: 0,
      unit: 'per visit',
      vatApplicable: true,
      isActive: true,
      createdAt: new Date().toISOString(),
      ...data,
    };
    set((s) => {
      const services = [...s.services, service];
      persist(services);
      return { services };
    });
    return service;
  },

  updateService: (id, patch) =>
    set((s) => {
      const services = s.services.map((sv) => (sv.id === id ? { ...sv, ...patch } : sv));
      persist(services);
      return { services };
    }),

  // Archive = soft delete: hidden from selectors, history preserved.
  archiveService: (id) => get().updateService(id, { isActive: false }),

  activeServices: () => get().services.filter((s) => s.isActive),

  replaceAll: (services) =>
    set(() => {
      persist(services);
      return { services };
    }),
}));
