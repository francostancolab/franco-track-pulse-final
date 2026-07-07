import React, { useState, useMemo } from 'react';
import CoinRow from './CoinRow';
import MobileCoinCard from './MobileCoinCard';
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react';

const SORT_FN = {
  price: c => parseFloat(c.priceUsd) || 0,
  m5:    c => c.priceChange?.m5  || 0,
  h1:    c => c.priceChange?.h1  || 0,
  h6:    c => c.priceChange?.h6  || 0,
  h24:   c => c.priceChange?.h24 || 0,
  age:   c => c.pairCreatedAt || 0,
  liq:   c => c.liquidity?.usd || 0,
  vol24: c => c.volume?.h24 || 0,
  mc:    c => c.marketCap || 0,
  score: c => c._aiScore || 0,
};

function SortIcon({ field, sortKey, sortDir }) {
  if (sortKey !== field) return <ChevronsUpDown className="w-3 h-3 opacity-25" />;
  return sortDir === 'asc'
    ? <ChevronUp className="w-3 h-3 text-primary" />
    : <ChevronDown className="w-3 h-3 text-primary" />;
}

export default function CoinTable({ coins, showAI = false, showTimer = false, emptyMessage = "No data" }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const filtered = useMemo(() => {
    let list = coins;
    if (sortKey && SORT_FN[sortKey]) {
      const fn = SORT_FN[sortKey];
      list = [...list].sort((a, b) =>
        sortDir === 'desc' ? fn(b) - fn(a) : fn(a) - fn(b)
      );
    }
    return list;
  }, [coins, sortKey, sortDir]);

  const Th = ({ label, field, cls = '' }) => (
    <th
      onClick={field ? () => handleSort(field) : undefined}
      className={`py-3 px-4 text-left text-[11px] font-bold text-muted-foreground uppercase tracking-widest select-none
        ${field ? 'cursor-pointer hover:text-orange-400 transition-colors' : ''} ${cls}`}
    >
      <div className="flex items-center gap-1">
        {label}
        {field && <SortIcon field={field} sortKey={sortKey} sortDir={sortDir} />}
      </div>
    </th>
  );

  const colSpan = 12 + (showAI ? 1 : 0) + (showTimer ? 1 : 0);

  return (
    <div>
      {/* Mobile card layout */}
      <div className="md:hidden">
        {filtered.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-sm">{emptyMessage}</div>
        ) : (
          filtered.map((coin, i) => (
            <MobileCoinCard
              key={coin.pairAddress || `${coin.baseToken?.address}-${i}`}
              coin={coin}
              index={i}
              showAI={showAI}
              showTimer={showTimer}
            />
          ))
        )}
      </div>

      {/* Desktop table layout */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full min-w-[1000px]">
          <thead>
            <tr className="border-b border-orange-500/10 bg-card/80">
              <Th label="#" cls="w-12" />
              <Th label="Token" />
              <Th label="Price"     field="price" />
              <Th label="5m %"      field="m5" />
              <Th label="1H %"      field="h1" />
              <Th label="6H %"      field="h6" />
              <Th label="24H %"     field="h24" />
              <Th label="Age"       field="age" />
              <Th label="Liquidity" field="liq" />
              <Th label="Vol 24H"   field="vol24" />
              <Th label="Mkt Cap"   field="mc" />
              {showAI    && <Th label="AI Score & Security" field="score" />}
              {showTimer && <Th label="Quarantine" />}
              <th className="py-3 px-4 w-20"></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={colSpan} className="py-16 text-center">
                  <div className="text-muted-foreground text-sm">{emptyMessage}</div>
                </td>
              </tr>
            ) : (
              filtered.map((coin, i) => (
                <CoinRow
                  key={coin.pairAddress || `${coin.baseToken?.address}-${i}`}
                  coin={coin}
                  index={i}
                  showAI={showAI}
                  showTimer={showTimer}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}