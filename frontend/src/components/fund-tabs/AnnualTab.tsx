import React, { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import type { NavPoint } from '../../api/fundService';
import { calculateAnnualReturns } from '../../utils/calculations';

interface Props { navData: NavPoint[]; }

export const AnnualTab: React.FC<Props> = ({ navData }) => {
  const annual = useMemo(() => calculateAnnualReturns(navData), [navData]);
  const chartData = [...annual].reverse();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Table */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-800">
              <th className="px-6 py-3 text-left text-xs font-semibold text-slate-500 tracking-wider">YEAR</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider">RETURN</th>
              <th className="px-6 py-3 text-right text-xs font-semibold text-slate-500 tracking-wider">VOLATILITY</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/50">
            {annual.map(row => (
              <tr key={row.year} className="hover:bg-slate-800/20 transition-colors">
                <td className="px-6 py-3 font-medium text-slate-200">
                  {row.year}
                  {row.isYtd && <span className="ml-2 text-[10px] bg-amber-500/20 text-amber-400 px-1.5 py-0.5 rounded font-semibold">YTD</span>}
                </td>
                <td className={`px-6 py-3 text-right font-semibold ${row.return >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {row.return >= 0 ? '+' : ''}{row.return.toFixed(2)}%
                </td>
                <td className="px-6 py-3 text-right text-slate-400">{row.volatility.toFixed(2)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bar Chart */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
        <div className="text-xs text-slate-400 font-semibold tracking-wider mb-4">ANNUAL RETURNS</div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barCategoryGap="20%">
              <XAxis dataKey="year" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} />
              <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${v.toFixed(0)}%`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                formatter={(v: any) => [`${Number(v).toFixed(2)}%`, 'Return']}
              />
              <Bar dataKey="return" radius={[3, 3, 0, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={index} fill={entry.return >= 0 ? '#10b981' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
