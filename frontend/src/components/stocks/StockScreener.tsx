import React, { useState, useMemo } from 'react';
import { Search, Heart, Filter, Plus } from 'lucide-react';
import { useStockStore } from '../../store/useStockStore';


interface StockScreenerProps {
  onAdd: (ticker: string) => void;
  activeMarket: 'indian' | 'global';
}

export const StockScreener: React.FC<StockScreenerProps> = ({ onAdd, activeMarket }) => {
  const { allStocks, indianWatchlist, globalWatchlist, toggleWatchlist } = useStockStore();
  const watchlist = activeMarket === 'indian' ? indianWatchlist : globalWatchlist;

  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filters
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [minVolume, setMinVolume] = useState<string>('');
  
  const marketStocks = useMemo(() => allStocks.filter(s => s.market === activeMarket), [allStocks, activeMarket]);
  
  const sectors = useMemo(() => Array.from(new Set(marketStocks.map(s => s.sector))).sort(), [marketStocks]);

  const filtered = useMemo(() => {
    return marketStocks.filter(s => {
      const matchesSearch = s.ticker.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           s.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSector = sectorFilter === 'all' || s.sector === sectorFilter;
      
      // Simple volume check (e.g., '1M')
      let matchesVolume = true;
      if (minVolume && s.volume) {
        const val = parseFloat(s.volume);
        const req = parseFloat(minVolume);
        matchesVolume = val >= req;
      }

      return matchesSearch && matchesSector && matchesVolume;
    });
  }, [marketStocks, searchTerm, sectorFilter, minVolume]);

  return (
    <div className="bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-2xl overflow-hidden mb-8">
      {/* Header & Search */}
      <div className="p-6 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-white mb-1 tracking-tight">Market Screener</h2>
            <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Discover new opportunities</p>
          </div>
          <button 
            onClick={() => setShowFilters(!showFilters)}
            className={`p-2 rounded-lg border transition-all ${showFilters ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}
          >
            <Filter className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search ticker..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-300 focus:outline-none focus:border-emerald-500/50 transition-colors"
            />
          </div>
        </div>
      </div>

      {/* Advanced Filters Drawer */}
      {showFilters && (
        <div className="p-4 bg-slate-800/30 border-b border-slate-800 flex flex-wrap gap-4 items-end">
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Sector</label>
            <select 
              value={sectorFilter}
              onChange={(e) => setSectorFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-300 focus:outline-none focus:border-emerald-500/50 cursor-pointer min-w-[150px]"
            >
              <option value="all">All Sectors</option>
              {sectors.map(sec => <option key={sec} value={sec}>{sec}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Min Volume (M)</label>
            <input 
              type="number"
              placeholder="e.g. 1"
              value={minVolume}
              onChange={(e) => setMinVolume(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-300 focus:outline-none focus:border-emerald-500/50 w-32"
            />
          </div>
          <button 
            onClick={() => { setSectorFilter('all'); setMinVolume(''); setSearchTerm(''); }}
            className="text-xs text-rose-400 hover:text-rose-300 font-bold px-4 py-2"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto custom-scrollbar">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-800/30 text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">
              <th className="px-6 py-4">Stock</th>
              <th className="px-6 py-4 text-right">Price</th>
              <th className="px-6 py-4 text-right">52W H/L</th>
              <th className="px-6 py-4 text-right">Volume</th>
              <th className="px-6 py-4 text-right">Mkt Cap</th>
              <th className="px-6 py-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtered.map((stock) => {
              const isSaved = watchlist.includes(stock.ticker);
              return (
                <tr key={stock.ticker} className="hover:bg-white/5 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white uppercase tracking-tight group-hover:text-emerald-400 transition-colors">{stock.ticker}</span>
                        <button 
                          onClick={() => toggleWatchlist(stock.ticker, stock.market)}
                          className="focus:outline-none"
                        >
                          <Heart className={`w-4 h-4 transition-all ${isSaved ? 'text-rose-500 fill-rose-500' : 'text-slate-600 hover:text-rose-400'}`} />
                        </button>
                      </div>
                      <span className="text-[10px] text-slate-500 font-medium">{stock.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-sm text-slate-300">
                    {stock.market === 'indian' ? '₹' : '$'}{stock.price.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-sm text-slate-400 flex flex-col items-end">
                    <span className="text-emerald-400">{stock.high ? stock.high.toLocaleString() : '-'}</span>
                    <span className="text-rose-400">{stock.low ? stock.low.toLocaleString() : '-'}</span>
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-sm text-slate-400 uppercase">
                    {stock.volume || '-'}
                  </td>
                  <td className="px-6 py-4 text-right font-mono text-sm text-slate-400 uppercase">
                    {stock.mktCap}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => onAdd(stock.ticker)}
                      className="p-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-all group-hover:scale-110 flex items-center justify-center w-full"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        
        {filtered.length === 0 && (
          <div className="py-20 text-center text-slate-500 italic text-sm">
            No stocks matching your filters.
          </div>
        )}
      </div>
    </div>
  );
};
