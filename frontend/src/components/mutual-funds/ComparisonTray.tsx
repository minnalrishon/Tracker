import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { X, ArrowRightLeft } from 'lucide-react';
import { useCompareStore } from '../../store/useCompareStore';

const ComparisonTray: React.FC = () => {
  const navigate = useNavigate();
  const { selectedFunds, removeFund, clearAll } = useCompareStore();

  if (selectedFunds.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-0 left-0 right-0 z-50 p-4 pointer-events-none flex justify-center"
      >
        <div className="bg-slate-900/90 backdrop-blur-xl border border-slate-700 shadow-2xl rounded-2xl p-4 w-full max-w-5xl pointer-events-auto flex items-center justify-between overflow-x-auto">
          <div className="flex items-center space-x-4 flex-1 min-w-[600px]">
            <div className="text-sm text-slate-400 w-16 md:w-24 shrink-0">
              Compare<br/>Funds
            </div>
            
            <div className="flex space-x-3 flex-1">
              {selectedFunds.map((fund) => (
                <div key={fund.schemeCode} className="relative flex-1 bg-slate-800 rounded-lg p-3 border border-slate-700 min-w-[140px]">
                  <button 
                    onClick={() => removeFund(fund.schemeCode)}
                    className="absolute -top-2 -right-2 bg-slate-700 hover:bg-red-500 rounded-full p-1 transition-colors z-10"
                  >
                    <X className="w-3 h-3" />
                  </button>
                  <div className="text-sm font-semibold truncate pr-2" title={fund.cleanName}>{fund.cleanName}</div>
                  <div className="text-xs text-slate-400 mt-1 flex justify-between">
                    <span>{fund.category}</span>
                  </div>
                </div>
              ))}
              
              {/* Placeholders */}
              {[...Array(4 - selectedFunds.length)].map((_, i) => (
                <div key={`empty-${i}`} className="flex-1 border border-dashed border-slate-700 rounded-lg p-3 flex items-center justify-center text-slate-500 text-sm min-w-[140px]">
                  Add Fund
                </div>
              ))}
            </div>
          </div>

          <div className="ml-6 flex flex-col space-y-2 shrink-0">
            <button 
              disabled={selectedFunds.length < 2}
              onClick={() => navigate('/mutual-funds/compare')}
              className="flex items-center justify-center px-4 py-2 bg-emerald-500 hover:bg-emerald-600 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-lg font-medium transition-colors"
            >
              <ArrowRightLeft className="w-4 h-4 mr-2" />
              Compare
            </button>
            <button 
              onClick={clearAll}
              className="text-xs text-slate-400 hover:text-white transition-colors"
            >
              Clear All
            </button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ComparisonTray;
