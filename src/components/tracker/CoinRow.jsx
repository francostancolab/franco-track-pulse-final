import React, { useState, useEffect, useMemo } from 'react';
import RiskBadge from './RiskBadge';
import SecurityInfo from './SecurityInfo';
import SignalDisplay from './SignalDisplay';
import ListingAgeBadge from './ListingAgeBadge';
import { getRiskLevel } from '@/lib/useCryptoTracker';
import { ExternalLink, Copy, Check } from 'lucide-react';
import { AreaChart, Area, YAxis, ReferenceLine, ResponsiveContainer, Tooltip } from 'recharts';

function formatNumber(num) {
  if (num === null || num === undefined || isNaN(num) || num === 0) return '—';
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

const QUARANTINE_MS = 10 * 60 * 1000;

function getQuarantineInfo(pendingSince) {
  if (!pendingSince) return { elapsed: 0, total: QUARANTINE_MS, progress: 0, mins: 0, secs: 0 };
  const elapsed = Date.now() - pendingSince;
  const totalSecs = Math.floor(elapsed / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return {
    elapsed,
    total: QUARANTINE_MS,
    progress: Math.min(100, (elapsed / QUARANTINE_MS) * 100),
    mins,
    secs,
  };
}

function QuarantineTimer({ pendingSince }) {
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
    <div className="w-24">
      <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
        <div
          className="h-full bg-primary/70 rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="text-[10px] text-muted-foreground font-mono mt-0.5 block">
        {mins}m {String(secs).padStart(2, '0')}s / 10m
      </span>
    </div>
  );
}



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
    { t: '12h', v: lerp(p24h, p6h, 0.66) },
    { t: '6h',  v: p6h  },
    { t: '1h',  v: p1h  },
    { t: '5m',  v: p5m  },
    { t: 'Now', v: price },
  ].filter(d => d.v > 0 && isFinite(d.v));
}

function MiniSparkline({ coin }) {
  const data = useMemo(() => buildSparkData(coin), [coin.priceUsd, coin.priceChange]);
  if (data.length < 3) return null;
  const first = data[0].v;
  const last  = data[data.length - 1].v;
  const isUp  = last >= first;
  const stroke = isUp ? '#34d399' : '#f87171';
  const gradId = `crs-${coin.pairAddress?.slice(-6) || 'x'}`;
  const minV = Math.min(...data.map(d => d.v));
  const maxV = Math.max(...data.map(d => d.v));
  const pad = (maxV - minV) * 0.1 || maxV * 0.002;
  const formatVal = v => v < 0.001 ? v.toExponential(2) : v.toFixed(v < 1 ? 6 : 4);

  return (
    <div className="w-20 h-10 flex-shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <YAxis domain={[minV - pad, maxV + pad]} hide />
          <ReferenceLine y={first} stroke={stroke} strokeDasharray="2 3" strokeOpacity={0.3} strokeWidth={1} />
          <Area type="monotone" dataKey="v" stroke={stroke} strokeWidth={1.5}
            fill={`url(#${gradId})`} dot={false}
            activeDot={{ r: 2, fill: stroke, strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Tooltip content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            return (
              <div className="bg-card border border-border/60 rounded px-2 py-1 text-[10px] font-mono text-foreground shadow-lg">
                <div className="text-muted-foreground">{payload[0].payload.t}</div>
                <div className={isUp ? 'text-emerald-400' : 'text-red-400'}>${formatVal(payload[0].value)}</div>
              </div>
            );
          }} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function PctCell({ value }) {
  const isPos = value >= 0;
  return (
    <td className={`py-3 px-4 font-mono text-sm font-semibold ${isPos ? 'text-emerald-400' : 'text-red-400'}`}>
      {isPos ? '+' : ''}{value.toFixed(2)}%
    </td>
  );
}

export default function CoinRow({ coin, index, showAI = false, showTimer = false }) {
  const [copied, setCopied] = useState(false);

  const pc5m  = coin.priceChange?.m5  || 0;
  const pc1h  = coin.priceChange?.h1  || 0;
  const pc6h  = coin.priceChange?.h6  || 0;
  const pc24h = coin.priceChange?.h24 || 0;
  const mc    = coin.marketCap || 0;
  const chain = coin.chainId || 'solana';
  const dexUrl = coin.url || `https://dexscreener.com/${chain}/${coin.pairAddress}`;

  const tokenImg = coin.info?.imageUrl || coin.baseToken?.logoURI || null;
  const symbol   = coin.baseToken?.symbol || '???';
  const name     = coin.baseToken?.name   || '';
  const liq      = coin.liquidity?.usd    || 0;
  const vol24    = coin.volume?.h24       || 0;

  const handleCopy = () => {
    const addr = coin.baseToken?.address;
    if (!addr) return;
    navigator.clipboard.writeText(addr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  const flashClass = coin._priceFlash === 1
    ? 'bg-emerald-500/5'
    : coin._priceFlash === -1
    ? 'bg-red-500/5'
    : '';

  return (
    <tr
      className={`border-b border-border/40 hover:bg-secondary/30 transition-colors group ${flashClass}`}
    >
      {/* # */}
      <td className="py-3 px-4 text-muted-foreground text-sm font-mono">{index + 1}</td>

      {/* Token info */}
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          {tokenImg ? (
            <img
              src={tokenImg}
              alt=""
              className="w-8 h-8 rounded-full bg-secondary object-cover flex-shrink-0"
              onError={e => { e.target.style.display = 'none'; }}
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-xs font-bold text-muted-foreground flex-shrink-0">
              {symbol.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm text-foreground">{symbol}</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-mono uppercase">
                {chain}
              </span>
            </div>
            <div className="text-xs text-muted-foreground truncate max-w-[130px]">{name}</div>
            <div className="mt-1"><ListingAgeBadge coin={coin} /></div>
          </div>
        </div>
      </td>

      {/* Price */}
      <td className="py-3 px-4 font-mono text-sm font-medium">
        <div className="flex items-center gap-2">
          <div className="flex flex-col gap-0.5">
            <span>{formatPrice(coin.priceUsd)}</span>
            <SignalDisplay coin={coin} compact />
          </div>
          <MiniSparkline coin={coin} />
        </div>
      </td>

      {/* 5m % */}
      <PctCell value={pc5m} />

      {/* 1H % */}
      <PctCell value={pc1h} />

      {/* 6H % */}
      <PctCell value={pc6h} />

      {/* 24H % */}
      <PctCell value={pc24h} />

      {/* Age */}
      <td className="py-3 px-4 font-mono text-sm text-muted-foreground">
        {formatAge(coin.pairCreatedAt)}
      </td>

      {/* Liquidity */}
      <td className="py-3 px-4 font-mono text-sm">
        {formatNumber(liq)}
      </td>

      {/* Vol 24H */}
      <td className="py-3 px-4 font-mono text-sm font-medium">
        {formatNumber(vol24)}
      </td>

      {/* Market Cap */}
      <td className="py-3 px-4 font-mono text-sm text-muted-foreground">
        {formatNumber(mc)}
      </td>

      {/* AI Score + Security + Age */}
      {showAI && (
        <td className="py-3 px-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <RiskBadge level={getRiskLevel(coin._aiScore)} score={coin._aiScore} />
              <SecurityInfo coin={coin} />
            </div>
            <ListingAgeBadge coin={coin} />
          </div>
        </td>
      )}

      {/* Quarantine timer */}
      {showTimer && (
        <td className="py-3 px-4">
          <QuarantineTimer pendingSince={coin._pendingSince} />
        </td>
      )}

      {/* Actions */}
      <td className="py-3 px-4">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-primary transition-colors"
            title="Copy token address"
          >
            {copied
              ? <Check className="w-3.5 h-3.5 text-emerald-400" />
              : <Copy className="w-3.5 h-3.5" />
            }
          </button>
          <a
            href={dexUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded hover:bg-secondary text-muted-foreground hover:text-primary transition-colors"
            title="Open on DexScreener"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </td>
    </tr>
  );
}