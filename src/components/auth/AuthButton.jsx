import React, { useState, useEffect, useRef } from 'react';
import { base44 } from '@/api/base44Client';
import { LogIn, LogOut, User, Shield, ChevronDown, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import LoginModal from '@/components/auth/LoginModal';

const ADMIN_EMAILS = ['dayatfee@gmail.com', 'fstanco305@gmail.com'];

export default function AuthButton({ onOpenListing, onOpenAdmin }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    base44.auth.isAuthenticated().then(async (authed) => {
      if (authed) {
        const me = await base44.auth.me();
        setUser(me);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const isAdmin = user && ADMIN_EMAILS.includes(user.email);

  const handleLogin = () => {
    setShowLoginModal(true);
  };

  const handleLogout = () => {
    base44.auth.logout(window.location.origin);
  };

  if (loading) return <div className="w-24 h-8 bg-secondary rounded-full animate-pulse" />;

  if (!user) {
    return (
      <>
        <button
          onClick={handleLogin}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 hover:text-orange-300 transition-all text-xs font-semibold"
        >
          <LogIn className="w-3.5 h-3.5" />
          Login
        </button>
        {showLoginModal && (
          <LoginModal
            onClose={() => setShowLoginModal(false)}
            onSuccess={() => window.location.reload()}
          />
        )}
      </>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-border hover:border-orange-500/40 bg-secondary hover:bg-secondary/80 transition-all text-xs font-semibold"
      >
        {isAdmin ? (
          <Shield className="w-3.5 h-3.5 text-amber-400" />
        ) : (
          <User className="w-3.5 h-3.5 text-muted-foreground" />
        )}
        <span className="text-foreground max-w-[100px] truncate">{user.full_name || user.email}</span>
        <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-card border border-border rounded-xl shadow-2xl overflow-hidden z-50">
          {/* User info */}
          <div className="px-4 py-3 border-b border-border/40">
            <div className="text-xs font-semibold text-foreground truncate">{user.full_name || 'User'}</div>
            <div className="text-[11px] text-muted-foreground truncate">{user.email}</div>
            {isAdmin && (
              <div className="mt-1 flex items-center gap-1 text-[10px] text-amber-400 font-semibold">
                <Shield className="w-3 h-3" /> Admin Access
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="p-1">
            <Link
              to="/profile"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary transition-colors text-xs text-foreground"
            >
              <User className="w-3.5 h-3.5 text-orange-400" />
              My Profile
            </Link>

            <button
              onClick={() => { setOpen(false); onOpenListing(); }}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary transition-colors text-xs text-foreground"
            >
              <Plus className="w-3.5 h-3.5 text-orange-400" />
              Submit a Listing
            </button>

            {isAdmin && (
              <button
                onClick={() => { setOpen(false); onOpenAdmin(); }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary transition-colors text-xs text-amber-400"
              >
                <Shield className="w-3.5 h-3.5" />
                Admin Panel
              </button>
            )}

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-secondary transition-colors text-xs text-muted-foreground hover:text-red-400"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}