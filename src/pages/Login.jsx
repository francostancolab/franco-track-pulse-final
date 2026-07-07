import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('login'); // login | register | forgot | verify
  const [success, setSuccess] = useState('');

  const logoUrl = 'https://media.base44.com/images/public/69c83e6897aeebc86927c5bd/cb05cc1a8_Picsart_26-06-03_19-45-09-509.png';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);
    try {
      if (mode === 'login') {
        await base44.auth.loginViaEmailPassword(email, password);
        const urlParams = new URLSearchParams(window.location.search);
        const nextUrl = urlParams.get('next') || '/';
        window.location.href = nextUrl;
      } else if (mode === 'register') {
        await base44.auth.register({ email, password });
        setMode('verify');
        setSuccess('');
      } else if (mode === 'verify') {
        const res = await base44.auth.verifyOtp({ email, otpCode });
        base44.auth.setToken(res.access_token);
        window.location.href = '/';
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

  const handleGoogleLogin = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const nextUrl = urlParams.get('next') || '/';
    base44.auth.loginWithProvider('google', nextUrl);
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
      background: '#0e0a07',
      fontFamily: "'Inter', sans-serif",
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Orange glow top */}
      <div style={{
        position: 'absolute', top: '-80px', left: '50%', transform: 'translateX(-50%)',
        width: '500px', height: '300px',
        background: 'radial-gradient(ellipse, rgba(249,115,22,0.18) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />
      {/* Orange glow bottom */}
      <div style={{
        position: 'absolute', bottom: '-60px', left: '50%', transform: 'translateX(-50%)',
        width: '400px', height: '250px',
        background: 'radial-gradient(ellipse, rgba(249,115,22,0.08) 0%, transparent 70%)',
        pointerEvents: 'none',
      }} />

      {/* Orange top border line */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0,
        height: '2px',
        background: 'linear-gradient(90deg, transparent 0%, #f97316 30%, #f97316 70%, transparent 100%)',
      }} />

      <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
        {/* Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '32px' }}>
          <div style={{ position: 'relative', width: '80px', height: '80px', marginBottom: '20px' }}>
            <div style={{
              position: 'absolute', inset: 0,
              background: 'rgba(249,115,22,0.3)',
              borderRadius: '16px',
              filter: 'blur(16px)',
            }} />
            <div style={{
              position: 'relative', width: '80px', height: '80px',
              borderRadius: '16px', overflow: 'hidden',
              border: '2px solid rgba(249,115,22,0.6)',
              boxShadow: '0 0 24px rgba(249,115,22,0.4)',
            }}>
              <img src={logoUrl} alt="FrancoTracker" style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                onError={e => { e.target.style.display = 'none'; }} />
            </div>
          </div>
          <h1 style={{
            fontSize: '28px', fontWeight: '900', letterSpacing: '0.15em',
            color: '#f5f0eb', margin: 0, textAlign: 'center',
          }}>
            FRANCO<span style={{ color: '#f97316' }}>TRACKER</span>
          </h1>
          <p style={{
            fontSize: '11px', color: 'rgba(249,115,22,0.6)',
            fontFamily: "'JetBrains Mono', monospace",
            letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: '6px',
          }}>
            Real-time memecoin protection
          </p>
        </div>

        {/* Card */}
        <div style={{
          background: 'rgba(20,12,5,0.85)',
          border: '1px solid rgba(249,115,22,0.25)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 25px 60px rgba(0,0,0,0.7), 0 0 0 1px rgba(249,115,22,0.05)',
          backdropFilter: 'blur(12px)',
        }}>
          <h2 style={{ fontSize: '18px', fontWeight: '800', color: '#f5f0eb', margin: '0 0 4px 0' }}>
            {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : mode === 'verify' ? 'Verify Email' : 'Reset Password'}
          </h2>
          <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.7)', margin: '0 0 20px 0' }}>
            {mode === 'login' ? 'Access your dashboard and track coins'
              : mode === 'register' ? 'Join the FrancoTracker community'
              : mode === 'verify' ? `Verification code sent to ${email}`
              : 'Enter your email to reset your password'}
          </p>

          {/* OTP Verify */}
          {mode === 'verify' && (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(180,160,140,0.8)', display: 'block', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>OTP Code</label>
                <input
                  type="text" value={otpCode} onChange={e => setOtpCode(e.target.value)}
                  required placeholder="123456" maxLength={6}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '8px', background: 'rgba(10,6,3,0.8)', border: '1px solid rgba(249,115,22,0.2)', color: '#f5f0eb', fontSize: '24px', outline: 'none', boxSizing: 'border-box', fontFamily: 'monospace', textAlign: 'center', letterSpacing: '0.4em' }}
                  onFocus={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.6)'}
                  onBlur={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.2)'}
                />
              </div>
              {error && <div style={{ fontSize: '12px', color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '8px 12px' }}>{error}</div>}
              {success && <div style={{ fontSize: '12px', color: '#34d399', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: '8px', padding: '8px 12px' }}>{success}</div>}
              <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '11px', borderRadius: '8px', border: 'none', background: 'linear-gradient(135deg, #f97316 0%, #ea6c0a 100%)', color: '#0e0a07', fontSize: '14px', fontWeight: '800', cursor: isLoading ? 'not-allowed' : 'pointer', opacity: isLoading ? 0.6 : 1, boxShadow: '0 4px 20px rgba(249,115,22,0.4)' }}>
                {isLoading ? 'Verifying...' : 'Verify Email →'}
              </button>
              <button type="button" onClick={async () => { await base44.auth.resendOtp(email); setSuccess('A new code has been sent!'); }} style={{ fontSize: '12px', color: 'rgba(180,160,140,0.6)', background: 'none', border: 'none', cursor: 'pointer' }}>
                Resend code
              </button>
            </form>
          )}

          {/* Google */}
          {mode !== 'forgot' && mode !== 'verify' && (
            <>
              <button
                onClick={handleGoogleLogin}
                disabled={isLoading}
                style={{
                  width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  padding: '10px 16px', borderRadius: '10px',
                  border: '1px solid rgba(249,115,22,0.35)',
                  background: 'rgba(249,115,22,0.1)',
                  color: '#f97316', fontSize: '13px', fontWeight: '700',
                  cursor: 'pointer', marginBottom: '16px',
                  transition: 'all 0.2s',
                  opacity: isLoading ? 0.5 : 1,
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(249,115,22,0.2)'}
                onMouseLeave={e => e.currentTarget.style.background = 'rgba(249,115,22,0.1)'}
              >
                <svg width="16" height="16" viewBox="0 0 24 24">
                  <path fill="#f97316" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#f97316" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#f97316" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#f97316" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                Continue with Google
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{ flex: 1, height: '1px', background: 'rgba(249,115,22,0.15)' }} />
                <span style={{ fontSize: '11px', color: 'rgba(180,160,140,0.5)' }}>or</span>
                <div style={{ flex: 1, height: '1px', background: 'rgba(249,115,22,0.15)' }} />
              </div>
            </>
          )}

          {/* Email/Password Form */}
          {mode !== 'verify' && <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div>
              <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(180,160,140,0.8)', display: 'block', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Email</label>
              <input
                type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com"
                style={{
                  width: '100%', padding: '10px 14px', borderRadius: '8px',
                  background: 'rgba(10,6,3,0.8)', border: '1px solid rgba(249,115,22,0.2)',
                  color: '#f5f0eb', fontSize: '13px', outline: 'none',
                  boxSizing: 'border-box',
                }}
                onFocus={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.6)'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.2)'}
              />
            </div>

            {mode !== 'forgot' && (
              <div>
                <label style={{ fontSize: '11px', fontWeight: '700', color: 'rgba(180,160,140,0.8)', display: 'block', marginBottom: '6px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Password</label>
                <input
                  type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••"
                  style={{
                    width: '100%', padding: '10px 14px', borderRadius: '8px',
                    background: 'rgba(10,6,3,0.8)', border: '1px solid rgba(249,115,22,0.2)',
                    color: '#f5f0eb', fontSize: '13px', outline: 'none',
                    boxSizing: 'border-box',
                  }}
                  onFocus={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.6)'}
                  onBlur={e => e.currentTarget.style.borderColor = 'rgba(249,115,22,0.2)'}
                />
              </div>
            )}

            {error && (
              <div style={{ fontSize: '12px', color: '#f87171', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '8px 12px' }}>
                {error}
              </div>
            )}
            {success && (
              <div style={{ fontSize: '12px', color: '#34d399', background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.2)', borderRadius: '8px', padding: '8px 12px' }}>
                {success}
              </div>
            )}

            <button
              type="submit" disabled={isLoading}
              style={{
                width: '100%', padding: '11px', borderRadius: '8px', border: 'none',
                background: 'linear-gradient(135deg, #f97316 0%, #ea6c0a 100%)',
                color: '#0e0a07', fontSize: '14px', fontWeight: '800',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
                boxShadow: '0 4px 20px rgba(249,115,22,0.4)',
                marginTop: '4px',
                letterSpacing: '0.03em',
              }}
            >
              {isLoading ? 'Please wait...' : mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Email'}
            </button>
          </form>}

          {/* Footer links */}
          {mode !== 'verify' && <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
            {mode === 'login' && (
              <>
                <button onClick={() => { setMode('forgot'); setError(''); }}
                  style={{ fontSize: '12px', color: 'rgba(180,160,140,0.6)', background: 'none', border: 'none', cursor: 'pointer' }}>
                  Forgot password?
                </button>
                <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.6)', margin: 0 }}>
                  No account?{' '}
                  <button onClick={() => { setMode('register'); setError(''); }}
                    style={{ color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}>
                    Sign up
                  </button>
                </p>
              </>
            )}
            {mode === 'register' && (
              <p style={{ fontSize: '12px', color: 'rgba(180,160,140,0.6)', margin: 0 }}>
                Already have an account?{' '}
                <button onClick={() => { setMode('login'); setError(''); }}
                  style={{ color: '#f97316', background: 'none', border: 'none', cursor: 'pointer', fontWeight: '700', fontSize: '12px' }}>
                  Sign in
                </button>
              </p>
            )}
            {mode === 'forgot' && (
              <button onClick={() => { setMode('login'); setError(''); }}
                style={{ fontSize: '12px', color: '#f97316', background: 'none', border: 'none', cursor: 'pointer' }}>
                ← Back to sign in
              </button>
            )}
          </div>}
        </div>

        <p style={{ textAlign: 'center', fontSize: '11px', color: 'rgba(180,160,140,0.3)', marginTop: '24px', fontFamily: 'monospace' }}>
          © 2025 FrancoTracker · Real-time Memecoin Protection
        </p>
      </div>
    </div>
  );
}