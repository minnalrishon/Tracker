import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Filter, Plus, Search, Loader2 } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import ComparisonTray from '../components/mutual-funds/ComparisonTray';
import { useCompareStore } from '../store/useCompareStore';
import { fundService } from '../api/fundService';
import type { FundSummary } from '../api/fundService';

const CATEGORIES = ['All', 'All Equity', 'Large Cap', 'Mid Cap', 'Small Cap', 'Flexi Cap', 'ELSS', 'Index', 'Debt', 'Hybrid'];

const MutualFundsPage: React.FC = () => {
  const navigate = useNavigate();
  const { addFund, selectedFunds } = useCompareStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('All Equity');
  const [searchQuery, setSearchQuery] = useState('');
  
  const [funds, setFunds] = useState<FundSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchFunds = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fundService.searchFunds(searchQuery, selectedCategory, 50);
        setFunds(data);
      } catch (err) {
        setError('Failed to load funds. Please make sure the backend server is running.');
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchFunds, 300);
    return () => clearTimeout(debounceTimer);
  }, [searchQuery, selectedCategory]);

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Mutual Funds Discovery</h1>
          <p className="text-slate-400">Discover, analyze, and compare real Indian mutual funds.</p>
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search funds or ISIN..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-800/50 border border-slate-700 rounded-lg pl-10 pr-4 py-2 focus:outline-none focus:border-emerald-500 transition-colors"
          />
        </div>
      </div>

      <div className="flex gap-6 flex-1 min-h-0">
        {/* Filters Sidebar */}
        <div className="w-64 shrink-0 overflow-y-auto pr-2 hidden lg:block custom-scrollbar">
          <GlassCard className="p-5 sticky top-0">
            <div className="flex items-center space-x-2 mb-6">
              <Filter className="w-5 h-5 text-emerald-400" />
              <h2 className="font-semibold text-lg">Filters</h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-slate-400 mb-3">Category</h3>
                <div className="space-y-2">
                  {CATEGORIES.map(cat => (
                    <label key={cat} className="flex items-center space-x-3 cursor-pointer group">
                      <input 
                        type="radio" 
                        name="category" 
                        value={cat}
                        checked={selectedCategory === cat}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        className="form-radio text-emerald-500 bg-slate-800 border-slate-700 focus:ring-emerald-500" 
                      />
                      <span className="text-slate-300 group-hover:text-white transition-colors">{cat}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2">
          {/* Quick Categories */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <GlassCard interactive className="border-l-4 border-emerald-500 p-4 bg-emerald-500/5" onClick={() => setSelectedCategory('Small Cap')}>
              <h3 className="font-semibold text-emerald-400 mb-1">Small Cap Kings</h3>
              <p className="text-sm text-slate-400">High Growth Potential</p>
            </GlassCard>
            <GlassCard interactive className="border-l-4 border-blue-500 p-4 bg-blue-500/5" onClick={() => setSelectedCategory('Index')}>
              <h3 className="font-semibold text-blue-400 mb-1">Low Cost Index</h3>
              <p className="text-sm text-slate-400">Match the market</p>
            </GlassCard>
            <GlassCard interactive className="border-l-4 border-amber-500 p-4 bg-amber-500/5" onClick={() => setSelectedCategory('ELSS')}>
              <h3 className="font-semibold text-amber-400 mb-1">Tax Savers (ELSS)</h3>
              <p className="text-sm text-slate-400">Save up to ₹46,800</p>
            </GlassCard>
          </div>

          {/* Fund List */}
          {isLoading ? (
            <div className="flex justify-center items-center py-20 text-emerald-500">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : error ? (
            <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400">
              {error}
            </div>
          ) : funds.length === 0 ? (
            <div className="text-center py-20 text-slate-400">
              <p>No funds found matching your criteria.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {funds.map((fund, i) => (
                <motion.div
                  key={fund.schemeCode}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.05, 0.5) }}
                >
                  <GlassCard 
                    interactive 
                    className="flex flex-col md:flex-row md:items-center justify-between p-5 hover:border-emerald-500/30 gap-4"
                    onClick={() => navigate(`/mutual-funds/${fund.schemeCode}`)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1 flex-wrap gap-y-2">
                        <h3 className="text-lg font-semibold">{fund.cleanName}</h3>
                        <span className="px-2 py-0.5 text-xs rounded bg-slate-800 text-slate-300 border border-slate-700 whitespace-nowrap">
                          {fund.category}
                        </span>
                      </div>
                      <div className="text-sm text-slate-400">
                        Code: {fund.schemeCode}
                      </div>
                    </div>

                    <div className="flex items-center space-x-6 justify-between md:justify-end">
                      <div className="text-right flex items-center space-x-4">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            addFund(fund);
                          }}
                          disabled={selectedFunds.some(f => f.schemeCode === fund.schemeCode) || selectedFunds.length >= 4}
                          className="p-2 bg-slate-800 hover:bg-emerald-500 hover:text-white rounded-full transition-colors disabled:opacity-50 disabled:hover:bg-slate-800 disabled:hover:text-slate-400 group relative"
                          title="Add to Compare"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
      
      <ComparisonTray />
    </div>
  );
};

export default MutualFundsPage;
