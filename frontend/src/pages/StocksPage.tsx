import React, { useState, useEffect, useMemo } from 'react';
import { Landmark, Globe, Plus, Loader2 } from 'lucide-react';
import { PortfolioHeader } from '../components/stocks/PortfolioHeader';
import { SectorGroup } from '../components/stocks/SectorGroup';
import { WatchlistDrawer } from '../components/stocks/WatchlistDrawer';
import { StockScreener } from '../components/stocks/StockScreener';
import { AddStockModal } from '../components/stocks/AddStockModal';
import { useStockStore } from '../store/useStockStore';

const StocksPage: React.FC = () => {
  const [activeMarket, setActiveMarket] = useState<'indian' | 'global'>('indian');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);

  const { holdings, isLoading, fetchData } = useStockStore();

  const conversionRate = 83.2; // Fixed mock rate for master total

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Portfolio Totals
  const indianHoldings = holdings.filter(h => h.market === 'indian');
  const globalHoldings = holdings.filter(h => h.market === 'global');

  const calcStats = (list: typeof holdings) => {
    if (list.length === 0) return { total: 0, pnl: 0 };
    const total = list.reduce((sum, h) => sum + (h.quantity * (h.currentPrice || h.buyPrice)), 0);
    const pnl = list.reduce((sum, h) => sum + (h.quantity * ((h.currentPrice || h.buyPrice) - h.buyPrice)), 0);
    return { total, pnl };
  };

  const indStats = calcStats(indianHoldings);
  const globStats = calcStats(globalHoldings);

  // Grouping by Sector
  const sectorMap = useMemo(() => {
    const list = activeMarket === 'indian' ? indianHoldings : globalHoldings;
    const map: Record<string, typeof holdings> = {};
    list.forEach(h => {
      if (!map[h.sector]) map[h.sector] = [];
      map[h.sector].push(h);
    });
    return map;
  }, [holdings, activeMarket]);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center bg-slate-950">
        <Loader2 className="w-10 h-10 animate-spin text-emerald-400" />
      </div>
    );
  }

  return (
    <div className="flex h-full bg-slate-950 font-sans">
      <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
        <div className="max-w-6xl mx-auto">
          
          <PortfolioHeader 
            indianTotal={indStats.total}
            indianPnl={indStats.pnl}
            globalTotal={globStats.total}
            globalPnl={globStats.pnl}
            conversionRate={conversionRate}
          />

          {/* Market Tabs */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <button 
                onClick={() => setActiveMarket('indian')}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl border transition-all ${activeMarket === 'indian' ? 'bg-blue-500/10 border-blue-500/40 text-blue-400 shadow-lg shadow-blue-500/5' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'}`}
              >
                <Landmark className="w-4 h-4" />
                <span className="text-sm font-bold uppercase tracking-wider">Indian Stocks</span>
              </button>
              <button 
                onClick={() => setActiveMarket('global')}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl border transition-all ${activeMarket === 'global' ? 'bg-purple-500/10 border-purple-500/40 text-purple-400 shadow-lg shadow-purple-500/5' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'}`}
              >
                <Globe className="w-4 h-4" />
                <span className="text-sm font-bold uppercase tracking-wider">Global Stocks</span>
              </button>
            </div>
            <button
              onClick={() => setShowWatchlist(true)}
              className="text-xs font-bold text-rose-400 hover:text-white uppercase tracking-widest bg-rose-500/10 px-4 py-2 rounded-lg transition-colors border border-rose-500/30"
            >
              Open Watchlist
            </button>
          </div>

          <StockScreener 
            activeMarket={activeMarket} 
            onAdd={(ticker) => setShowAddModal(true)} 
          />

          {/* Sector Groups */}
          <div className="mb-12">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight">Active Portfolio</h2>
              <button 
                onClick={() => setShowAddModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 rounded-lg text-white text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
              >
                <Plus className="w-4 h-4" /> Add Position
              </button>
            </div>

            {Object.keys(sectorMap).length === 0 ? (
              <div className="bg-slate-900/50 border border-slate-800 border-dashed rounded-2xl p-12 text-center">
                <p className="text-slate-500 mb-4">No positions found in the {activeMarket} market.</p>
                <button onClick={() => setShowAddModal(true)} className="text-emerald-400 hover:text-emerald-300 font-bold underline">
                  Add your first stock
                </button>
              </div>
            ) : (
              Object.entries(sectorMap).map(([sector, stocks]) => (
                <SectorGroup 
                  key={sector} 
                  sector={sector} 
                  stocks={stocks} 
                  onRemoveStock={() => console.log('Remove')} 
                />
              ))
            )}
          </div>
        </div>
      </div>

      <AddStockModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        initialMarket={activeMarket}
      />

      <WatchlistDrawer
        isOpen={showWatchlist}
        onClose={() => setShowWatchlist(false)}
        activeMarket={activeMarket}
      />
    </div>
  );
};

export default StocksPage;
