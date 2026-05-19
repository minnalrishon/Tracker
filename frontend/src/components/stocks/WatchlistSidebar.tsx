import React from 'react';
import { Heart, Globe, Landmark, Trash2, PlusCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface WatchlistItem {
  ticker: string;
  name: string;
  market: 'indian' | 'global';
  price: number;
  change: number;
}

interface WatchlistSidebarProps {
  items: WatchlistItem[];
  onRemove: (ticker: string) => void;
  onAddClick: () => void;
}

export const WatchlistSidebar: React.FC<WatchlistSidebarProps> = ({ items, onRemove, onAddClick }) => {
  const indianItems = items.filter(i => i.market === 'indian');
  const globalItems = items.filter(i => i.market === 'global');

  const Section = ({ title, list, icon: Icon }: { title: string, list: WatchlistItem[], icon: any }) => (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-4 px-2">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-slate-500" />
          <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-[0.2em]">{title}</h4>
        </div>
        <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-mono">
          {list.length}
        </span>
      </div>
      
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {list.map((item) => (
            <motion.div
              key={item.ticker}
              layout
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="group relative bg-slate-800/40 border border-slate-800 p-3 rounded-xl hover:border-slate-700 transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start mb-1">
                <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors uppercase">{item.ticker}</span>
                <span className={`text-[10px] font-mono font-bold ${item.change >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {item.change >= 0 ? '+' : ''}{item.change.toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[10px] text-slate-500 truncate max-w-[100px]">{item.name}</span>
                <span className="text-xs font-mono text-slate-300">
                  {item.market === 'indian' ? '₹' : '$'}{item.price.toLocaleString()}
                </span>
              </div>

              {/* Swipe/Click to Delete UI */}
              <button
                onClick={(e) => { e.stopPropagation(); onRemove(item.ticker); }}
                className="absolute -right-2 -top-2 p-1.5 bg-rose-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all hover:scale-110 shadow-lg z-20"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );

  return (
    <div className="w-80 border-l border-slate-800 bg-slate-900/50 backdrop-blur-xl h-full flex flex-col">
      <div className="p-6 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="w-5 h-5 text-red-500 fill-red-500" />
          <h3 className="text-sm font-bold text-white uppercase tracking-widest">Watchlist</h3>
        </div>
        <button 
          onClick={onAddClick}
          className="p-1.5 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 rounded-lg transition-all"
        >
          <PlusCircle className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        <Section title="Indian Watchlist" list={indianItems} icon={Landmark} />
        <Section title="Global Watchlist" list={globalItems} icon={Globe} />

        {items.length === 0 && (
          <div className="flex flex-col items-center justify-center h-64 text-center p-6">
            <div className="p-4 bg-slate-800/50 rounded-full mb-4">
              <Heart className="w-8 h-8 text-slate-700" />
            </div>
            <p className="text-sm text-slate-500">Your watchlist is empty. Add tickers to start tracking.</p>
          </div>
        )}
      </div>
    </div>
  );
};
