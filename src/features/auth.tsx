import React from 'react';
import { Eye, EyeOff } from '../icons';

// ─── Brand tokens extracted from the logo ────────────────────────────────────
// Crimson:  silhouette + brushstroke
// Gold:     arc sweep
// Ground:   near-black dojo floor
const C = {
  ground:   '#0C0C0D',
  surface:  '#141416',
  crimson:  '#B01C1C',
  crimsonL: '#C82020',
  gold:     '#D4AF37',
  goldL:    '#E8C94A',
  text:     '#F2EDE4',
  muted:    'rgba(242,237,228,0.45)',
  subtle:   'rgba(242,237,228,0.22)',
  border:   'rgba(242,237,228,0.12)',
  borderHi: 'rgba(242,237,228,0.28)',
};

// ─── Browser-surface theming ─────────────────────────────────────────────────
const AUTH_CSS = `
  .ack-auth * { box-sizing: border-box; }
  .ack-auth input {
    caret-color: ${C.gold};
    color-scheme: dark;
  }
  .ack-auth input::selection {
    background: rgba(176,28,28,0.5);
    color: #fff;
  }
  .ack-auth input:-webkit-autofill,
  .ack-auth input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${C.text};
    -webkit-box-shadow: 0 0 0 1000px ${C.surface} inset;
    caret-color: ${C.gold};
    transition: background-color 5000s;
  }
  /* Gold bottom-border inputs */
  .ack-field {
    background: transparent;
    border: none;
    border-bottom: 1.5px solid ${C.border};
    border-radius: 0;
    padding: 10px 0 10px 0;
    font-size: 15px;
    color: ${C.text};
    width: 100%;
    outline: none;
    transition: border-color 160ms ease;
    font-family: 'Inter', sans-serif;
    letter-spacing: 0.01em;
  }
  .ack-field::placeholder { color: ${C.muted}; }
  .ack-field:focus { border-bottom-color: ${C.gold}; }

  /* Gold accent bar on the left of the page — decorative structural line */
  .ack-gold-line {
    position: fixed;
    left: 0; top: 0; bottom: 0;
    width: 3px;
    background: linear-gradient(180deg, transparent 0%, ${C.gold} 30%, ${C.crimson} 70%, transparent 100%);
    pointer-events: none;
  }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .ack-fadein { animation: fadeUp 0.4s cubic-bezier(0.22,1,0.36,1) both; }
  .ack-fadein-2 { animation: fadeUp 0.4s 0.07s cubic-bezier(0.22,1,0.36,1) both; }
  .ack-fadein-3 { animation: fadeUp 0.4s 0.14s cubic-bezier(0.22,1,0.36,1) both; }
`;

// ─── Shared primitives ────────────────────────────────────────────────────────

// Crimson CTA button — sharp 4px radius, full width
function RedButton({ children, onClick, type = 'button', disabled = false }: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  const [pressed, setPressed] = React.useState(false);
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        width: '100%',
        height: 50,
        background: disabled ? 'rgba(176,28,28,0.35)' : (pressed ? C.crimson : C.crimsonL),
        color: '#fff',
        border: 'none',
        borderRadius: 4,
        fontSize: 14,
        fontWeight: 600,
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transform: pressed ? 'scale(0.983)' : 'scale(1)',
        transition: 'transform 100ms ease, background 120ms ease',
        fontFamily: 'Inter, sans-serif',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
      }}
    >
      {children}
    </button>
  );
}

// Ghost outline button (secondary actions)
function GhostButton({ children, onClick, type = 'button', disabled = false }: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  const [pressed, setPressed] = React.useState(false);
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={() => setPressed(true)}
      onMouseUp={() => setPressed(false)}
      onMouseLeave={() => setPressed(false)}
      onTouchStart={() => setPressed(true)}
      onTouchEnd={() => setPressed(false)}
      style={{
        width: '100%',
        height: 50,
        background: 'transparent',
        color: disabled ? C.subtle : C.text,
        border: `1.5px solid ${pressed ? C.borderHi : C.border}`,
        borderRadius: 4,
        fontSize: 14,
        fontWeight: 500,
        letterSpacing: '0.03em',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transform: pressed ? 'scale(0.983)' : 'scale(1)',
        transition: 'transform 100ms ease, border-color 120ms ease',
        fontFamily: 'Inter, sans-serif',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      {children}
    </button>
  );
}

// Field wrapper with floating-style label above
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <label style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em', color: C.muted, textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}>
        {label}
      </label>
      {children}
    </div>
  );
}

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

// Thin horizontal divider with center label
function Divider({ label = 'or' }: { label?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '4px 0' }}>
      <div style={{ flex: 1, height: 1, background: C.border }} />
      <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.14em', color: C.subtle, textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}>{label}</span>
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

// Back link
function BackLink({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        background: 'none', border: 'none', padding: '0 0 20px 0',
        display: 'flex', alignItems: 'center', gap: 6,
        color: C.muted, fontSize: 12, fontWeight: 500,
        letterSpacing: '0.04em', cursor: 'pointer',
        fontFamily: 'Inter, sans-serif',
        transition: 'color 150ms',
      }}
      onMouseEnter={e => (e.currentTarget.style.color = C.text)}
      onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      Back
    </button>
  );
}

// ─── Wordmark ─────────────────────────────────────────────────────────────────
function Wordmark() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>
      <span style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.22em', color: C.muted, textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}>
        ANANDA COLLEGE
      </span>
      <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.16em', color: C.text, textTransform: 'uppercase', fontFamily: 'Poppins, Inter, sans-serif', lineHeight: 1 }}>
        KARATE
      </span>
    </div>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────
function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="ack-auth"
      style={{
        minHeight: '100dvh',
        background: C.ground,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 24px',
        position: 'relative',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <style>{AUTH_CSS}</style>
      {/* Gold-to-crimson accent line on the left edge */}
      <div className="ack-gold-line" />
      <div style={{ width: '100%', maxWidth: 360 }}>
        {children}
      </div>
    </div>
  );
}

// ─── Splash Screen ────────────────────────────────────────────────────────────

export function SplashScreen() {
  return (
    <AuthShell>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24 }}>
        <img src="/logos/karate.png" alt="Ananda College Karate" style={{ width: 110, height: 'auto', filter: 'brightness(0) invert(1) sepia(1) saturate(2) hue-rotate(330deg)' }} draggable={false} />
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 10, letterSpacing: '0.22em', color: C.muted, textTransform: 'uppercase' }}>Ananda College</span>
          <span style={{ fontSize: 20, fontWeight: 800, letterSpacing: '0.18em', color: C.text, textTransform: 'uppercase' }}>Karate</span>
        </div>
        {/* Loading bar */}
        <div style={{ width: 48, height: 2, background: C.border, borderRadius: 1, overflow: 'hidden', marginTop: 8 }}>
          <div style={{ height: '100%', background: C.gold, borderRadius: 1, animation: 'splashBar 1.4s ease-in-out infinite' }} />
        </div>
        <style>{`@keyframes splashBar{0%{width:0%}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
      </div>
    </AuthShell>
  );
}

// ─── Login Screen ─────────────────────────────────────────────────────────────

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

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault(); setForgotError('');
    if (!forgotEmail.trim()) { setForgotError('Enter your email address.'); return; }
    setForgotBusy(true);
    const err = await onResetPassword(forgotEmail.trim());
    setForgotBusy(false);
    if (err) { setForgotError(err.message || 'Could not send reset email.'); }
    else { setView('forgot-sent'); }
  }

  return (
    <AuthShell>
      {/* ── Header: logo + wordmark ── */}
      <div
        key={view}
        className="ack-fadein"
        style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 48 }}
      >
        <img
          src="/logos/karate.png"
          alt="Ananda College Karate"
          style={{ width: 48, height: 48, objectFit: 'contain' }}
          draggable={false}
        />
        <Wordmark />
      </div>

      {/* ── Landing view ── */}
      {view === 'landing' && (
        <div key="landing" className="ack-fadein-2" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Page heading */}
          <div style={{ marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', lineHeight: 1.15, fontFamily: 'Poppins, sans-serif' }}>
              Welcome back
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: C.muted, letterSpacing: '0.01em' }}>
              Sign in to your member account
            </p>
          </div>

          {oauthError && (
            <p style={{ margin: 0, fontSize: 12, color: '#F87171', letterSpacing: '0.01em' }}>{oauthError}</p>
          )}

          <GhostButton onClick={handleGoogle} disabled={oauthBusy}>
            {oauthBusy
              ? <span style={{ width: 16, height: 16, border: `2px solid ${C.border}`, borderTopColor: C.text, borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
              : <GoogleIcon />}
            Continue with Google
          </GhostButton>

          <Divider />

          <RedButton onClick={() => setView('email')}>
            Continue with email
          </RedButton>

          <p style={{ margin: 0, fontSize: 12, color: C.subtle, textAlign: 'center', letterSpacing: '0.01em' }}>
            No account?{' '}
            <button
              type="button"
              onClick={onShowSignUp}
              style={{ background: 'none', border: 'none', padding: 0, color: C.gold, fontSize: 12, fontWeight: 600, cursor: 'pointer', letterSpacing: '0.01em', textDecoration: 'underline', textUnderlineOffset: 3, fontFamily: 'Inter, sans-serif' }}
            >
              Create one
            </button>
          </p>
        </div>
      )}

      {/* ── Email sign-in ── */}
      {view === 'email' && (
        <div key="email" className="ack-fadein-2">
          <BackLink onClick={() => { setView('landing'); setError(''); setNotFound(false); }} />
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', lineHeight: 1.2, fontFamily: 'Poppins, sans-serif' }}>Sign in</h1>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>Enter your credentials</p>
          </div>

          <form onSubmit={handleEmailSignIn} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Field label="Email address">
              <input
                className="ack-field"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoCapitalize="none"
                autoComplete="email"
                required
                placeholder="you@example.com"
                autoFocus
              />
            </Field>

            <Field label="Password">
              <div style={{ position: 'relative' }}>
                <input
                  className="ack-field"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder="••••••••"
                  style={{ paddingRight: 32 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: C.muted, display: 'flex', alignItems: 'center' }}
                >
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </Field>

            {error && <p style={{ margin: '-8px 0 0', fontSize: 12, color: '#F87171' }}>{error}</p>}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
              <RedButton type="submit" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </RedButton>
              {notFound && (
                <GhostButton onClick={onShowSignUp}>Create an account instead</GhostButton>
              )}
            </div>

            <div style={{ textAlign: 'center' }}>
              <button
                type="button"
                onClick={() => { setForgotEmail(email); setView('forgot'); }}
                style={{ background: 'none', border: 'none', padding: 0, color: C.muted, fontSize: 12, cursor: 'pointer', letterSpacing: '0.01em', textDecoration: 'underline', textUnderlineOffset: 3, fontFamily: 'Inter, sans-serif', transition: 'color 150ms' }}
                onMouseEnter={e => (e.currentTarget.style.color = C.text)}
                onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
              >
                Forgot your password?
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Forgot password ── */}
      {view === 'forgot' && (
        <div key="forgot" className="ack-fadein-2">
          <BackLink onClick={() => { setView('email'); setForgotError(''); }} />
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Reset password</h1>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>We'll send a reset link to your inbox</p>
          </div>
          <form onSubmit={handleForgotPassword} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Field label="Email address">
              <input
                className="ack-field"
                type="email"
                value={forgotEmail}
                onChange={e => setForgotEmail(e.target.value)}
                autoCapitalize="none"
                autoComplete="email"
                required
                placeholder="you@example.com"
                autoFocus
              />
            </Field>
            {forgotError && <p style={{ margin: '-8px 0 0', fontSize: 12, color: '#F87171' }}>{forgotError}</p>}
            <RedButton type="submit" disabled={forgotBusy}>
              {forgotBusy ? 'Sending…' : 'Send reset link'}
            </RedButton>
          </form>
        </div>
      )}

      {/* ── Forgot sent ── */}
      {view === 'forgot-sent' && (
        <div key="forgot-sent" className="ack-fadein-2" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Gold checkmark */}
          <div style={{ width: 44, height: 44, borderRadius: 4, background: 'rgba(212,175,55,0.1)', border: `1px solid rgba(212,175,55,0.25)`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Check your inbox</h2>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: C.muted, lineHeight: 1.6 }}>
              Reset link sent to <span style={{ color: C.text, fontWeight: 500 }}>{forgotEmail}</span>
            </p>
          </div>
          <GhostButton onClick={() => { setView('email'); setForgotEmail(''); }}>
            Back to sign in
          </GhostButton>
        </div>
      )}

      {/* ── Bottom rule ── */}
      <div style={{ position: 'absolute', bottom: 0, left: 24, right: 24, height: 1, background: `linear-gradient(90deg, transparent, ${C.border}, transparent)` }} />

      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </AuthShell>
  );
}

// ─── Reset Password Screen ────────────────────────────────────────────────────

export function ResetPasswordScreen({ onUpdatePassword, onDone }) {
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const err = await onUpdatePassword(password);
    setBusy(false);
    if (err) { setError(err.message || 'Could not update password.'); }
    else { setSuccess(true); }
  }

  if (success) {
    return (
      <AuthShell>
        <div className="ack-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 4, background: 'rgba(212,175,55,0.1)', border: `1px solid rgba(212,175,55,0.25)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Password updated</h2>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>Your new password is set. Sign in to continue.</p>
          </div>
          <RedButton onClick={onDone}>Continue to Sign In</RedButton>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div className="ack-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div>
          <img src="/logos/karate.png" alt="" style={{ width: 36, height: 36, objectFit: 'contain', marginBottom: 20 }} draggable={false} />
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>New password</h1>
          <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>Choose a new password for your account</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <Field label="New password">
            <div style={{ position: 'relative' }}>
              <input
                className="ack-field"
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters"
                style={{ paddingRight: 32 }}
              />
              <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                aria-label={showPw ? 'Hide' : 'Show'}
                style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: C.muted, display: 'flex', alignItems: 'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </Field>
          <Field label="Confirm password">
            <input className="ack-field" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password" placeholder="Re-enter password" />
          </Field>
          {error && <p style={{ margin: '-8px 0 0', fontSize: 12, color: '#F87171' }}>{error}</p>}
          <RedButton type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</RedButton>
        </form>
      </div>
    </AuthShell>
  );
}

// ─── No Profile Screen ────────────────────────────────────────────────────────

export function NoProfileScreen({ email, onSignOut }) {
  return (
    <AuthShell>
      <div className="ack-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ width: 44, height: 44, borderRadius: 4, background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.2)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Account not set up</h2>
          <p style={{ margin: '6px 0 4px', fontSize: 13, color: C.muted, lineHeight: 1.6 }}>
            <span style={{ color: C.text }}>{email}</span> is not linked to a member profile.
          </p>
          <p style={{ margin: 0, fontSize: 13, color: C.subtle }}>Contact your coach to have your account activated.</p>
        </div>
        <div style={{ marginTop: 8 }}>
          <GhostButton onClick={onSignOut}>Sign out</GhostButton>
        </div>
      </div>
    </AuthShell>
  );
}

// ─── Sign-Up Screen ───────────────────────────────────────────────────────────

export function SignUpScreen({ onSignUp, onSignInWithOAuth, onBackToLogin }) {
  const [view, setView] = React.useState<'landing' | 'email'>('landing');
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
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

  async function handleEmailSignUp(e: React.FormEvent) {
    e.preventDefault(); setError('');
    if (!name.trim()) { setError('Full name is required.'); return; }
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const err = await onSignUp(email.trim(), password, name.trim());
    setBusy(false);
    if (err) {
      if (err.message?.includes('already registered') || err.message?.includes('already been registered')) {
        setError('This email is already registered. Sign in instead.');
      } else {
        setError(err.message || 'Could not create account. Please try again.');
      }
    } else { setSuccess(true); }
  }

  if (success) {
    return (
      <AuthShell>
        <div className="ack-fadein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ width: 44, height: 44, borderRadius: 4, background: 'rgba(212,175,55,0.1)', border: `1px solid rgba(212,175,55,0.25)`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Account created</h2>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>Your account has been created successfully.</p>
          </div>
          <RedButton onClick={onBackToLogin}>Go to Sign In</RedButton>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div
        key={view}
        className="ack-fadein"
        style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 48 }}
      >
        <img src="/logos/karate.png" alt="Ananda College Karate" style={{ width: 48, height: 48, objectFit: 'contain' }} draggable={false} />
        <Wordmark />
      </div>

      {view === 'landing' && (
        <div className="ack-fadein-2" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: 28, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', lineHeight: 1.15, fontFamily: 'Poppins, sans-serif' }}>Create account</h1>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: C.muted }}>Join Ananda College Karate</p>
          </div>
          {oauthError && <p style={{ margin: 0, fontSize: 12, color: '#F87171' }}>{oauthError}</p>}
          <GhostButton onClick={handleGoogle} disabled={oauthBusy}>
            {oauthBusy
              ? <span style={{ width: 16, height: 16, border: `2px solid ${C.border}`, borderTopColor: C.text, borderRadius: '50%', animation: 'spin 0.7s linear infinite', display: 'inline-block' }} />
              : <GoogleIcon />}
            Continue with Google
          </GhostButton>
          <Divider />
          <RedButton onClick={() => setView('email')}>Continue with email</RedButton>
          <p style={{ margin: 0, fontSize: 12, color: C.subtle, textAlign: 'center' }}>
            Already have an account?{' '}
            <button type="button" onClick={onBackToLogin}
              style={{ background: 'none', border: 'none', padding: 0, color: C.gold, fontSize: 12, fontWeight: 600, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3, fontFamily: 'Inter, sans-serif' }}>
              Sign in
            </button>
          </p>
        </div>
      )}

      {view === 'email' && (
        <div className="ack-fadein-2">
          <BackLink onClick={() => { setView('landing'); setError(''); }} />
          <div style={{ marginBottom: 28 }}>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', fontFamily: 'Poppins, sans-serif' }}>Your details</h1>
            <p style={{ margin: '5px 0 0', fontSize: 13, color: C.muted }}>Fill in your information below</p>
          </div>
          <form onSubmit={handleEmailSignUp} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <Field label="Full name">
              <input className="ack-field" type="text" value={name} onChange={e => setName(e.target.value)} required placeholder="Your full name" autoComplete="name" autoFocus />
            </Field>
            <Field label="Email address">
              <input className="ack-field" type="email" value={email} onChange={e => setEmail(e.target.value)} autoCapitalize="none" autoComplete="email" required placeholder="you@example.com" />
            </Field>
            <Field label="Password">
              <div style={{ position: 'relative' }}>
                <input className="ack-field" type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required autoComplete="new-password" placeholder="At least 6 characters" style={{ paddingRight: 32 }} />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: C.muted, display: 'flex', alignItems: 'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </Field>
            <Field label="Confirm password">
              <input className="ack-field" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required autoComplete="new-password" placeholder="Re-enter password" />
            </Field>
            {error && <p style={{ margin: '-8px 0 0', fontSize: 12, color: '#F87171' }}>{error}</p>}
            <div style={{ marginTop: 4 }}>
              <RedButton type="submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</RedButton>
            </div>
          </form>
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </AuthShell>
  );
}
