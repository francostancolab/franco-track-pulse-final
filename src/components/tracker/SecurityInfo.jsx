import React, { useState } from 'react';
import { Shield, AlertTriangle, XOctagon, Info, Activity, ExternalLink } from 'lucide-react';
import { getRiskLevel } from '@/lib/useCryptoTracker';

function getSecurityDetails(coin) {
  const liq    = coin.liquidity?.usd || 0;
  const vol24  = coin.volume?.h24    || 0;
  const vol6h  = coin.volume?.h6     || 0;
  const vol1h  = coin.volume?.h1     || 0;
  const mc     = coin.marketCap      || 0;
  const score  = coin._aiScore       || 0;
  const age    = coin.pairCreatedAt  ? (Date.now() - coin.pairCreatedAt) / 60000 : 0;
  const pc1h   = coin.priceChange?.h1  || 0;
  const pc6h   = coin.priceChange?.h6  || 0;
  const pc24h  = coin.priceChange?.h24 || 0;
  const buys24 = coin.txns?.h24?.buys  || 0;
  const sells24= coin.txns?.h24?.sells || 0;
  const buys1h = coin.txns?.h1?.buys   || 0;
  const sells1h= coin.txns?.h1?.sells  || 0;
  const total24= buys24 + sells24;
  const total1h= buys1h + sells1h;
  const buyRatio24 = total24 > 0 ? ((buys24 / total24) * 100).toFixed(0) : 0;
  const buyRatio1h = total1h > 0 ? ((buys1h / total1h) * 100).toFixed(0) : 0;

  const flags     = [];
  const positives = [];
  const warnings  = [];

  // ── Liquidity analysis ───────────────────────────────────────────────────
  if      (liq < 1000)   flags.push({ text: 'Critically low liquidity (<$1K)', severity: 'high' });
  else if (liq < 5000)   flags.push({ text: 'Very low liquidity (<$5K)', severity: 'high' });
  else if (liq < 15000)  warnings.push('Low liquidity ($5K–$15K)');
  else if (liq < 50000)  positives.push('Moderate liquidity ($15K–$50K)');
  else if (liq < 200000) positives.push('Good liquidity ($50K–$200K)');
  else                   positives.push('Strong liquidity (>$200K)');

  // ── Volume analysis ──────────────────────────────────────────────────────
  if      (vol24 < 500)   flags.push({ text: 'Near-zero 24H volume (<$500)', severity: 'high' });
  else if (vol24 < 5000)  warnings.push('Very low 24H volume (<$5K)');
  else if (vol24 > 200000)positives.push('Excellent 24H volume (>$200K)');
  else if (vol24 > 50000) positives.push('High 24H volume (>$50K)');

  // Volume trend: 1H vs avg
  const avgHourlyVol = vol24 / 24;
  if (vol1h > avgHourlyVol * 3 && vol1h > 1000) positives.push('Volume spike detected (1H >3× avg)');
  else if (vol1h < avgHourlyVol * 0.2 && vol24 > 5000) warnings.push('Volume declining (1H <20% of avg)');

  // ── Price change analysis ────────────────────────────────────────────────
  if      (pc1h > 500)  flags.push({ text: 'Extreme pump 1H >500% — likely manipulation', severity: 'high' });
  else if (pc1h > 200)  flags.push({ text: 'Very high pump 1H >200%', severity: 'high' });
  else if (pc1h > 100)  warnings.push('Strong pump 1H >100% — caution');
  else if (pc1h > 30)   positives.push(`Positive momentum 1H +${pc1h.toFixed(1)}%`);
  else if (pc1h < -50)  flags.push({ text: `Heavy 1H dump (${pc1h.toFixed(1)}%)`, severity: 'high' });
  else if (pc1h < -20)  warnings.push(`Price drop 1H (${pc1h.toFixed(1)}%)`);

  if      (pc24h > 200) warnings.push(`Large 24H pump (+${pc24h.toFixed(1)}%) — watch for dump`);
  else if (pc24h > 50)  positives.push(`Strong 24H gain (+${pc24h.toFixed(1)}%)`);
  else if (pc24h < -60) flags.push({ text: `Major 24H dump (${pc24h.toFixed(1)}%)`, severity: 'high' });
  else if (pc24h < -30) warnings.push(`Significant 24H loss (${pc24h.toFixed(1)}%)`);

  if (pc6h > 0 && pc1h > 0 && pc24h > 0) positives.push('Consistent upward trend (1H/6H/24H)');

  // ── Token age ────────────────────────────────────────────────────────────
  if      (age < 10)  flags.push({ text: 'Extremely new token (<10 min) — high risk', severity: 'high' });
  else if (age < 30)  warnings.push('Very new token (<30 min)');
  else if (age < 60)  warnings.push('New token (<1 hour)');
  else if (age > 720) positives.push(`Established token (${(age/60).toFixed(0)}h old)`);
  else if (age > 120) positives.push(`Token age: ${(age/60).toFixed(1)} hours`);

  // ── Buy/sell pressure ────────────────────────────────────────────────────
  if      (+buyRatio24 >= 75) positives.push(`Strong buy pressure 24H (${buyRatio24}% buys)`);
  else if (+buyRatio24 >= 55) positives.push(`Positive buy ratio 24H (${buyRatio24}% buys)`);
  else if (+buyRatio24 <= 25) flags.push({ text: `Heavy sell pressure 24H (${100-buyRatio24}% sells)`, severity: 'medium' });
  else if (+buyRatio24 <= 40) warnings.push(`Sell pressure dominates 24H (${100-buyRatio24}% sells)`);

  if (+buyRatio1h >= 70 && total1h > 5) positives.push(`Buy surge last 1H (${buyRatio1h}% buys)`);

  // ── Market cap ───────────────────────────────────────────────────────────
  if      (mc > 1e7)  positives.push('Market cap >$10M');
  else if (mc > 1e6)  positives.push('Market cap >$1M');
  else if (mc < 50000 && mc > 0) warnings.push('Very low market cap (<$50K)');

  // ── Vol/Liq ratio (momentum signal) ──────────────────────────────────────
  const volLiqRatio = liq > 0 ? vol24 / liq : 0;
  if      (volLiqRatio > 10) positives.push(`High vol/liq ratio (${volLiqRatio.toFixed(1)}×) — active trading`);
  else if (volLiqRatio < 0.1 && liq > 5000) warnings.push('Very low vol/liq ratio — low activity');

  return { flags, positives, warnings, liq, vol24, vol1h, score, age, buys24, sells24, buyRatio24, buyRatio1h, total1h, mc, pc6h };
}

export default function SecurityInfo({ coin }) {
  const [open, setOpen] = useState(false);
  const level = getRiskLevel(coin._aiScore);
  const { flags, positives, warnings, buys24, sells24, buyRatio24, buyRatio1h, total1h } = getSecurityDetails(coin);

  const colors = { safe: 'text-emerald-400', medium: 'text-amber-400', danger: 'text-red-400' };
  const icons  = { safe: Shield, medium: AlertTriangle, danger: XOctagon };
  const Icon   = icons[level] || AlertTriangle;

  const tokenAddress = coin.baseToken?.address || '';
  const rugcheckUrl  = tokenAddress ? `https://rugcheck.xyz/tokens/${tokenAddress}` : null;
  const dexUrl       = coin.url || `https://dexscreener.com/solana/${coin.pairAddress}`;

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-1 px-2 py-1 rounded-lg border bg-secondary/50 hover:bg-secondary transition-colors ${colors[level]} border-current/20`}
      >
        <Icon className="w-3.5 h-3.5" />
        <Info className="w-3 h-3 opacity-60" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-8 z-50 w-72 bg-card border border-border rounded-xl shadow-2xl p-3 text-xs">
            
            {/* Header */}
            <div className="font-semibold text-foreground mb-2 flex items-center gap-1.5">
              <Icon className={`w-3.5 h-3.5 ${colors[level]}`} />
              Security Analysis
              <span className={`ml-auto font-mono font-bold ${colors[level]}`}>
                Score: {coin._aiScore}/100
              </span>
            </div>

            {/* Score bar */}
            <div className="mb-3">
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    level === 'safe' ? 'bg-emerald-400' :
                    level === 'medium' ? 'bg-amber-400' : 'bg-red-400'
                  }`}
                  style={{ width: `${coin._aiScore}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5">
                <span>0 — Danger</span>
                <span>35 — Medium</span>
                <span>60 — Safe</span>
              </div>
            </div>

            {/* Txn stats 24H + 1H */}
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              <div className="p-1.5 rounded-lg bg-secondary/50">
                <div className="text-muted-foreground mb-0.5 text-[9px] uppercase tracking-wider">Txns 24H</div>
                <div className="flex gap-1">
                  <span className="text-emerald-400 font-mono">{buys24}B</span>
                  <span className="text-muted-foreground">/</span>
                  <span className="text-red-400 font-mono">{sells24}S</span>
                  <span className="ml-auto text-muted-foreground">{buyRatio24}%</span>
                </div>
              </div>
              <div className="p-1.5 rounded-lg bg-secondary/50">
                <div className="text-muted-foreground mb-0.5 text-[9px] uppercase tracking-wider">Txns 1H</div>
                <div className="flex gap-1">
                  <span className="text-muted-foreground font-mono">{total1h} txns</span>
                  <span className="ml-auto text-emerald-400">{buyRatio1h}% buy</span>
                </div>
              </div>
            </div>

            {/* Positives */}
            {positives.length > 0 && (
              <div className="mb-2">
                <div className="text-emerald-400 font-medium mb-1">✅ Positives</div>
                {positives.map((p, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-emerald-300/80 mb-0.5">
                    <span className="mt-0.5 shrink-0">•</span>
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Warnings */}
            {warnings.length > 0 && (
              <div className="mb-2">
                <div className="text-amber-400 font-medium mb-1">⚠️ Warnings</div>
                {warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-1.5 text-amber-300/80 mb-0.5">
                    <span className="mt-0.5 shrink-0">•</span>
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Flags */}
            {flags.length > 0 && (
              <div className="mb-2">
                <div className="text-red-400 font-medium mb-1">🚨 Red Flags</div>
                {flags.map((f, i) => (
                  <div key={i} className={`flex items-start gap-1.5 mb-0.5 ${
                    f.severity === 'high' ? 'text-red-400' : 'text-amber-400'
                  }`}>
                    <span className="mt-0.5 shrink-0">•</span>
                    <span>{f.text}</span>
                  </div>
                ))}
              </div>
            )}

            {flags.length === 0 && positives.length === 0 && warnings.length === 0 && (
              <div className="text-muted-foreground text-center py-2">Not enough data to analyze</div>
            )}

            {/* RugCheck + DexScreener links */}
            <div className="mt-2 pt-2 border-t border-border flex gap-2">
              {rugcheckUrl && (
                <a
                  href={rugcheckUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-colors text-[10px] font-semibold"
                >
                  <Shield className="w-3 h-3" />
                  RugCheck
                  <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                </a>
              )}
              <a
                href={dexUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 transition-colors text-[10px] font-semibold"
              >
                <Activity className="w-3 h-3" />
                DexScreener
                <ExternalLink className="w-2.5 h-2.5 opacity-60" />
              </a>
            </div>

            <div className="mt-2 text-muted-foreground text-[9px] text-center">
              ⚠️ Not financial advice. Always DYOR.
            </div>
          </div>
        </>
      )}
    </div>
  );
}