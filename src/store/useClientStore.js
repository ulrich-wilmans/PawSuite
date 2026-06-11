import { create } from 'zustand';
import { generateId } from '../utils';
import { saveKey } from './persist';

const persist = (clients) => saveKey('clients', clients);

export const useClientStore = create((set, get) => ({
  clients: [],
  hydrated: false,

  hydrate: (clients) => set({ clients: clients || [], hydrated: true }),

  addClient: (data) => {
    const client = {
      id: generateId(),
      name: '',
      email: '',
      phone: '',
      address: '',
      addressCoords: null,
      pets: [],
      emoji: '🐾',
      notes: [],
      tags: [],
      createdAt: new Date().toISOString(),
      ...data,
    };
    set((s) => {
      const clients = [...s.clients, client];
      persist(clients);
      return { clients };
    });
    return client;
  },

  updateClient: (id, patch) =>
    set((s) => {
      const clients = s.clients.map((c) => (c.id === id ? { ...c, ...patch } : c));
      persist(clients);
      return { clients };
    }),

  addNote: (id, text) =>
    set((s) => {
      const clients = s.clients.map((c) =>
        c.id === id
          ? { ...c, notes: [...(c.notes || []), { text, createdAt: new Date().toISOString() }] }
          : c
      );
      persist(clients);
      return { clients };
    }),

  removeClient: (id) =>
    set((s) => {
      const clients = s.clients.filter((c) => c.id !== id);
      persist(clients);
      return { clients };
    }),

  restoreClient: (client) =>
    set((s) => {
      const clients = [...s.clients, client];
      persist(clients);
      return { clients };
    }),

  getClient: (id) => get().clients.find((c) => c.id === id),

  replaceAll: (clients) =>
    set(() => {
      persist(clients);
      return { clients };
    }),
}));
