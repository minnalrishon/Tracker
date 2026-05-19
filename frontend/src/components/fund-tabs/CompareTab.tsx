import React, { useState, useMemo, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Plus, X, Search, Loader2 } from 'lucide-react';
import { fundService } from '../../api/fundService';
import type { FundDetails, FundSummary } from '../../api/fundService';
import { getMetricForPeriod, calculateRollingReturns, calculateRiskMetrics, parseDateString } from '../../utils/calculations';

interface Props { currentFund: FundDetails; }

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#a855f7'];
const COMPARE_PERIODS = ['1D','1W','1M','3M','6M','YTD','1Y','3Y','5Y','7Y','10Y','SI'];
const ROLLING_WINDOWS = [1, 3, 5, 7, 10];

export const CompareTab: React.FC<Props> = ({ currentFund }) => {
  const [funds, setFunds] = useState<FundDetails[]>([currentFund]);
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState<FundSummary[]>([]);
  const [loadingCode, setLoadingCode] = useState<number | null>(null);
  const [subTab, setSubTab] = useState<'NAV' | 'Returns' | 'Risk' | 'Best/Worst' | 'Rolling'>('NAV');
  const [rollingWindow, setRollingWindow] = useState(3);
  const [riskFreeRate, setRiskFreeRate] = useState(6);

  // Search funds
  useEffect(() => {
    if (!searchQ.trim()) { setSearchResults([]); return; }
    const t = setTimeout(async () => {
      try { setSearchResults(await fundService.searchFunds(searchQ, 'All', 8)); } catch {}
    }, 400);
    return () => clearTimeout(t);
  }, [searchQ]);

  const addFund = async (summary: FundSummary) => {
    if (funds.length >= 4 || funds.some(f => f.meta.scheme_code === summary.schemeCode)) return;
    setLoadingCode(summary.schemeCode);
    try {
      const details = await fundService.getFundDetails(summary.schemeCode);
      setFunds(prev => [...prev, details]);
    } catch {}
    setLoadingCode(null);
    setSearchQ('');
    setSearchResults([]);
  };

  const removeFund = (code: number) => {
    if (funds[0].meta.scheme_code === code) return; // can't remove primary
    setFunds(prev => prev.filter(f => f.meta.scheme_code !== code));
  };

  // Build rebased NAV chart data (common date range, rebase to 100)
  const navChartData = useMemo(() => {
    if (funds.length < 1) return [];
    // Find common start: latest "oldest" date among all funds
    const oldestDates = funds.map(f => parseDateString(f.data[f.data.length - 1].date).getTime());
    const commonStart = Math.max(...oldestDates);

    // For each fund, get data >= commonStart, oldest first
    const perFund = funds.map(f => {
      const pts = [...f.data].reverse().filter(p => parseDateString(p.date).getTime() >= commonStart);
      const baseNav = pts.length > 0 ? parseFloat(pts[0].nav) : 1;
      return pts.map(p => ({ date: p.date, rebased: (parseFloat(p.nav) / baseNav) * 100 }));
    });

    // Merge by date (sample from first fund's dates)
    return perFund[0].map((pt, i) => {
      const row: Record<string, any> = { date: pt.date };
      funds.forEach((_f, fi) => {
        const match = perFund[fi][i];
        row[`fund_${fi}`] = match ? parseFloat(match.rebased.toFixed(2)) : undefined;
      });
      return row;
    }).filter((_, i) => i % 3 === 0); // sample every 3 points for performance
  }, [funds]);

  // Returns comparison
  const returnsData = useMemo(() => COMPARE_PERIODS.map(p => {
    const row: Record<string, any> = { period: p };
    funds.forEach((f, i) => { row[`f${i}`] = getMetricForPeriod(f.data, p); });
    return row;
  }), [funds]);

  // Risk metrics
  const riskData = useMemo(() => funds.map(f => ({
    name: f.meta.scheme_name, ...calculateRiskMetrics(f.data, riskFreeRate)
  })), [funds, riskFreeRate]);

  // Rolling compare
  const rollingData = useMemo(() => {
    const perFund = funds.map(f => calculateRollingReturns(f.data, rollingWindow));
    if (perFund.every(s => s.data.length === 0)) return [];
    const maxLen = Math.max(...perFund.map(s => s.data.length));
    return Array.from({ length: maxLen }, (_, i) => {
      const row: Record<string, any> = { date: perFund[0].data[i]?.date ?? '' };
      perFund.forEach((s, fi) => { row[`fund_${fi}`] = s.data[i]?.cagr ?? undefined; });
      return row;
    }).filter((_, i) => i % 3 === 0);
  }, [funds, rollingWindow]);

  // Best/Worst compare
  const BWPERIODS = [3,5,7,10];
  const bwData = useMemo(() => BWPERIODS.map(y => ({
    label: `${y}Y ROLLING CAGR`,
    stats: funds.map(f => ({ name: f.meta.scheme_name.replace(/ - Direct Plan - Growth| - Growth Option - Direct Plan/gi,''), ...calculateRollingReturns(f.data, y) }))
  })), [funds]);

  const shortName = (f: FundDetails) => f.meta.scheme_name.replace(/ - Direct Plan - Growth| - Growth Option - Direct Plan/gi,'').slice(0, 28) + '...';

  return (
    <div className="space-y-4">
      {/* Fund chips + search */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {funds.map((f, i) => (
            <div key={f.meta.scheme_code} className="flex items-center gap-1.5 bg-[#0f172a] border border-slate-700 rounded-full px-3 py-1.5 text-xs text-slate-200">
              <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: COLORS[i] }} />
              <span className="max-w-[160px] truncate">{f.meta.scheme_name.slice(0, 30)}...</span>
              {i > 0 && <button onClick={() => removeFund(f.meta.scheme_code)} className="text-slate-500 hover:text-red-400 ml-1"><X className="w-3 h-3" /></button>}
            </div>
          ))}
          {funds.length < 4 && (
            <button className="flex items-center gap-1 text-blue-400 text-xs hover:text-blue-300 transition-colors">
              <Plus className="w-3 h-3" /> Add another
            </button>
          )}
        </div>
        {/* Search */}
        {funds.length < 4 && (
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-500" />
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)} placeholder="Search schemes to add..."
              className="w-full max-w-sm bg-[#0f172a] border border-slate-700 rounded px-8 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500" />
            {searchResults.length > 0 && (
              <div className="absolute top-full left-0 mt-1 z-50 bg-[#0f172a] border border-slate-700 rounded-lg w-80 max-h-48 overflow-y-auto shadow-xl">
                {searchResults.map(r => (
                  <button key={r.schemeCode} onClick={() => addFund(r)}
                    className="w-full px-4 py-2.5 text-left text-xs text-slate-300 hover:bg-slate-800 flex items-center justify-between">
                    <span className="truncate pr-2">{r.schemeName}</span>
                    {loadingCode === r.schemeCode ? <Loader2 className="w-3 h-3 animate-spin text-blue-400 flex-shrink-0" /> : <Plus className="w-3 h-3 text-slate-500 flex-shrink-0" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Sub-tabs */}
      <div className="flex gap-2 flex-wrap">
        {(['NAV','Returns','Risk','Best/Worst','Rolling'] as const).map(t => (
          <button key={t} onClick={() => setSubTab(t)}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${subTab === t ? 'bg-blue-600 text-white' : 'bg-[#1E293B] text-slate-400 hover:text-white'}`}>
            {t}
          </button>
        ))}
      </div>

      {/* NAV */}
      {subTab === 'NAV' && (
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
          <div className="text-xs text-slate-400 font-semibold tracking-wider mb-1">NAV (REBASED TO 100)</div>
          <div className="text-xs text-slate-500 mb-4">Common range across all selected funds</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={navChartData}>
                <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} minTickGap={80} />
                <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => v.toFixed(0)} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                  formatter={(v: any, name: any) => [Number(v).toFixed(1), name]} />
                <Legend wrapperStyle={{ fontSize: 10, color: '#94a3b8' }} />
                {funds.map((f, i) => (
                  <Line key={i} type="monotone" dataKey={`fund_${i}`} name={shortName(f)} stroke={COLORS[i]} dot={false} strokeWidth={1.5} connectNulls />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Returns */}
      {subTab === 'Returns' && (
        <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-800">
                <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500">PERIOD</th>
                {funds.map((f, i) => (
                  <th key={i} className="px-6 py-3 text-right text-xs font-semibold" style={{ color: COLORS[i] }}>
                    ● {shortName(f)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {returnsData.map(row => (
                <tr key={row.period} className="hover:bg-slate-800/20">
                  <td className="px-6 py-3 font-medium text-slate-300">{row.period}</td>
                  {funds.map((_, i) => {
                    const m = row[`f${i}`]; const v = m?.value;
                    const col = v === null ? 'text-slate-500' : v > 0 ? 'text-emerald-400' : 'text-red-400';
                    return <td key={i} className={`px-6 py-3 text-right font-semibold ${col}`}>{v !== null && v !== undefined ? `${v > 0 ? '+' : ''}${v.toFixed(2)}%` : '-'}</td>;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Risk */}
      {subTab === 'Risk' && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 text-sm text-slate-300">
            <span>Risk-free rate (%)</span>
            <input type="number" value={riskFreeRate} step={0.5} min={0} max={20} onChange={e => setRiskFreeRate(Number(e.target.value))}
              className="w-20 bg-[#111827] border border-slate-700 rounded px-2 py-1 text-xs focus:outline-none focus:border-blue-500" />
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500">SCHEME</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">ANNUALISED VOLATILITY</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">MAX DRAWDOWN</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">SHARPE RATIO</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {riskData.map((r, i) => (
                  <tr key={i} className="hover:bg-slate-800/20">
                    <td className="px-6 py-4 text-slate-200 text-sm">
                      <span className="w-2 h-2 rounded-full inline-block mr-2" style={{ backgroundColor: COLORS[i] }} />
                      {r.name}
                    </td>
                    <td className="px-6 py-4 text-right">{r.annualizedVolatility.toFixed(2)}%</td>
                    <td className={`px-6 py-4 text-right font-medium ${r.maxDrawdown < 0 ? 'text-red-400' : 'text-slate-300'}`}>{r.maxDrawdown.toFixed(2)}%</td>
                    <td className="px-6 py-4 text-right text-slate-200">{r.sharpeRatio.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Best/Worst */}
      {subTab === 'Best/Worst' && (
        <div className="space-y-6">
          {bwData.map(({ label, stats }) => (
            <div key={label} className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-3 border-b border-slate-800 text-xs font-semibold text-slate-400 tracking-wider">{label}</div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-800">
                    <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500">SCHEME</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">BEST</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">MEDIAN</th>
                    <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500">WORST</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {stats.map((s, i) => (
                    <tr key={i} className="hover:bg-slate-800/20">
                      <td className="px-6 py-3 text-slate-200">
                        <span className="w-2 h-2 rounded-full inline-block mr-2" style={{ backgroundColor: COLORS[i] }} />
                        {s.name}
                      </td>
                      <td className="px-6 py-3 text-right font-semibold text-emerald-400">{s.windows > 0 ? `${s.max.toFixed(2)}%` : '-'}</td>
                      <td className="px-6 py-3 text-right text-slate-300">{s.windows > 0 ? `${s.median.toFixed(2)}%` : '-'}</td>
                      <td className={`px-6 py-3 text-right font-semibold ${s.min < 0 ? 'text-red-400' : 'text-slate-300'}`}>{s.windows > 0 ? `${s.min.toFixed(2)}%` : '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}

      {/* Rolling */}
      {subTab === 'Rolling' && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {ROLLING_WINDOWS.map(w => (
              <button key={w} onClick={() => setRollingWindow(w)}
                className={`px-3 py-1 rounded text-xs font-medium transition-colors ${rollingWindow === w ? 'bg-blue-600 text-white' : 'bg-[#1E293B] text-slate-400 hover:text-white'}`}>
                {w}Y
              </button>
            ))}
          </div>
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rollingData}>
                  <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} minTickGap={80} />
                  <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${v.toFixed(0)}%`} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    formatter={(v: any, name: any) => [`${Number(v).toFixed(2)}%`, name]} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  {funds.map((f, i) => (
                    <Line key={i} type="monotone" dataKey={`fund_${i}`} name={shortName(f)} stroke={COLORS[i]} dot={false} strokeWidth={1.5} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
