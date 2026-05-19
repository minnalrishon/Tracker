import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Folder, FolderOpen } from 'lucide-react';
import { StockRow } from './StockRow';
import type { StockHolding } from '../../api/stockService';

interface SectorGroupProps {
  sector: string;
  stocks: StockHolding[];
  onRemoveStock: (ticker: string) => void;
}

export const SectorGroup: React.FC<SectorGroupProps> = ({ sector, stocks, onRemoveStock }) => {
  const [isExpanded, setIsExpanded] = useState(true);

  // Calculate cumulative P&L
  const totalCost = stocks.reduce((sum, s) => sum + (s.quantity * s.buyPrice), 0);
  const totalValue = stocks.reduce((sum, s) => sum + (s.quantity * s.currentPrice), 0);
  const totalPnl = totalValue - totalCost;
  const isPositive = totalPnl >= 0;

  return (
    <div className={`mb-6 border rounded-2xl overflow-hidden transition-all duration-500 ${
      isPositive 
        ? 'border-emerald-500/20 bg-emerald-500/5 shadow-[0_0_20px_rgba(16,185,129,0.05)]' 
        : 'border-rose-500/20 bg-rose-500/5 shadow-[0_0_20px_rgba(244,63,94,0.05)]'
    }`}>
      {/* Accordion Header */}
      <button 
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-white/5 transition-colors"
      >
        <div className="flex items-center gap-4">
          <div className={`p-2.5 rounded-xl ${isPositive ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
            {isExpanded ? <FolderOpen className="w-5 h-5" /> : <Folder className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="font-bold text-white text-lg tracking-tight uppercase">{sector}</h3>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
              {stocks.length} Holdings
            </span>
          </div>
        </div>

        <div className="flex items-center gap-8">
          <div className="flex flex-col items-end">
            <span className="text-[10px] text-slate-500 uppercase font-bold">Sector P&L</span>
            <div className={`font-mono font-bold text-lg ${isPositive ? 'text-emerald-400' : 'text-rose-400'}`}>
              {isPositive ? '+' : ''}₹{totalPnl.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </div>
          </div>
          <ChevronDown className={`w-5 h-5 text-slate-600 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
        </div>
      </button>

      {/* Stocks List */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="px-5 pb-5 pt-1 border-t border-slate-800/30">
              <div className="mt-4 space-y-2">
                {stocks.map((stock, idx) => (
                  <motion.div
                    key={stock.ticker}
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: idx * 0.05 }}
                  >
                    <StockRow 
                      {...stock} 
                      onRemove={() => onRemoveStock(stock.ticker)}
                    />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
