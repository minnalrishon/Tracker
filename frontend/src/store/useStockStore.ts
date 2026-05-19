import { create } from 'zustand';
import { stockService } from '../api/stockService';
import type { StockHolding, StockSummary } from '../api/stockService';

interface StockState {
  holdings: StockHolding[];
  allStocks: StockSummary[];
  indianWatchlist: string[];
  globalWatchlist: string[];
  isLoading: boolean;
  
  // Actions
  fetchData: () => Promise<void>;
  addHolding: (ticker: string, quantity: number, buyPrice: number) => Promise<void>;
  toggleWatchlist: (ticker: string, market: 'indian' | 'global') => Promise<void>;
}

export const useStockStore = create<StockState>((set, get) => ({
  holdings: [],
  allStocks: [],
  indianWatchlist: [],
  globalWatchlist: [],
  isLoading: true,

  fetchData: async () => {
    set({ isLoading: true });
    try {
      const [h, s, w] = await Promise.all([
        stockService.getPortfolio(),
        stockService.searchStocks(''),
        stockService.getWatchlist()
      ]);
      set({ 
        holdings: h, 
        allStocks: s,
        indianWatchlist: w.indian || [],
        globalWatchlist: w.global || [],
        isLoading: false 
      });
    } catch (error) {
      console.error('Failed to fetch stock data', error);
      set({ isLoading: false });
    }
  },

  addHolding: async (ticker, quantity, buyPrice) => {
    try {
      await stockService.addHolding(ticker, quantity, buyPrice);
      // Optimistic update or refetch
      await get().fetchData();
    } catch (error) {
      console.error('Failed to add holding', error);
      throw error;
    }
  },

  toggleWatchlist: async (ticker, market) => {
    try {
      const result = await stockService.toggleWatchlist(ticker, market);
      if (market === 'indian') {
        set({ indianWatchlist: result.indian });
      } else {
        set({ globalWatchlist: result.global });
      }
    } catch (error) {
      console.error('Failed to toggle watchlist', error);
    }
  }
}));
