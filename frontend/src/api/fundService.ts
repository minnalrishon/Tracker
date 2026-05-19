const API_BASE_URL = 'http://127.0.0.1:5001/api';

export interface FundSummary {
  schemeCode: number;
  schemeName: string;
  category: string;
  cleanName: string;
}

export interface NavPoint {
  date: string;
  nav: string;
}

export interface FundDetails {
  meta: {
    fund_house: string;
    scheme_type: string;
    scheme_category: string;
    scheme_code: number;
    scheme_name: string;
  };
  data: NavPoint[];
}

export const fundService = {
  async searchFunds(query: string = '', category: string = 'All', limit: number = 50): Promise<FundSummary[]> {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (category) params.append('category', category);
    params.append('limit', limit.toString());

    const response = await fetch(`${API_BASE_URL}/funds/search?${params.toString()}`);
    if (!response.ok) throw new Error('Failed to fetch funds');
    return response.json();
  },

  async getFundDetails(schemeCode: number): Promise<FundDetails> {
    const response = await fetch(`${API_BASE_URL}/funds/${schemeCode}/nav`);
    if (!response.ok) throw new Error(`Failed to fetch NAV for ${schemeCode}`);
    return response.json();
  },

  async getWatchlist(): Promise<FundSummary[]> {
    const token = localStorage.getItem('auth_token');
    if (!token) return [];
    const response = await fetch(`${API_BASE_URL}/watchlist`, {
      headers: { 'Authorization': token }
    });
    if (!response.ok) return [];
    return response.json();
  },

  async toggleWatchlist(schemeCode: number): Promise<{ action: 'added' | 'removed' }> {
    const token = localStorage.getItem('auth_token');
    if (!token) throw new Error('Not authenticated');
    const response = await fetch(`${API_BASE_URL}/watchlist/toggle`, {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': token 
      },
      body: JSON.stringify({ schemeCode })
    });
    if (!response.ok) throw new Error('Failed to toggle watchlist');
    return response.json();
  }
};
