import React from 'react';
import { Coins } from 'lucide-react';

const GoldPage: React.FC = () => {
  return (
    <div className="p-8 flex flex-col items-center justify-center h-full text-center">
      <div className="p-6 bg-amber-500/10 rounded-full mb-6">
        <Coins className="w-16 h-16 text-amber-400" />
      </div>
      <h1 className="text-3xl font-bold mb-4">Gold & Commodities Module</h1>
      <p className="text-slate-400 max-w-md">
        Live price tracking for 24K and 22K Gold with historical trend lines coming soon.
      </p>
    </div>
  );
};

export default GoldPage;
