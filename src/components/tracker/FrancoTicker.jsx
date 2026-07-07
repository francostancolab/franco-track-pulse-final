import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const PAIR_URL = 'https://api.dexscreener.com/latest/dex/pairs/solana/4eptg3PNFLwPxovzmxkn9csL3ax6Jaswc3YrmsphnAN7';

function formatNumber(num) {
  if (!num) return '—';
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(2)}`;
}

function formatPrice(p) {
  if (!p) return '—';
  const n = parseFloat(p);
  if (!n || isNaN(n)) return '—';
  if (n < 0.00001) return `$${n.toExponential(2)}`;
  if (n < 0.01) return `$${n.toFixed(6)}`;
  if (n < 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

export default function FrancoTicker() {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const r = await fetch(PAIR_URL);
        if (!r.ok) return;
        const json = await r.json();
        const pair = json.pair || (json.pairs && json.pairs[0]);
        if (pair) setData(pair);
      } catch {}
    };
    fetchData();
    const t = setInterval(fetchData, 12000);
    return () => clearInterval(t);
  }, []);

  // Show a placeholder ticker while loading so the bar is always visible
  if (!data) {
    return (
      <div className="bg-primary/10 border-b border-primary/20 py-1.5 px-4 flex items-center gap-2">
        <div className="w-2 h-2 rounded-full bg-primary/40 animate-pulse" />
        <span className="text-xs font-mono text-muted-foreground">Loading $FST data...</span>
      </div>
    );
  }

  const pc1h  = data.priceChange?.h1  || 0;
  const pc24h = data.priceChange?.h24 || 0;
  const isPos1h  = pc1h  >= 0;
  const isPos24h = pc24h >= 0;
  const symbol = data.baseToken?.symbol || 'FRANCO';
  const liq    = data.liquidity?.usd   || 0;
  const vol24  = data.volume?.h24      || 0;
  const mcap   = data.marketCap        || data.fdv || 0;

  const items = [
    { label: '🐶 FRANCO STANCO $FST', value: formatPrice(data.priceUsd), highlight: true },
    { label: '1H', value: `${isPos1h ? '+' : ''}${pc1h.toFixed(2)}%`, color: isPos1h ? 'text-emerald-400' : 'text-red-400' },
    { label: '24H', value: `${isPos24h ? '+' : ''}${pc24h.toFixed(2)}%`, color: isPos24h ? 'text-emerald-400' : 'text-red-400' },
    { label: 'Liquidity', value: formatNumber(liq) },
    { label: 'Vol 24H', value: formatNumber(vol24) },
    { label: 'Market Cap', value: formatNumber(mcap) },
    { label: 'Txns 24H', value: `${(data.txns?.h24?.buys || 0) + (data.txns?.h24?.sells || 0)}` },
  ];

  // Duplikat untuk infinite scroll
  const tickerContent = [...items, ...items, ...items];

  return (
    <div className="bg-primary/10 border-b border-primary/20 overflow-hidden py-1.5 relative">
      {/* Fade edges */}
      <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-12 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

      <div
        className="flex items-center gap-8 whitespace-nowrap"
        style={{
          animation: 'ticker-scroll 8s linear infinite',
        }}
      >
        {tickerContent.map((item, i) => (
          <div key={i} className="flex items-center gap-1.5 text-xs font-mono flex-shrink-0">
            <span className="text-muted-foreground">{item.label}:</span>
            <span className={`font-semibold ${item.highlight ? 'text-primary' : (item.color || 'text-foreground')}`}>
              {item.value}
            </span>
            {i % items.length < items.length - 1 && (
              <span className="text-border ml-4">•</span>
            )}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes ticker-scroll {
          0%   { transform: translateX(0); }
          100% { transform: translateX(-33.333%); }
        }
      `}</style>
    </div>
  );
}