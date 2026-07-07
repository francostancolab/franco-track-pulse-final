import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { CheckCircle, XCircle, Clock, ExternalLink, X, RefreshCw, Loader2, ImageIcon } from 'lucide-react';

export default function AdminPanel({ onClose }) {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [actionLoading, setActionLoading] = useState(null);

  const load = async () => {
    setLoading(true);
    const all = await base44.entities.Listing.list('-created_date', 100);
    setListings(all);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const approve = async (id) => {
    setActionLoading(id + '_approve');
    await base44.entities.Listing.update(id, { status: 'approved' });
    await load();
    setActionLoading(null);
  };

  const reject = async (id) => {
    setActionLoading(id + '_reject');
    await base44.entities.Listing.update(id, { status: 'rejected' });
    await load();
    setActionLoading(null);
  };

  const filtered = listings.filter(l =>
    filter === 'all' ? true : l.status === filter
  );

  const counts = {
    pending: listings.filter(l => l.status === 'pending').length,
    approved: listings.filter(l => l.status === 'approved').length,
    rejected: listings.filter(l => l.status === 'rejected').length,
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="bg-card border border-orange-500/20 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border/40 flex-shrink-0">
          <div>
            <h2 className="text-lg font-bold text-foreground">Admin Panel — Listing Requests</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Review and curate token listings</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
              <RefreshCw className="w-4 h-4 text-muted-foreground" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-secondary transition-colors">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 px-5 pt-4 flex-shrink-0">
          {['pending', 'approved', 'rejected', 'all'].map(f => (
            <button key={f} onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all capitalize ${
                filter === f
                  ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}>
              {f} {f !== 'all' && <span className="ml-1 font-mono">{counts[f] || 0}</span>}
            </button>
          ))}
        </div>

        {/* List */}
        <div className="overflow-y-auto flex-1 p-5 space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-orange-400" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground text-sm">No listings in this category.</div>
          ) : filtered.map(l => (
            <div key={l.id} className="bg-secondary/50 border border-border/40 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-foreground">${l.ticker}</span>
                    {l.name && <span className="text-muted-foreground text-sm">{l.name}</span>}
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      l.type === 'paid'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-secondary text-muted-foreground'
                    }`}>{l.type?.toUpperCase()}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      l.status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                      l.status === 'rejected' ? 'bg-red-500/20 text-red-400' :
                      'bg-primary/20 text-primary'
                    }`}>{l.status?.toUpperCase()}</span>
                  </div>
                  {l.description && (
                    <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2">{l.description}</p>
                  )}
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    {l.dexscreener_api && (
                      <a href={l.dexscreener_api} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-orange-400 hover:text-orange-300 flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> DexScreener
                      </a>
                    )}
                    {l.website_url && (
                      <a href={l.website_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> Website
                      </a>
                    )}
                    {l.twitter_url && (
                      <a href={l.twitter_url} target="_blank" rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1">
                        <ExternalLink className="w-3 h-3" /> X
                      </a>
                    )}
                  </div>
                  <div className="text-[10px] text-muted-foreground mt-1 space-y-0.5">
                    <div>Submitted by: {l.submitter_email || l.submitter_name || 'Unknown'} · {new Date(l.created_date).toLocaleDateString()}</div>
                    {l.submitter_solana_address && (
                      <div className="font-mono text-sky-400 break-all">Wallet: {l.submitter_solana_address}</div>
                    )}
                    {l.tx_hash && (
                      <div className="font-mono text-amber-400 break-all">
                        TX: <a href={`https://solscan.io/tx/${l.tx_hash}`} target="_blank" rel="noopener noreferrer" className="underline hover:text-amber-300">{l.tx_hash}</a>
                      </div>
                    )}
                    {l.payment_screenshot_url && (
                      <div className="mt-2">
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground mb-1">
                          <ImageIcon className="w-3 h-3" /> Payment Screenshot
                        </div>
                        <a href={l.payment_screenshot_url} target="_blank" rel="noopener noreferrer">
                          <img src={l.payment_screenshot_url} alt="Payment proof" className="max-h-40 rounded-lg border border-border object-contain bg-secondary hover:opacity-90 transition-opacity cursor-pointer" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {l.status === 'pending' && (
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <button
                      onClick={() => approve(l.id)}
                      disabled={actionLoading === l.id + '_approve'}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                    >
                      {actionLoading === l.id + '_approve' ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle className="w-3.5 h-3.5" />}
                      Approve
                    </button>
                    <button
                      onClick={() => reject(l.id)}
                      disabled={actionLoading === l.id + '_reject'}
                      className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-semibold transition-all disabled:opacity-50"
                    >
                      {actionLoading === l.id + '_reject' ? <Loader2 className="w-3 h-3 animate-spin" /> : <XCircle className="w-3.5 h-3.5" />}
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}