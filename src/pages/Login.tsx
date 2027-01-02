import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';

interface LoginProps {
  onSuccess: () => void;
  onCancel: () => void;
  reason?: string;
}

export default function Login({ onSuccess, onCancel, reason }: LoginProps) {
  const { user, signInWithGoogle, signInWithEmail, signUpWithEmail, resetPassword } = useAuth();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  useEffect(() => {
    if (user) onSuccess();
  }, [user, onSuccess]);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in.';
    }
    if (code === 'auth/weak-password') {
      return 'Password should be at least 6 characters.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in popup was closed.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'This sign-in method is not enabled in Firebase Console yet.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many failed attempts. Please wait a few minutes and try again.';
    }
    if (code === 'auth/network-request-failed') {
      return 'Network error. Please check your internet connection and try again.';
    }
    return 'Something went wrong. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password, remember);
        onSuccess();
      } else if (mode === 'signup') {
        if (!name.trim()) {
          setError('Please enter your full name.');
          setBusy(false);
          return;
        }
        await signUpWithEmail(name, email, password, remember);
        onSuccess();
      } else {
        await resetPassword(email);
        setInfo('Password reset link sent! Check your email inbox.');
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInWithGoogle(remember);
      onSuccess();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{
      minHeight: 'calc(100vh - 72px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '3rem 1.5rem',
    }}>
      <div
        className="sketch-border-lg sketch-shadow"
        style={{
          width: '100%',
          maxWidth: '460px',
          backgroundColor: 'var(--paper-bg)',
          padding: '2.8rem 2.4rem',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '1.8rem' }}>
          <span className="eyebrow" style={{ display: 'block', marginBottom: '0.4rem' }}>
            Mudra Tailor Studio
          </span>
          <h1 style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '2.2rem',
            fontWeight: 300,
            color: 'var(--charcoal)',
            marginBottom: '0.4rem',
          }}>
            {mode === 'login' ? 'Welcome Back' : mode === 'signup' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--pencil-gray)', lineHeight: 1.5 }}>
            {reason || (mode === 'login'
              ? 'Sign in to view your orders, saved artworks & messages.'
              : mode === 'signup'
                ? 'Join to save your wishlist, track orders, and commission art.'
                : 'Enter your email and we will send you a reset link.')}
          </p>
        </div>

        {/* Mode toggle tabs */}
        {mode !== 'reset' && (
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.4rem',
            padding: '0.25rem',
            backgroundColor: 'var(--paper-bg-dark)',
            border: '1px solid var(--soft-beige)',
            borderRadius: '999px',
            marginBottom: '1.5rem',
          }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setInfo(''); }}
              style={{
                padding: '0.5rem',
                borderRadius: '999px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '0.78rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                backgroundColor: mode === 'login' ? 'var(--charcoal)' : 'transparent',
                color: mode === 'login' ? 'var(--paper-bg)' : 'var(--pencil-gray)',
                transition: 'all 0.2s',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('signup'); setError(''); setInfo(''); }}
              style={{
                padding: '0.5rem',
                borderRadius: '999px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '0.78rem',
                fontWeight: 600,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                backgroundColor: mode === 'signup' ? 'var(--charcoal)' : 'transparent',
                color: mode === 'signup' ? 'var(--paper-bg)' : 'var(--pencil-gray)',
                transition: 'all 0.2s',
              }}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Google Sign-In */}
        {mode !== 'reset' && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={busy}
              className="btn-border"
              style={{
                width: '100%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.65rem',
                backgroundColor: '#fff',
                color: 'var(--charcoal)',
                padding: '0.72rem 1.2rem',
                fontSize: '0.82rem',
              }}
            >
              <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
              </svg>
              <span>Continue with Google</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', margin: '1.3rem 0' }}>
              <span style={{ flex: 1, height: '1px', backgroundColor: 'var(--soft-beige)' }} />
              <span style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.12em', color: 'var(--pencil-gray)' }}>
                or with email
              </span>
              <span style={{ flex: 1, height: '1px', backgroundColor: 'var(--soft-beige)' }} />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {mode === 'signup' && (
            <div className="form-field">
              <label htmlFor="auth-name">Full Name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Ananya Shah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email Address</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {mode !== 'reset' && (
            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <input
                id="auth-password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>
          )}

          {mode !== 'reset' && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.78rem',
                  color: 'var(--charcoal)',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  style={{ accentColor: 'var(--charcoal)', width: '14px', height: '14px', cursor: 'pointer' }}
                />
                <span>Keep me signed in</span>
              </label>

              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => { setMode('reset'); setError(''); setInfo(''); }}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--pencil-gray)',
                    fontSize: '0.78rem',
                    cursor: 'pointer',
                    textDecoration: 'underline',
                    padding: 0,
                  }}
                >
                  Forgot password?
                </button>
              )}
            </div>
          )}

          {error && (
            <p style={{ fontSize: '0.8rem', color: '#C0392B', backgroundColor: '#FDEDEC', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
              {error}
            </p>
          )}
          {info && (
            <p style={{ fontSize: '0.8rem', color: '#1E8449', backgroundColor: '#E9F7EF', padding: '0.6rem 0.85rem', borderRadius: '6px' }}>
              {info}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-border"
            style={{
              backgroundColor: 'var(--charcoal)',
              color: 'var(--paper-bg)',
              padding: '0.75rem',
              marginTop: '0.3rem',
            }}
          >
            <span>
              {busy
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'signup'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </span>
          </button>
        </form>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1.4rem', paddingTop: '1rem', borderTop: '1px solid var(--soft-beige)' }}>
          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); setInfo(''); }}
              style={{ background: 'none', border: 'none', fontSize: '0.78rem', color: 'var(--charcoal)', cursor: 'pointer', textDecoration: 'underline' }}
            >
              ← Back to Sign In
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              style={{ background: 'none', border: 'none', fontSize: '0.78rem', color: 'var(--pencil-gray)', cursor: 'pointer' }}
            >
              ← Continue browsing
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
