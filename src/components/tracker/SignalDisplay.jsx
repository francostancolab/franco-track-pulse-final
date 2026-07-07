import React from 'react';

export function analyzeSignal(coin) {
  const pc1h  = coin.priceChange?.h1  || 0;
  const pc6h  = coin.priceChange?.h6  || 0;
  const pc24h = coin.priceChange?.h24 || 0;
  const liq   = coin.liquidity?.usd   || 0;
  const buys24  = coin.txns?.h24?.buys  || 0;
  const sells24 = coin.txns?.h24?.sells || 0;
  const buys1h  = coin.txns?.h1?.buys   || 0;
  const sells1h = coin.txns?.h1?.sells  || 0;
  const total24 = buys24 + sells24;
  const total1h = buys1h + sells1h;
  const br24 = total24 > 0 ? buys24 / total24 : 0.5;
  const br1h = total1h > 0 ? buys1h / total1h : 0.5;

  if (pc1h > 200) return {
    signal: '🚨 EXIT NOW — Extreme pump detected',
    signalColor: 'text-red-500',
    risk: 'CRITICAL',
    riskColor: 'text-red-400',
    warning: 'Likely rug pull or coordinated dump. Exit immediately.'
  };
  if (pc1h > 80) return {
    signal: '🔥 TAKE PROFIT — Price severely overextended',
    signalColor: 'text-red-400',
    risk: 'CRITICAL',
    riskColor: 'text-red-400',
    warning: 'High reversal risk. Secure gains now, do not be greedy.'
  };
  if (pc1h > 30) return {
    signal: '⚡ SURGE — Consider taking partial profits',
    signalColor: 'text-orange-400',
    risk: 'HIGH',
    riskColor: 'text-orange-400',
    warning: 'Momentum can reverse fast. Use a tight stop-loss.'
  };
  if (pc1h > 10 && br24 > 0.6 && br1h > 0.6) return {
    signal: '📈 BUY SIGNAL — Uptrend with strong buying pressure',
    signalColor: 'text-emerald-400',
    risk: 'MEDIUM',
    riskColor: 'text-yellow-400',
    warning: 'Confirm volume is genuine. Never invest more than you can afford to lose.'
  };
  if (pc1h > 5 && pc24h > 5 && pc6h > 0) return {
    signal: '📈 POSITIVE — Rising across all timeframes',
    signalColor: 'text-emerald-400',
    risk: 'MEDIUM',
    riskColor: 'text-yellow-400',
    warning: 'Memecoins are volatile. Always use a stop-loss.'
  };
  if (pc1h > 3 && pc24h < -10) return {
    signal: '🔄 RECOVERY — Bouncing from recent low',
    signalColor: 'text-yellow-400',
    risk: 'MEDIUM-HIGH',
    riskColor: 'text-orange-400',
    warning: 'Could be a dead-cat bounce. Wait for volume confirmation.'
  };
  if (Math.abs(pc1h) <= 2 && Math.abs(pc24h) <= 5) return {
    signal: '➡️ NEUTRAL — Price consolidating, await breakout',
    signalColor: 'text-sky-400',
    risk: 'LOW',
    riskColor: 'text-sky-400',
    warning: 'Wait for a clear directional move before entering.'
  };
  if (pc1h < 0 && pc1h > -5 && pc24h > -5) return {
    signal: '↘️ MINOR PULLBACK — Trend may still be intact',
    signalColor: 'text-yellow-400',
    risk: 'LOW-MEDIUM',
    riskColor: 'text-yellow-400',
    warning: 'Monitor closely. Small pullbacks can deepen quickly.'
  };
  if (pc1h < -5 && br24 > 0.65 && liq > 10000) return {
    signal: '💎 POSSIBLE ENTRY — Dip with strong buyer support',
    signalColor: 'text-yellow-300',
    risk: 'MEDIUM',
    riskColor: 'text-yellow-400',
    warning: 'Could drop further. Set strict stop-loss before entering.'
  };
  if (pc1h < -15 && pc24h > -5) return {
    signal: '📉 SHARP DROP — Watch support levels closely',
    signalColor: 'text-orange-400',
    risk: 'HIGH',
    riskColor: 'text-orange-400',
    warning: 'Do not catch a falling knife. Wait for stabilization.'
  };
  if (pc24h < -40 && liq > 20000) return {
    signal: '🔻 DANGER — Heavy sell-off, possible capitulation',
    signalColor: 'text-red-400',
    risk: 'CRITICAL',
    riskColor: 'text-red-400',
    warning: 'May be a rug or mass exit. Avoid until confirmed recovery.'
  };
  if (pc1h < -10 && pc24h < -20) return {
    signal: '⛔ AVOID — Strong downtrend on all timeframes',
    signalColor: 'text-red-400',
    risk: 'CRITICAL',
    riskColor: 'text-red-400',
    warning: 'High risk of further loss. Do not trade against the trend.'
  };
  if (pc1h < -5) return {
    signal: '📉 DROPPING — Wait for stabilization before entering',
    signalColor: 'text-orange-400',
    risk: 'HIGH',
    riskColor: 'text-orange-400',
    warning: 'Let price find support first. Patience protects your capital.'
  };
  if (pc1h >= 0 && pc24h < -15) return {
    signal: '↗️ WATCH — Potential bounce, needs confirmation',
    signalColor: 'text-yellow-400',
    risk: 'MEDIUM-HIGH',
    riskColor: 'text-orange-400',
    warning: 'May be temporary. Volume spike required to confirm reversal.'
  };
  if (br24 >= 0.5) return {
    signal: '📈 MILD UPTREND — Moderate buying interest',
    signalColor: 'text-emerald-400',
    risk: 'MEDIUM',
    riskColor: 'text-yellow-400',
    warning: 'Memecoins carry extreme risk. Always DYOR and trade carefully.'
  };
  return {
    signal: '⚪ WATCH — No clear signal at this time',
    signalColor: 'text-muted-foreground',
    risk: 'UNKNOWN',
    riskColor: 'text-muted-foreground',
    warning: 'Insufficient data for analysis. Do not trade blindly.'
  };
}

export default function SignalDisplay({ coin, compact = false }) {
  const a = analyzeSignal(coin);

  if (compact) {
    return (
      <div className="space-y-0.5 mt-0.5">
        <div className={`text-[10px] font-semibold leading-tight ${a.signalColor}`}>{a.signal}</div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={`text-[9px] font-bold ${a.riskColor}`}>Risk: {a.risk}</span>
          <span className="text-[9px] text-muted-foreground leading-tight">⚠️ {a.warning}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0.5 mt-1">
      <div className={`text-[11px] font-semibold leading-tight ${a.signalColor}`}>{a.signal}</div>
      <div className={`text-[10px] font-bold ${a.riskColor}`}>Risk Level: {a.risk}</div>
      <div className="text-[10px] text-muted-foreground leading-tight">⚠️ {a.warning}</div>
    </div>
  );
}