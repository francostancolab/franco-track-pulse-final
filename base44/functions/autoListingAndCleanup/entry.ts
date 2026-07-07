import { createClientFromRequest } from 'npm:@base44/sdk@0.8.31';

const TRENDING_THRESHOLD_MS = 30 * 60 * 60 * 1000; // 30 jam
const DEAD_CLEANUP_MS = 24 * 60 * 60 * 1000;        // 1 hari
const BASE = 'https://api.dexscreener.com';
const SUPPORTED_CHAINS = ['solana', 'base', 'bsc'];

// Ambil data terbaru dari DexScreener berdasarkan pairAddress
async function fetchPairData(pairAddress, chain) {
  try {
    const r = await fetch(`${BASE}/latest/dex/pairs/${chain}/${pairAddress}`);
    if (!r.ok) return null;
    const data = await r.json();
    return data.pairs?.[0] || null;
  } catch { return null; }
}

// Ambil top trending dari localStorage (simulasi: ambil dari query trending)
// Di sini kita ambil via DexScreener token endpoint per chain
async function fetchTrendingPairs() {
  const results = await Promise.allSettled(
    SUPPORTED_CHAINS.map(async chain => {
      const r = await fetch(`${BASE}/latest/dex/tokens/${chain}`);
      if (!r.ok) return [];
      const data = await r.json();
      const now = Date.now();
      return (data.pairs || []).filter(p =>
        p.pairCreatedAt && (now - p.pairCreatedAt) <= 48 * 60 * 60 * 1000
      );
    })
  );
  return results.flatMap(r => r.status === 'fulfilled' ? r.value : []);
}

function calculateAIScore(coin) {
  let s = 50;
  const liq   = coin.liquidity?.usd || 0;
  const vol24 = coin.volume?.h24    || 0;
  const mc    = coin.marketCap      || 0;
  const buys24  = coin.txns?.h24?.buys  || 0;
  const sells24 = coin.txns?.h24?.sells || 0;
  const total24 = buys24 + sells24;

  if      (liq > 500000) s += 22;
  else if (liq > 200000) s += 18;
  else if (liq >  50000) s += 13;
  else if (liq >  15000) s +=  7;
  else if (liq <   1000) s -= 18;

  if (vol24 > 500000) s += 15;
  else if (vol24 > 100000) s += 12;
  else if (vol24 >  10000) s +=  5;
  else if (vol24 <    500) s -= 10;

  if (total24 > 0) {
    const br = buys24 / total24;
    if      (br > 0.80) s += 10;
    else if (br > 0.65) s +=  6;
    else if (br < 0.25) s -= 10;
  }

  if (mc > 5e6) s += 5;
  else if (mc > 1e6) s += 3;

  return Math.max(0, Math.min(100, Math.round(s)));
}

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Auth check — hanya admin atau scheduled call
    let isAdmin = false;
    try {
      const user = await base44.auth.me();
      isAdmin = user?.role === 'admin';
    } catch { /* scheduled call — ok */ }

    const now = new Date();
    const nowISO = now.toISOString();

    // ── 1. CLEANUP: Hapus listing "auto" yang sudah mati 1 hari ──────────────
    const allListings = await base44.asServiceRole.entities.Listing.filter({ type: 'auto', status: 'approved' });

    for (const listing of allListings) {
      if (!listing.pair_address || !listing.chain) continue;

      const fresh = await fetchPairData(listing.pair_address, listing.chain);

      const liq    = fresh?.liquidity?.usd || 0;
      const vol24  = fresh?.volume?.h24    || 0;
      const isDead = liq < 100 && vol24 < 10;

      if (isDead) {
        if (!listing.zero_activity_since) {
          // Tandai kapan pertama kali mati
          await base44.asServiceRole.entities.Listing.update(listing.id, {
            zero_activity_since: nowISO,
            liquidity_usd: liq,
            volume_h24: vol24,
          });
        } else {
          // Cek apakah sudah 1 hari mati
          const deadSince = new Date(listing.zero_activity_since).getTime();
          if (now.getTime() - deadSince >= DEAD_CLEANUP_MS) {
            await base44.asServiceRole.entities.Listing.delete(listing.id);
          }
        }
      } else {
        // Masih aktif — reset zero_activity_since jika ada
        const updates = {
          liquidity_usd: liq,
          volume_h24: vol24,
          price_usd: fresh?.priceUsd || listing.price_usd,
          price_change_h24: fresh?.priceChange?.h24 || 0,
          market_cap: fresh?.marketCap || 0,
        };
        if (listing.zero_activity_since) updates.zero_activity_since = null;
        await base44.asServiceRole.entities.Listing.update(listing.id, updates);
      }
    }

    // ── 2. AUTO-LIST: Trending 30+ jam → listing otomatis ────────────────────
    const trendingPairs = await fetchTrendingPairs();

    // Ambil set pairAddress yang sudah ada di listing
    const existingListings = await base44.asServiceRole.entities.Listing.filter({});
    const existingPairs = new Set(existingListings.map(l => l.pair_address).filter(Boolean));

    // Ambil "trending_since" yang tersimpan (kita simpan di entity TrendingTracker)
    // Karena tidak ada entity khusus, kita gunakan listing dengan status="pending" dan type="trending_track"
    // Sebenarnya kita simpan di Listing dengan type='trending_track' sebagai penanda sementara
    const trendingTrackers = await base44.asServiceRole.entities.Listing.filter({ type: 'trending_track' });
    const trackerMap = new Map(trendingTrackers.map(t => [t.pair_address, t]));

    // Tentukan top 30 safe coins dari trending (score >= 57)
    const scored = trendingPairs
      .filter(p => p.pairAddress && !existingPairs.has(p.pairAddress))
      .map(p => ({ ...p, _score: calculateAIScore(p) }))
      .filter(p => p._score >= 57)
      .sort((a, b) => (b.volume?.h24 || 0) - (a.volume?.h24 || 0))
      .slice(0, 30);

    const autoListed = [];
    const nowTime = now.getTime();

    for (const coin of scored) {
      const pairAddr = coin.pairAddress;
      const tracker  = trackerMap.get(pairAddr);

      if (!tracker) {
        // Belum dilacak — simpan timestamp mulai trending
        await base44.asServiceRole.entities.Listing.create({
          ticker: coin.baseToken?.symbol || 'UNKNOWN',
          name: coin.baseToken?.name || '',
          dexscreener_api: `https://dexscreener.com/${coin.chainId}/${pairAddr}`,
          pair_address: pairAddr,
          chain: coin.chainId,
          type: 'trending_track',
          status: 'rejected', // bukan listing nyata
          trending_since: nowISO,
          liquidity_usd: coin.liquidity?.usd || 0,
          volume_h24: coin.volume?.h24 || 0,
          price_usd: coin.priceUsd || '',
          logo_url: coin.info?.imageUrl || '',
          website_url: coin.info?.websites?.[0]?.url || '',
          twitter_url: coin.info?.socials?.find(s => s.type === 'twitter')?.url || '',
          market_cap: coin.marketCap || 0,
          price_change_h24: coin.priceChange?.h24 || 0,
        });
      } else {
        // Sudah dilacak — cek apakah sudah 30 jam
        const since = new Date(tracker.trending_since).getTime();
        if (nowTime - since >= TRENDING_THRESHOLD_MS) {
          // Promosikan ke listing resmi
          await base44.asServiceRole.entities.Listing.update(tracker.id, {
            type: 'auto',
            status: 'approved',
            liquidity_usd: coin.liquidity?.usd || 0,
            volume_h24: coin.volume?.h24 || 0,
            price_usd: coin.priceUsd || '',
            logo_url: coin.info?.imageUrl || tracker.logo_url || '',
            website_url: coin.info?.websites?.[0]?.url || tracker.website_url || '',
            twitter_url: coin.info?.socials?.find(s => s.type === 'twitter')?.url || tracker.twitter_url || '',
            market_cap: coin.marketCap || 0,
            price_change_h24: coin.priceChange?.h24 || 0,
            description: `Auto-listed after 30h in Top Trending. Chain: ${coin.chainId}`,
          });
          autoListed.push(coin.baseToken?.symbol);
        } else {
          // Update data terbaru tracker
          await base44.asServiceRole.entities.Listing.update(tracker.id, {
            liquidity_usd: coin.liquidity?.usd || 0,
            volume_h24: coin.volume?.h24 || 0,
            price_usd: coin.priceUsd || '',
          });
        }
      }
    }

    // Hapus tracker untuk koin yang sudah tidak trending lagi
    const scoredAddrs = new Set(scored.map(c => c.pairAddress));
    for (const tracker of trendingTrackers) {
      if (!scoredAddrs.has(tracker.pair_address)) {
        await base44.asServiceRole.entities.Listing.delete(tracker.id);
      }
    }

    return Response.json({
      success: true,
      cleaned: allListings.length,
      autoListed,
      trackers: trendingTrackers.length,
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});