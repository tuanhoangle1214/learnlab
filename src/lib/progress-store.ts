import { create } from 'zustand';

interface ProgressState {
  lastUpdated: Date | null;
  refreshProgress: () => void;
}

export const useProgressStore = create<ProgressState>((set) => ({
  lastUpdated: null,
  refreshProgress: () => set({ lastUpdated: new Date() }),
}));