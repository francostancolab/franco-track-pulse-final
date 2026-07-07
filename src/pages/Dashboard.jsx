import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import useCryptoTracker from '@/lib/useCryptoTracker';
import FrancoTicker from '@/components/tracker/FrancoTicker';
import StatsBar from '@/components/tracker/StatsBar';
import TabNav from '@/components/tracker/TabNav';
import CoinTable from '@/components/tracker/CoinTable';
import LoadingState from '@/components/tracker/LoadingState';
import ListingsTab from '@/components/listing/ListingsTab';
import ListingModal from '@/components/listing/ListingModal';
import AdminPanel from '@/components/listing/AdminPanel';
import AuthButton from '@/components/auth/AuthButton';
import LoginModal from '@/components/auth/LoginModal';
import BottomNav from '@/components/nav/BottomNav';
import PullToRefresh from '@/components/nav/PullToRefresh';
import { base44 } from '@/api/base44Client';

const ADMIN_EMAILS = ['dayatfee@gmail.com', 'fstanco305@gmail.com'];

export default function Dashboard() {
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => new URLSearchParams(location.search).get('tab') || 'pending');

  // Sync tab ketika URL berubah (misal dari BottomNav)
  useEffect(() => {
    const tab = new URLSearchParams(location.search).get('tab') || 'pending';
    setActiveTab(tab);
  }, [location.search]);
  const [showListingModal, setShowListingModal] = useState(false);
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [user, setUser] = useState(null);
  const [optimisticListings, setOptimisticListings] = useState([]);

  // Preserve scroll position per tab
  const scrollPositions = useRef({});
  const mainRef = useRef(null);

  const saveScroll = useCallback(() => {
    if (mainRef.current) scrollPositions.current[activeTab] = mainRef.current.scrollTop;
  }, [activeTab]);

  const restoreScroll = useCallback((tab) => {
    if (mainRef.current) mainRef.current.scrollTop = scrollPositions.current[tab] || 0;
  }, []);

  const [refreshCountdown, setRefreshCountdown] = useState(9);

  const {
    pendingCoins,
    scannerCoins,
    topTrending,
    stats,
    lastUpdate,
    isLoading,
    refresh,
    clearOldCache,
  } = useCryptoTracker();

  useEffect(() => {
    setRefreshCountdown(9);
    const t = setInterval(() => setRefreshCountdown(c => c <= 1 ? 9 : c - 1), 1000);
    return () => clearInterval(t);
  }, [lastUpdate]);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) {
        const me = await base44.auth.me();
        setUser(me);
      }
    });
  }, []);

  const handleTabChange = useCallback((tab) => {
    saveScroll();
    setActiveTab(tab);
    setTimeout(() => restoreScroll(tab), 0);
  }, [saveScroll, restoreScroll]);

  const handleOptimisticAdd = useCallback((entry) => {
    setOptimisticListings(prev => [entry, ...prev]);
  }, []);

  const handleOpenListing = useCallback(() => {
    if (!user) {
      setShowLoginModal(true);
      return;
    }
    setShowListingModal(true);
  }, [user]);

  const handleOpenAdmin = useCallback(() => {
    setShowAdminPanel(true);
  }, []);

  const counts = {
    pending: pendingCoins.length,
    scanner: scannerCoins.length,
    trending: topTrending.length,
    listings: 0,
  };

  const isAdmin = user && ADMIN_EMAILS.includes(user.email);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* FST Ticker */}
      <FrancoTicker />

      {/* Header */}
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-[1600px] mx-auto px-3 md:px-6 py-2 md:py-3 flex items-center justify-between gap-2 md:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="https://media.base44.com/images/public/69c83e6897aeebc86927c5bd/cb05cc1a8_Picsart_26-06-03_19-45-09-509.png"
              alt="FrancoTracker"
              className="w-14 h-14 rounded-full border-2 border-orange-500/50 object-cover flex-shrink-0"
              onError={e => { e.target.style.display='none'; }}
            />
            <div className="min-w-0">
              <h1 className="font-black text-sm md:text-lg text-orange-400 leading-none tracking-wide">FRANCOTRACKER</h1>
              <p className="hidden sm:block text-[10px] text-muted-foreground mt-0.5">Memecoin Automatic Protection Scanner · Real-time</p>

            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenListing}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400/80 hover:text-orange-400 transition-all text-[11px] font-semibold"
            >
              + List
            </button>
            <AuthButton onOpenListing={handleOpenListing} onOpenAdmin={handleOpenAdmin} />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main ref={mainRef} className="flex-1 max-w-[1600px] mx-auto w-full px-2 md:px-6 py-3 md:py-6">
        <PullToRefresh onRefresh={refresh}>
          {/* Stats */}
          <div className="mb-4">
            <StatsBar stats={stats} lastUpdate={lastUpdate} refreshCountdown={refreshCountdown} onClearOldCache={clearOldCache} />
          </div>

          {/* Narasi */}
          <div className="mb-4 px-1">
            <p className="text-[11px] md:text-xs text-muted-foreground leading-relaxed">
              <span className="text-orange-400 font-semibold">FrancoTracker</span> automatically scans & protects you from dangerous memecoins across <span className="text-foreground/70">Solana, Base & BNB/BSC</span>.
              Every new coin enters a <span className="text-foreground/70">10-minute quarantine</span> — only those that pass our automated scoring system are promoted to the <span className="text-foreground/70">Scanner</span>.
              Scores are calculated from liquidity, volume, price momentum & buy/sell pressure — all <span className="text-orange-400/80">real-time</span>, before you FOMO in.
            </p>
          </div>

          {/* Tabs */}
          <div className="mb-0">
            <TabNav active={activeTab} onChange={handleTabChange} counts={counts} />
          </div>

          {/* Tab Content */}
          <div className="bg-card border border-t-0 border-border/40 rounded-b-xl overflow-hidden">
            {isLoading && activeTab !== 'listings' ? (
              <LoadingState />
            ) : (
              <>
                {activeTab === 'pending' && (
                  <CoinTable
                    coins={pendingCoins}
                    showTimer
                    emptyMessage="No new coins in quarantine right now."
                  />
                )}
                {activeTab === 'scanner' && (
                  <CoinTable
                    coins={scannerCoins}
                    showAI
                    emptyMessage="No coins passed quarantine yet."
                  />
                )}
                {activeTab === 'trending' && (
                  <CoinTable
                    coins={topTrending}
                    showAI
                    emptyMessage="No trending coins available."
                  />
                )}
                {activeTab === 'listings' && <ListingsTab />}
              </>
            )}
          </div>
        </PullToRefresh>
      </main>

      {/* Modals */}
      {showListingModal && user && (
        <ListingModal user={user} onClose={() => setShowListingModal(false)} onOptimisticAdd={handleOptimisticAdd} />
      )}
      {showAdminPanel && isAdmin && (
        <AdminPanel onClose={() => setShowAdminPanel(false)} />
      )}
      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onSuccess={() => window.location.reload()}
        />
      )}

      <BottomNav />

      {/* Footer Disclaimer */}
      <footer className="border-t border-border/30 mt-6 py-6 px-4">
        <div className="max-w-[1600px] mx-auto text-center space-y-2">
          <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            ⚠️ <span className="text-foreground/60 font-semibold">Memecoins are extremely high-risk assets.</span> Prices can drop to zero within minutes. Never invest more than you can afford to lose. Past performance does not guarantee future results.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            🧠 <span className="text-orange-400/80 font-semibold">Trade smart, not emotional.</span> Always set a stop-loss, take profits early, and never chase pumps. The market does not owe you anything.
          </p>
          <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl mx-auto">
            🔍 <span className="text-foreground/60 font-semibold">Always DYOR (Do Your Own Research)</span> before entering any position. FrancoTracker provides data and scoring as a tool — not financial advice.
          </p>
          <p className="text-[11px] text-muted-foreground/50 font-mono mt-3">
            FrancoTracker was created to curate the safest new live coins in real-time — helping you make informed decisions before you FOMO in.
          </p>
        </div>
      </footer>
    </div>
  );
}