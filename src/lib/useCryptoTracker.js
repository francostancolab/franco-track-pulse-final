import { useState, useEffect, useRef, useCallback } from 'react';

// ─── Konstanta ────────────────────────────────────────────────────────────────
const MAX_PENDING      = 150;
const MAX_SCANNER      = 80;            // batas maksimum koin di scanner
const QUARANTINE_MS    = 10 * 60 * 1000;   // 10 menit
const POLL_MS          = 6000;             // 6 detik
const MAX_AGE_MS       = 48 * 60 * 60 * 1000; // 2 hari
const DEAD_MISS        = 5;               // hapus pending jika tidak muncul 5x
const SCANNER_DEAD_MISS = 15;            // hapus scanner jika tidak muncul 15x (~90 detik) — toleransi batch DexScreener
const DEAD_LIQ_DROP    = 0.45;           // hapus jika likuiditas turun >55%
const DEAD_SCORE       = 20;             // hapus scanner jika AI score di bawah ini DAN liquidity = 0
const BASE             = 'https://api.dexscreener.com';

// ─── Helpers ─────────────────────────────────────────────────────────────────
export function calculateAIScore(coin) {
  let s = 50;
  const liq    = coin.liquidity?.usd  || 0;
  const vol24  = coin.volume?.h24     || 0;
  const vol1h  = coin.volume?.h1      || 0;
  const vol6h  = coin.volume?.h6      || 0;
  const mc     = coin.marketCap       || 0;
  const age    = coin.pairCreatedAt   ? (Date.now() - coin.pairCreatedAt) / 60000 : 9999;
  const pc1h   = coin.priceChange?.h1  || 0;
  const pc6h   = coin.priceChange?.h6  || 0;
  const pc24h  = coin.priceChange?.h24 || 0;
  const buys24 = coin.txns?.h24?.buys  || 0;
  const sells24= coin.txns?.h24?.sells || 0;
  const buys1h = coin.txns?.h1?.buys   || 0;
  const sells1h= coin.txns?.h1?.sells  || 0;
  const total24= buys24 + sells24;
  const total1h= buys1h + sells1h;

  // ── Liquidity (max ±22) ───────────────────────────────────────────────────
  if      (liq > 500000) s += 22;
  else if (liq > 200000) s += 18;
  else if (liq >  50000) s += 13;
  else if (liq >  15000) s +=  7;
  else if (liq >   5000) s +=  2;
  else if (liq >   1000) s -=  8;
  else                   s -= 18;

  // ── Volume 24H (max ±15) ─────────────────────────────────────────────────
  if      (vol24 > 500000) s += 15;
  else if (vol24 > 200000) s += 12;
  else if (vol24 >  50000) s +=  9;
  else if (vol24 >  10000) s +=  5;
  else if (vol24 >   2000) s +=  2;
  else if (vol24 <    500) s -= 10;
  else                     s -=  4;

  // ── Volume momentum: 1H vs avg hourly (max ±8) ───────────────────────────
  const avgHourly = vol24 / 24;
  if (avgHourly > 0) {
    const ratio = vol1h / avgHourly;
    if      (ratio > 4)   s += 8;
    else if (ratio > 2)   s += 5;
    else if (ratio > 1)   s += 2;
    else if (ratio < 0.1) s -= 6;
    else if (ratio < 0.3) s -= 3;
  }

  // ── Token age (max ±14) ──────────────────────────────────────────────────
  if      (age <   5) s -= 14;
  else if (age <  15) s -= 10;
  else if (age <  30) s -=  5;
  else if (age <  60) s -=  1;
  else if (age > 480) s +=  8;
  else if (age > 120) s +=  5;
  else                s +=  2;

  // ── Price momentum (max ±12) ─────────────────────────────────────────────
  if      (pc1h > 500)  s -= 18;  // extreme pump — likely rug setup
  else if (pc1h > 200)  s -= 12;
  else if (pc1h > 100)  s -=  5;
  else if (pc1h >  20)  s +=  5;
  else if (pc1h >   5)  s +=  3;
  else if (pc1h < -60)  s -= 12;
  else if (pc1h < -30)  s -=  6;

  // 6H & 24H trend consistency bonus
  if (pc1h > 0 && pc6h > 0 && pc24h > 0) s += 5;  // all timeframes green
  if (pc1h < 0 && pc6h < 0 && pc24h < 0) s -= 5;  // all timeframes red

  // ── Buy/sell pressure (max ±10) ──────────────────────────────────────────
  if (total24 > 0) {
    const br = buys24 / total24;
    if      (br > 0.80) s += 10;
    else if (br > 0.65) s +=  6;
    else if (br > 0.50) s +=  3;
    else if (br < 0.25) s -= 10;
    else if (br < 0.35) s -=  5;
  }

  // 1H buy surge bonus
  if (total1h >= 5) {
    const br1h = buys1h / total1h;
    if (br1h > 0.75) s += 4;
    else if (br1h < 0.25) s -= 4;
  }

  // ── Vol/Liq ratio — trading activity (max ±6) ────────────────────────────
  if (liq > 1000 && vol24 > 0) {
    const vlr = vol24 / liq;
    if      (vlr > 10) s += 6;
    else if (vlr >  5) s += 4;
    else if (vlr >  2) s += 2;
    else if (vlr < 0.05) s -= 5;
  }

  // ── Market cap check (max ±5) ─────────────────────────────────────────────
  if      (mc > 5e6)  s += 5;
  else if (mc > 1e6)  s += 3;
  else if (mc < 10000 && mc > 0) s -= 4;

  return Math.max(0, Math.min(100, Math.round(s)));
}

export function getRiskLevel(score) {
  if (score >= 57) return 'safe';
  if (score >= 33) return 'medium';
  return 'danger';
}

// ─── Fetch Helpers ────────────────────────────────────────────────────────────

// 1. Pair terbaru via search (kata kunci umum memecoin)
const SEARCH_TERMS = ['sol', 'pepe', 'dog', 'cat', 'ai', 'trump', 'meme', 'inu', 'moon', 'based'];
let searchIdx = 0;

const SUPPORTED_CHAINS = ['solana', 'base', 'bsc']; // Solana, Base, BNB/BSC

async function fetchSearchPairs() {
  const term = SEARCH_TERMS[searchIdx % SEARCH_TERMS.length];
  searchIdx++;
  try {
    const r = await fetch(`${BASE}/latest/dex/search?q=${term}`, {
      headers: { Accept: 'application/json' }
    });
    if (!r.ok) return [];
    const data = await r.json();
    const now = Date.now();
    return (data.pairs || []).filter(p =>
      SUPPORTED_CHAINS.includes(p.chainId) &&
      p.pairCreatedAt &&
      (now - p.pairCreatedAt) <= MAX_AGE_MS
    );
  } catch { return []; }
}

// 2. Token profiles terbaru (solana + base)
async function fetchProfiles() {
  try {
    const r = await fetch(`${BASE}/token-profiles/latest/v1`, {
      headers: { Accept: 'application/json' }
    });
    if (!r.ok) return [];
    const list = await r.json();
    const now = Date.now();

    const results = await Promise.allSettled(
      SUPPORTED_CHAINS.map(async chain => {
        const tokens = Array.isArray(list)
          ? list.filter(t => t.chainId === chain).slice(0, 80)
          : [];
        if (!tokens.length) return [];
        const addrs = tokens.map(t => t.tokenAddress).join(',');
        const r2 = await fetch(`${BASE}/tokens/v1/${chain}/${addrs}`, {
          headers: { Accept: 'application/json' }
        });
        if (!r2.ok) return [];
        const pairs = await r2.json();
        return (Array.isArray(pairs) ? pairs : []).filter(p =>
          p.pairCreatedAt && (now - p.pairCreatedAt) <= MAX_AGE_MS
        );
      })
    );
    return results.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  } catch { return []; }
}

// 3. Token boosts terbaru (solana + base)
async function fetchBoosts() {
  try {
    const r = await fetch(`${BASE}/token-boosts/latest/v1`, {
      headers: { Accept: 'application/json' }
    });
    if (!r.ok) return [];
    const list = await r.json();
    const now = Date.now();

    const results = await Promise.allSettled(
      SUPPORTED_CHAINS.map(async chain => {
        const tokens = Array.isArray(list)
          ? list.filter(t => t.chainId === chain).slice(0, 60)
          : [];
        if (!tokens.length) return [];
        const addrs = tokens.map(t => t.tokenAddress).join(',');
        const r2 = await fetch(`${BASE}/tokens/v1/${chain}/${addrs}`, {
          headers: { Accept: 'application/json' }
        });
        if (!r2.ok) return [];
        const pairs = await r2.json();
        return (Array.isArray(pairs) ? pairs : []).filter(p =>
          p.pairCreatedAt && (now - p.pairCreatedAt) <= MAX_AGE_MS
        );
      })
    );
    return results.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  } catch { return []; }
}

// 4. Trending (solana + base)
async function fetchTrending() {
  try {
    const now = Date.now();
    const results = await Promise.allSettled(
      SUPPORTED_CHAINS.map(async chain => {
        const r = await fetch(`${BASE}/latest/dex/tokens/${chain}`, {
          headers: { Accept: 'application/json' }
        });
        if (!r.ok) return [];
        const data = await r.json();
        return (data.pairs || []).filter(p =>
          p.chainId === chain &&
          p.pairCreatedAt &&
          (now - p.pairCreatedAt) <= MAX_AGE_MS
        );
      })
    );
    return results.flatMap(r => r.status === 'fulfilled' ? r.value : []);
  } catch { return []; }
}

// Dedupe by pairAddress DAN baseToken.address (1 token = 1 pair terbaik: volume tertinggi)
function dedupe(arrays) {
  const byPair  = new Map();
  const byToken = new Map();

  for (const p of arrays.flat()) {
    const pair  = p.pairAddress;
    const token = p.baseToken?.address;
    if (!pair) continue;

    // Pilih pair dengan volume tertinggi per token
    if (token) {
      const existing = byToken.get(token);
      const vol = p.volume?.h24 || 0;
      if (!existing || vol > (existing.volume?.h24 || 0)) {
        byToken.set(token, p);
      }
    } else if (!byPair.has(pair)) {
      byPair.set(pair, p);
    }
  }

  // Gabungkan: token-keyed (1 per token) + pair-keyed (tanpa baseToken)
  const out = [...byToken.values(), ...byPair.values()];
  // Final dedupe by pairAddress jika ada overlap
  const seen = new Set();
  return out.filter(p => {
    if (seen.has(p.pairAddress)) return false;
    seen.add(p.pairAddress);
    return true;
  });
}

// ─── LocalStorage helpers untuk persistensi ────────────────────────────────
const LS_PENDING_KEY  = 'ft_pending_since';
const LS_SCANNER_KEY  = 'ft_scanner_coins';
const LS_PROMOTED_KEY = 'ft_promoted_ever'; // persisten agar tidak balik ke pending setelah refresh

function loadPendingSince() {
  try {
    const raw = localStorage.getItem(LS_PENDING_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function savePendingSince(map) {
  try {
    localStorage.setItem(LS_PENDING_KEY, JSON.stringify(map));
  } catch {}
}

function loadScannerCoins() {
  try {
    const raw = localStorage.getItem(LS_SCANNER_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveScannerCoins(coins) {
  try {
    localStorage.setItem(LS_SCANNER_KEY, JSON.stringify(coins));
  } catch {}
}

function loadPromotedEver() {
  try {
    const raw = localStorage.getItem(LS_PROMOTED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch { return new Set(); }
}

function savePromotedEver(set) {
  try {
    // Simpan max 500 entry terbaru agar tidak overflow
    const arr = [...set].slice(-500);
    localStorage.setItem(LS_PROMOTED_KEY, JSON.stringify(arr));
  } catch {}
}

// Re-fetch data terkini untuk pair yang sudah di scanner (agar tidak bergantung batch global)
async function refreshScannerPairs(coins) {
  if (!coins.length) return new Map();
  // Group by chain, max 30 pair per request
  const byChain = {};
  for (const c of coins) {
    const chain = c.chainId || 'solana';
    if (!byChain[chain]) byChain[chain] = [];
    byChain[chain].push(c.pairAddress);
  }
  const results = await Promise.allSettled(
    Object.entries(byChain).map(async ([chain, addrs]) => {
      const chunks = [];
      for (let i = 0; i < addrs.length; i += 30) chunks.push(addrs.slice(i, i + 30));
      const pairs = [];
      for (const chunk of chunks) {
        try {
          const r = await fetch(`${BASE}/latest/dex/pairs/${chain}/${chunk.join(',')}`, {
            headers: { Accept: 'application/json' }
          });
          if (!r.ok) continue;
          const data = await r.json();
          if (data.pairs) pairs.push(...data.pairs);
        } catch {}
      }
      return pairs;
    })
  );
  const map = new Map();
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const p of r.value) map.set(p.pairAddress, p);
    }
  }
  return map;
}

// Trending tidak perlu di-load saat startup karena dihitung ulang dari scannerCoins


// ─── Trim localStorage agar tidak terus menumpuk ──────────────────────────────
function loadScannerCoinsLimited() {
  const coins = loadScannerCoins();
  // Jika cache lebih dari MAX_SCANNER, trim langsung saat load
  if (coins.length > MAX_SCANNER) {
    const trimmed = coins
      .sort((a, b) => (b.volume?.h24 || 0) - (a.volume?.h24 || 0))
      .slice(0, MAX_SCANNER);
    saveScannerCoins(trimmed);
    return trimmed;
  }
  return coins;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export default function useCryptoTracker() {
  const [pendingCoins, setPendingCoins] = useState([]);
  const [scannerCoins, setScannerCoins] = useState(() => loadScannerCoinsLimited());
  const [lastUpdate,   setLastUpdate]   = useState(null);
  // Jika ada cache scanner, langsung tampil (tidak loading)
  const [isLoading,    setIsLoading]    = useState(() => loadScannerCoins().length === 0);
  const [error,        setError]        = useState(null);

  const volRef        = useRef({});          // { pairAddress: lastVol }
  const liqRef        = useRef({});          // { pairAddress: lastLiq }
  const cntRef        = useRef(0);           // pending length
  const scannerIds    = useRef(new Set());   // pairAddress yang sudah di scanner
  const blacklist     = useRef(new Set());   // pairAddress koin mati
  const pendingSince  = useRef(loadPendingSince()); // persisten di localStorage

  useEffect(() => { cntRef.current = pendingCoins.length; }, [pendingCoins]);
  useEffect(() => {
    scannerIds.current = new Set(scannerCoins.map(c => c.pairAddress));
  }, [scannerCoins]);

  // promotedEver disimpan di localStorage agar persistent setelah refresh
  const promotedEver = useRef(loadPromotedEver());

  const runCycle = useCallback(async () => {
    // Fetch batch global (untuk koin baru) + re-fetch scanner langsung (untuk koin yang sudah masuk)
    const currentScanner = scannerIds.current.size > 0
      ? loadScannerCoinsLimited()
      : [];

    const [a, b, c, d, scannerFresh] = await Promise.allSettled([
      fetchSearchPairs(),
      fetchProfiles(),
      fetchBoosts(),
      fetchTrending(),
      refreshScannerPairs(currentScanner),
    ]);

    // Gabungkan: data scanner langsung (lebih akurat) override batch global
    const scannerMap = scannerFresh.status === 'fulfilled' ? scannerFresh.value : new Map();

    const fresh = dedupe([
      a.status === 'fulfilled' ? a.value : [],
      b.status === 'fulfilled' ? b.value : [],
      c.status === 'fulfilled' ? c.value : [],
      d.status === 'fulfilled' ? d.value : [],
      ...(scannerFresh.status === 'fulfilled' ? [[...scannerMap.values()]] : []),
    ]).filter(p => !blacklist.current.has(p.pairAddress));

    if (fresh.length === 0) {
      if (cntRef.current === 0) setError('Waiting for DexScreener data...');
      return;
    }

    setError(null);
    const now = Date.now();
    const isFirstLoad = cntRef.current === 0 && scannerIds.current.size === 0;
    const freshMap = new Map(fresh.map(f => [f.pairAddress, f]));

    // ── Hitung pending baru ──────────────────────────────────────────────────
    const directToScanner = [];

    setPendingCoins(prev => {
      const map     = new Map(prev.map(c => [c.pairAddress, c]));
      const newList = [];
      const updated = [];

      for (const f of fresh) {
        const key     = f.pairAddress;
        const newLiq  = f.liquidity?.usd || 0;
        const newVol  = f.volume?.h24    || 0;
        const exist   = map.get(key);
        const pairAge = f.pairCreatedAt ? (now - f.pairCreatedAt) : 0;

        if (exist) {
          const oldLiq = liqRef.current[key] ?? newLiq;
          const oldVol = volRef.current[key]  ?? newVol;
          const oldPrc = parseFloat(exist.priceUsd) || 0;
          const newPrc = parseFloat(f.priceUsd)     || 0;

          if (oldLiq > 100 && newLiq < oldLiq * DEAD_LIQ_DROP) {
            map.delete(key);
            delete volRef.current[key];
            delete liqRef.current[key];
            blacklist.current.add(key);
            continue;
          }

          liqRef.current[key] = newLiq;
          volRef.current[key] = newVol;
          const missCount = newVol !== oldVol ? 0 : (exist._missCount || 0);
          updated.push({
            ...f,
            _pendingSince: exist._pendingSince,
            _missCount:    missCount,
            _priceFlash:   newPrc > oldPrc ? 1 : newPrc < oldPrc ? -1 : 0,
          });
          map.delete(key);
        } else {
          // Koin yang sudah pernah masuk scanner → jangan masuk pending lagi
          if (scannerIds.current.has(key) || promotedEver.current.has(key)) continue;
          liqRef.current[key] = newLiq;
          volRef.current[key] = newVol;

          // Timer mulai dari saat coin pertama terdeteksi di FrancoTracker
          // Disimpan di localStorage agar tidak reset saat reload
          const storedSince = pendingSince.current[key];
          const coinSince   = storedSince || now;

          if (!storedSince) {
            pendingSince.current[key] = coinSince;
            savePendingSince(pendingSince.current);
          }

          const effectiveAge = now - coinSince;

          if (isFirstLoad && effectiveAge >= QUARANTINE_MS) {
            directToScanner.push({
              ...f,
              _pendingSince: coinSince,
              _promotedAt:   now,
              _aiScore:      calculateAIScore(f),
              _missCount:    0,
              _priceFlash:   0,
            });
            scannerIds.current.add(key);
            promotedEver.current.add(key);
            savePromotedEver(promotedEver.current);
            delete pendingSince.current[key];
            savePendingSince(pendingSince.current);
          } else {
            newList.push({
              ...f,
              _pendingSince: coinSince,
              _missCount:    0,
              _priceFlash:   0,
            });
          }
        }
      }

      const missed = [];
      for (const old of map.values()) {
        const miss = (old._missCount || 0) + 1;
        if (miss < DEAD_MISS) {
          missed.push({ ...old, _missCount: miss, _priceFlash: 0 });
        } else {
          blacklist.current.add(old.pairAddress);
          delete volRef.current[old.pairAddress];
          delete liqRef.current[old.pairAddress];
          delete pendingSince.current[old.pairAddress];
          savePendingSince(pendingSince.current);
        }
      }

      return [...newList, ...updated, ...missed].slice(0, MAX_PENDING);
    });

    // ── Update Scanner — aktif prune ──────────────────────────────────────────
    setScannerCoins(prev => {
      const next = prev
        .map(coin => {
          const f = freshMap.get(coin.pairAddress);
          if (f) {
            const oldLiq = liqRef.current[coin.pairAddress] ?? (f.liquidity?.usd || 0);
            const newLiq = f.liquidity?.usd || 0;
            // Hapus jika liq crash
            if (oldLiq > 100 && newLiq < oldLiq * DEAD_LIQ_DROP) {
              blacklist.current.add(coin.pairAddress);
              delete volRef.current[coin.pairAddress];
              delete liqRef.current[coin.pairAddress];
              return null;
            }
            liqRef.current[coin.pairAddress] = newLiq;
            const newScore = calculateAIScore(f);
            // Hapus HANYA jika score rendah DAN liquidity benar-benar 0 (coin mati total)
            if (newScore < DEAD_SCORE && newLiq === 0) {
              blacklist.current.add(coin.pairAddress);
              delete volRef.current[coin.pairAddress];
              delete liqRef.current[coin.pairAddress];
              return null;
            }
            return {
              ...f,
              _pendingSince: coin._pendingSince,
              _promotedAt:   coin._promotedAt,
              _aiScore:      newScore,
              _missCount:    0, // reset miss count karena muncul lagi
            };
          }
          // Tidak muncul di batch → tambah miss count
          const miss = (coin._missCount || 0) + 1;
          if (miss >= SCANNER_DEAD_MISS) {
            // Tidak muncul 3x berturut-turut → koin mati, hapus
            blacklist.current.add(coin.pairAddress);
            delete volRef.current[coin.pairAddress];
            delete liqRef.current[coin.pairAddress];
            return null;
          }
          return { ...coin, _missCount: miss };
        })
        .filter(Boolean);

      // Tambah koin first-load langsung ke scanner
      let result = next;
      if (directToScanner.length > 0) {
        const ids  = new Set(next.map(c => c.pairAddress));
        const news = directToScanner.filter(c => !ids.has(c.pairAddress));
        result = [...news, ...next];
      }

      // Batasi MAX_SCANNER — buang koin dengan volume terendah
      if (result.length > MAX_SCANNER) {
        result = result
          .sort((a, b) => (b.volume?.h24 || 0) - (a.volume?.h24 || 0))
          .slice(0, MAX_SCANNER);
      }

      saveScannerCoins(result);
      return result;
    });

    setLastUpdate(new Date());
    setIsLoading(false);
  }, []);

  // ── Polling utama ─────────────────────────────────────────────────────────
  useEffect(() => {
    runCycle();
    const t = setInterval(runCycle, POLL_MS);
    return () => clearInterval(t);
  }, [runCycle]);

  // ── Promosi karantina (setiap 12 detik) ──────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();

      // Gunakan functional update chaining: pending → scanner sekaligus
      setPendingCoins(prev => {
        const keep    = [];
        const promote = [];
        for (const coin of prev) {
          if ((coin._missCount || 0) >= DEAD_MISS) continue;
          const elapsed = now - (coin._pendingSince || now);
          if (elapsed >= QUARANTINE_MS) {
            promote.push({ ...coin, _aiScore: calculateAIScore(coin), _promotedAt: now });
            // Hapus dari localStorage setelah dipromosikan
            delete pendingSince.current[coin.pairAddress];
            savePendingSince(pendingSince.current);
          } else {
            keep.push(coin);
          }
        }

        if (promote.length > 0) {
          promote.forEach(c => promotedEver.current.add(c.pairAddress));
          savePromotedEver(promotedEver.current);
          setScannerCoins(sc => {
            const ids  = new Set(sc.map(c => c.pairAddress));
            const news = promote.filter(c => !ids.has(c.pairAddress));
            if (news.length === 0) return sc;
            const result = [...news, ...sc];
            saveScannerCoins(result);
            return result;
          });
        }

        return keep;
      });
    }, POLL_MS);
    return () => clearInterval(t);
  }, []);

  // ── Sorting & output ──────────────────────────────────────────────────────
  const sortedPending = [...pendingCoins].sort((a, b) => {
    const dt = (b._pendingSince || 0) - (a._pendingSince || 0);
    if (Math.abs(dt) > 60000) return dt;            // beda > 1 menit → urutkan by waktu masuk
    return (b.volume?.h24 || 0) - (a.volume?.h24 || 0);
  });

  const sortedScanner = [...scannerCoins].sort(
    (a, b) => (b.volume?.h24 || 0) - (a.volume?.h24 || 0)
  );

  const topTrending = sortedScanner
    .filter(c => (c._aiScore || 0) >= 80)
    .slice(0, 30);



  // Hapus koin scanner yang berumur > 1 hari (promotedAt > 24 jam lalu)
  const clearOldCache = useCallback(() => {
    const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;

    setScannerCoins(prev => {
      const kept = prev.filter(c => {
        const promotedAt = c._promotedAt || c._pendingSince || 0;
        return promotedAt > oneDayAgo;
      });
      saveScannerCoins(kept);
      return kept;
    });

    // Bersihkan juga pendingSince yang lebih dari 1 hari
    const ps = pendingSince.current;
    for (const key of Object.keys(ps)) {
      if (ps[key] < oneDayAgo) delete ps[key];
    }
    savePendingSince(ps);
  }, []);

  return {
    pendingCoins: sortedPending,
    scannerCoins: sortedScanner,
    topTrending,
    lastUpdate,
    isLoading,
    error,
    refresh: runCycle,
    clearOldCache,
    stats: {
      totalPending:  pendingCoins.length,
      totalScanner:  scannerCoins.length,
      totalTrending: topTrending.length,
      totalCoins:    pendingCoins.length + scannerCoins.length,
    },
  };
}