import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, User, Shield, CheckCircle2, XCircle, Clock,
  ExternalLink, Globe, Twitter, Zap, Loader2, Plus, Trash2, AlertTriangle, Wallet, Save
} from 'lucide-react';
import BottomNav from '@/components/nav/BottomNav';

const ADMIN_EMAILS = ['dayatfee@gmail.com', 'fstanco305@gmail.com'];

const STATUS_CONFIG = {
  pending:  { label: 'Pending Review', color: 'text-amber-400',  bg: 'bg-amber-500/10 border-amber-500/20',  icon: Clock },
  approved: { label: 'Approved',       color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle2 },
  rejected: { label: 'Rejected',       color: 'text-red-400',    bg: 'bg-red-500/10 border-red-500/20',    icon: XCircle },
};

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [solanaInput, setSolanaInput] = useState('');
  const [savingSolana, setSavingSolana] = useState(false);
  const [solanaMsg, setSolanaMsg] = useState('');

  useEffect(() => {
    const init = async () => {
      const authed = await base44.auth.isAuthenticated();
      if (!authed) {
        window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      const me = await base44.auth.me();
      setUser(me);
      setSolanaInput(me.solana_address || '');
      const all = await base44.entities.Listing.filter({ created_by_id: me.id }, '-created_date', 100);
      setListings(all);
      setLoading(false);
    };
    init();
  }, []);

  const filtered = filter === 'all' ? listings : listings.filter(l => l.status === filter);
  const counts = {
    all: listings.length,
    pending: listings.filter(l => l.status === 'pending').length,
    approved: listings.filter(l => l.status === 'approved').length,
    rejected: listings.filter(l => l.status === 'rejected').length,
  };

  const isAdmin = user && ADMIN_EMAILS.includes(user.email);

  const handleSaveSolana = async () => {
    setSavingSolana(true);
    setSolanaMsg('');
    await base44.auth.updateMe({ solana_address: solanaInput.trim() });
    setUser(u => ({ ...u, solana_address: solanaInput.trim() }));
    setSavingSolana(false);
    setSolanaMsg('Wallet address saved!');
    setTimeout(() => setSolanaMsg(''), 3000);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return;
    setDeleting(true);
    await base44.auth.logout('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-orange-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-card/50 backdrop-blur-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <button
            aria-label="Back to home"
            onPointerDown={() => navigate('/')}
            style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
            className="p-1.5 rounded-lg hover:bg-secondary active:scale-90 active:opacity-70 transition-all text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src="https://media.base44.com/images/public/69c83e6897aeebc86927c5bd/cb05cc1a8_Picsart_26-06-03_19-45-09-509.png"
              alt="FrancoTracker"
              className="w-7 h-7 rounded-full border border-orange-500/40 object-cover"
              onError={e => { e.target.style.display = 'none'; }}
            />
            <span className="font-black text-sm text-orange-400 tracking-wide">FRANCOTRACKER</span>
          </div>
          <span className="text-muted-foreground text-sm">/</span>
          <span className="text-sm text-foreground font-medium">My Profile</span>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Profile Card */}
        <div className="bg-card border border-border/60 rounded-2xl p-6 mb-6 relative overflow-hidden">
          {/* Background glow */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-orange-500/5 rounded-full blur-3xl pointer-events-none" />

          <div className="relative flex items-start gap-5">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500/30 to-amber-500/20 border border-orange-500/30 flex items-center justify-center flex-shrink-0">
              <span className="text-2xl font-black text-orange-400">
                {(user.full_name || user.email || 'U').charAt(0).toUpperCase()}
              </span>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl font-bold text-foreground">{user.full_name || 'User'}</h1>
                {isAdmin && (
                  <span className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/25 text-amber-400 font-semibold">
                    <Shield className="w-3 h-3" /> Admin
                  </span>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-0.5">{user.email}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Member since {new Date(user.created_date).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </p>
            </div>

            {/* Stats summary */}
            <div className="hidden sm:flex items-center gap-4 flex-shrink-0">
              <div className="text-center">
                <div className="text-2xl font-black text-foreground">{counts.all}</div>
                <div className="text-[10px] text-muted-foreground">Total</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-emerald-400">{counts.approved}</div>
                <div className="text-[10px] text-muted-foreground">Approved</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black text-amber-400">{counts.pending}</div>
                <div className="text-[10px] text-muted-foreground">Pending</div>
              </div>
            </div>
          </div>
        </div>

        {/* Solana Wallet Section */}
        <div className="bg-card border border-border/60 rounded-2xl p-5 mb-6">
          <div className="flex items-center gap-2 mb-1">
            <Wallet className="w-4 h-4 text-orange-400" />
            <h2 className="font-bold text-foreground text-sm">Solana Wallet Address</h2>
          </div>
          <p className="text-xs text-muted-foreground mb-3">
            Required for all listing submissions (free & paid). For paid listings, payment must be sent from this registered wallet so admin can verify it.
          </p>
          <div className="flex gap-2">
            <input
              value={solanaInput}
              onChange={e => setSolanaInput(e.target.value)}
              placeholder="e.g. DrJkJezfZg88VPKVyGFAt..."
              style={{ minHeight: '44px', fontSize: '13px' }}
              className="flex-1 bg-secondary border border-border rounded-lg px-3 py-2 text-foreground font-mono text-xs placeholder:text-muted-foreground/50 focus:outline-none focus:border-orange-500/60"
            />
            <button
              onClick={handleSaveSolana}
              disabled={savingSolana || !solanaInput.trim()}
              style={{ minHeight: '44px' }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500/20 border border-orange-500/30 text-orange-400 hover:bg-orange-500/30 transition-colors text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {savingSolana ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save
            </button>
          </div>
          {solanaMsg && <p className="text-xs text-emerald-400 mt-2">{solanaMsg}</p>}
        </div>

        {/* Listings Section */}
        <div className="bg-card border border-border/60 rounded-2xl overflow-hidden">
          {/* Section Header */}
          <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between gap-4">
            <h2 className="font-bold text-foreground text-sm">My Submissions</h2>
            <button
              onPointerDown={() => navigate('/')}
              style={{ touchAction: 'manipulation', WebkitTapHighlightColor: 'transparent' }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/30 text-orange-400 hover:bg-orange-500/20 active:scale-95 active:opacity-70 transition-all text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              New Listing
            </button>
          </div>

          {/* Filter tabs */}
          <div className="flex gap-1 px-4 pt-3 pb-0 border-b border-border/40">
            {['all', 'pending', 'approved', 'rejected'].map(tab => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`px-3 py-2 text-xs font-semibold capitalize rounded-t-lg transition-colors relative
                  ${filter === tab ? 'text-orange-400 bg-card' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {tab}
                <span className={`ml-1.5 text-[10px] px-1 py-0.5 rounded-full font-bold
                  ${filter === tab ? 'bg-orange-500/20 text-orange-400' : 'bg-secondary text-muted-foreground'}`}>
                  {counts[tab]}
                </span>
                {filter === tab && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gradient-to-r from-orange-500 to-amber-400 rounded-t" />
                )}
              </button>
            ))}
          </div>

          {/* List */}
          {filtered.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <User className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="text-sm font-medium text-foreground mb-1">No submissions yet</p>
              <p className="text-xs">Submit your first token listing to get started.</p>
            </div>
          ) : (
            <div className="divide-y divide-border/40">
              {filtered.map((listing) => {
                const cfg = STATUS_CONFIG[listing.status] || STATUS_CONFIG.pending;
                const StatusIcon = cfg.icon;
                return (
                  <div key={listing.id} className="px-5 py-4 hover:bg-secondary/20 transition-colors">
                    <div className="flex items-start gap-4">
                      {/* Logo */}
                      {listing.logo_url ? (
                        <img src={listing.logo_url} alt="" className="w-10 h-10 rounded-full object-cover bg-secondary flex-shrink-0"
                          onError={e => { e.target.style.display = 'none'; }} />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500/20 to-amber-500/20 border border-orange-500/20 flex items-center justify-center text-sm font-black text-orange-400 flex-shrink-0">
                          {listing.ticker?.charAt(0)}
                        </div>
                      )}

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-foreground">${listing.ticker}</span>
                          {listing.name && <span className="text-muted-foreground text-sm">{listing.name}</span>}
                          {listing.type === 'paid' && (
                            <span className="flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400">
                              <Zap className="w-2.5 h-2.5" /> FEATURED
                            </span>
                          )}
                        </div>

                        {listing.description && (
                          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{listing.description}</p>
                        )}

                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          {/* Status badge */}
                          <span className={`flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${cfg.bg} ${cfg.color}`}>
                            <StatusIcon className="w-3 h-3" />
                            {cfg.label}
                          </span>

                          {/* Submitted date */}
                          <span className="text-[11px] text-muted-foreground">
                            {new Date(listing.created_date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>

                          {/* Chain */}
                          {listing.chain && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground font-mono uppercase">{listing.chain}</span>
                          )}
                        </div>

                        {/* Admin note */}
                        {listing.admin_note && listing.status === 'rejected' && (
                          <div className="mt-2 text-[11px] text-red-400 bg-red-500/8 border border-red-500/15 rounded-lg px-3 py-2">
                            <span className="font-semibold">Note: </span>{listing.admin_note}
                          </div>
                        )}
                      </div>

                      {/* Links */}
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {listing.dexscreener_api && (
                          <a href={listing.dexscreener_api} target="_blank" rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-orange-400 transition-colors" title="DexScreener">
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {listing.website_url && (
                          <a href={listing.website_url} target="_blank" rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Website">
                            <Globe className="w-3.5 h-3.5" />
                          </a>
                        )}
                        {listing.twitter_url && (
                          <a href={listing.twitter_url} target="_blank" rel="noopener noreferrer"
                            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" title="Twitter">
                            <Twitter className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Danger Zone */}
        <div className="mt-6 bg-card border border-red-500/20 rounded-2xl p-5">
          <h3 className="text-sm font-bold text-red-400 mb-1 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Danger Zone
          </h3>
          <p className="text-xs text-muted-foreground mb-3">Permanently delete your account and all associated data.</p>
          <button
            onClick={() => setShowDeleteDialog(true)}
            style={{ minHeight: '44px' }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors text-sm font-semibold"
          >
            <Trash2 className="w-4 h-4" /> Delete Account
          </button>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-card border border-red-500/30 rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-500/15 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm">Delete Account</h3>
                <p className="text-xs text-muted-foreground">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Type <span className="font-bold text-red-400 font-mono">DELETE</span> to confirm account deletion.
            </p>
            <input
              type="text"
              value={deleteConfirm}
              onChange={e => setDeleteConfirm(e.target.value)}
              placeholder="Type DELETE to confirm"
              style={{ minHeight: '44px', fontSize: '14px' }}
              className="w-full px-3 py-2 rounded-lg bg-background border border-red-500/30 text-foreground text-sm mb-4 outline-none focus:border-red-500/60"
            />
            <div className="flex gap-3">
              <button
                onClick={() => { setShowDeleteDialog(false); setDeleteConfirm(''); }}
                style={{ minHeight: '44px' }}
                className="flex-1 px-4 py-2 rounded-lg border border-border/60 text-muted-foreground hover:bg-secondary transition-colors text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteConfirm !== 'DELETE' || deleting}
                style={{ minHeight: '44px' }}
                className="flex-1 px-4 py-2 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 hover:bg-red-500/30 transition-colors text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {deleting ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
}