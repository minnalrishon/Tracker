import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, PieChart, LineChart, Coins, TrendingUp } from 'lucide-react';
import { cn } from '../ui/GlassCard';

const Sidebar: React.FC = () => {
  const navItems = [
    { name: 'Portal', path: '/', icon: LayoutDashboard },
    { name: 'Mutual Funds', path: '/mutual-funds', icon: PieChart },
    { name: 'Stocks', path: '/stocks', icon: LineChart },
    { name: 'Gold & Comms', path: '/gold', icon: Coins },
    { name: 'ETFs', path: '/etfs', icon: TrendingUp },
  ];

  return (
    <aside className="w-64 border-r border-slate-800 bg-slate-950 flex flex-col">
      <div className="h-16 flex items-center px-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold tracking-tight">
          Wealth<span className="text-emerald-400">Lens</span>
        </h1>
      </div>
      <nav className="flex-1 px-4 py-6 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors group",
                  isActive 
                    ? "bg-slate-800 text-emerald-400 font-medium" 
                    : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
