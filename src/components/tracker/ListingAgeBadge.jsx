import React, { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

function formatDuration(ms) {
  const days  = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  const mins  = Math.floor((ms % 3600000) / 60000);
  const secs  = Math.floor((ms % 60000) / 1000);
  if (days > 0)   return `${days}d ${hours}h`;
  if (hours > 0)  return `${hours}h ${mins}m`;
  if (mins > 0)   return `${mins}m ${String(secs).padStart(2, '0')}s`;
  return `${secs}s`;
}

export default function ListingAgeBadge({ coin }) {
  // Gunakan pairCreatedAt (blockchain timestamp) sebagai sumber kebenaran utama
  // Fallback ke _pendingSince jika pairCreatedAt tidak ada
  const referenceTime = coin.pairCreatedAt || coin._pendingSince;
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!referenceTime) return;
    const t = setInterval(() => setNow(Date.now()), 1000); // update tiap detik
    return () => clearInterval(t);
  }, [referenceTime]);

  if (!referenceTime) return null;

  const elapsed = now - referenceTime;
  const hours   = elapsed / 3600000;
  const duration = formatDuration(elapsed);

  let colorClass, label;
  if (hours >= 24) {
    colorClass = 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10';
    label = 'Veteran';
  } else if (hours >= 6) {
    colorClass = 'text-sky-400 border-sky-400/30 bg-sky-400/10';
    label = 'Stable';
  } else if (hours >= 1) {
    colorClass = 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10';
    label = 'Active';
  } else {
    colorClass = 'text-orange-400 border-orange-400/30 bg-orange-400/10';
    label = 'New';
  }

  return (
    <div className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-mono font-bold ${colorClass}`}>
      <Clock className="w-2.5 h-2.5 flex-shrink-0" />
      <span>{duration}</span>
      <span className="opacity-70">· {label}</span>
    </div>
  );
}