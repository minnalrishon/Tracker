import React from 'react';
import { Eye, Trash2, ArrowUpRight, ArrowDownRight, Heart } from 'lucide-react';
import { useStockStore } from '../../store/useStockStore';

interface StockRowProps {
  ticker: string;
  name: string;
  market: 'indian' | 'global';
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  onRemove?: () => void;
  onViewChart?: () => void;
}

export const StockRow: React.FC<StockRowProps> = ({
  ticker,
  name,
  market,
  quantity,
  buyPrice,
  currentPrice,
  onRemove,
  onViewChart
}) => {
  const { indianWatchlist, globalWatchlist, toggleWatchlist } = useStockStore();
  const isSaved = market === 'indian' ? indianWatchlist.includes(ticker) : globalWatchlist.includes(ticker);

  const costValue = quantity * buyPrice;
  const currentValue = quantity * currentPrice;
  const pnl = currentValue - costValue;
  const pnlPercent = costValue !== 0 ? (pnl / costValue) * 100 : 0;
  const isProfit = pnl >= 0;

  return (
    <div className="group flex items-center justify-between p-4 bg-slate-800/30 hover:bg-slate-800/60 border border-slate-700/50 rounded-xl transition-all duration-300 mb-2">
      <div className="flex items-center gap-4 flex-1">
        <button 
          onClick={(e) => { e.stopPropagation(); toggleWatchlist(ticker, market); }}
          className="focus:outline-none"
        >
          <Heart className={`w-4 h-4 transition-all ${isSaved ? 'text-rose-500 fill-rose-500' : 'text-slate-600 hover:text-rose-400 opacity-0 group-hover:opacity-100'}`} />
        </button>
        <div className="flex flex-col">
          <span className="text-sm font-bold text-white group-hover:text-emerald-400 transition-colors uppercase tracking-tight">{ticker}</span>
          <span className="text-[10px] text-slate-500 font-medium truncate max-w-[120px]">{name}</span>
        </div>
      </div>

      <div className="flex items-center gap-8 flex-[3] justify-end">
        {/* Quantity & Buy Price */}
        <div className="hidden lg:flex flex-col items-end min-w-[80px]">
          <span className="text-[10px] text-slate-500 uppercase font-bold">Holdings</span>
          <span className="text-xs font-mono text-slate-300">{quantity} @ ₹{buyPrice.toFixed(1)}</span>
        </div>

        {/* Current Value */}
        <div className="flex flex-col items-end min-w-[100px]">
          <span className="text-[10px] text-slate-500 uppercase font-bold">Market Value</span>
          <span className="text-sm font-mono font-bold text-white">₹{currentValue.toLocaleString('en-IN', { maximumFractionDigits: 1 })}</span>
        </div>

        {/* P&L */}
        <div className="flex flex-col items-end min-w-[100px]">
          <span className="text-[10px] text-slate-500 uppercase font-bold">Total Returns</span>
          <div className={`flex items-center gap-1 font-mono text-sm font-bold ${isProfit ? 'text-emerald-400' : 'text-rose-400'}`}>
            {isProfit ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
            {isProfit ? '+' : ''}{pnlPercent.toFixed(2)}%
          </div>
          <div className={`text-[10px] font-mono ${isProfit ? 'text-emerald-500/70' : 'text-rose-500/70'}`}>
            {isProfit ? '+' : ''}₹{Math.abs(pnl).toLocaleString('en-IN', { maximumFractionDigits: 1 })}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 ml-6 opacity-0 group-hover:opacity-100 transition-opacity">
        <button 
          onClick={onViewChart}
          className="p-2 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-colors"
          title="View Chart"
        >
          <Eye className="w-4 h-4" />
        </button>
        <button 
          onClick={onRemove}
          className="p-2 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors"
          title="Remove"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
