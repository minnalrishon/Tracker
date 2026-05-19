import { create } from 'zustand';
import type { FundSummary } from '../api/fundService';

interface CompareStore {
  selectedFunds: FundSummary[];
  addFund: (fund: FundSummary) => void;
  removeFund: (schemeCode: number) => void;
  clearAll: () => void;
}

export const useCompareStore = create<CompareStore>((set) => ({
  selectedFunds: [],
  addFund: (fund) => 
    set((state) => {
      // Limit to 4 funds max based on Implementation Plan default
      if (state.selectedFunds.length >= 4) return state;
      if (state.selectedFunds.find(f => f.schemeCode === fund.schemeCode)) return state;
      return { selectedFunds: [...state.selectedFunds, fund] };
    }),
  removeFund: (schemeCode) => 
    set((state) => ({
      selectedFunds: state.selectedFunds.filter(f => f.schemeCode !== schemeCode)
    })),
  clearAll: () => set({ selectedFunds: [] }),
}));
