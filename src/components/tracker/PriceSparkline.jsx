import React, { useMemo } from 'react';
import { AreaChart, Area, YAxis, ReferenceLine, ResponsiveContainer, Tooltip } from 'recharts';

function buildSparkData(coin) {
  const price = parseFloat(coin.priceUsd) || 0;
  if (!price) return [];

  const pc5m  = coin.priceChange?.m5  || 0;
  const pc1h  = coin.priceChange?.h1  || 0;
  const pc6h  = coin.priceChange?.h6  || 0;
  const pc24h = coin.priceChange?.h24 || 0;

  // Reconstruct actual historical prices from percentage changes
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

const formatVal = v => {
  if (!v) return '—';
  if (v < 0.0001) return `$${v.toExponential(2)}`;
  if (v < 0.01)   return `$${v.toFixed(6)}`;
  if (v < 1)      return `$${v.toFixed(4)}`;
  return `$${v.toLocaleString('en-US', { maximumFractionDigits: 4 })}`;
};

export default function PriceSparkline({ coin }) {
  const data = useMemo(() => buildSparkData(coin), [coin.priceUsd, coin.priceChange]);

  if (data.length < 3) return null;

  const first  = data[0].v;
  const last   = data[data.length - 1].v;
  const isUp   = last >= first;
  const stroke = isUp ? '#34d399' : '#f87171';
  const gradId = `sg-${(coin.pairAddress || 'x').slice(-6)}`;

  const vals  = data.map(d => d.v);
  const minV  = Math.min(...vals);
  const maxV  = Math.max(...vals);
  const pad   = (maxV - minV) * 0.08 || maxV * 0.002;

  return (
    <div className="w-20 h-10 inline-block">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor={stroke} stopOpacity={0.35} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <YAxis domain={[minV - pad, maxV + pad]} hide />
          <ReferenceLine y={first} stroke={stroke} strokeDasharray="2 3" strokeOpacity={0.35} strokeWidth={1} />
          <Area
            type="monotone"
            dataKey="v"
            stroke={stroke}
            strokeWidth={1.8}
            fill={`url(#${gradId})`}
            dot={false}
            activeDot={{ r: 2.5, fill: stroke, strokeWidth: 0 }}
            isAnimationActive={false}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              return (
                <div className="bg-card border border-border/60 rounded px-2 py-1 text-[10px] font-mono shadow-lg">
                  <div className="text-muted-foreground">{payload[0].payload.t}</div>
                  <div className={isUp ? 'text-emerald-400' : 'text-red-400'}>{formatVal(payload[0].value)}</div>
                </div>
              );
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}