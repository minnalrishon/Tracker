import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';
import { ArrowLeft, Loader2, Info, Heart } from 'lucide-react';
import { fundService } from '../api/fundService';
import type { FundSummary, FundDetails } from '../api/fundService';
import { getMetricForPeriod, getSimulatedSipXirr, parseDateString } from '../utils/calculations';
import { RollingTab } from '../components/fund-tabs/RollingTab';
import { BestWorstTab } from '../components/fund-tabs/BestWorstTab';
import { AnnualTab } from '../components/fund-tabs/AnnualTab';
import { SipCalcTab } from '../components/fund-tabs/SipCalcTab';
import { CompareTab } from '../components/fund-tabs/CompareTab';

const TABS = ['Overview', 'Returns', 'Rolling', 'Best / Worst', 'Annual', 'SIP Calc', 'Compare', 'Rankings', 'Watchlist'];
const PERIODS = ['1D', '1W', '1M', '3M', '6M', 'YTD', '1Y', '3Y', '5Y', '7Y', '10Y', 'SI'];
const CHART_TFS = ['1M', '3M', '6M', 'YTD', '1Y', '3Y', '5Y', '7Y', '10Y', 'All'];

export const FundDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [fundDetails, setFundDetails] = useState<FundDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('Overview');
  const [chartTf, setChartTf] = useState('3Y');
  const [inWatchlist, setInWatchlist] = useState(false);
  const [watchlistFunds, setWatchlistFunds] = useState<FundSummary[]>([]);
  const [isToggling, setIsToggling] = useState(false);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    fundService.getFundDetails(parseInt(id))
      .then(details => {
        setFundDetails(details);
        // Check if in watchlist
        fundService.getWatchlist().then(list => {
          setWatchlistFunds(list);
          setInWatchlist(list.some(f => f.schemeCode === details.meta.scheme_code));
        });
      })
      .catch(() => setError('Failed to load fund details.'))
      .finally(() => setIsLoading(false));
  }, [id]);

  const toggleWatchlist = async () => {
    if (!fundDetails || isToggling) return;
    setIsToggling(true);
    try {
      const { action } = await fundService.toggleWatchlist(fundDetails.meta.scheme_code);
      console.log('Watchlist action:', action);
      setInWatchlist(action === 'added');
      // Refresh list
      const list = await fundService.getWatchlist();
      setWatchlistFunds(list);
    } catch (err) {
      console.error('Watchlist toggle failed:', err);
      alert('Failed to update watchlist. Are you logged in?');
    } finally {
      setIsToggling(false);
    }
  };

  const metrics = useMemo(() => {
    if (!fundDetails) return {} as Record<string, { value: number | null; isCagr: boolean }>;
    const result: Record<string, { value: number | null; isCagr: boolean }> = {};
    PERIODS.forEach(p => { result[p] = getMetricForPeriod(fundDetails.data, p); });
    return result;
  }, [fundDetails]);

  const sipXirr = useMemo(() => fundDetails ? getSimulatedSipXirr(fundDetails.data) : null, [fundDetails]);

  const chartData = useMemo(() => {
    if (!fundDetails) return [];
    let pts = [...fundDetails.data].reverse().map(p => ({ date: p.date, value: parseFloat(p.nav), timestamp: parseDateString(p.date).getTime() }));
    if (pts.length === 0) return [];
    const latest = new Date(pts[pts.length - 1].timestamp);
    const cut = new Date(latest);
    if (chartTf === '1M') cut.setMonth(latest.getMonth() - 1);
    else if (chartTf === '3M') cut.setMonth(latest.getMonth() - 3);
    else if (chartTf === '6M') cut.setMonth(latest.getMonth() - 6);
    else if (chartTf === 'YTD') cut.setMonth(0, 1);
    else if (chartTf === '1Y') cut.setFullYear(latest.getFullYear() - 1);
    else if (chartTf === '3Y') cut.setFullYear(latest.getFullYear() - 3);
    else if (chartTf === '5Y') cut.setFullYear(latest.getFullYear() - 5);
    else if (chartTf === '7Y') cut.setFullYear(latest.getFullYear() - 7);
    else if (chartTf === '10Y') cut.setFullYear(latest.getFullYear() - 10);
    if (chartTf !== 'All') pts = pts.filter(p => p.timestamp >= cut.getTime());
    return pts;
  }, [fundDetails, chartTf]);

  if (isLoading) return <div className="flex h-full items-center justify-center bg-[#0B1120]"><Loader2 className="w-10 h-10 animate-spin text-blue-500" /></div>;
  if (error || !fundDetails) return (
    <div className="p-8 bg-[#0B1120] h-full text-white">
      <button onClick={() => navigate('/mutual-funds')} className="text-blue-500 mb-4">&larr; Back</button>
      <div className="text-red-500">{error || 'Fund not found'}</div>
    </div>
  );

  const renderMetricValue = (val: number | null, isAbsolute: boolean = false) => {
    if (val === null) return <span className="text-slate-500">-</span>;
    const colorClass = val > 0 ? 'text-emerald-400' : val < 0 ? 'text-red-400' : 'text-slate-300';
    return (
      <div className="flex flex-col">
        <span className={`${colorClass} font-medium text-[13px]`}>{val > 0 ? '+' : ''}{val.toFixed(2)}%</span>
        <span className="text-[10px] text-slate-500 uppercase">{isAbsolute ? 'absolute' : 'CAGR'}</span>
      </div>
    );
  };

  return (
    <div className="min-h-full bg-[#0B1120] text-slate-200 font-sans overflow-y-auto custom-scrollbar">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-6">
        {/* Back */}
        <div className="flex items-center text-sm text-slate-400 mb-4 cursor-pointer hover:text-white w-fit" onClick={() => navigate('/mutual-funds')}>
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </div>

        {/* Header */}
        <div className="bg-[#111827] border border-slate-800 rounded-xl p-6 mb-4 relative">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-white mb-3 pr-12">{fundDetails.meta.scheme_name}</h1>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="text-blue-400 font-medium">{fundDetails.meta.fund_house}</span>
                <span className="text-slate-400">{fundDetails.meta.scheme_category}</span>
                <span className="text-slate-500">#{fundDetails.meta.scheme_code}</span>
              </div>
            </div>
            <button 
              onClick={toggleWatchlist}
              disabled={isToggling}
              className={`p-2.5 rounded-full border transition-all duration-300 ${inWatchlist ? 'bg-red-500/10 border-red-500/50 text-red-500' : 'bg-slate-800/50 border-slate-700 text-slate-500 hover:text-red-400'}`}
              title={inWatchlist ? "Remove from watchlist" : "Add to watchlist"}
            >
              <Heart className={`w-6 h-6 transition-transform ${inWatchlist ? 'fill-red-500 scale-110' : 'scale-100'} ${isToggling ? 'opacity-50 animate-pulse' : ''}`} />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto custom-scrollbar border-b border-slate-800 mb-4 pb-px">
          {TABS.map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${activeTab === tab ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-slate-200'}`}>
              {tab}
            </button>
          ))}
        </div>

        {/* Metrics Strip */}
        <div className="flex overflow-x-auto custom-scrollbar gap-2 mb-6 pb-2">
          {PERIODS.map(p => (
            <div key={p} className="flex-shrink-0 bg-[#111827] border border-slate-800 rounded-lg p-3 min-w-[80px] flex flex-col items-center justify-center text-center">
              <span className="text-xs text-blue-400 font-semibold mb-1">{p}</span>
              {renderMetricValue(metrics[p]?.value ?? null, !metrics[p]?.isCagr)}
            </div>
          ))}
          {sipXirr !== null && (
            <div className="flex-shrink-0 bg-[#111827] border border-slate-800 rounded-lg p-3 min-w-[100px] flex flex-col items-center justify-center text-center">
              <span className="text-xs text-blue-400 font-semibold mb-1">SIP SI</span>
              <span className="text-emerald-400 font-medium text-[13px]">+{sipXirr.toFixed(2)}%</span>
              <span className="text-[10px] text-slate-500 uppercase">₹10K/mo XIRR</span>
            </div>
          )}
        </div>

        {/* ─── Overview ─── */}
        {activeTab === 'Overview' && (
          <div className="space-y-6">
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
              <div className="text-xs font-semibold text-slate-400 tracking-wider mb-4">NAV HISTORY</div>
              <div className="flex flex-wrap gap-2 mb-6">
                {CHART_TFS.map(tf => (
                  <button key={tf} onClick={() => setChartTf(tf)}
                    className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${chartTf === tf ? 'bg-blue-600 text-white' : 'bg-[#1E293B] text-slate-400 hover:text-slate-200'}`}>
                    {tf}
                  </button>
                ))}
              </div>
              <div className="w-full h-[400px]">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorNav" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" stroke="#475569" fontSize={11} tickLine={false} axisLine={false} minTickGap={50} />
                      <YAxis stroke="#475569" fontSize={11} tickLine={false} axisLine={false} domain={['auto', 'auto']} tickFormatter={v => v.toFixed(1)} />
                      <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px', color: '#f8fafc' }}
                        itemStyle={{ color: '#3b82f6', fontWeight: 600 }}
                        formatter={(v: any) => [Number(v).toFixed(2), 'NAV']} />
                      <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorNav)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : <div className="flex h-full items-center justify-center text-slate-500">Not enough data</div>}
              </div>
            </div>
            {/* Fund Profile */}
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
              <div className="text-xs font-semibold text-slate-400 tracking-wider mb-6">FUND PROFILE</div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pb-6 border-b border-slate-800">
                {[['SHARPE (3Y)','1.04'],['SORTINO (3Y)','0.98'],['MAX DRAWDOWN','-31.20%'],['VOLATILITY (3Y)','9.79%']].map(([k,v]) => (
                  <div key={k}><div className="text-xs text-slate-400 mb-1">{k}</div><div className={`font-semibold text-lg ${k === 'MAX DRAWDOWN' ? 'text-red-400' : ''}`}>{v}</div></div>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6">
                <div>
                  <div className="text-xs text-slate-400 mb-1">FUND MANAGER(S)</div>
                  <div className="text-sm font-medium text-slate-200">{fundDetails.meta.fund_house} Fund Management Team</div>
                </div>
                <div>
                  <div className="text-xs text-slate-400 mb-1 flex items-center gap-1">FUND RATING <Info className="w-3 h-3" /></div>
                  <div className="text-sm mb-1 text-slate-300">★★★★☆ <span className="text-xs text-slate-500">as of Today</span></div>
                  <div className="text-xs text-slate-400">CRISIL: <span className="text-blue-400">Very High Risk</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── Returns ─── */}
        {activeTab === 'Returns' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { title: 'ABSOLUTE RETURNS', periods: ['1D','1W','1M','3M','6M','YTD','1Y'] },
              { title: 'ANNUALISED (CAGR)', periods: ['3Y','5Y','7Y','10Y','SI'] },
            ].map(({ title, periods }) => (
              <div key={title} className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-800 text-xs font-semibold text-slate-400 tracking-wider">{title}</div>
                <div className="divide-y divide-slate-800/50">
                  {periods.map(p => {
                    const v = metrics[p]?.value;
                    const col = v && v > 0 ? 'text-emerald-400' : v && v < 0 ? 'text-red-400' : 'text-slate-300';
                    return (
                      <div key={p} className="flex justify-between px-6 py-4 text-sm hover:bg-slate-800/20 transition-colors">
                        <span className="font-medium text-slate-200">{p}</span>
                        <span className={`font-semibold ${col}`}>{v !== null && v !== undefined ? `${v > 0 ? '+' : ''}${v.toFixed(2)}%` : '-'}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ─── Rolling ─── */}
        {activeTab === 'Rolling' && <RollingTab navData={fundDetails.data} />}

        {/* ─── Best / Worst ─── */}
        {activeTab === 'Best / Worst' && <BestWorstTab navData={fundDetails.data} />}

        {/* ─── Annual ─── */}
        {activeTab === 'Annual' && <AnnualTab navData={fundDetails.data} />}

        {/* ─── SIP Calc ─── */}
        {activeTab === 'SIP Calc' && <SipCalcTab navData={fundDetails.data} />}

        {/* ─── Compare ─── */}
        {activeTab === 'Compare' && <CompareTab currentFund={fundDetails} />}

        {/* ─── Watchlist ─── */}
        {activeTab === 'Watchlist' && (
          <div className="space-y-4">
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
              <h3 className="text-lg font-bold text-white mb-4">Your Watchlist</h3>
              {watchlistFunds.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <Heart className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p>Your watchlist is empty.</p>
                  <p className="text-sm">Click the heart icon in the header to add funds.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {watchlistFunds.map(f => (
                    <div 
                      key={f.schemeCode}
                      onClick={() => { navigate(`/mutual-funds/${f.schemeCode}`); setActiveTab('Overview'); }}
                      className="bg-[#0B1120] border border-slate-800 p-4 rounded-xl cursor-pointer hover:border-blue-500/50 transition-colors group"
                    >
                      <div className="text-xs text-blue-400 font-bold mb-1 uppercase tracking-wider">{f.category}</div>
                      <div className="text-sm font-semibold text-white group-hover:text-blue-400 transition-colors line-clamp-2 h-10 mb-2">{f.schemeName}</div>
                      <div className="flex justify-between items-center text-[11px] text-slate-500 border-t border-slate-800 pt-3">
                        <span>CODE: {f.schemeCode}</span>
                        <span className="text-blue-500 font-medium">View Analysis &rarr;</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Placeholder tabs ─── */}
        {activeTab === 'Rankings' && (
          <div className="flex flex-col items-center justify-center py-20 bg-[#111827] border border-slate-800 rounded-xl">
            <h3 className="text-xl font-medium text-slate-300 mb-2">{activeTab}</h3>
            <p className="text-slate-500 text-sm">This section is under development.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FundDetailPage;
