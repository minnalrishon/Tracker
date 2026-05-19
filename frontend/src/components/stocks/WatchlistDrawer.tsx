import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, X } from 'lucide-react';
import { useStockStore } from '../../store/useStockStore';

interface WatchlistDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeMarket: 'indian' | 'global';
}

export const WatchlistDrawer: React.FC<WatchlistDrawerProps> = ({ isOpen, onClose, activeMarket }) => {
  const { allStocks, indianWatchlist, globalWatchlist, toggleWatchlist } = useStockStore();

  const watchlistTickers = activeMarket === 'indian' ? indianWatchlist : globalWatchlist;
  
  const watchlistStocks = allStocks.filter(s => 
    s.market === activeMarket && watchlistTickers.includes(s.ticker)
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
            className="fixed right-0 top-0 bottom-0 w-96 bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/10 rounded-lg">
                  <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-sm font-bold text-white uppercase tracking-widest">Smart Watchlist</h3>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
                    {activeMarket === 'indian' ? 'Indian Market' : 'Global Market'}
                  </span>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="p-2 text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-3">
              <AnimatePresence mode="popLayout">
                {watchlistStocks.map(stock => (
                  <motion.div
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    key={stock.ticker}
                    className="group bg-slate-800/40 border border-slate-800 rounded-xl p-4 hover:border-slate-700 transition-all cursor-pointer relative overflow-hidden"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex flex-col">
                        <span className="font-bold text-white uppercase group-hover:text-emerald-400 transition-colors">{stock.ticker}</span>
                        <span className="text-[10px] text-slate-400 truncate max-w-[150px]">{stock.name}</span>
                      </div>
                      <span className="font-mono font-bold text-slate-300">
                        {stock.market === 'indian' ? '₹' : '$'}{stock.price.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex justify-between items-center mt-3">
                      <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-1 bg-slate-800 text-slate-400 rounded">
                        {stock.sector}
                      </span>
                      
                      <button 
                        onClick={(e) => { e.stopPropagation(); toggleWatchlist(stock.ticker, stock.market); }}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                        title="Remove from watchlist"
                      >
                        <Heart className="w-4 h-4 fill-rose-500" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

              {watchlistStocks.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center p-8 opacity-50">
                  <Heart className="w-12 h-12 text-slate-700 mb-4" />
                  <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-2">Watchlist Empty</p>
                  <p className="text-xs text-slate-500">Click the heart icon on any stock to track it here.</p>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
