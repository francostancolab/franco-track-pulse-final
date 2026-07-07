import React, { useState, useEffect, useMemo } from 'react';
import RiskBadge from './RiskBadge';
import SecurityInfo from './SecurityInfo';
import SignalDisplay from './SignalDisplay';
import ListingAgeBadge from './ListingAgeBadge';
import { getRiskLevel } from '@/lib/useCryptoTracker';
import { ExternalLink, Copy, Check } from 'lucide-react';
import { AreaChart, Area, YAxis, ReferenceLine, ResponsiveContainer, Tooltip } from 'recharts';



function buildSparkData(coin) {
  const price = parseFloat(coin.priceUsd) || 0;
  if (!price) return [];
  const pc5m  = coin.priceChange?.m5  || 0;
  const pc1h  = coin.priceChange?.h1  || 0;
  const pc6h  = coin.priceChange?.h6  || 0;
  const pc24h = coin.priceChange?.h24 || 0;
  const p24h = price / (1 + pc24h / 100);
  const p6h  = price / (1 + pc6h  / 100);
  const p1h  = price / (1 + pc1h  / 100);
  const p5m  = price / (1 + pc5m  / 100);
  const lerp = (a, b, t) => a + (b - a) * t;
  return [
    { t: '24h', v: p24h },
    { t: '18h', v: lerp(p24h, p6h, 0.33) },
    { t: '12h', v: lerp(p24h, p6h, 0.66) },
    { t: '6h',  v: p6h  },
    { t: '3h',  v: lerp(p6h, p1h, 0.5) },
    { t: '1h',  v: p1h  },
    { t: '30m', v: lerp(p1h, p5m, 0.5) },
    { t: '5m',  v: p5m  },
    { t: 'Now', v: price },
  ].filter(d => d.v > 0 && isFinite(d.v));
}

function MiniChart({ coin }) {
  const data = useMemo(() => buildSparkData(coin), [coin.priceUsd, coin.priceChange]);
  if (data.length < 3) return null;
  const first = data[0].v;
  const last  = data[data.length - 1].v;
  const isUp  = last >= first;
  const stroke = isUp ? '#34d399' : '#f87171';
  const gradId = `mg-${coin.pairAddress?.slice(-6) || 'x'}`;
  const minV = Math.min(...data.map(d => d.v));
  const maxV = Math.max(...data.map(d => d.v));
  const formatVal = v => v < 0.001 ? v.toExponential(2) : v.toFixed(v < 1 ? 6 : 4);

  const pad = (maxV - minV) * 0.08 || maxV * 0.002;

  return (
    <div className="w-full h-16">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, left: 4, bottom: 4 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <YAxis domain={[minV - pad, maxV + pad]} hide />
          <ReferenceLine y={first} stroke={stroke} strokeDasharray="2 3" strokeOpacity={0.3} strokeWidth={1} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={stroke}
            strokeWidth={2}
            fill={`url(#${gradId})`}
            dot={false}
            activeDot={{ r: 3, fill: stroke, strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="bg-card border border-border/60 rounded px-2 py-1 text-[10px] font-mono text-foreground shadow-lg">
                  <div className="text-muted-foreground">{payload[0].payload.t}</div>
                  <div className={isUp ? 'text-emerald-400' : 'text-red-400'}>${formatVal(payload[0].value)}</div>
                </div>
              );
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const QUARANTINE_MS = 10 * 60 * 1000;

function formatNumber(num) {
  if (!num || isNaN(num) || num === 0) return '—';
  if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
  if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
  if (num >= 1e3) return `$${(num / 1e3).toFixed(1)}K`;
  return `$${num.toFixed(2)}`;
}

function formatPrice(price) {
  if (!price) return '—';
  const num = typeof price === 'string' ? parseFloat(price) : price;
  if (!num || isNaN(num)) return '—';
  if (num < 0.000001) return `$${num.toFixed(10).replace(/\.?0+$/, '')}`;
  if (num < 0.0001)   return `$${num.toFixed(8)}`;
  if (num < 0.01)     return `$${num.toFixed(6)}`;
  if (num < 1)        return `$${num.toFixed(4)}`;
  if (num < 1000)     return `$${num.toFixed(2)}`;
  return `$${num.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

function formatAge(pairCreatedAt) {
  if (!pairCreatedAt) return '—';
  const ms = Date.now() - pairCreatedAt;
  const mins = Math.floor(ms / 60000);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  return `${mins}m`;
}

function QuarantineTimerMobile({ pendingSince }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const elapsed = pendingSince ? now - pendingSince : 0;
  const totalSecs = Math.floor(elapsed / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  const progress = Math.min(100, (elapsed / QUARANTINE_MS) * 100);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] text-muted-foreground font-mono">Quarantine</span>
        <span className="text-[10px] text-primary font-mono font-bold">
          {mins}m {String(secs).padStart(2, '0')}s / 10m
        </span>
      </div>
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div className="h-full bg-primary/70 rounded-full transition-none" style={{ width: `${progress}%` }} />
      </div>
    </div>
  );
}

export default function MobileCoinCard({ coin, index, showAI = false, showTimer = false }) {
  const [copied, setCopied] = useState(false);

  const symbol  = coin.baseToken?.symbol || '???';
  const name    = coin.baseToken?.name   || '';
  const chain   = coin.chainId || 'solana';
  const dexUrl  = coin.url || `https://dexscreener.com/${chain}/${coin.pairAddress}`;
  const tokenImg = coin.info?.imageUrl || coin.baseToken?.logoURI || null;

  const pc1h  = coin.priceChange?.h1  || 0;
  const pc24h = coin.priceChange?.h24 || 0;
  const liq   = coin.liquidity?.usd   || 0;
  const vol24 = coin.volume?.h24      || 0;
  const mc    = coin.marketCap        || 0;

  const handleCopy = () => {
    const addr = coin.baseToken?.address;
    if (!addr) return;
    navigator.clipboard.writeText(addr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const flashClass = coin._priceFlash === 1
    ? 'bg-emerald-500/10'
    : coin._priceFlash === -1
    ? 'bg-red-500/10'
    : 'bg-card';

  return (
    <div className={`${flashClass} border-b border-border/40 p-3`}>
      {/* Row 1: Index + Token + Actions */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-muted-foreground text-xs font-mono w-5 flex-shrink-0">{index + 1}</span>

        {tokenImg ? (
          <img src={tokenImg} alt="" className="w-8 h-8 rounded-full bg-secondary object-cover flex-shrink-0"
            onError={e => { e.target.style.display = 'none'; }} />
        ) : (
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
            {symbol.charAt(0)}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-sm text-foreground">{symbol}</span>
            <span className="text-[9px] px-1 py-0.5 rounded bg-secondary text-muted-foreground font-mono uppercase">{chain}</span>
          </div>
          <div className="text-[11px] text-muted-foreground truncate">{name}</div>
        </div>

        {/* Actions always visible on mobile */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={handleCopy}
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-primary transition-colors"
            title="Copy address">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
          <a href={dexUrl} target="_blank" rel="noopener noreferrer"
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-primary transition-colors">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Row 2: Price + % changes + mini chart */}
      <div className="flex items-start gap-2 mb-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 mb-1">
            <div>
              <div className="text-[10px] text-muted-foreground">Price</div>
              <div className="font-mono text-sm font-semibold text-foreground">{formatPrice(coin.priceUsd)}</div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground">1H</div>
              <div className={`font-mono text-xs font-bold ${pc1h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {pc1h >= 0 ? '+' : ''}{pc1h.toFixed(2)}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground">24H</div>
              <div className={`font-mono text-xs font-bold ${pc24h >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {pc24h >= 0 ? '+' : ''}{pc24h.toFixed(2)}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-[10px] text-muted-foreground">Age</div>
              <div className="font-mono text-xs text-muted-foreground">{formatAge(coin.pairCreatedAt)}</div>
            </div>
          </div>
          <MiniChart coin={coin} />
          <SignalDisplay coin={coin} compact />
        </div>
      </div>

      {/* Row 3: Vol / Liq / MC */}
      <div className="flex items-center gap-2 mb-2">
        <div className="flex-1">
          <div className="text-[10px] text-muted-foreground">Vol 24H</div>
          <div className="font-mono text-xs font-medium">{formatNumber(vol24)}</div>
        </div>
        <div className="flex-1">
          <div className="text-[10px] text-muted-foreground">Liquidity</div>
          <div className="font-mono text-xs">{formatNumber(liq)}</div>
        </div>
        <div className="flex-1">
          <div className="text-[10px] text-muted-foreground">Mkt Cap</div>
          <div className="font-mono text-xs text-muted-foreground">{formatNumber(mc)}</div>
        </div>
      </div>

      {/* Row 4: AI Score + Listing Age */}
      {showAI && (
        <div className="flex items-center flex-wrap gap-2 mb-2">
          <RiskBadge level={getRiskLevel(coin._aiScore)} score={coin._aiScore} />
          <SecurityInfo coin={coin} />
          <ListingAgeBadge coin={coin} />
        </div>
      )}

      {/* Row 4b: Listing Age (non-AI view) */}
      {!showAI && (
        <div className="mb-1">
          <ListingAgeBadge coin={coin} />
        </div>
      )}

      {/* Row 5: Quarantine */}
      {showTimer && <QuarantineTimerMobile pendingSince={coin._pendingSince} />}
    </div>
  );
}