import React, { useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import type { NavPoint } from '../../api/fundService';
import { calculateRollingReturns } from '../../utils/calculations';

interface Props { navData: NavPoint[]; }

const WINDOWS = [1, 3, 5, 7, 10, 12, 15];

export const RollingTab: React.FC<Props> = ({ navData }) => {
  const [windowYears, setWindowYears] = useState(3);

  const stats = useMemo(() => calculateRollingReturns(navData, windowYears), [navData, windowYears]);

  const fmt = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;

  return (
    <div className="space-y-4">
      {/* Window selector */}
      <div className="flex gap-2 flex-wrap">
        {WINDOWS.map(w => (
          <button key={w} onClick={() => setWindowYears(w)}
            className={`px-3 py-1 rounded text-xs font-medium transition-colors ${windowYears === w ? 'bg-blue-600 text-white' : 'bg-[#1E293B] text-slate-400 hover:text-white'}`}>
            {w}Y
          </button>
        ))}
      </div>

      {/* Chart */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
        <div className="text-xs text-slate-400 font-semibold tracking-wider mb-4">{windowYears}Y ROLLING CAGR</div>
        {stats.data.length > 0 ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={stats.data}>
                <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} minTickGap={60} />
                <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => `${v.toFixed(0)}%`} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                  formatter={(v: any) => [`${Number(v).toFixed(2)}%`, 'Rolling CAGR']} />
                <ReferenceLine y={0} stroke="#475569" strokeDasharray="4 4" />
                <Line type="monotone" dataKey="cagr" stroke="#3b82f6" dot={false} strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-72 flex items-center justify-center text-slate-500">Not enough history for {windowYears}Y rolling</div>
        )}

        {/* Stats row */}
        {stats.windows > 0 && (
          <>
            <div className="grid grid-cols-4 gap-4 mt-6">
              <div className="bg-[#0f172a] rounded-lg p-3">
                <div className="text-xs text-slate-400 mb-1">AVERAGE</div>
                <div className="font-bold text-lg text-slate-200">{stats.avg.toFixed(2)}%</div>
              </div>
              <div className="bg-[#0f172a] rounded-lg p-3">
                <div className="text-xs text-slate-400 mb-1">MINIMUM</div>
                <div className={`font-bold text-lg ${stats.min < 0 ? 'text-red-400' : 'text-slate-200'}`}>{fmt(stats.min)}</div>
              </div>
              <div className="bg-[#0f172a] rounded-lg p-3">
                <div className="text-xs text-slate-400 mb-1">MAXIMUM</div>
                <div className="font-bold text-lg text-emerald-400">{fmt(stats.max)}</div>
              </div>
              <div className="bg-[#0f172a] rounded-lg p-3">
                <div className="text-xs text-slate-400 mb-1">% POSITIVE</div>
                <div className="font-bold text-lg text-slate-200">{stats.pctPositive.toFixed(1)}%</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-blue-400">Computed over {stats.windows.toLocaleString()} rolling windows.</div>
          </>
        )}
      </div>
    </div>
  );
};
