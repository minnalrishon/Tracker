const API_BASE_URL = 'http://127.0.0.1:5001/api';

export interface StockSummary {
  ticker: string;
  name: string;
  sector: string;
  market: 'indian' | 'global';
  price: number;
  pe: number;
  mktCap: string;
  divYield: number;
  high?: number;
  low?: number;
  volume?: string;
}

export interface StockHolding extends StockSummary {
  quantity: number;
  buyPrice: number;
  currentPrice: number;
}

export const stockService = {
  async searchStocks(query: string = ''): Promise<StockSummary[]> {
    const response = await fetch(`${API_BASE_URL}/stocks/search?q=${query}`);
    if (!response.ok) throw new Error('Failed to search stocks');
    return response.json();
  },

  async getPortfolio(): Promise<StockHolding[]> {
    const token = localStorage.getItem('auth_token');
    if (!token) return [];
    const response = await fetch(`${API_BASE_URL}/stocks/portfolio`, {
      headers: { 'Authorization': token }
    });
    if (!response.ok) return [];
    return response.json();
  },

  async addHolding(ticker: string, quantity: number, buyPrice: number): Promise<void> {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');
    const response = await fetch(`${API_BASE_URL}/stocks/holdings`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': token 
      },
      body: JSON.stringify({ ticker, quantity, buyPrice })
    });
    if (!response.ok) throw new Error('Failed to add holding');
  },

  async getWatchlist(): Promise<{ indian: string[], global: string[] }> {
    const token = localStorage.getItem('auth_token');
    if (!token) return { indian: [], global: [] };
    const response = await fetch(`${API_BASE_URL}/stocks/watchlist`, {
      headers: { 'Authorization': token }
    });
    if (!response.ok) return { indian: [], global: [] };
    return response.json();
  },

  async toggleWatchlist(ticker: string, market: 'indian' | 'global'): Promise<{ action: string, indian?: string[], global?: string[] }> {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');
    const response = await fetch(`${API_BASE_URL}/stocks/watchlist/toggle`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': token 
      },
      body: JSON.stringify({ ticker, market })
    });
    if (!response.ok) throw new Error('Failed to toggle watchlist');
    return response.json();
  }
};
