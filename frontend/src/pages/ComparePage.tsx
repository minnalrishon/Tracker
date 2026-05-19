import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Loader2 } from 'lucide-react';
import { useCompareStore } from '../store/useCompareStore';
import { fundService } from '../api/fundService';
import type { FundDetails } from '../api/fundService';
import { calculateCAGR, getYearsBetween, parseDateString } from '../utils/calculations';

const ComparePage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedFunds, removeFund } = useCompareStore();
  const [fundsData, setFundsData] = useState<Record<number, FundDetails>>({});
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (selectedFunds.length === 0) return;

    const fetchAllData = async () => {
      setIsLoading(true);
      try {
        const results = await Promise.all(
          selectedFunds.map(f => fundService.getFundDetails(f.schemeCode))
        );
        const newData: Record<number, FundDetails> = {};
        results.forEach((res, i) => {
          newData[selectedFunds[i].schemeCode] = res;
        });
        setFundsData(newData);
      } catch (err) {
        console.error('Failed to load comparison data', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchAllData();
  }, [selectedFunds]);

  const computedMetrics = useMemo(() => {
    const metrics: Record<number, { cagr: string, age: string, latestNav: string }> = {};
    
    selectedFunds.forEach(fund => {
      const details = fundsData[fund.schemeCode];
      if (!details || !details.data || details.data.length < 2) {
        metrics[fund.schemeCode] = { cagr: 'N/A', age: 'N/A', latestNav: 'N/A' };
        return;
      }
      
      const chartData = [...details.data].reverse().map(item => ({
        date: item.date,
        value: parseFloat(item.nav),
        timestamp: parseDateString(item.date).getTime()
      }));

      const first = chartData[0];
      const last = chartData[chartData.length - 1];
      const years = getYearsBetween(new Date(first.timestamp), new Date(last.timestamp));
      
      let cagrStr = 'N/A';
      if (years >= 1) {
        cagrStr = calculateCAGR(first.value, last.value, years).toFixed(2) + '%';
      } else {
        cagrStr = (((last.value - first.value) / first.value) * 100).toFixed(2) + '% (Abs)';
      }

      metrics[fund.schemeCode] = {
        cagr: cagrStr,
        age: Math.round(years) + ' Years',
        latestNav: '₹' + last.value.toFixed(2)
      };
    });
    
    return metrics;
  }, [selectedFunds, fundsData]);

  if (selectedFunds.length === 0) {
    return (
      <div className="p-8 h-full flex flex-col items-center justify-center">
        <h2 className="text-2xl font-bold mb-4">No funds selected for comparison</h2>
        <button 
          onClick={() => navigate('/mutual-funds')}
          className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors"
        >
          Go to Discovery
        </button>
      </div>
    );
  }

  // Find max CAGR to highlight
  const cagrValues = selectedFunds.map(f => parseFloat(computedMetrics[f.schemeCode]?.cagr) || -999);
  const maxCagr = Math.max(...cagrValues);

  return (
    <div className="p-8 h-full overflow-y-auto custom-scrollbar">
      <button 
        onClick={() => navigate('/mutual-funds')}
        className="flex items-center text-slate-400 hover:text-emerald-400 mb-6 transition-colors w-fit"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Discovery
      </button>

      <h1 className="text-3xl font-bold mb-8">Fund Comparison</h1>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
        </div>
      ) : (
        <div className="overflow-x-auto pb-8 custom-scrollbar">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr>
                <th className="p-4 border-b border-slate-800 font-medium text-slate-400 w-[20%]">Metrics</th>
                {selectedFunds.map(fund => (
                  <th key={fund.schemeCode} className="p-4 border-b border-slate-800 w-[20%] align-top relative group">
                    <button 
                      onClick={() => removeFund(fund.schemeCode)}
                      className="absolute top-2 right-2 text-slate-500 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                      title="Remove from comparison"
                    >
                      &times; Remove
                    </button>
                    <div className="text-xl font-bold mb-1 pr-6 leading-tight" title={fund.cleanName}>{fund.cleanName}</div>
                    <div className="text-xs text-slate-500 font-normal">Code: {fund.schemeCode}</div>
                  </th>
                ))}
                {[...Array(4 - selectedFunds.length)].map((_, i) => (
                  <th key={`empty-th-${i}`} className="p-4 border-b border-slate-800 w-[20%] text-center text-slate-600 font-normal">
                    <div className="border border-dashed border-slate-700 rounded-lg py-4">
                      Empty Slot
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="p-4 border-b border-slate-800 text-slate-400">Category</td>
                {selectedFunds.map(fund => (
                  <td key={fund.schemeCode} className="p-4 border-b border-slate-800 font-medium">{fund.category}</td>
                ))}
                {[...Array(4 - selectedFunds.length)].map((_, i) => <td key={`empty-td1-${i}`} className="p-4 border-b border-slate-800"></td>)}
              </tr>
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="p-4 border-b border-slate-800 text-slate-400">Current NAV</td>
                {selectedFunds.map(fund => (
                  <td key={fund.schemeCode} className="p-4 border-b border-slate-800 font-mono">
                    {computedMetrics[fund.schemeCode]?.latestNav}
                  </td>
                ))}
                {[...Array(4 - selectedFunds.length)].map((_, i) => <td key={`empty-tdnav-${i}`} className="p-4 border-b border-slate-800"></td>)}
              </tr>
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="p-4 border-b border-slate-800 text-slate-400">Overall CAGR</td>
                {selectedFunds.map(fund => {
                  const cagrStr = computedMetrics[fund.schemeCode]?.cagr;
                  const cagrNum = parseFloat(cagrStr) || -999;
                  const isHighest = cagrNum === maxCagr && cagrNum !== -999 && selectedFunds.length > 1;
                  return (
                    <td key={fund.schemeCode} className="p-4 border-b border-slate-800 font-bold">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-bold ${isHighest ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'text-slate-300'}`}>
                        {cagrStr}
                        {isHighest && <Check className="w-3 h-3 ml-1" />}
                      </span>
                    </td>
                  )
                })}
                {[...Array(4 - selectedFunds.length)].map((_, i) => <td key={`empty-td2-${i}`} className="p-4 border-b border-slate-800"></td>)}
              </tr>
              <tr className="hover:bg-slate-800/30 transition-colors">
                <td className="p-4 border-b border-slate-800 text-slate-400">Fund Age (approx)</td>
                {selectedFunds.map(fund => (
                  <td key={fund.schemeCode} className="p-4 border-b border-slate-800">
                    {computedMetrics[fund.schemeCode]?.age}
                  </td>
                ))}
                {[...Array(4 - selectedFunds.length)].map((_, i) => <td key={`empty-td3-${i}`} className="p-4 border-b border-slate-800"></td>)}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ComparePage;
