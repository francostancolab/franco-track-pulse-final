import React, { useState } from 'react';
import { Clock, Database, Trash2 } from 'lucide-react';

export default function StatsBar({ stats, lastUpdate, refreshCountdown, onClearOldCache }) {
  const [cleared, setCleared] = useState(false);

  const handleClear = () => {
    onClearOldCache?.();
    setCleared(true);
    setTimeout(() => setCleared(false), 2000);
  };

  return (
    <div className="flex flex-wrap items-center gap-4 md:gap-6 text-sm">
      <div className="flex items-center gap-2">
        <Clock className="w-4 h-4 text-amber-400" />
        <span className="text-muted-foreground">Pending:</span>
        <span className="font-mono font-semibold text-foreground">{stats.totalPending}</span>
      </div>
      <div className="flex items-center gap-2">
        <Database className="w-4 h-4 text-muted-foreground" />
        <span className="text-muted-foreground">Total:</span>
        <span className="font-mono font-semibold text-foreground">{stats.totalCoins}</span>
        <span className="text-[10px] text-muted-foreground font-mono ml-1 px-1.5 py-0.5 rounded bg-secondary">
          {refreshCountdown}s
        </span>
      </div>

      {lastUpdate && (
        <div className="flex items-center gap-2 ml-auto">
          <div className="w-2 h-2 rounded-full bg-primary animate-pulse-dot" />
          <span className="text-xs text-muted-foreground font-mono">
            Updated: {lastUpdate.toLocaleTimeString()}
          </span>
          <button
            onClick={handleClear}
            className="flex items-center gap-1 ml-1 px-2 py-0.5 rounded-md border border-border/40 bg-secondary/50 hover:bg-secondary hover:border-border transition-all"
            title="Clear old data (>1 day)"
          >
            <Trash2 className={`w-3 h-3 ${cleared ? 'text-emerald-400' : 'text-muted-foreground'}`} />
            <span className="text-[10px] text-muted-foreground">{cleared ? 'Done!' : 'Clear old data'}</span>
          </button>
        </div>
      )}
    </div>
  );
}