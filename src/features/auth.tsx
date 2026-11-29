import React from 'react';
import { Eye, EyeOff } from '../icons';

// ─── Tokens ───────────────────────────────────────────────────────────────────
const T = {
  crimson:   '#8B0C0C',   // shield ground
  crimsonMd: '#A01010',   // hover
  crimsonLt: '#C41A1A',   // active / button
  gold:      '#D4AF37',   // crest accent
  goldLt:    '#E8C94A',
  ink:       '#0A0A0B',   // form panel ground
  ink2:      '#131315',   // subtle surface
  snow:      '#F5F0E8',   // warm white text
  muted:     'rgba(245,240,232,0.50)',
  subtle:    'rgba(245,240,232,0.24)',
  wire:      'rgba(245,240,232,0.11)',
  wireHi:    'rgba(245,240,232,0.26)',
};

// ─── Global CSS injected once ─────────────────────────────────────────────────
const CSS = `
  .ack-auth *, .ack-auth *::before, .ack-auth *::after { box-sizing: border-box; }

  /* Inputs */
  .ack-input {
    width: 100%; background: ${T.ink2};
    border: 1.5px solid ${T.wire};
    border-radius: 6px;
    height: 48px; padding: 0 44px 0 14px;
    font-size: 14px; font-family: 'Inter', sans-serif;
    color: ${T.snow}; letter-spacing: 0.01em;
    outline: none;
    transition: border-color 160ms ease, background 160ms ease;
    caret-color: ${T.gold};
    color-scheme: dark;
  }
  .ack-input::placeholder { color: ${T.subtle}; }
  .ack-input:focus { border-color: ${T.gold}; background: rgba(212,175,55,0.04); }
  .ack-input:-webkit-autofill,
  .ack-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${T.snow};
    -webkit-box-shadow: 0 0 0 1000px ${T.ink2} inset;
    caret-color: ${T.gold};
    transition: background-color 5000s;
  }
  .ack-input::selection { background: rgba(212,175,55,0.3); }

  /* Label */
  .ack-label {
    display: block; margin-bottom: 6px;
    font-size: 11px; font-weight: 600; letter-spacing: 0.10em;
    text-transform: uppercase; color: ${T.muted};
    font-family: 'Inter', sans-serif;
  }

  /* Primary button */
  .ack-btn-primary {
    width: 100%; height: 48px; border: none; border-radius: 6px;
    background: ${T.crimsonLt};
    color: #fff; font-size: 13px; font-weight: 600;
    letter-spacing: 0.08em; text-transform: uppercase;
    font-family: 'Inter', sans-serif; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: background 140ms ease, transform 100ms ease;
    position: relative; overflow: hidden;
  }
  .ack-btn-primary:hover:not(:disabled) { background: ${T.crimsonMd}; }
  .ack-btn-primary:active:not(:disabled) { transform: scale(0.983); }
  .ack-btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }

  /* Secondary button */
  .ack-btn-secondary {
    width: 100%; height: 48px; border-radius: 6px;
    background: transparent;
    border: 1.5px solid ${T.wire};
    color: ${T.snow}; font-size: 13px; font-weight: 500;
    letter-spacing: 0.03em; font-family: 'Inter', sans-serif;
    cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;
    transition: border-color 140ms ease, background 140ms ease, transform 100ms ease;
  }
  .ack-btn-secondary:hover:not(:disabled) { border-color: ${T.wireHi}; background: rgba(245,240,232,0.04); }
  .ack-btn-secondary:active:not(:disabled) { transform: scale(0.983); }
  .ack-btn-secondary:disabled { opacity: 0.4; cursor: not-allowed; }

  /* Gold button (sign-up / highlight) */
  .ack-btn-gold {
    background: ${T.gold}; color: ${T.ink};
    font-weight: 700;
  }
  .ack-btn-gold:hover:not(:disabled) { background: ${T.goldLt}; }

  /* Divider */
  .ack-divider {
    display: flex; align-items: center; gap: 10; margin: 2px 0;
  }
  .ack-divider-line { flex: 1; height: 1px; background: ${T.wire}; }
  .ack-divider-text {
    font-size: 10px; font-weight: 600; letter-spacing: 0.14em;
    text-transform: uppercase; color: ${T.subtle}; font-family: 'Inter', sans-serif;
  }

  /* Link */
  .ack-link {
    background: none; border: none; padding: 0;
    color: ${T.gold}; font-size: 13px; font-weight: 500;
    cursor: pointer; font-family: 'Inter', sans-serif;
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: rgba(212,175,55,0.4);
    transition: color 140ms, text-decoration-color 140ms;
  }
  .ack-link:hover { color: ${T.goldLt}; text-decoration-color: ${T.gold}; }

  /* Muted link */
  .ack-link-muted {
    background: none; border: none; padding: 0;
    color: ${T.muted}; font-size: 12px; font-weight: 400;
    cursor: pointer; font-family: 'Inter', sans-serif;
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: transparent;
    transition: color 140ms;
  }
  .ack-link-muted:hover { color: ${T.snow}; }

  /* Back */
  .ack-back {
    background: none; border: none; padding: 0 0 20px 0;
    display: flex; align-items: center; gap: 6px;
    color: ${T.muted}; font-size: 12px; font-weight: 500;
    letter-spacing: 0.03em; cursor: pointer; font-family: 'Inter', sans-serif;
    transition: color 140ms;
  }
  .ack-back:hover { color: ${T.snow}; }

  /* Error */
  .ack-error {
    font-size: 12px; color: #F87171;
    font-family: 'Inter', sans-serif; letter-spacing: 0.01em;
  }

  /* Fade-up entrance */
  @keyframes ackFadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .ack-enter   { animation: ackFadeUp 0.36s cubic-bezier(0.22,1,0.36,1) both; }
  .ack-enter-2 { animation: ackFadeUp 0.36s 0.06s cubic-bezier(0.22,1,0.36,1) both; }
  .ack-enter-3 { animation: ackFadeUp 0.36s 0.12s cubic-bezier(0.22,1,0.36,1) both; }

  /* Spin */
  @keyframes ackSpin { to { transform: rotate(360deg); } }
  .ack-spin { animation: ackSpin 0.75s linear infinite; }

  /* Layout */
  .ack-layout {
    min-height: 100dvh; display: flex;
    background: ${T.ink};
    font-family: 'Inter', sans-serif;
  }

  /* Brand panel */
  .ack-brand {
    display: none;
    flex-direction: column; justify-content: space-between;
    padding: 48px 40px;
    background: ${T.crimson};
    position: relative; overflow: hidden;
  }
  @media (min-width: 900px) {
    .ack-brand { display: flex; width: 400px; flex-shrink: 0; }
  }
  @media (min-width: 1100px) {
    .ack-brand { width: 460px; }
  }

  /* Subtle crest watermark in the brand panel */
  .ack-brand-watermark {
    position: absolute; inset: 0;
    display: flex; align-items: center; justify-content: center;
    pointer-events: none;
  }

  /* Form panel */
  .ack-form-panel {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 40px 24px;
    min-height: 100dvh;
  }
  .ack-form-inner {
    width: 100%; max-width: 380px;
  }

  /* Mobile header (shown when brand panel is hidden) */
  .ack-mobile-header {
    display: flex; align-items: center; gap: 12px; margin-bottom: 40px;
  }
  @media (min-width: 900px) {
    .ack-mobile-header { display: none; }
  }

  /* Bottom rule */
  .ack-rule {
    height: 1px;
    background: linear-gradient(90deg, transparent, ${T.wire} 40%, ${T.wire} 60%, transparent);
    margin: 20px 0 0;
  }
`;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function Spinner() {
  return <span className="ack-spin" style={{ width: 16, height: 16, border: `2px solid rgba(255,255,255,0.2)`, borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block' }} />;
}

function ChevronLeft() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7"/>
    </svg>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="ack-label">{label}</label>
      {children}
    </div>
  );
}

function Divider() {
  return (
    <div className="ack-divider" style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '2px 0' }}>
      <div className="ack-divider-line" />
      <span className="ack-divider-text">or</span>
      <div className="ack-divider-line" />
    </div>
  );
}

// ─── Brand panel content ──────────────────────────────────────────────────────
function BrandPanel() {
  return (
    <div className="ack-brand">
      {/* Large faint crest watermark */}
      <div className="ack-brand-watermark">
        <img
          src="/logos/crest.png"
          alt=""
          aria-hidden
          style={{ width: 320, height: 320, opacity: 0.08, objectFit: 'contain', userSelect: 'none' }}
          draggable={false}
        />
      </div>

      {/* Top — logo + name */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <img src="/logos/crest.png" alt="Ananda College crest" style={{ width: 56, height: 56, objectFit: 'contain', marginBottom: 16 }} draggable={false} />
        <p style={{ margin: '0 0 4px', fontSize: 11, fontWeight: 600, letterSpacing: '0.20em', color: 'rgba(212,175,55,0.75)', textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}>
          Ananda College
        </p>
        <h1 style={{ margin: 0, fontSize: 32, fontWeight: 800, color: T.snow, letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: 'Poppins, sans-serif', lineHeight: 1 }}>
          Karate
        </h1>
      </div>

      {/* Middle — large karate logo */}
      <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'center' }}>
        <img
          src="/logos/karate.png"
          alt=""
          aria-hidden
          style={{ width: 260, height: 260, objectFit: 'contain', opacity: 0.92, filter: 'drop-shadow(0 8px 32px rgba(0,0,0,0.5))' }}
          draggable={false}
        />
      </div>

      {/* Bottom — motto */}
      <div style={{ position: 'relative', zIndex: 1 }}>
        <div style={{ width: 36, height: 2, background: T.gold, borderRadius: 1, marginBottom: 12 }} />
        <p style={{ margin: 0, fontSize: 12, fontWeight: 500, letterSpacing: '0.12em', color: 'rgba(212,175,55,0.65)', textTransform: 'uppercase', fontFamily: 'Inter, sans-serif', lineHeight: 1.6 }}>
          Strength · Discipline
          <br />Excellence
        </p>
      </div>
    </div>
  );
}

// ─── Mobile header (shows when brand panel is hidden) ─────────────────────────
function MobileHeader() {
  return (
    <div className="ack-mobile-header">
      <img src="/logos/crest.png" alt="Ananda College" style={{ width: 40, height: 40, objectFit: 'contain' }} draggable={false} />
      <div>
        <p style={{ margin: 0, fontSize: 10, fontWeight: 600, letterSpacing: '0.16em', color: T.muted, textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}>Ananda College</p>
        <p style={{ margin: '1px 0 0', fontSize: 18, fontWeight: 800, letterSpacing: '0.12em', color: T.snow, textTransform: 'uppercase', fontFamily: 'Poppins, sans-serif', lineHeight: 1 }}>Karate</p>
      </div>
    </div>
  );
}

// ─── Shared page shell ────────────────────────────────────────────────────────
function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ack-auth ack-layout">
      <style>{CSS}</style>
      <BrandPanel />
      <div className="ack-form-panel">
        <div className="ack-form-inner">
          {children}
        </div>
      </div>
    </div>
  );
}

// ─── Splash ───────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <AuthLayout>
      <MobileHeader />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 20, paddingTop: 24 }}>
        <img src="/logos/crest.png" alt="" aria-hidden style={{ width: 72, height: 72, objectFit: 'contain', display: 'none' }} />
        <div style={{ width: 36, height: 2, background: T.gold, borderRadius: 1, margin: '8px 0' }} />
        <p style={{ fontSize: 11, letterSpacing: '0.20em', color: T.muted, textTransform: 'uppercase', margin: 0 }}>Loading</p>
        <div style={{ width: 48, height: 2, background: T.wire, borderRadius: 1, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: T.gold, borderRadius: 1, animation: 'splashBar 1.4s ease-in-out infinite' }} />
        </div>
        <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
      </div>
    </AuthLayout>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
type LoginView = 'landing' | 'email' | 'forgot' | 'forgot-sent';

export function LoginScreen({ onSignIn, onSignInWithOAuth, onShowSignUp, onResetPassword }) {
  const [view, setView] = React.useState<LoginView>('landing');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);
  const [oauthBusy, setOauthBusy] = React.useState(false);
  const [oauthError, setOauthError] = React.useState('');
  const [forgotEmail, setForgotEmail] = React.useState('');
  const [forgotBusy, setForgotBusy] = React.useState(false);
  const [forgotError, setForgotError] = React.useState('');

  async function handleGoogle() {
    setOauthError(''); setOauthBusy(true);
    const err = await onSignInWithOAuth('google');
    if (err) { setOauthError('Google sign-in failed. Please try again.'); setOauthBusy(false); }
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault(); setError(''); setNotFound(false); setBusy(true);
    const err = await onSignIn(email.trim(), password);
    setBusy(false);
    if (err) {
      if (err.message?.includes('Invalid login credentials')) {
        setError('No account found with these details.'); setNotFound(true);
      } else {
        setError(err.message || 'Sign in failed. Please try again.');
      }
    }
  }

  async function handleForgot(e: React.FormEvent) {
    e.preventDefault(); setForgotError('');
    if (!forgotEmail.trim()) { setForgotError('Enter your email address.'); return; }
    setForgotBusy(true);
    const err = await onResetPassword(forgotEmail.trim());
    setForgotBusy(false);
    if (err) { setForgotError(err.message || 'Could not send reset email.'); }
    else { setView('forgot-sent'); }
  }

  return (
    <AuthLayout>
      <MobileHeader />

      {/* ── Landing ── */}
      {view === 'landing' && (
        <div key="landing" className="ack-enter">
          <div style={{ marginBottom: 32 }}>
            <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>
              Welcome back
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: T.muted, letterSpacing: '0.01em' }}>
              Sign in to your member account
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {oauthError && <p className="ack-error">{oauthError}</p>}

            <button className="ack-btn-secondary" onClick={handleGoogle} disabled={oauthBusy}>
              {oauthBusy ? <Spinner /> : <GoogleIcon />}
              Continue with Google
            </button>

            <Divider />

            <button className="ack-btn-primary" onClick={() => setView('email')}>
              Continue with email
            </button>
          </div>

          <div className="ack-rule" />

          <p style={{ marginTop: 20, fontSize: 13, color: T.muted, textAlign: 'center' }}>
            No account?{' '}
            <button className="ack-link" onClick={onShowSignUp}>Create one</button>
          </p>
        </div>
      )}

      {/* ── Email sign-in ── */}
      {view === 'email' && (
        <div key="email" className="ack-enter">
          <button className="ack-back" onClick={() => { setView('landing'); setError(''); setNotFound(false); }}>
            <ChevronLeft /> Back
          </button>
          <div style={{ marginBottom: 28 }}>
            <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Sign in</h2>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>Enter your credentials to continue</p>
          </div>

          <form onSubmit={handleEmailSignIn} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <FieldRow label="Email address">
              <input className="ack-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FieldRow>

            <FieldRow label="Password">
              <div style={{ position: 'relative' }}>
                <input className="ack-input" type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} required autoComplete="current-password"
                  placeholder="••••••••" style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44, background: 'none', border: 'none', cursor: 'pointer', color: T.muted, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'color 140ms' }}
                  onMouseEnter={e => (e.currentTarget.style.color = T.snow)}
                  onMouseLeave={e => (e.currentTarget.style.color = T.muted)}
                >
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </FieldRow>

            {error && <p className="ack-error" style={{ marginTop: -4 }}>{error}</p>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 4 }}>
              <button className="ack-btn-primary" type="submit" disabled={busy}>
                {busy ? <><Spinner /> Signing in…</> : 'Sign in'}
              </button>
              {notFound && (
                <button className="ack-btn-secondary" type="button" onClick={onShowSignUp}>
                  Create an account instead
                </button>
              )}
            </div>

            <div style={{ textAlign: 'center', paddingTop: 4 }}>
              <button className="ack-link-muted" type="button"
                onClick={() => { setForgotEmail(email); setForgotError(''); setView('forgot'); }}>
                Forgot your password?
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Forgot ── */}
      {view === 'forgot' && (
        <div key="forgot" className="ack-enter">
          <button className="ack-back" onClick={() => { setView('email'); setForgotError(''); }}>
            <ChevronLeft /> Back
          </button>
          <div style={{ marginBottom: 28 }}>
            <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Reset password</h2>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>We'll send a reset link to your inbox</p>
          </div>
          <form onSubmit={handleForgot} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <FieldRow label="Email address">
              <input className="ack-input" type="email" value={forgotEmail} onChange={e => setForgotEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FieldRow>
            {forgotError && <p className="ack-error" style={{ marginTop: -4 }}>{forgotError}</p>}
            <button className="ack-btn-primary" type="submit" disabled={forgotBusy}>
              {forgotBusy ? <><Spinner /> Sending…</> : 'Send reset link'}
            </button>
          </form>
        </div>
      )}

      {/* ── Forgot sent ── */}
      {view === 'forgot-sent' && (
        <div key="forgot-sent" className="ack-enter">
          <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.22)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Check your inbox</h2>
          <p style={{ margin: '0 0 24px', fontSize: 13, color: T.muted, lineHeight: 1.65 }}>
            Reset link sent to <span style={{ color: T.snow, fontWeight: 500 }}>{forgotEmail}</span>.
            Check your email and follow the instructions.
          </p>
          <button className="ack-btn-secondary" onClick={() => { setView('email'); setForgotEmail(''); }}>
            Back to sign in
          </button>
        </div>
      )}
    </AuthLayout>
  );
}

// ─── Reset Password ───────────────────────────────────────────────────────────
export function ResetPasswordScreen({ onUpdatePassword, onDone }) {
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const err = await onUpdatePassword(password);
    setBusy(false);
    if (err) { setError(err.message || 'Could not update password.'); } else { setDone(true); }
  }

  if (done) return (
    <AuthLayout>
      <MobileHeader />
      <div className="ack-enter">
        <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.22)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, color: T.snow, fontFamily: 'Poppins, sans-serif' }}>Password updated</h2>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: T.muted }}>You can now sign in with your new password.</p>
        <button className="ack-btn-primary" onClick={onDone}>Continue to Sign In</button>
      </div>
    </AuthLayout>
  );

  return (
    <AuthLayout>
      <MobileHeader />
      <div className="ack-enter">
        <div style={{ marginBottom: 28 }}>
          <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
          <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>New password</h2>
          <p style={{ margin: 0, fontSize: 13, color: T.muted }}>Choose a strong password for your account</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <FieldRow label="New password">
            <div style={{ position: 'relative' }}>
              <input className="ack-input" type={showPw ? 'text' : 'password'} value={password}
                onChange={e => setPassword(e.target.value)} required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters" style={{ paddingRight: 44 }}
              />
              <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44, background: 'none', border: 'none', cursor: 'pointer', color: T.muted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </FieldRow>
          <FieldRow label="Confirm password">
            <input className="ack-input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
              required autoComplete="new-password" placeholder="Re-enter password"
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </FieldRow>
          {error && <p className="ack-error" style={{ marginTop: -4 }}>{error}</p>}
          <button className="ack-btn-primary" type="submit" disabled={busy}>
            {busy ? <><Spinner /> Updating…</> : 'Update password'}
          </button>
        </form>
      </div>
    </AuthLayout>
  );
}

// ─── No Profile ───────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <AuthLayout>
      <MobileHeader />
      <div className="ack-enter">
        <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.22)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: T.snow, fontFamily: 'Poppins, sans-serif' }}>Account not activated</h2>
        <p style={{ margin: '0 0 4px', fontSize: 13, color: T.muted, lineHeight: 1.6 }}>
          <span style={{ color: T.snow }}>{email}</span> is not linked to a member profile yet.
        </p>
        <p style={{ margin: '0 0 28px', fontSize: 13, color: T.subtle }}>Contact your coach to activate your account.</p>
        <button className="ack-btn-secondary" onClick={onSignOut}>Sign out</button>
      </div>
    </AuthLayout>
  );
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────
export function SignUpScreen({ onSignUp, onSignInWithOAuth, onBackToLogin }) {
  const [view, setView] = React.useState<'landing' | 'email'>('landing');
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirm, setConfirm] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [oauthBusy, setOauthBusy] = React.useState(false);
  const [oauthError, setOauthError] = React.useState('');

  async function handleGoogle() {
    setOauthError(''); setOauthBusy(true);
    const err = await onSignInWithOAuth('google');
    if (err) { setOauthError('Google sign-in failed. Please try again.'); setOauthBusy(false); }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!name.trim()) { setError('Full name is required.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const err = await onSignUp(email.trim(), password, name.trim());
    setBusy(false);
    if (err) {
      setError(err.message?.includes('already registered') || err.message?.includes('already been registered')
        ? 'This email is already registered. Sign in instead.'
        : (err.message || 'Could not create account.'));
    } else { setSuccess(true); }
  }

  if (success) return (
    <AuthLayout>
      <MobileHeader />
      <div className="ack-enter">
        <div style={{ width: 44, height: 44, borderRadius: 6, background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.22)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        </div>
        <h2 style={{ margin: '0 0 6px', fontSize: 22, fontWeight: 700, color: T.snow, fontFamily: 'Poppins, sans-serif' }}>Account created</h2>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: T.muted }}>Your account has been created. You can now sign in.</p>
        <button className="ack-btn-primary" onClick={onBackToLogin}>Go to Sign In</button>
      </div>
    </AuthLayout>
  );

  return (
    <AuthLayout>
      <MobileHeader />

      {view === 'landing' && (
        <div key="landing" className="ack-enter">
          <div style={{ marginBottom: 32 }}>
            <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 26, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Create account</h2>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>Join Ananda College Karate</p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {oauthError && <p className="ack-error">{oauthError}</p>}
            <button className="ack-btn-secondary" onClick={handleGoogle} disabled={oauthBusy}>
              {oauthBusy ? <Spinner /> : <GoogleIcon />}
              Continue with Google
            </button>
            <Divider />
            <button className="ack-btn-primary" onClick={() => setView('email')}>Continue with email</button>
          </div>

          <div className="ack-rule" />
          <p style={{ marginTop: 20, fontSize: 13, color: T.muted, textAlign: 'center' }}>
            Already have an account?{' '}
            <button className="ack-link" onClick={onBackToLogin}>Sign in</button>
          </p>
        </div>
      )}

      {view === 'email' && (
        <div key="email" className="ack-enter">
          <button className="ack-back" onClick={() => { setView('landing'); setError(''); }}>
            <ChevronLeft /> Back
          </button>
          <div style={{ marginBottom: 28 }}>
            <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, marginBottom: 14 }} />
            <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 700, color: T.snow, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Your details</h2>
            <p style={{ margin: 0, fontSize: 13, color: T.muted }}>Fill in your information below</p>
          </div>
          <form onSubmit={handleSignUp} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <FieldRow label="Full name">
              <input className="ack-input" type="text" value={name} onChange={e => setName(e.target.value)}
                required placeholder="Your full name" autoComplete="name" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FieldRow>
            <FieldRow label="Email address">
              <input className="ack-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" required placeholder="you@example.com"
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FieldRow>
            <FieldRow label="Password">
              <div style={{ position: 'relative' }}>
                <input className="ack-input" type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)} required autoComplete="new-password"
                  placeholder="At least 6 characters" style={{ paddingRight: 44 }}
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: 44, background: 'none', border: 'none', cursor: 'pointer', color: T.muted, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </FieldRow>
            <FieldRow label="Confirm password">
              <input className="ack-input" type="password" value={confirm} onChange={e => setConfirm(e.target.value)}
                required autoComplete="new-password" placeholder="Re-enter password"
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FieldRow>
            {error && <p className="ack-error" style={{ marginTop: -4 }}>{error}</p>}
            <button className="ack-btn-primary" type="submit" disabled={busy}>
              {busy ? <><Spinner /> Creating account…</> : 'Create account'}
            </button>
          </form>
        </div>
      )}
    </AuthLayout>
  );
}
