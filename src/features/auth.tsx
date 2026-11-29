import React from 'react';
import { Eye, EyeOff } from '../icons';

const BG = 'linear-gradient(165deg,#0B1F3A 0%,#0B2A5B 55%,#10294F 100%)';

// ---------------------------------------------------------------------------
// Browser-surface theming — autofill, caret, selection
// Applied once at the top level of every auth screen.
// ---------------------------------------------------------------------------
const AUTH_CSS = `
  .auth-screen input {
    caret-color: rgba(255,255,255,0.8);
    color-scheme: dark;
  }
  .auth-screen input::selection {
    background: rgba(31,94,255,0.45);
    color: #fff;
  }
  /* Override browser autofill yellow/white background */
  .auth-screen input:-webkit-autofill,
  .auth-screen input:-webkit-autofill:hover,
  .auth-screen input:-webkit-autofill:focus {
    -webkit-text-fill-color: rgba(255,255,255,0.9);
    -webkit-box-shadow: 0 0 0 1000px rgba(31,94,255,0.12) inset;
    transition: background-color 5000s ease-in-out 0s;
    caret-color: rgba(255,255,255,0.8);
  }
`;

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

const inputCls =
  'w-full h-[52px] rounded-full px-5 text-[15px] bg-white/[0.08] border border-white/[0.14] text-white/90 ' +
  'placeholder-white/30 focus:outline-none focus:border-white/35 focus:bg-white/[0.12] ' +
  'focus:ring-2 focus:ring-white/[0.08] transition-all duration-150';

function PillButton({
  children, onClick, type = 'button', disabled = false, variant = 'primary',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  variant?: 'white' | 'muted' | 'primary' | 'danger';
}) {
  const styles: Record<string, React.CSSProperties> = {
    white:   { background: '#fff', color: '#111' },
    muted:   { background: 'rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.75)', border: '1px solid rgba(255,255,255,0.13)' },
    primary: { background: '#1F5EFF', color: '#fff' },
    danger:  { background: 'rgba(255,59,48,0.15)', color: 'rgba(255,100,90,1)', border: '1px solid rgba(255,59,48,0.25)' },
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className="w-full flex items-center justify-center gap-2.5 h-[52px] rounded-full text-[15px] font-semibold disabled:opacity-40"
      style={{
        ...styles[variant],
        transition: 'transform 120ms cubic-bezier(0.23, 1, 0.32, 1), opacity 150ms ease',
      }}
      onMouseDown={e => (e.currentTarget.style.transform = 'scale(0.97)')}
      onMouseUp={e => (e.currentTarget.style.transform = '')}
      onMouseLeave={e => (e.currentTarget.style.transform = '')}
      onTouchStart={e => (e.currentTarget.style.transform = 'scale(0.97)')}
      onTouchEnd={e => (e.currentTarget.style.transform = '')}
    >
      {children}
    </button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 text-white/60 hover:text-white/90 text-sm mb-7 transition-colors duration-150"
      style={{ marginLeft: '-4px' }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 18l-6-6 6-6"/>
      </svg>
      Back
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Splash Screen
// ---------------------------------------------------------------------------

export function SplashScreen() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center auth-screen" style={{ background: BG }}>
      <style>{AUTH_CSS}</style>
      <img src="/logos/karate.png" alt="Ananda College Karate" style={{ width: 80, height: 'auto' }} draggable={false} className="mb-7" />
      <h1
        className="text-white font-extrabold text-2xl tracking-[0.14em] mb-1.5"
        style={{ fontFamily: 'Poppins, sans-serif' }}
      >
        ANANDA COLLEGE
      </h1>
      <p className="text-white/55 text-xs tracking-[0.28em] mb-16">
        STRENGTH <span style={{ color: '#FF3B30' }}>•</span> DISCIPLINE <span style={{ color: '#FF3B30' }}>•</span> EXCELLENCE
      </p>
      <div className="w-44 h-[2px] rounded-full overflow-hidden bg-white/[0.1]">
        <div className="h-full rounded-full bg-white/40" style={{ animation: 'splashBar 1.6s ease-in-out infinite' }} />
      </div>
      <style>{`@keyframes splashBar{0%{width:0%}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Login Screen
// ---------------------------------------------------------------------------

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
    setOauthError('');
    setOauthBusy(true);
    const err = await onSignInWithOAuth('google');
    if (err) { setOauthError('Could not sign in with Google. Please try again.'); setOauthBusy(false); }
  }

  async function handleEmailSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setNotFound(false); setBusy(true);
    const err = await onSignIn(email.trim(), password);
    setBusy(false);
    if (err) {
      if (err.message?.includes('Invalid login credentials')) {
        setError('No account found with these details.');
        setNotFound(true);
      } else {
        setError(err.message || 'Sign in failed. Please try again.');
      }
    }
  }

  async function handleForgotPassword(e: React.FormEvent) {
    e.preventDefault();
    setForgotError('');
    if (!forgotEmail.trim()) { setForgotError('Please enter your email address.'); return; }
    setForgotBusy(true);
    const err = await onResetPassword(forgotEmail.trim());
    setForgotBusy(false);
    if (err) {
      setForgotError(err.message || 'Could not send reset email. Please try again.');
    } else {
      setView('forgot-sent');
    }
  }

  function goToForgot() {
    setForgotEmail(email); setForgotError(''); setView('forgot');
  }

  const heading: Record<LoginView, string> = {
    landing:       'Welcome back',
    email:         'Sign in',
    forgot:        'Reset password',
    'forgot-sent': 'Check your email',
  };

  const subtext: Record<LoginView, string> = {
    landing:       'Ananda College Karate',
    email:         'Enter your email and password',
    forgot:        "We'll send a reset link to your inbox",
    'forgot-sent': '',
  };

  return (
    <div className="min-h-dvh flex flex-col auth-screen" style={{ background: BG }}>
      <style>{AUTH_CSS}</style>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[340px] flex flex-col items-center">

          {/* Identity — logo + wordmark */}
          <img
            src="/logos/karate.png"
            alt="Ananda College Karate"
            style={{ width: view === 'landing' ? 68 : 52, height: 'auto', transition: 'width 300ms ease' }}
            draggable={false}
            className="mb-5"
          />

          <h1
            className="text-white font-bold text-[28px] text-center leading-tight mb-1.5"
            style={{ fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.02em' }}
          >
            {heading[view]}
          </h1>

          {subtext[view] && (
            <p className="text-white/55 text-[13px] text-center mb-9" style={{ letterSpacing: '0.01em' }}>
              {subtext[view]}
            </p>
          )}

          {/* ── Landing ── */}
          {view === 'landing' && (
            <div className="w-full flex flex-col gap-3">
              {oauthError && (
                <p className="text-xs text-red-300/90 text-center" style={{ marginBottom: '-4px' }}>{oauthError}</p>
              )}

              {/* Google */}
              <PillButton variant="white" onClick={handleGoogle} disabled={oauthBusy}>
                {oauthBusy
                  ? <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-800 rounded-full animate-spin"/>
                  : <GoogleIcon />}
                Continue with Google
              </PillButton>

              {/* Divider */}
              <div className="flex items-center gap-3 my-1">
                <div className="flex-1 h-px bg-white/[0.1]" />
                <span className="text-white/30 text-[11px] font-medium tracking-widest">OR</span>
                <div className="flex-1 h-px bg-white/[0.1]" />
              </div>

              {/* Email */}
              <PillButton variant="muted" onClick={() => setView('email')} disabled={oauthBusy}>
                <EmailIcon />
                Continue with email
              </PillButton>
            </div>
          )}

          {/* ── Email sign-in ── */}
          {view === 'email' && (
            <div className="w-full">
              <BackButton onClick={() => { setView('landing'); setError(''); setNotFound(false); }} />
              <form onSubmit={handleEmailSignIn} noValidate className="flex flex-col gap-3">
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoCapitalize="none"
                  autoComplete="email"
                  required
                  placeholder="Email address"
                  autoFocus
                  className={inputCls}
                />
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    autoComplete="current-password"
                    placeholder="Password"
                    className={inputCls + ' pr-12'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(v => !v)}
                    tabIndex={-1}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors duration-150"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>

                {error && (
                  <p className="text-xs text-red-300/90 px-1 leading-snug">{error}</p>
                )}

                <div className="flex flex-col gap-2.5 mt-1">
                  <PillButton type="submit" variant="primary" disabled={busy}>
                    {busy ? 'Signing in…' : 'Sign in'}
                  </PillButton>
                  {notFound && (
                    <PillButton variant="muted" onClick={onShowSignUp}>
                      Create an account instead
                    </PillButton>
                  )}
                </div>

                <button
                  type="button"
                  onClick={goToForgot}
                  className="text-white/50 hover:text-white/75 text-[13px] text-center mt-2 transition-colors duration-150"
                >
                  Forgot your password?
                </button>
              </form>
            </div>
          )}

          {/* ── Forgot password ── */}
          {view === 'forgot' && (
            <div className="w-full">
              <BackButton onClick={() => { setView('email'); setForgotError(''); }} />
              <form onSubmit={handleForgotPassword} noValidate className="flex flex-col gap-3">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={e => setForgotEmail(e.target.value)}
                  autoCapitalize="none"
                  autoComplete="email"
                  required
                  placeholder="Email address"
                  autoFocus
                  className={inputCls}
                />
                {forgotError && (
                  <p className="text-xs text-red-300/90 px-1">{forgotError}</p>
                )}
                <div className="mt-1">
                  <PillButton type="submit" variant="primary" disabled={forgotBusy}>
                    {forgotBusy ? 'Sending…' : 'Send reset link'}
                  </PillButton>
                </div>
              </form>
            </div>
          )}

          {/* ── Forgot sent ── */}
          {view === 'forgot-sent' && (
            <div className="w-full flex flex-col items-center text-center">
              {/* Icon */}
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center mb-5"
                style={{ background: 'rgba(31,94,255,0.14)', border: '1px solid rgba(31,94,255,0.28)' }}
              >
                <EmailIcon />
              </div>
              <p className="text-white/65 text-sm leading-relaxed mb-8 max-w-[260px]">
                We sent a reset link to{' '}
                <span className="text-white/85 font-medium">{forgotEmail}</span>.
                Check your inbox.
              </p>
              <div className="w-full">
                <PillButton variant="muted" onClick={() => { setView('email'); setForgotEmail(''); }}>
                  Back to sign in
                </PillButton>
              </div>
            </div>
          )}

          {/* Footer — sign-up prompt */}
          {(view === 'landing' || view === 'email') && (
            <p className="text-white/40 text-[13px] mt-9 text-center">
              New here?{' '}
              <button
                type="button"
                onClick={onShowSignUp}
                className="text-white/65 hover:text-white/90 underline underline-offset-2 transition-colors duration-150"
              >
                Create an account
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reset Password Screen
// ---------------------------------------------------------------------------

export function ResetPasswordScreen({ onUpdatePassword, onDone }) {
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [error, setError] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [success, setSuccess] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    setBusy(true);
    const err = await onUpdatePassword(password);
    setBusy(false);
    if (err) {
      setError(err.message || 'Could not update password. Please try again.');
    } else {
      setSuccess(true);
    }
  }

  if (success) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 auth-screen" style={{ background: BG }}>
        <style>{AUTH_CSS}</style>
        <div className="w-full max-w-[340px] flex flex-col items-center text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mb-6"
            style={{ background: 'rgba(52,199,89,0.14)', border: '1px solid rgba(52,199,89,0.28)' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(52,199,89,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="text-white font-bold text-[26px] mb-2" style={{ fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.02em' }}>
            Password updated
          </h2>
          <p className="text-white/55 text-sm mb-9 leading-relaxed">
            Your password has been changed. You can now sign in.
          </p>
          <div className="w-full">
            <PillButton variant="primary" onClick={onDone}>Continue to Sign In</PillButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col auth-screen" style={{ background: BG }}>
      <style>{AUTH_CSS}</style>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-14">
        <div className="w-full max-w-[340px] flex flex-col items-center">
          <img src="/logos/karate.png" alt="Ananda College Karate" style={{ width: 52, height: 'auto' }} draggable={false} className="mb-5"/>
          <h1
            className="text-white font-bold text-[26px] text-center leading-tight mb-1.5"
            style={{ fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.02em' }}
          >
            New password
          </h1>
          <p className="text-white/55 text-[13px] text-center mb-9">Choose a new password for your account</p>
          <div className="w-full">
            <form onSubmit={submit} noValidate className="flex flex-col gap-3">
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required autoFocus autoComplete="new-password"
                  placeholder="New password (min. 6 characters)"
                  className={inputCls + ' pr-12'}
                />
                <button
                  type="button"
                  onClick={() => setShowPw(v => !v)}
                  tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                >
                  {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                </button>
              </div>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                required autoComplete="new-password"
                placeholder="Confirm new password"
                className={inputCls}
              />
              {error && <p className="text-xs text-red-300/90 px-1">{error}</p>}
              <div className="mt-1">
                <PillButton type="submit" variant="primary" disabled={busy}>
                  {busy ? 'Updating…' : 'Update password'}
                </PillButton>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// No Profile Screen
// ---------------------------------------------------------------------------

export function NoProfileScreen({ email, onSignOut }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-6 text-center auth-screen" style={{ background: BG }}>
      <style>{AUTH_CSS}</style>
      <div className="w-full max-w-[320px] flex flex-col items-center">
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mb-6"
          style={{ background: 'rgba(255,204,0,0.10)', border: '1px solid rgba(255,204,0,0.22)' }}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(255,204,0,0.85)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 className="text-white font-bold text-[22px] mb-2" style={{ fontFamily: 'Poppins, sans-serif' }}>
          Account not set up
        </h2>
        <p className="text-white/55 text-sm leading-relaxed mb-2">
          Your account <span className="text-white/75 font-medium">{email}</span> is not linked to a member profile yet.
        </p>
        <p className="text-white/40 text-sm leading-relaxed mb-10">
          Please contact your coach to have your account activated.
        </p>
        <div className="w-full">
          <PillButton variant="muted" onClick={onSignOut}>Sign out</PillButton>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sign-Up Screen
// ---------------------------------------------------------------------------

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
    if (err) { setOauthError('Could not sign in with Google. Please try again.'); setOauthBusy(false); }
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
    } else {
      setSuccess(true);
    }
  }

  if (success) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center px-6 auth-screen" style={{ background: BG }}>
        <style>{AUTH_CSS}</style>
        <div className="w-full max-w-[340px] flex flex-col items-center text-center">
          <div
            className="w-14 h-14 rounded-full flex items-center justify-center mb-6"
            style={{ background: 'rgba(52,199,89,0.14)', border: '1px solid rgba(52,199,89,0.28)' }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="rgba(52,199,89,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="text-white font-bold text-[26px] mb-2" style={{ fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.02em' }}>
            Account created
          </h2>
          <p className="text-white/55 text-sm mb-9 leading-relaxed">
            Your account has been created successfully.
          </p>
          <div className="w-full">
            <PillButton variant="primary" onClick={onBackToLogin}>Go to Sign In</PillButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col auth-screen" style={{ background: BG }}>
      <style>{AUTH_CSS}</style>
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[340px] flex flex-col items-center">

          <img
            src="/logos/karate.png"
            alt="Ananda College Karate"
            style={{ width: view === 'landing' ? 68 : 52, height: 'auto', transition: 'width 300ms ease' }}
            draggable={false}
            className="mb-5"
          />

          <h1
            className="text-white font-bold text-[28px] text-center leading-tight mb-1.5"
            style={{ fontFamily: 'Poppins, sans-serif', letterSpacing: '-0.02em' }}
          >
            {view === 'landing' ? 'Create an account' : 'Your details'}
          </h1>
          <p className="text-white/55 text-[13px] text-center mb-9">
            {view === 'landing' ? 'Ananda College Karate' : 'Fill in your information below'}
          </p>

          {view === 'landing' && (
            <div className="w-full flex flex-col gap-3">
              {oauthError && (
                <p className="text-xs text-red-300/90 text-center" style={{ marginBottom: '-4px' }}>{oauthError}</p>
              )}
              <PillButton variant="white" onClick={handleGoogle} disabled={oauthBusy}>
                {oauthBusy
                  ? <span className="w-4 h-4 border-2 border-gray-300 border-t-gray-800 rounded-full animate-spin"/>
                  : <GoogleIcon/>}
                Continue with Google
              </PillButton>

              <div className="flex items-center gap-3 my-1">
                <div className="flex-1 h-px bg-white/[0.1]" />
                <span className="text-white/30 text-[11px] font-medium tracking-widest">OR</span>
                <div className="flex-1 h-px bg-white/[0.1]" />
              </div>

              <PillButton variant="muted" onClick={() => setView('email')} disabled={oauthBusy}>
                <EmailIcon/>
                Continue with email
              </PillButton>
            </div>
          )}

          {view === 'email' && (
            <div className="w-full">
              <BackButton onClick={() => { setView('landing'); setError(''); }}/>
              <form onSubmit={handleEmailSignUp} noValidate className="flex flex-col gap-3">
                <input
                  type="text" value={name} onChange={e => setName(e.target.value)}
                  required placeholder="Full name" autoComplete="name" autoFocus
                  className={inputCls}
                />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  autoCapitalize="none" autoComplete="email" required placeholder="Email address"
                  className={inputCls}
                />
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'} value={password}
                    onChange={e => setPassword(e.target.value)}
                    required autoComplete="new-password" placeholder="Password (min. 6 characters)"
                    className={inputCls + ' pr-12'}
                  />
                  <button
                    type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70 transition-colors"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff size={16}/> : <Eye size={16}/>}
                  </button>
                </div>
                <input
                  type="password" value={confirmPassword}
                  onChange={e => setConfirmPassword(e.target.value)}
                  required autoComplete="new-password" placeholder="Confirm password"
                  className={inputCls}
                />
                {error && <p className="text-xs text-red-300/90 px-1">{error}</p>}
                <div className="mt-1">
                  <PillButton type="submit" variant="primary" disabled={busy}>
                    {busy ? 'Creating account…' : 'Create account'}
                  </PillButton>
                </div>
              </form>
            </div>
          )}

          <p className="text-white/40 text-[13px] mt-9 text-center">
            Already have an account?{' '}
            <button
              type="button" onClick={onBackToLogin}
              className="text-white/65 hover:text-white/90 underline underline-offset-2 transition-colors duration-150"
            >
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
