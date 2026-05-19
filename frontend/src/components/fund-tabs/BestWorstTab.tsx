import React, { useMemo } from 'react';
import type { NavPoint } from '../../api/fundService';
import { calculateRollingReturns } from '../../utils/calculations';

interface Props { navData: NavPoint[]; }

const PERIODS = [
  { label: '3Y ROLLING CAGR', years: 3 },
  { label: '5Y ROLLING CAGR', years: 5 },
  { label: '7Y ROLLING CAGR', years: 7 },
  { label: '10Y ROLLING CAGR', years: 10 },
];

const fmtDate = (d: string) => {
  if (!d) return '-';
  const parts = d.split('-');
  if (parts.length === 3) {
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return `${parseInt(parts[0])} ${months[parseInt(parts[1])-1]} ${parts[2]}`;
  }
  return d;
};

export const BestWorstTab: React.FC<Props> = ({ navData }) => {
  const stats = useMemo(() => PERIODS.map(p => ({ ...p, s: calculateRollingReturns(navData, p.years) })), [navData]);

  return (
    <div className="space-y-6">
      {stats.map(({ label, s }) => (
        <div key={label} className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-3 border-b border-slate-800 text-xs font-semibold text-slate-400 tracking-wider">{label}</div>
          {s.windows === 0 ? (
            <div className="px-6 py-8 text-slate-500 text-sm">Not enough data</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 tracking-wider">SCHEME</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider">BEST CAGR</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider hidden md:table-cell">BEST WINDOW</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider">WORST CAGR</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider hidden md:table-cell">WORST WINDOW</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider">MEDIAN</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider hidden lg:table-cell">WINDOWS</th>
                </tr>
              </thead>
              <tbody>
                <tr className="hover:bg-slate-800/20">
                  <td className="px-6 py-4 text-slate-200 font-medium">This Fund</td>
                  <td className="px-6 py-4 text-right font-semibold text-emerald-400">{s.max.toFixed(2)}%</td>
                  <td className="px-6 py-4 text-right text-slate-400 text-xs hidden md:table-cell">{fmtDate(s.bestWindow.start)} → {fmtDate(s.bestWindow.end)}</td>
                  <td className={`px-6 py-4 text-right font-semibold ${s.min < 0 ? 'text-red-400' : 'text-slate-300'}`}>{s.min.toFixed(2)}%</td>
                  <td className="px-6 py-4 text-right text-slate-400 text-xs hidden md:table-cell">{fmtDate(s.worstWindow.start)} → {fmtDate(s.worstWindow.end)}</td>
                  <td className="px-6 py-4 text-right text-slate-300">{s.median.toFixed(2)}%</td>
                  <td className="px-6 py-4 text-right text-slate-500 hidden lg:table-cell">{s.windows.toLocaleString()}</td>
                </tr>
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  );
};
