import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { base44 } from '@/api/base44Client';
import { X } from 'lucide-react';

export default function LoginModal({ onClose, onSuccess }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [mode, setMode] = useState('login'); // login | register | forgot | verify

  const logoUrl = 'https://media.base44.com/images/public/69c83e6897aeebc86927c5bd/cb05cc1a8_Picsart_26-06-03_19-45-09-509.png';

  // Close on Escape key
  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await base44.auth.loginViaEmailPassword(email, password);
        if (onSuccess) onSuccess();
        else window.location.reload();
      } else if (mode === 'register') {
        await base44.auth.register({ email, password });
        setMode('verify');
        setSuccess('');
      } else if (mode === 'verify') {
        const res = await base44.auth.verifyOtp({ email, otpCode });
        base44.auth.setToken(res.access_token);
        if (onSuccess) onSuccess();
        else window.location.href = '/';
      } else if (mode === 'forgot') {
        await base44.auth.resetPasswordRequest(email);
        setSuccess('Password reset email sent! Check your inbox.');
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogle = () => {
    base44.auth.loginWithProvider('google', window.location.href);
  };

  return createPortal(
    <div
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 99999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '16px',
        background: 'rgba(0,0,0,0.75)',
        backdropFilter: 'blur(6px)',
        animation: 'ftFadeIn 0.2s ease',
        overflowY: 'auto',
      }}
    >
      <style>{`
        @keyframes ftFadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes ftSlideUp { from { opacity: 0; transform: translateY(24px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        .ft-input::placeholder { color: rgba(180,160,140,0.4); }
        .ft-input:focus { border-color: rgba(249,115,22,0.7) !important; outline: none; }
      `}</style>

      <div style={{
        position: 'relative', width: '100%', maxWidth: '380px', margin: 'auto',
        background: 'linear-gradient(160deg, #18100a 0%, #0e0a07 60%, #120c08 100%)',
        border: '1px solid rgba(249,115,22,0.3)',
        borderRadius: '20px',
        boxShadow: '0 30px 80px rgba(0,0,0,0.8), 0 0 0 1px rgba(249,115,22,0.08), 0 0 60px rgba(249,115,22,0.08)',
        animation: 'ftSlideUp 0.25s ease',
        overflow: 'hidden',
      }}>
        {/* Top orange line */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '2px',
          background: 'linear-gradient(90deg, transparent, #f97316 30%, #f97316 70%, transparent)',
        }} />

        {/* Close button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute', top: '14px', right: '14px',
            background: 'rgba(249,115,22,0.1)', border: '1px solid rgba(249,115,22,0.2)',
            borderRadius: '8px', padding: '6px', cursor: 'pointer',
            color: 'rgba(249,115,22,0.7)', display: 'flex', alignItems: 'center',
            zIndex: 10,
          }}
        >
          <X size={14} />
        </button>

        <div style={{ padding: '28px 24px 24px' }}>
          {/* Logo + Title */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '24px' }}>
            <div style={{ position: 'relative', width: '64px', height: '64px', marginBottom: '14px' }}>
              <div style={{
                position: 'absolute', inset: '-4px',
                background: 'rgba(249,115,22,0.25)', borderRadius: '50%', filter: 'blur(12px)',
              }} />
              <div style={{
                position: 'relative', width: '64px', height: '64px',
                borderRadius: '50%', overflow: 'hidden',
                border: '2px solid rgba(249,115,22,0.55)',
                boxShadow: '0 0 20px rgba(249,115,22,0.35)',
              }}>
                <img src={logoUrl} alt="FrancoTracker"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={e => { e.target.style.display = 'none'; }} />
              </div>
            </div>
            <h1 style={{
              fontSize: '22px', fontWeight: '900', letterSpacing: '0.15em',
              color: '#f0ebe4', margin: 0, fontFamily: "'Inter', sans-serif",
            }}>
              FRANCO<span style={{ color: '#f97316' }}>TRACKER</span>
            </h1>
            <p style={{
              fontSize: '10px', color: 'rgba(249,115,22,0.55)', marginTop: '4px',
              letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: 'monospace',
            }}>
              {mode === 'login' ? 'Sign in to continue' : mode === 'register' ? 'Create your account' : mode === 'verify' ? 'Verify your email' : 'Reset your password'}
            </p>
          </div>

          {/* OTP Verify Form */}
          {mode === 'verify' && (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.7)', margin: '0 0 8px', textAlign: 'center', fontFamily: "'Inter', sans-serif" }}>
                Verification code sent to <span style={{ color: '#f97316' }}>{email}</span>
              </p>
              <div>
                <label style={{ fontSize: '10px', fontWeight: '700', color: 'rgba(180,160,140,0.7)', display: 'block', marginBottom: '5px', letterSpacing: '0.08em', textTransform: 'uppercase', fontFamily: "'Inter', sans-serif" }}>OTP Code</label>
                <input
                  type="text" value={otpCode} onChange={e => setOtpCode(e.target.value)}
                  required placeholder="123456" maxLength={6}
                  className="ft-input"
                  style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', background: 'rgba(8,5,3,0.9)', border: '1px solid rgba(249,115,22,0.2)', color: '#f0ebe4', fontSize: '20px', boxSizing: 'border-box', fontFamily: 'monospace', textAlign: 'center', letterSpacing: '0.3em' }}
                />
              </div>
              {error && <div style={{ fontSize: '12px', color: '#f87171', padding: '8px 12px', borderRadius: '8px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)' }}>{error}</div>}
              <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '11px', borderRadius: '9px', border: 'none', background: 'linear-gradient(135deg, #f97316, #ea6c0a)', color: '#0e0a07', fontSize: '14px', fontWeight: '800', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.6 : 1, boxShadow: '0 4px 20px rgba(249,115,22,0.45)', fontFamily: "'Inter', sans-serif" }}>
                {isLoading ? 'Verifying...' : 'Verify Email →'}
              </button>
              <button type="button" onClick={async () => { await base44.auth.resendOtp(email); setSuccess('A new code has been sent!'); }} style={{ fontSize: '12px', color: 'rgba(180,160,140,0.5)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}>
                Resend code
              </button>
              {success && <div style={{ fontSize: '12px', color: '#34d399', padding: '8px 12px', borderRadius: '8px', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)' }}>{success}</div>}
            </form>
          )}

          {/* Google */}
          {mode !== 'forgot' && mode !== 'verify' && (
            <>
              <button
                onClick={handleGoogle} disabled={isLoading}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  padding: '10px', borderRadius: '10px',
                  border: '1px solid rgba(249,115,22,0.3)',
                  background: 'rgba(249,115,22,0.08)',
                  color: '#f97316', fontSize: '13px', fontWeight: '700',
                  cursor: 'pointer', marginBottom: '14px',
                  fontFamily: "'Inter', sans-serif",
                  opacity: isLoading ? 0.5 : 1,
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path fill="#f97316" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#f97316" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#f97316" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#f97316" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
                <div style={{ flex: 1, height: '1px', background: 'rgba(249,115,22,0.12)' }} />
                <span style={{ fontSize: '11px', color: 'rgba(180,160,140,0.45)', fontFamily: 'monospace' }}>or</span>
                <div style={{ flex: 1, height: '1px', background: 'rgba(249,115,22,0.12)' }} />
              </div>
            </>
          )}

          {/* Email/Password Form */}
          {mode !== 'verify' && <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={{
                fontSize: '10px', fontWeight: '700', color: 'rgba(180,160,140,0.7)',
                display: 'block', marginBottom: '5px', letterSpacing: '0.08em', textTransform: 'uppercase',
                fontFamily: "'Inter', sans-serif",
              }}>Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)}
                required placeholder="you@example.com"
                className="ft-input"
                style={{
                  width: '100%', padding: '9px 12px', borderRadius: '8px',
                  background: 'rgba(8,5,3,0.9)', border: '1px solid rgba(249,115,22,0.2)',
                  color: '#f0ebe4', fontSize: '13px', boxSizing: 'border-box',
                  fontFamily: "'Inter', sans-serif",
                }}
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <label style={{
                  fontSize: '10px', fontWeight: '700', color: 'rgba(180,160,140,0.7)',
                  display: 'block', marginBottom: '5px', letterSpacing: '0.08em', textTransform: 'uppercase',
                  fontFamily: "'Inter', sans-serif",
                }}>Password</label>
                <input
                  type="password" value={password} onChange={e => setPassword(e.target.value)}
                  required placeholder="••••••••"
                  className="ft-input"
                  style={{
                    width: '100%', padding: '9px 12px', borderRadius: '8px',
                    background: 'rgba(8,5,3,0.9)', border: '1px solid rgba(249,115,22,0.2)',
                    color: '#f0ebe4', fontSize: '13px', boxSizing: 'border-box',
                    fontFamily: "'Inter', sans-serif",
                  }}
                />
              </div>
            )}

            {error && (
              <div style={{
                fontSize: '12px', color: '#f87171', padding: '8px 12px', borderRadius: '8px',
                background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              }}>{error}</div>
            )}
            {success && (
              <div style={{
                fontSize: '12px', color: '#34d399', padding: '8px 12px', borderRadius: '8px',
                background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.25)',
              }}>{success}</div>
            )}

            <button
              type="submit" disabled={isLoading}
              style={{
                width: '100%', padding: '11px', borderRadius: '9px', border: 'none',
                background: 'linear-gradient(135deg, #f97316, #ea6c0a)',
                color: '#0e0a07', fontSize: '14px', fontWeight: '800',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
                boxShadow: '0 4px 20px rgba(249,115,22,0.45)',
                marginTop: '2px', letterSpacing: '0.04em',
                fontFamily: "'Inter', sans-serif",
              }}
            >
              {isLoading ? 'Please wait...' : mode === 'login' ? 'Sign In →' : mode === 'register' ? 'Create Account' : 'Send Reset Email'}
            </button>
          </form>}

          {/* Footer */}
          {mode !== 'verify' && (
            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              {mode === 'login' && (
                <>
                  <button onClick={() => { setMode('forgot'); setError(''); }}
                    style={{ fontSize: '12px', color: 'rgba(180,160,140,0.5)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}>
                    Forgot password?
                  </button>
                  <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.5)', margin: 0, fontFamily: "'Inter', sans-serif" }}>
                    No account?{' '}
                    <button onClick={() => { setMode('register'); setError(''); }}
                      style={{ color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '12px', fontFamily: "'Inter', sans-serif" }}>
                      Sign up
                    </button>
                  </p>
                </>
              )}
              {mode === 'register' && (
                <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.5)', margin: 0, fontFamily: "'Inter', sans-serif" }}>
                  Already have an account?{' '}
                  <button onClick={() => { setMode('login'); setError(''); }}
                    style={{ color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '12px', fontFamily: "'Inter', sans-serif" }}>
                    Sign in
                  </button>
                </p>
              )}
              {mode === 'forgot' && (
                <button onClick={() => { setMode('login'); setError(''); }}
                  style={{ fontSize: '12px', color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontFamily: "'Inter', sans-serif" }}>
                  ← Back to sign in
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}