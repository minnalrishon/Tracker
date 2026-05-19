/**
 * Calculations for Mutual Fund Analytics
 */
import type { NavPoint } from '../api/fundService';

// Calculate Compound Annual Growth Rate (CAGR)
export function calculateCAGR(initialValue: number, finalValue: number, years: number): number {
  if (years <= 0 || initialValue <= 0) return 0;
  return (Math.pow(finalValue / initialValue, 1 / years) - 1) * 100;
}

// Calculate simple Absolute Return
export function calculateAbsoluteReturn(initialValue: number, finalValue: number): number {
  if (initialValue <= 0) return 0;
  return ((finalValue - initialValue) / initialValue) * 100;
}

// Calculate approximate future value for SIP
export function calculateSIPFutureValue(monthlyInvestment: number, years: number, expectedReturnRatePercent: number): number {
  const i = expectedReturnRatePercent / 100 / 12; // monthly rate
  const n = years * 12; // total months
  
  if (i === 0) return monthlyInvestment * n;
  
  // Future Value of SIP formula: P * (((1 + i)^n - 1) / i) * (1 + i)
  return monthlyInvestment * ((Math.pow(1 + i, n) - 1) / i) * (1 + i);
}

export function parseDateString(dateStr: string): Date {
  // AMFI dates often come in 'DD-MM-YYYY' format
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
  }
  return new Date(dateStr);
}

export function getYearsBetween(startDate: Date, endDate: Date): number {
  return (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
}

/**
 * Advanced Metrics Extractor for Lovable UI Clone
 * data is assumed to be sorted NEWEST first (AMFI standard)
 */
export function getMetricForPeriod(data: NavPoint[], period: string): { value: number | null, isCagr: boolean } {
  if (!data || data.length < 2) return { value: null, isCagr: false };

  const latestNav = parseFloat(data[0].nav);
  const latestDate = parseDateString(data[0].date);
  
  let targetDate = new Date(latestDate);
  let isCagr = false;
  let exactYears = 0;

  switch (period) {
    case '1D':
      return { value: calculateAbsoluteReturn(parseFloat(data[1].nav), latestNav), isCagr: false };
    case '1W': targetDate.setDate(targetDate.getDate() - 7); break;
    case '1M': targetDate.setMonth(targetDate.getMonth() - 1); break;
    case '3M': targetDate.setMonth(targetDate.getMonth() - 3); break;
    case '6M': targetDate.setMonth(targetDate.getMonth() - 6); break;
    case 'YTD': 
      targetDate = new Date(latestDate.getFullYear(), 0, 1); 
      break;
    case '1Y': targetDate.setFullYear(targetDate.getFullYear() - 1); break;
    case '3Y': targetDate.setFullYear(targetDate.getFullYear() - 3); isCagr = true; exactYears = 3; break;
    case '5Y': targetDate.setFullYear(targetDate.getFullYear() - 5); isCagr = true; exactYears = 5; break;
    case '7Y': targetDate.setFullYear(targetDate.getFullYear() - 7); isCagr = true; exactYears = 7; break;
    case '10Y': targetDate.setFullYear(targetDate.getFullYear() - 10); isCagr = true; exactYears = 10; break;
    case 'SI': 
      const oldestNav = parseFloat(data[data.length - 1].nav);
      const oldestDate = parseDateString(data[data.length - 1].date);
      const totalYears = getYearsBetween(oldestDate, latestDate);
      return { 
        value: totalYears >= 1 ? calculateCAGR(oldestNav, latestNav, totalYears) : calculateAbsoluteReturn(oldestNav, latestNav),
        isCagr: totalYears >= 1
      };
    default:
      return { value: null, isCagr: false };
  }

  // Find the closest NAV data point on or just before the target date
  // Since array is newest first, we scan backwards
  const targetTime = targetDate.getTime();
  let pastNavPoint = data[data.length - 1]; // default to oldest
  
  for (let i = 0; i < data.length; i++) {
    const ptTime = parseDateString(data[i].date).getTime();
    if (ptTime <= targetTime) {
      pastNavPoint = data[i];
      break;
    }
  }

  // If the fund didn't exist back then, return null
  const pastTime = parseDateString(pastNavPoint.date).getTime();
  // Allow a 10 day drift, if it's way off, it means the fund wasn't around
  if (targetTime - pastTime > 10 * 24 * 60 * 60 * 1000 && pastNavPoint === data[data.length - 1]) {
     return { value: null, isCagr: false };
  }

  const pastNavValue = parseFloat(pastNavPoint.nav);

  if (isCagr) {
    return { value: calculateCAGR(pastNavValue, latestNav, exactYears), isCagr: true };
  } else {
    return { value: calculateAbsoluteReturn(pastNavValue, latestNav), isCagr: false };
  }
}

// Approximate SIP XIRR calculation using CAGR as a baseline for SI
export function getSimulatedSipXirr(data: NavPoint[]): number | null {
  const si = getMetricForPeriod(data, 'SI');
  if (!si.value) return null;
  return si.value * 0.96;
}

// ─── Rolling Returns ──────────────────────────────────────────────────────────

export interface RollingDataPoint { date: string; cagr: number; }

export interface RollingStats {
  data: RollingDataPoint[];
  avg: number; min: number; max: number; median: number;
  pctPositive: number; windows: number;
  bestWindow: { start: string; end: string; cagr: number };
  worstWindow: { start: string; end: string; cagr: number };
}

// Bisection-based SIP XIRR solver (monthly instalments, constant amount)
function solveSIPXIRR(sipAmount: number, months: number, finalValue: number): number {
  if (sipAmount <= 0 || months <= 0 || finalValue <= 0) return 0;
  // FV(r) = P * [(1+r)^n - 1] / r * (1+r)  where r = monthly rate
  const fv = (r: number) => r === 0 ? sipAmount * months : sipAmount * (Math.pow(1 + r, months) - 1) / r * (1 + r);
  let lo = 0.00001, hi = 0.08; // 0.001% to 96% annual
  if (fv(hi) < finalValue) hi = 0.2; // extend range for very high returns
  for (let i = 0; i < 120; i++) {
    const mid = (lo + hi) / 2;
    if (fv(mid) >= finalValue) hi = mid; else lo = mid;
    if (hi - lo < 1e-9) break;
  }
  return ((lo + hi) / 2) * 12 * 100; // annualised %
}

export function calculateRollingReturns(navData: NavPoint[], windowYears: number): RollingStats {
  const empty: RollingStats = { data: [], avg: 0, min: 0, max: 0, median: 0, pctPositive: 0, windows: 0, bestWindow: { start: '', end: '', cagr: 0 }, worstWindow: { start: '', end: '', cagr: 0 } };
  const sorted = [...navData].reverse(); // oldest first
  const n = sorted.length;
  if (n < 60) return empty;

  // Pre-parse ALL timestamps once — eliminates repeated parseDateString in inner loop
  const timestamps: number[] = sorted.map(p => parseDateString(p.date).getTime());
  const navs: number[] = sorted.map(p => parseFloat(p.nav));
  const windowMs = windowYears * 365.25 * 24 * 60 * 60 * 1000;

  const results: RollingDataPoint[] = [];
  let bestCagr = -Infinity, worstCagr = Infinity;
  let bestWindow = { start: '', end: '', cagr: 0 }, worstWindow = { start: '', end: '', cagr: 0 };

  for (let i = 0; i < n; i++) {
    const targetTime = timestamps[i] + windowMs;
    // Binary search for first index >= targetTime
    let lo = i + 1, hi2 = n - 1, endIdx = -1;
    while (lo <= hi2) {
      const mid = (lo + hi2) >> 1;
      if (timestamps[mid] >= targetTime) { endIdx = mid; hi2 = mid - 1; } else lo = mid + 1;
    }
    if (endIdx === -1) break;
    const yrs = (timestamps[endIdx] - timestamps[i]) / (365.25 * 24 * 60 * 60 * 1000);
    if (yrs < windowYears * 0.9) continue;
    const cagr = calculateCAGR(navs[i], navs[endIdx], yrs);
    results.push({ date: sorted[endIdx].date, cagr });
    if (cagr > bestCagr) { bestCagr = cagr; bestWindow = { start: sorted[i].date, end: sorted[endIdx].date, cagr }; }
    if (cagr < worstCagr) { worstCagr = cagr; worstWindow = { start: sorted[i].date, end: sorted[endIdx].date, cagr }; }
  }

  if (results.length === 0) return empty;
  const cagrs = results.map(r => r.cagr);
  const avg = cagrs.reduce((a, b) => a + b, 0) / cagrs.length;
  const pctPositive = (cagrs.filter(c => c > 0).length / cagrs.length) * 100;
  const sc = [...cagrs].sort((a, b) => a - b);
  const median = sc[Math.floor(sc.length / 2)];
  return { data: results, avg, min: worstCagr, max: bestCagr, median, pctPositive, windows: results.length, bestWindow, worstWindow };
}

// ─── Annual Returns ───────────────────────────────────────────────────────────

export interface AnnualReturn { year: number; return: number; volatility: number; isYtd: boolean; }

export function calculateAnnualReturns(navData: NavPoint[]): AnnualReturn[] {
  const sorted = [...navData].reverse(); // oldest first
  const byYear: Record<number, NavPoint[]> = {};
  sorted.forEach(pt => {
    const yr = parseDateString(pt.date).getFullYear();
    if (!byYear[yr]) byYear[yr] = [];
    byYear[yr].push(pt);
  });
  const currentYear = new Date().getFullYear();
  return Object.entries(byYear).map(([yrStr, pts]) => {
    const year = parseInt(yrStr);
    if (pts.length < 2) return null;
    const ret = calculateAbsoluteReturn(parseFloat(pts[0].nav), parseFloat(pts[pts.length - 1].nav));
    const dailyRets = pts.slice(1).map((pt, i) => {
      const prev = parseFloat(pts[i].nav); const curr = parseFloat(pt.nav);
      return prev > 0 ? Math.log(curr / prev) : 0;
    });
    const mean = dailyRets.reduce((a, b) => a + b, 0) / dailyRets.length;
    const variance = dailyRets.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / dailyRets.length;
    const vol = Math.sqrt(variance * 252) * 100;
    return { year, return: ret, volatility: parseFloat(vol.toFixed(2)), isYtd: year === currentYear };
  }).filter(Boolean).sort((a, b) => b!.year - a!.year) as AnnualReturn[];
}

// ─── SIP + Lumpsum Thermal Simulator ─────────────────────────────────────────

export interface SIPPoint { date: string; invested: number; grossValue: number; netValue: number; }

export interface SIPResult {
  history: SIPPoint[];
  totalInvested: number; grossFinalValue: number; netFinalValue: number; feeImpact: number;
  sipInstalments: number; combinedXirr: number;
  lumpsumCagr: number; netLumpsumCagr: number; lumpsumGross: number; lumpsumNet: number;
  sipGross: number; sipNet: number; sipXirr: number; netSipXirr: number;
}

export function simulateSIPThermal(
  navData: NavPoint[], monthlyInvestment: number, lumpsum: number,
  durationYears: number, expenseRatioPercent: number
): SIPResult {
  const empty: SIPResult = { history: [], totalInvested: 0, grossFinalValue: 0, netFinalValue: 0, feeImpact: 0, sipInstalments: 0, combinedXirr: 0, lumpsumCagr: 0, netLumpsumCagr: 0, lumpsumGross: 0, lumpsumNet: 0, sipGross: 0, sipNet: 0, sipXirr: 0, netSipXirr: 0 };
  const sorted = [...navData].reverse(); // oldest first
  if (sorted.length < 60) return empty;

  // Find start index by scanning from end of data going back durationYears
  const latestTime = parseDateString(sorted[sorted.length - 1].date).getTime();
  const startTargetTime = latestTime - durationYears * 365.25 * 24 * 60 * 60 * 1000;
  let startIdx = 0;
  for (let i = 0; i < sorted.length; i++) {
    if (parseDateString(sorted[i].date).getTime() >= startTargetTime) { startIdx = i; break; }
  }
  const slice = sorted.slice(startIdx);
  if (slice.length < 5) return empty;

  // KEY INSIGHT: Historical AMFI NAV already reflects expense ratio (it's post-ER NAV).
  // So: NET value  = units × current NAV  (already net of fees)
  //     GROSS value = NET × (1 + ER/100)^years  (add back the deducted ER to show pre-fee figure)
  //     Fee impact  = Gross − Net

  const startNav = parseFloat(slice[0].nav);
  const endNav = parseFloat(slice[slice.length - 1].nav);
  const yrs = (parseDateString(slice[slice.length - 1].date).getTime() - parseDateString(slice[0].date).getTime()) / (365.25 * 24 * 60 * 60 * 1000);

  // Lumpsum simulation
  const lumpsumUnits = lumpsum > 0 ? lumpsum / startNav : 0;
  const lumpsumNet = lumpsumUnits * endNav;                          // NAV already post-ER
  const lumpsumGross = lumpsumNet * Math.pow(1 + expenseRatioPercent / 100, yrs); // add back ER
  const lumpsumCagr = yrs > 0 ? calculateCAGR(startNav, endNav, yrs) : 0;         // CAGR on gross
  const netLumpsumCagr = yrs > 0 ? calculateCAGR(lumpsum, lumpsumNet, yrs) : 0;   // CAGR on net

  // SIP simulation — buy on first day of each month
  let sipUnits = 0; let sipInvested = 0; let sipInstalments = 0; let lastMonth = -1;
  const history: SIPPoint[] = [];

  slice.forEach((pt, idx) => {
    const nav = parseFloat(pt.nav);
    const ptMonth = parseDateString(pt.date).getMonth();
    if (ptMonth !== lastMonth && monthlyInvestment > 0) {
      sipUnits += monthlyInvestment / nav; sipInvested += monthlyInvestment; sipInstalments++; lastMonth = ptMonth;
    }
    if (idx % 7 === 0 || idx === slice.length - 1) {
      const sipNetVal = sipUnits * nav;
      const sipGrossVal = sipNetVal * Math.pow(1 + expenseRatioPercent / 100, yrs * 0.5);
      const lumpsumNetVal = lumpsumUnits * nav;
      const lumpsumGrossVal = lumpsumNetVal * Math.pow(1 + expenseRatioPercent / 100, idx / 365);
      history.push({ date: pt.date, invested: lumpsum + sipInvested, grossValue: lumpsumGrossVal + sipGrossVal, netValue: lumpsumNetVal + sipNetVal });
    }
  });

  const sipNet = sipUnits * endNav;
  // For SIP, the average holding period is ~half the duration, so ER drag is halved
  const sipGross = sipNet * Math.pow(1 + expenseRatioPercent / 100, yrs * 0.5);

  const totalInvested = lumpsum + sipInvested;
  const netFinalValue = lumpsumNet + sipNet;
  const grossFinalValue = lumpsumGross + sipGross;
  const feeImpact = grossFinalValue - netFinalValue;

  // Proper XIRR using bisection for SIP
  const sipXirr = sipInstalments > 1 ? solveSIPXIRR(monthlyInvestment, sipInstalments, sipGross) : 0;
  const netSipXirr = sipInstalments > 1 ? solveSIPXIRR(monthlyInvestment, sipInstalments, sipNet) : 0;

  // Combined XIRR: approximate using weighted average of lumpsum CAGR and SIP XIRR
  const combinedXirr = totalInvested > 0
    ? (lumpsumCagr * lumpsum + netSipXirr * sipInvested) / totalInvested
    : 0;

  return { history, totalInvested, grossFinalValue, netFinalValue, feeImpact, sipInstalments, combinedXirr, lumpsumCagr, netLumpsumCagr, lumpsumGross, lumpsumNet, sipGross, sipNet, sipXirr, netSipXirr };
}

// ─── Risk Metrics ─────────────────────────────────────────────────────────────

export interface RiskMetrics { annualizedVolatility: number; maxDrawdown: number; sharpeRatio: number; }

export function calculateRiskMetrics(navData: NavPoint[], riskFreeRate: number = 6): RiskMetrics {
  const sorted = [...navData].reverse();
  if (sorted.length < 30) return { annualizedVolatility: 0, maxDrawdown: 0, sharpeRatio: 0 };
  const dailyRets: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const prev = parseFloat(sorted[i - 1].nav); const curr = parseFloat(sorted[i].nav);
    if (prev > 0) dailyRets.push((curr - prev) / prev);
  }
  const mean = dailyRets.reduce((a, b) => a + b, 0) / dailyRets.length;
  const variance = dailyRets.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / dailyRets.length;
  const annualizedVol = Math.sqrt(variance * 252) * 100;
  let peak = parseFloat(sorted[0].nav); let maxDD = 0;
  sorted.forEach(pt => {
    const nav = parseFloat(pt.nav);
    if (nav > peak) peak = nav;
    const dd = (nav - peak) / peak;
    if (dd < maxDD) maxDD = dd;
  });
  const annualRet = mean * 252 * 100;
  const sharpe = annualizedVol > 0 ? (annualRet - riskFreeRate) / annualizedVol : 0;
  return { annualizedVolatility: parseFloat(annualizedVol.toFixed(2)), maxDrawdown: parseFloat((maxDD * 100).toFixed(2)), sharpeRatio: parseFloat(sharpe.toFixed(2)) };
}

