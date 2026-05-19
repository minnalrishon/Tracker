import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, ChevronRight, Layers, ArrowLeft, Info, CheckCircle, Loader2 } from 'lucide-react';
import { useStockStore } from '../../store/useStockStore';
import type { StockSummary } from '../../api/stockService';

interface AddStockModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMarket: 'indian' | 'global';
}

export const AddStockModal: React.FC<AddStockModalProps> = ({ isOpen, onClose, initialMarket }) => {
  const { allStocks, addHolding } = useStockStore();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSector, setSelectedSector] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStock, setSelectedStock] = useState<StockSummary | null>(null);
  
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Derive unique sectors for the active market
  const sectors = useMemo(() => {
    const marketStocks = allStocks.filter(s => s.market === initialMarket);
    return Array.from(new Set(marketStocks.map(s => s.sector))).sort();
  }, [allStocks, initialMarket]);

  // Filter stocks by selected sector and search query
  const scopedStocks = useMemo(() => {
    if (!selectedSector) return [];
    return allStocks
      .filter(s => s.market === initialMarket && s.sector === selectedSector)
      .filter(s => 
        s.ticker.includes(searchQuery.toUpperCase()) || 
        s.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
  }, [allStocks, initialMarket, selectedSector, searchQuery]);

  const handleClose = () => {
    setStep(1);
    setSelectedSector(null);
    setSelectedStock(null);
    setSearchQuery('');
    setQty('');
    setPrice('');
    onClose();
  };

  const handleConfirm = async () => {
    if (!selectedStock || !qty || !price) return;
    setIsSubmitting(true);
    try {
      await addHolding(selectedStock.ticker, Number(qty), Number(price));
      handleClose();
    } catch (err) {
      alert('Failed to add holding');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={handleClose}
        className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px]"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            {step > 1 && (
              <button 
                onClick={() => setStep(prev => (prev - 1) as 1 | 2)} 
                className="p-1.5 bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h3 className="text-xl font-bold text-white uppercase tracking-tight">
              {step === 1 && 'Select Sector'}
              {step === 2 && `Search in ${selectedSector}`}
              {step === 3 && 'Entry Details'}
            </h3>
          </div>
          <button onClick={handleClose} className="text-slate-500 hover:text-white"><X className="w-6 h-6" /></button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <AnimatePresence mode="wait">
            
            {/* STEP 1: SECTORS */}
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ x: -20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="grid grid-cols-2 gap-4"
              >
                {sectors.map(sector => (
                  <button
                    key={sector}
                    onClick={() => {
                      setSelectedSector(sector);
                      setStep(2);
                    }}
                    className="p-6 bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-emerald-500/50 rounded-xl transition-all flex flex-col items-center justify-center gap-3 group"
                  >
                    <div className="p-3 bg-slate-900 rounded-full group-hover:scale-110 transition-transform">
                      <Layers className="w-6 h-6 text-emerald-400" />
                    </div>
                    <span className="font-bold text-slate-300 uppercase tracking-widest text-xs group-hover:text-white">{sector}</span>
                  </button>
                ))}
                {sectors.length === 0 && (
                  <div className="col-span-2 text-center py-10 text-slate-500 text-sm">
                    No sectors available in the {initialMarket} market.
                  </div>
                )}
              </motion.div>
            )}

            {/* STEP 2: SCOPED SEARCH */}
            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-4"
              >
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search tickers or names..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-11 pr-4 py-3 text-white focus:border-emerald-500 outline-none transition-colors"
                    autoFocus
                  />
                </div>

                <div className="space-y-2 mt-4">
                  {scopedStocks.map(stock => (
                    <button
                      key={stock.ticker}
                      onClick={() => {
                        setSelectedStock(stock);
                        setPrice(stock.price.toString());
                        setStep(3);
                      }}
                      className="w-full p-4 bg-slate-800/40 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 rounded-xl transition-all flex items-center justify-between text-left group"
                    >
                      <div className="flex flex-col">
                        <span className="font-bold text-white group-hover:text-emerald-400 transition-colors uppercase">{stock.ticker}</span>
                        <span className="text-xs text-slate-400 truncate max-w-[200px]">{stock.name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-mono text-slate-300 text-sm">
                          {stock.market === 'indian' ? '₹' : '$'}{stock.price.toLocaleString()}
                        </span>
                        <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-emerald-400 transition-colors" />
                      </div>
                    </button>
                  ))}
                  {scopedStocks.length === 0 && (
                    <div className="text-center py-10 text-slate-500 text-sm">
                      No stocks found.
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* STEP 3: ENTRY DETAILS */}
            {step === 3 && selectedStock && (
              <motion.div 
                key="step3"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="space-y-6"
              >
                <div className="p-4 bg-slate-800/80 border border-slate-700 rounded-xl flex items-center justify-between">
                  <div className="flex flex-col">
                    <span className="font-bold text-white text-lg">{selectedStock.ticker}</span>
                    <span className="text-xs text-slate-400">{selectedStock.name}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[10px] text-slate-500 uppercase font-bold tracking-widest">Live Price</span>
                    <span className="font-mono text-emerald-400 font-bold">
                      {selectedStock.market === 'indian' ? '₹' : '$'}{selectedStock.price.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Quantity</label>
                    <input 
                      type="number" value={qty} onChange={(e) => setQty(e.target.value)}
                      placeholder="e.g. 100"
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white focus:border-emerald-500 outline-none transition-colors font-mono"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Buy Price</label>
                    <input 
                      type="number" value={price} onChange={(e) => setPrice(e.target.value)}
                      placeholder={selectedStock.price.toString()}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white focus:border-emerald-500 outline-none transition-colors font-mono"
                    />
                  </div>
                </div>

                {qty && price && (
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-3">
                    <div className="flex items-center gap-2">
                      <Info className="w-4 h-4 text-emerald-400" />
                      <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">Entry Summary</span>
                    </div>
                    <div className="flex justify-between items-center border-b border-emerald-500/10 pb-2">
                      <span className="text-xs text-slate-400">Total Investment</span>
                      <span className="font-mono font-bold text-white">
                        {selectedStock.market === 'indian' ? '₹' : '$'}{(Number(qty) * Number(price)).toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-400">Current Value</span>
                      <span className="font-mono font-bold text-emerald-400">
                        {selectedStock.market === 'indian' ? '₹' : '$'}{(Number(qty) * selectedStock.price).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

          </AnimatePresence>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-slate-800 shrink-0">
          {step === 3 ? (
            <button 
              onClick={handleConfirm}
              disabled={!selectedStock || !qty || !price || isSubmitting}
              className="w-full py-4 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 rounded-xl text-white font-bold uppercase tracking-widest shadow-xl shadow-emerald-500/20 transition-all flex items-center justify-center gap-2"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle className="w-5 h-5" /> Confirm Position</>}
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <div className={`w-2 h-2 rounded-full ${step === 1 ? 'bg-emerald-500' : 'bg-slate-700'}`} />
              <div className={`w-2 h-2 rounded-full ${step === 2 ? 'bg-emerald-500' : 'bg-slate-700'}`} />
              <div className="w-2 h-2 rounded-full bg-slate-700" />
            </div>
          )}
        </div>

      </motion.div>
    </div>
  );
};
