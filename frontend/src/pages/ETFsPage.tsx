import React from 'react';
import { TrendingUp } from 'lucide-react';

const ETFsPage: React.FC = () => {
  return (
    <div className="p-8 flex flex-col items-center justify-center h-full text-center">
      <div className="p-6 bg-purple-500/10 rounded-full mb-6">
        <TrendingUp className="w-16 h-16 text-purple-400" />
      </div>
      <h1 className="text-3xl font-bold mb-4">ETFs Module</h1>
      <p className="text-slate-400 max-w-md">
        List of popular Index ETFs with tracking error data coming soon.
      </p>
    </div>
  );
};

export default ETFsPage;
