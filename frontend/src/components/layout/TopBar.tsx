import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, User, Heart, Settings, ChevronRight, Loader2, ExternalLink } from 'lucide-react';
import { fundService } from '../../api/fundService';
import type { FundSummary } from '../../api/fundService';

const TopBar: React.FC = () => {
  const navigate = useNavigate();
  const [isWatchlistOpen, setIsWatchlistOpen] = useState(false);
  const [watchlist, setWatchlist] = useState<FundSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsWatchlistOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleHeartClick = async () => {
    if (!isWatchlistOpen) {
      setIsLoading(true);
      try {
        const list = await fundService.getWatchlist();
        setWatchlist(list);
      } catch (err) {
        console.error('Failed to fetch watchlist', err);
      } finally {
        setIsLoading(false);
      }
    }
    setIsWatchlistOpen(!isWatchlistOpen);
  };

  const handleFundClick = (schemeCode: number) => {
    navigate(`/mutual-funds/${schemeCode}`);
    setIsWatchlistOpen(false);
  };

  return (
    <header className="h-16 border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40 flex items-center justify-between px-6">
      <div className="flex items-center flex-1">
        <div className="relative w-full max-w-md hidden md:block">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-slate-700 rounded-lg leading-5 bg-slate-800 text-slate-300 placeholder-slate-400 focus:outline-none focus:bg-slate-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 sm:text-sm transition-colors"
            placeholder="Search tickers, funds (Cmd+K)"
          />
          <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
            <span className="text-slate-500 text-xs border border-slate-700 rounded px-1.5 py-0.5">⌘K</span>
          </div>
        </div>
      </div>

      <div className="flex items-center space-x-4">
        {/* Watchlist Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={handleHeartClick}
            className={`p-2 rounded-lg transition-all ${isWatchlistOpen ? 'bg-red-500/10 text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.2)]' : 'text-slate-400 hover:text-red-400 hover:bg-slate-800'}`}
          >
            <Heart className={`h-5 w-5 ${isWatchlistOpen ? 'fill-red-500' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {isWatchlistOpen && (
            <div className="absolute right-0 mt-3 w-80 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
              <div className="p-4 border-b border-slate-800 bg-slate-900/50 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500 fill-red-500" />
                  <span className="text-sm font-bold text-white uppercase tracking-tight">Your Watchlist</span>
                </div>
                <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full uppercase">
                  {watchlist.length} items
                </span>
              </div>

              <div className="max-h-96 overflow-y-auto custom-scrollbar">
                {isLoading ? (
                  <div className="flex flex-col items-center justify-center py-12 gap-3">
                    <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
                    <span className="text-xs text-slate-500">Syncing watchlist...</span>
                  </div>
                ) : watchlist.length === 0 ? (
                  <div className="py-12 text-center">
                    <Heart className="h-8 w-8 mx-auto mb-3 text-slate-700" />
                    <p className="text-sm text-slate-500 px-6">Your watchlist is empty. Heart a fund to see it here!</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {watchlist.map((fund) => (
                      <button
                        key={fund.schemeCode}
                        onClick={() => handleFundClick(fund.schemeCode)}
                        className="w-full text-left p-4 hover:bg-slate-800 transition-colors group flex items-start justify-between"
                      >
                        <div className="flex-1 min-w-0 pr-4">
                          <div className="text-[10px] text-emerald-400 font-bold uppercase truncate mb-0.5">{fund.category}</div>
                          <div className="text-sm font-semibold text-slate-200 group-hover:text-white line-clamp-1 mb-1">{fund.schemeName}</div>
                          <div className="text-[10px] text-slate-500 flex items-center gap-1">
                            <span>#{fund.schemeCode}</span>
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity text-emerald-500 flex items-center gap-0.5">
                              • Analyze <ExternalLink className="w-2.5 h-2.5" />
                            </span>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-700 group-hover:text-emerald-400 self-center" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {watchlist.length > 0 && (
                <div className="p-3 border-t border-slate-800 bg-slate-900/80">
                  <button 
                    onClick={() => { navigate('/mutual-funds'); setIsWatchlistOpen(false); }}
                    className="w-full py-2 text-[11px] font-bold text-center text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-all uppercase tracking-widest"
                  >
                    Manage Watchlist
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <button className="text-slate-400 hover:text-emerald-400 transition-colors">
          <Settings className="h-5 w-5" />
        </button>
        <button 
          onClick={() => navigate('/login')}
          className="h-8 w-8 rounded-full bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center cursor-pointer hover:bg-emerald-500/30 transition-colors"
        >
          <User className="h-4 w-4 text-emerald-400" />
        </button>
      </div>
    </header>
  );
};

export default TopBar;
