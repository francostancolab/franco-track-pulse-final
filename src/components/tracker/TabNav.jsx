import React from 'react';
import { Clock, Cpu, Flame, Star } from 'lucide-react';
import { motion } from 'framer-motion';

const tabs = [
  { id: 'pending', label: 'Pending Listing', icon: Clock, desc: 'New coins — 10m quarantine' },
  { id: 'scanner', label: 'Scanner', icon: Cpu, desc: 'Passed quarantine' },
  { id: 'trending', label: 'Top Trending', icon: Flame, desc: 'Top 30 safe coins' },
  { id: 'listings', label: 'Listed Coins', icon: Star, desc: 'Community listings' },
];

export default function TabNav({ active, onChange, counts }) {
  return (
    <div className="flex border-b border-orange-500/15 pb-0">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = active === tab.id;
        const count = counts[tab.id] || 0;

        return (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`relative flex flex-1 sm:flex-none items-center justify-center sm:justify-start gap-1.5 px-2 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition-all rounded-t-xl
              ${isActive
                ? 'text-orange-300 bg-card'
                : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
          >
            <Icon className={`w-4 h-4 flex-shrink-0 ${isActive ? 'text-orange-400' : ''}`} />
            <span className="hidden sm:inline">{tab.label}</span>
            <span className={`text-[10px] sm:text-xs font-mono px-1 sm:px-1.5 py-0.5 rounded-full font-bold
              ${isActive
                ? 'bg-orange-500/20 text-orange-400'
                : 'bg-secondary text-muted-foreground'
              }`}>
              {count}
            </span>
            {isActive && (
              <motion.div
                layoutId="tab-indicator"
                className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 to-amber-400 rounded-t"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}