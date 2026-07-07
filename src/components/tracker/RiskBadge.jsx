import React from 'react';
import { Shield, AlertTriangle, XOctagon } from 'lucide-react';

const config = {
  safe: {
    icon: Shield,
    label: 'SAFE',
    emoji: '🟢',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/20',
    text: 'text-emerald-400',
  },
  medium: {
    icon: AlertTriangle,
    label: 'MEDIUM',
    emoji: '🟡',
    bg: 'bg-amber-500/10',
    border: 'border-amber-500/20',
    text: 'text-amber-400',
  },
  danger: {
    icon: XOctagon,
    label: 'DANGER',
    emoji: '🔴',
    bg: 'bg-red-500/10',
    border: 'border-red-500/20',
    text: 'text-red-400',
  },
};

export default function RiskBadge({ level, score }) {
  const c = config[level] || config.medium;

  return (
    <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${c.bg} ${c.border}`}>
      <span className="text-xs">{c.emoji}</span>
      <span className={`text-xs font-semibold font-mono ${c.text}`}>{score}</span>
      <span className={`text-[10px] font-medium uppercase tracking-wider ${c.text}`}>{c.label}</span>
    </div>
  );
}