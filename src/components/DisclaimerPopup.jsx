import React, { useState, useEffect } from 'react';
import { X, Info, Database, Users } from 'lucide-react';

const STORAGE_KEY = 'francotracker_disclaimer_accepted';

export default function DisclaimerPopup() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem(STORAGE_KEY);
    if (!accepted) setVisible(true);
  }, []);

  const handleAccept = () => {
    localStorage.setItem(STORAGE_KEY, '1');
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-card border border-orange-500/30 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border/40 bg-orange-500/5">
          <div className="w-8 h-8 rounded-lg bg-orange-500/20 flex items-center justify-center flex-shrink-0">
            <Info className="w-4 h-4 text-orange-400" />
          </div>
          <div>
            <h2 className="font-bold text-foreground text-sm">Important Notice</h2>
            <p className="text-[11px] text-muted-foreground">Please read before continuing</p>
          </div>
        </div>

        {/* Content */}
        <div className="px-5 py-4 space-y-4">
          {/* Local Storage notice */}
          <div className="flex gap-3 p-3 rounded-xl bg-secondary/60 border border-border/40">
            <Database className="w-4 h-4 text-orange-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-foreground mb-0.5">Local Cache & Storage</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                FrancoTracker uses your browser's <span className="text-foreground font-medium">local storage</span> to cache coin data and improve load speed. By continuing, you consent to this local data caching.
              </p>
            </div>
          </div>

          {/* Data variance notice */}
          <div className="flex gap-3 p-3 rounded-xl bg-secondary/60 border border-border/40">
            <Users className="w-4 h-4 text-sky-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-foreground mb-0.5">Data May Vary Between Users</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                FrancoTracker is a <span className="text-foreground font-medium">curated coin scanner</span>. Displayed data is fetched and cached independently per session — some users may see slightly different results depending on their cache state and fetch timing.
              </p>
            </div>
          </div>

          {/* Risk disclaimer */}
          <p className="text-[10px] text-muted-foreground/70 leading-relaxed border-t border-border/30 pt-3">
            ⚠️ FrancoTracker is for <span className="font-semibold">informational purposes only</span>. Nothing on this platform constitutes financial advice. Always do your own research before making any trading decisions.
          </p>
        </div>

        {/* Footer */}
        <div className="px-5 pb-5">
          <button
            onClick={handleAccept}
            className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-400 text-black font-bold text-sm transition-all"
          >
            I Understand — Let me in
          </button>
        </div>
      </div>
    </div>
  );
}