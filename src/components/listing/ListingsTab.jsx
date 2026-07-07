import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { ExternalLink, Zap, Globe, Twitter, Loader2, TrendingUp, ChevronUp, ChevronDown, Minus } from 'lucide-react';

function formatNum(n) {
  if (!n || n === 0) return '—';
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function formatPrice(p) {
  if (!p) return '—';
  const n = parseFloat(p);
  if (!n) return '—';
  if (n < 0.000001) return `$${n.toExponential(2)}`;
  if (n < 0.01) return `$${n.toFixed(6)}`;
  if (n < 1) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}

function PriceChange({ val }) {
  if (val === undefined || val === null || val === 0) return <span className="text-muted-foreground text-xs">—</span>;
  const pos = val > 0;
  const neg = val < 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs font-semibold ${pos ? 'text-emerald-400' : neg ? 'text-red-400' : 'text-muted-foreground'}`}>
      {pos ? <ChevronUp className="w-3 h-3" /> : neg ? <ChevronDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
      {Math.abs(val).toFixed(1)}%
    </span>
  );
}

const InfoFooter = () => (
  <div className="px-4 md:px-6 py-5 border-t border-border/30 mt-2 space-y-2">
    <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
      📋 <span className="text-muted-foreground font-semibold">How Listings Work:</span>{' '}
      Coins that enter <span className="text-foreground/60">Top Trending</span> are automatically monitored by the system. If they remain in trending for{' '}
      <span className="text-foreground/60">30 hours</span> without dropping out, they are permanently added to this page.
      A listing is only removed if <span className="text-foreground/60">liquidity & volume stay at 0 for a full day</span> (coin is truly dead).
    </p>
    <p className="text-[11px] text-muted-foreground/70 leading-relaxed">
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/20 mr-1">
        <Zap className="w-2.5 h-2.5" /> FEATURED
      </span>
      = paid listing (top priority) &nbsp;·&nbsp;{' '}
      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 mr-1">
        <TrendingUp className="w-2.5 h-2.5" /> AUTO
      </span>
      = automatically promoted from Top Trending
    </p>
  </div>
);

export default function ListingsTab() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const all = await base44.entities.Listing.filter({ status: 'approved' }, '-created_date', 200);
      setListings(all.filter(l => l.type !== 'trending_track'));
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-orange-400" />
      </div>
    );
  }

  if (listings.length === 0) {
    return (
      <>
        <div className="text-center py-16 text-muted-foreground">
          <p className="text-lg font-semibold text-foreground mb-2">No listings yet</p>
          <p className="text-sm">Be the first to submit your token for listing!</p>
        </div>
        <InfoFooter />
      </>
    );
  }

  const sorted = [...listings].sort((a, b) => {
    const order = { paid: 0, auto: 1, free: 2 };
    return (order[a.type] ?? 2) - (order[b.type] ?? 2);
  });

  return (
    <>
      <div className="flex items-center px-4 md:px-6 py-2.5 border-b border-border/40 bg-secondary/10">
        <span className="text-xs text-muted-foreground">{listings.length} tokens listed</span>
      </div>
      <div className="divide-y divide-border/40">
        {sorted.map((l, i) => (
          <div key={l.id} className="px-4 md:px-6 py-4 hover:bg-secondary/20 transition-colors group">
            <div className="flex items-start gap-3">
              {/* Rank */}
              <span className="text-muted-foreground text-sm font-mono w-6 flex-shrink-0 pt-1">{i + 1}</span>

              {/* Logo */}
              {l.logo_url ? (
                <img src={l.logo_url} alt="" className="w-10 h-10 rounded-full bg-secondary object-cover flex-shrink-0 mt-0.5"
                  onError={e => { e.target.style.display = 'none'; }} />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500/30 to-amber-500/30 border border-orange-500/20 flex items-center justify-center text-sm font-bold text-orange-400 flex-shrink-0 mt-0.5">
                  {l.ticker?.charAt(0)}
                </div>
              )}

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-foreground">${l.ticker}</span>
                  {l.name && <span className="text-muted-foreground text-sm">{l.name}</span>}
                  {l.type === 'paid' && (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/20">
                      <Zap className="w-2.5 h-2.5" /> FEATURED
                    </span>
                  )}
                  {l.type === 'auto' && (
                    <span className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
                      <TrendingUp className="w-2.5 h-2.5" /> AUTO
                    </span>
                  )}
                  {l.chain && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-mono uppercase">{l.chain}</span>
                  )}
                </div>

                {l.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{l.description}</p>
                )}

                <div className="flex flex-wrap items-center gap-3 mt-2">
                  {l.price_usd && (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">Price</span>
                      <span className="text-xs font-semibold text-foreground">{formatPrice(l.price_usd)}</span>
                    </div>
                  )}
                  {l.price_change_h24 !== undefined && l.price_change_h24 !== null && (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">24h</span>
                      <PriceChange val={l.price_change_h24} />
                    </div>
                  )}
                  {l.liquidity_usd > 0 && (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">Liquidity</span>
                      <span className="text-xs font-semibold text-foreground">{formatNum(l.liquidity_usd)}</span>
                    </div>
                  )}
                  {l.volume_h24 > 0 && (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">Vol 24h</span>
                      <span className="text-xs font-semibold text-foreground">{formatNum(l.volume_h24)}</span>
                    </div>
                  )}
                  {l.market_cap > 0 && (
                    <div className="flex flex-col">
                      <span className="text-[10px] text-muted-foreground">MCap</span>
                      <span className="text-xs font-semibold text-foreground">{formatNum(l.market_cap)}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1 mt-2">
                  {l.dexscreener_api && (
                    <a href={l.dexscreener_api} target="_blank" rel="noopener noreferrer"
                      className="flex items-center gap-1 px-2 py-1 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-400 hover:bg-orange-500/20 transition-colors text-[11px] font-semibold"
                      title="DexScreener">
                      <ExternalLink className="w-3 h-3" /> DEX
                    </a>
                  )}
                  {l.website_url && (
                    <a href={l.website_url} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                      title="Website">
                      <Globe className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {l.twitter_url && (
                    <a href={l.twitter_url} target="_blank" rel="noopener noreferrer"
                      className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-sky-400 transition-colors"
                      title="X / Twitter">
                      <Twitter className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <span className="text-[10px] text-muted-foreground ml-auto">
                    {new Date(l.created_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <InfoFooter />
    </>
  );
}