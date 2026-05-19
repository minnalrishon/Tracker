import React, { useState, useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { NavPoint } from '../../api/fundService';
import { simulateSIPThermal, getYearsBetween, parseDateString } from '../../utils/calculations';

interface Props { navData: NavPoint[]; }

const fmtL = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString()}`;
};

export const SipCalcTab: React.FC<Props> = ({ navData }) => {
  const [lumpsum, setLumpsum] = useState(100000);
  const [monthlySip, setMonthlySip] = useState(10000);
  const [duration, setDuration] = useState(5);
  const [expenseRatio, setExpenseRatio] = useState(1.5);

  const maxHistory = useMemo(() => {
    if (navData.length < 2) return 1;
    return Math.floor(getYearsBetween(parseDateString(navData[navData.length - 1].date), parseDateString(navData[0].date)));
  }, [navData]);

  const sim = useMemo(
    () => simulateSIPThermal(navData, monthlySip, lumpsum, Math.min(duration, maxHistory), expenseRatio),
    [navData, monthlySip, lumpsum, duration, expenseRatio, maxHistory]
  );

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            <span className="w-3 h-3 rounded-sm bg-blue-500 inline-block" />
            SIP & Lumpsum simulator
          </div>
          <span className="text-xs text-slate-500">History available: {maxHistory}y</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'LUMPSUM (₹)', val: lumpsum, set: setLumpsum, step: 10000 },
            { label: 'MONTHLY SIP (₹)', val: monthlySip, set: setMonthlySip, step: 1000 },
            { label: 'DURATION (YRS)', val: duration, set: setDuration, step: 1, max: maxHistory },
            { label: 'EXPENSE RATIO (%)', val: expenseRatio, set: setExpenseRatio, step: 0.1 },
          ].map(({ label, val, set, step, max }) => (
            <div key={label}>
              <div className="text-[10px] text-slate-500 tracking-wider mb-1">{label}</div>
              <input
                type="number" value={val} step={step} min={0} max={max}
                onChange={e => set(Number(e.target.value))}
                className="w-full bg-[#0f172a] border border-slate-700 rounded px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Result Summary */}
      {sim.totalInvested > 0 && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 bg-[#111827] border border-slate-800 rounded-xl p-6">
              <div className="text-xs text-slate-400 tracking-wider mb-1">NET PORTFOLIO VALUE (AFTER FEES)</div>
              <div className="text-4xl font-bold text-white mb-2">{fmtL(sim.netFinalValue)}</div>
              <div className="text-emerald-400 text-sm font-medium mb-1">Combined XIRR {sim.combinedXirr.toFixed(2)}%</div>
              <div className="text-xs text-slate-500">
                Invested {fmtL(sim.totalInvested)} over {duration}y · {sim.sipInstalments} SIP instalments
              </div>
            </div>
            <div className="bg-[#111827] border border-amber-500/30 rounded-xl p-6">
              <div className="text-xs text-amber-400 font-semibold tracking-wider mb-2">FEE IMPACT</div>
              <div className="text-2xl font-bold text-amber-300 mb-1">{fmtL(sim.feeImpact)}</div>
              <div className="text-xs text-slate-400">deducted at {expenseRatio.toFixed(2)}% p.a.</div>
              <div className="text-xs text-slate-500 mt-1">Gross would be {fmtL(sim.grossFinalValue)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Lumpsum breakdown */}
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
              <div className="text-sm font-medium text-slate-300 mb-3">Lumpsum (CAGR)</div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Invested</span><span>{fmtL(lumpsum)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Gross final · CAGR</span><span>{fmtL(sim.lumpsumGross)} <span className="text-emerald-400">{sim.lumpsumCagr.toFixed(2)}%</span></span></div>
                <div className="flex justify-between"><span className="text-slate-400">Fees deducted</span><span className="text-red-400">{fmtL(sim.lumpsumGross - sim.lumpsumNet)}</span></div>
                <div className="flex justify-between font-medium border-t border-slate-700 pt-2 mt-2"><span>Net final · CAGR</span><span>{fmtL(sim.lumpsumNet)} <span className="text-emerald-400">{sim.netLumpsumCagr.toFixed(2)}%</span></span></div>
              </div>
            </div>
            {/* SIP breakdown */}
            <div className="bg-[#111827] border border-slate-800 rounded-xl p-5">
              <div className="text-sm font-medium text-slate-300 mb-3">SIP (XIRR)</div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Invested · {sim.sipInstalments} instalments</span><span>{fmtL(sim.totalInvested - lumpsum)}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Gross final · XIRR</span><span>{fmtL(sim.sipGross)} <span className="text-emerald-400">{sim.sipXirr.toFixed(2)}%</span></span></div>
                <div className="flex justify-between"><span className="text-slate-400">Fees deducted</span><span className="text-red-400">{fmtL(sim.sipGross - sim.sipNet)}</span></div>
                <div className="flex justify-between font-medium border-t border-slate-700 pt-2 mt-2"><span>Net final · XIRR</span><span>{fmtL(sim.sipNet)} <span className="text-emerald-400">{sim.netSipXirr.toFixed(2)}%</span></span></div>
              </div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-[#111827] border border-slate-800 rounded-xl p-6">
            <div className="text-xs text-slate-400 font-semibold tracking-wider mb-4">PORTFOLIO VALUE OVER TIME</div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sim.history}>
                  <defs>
                    <linearGradient id="gNet" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#475569" fontSize={10} tickLine={false} axisLine={false} minTickGap={60} />
                  <YAxis stroke="#475569" fontSize={10} tickLine={false} axisLine={false} tickFormatter={v => fmtL(v)} width={60} />
                  <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#1e293b', borderRadius: '8px' }}
                    formatter={(v: any, name: any) => [fmtL(Number(v)), name]} />
                  <Legend iconType="plainline" wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
                  <Area type="monotone" dataKey="netValue" name="Net value" stroke="#10b981" fill="url(#gNet)" strokeWidth={2} dot={false} />
                  <Area type="monotone" dataKey="grossValue" name="Gross value" stroke="#818cf8" fill="none" strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
                  <Area type="monotone" dataKey="invested" name="Invested" stroke="#475569" fill="none" strokeWidth={1.5} strokeDasharray="3 3" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
