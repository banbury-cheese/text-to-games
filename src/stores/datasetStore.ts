import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Dataset, Pair, Difficulty } from '@/types';

interface DatasetState {
  datasets: Dataset[];
  currentDataset: Dataset | null;
  pairs: Pair[];
  filteredPairs: Pair[];
  isLoading: boolean;
  error: string | null;

  // Filters
  filters: {
    search: string;
    tags: string[];
    difficulty: Difficulty[];
  };

  // Actions
  setDatasets: (datasets: Dataset[]) => void;
  setCurrentDataset: (dataset: Dataset | null) => void;
  setPairs: (pairs: Pair[]) => void;
  addPair: (pair: Pair) => void;
  updatePair: (id: string, updates: Partial<Pair>) => void;
  deletePair: (id: string) => void;
  deletePairs: (ids: string[]) => void;
  setFilters: (filters: Partial<DatasetState['filters']>) => void;
  clearFilters: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useDatasetStore = create<DatasetState>()(
  devtools(
    (set, get) => ({
      datasets: [],
      currentDataset: null,
      pairs: [],
      filteredPairs: [],
      isLoading: false,
      error: null,

      filters: {
        search: '',
        tags: [],
        difficulty: [],
      },

      setDatasets: (datasets) => set({ datasets }),

      setCurrentDataset: (dataset) => set({ currentDataset: dataset }),

      setPairs: (pairs) => {
        set({ pairs });
        get().applyFilters();
      },

      addPair: (pair) => {
        const pairs = [...get().pairs, pair];
        set({ pairs });
        get().applyFilters();
      },

      updatePair: (id, updates) => {
        const pairs = get().pairs.map((p) =>
          p.id === id ? { ...p, ...updates } : p
        );
        set({ pairs });
        get().applyFilters();
      },

      deletePair: (id) => {
        const pairs = get().pairs.filter((p) => p.id !== id);
        set({ pairs });
        get().applyFilters();
      },

      deletePairs: (ids) => {
        const pairs = get().pairs.filter((p) => !ids.includes(p.id));
        set({ pairs });
        get().applyFilters();
      },

      setFilters: (newFilters) => {
        set({ filters: { ...get().filters, ...newFilters } });
        get().applyFilters();
      },

      clearFilters: () => {
        set({
          filters: {
            search: '',
            tags: [],
            difficulty: [],
          },
        });
        get().applyFilters();
      },

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      // Internal method to apply filters
      applyFilters: () => {
        const { pairs, filters } = get();
        let filtered = [...pairs];

        // Search filter
        if (filters.search) {
          const search = filters.search.toLowerCase();
          filtered = filtered.filter(
            (p) =>
              p.left.toLowerCase().includes(search) ||
              p.right.toLowerCase().includes(search)
          );
        }

        // Tags filter
        if (filters.tags.length > 0) {
          filtered = filtered.filter((p) =>
            filters.tags.some((tag) => p.meta?.tags?.includes(tag))
          );
        }

        // Difficulty filter
        if (filters.difficulty.length > 0) {
          filtered = filtered.filter((p) =>
            p.meta?.difficulty && filters.difficulty.includes(p.meta.difficulty)
          );
        }

        set({ filteredPairs: filtered });
      },
    }),
    { name: 'dataset-store' }
  )
);

// Helper to apply filters (needs to be added to the store)
declare module 'zustand' {
  interface StoreMutators<S, A> {
    applyFilters: () => void;
  }
}
