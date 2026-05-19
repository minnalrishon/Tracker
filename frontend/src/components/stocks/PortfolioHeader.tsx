import React from 'react';
import { TrendingUp, TrendingDown, Globe, Landmark } from 'lucide-react';

interface PortfolioHeaderProps {
  indianTotal: number;
  indianPnl: number;
  globalTotal: number;
  globalPnl: number;
  conversionRate: number;
}

export const PortfolioHeader: React.FC<PortfolioHeaderProps> = ({
  indianTotal,
  indianPnl,
  globalTotal,
  globalPnl,
  conversionRate
}) => {
  const masterTotal = indianTotal + (globalTotal * conversionRate);
  const masterPnl = indianPnl + (globalPnl * conversionRate);
  
  const getPnlPercent = (pnl: number, total: number) => {
    const cost = total - pnl;
    if (cost <= 0) return '0.00';
    return ((pnl / cost) * 100).toFixed(2);
  };

  const masterPnlPercent = getPnlPercent(masterPnl, masterTotal);

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Master Total */}
      <div className="md:col-span-3 bg-slate-900/50 backdrop-blur-md border border-slate-800 rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl -mr-32 -mt-32" />
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center">
          <div>
            <p className="text-slate-400 text-sm font-medium uppercase tracking-wider mb-1">Master Net Worth</p>
            <h2 className="text-4xl md:text-5xl font-bold font-mono text-white">
              ₹{masterTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
            </h2>
          </div>
          <div className={`mt-4 md:mt-0 px-6 py-3 rounded-xl border flex items-center gap-3 ${masterPnl >= 0 ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-rose-500/10 border-rose-500/30 text-rose-400'}`}>
            {masterPnl >= 0 ? <TrendingUp className="w-6 h-6" /> : <TrendingDown className="w-6 h-6" />}
            <div className="flex flex-col">
              <span className="text-2xl font-bold font-mono text-white">
                {masterPnl >= 0 ? '+' : '-'}₹{Math.abs(masterPnl).toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </span>
              <span className="text-xs font-semibold uppercase opacity-80">
                {masterPnl >= 0 ? '+' : ''}{masterPnlPercent}% Total Gain
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Indian Portfolio */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors group">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-blue-500/10 rounded-lg">
            <Landmark className="w-5 h-5 text-blue-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Indian Market</h3>
        </div>
        <div className="font-mono text-2xl font-bold text-white mb-2">
          ₹{indianTotal.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
        </div>
        <div className={`text-sm font-bold flex items-center gap-1 ${indianPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {indianPnl >= 0 ? '+' : ''}{getPnlPercent(indianPnl, indianTotal)}%
          <span className="text-slate-500 font-normal ml-1">Profit/Loss</span>
        </div>
      </div>

      {/* Global Portfolio */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-xl p-6 hover:border-slate-700 transition-colors group">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-purple-500/10 rounded-lg">
            <Globe className="w-5 h-5 text-purple-400" />
          </div>
          <h3 className="font-semibold text-slate-200">Global Market</h3>
        </div>
        <div className="font-mono text-2xl font-bold text-white mb-2">
          ${globalTotal.toLocaleString('en-US', { maximumFractionDigits: 0 })}
        </div>
        <div className={`text-sm font-bold flex items-center gap-1 ${globalPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
          {globalPnl >= 0 ? '+' : ''}{getPnlPercent(globalPnl, globalTotal)}%
          <span className="text-slate-500 font-normal ml-1">Profit/Loss</span>
        </div>
      </div>

      {/* Conversion Rate Info */}
      <div className="bg-slate-900/40 backdrop-blur-md border border-slate-800 rounded-xl p-6 flex flex-col justify-center">
        <div className="text-xs text-slate-500 uppercase font-bold tracking-widest mb-1">Exchange Rate</div>
        <div className="text-slate-300 font-mono text-lg">
          1 USD = <span className="text-emerald-400">₹{conversionRate}</span>
        </div>
        <div className="text-[10px] text-slate-600 mt-2 italic">Real-time mock feed enabled</div>
      </div>
    </div>
  );
};
