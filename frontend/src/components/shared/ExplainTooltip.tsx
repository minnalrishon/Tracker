import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HelpCircle } from 'lucide-react';

interface ExplainTooltipProps {
  term: string;
  explanation: string;
}

const ExplainTooltip: React.FC<ExplainTooltipProps> = ({ term, explanation }) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative inline-flex items-center" onMouseLeave={() => setIsOpen(false)}>
      <span className="border-b border-dashed border-slate-500 cursor-help pr-1" onMouseEnter={() => setIsOpen(true)}>
        {term}
      </span>
      <button 
        className="text-emerald-400 hover:text-emerald-300 focus:outline-none"
        onMouseEnter={() => setIsOpen(true)}
        onClick={() => setIsOpen(!isOpen)}
        title="Explain like I'm 5"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 5 }}
            className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-slate-800 border border-emerald-500/30 rounded-xl shadow-xl text-sm font-normal text-slate-200 pointer-events-none"
          >
            <div className="flex items-start mb-1">
              <span className="bg-emerald-500/20 text-emerald-400 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded mr-2">ELI5</span>
              <strong className="text-white">{term}</strong>
            </div>
            <p className="text-slate-300 text-xs leading-relaxed">{explanation}</p>
            {/* Arrow */}
            <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-8 border-r-8 border-t-8 border-transparent border-t-emerald-500/30">
              <div className="absolute bottom-[1px] -left-[7px] w-0 h-0 border-l-[7px] border-r-[7px] border-t-[7px] border-transparent border-t-slate-800" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ExplainTooltip;
