import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp, PieChart, Coins, LineChart, Heart, ChevronRight } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { fundService } from '../api/fundService';
import type { FundSummary } from '../api/fundService';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [watchlist, setWatchlist] = useState<FundSummary[]>([]);

  useEffect(() => {
    fundService.getWatchlist().then(setWatchlist).catch(console.error);
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  } as any;

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  } as any;

  return (
    <div className="min-h-screen flex flex-col items-center py-20 px-6 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 relative overflow-hidden overflow-y-auto">
      {/* Decorative background blobs */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-emerald-500/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-blue-500/20 rounded-full blur-3xl pointer-events-none" />
      
      <motion.div 
        className="z-10 text-center mb-12"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
      >
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-4">
          Wealth<span className="text-emerald-400">Lens</span>
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
          Your unified gateway to comprehensive financial analysis and wealth management.
        </p>
      </motion.div>

      <motion.div 
        className="z-10 grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl"
        variants={containerVariants}
        initial="hidden"
        animate="show"
      >
        <motion.div variants={itemVariants}>
          <GlassCard 
            interactive 
            className="h-64 flex flex-col items-center justify-center group"
            onClick={() => navigate('/stocks')}
          >
            <div className="p-4 bg-blue-500/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <LineChart className="w-12 h-12 text-blue-400" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Indian Stocks</h2>
            <p className="text-slate-400 text-center text-sm px-4">
              Real-time tickers, technical charts, and fundamental analysis.
            </p>
          </GlassCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <GlassCard 
            interactive 
            className="h-64 flex flex-col items-center justify-center group border-emerald-500/30"
            onClick={() => navigate('/mutual-funds')}
          >
            <div className="p-4 bg-emerald-500/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <PieChart className="w-12 h-12 text-emerald-400" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Mutual Funds</h2>
            <p className="text-slate-400 text-center text-sm px-4">
              Deep-dive analytics, peer comparison, and risk assessment.
            </p>
          </GlassCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <GlassCard 
            interactive 
            className="h-64 flex flex-col items-center justify-center group border-amber-500/30"
            onClick={() => navigate('/gold')}
          >
            <div className="p-4 bg-amber-500/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <Coins className="w-12 h-12 text-amber-400" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Gold & Commodities</h2>
            <p className="text-slate-400 text-center text-sm px-4">
              Live price tracking and historical trend analysis.
            </p>
          </GlassCard>
        </motion.div>

        <motion.div variants={itemVariants}>
          <GlassCard 
            interactive 
            className="h-64 flex flex-col items-center justify-center group border-purple-500/30"
            onClick={() => navigate('/etfs')}
          >
            <div className="p-4 bg-purple-500/10 rounded-full mb-4 group-hover:scale-110 transition-transform">
              <TrendingUp className="w-12 h-12 text-purple-400" />
            </div>
            <h2 className="text-2xl font-semibold mb-2">Index ETFs</h2>
            <p className="text-slate-400 text-center text-sm px-4">
              Popular ETFs, tracking errors, and liquidity metrics.
            </p>
          </GlassCard>
        </motion.div>
      </motion.div>

      {/* Real Watchlist Section */}
      <motion.div 
        className="z-10 w-full max-w-5xl mt-12 mb-20"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
      >
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-red-500 fill-red-500" />
            <h3 className="text-xl font-semibold text-slate-300">My Watchlist</h3>
          </div>
          <button 
            onClick={() => navigate('/mutual-funds')}
            className="text-sm text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
          >
            Explore More <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {watchlist.length === 0 ? (
          <div className="p-12 text-center bg-slate-900/50 border border-slate-800 rounded-2xl">
            <p className="text-slate-500">Your watchlist is currently empty.</p>
            <p className="text-sm text-slate-600 mt-1">Start adding funds to track them here!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {watchlist.map(fund => (
              <GlassCard 
                key={fund.schemeCode} 
                interactive 
                className="p-5 group"
                onClick={() => navigate(`/mutual-funds/${fund.schemeCode}`)}
              >
                <div className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mb-1">{fund.category}</div>
                <div className="font-semibold text-slate-200 group-hover:text-emerald-400 transition-colors line-clamp-2 h-10 mb-3">
                  {fund.schemeName}
                </div>
                <div className="flex justify-between items-center text-xs text-slate-500 border-t border-slate-800/50 pt-3">
                  <span>#{fund.schemeCode}</span>
                  <span className="flex items-center gap-1 text-emerald-500 font-medium">
                    Analysis <ChevronRight className="w-3 h-3" />
                  </span>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default LandingPage;
