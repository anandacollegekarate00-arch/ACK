import React from 'react';
import { Eye, EyeOff } from '../icons';

/*
  Soft Sky Blue — Minimal Institutional Elegance
  Design: iOS-inspired, light & calm, Ananda College Karate identity
  Palette: #F0F6FB bg · #FFFFFF card · #397BAA primary · #245477 deep
           #E3F0F8 pale · #C5A467 gold · #263746 text · #718096 muted
*/

// ─── Tokens ────────────────────────────────────────────────────────────────────
const T = {
  bg:       '#F0F6FB',
  card:     '#FFFFFF',
  pale:     '#E3F0F8',
  blue:     '#397BAA',
  deep:     '#245477',
  gold:     '#C5A467',
  text:     '#263746',
  muted:    '#718096',
  border:   '#DFE8EF',
  borderFoc:'#397BAA',
  err:      '#C65353',
  errBg:    'rgba(198,83,83,0.07)',
};

// ─── CSS ───────────────────────────────────────────────────────────────────────
const CSS = `
  .sk *, .sk *::before, .sk *::after {
    box-sizing: border-box; margin: 0; padding: 0;
  }

  /* ── Shell ── */
  .sk {
    min-height: 100dvh;
    background: ${T.bg};
    display: flex; flex-direction: column; align-items: center;
    font-family: -apple-system, 'Inter', system-ui, sans-serif;
    padding: max(env(safe-area-inset-top), 32px) 20px
             max(env(safe-area-inset-bottom), 24px);
  }

  /* ── Inner content — centred column, max width for tablet/desktop ── */
  .sk-inner {
    width: 100%; max-width: 390px;
    display: flex; flex-direction: column;
    flex: 1;
  }

  /* ── Desktop: centre the card vertically on large screens ── */
  @media(min-width: 640px) {
    .sk {
      justify-content: center;
      padding-top: 48px; padding-bottom: 48px;
    }
  }

  /* ── Card surface ── */
  .sk-card {
    background: ${T.card};
    border-radius: 20px;
    padding: 32px 28px 28px;
    box-shadow: 0 1px 3px rgba(36,84,119,0.06),
                0 6px 20px rgba(36,84,119,0.08);
    border: 1px solid ${T.border};
  }

  /* ── Logo area ── */
  .sk-brand {
    display: flex; flex-direction: column; align-items: center;
    margin-bottom: 32px; gap: 12px;
  }
  .sk-crest {
    width: 72px; height: 72px; object-fit: contain;
  }
  .sk-org {
    display: flex; flex-direction: column; align-items: center; gap: 2px;
  }
  .sk-org-top {
    font-size: 11px; font-weight: 500; letter-spacing: 0.14em;
    text-transform: uppercase; color: ${T.muted};
  }
  .sk-org-name {
    font-size: 20px; font-weight: 700; letter-spacing: 0.04em;
    text-transform: uppercase; color: ${T.deep};
    font-family: -apple-system, 'Inter', sans-serif;
  }
  /* Thin gold line under wordmark */
  .sk-org-rule {
    width: 28px; height: 2px;
    background: ${T.gold};
    border-radius: 1px;
    margin-top: 6px;
    opacity: 0.75;
  }

  /* ── Heading block ── */
  .sk-heading { margin-bottom: 28px; }
  .sk-h1 {
    font-size: 26px; font-weight: 700;
    color: ${T.text}; letter-spacing: -0.02em;
    line-height: 1.2; margin-bottom: 6px;
  }
  .sk-lead {
    font-size: 14px; color: ${T.muted};
    line-height: 1.55; letter-spacing: 0.01em;
  }

  /* ── Buttons ── */
  /* Google — white, bordered */
  .sk-btn-google {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.card};
    border: 1.5px solid ${T.border};
    border-radius: 12px;
    color: ${T.text}; font-size: 15px; font-weight: 500;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, border-color 140ms, box-shadow 140ms, transform 100ms;
  }
  .sk-btn-google:hover:not(:disabled) {
    background: ${T.pale};
    border-color: #C6DAEA;
    box-shadow: 0 2px 8px rgba(36,84,119,0.08);
  }
  .sk-btn-google:active:not(:disabled) { transform: scale(0.985); }
  .sk-btn-google:disabled { opacity: 0.4; cursor: not-allowed; }
  .sk-btn-google:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  /* Primary — deep blue fill */
  .sk-btn-primary {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.deep};
    border: none; border-radius: 12px;
    color: #fff; font-size: 15px; font-weight: 600;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, box-shadow 140ms, transform 100ms;
    box-shadow: 0 2px 8px rgba(36,84,119,0.22);
  }
  .sk-btn-primary:hover:not(:disabled) {
    background: #1E4668;
    box-shadow: 0 4px 14px rgba(36,84,119,0.32);
  }
  .sk-btn-primary:active:not(:disabled) { transform: scale(0.985); }
  .sk-btn-primary:disabled { opacity: 0.4; cursor: not-allowed; }
  .sk-btn-primary:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  /* Secondary / ghost */
  .sk-btn-secondary {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.pale};
    border: 1.5px solid #C6DAEA;
    border-radius: 12px;
    color: ${T.deep}; font-size: 15px; font-weight: 500;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, border-color 140ms, transform 100ms;
  }
  .sk-btn-secondary:hover:not(:disabled) { background: #D4E9F4; }
  .sk-btn-secondary:active:not(:disabled) { transform: scale(0.985); }
  .sk-btn-secondary:disabled { opacity: 0.4; cursor: not-allowed; }
  .sk-btn-secondary:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  /* ── Divider ── */
  .sk-or {
    display: flex; align-items: center; gap: 10px;
    margin: 6px 0;
  }
  .sk-or hr { flex: 1; border: none; border-top: 1px solid ${T.border}; }
  .sk-or span {
    font-size: 11px; font-weight: 500; letter-spacing: 0.12em;
    text-transform: uppercase; color: ${T.muted};
  }

  /* ── Field label ── */
  .sk-label {
    display: block; font-size: 12px; font-weight: 500;
    letter-spacing: 0.04em; color: ${T.text};
    margin-bottom: 7px;
  }

  /* ── Input ── */
  .sk-input {
    display: block; width: 100%; height: 48px;
    background: ${T.pale};
    border: 1.5px solid ${T.border};
    border-radius: 10px;
    padding: 0 42px 0 14px;
    font-size: 15px; font-family: inherit;
    color: ${T.text}; letter-spacing: 0.01em;
    outline: none;
    transition: border-color 150ms, background 150ms, box-shadow 150ms;
    caret-color: ${T.blue};
  }
  .sk-input::placeholder { color: #9FB7C8; }
  .sk-input:hover { border-color: #BACED9; }
  .sk-input:focus {
    border-color: ${T.blue};
    background: ${T.card};
    box-shadow: 0 0 0 3px rgba(57,123,170,0.14);
  }
  .sk-input::selection {
    background: rgba(57,123,170,0.18); color: ${T.text};
  }
  .sk-input:-webkit-autofill,
  .sk-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${T.text};
    -webkit-box-shadow: 0 0 0 1000px ${T.pale} inset;
    caret-color: ${T.blue};
    transition: background-color 5000s;
  }

  /* ── Back row ── */
  .sk-back {
    display: inline-flex; align-items: center; gap: 6px;
    background: none; border: none; cursor: pointer;
    color: ${T.muted}; font-size: 13px; font-family: inherit;
    padding: 0; margin-bottom: 24px;
    transition: color 130ms;
  }
  .sk-back:hover { color: ${T.deep}; }

  /* ── Account link row ── */
  .sk-acct {
    text-align: center; font-size: 14px;
    color: ${T.muted}; margin-top: 20px;
  }
  .sk-acct-link {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: 14px; font-weight: 500;
    color: ${T.blue};
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: rgba(57,123,170,0.35);
    transition: color 130ms, text-decoration-color 130ms;
  }
  .sk-acct-link:hover { color: ${T.deep}; text-decoration-color: ${T.deep}; }

  /* ── Forgot link ── */
  .sk-forgot {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: 13px;
    color: ${T.muted};
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: transparent;
    transition: color 130ms;
    display: block; text-align: center; margin-top: 14px;
  }
  .sk-forgot:hover { color: ${T.blue}; }

  /* ── Error ── */
  .sk-err {
    font-size: 13px; color: ${T.err};
    padding: 10px 13px;
    background: ${T.errBg};
    border: 1px solid rgba(198,83,83,0.18);
    border-radius: 8px; letter-spacing: 0.01em;
    line-height: 1.5;
  }

  /* ── Icon box (success / info) ── */
  .sk-ibox {
    width: 56px; height: 56px; border-radius: 14px;
    display: flex; align-items: center; justify-content: center;
    background: ${T.pale};
    border: 1.5px solid #C6DAEA;
    margin-bottom: 20px;
  }

  /* ── Footer motto ── */
  .sk-footer {
    display: flex; align-items: center; gap: 10px;
    margin-top: 28px;
  }
  .sk-footer hr { flex: 1; border: none; border-top: 1px solid ${T.border}; }
  .sk-footer-text {
    font-size: 10px; font-weight: 500; letter-spacing: 0.18em;
    text-transform: uppercase; color: ${T.muted};
    white-space: nowrap; opacity: 0.65;
  }

  /* ── Spinner ── */
  @keyframes sk-s { to { transform: rotate(360deg); } }
  .sk-spin {
    width: 15px; height: 15px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.3);
    border-top-color: #fff; flex-shrink: 0;
    animation: sk-s 0.65s linear infinite; display: inline-block;
  }
  /* Dark spinner for white-bg buttons */
  .sk-spin-dk {
    border-color: rgba(36,84,119,0.2);
    border-top-color: ${T.deep};
  }

  /* ── Entrance ── */
  @keyframes sk-up {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .sk-in { animation: sk-up 0.28s cubic-bezier(0.22,1,0.36,1) both; }

  @media(prefers-reduced-motion: reduce) {
    .sk-in { animation: none; }
  }
`;

// ─── Primitives ────────────────────────────────────────────────────────────────

function GoogleLogo() {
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

function Spin({ dark = false }: { dark?: boolean }) {
  return <span className={`sk-spin${dark ? ' sk-spin-dk' : ''}`} />;
}

function Back({ onClick }: { onClick(): void }) {
  return (
    <button className="sk-back" type="button" onClick={onClick}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      Back
    </button>
  );
}

function Or() {
  return (
    <div className="sk-or">
      <hr /><span>or</span><hr />
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="sk-label">{label}</label>{children}</div>;
}

// ─── Brand block ───────────────────────────────────────────────────────────────
function Brand() {
  return (
    <div className="sk-brand">
      <img
        src="/logos/crest.png"
        alt="Ananda College crest"
        className="sk-crest"
        draggable={false}
      />
      <div className="sk-org">
        <span className="sk-org-top">Ananda College</span>
        <span className="sk-org-name">Karate</span>
        <div className="sk-org-rule" />
      </div>
    </div>
  );
}

// ─── Shell ─────────────────────────────────────────────────────────────────────
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="sk">
      <style>{CSS}</style>
      <div className="sk-inner">
        {children}
      </div>
    </div>
  );
}

// ─── Splash ────────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <Shell>
      <Brand />
      <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap: 12, paddingTop: 8 }}>
        <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, opacity: 0.7 }} />
        <p style={{ fontSize: 11, letterSpacing:'0.14em', color: T.muted, textTransform:'uppercase' }}>Loading</p>
        <div style={{ width: 48, height: 2, background: T.border, borderRadius: 1, overflow:'hidden' }}>
          <div style={{ height:'100%', background: T.blue, borderRadius: 1, animation:'splashBar 1.4s ease-in-out infinite' }} />
        </div>
        <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
      </div>
    </Shell>
  );
}

// ─── Login ─────────────────────────────────────────────────────────────────────
type LV = 'landing' | 'email' | 'forgot' | 'sent';

export function LoginScreen({ onSignIn, onSignInWithOAuth, onShowSignUp, onResetPassword }) {
  const [v, setV] = React.useState<LV>('landing');
  const [email, setEmail] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [notFound, setNotFound] = React.useState(false);
  const [gBusy, setGBusy] = React.useState(false);
  const [gErr, setGErr] = React.useState('');
  const [fEmail, setFEmail] = React.useState('');
  const [fBusy, setFBusy] = React.useState(false);
  const [fErr, setFErr] = React.useState('');

  async function doGoogle() {
    setGErr(''); setGBusy(true);
    const e = await onSignInWithOAuth('google');
    if (e) { setGErr('Google sign-in failed. Please try again.'); setGBusy(false); }
  }

  async function doEmail(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setNotFound(false); setBusy(true);
    const er = await onSignIn(email.trim(), pw);
    setBusy(false);
    if (er) {
      if (er.message?.includes('Invalid login credentials')) {
        setErr('No account found with these details.'); setNotFound(true);
      } else setErr(er.message || 'Sign in failed. Please try again.');
    }
  }

  async function doForgot(e: React.FormEvent) {
    e.preventDefault(); setFErr('');
    if (!fEmail.trim()) { setFErr('Enter your email address.'); return; }
    setFBusy(true);
    const er = await onResetPassword(fEmail.trim());
    setFBusy(false);
    if (er) setFErr(er.message || 'Could not send reset email.');
    else setV('sent');
  }

  return (
    <Shell>
      <Brand />

      {/* ── LANDING ── */}
      {v === 'landing' && (
        <div key="a" className="sk-card sk-in">
          <div className="sk-heading">
            <h1 className="sk-h1">Welcome back</h1>
            <p className="sk-lead">Sign in to your member account</p>
          </div>

          {gErr && <p className="sk-err" style={{ marginBottom: 14 }}>{gErr}</p>}

          <div style={{ display:'flex', flexDirection:'column', gap: 10 }}>
            <button className="sk-btn-google" onClick={doGoogle} disabled={gBusy}>
              {gBusy ? <Spin dark /> : <GoogleLogo />}
              Continue with Google
            </button>

            <Or />

            <button className="sk-btn-primary" onClick={() => setV('email')}>
              <EmailIcon />
              Continue with Email
            </button>
          </div>

          <p className="sk-acct">
            No account? <button className="sk-acct-link" onClick={onShowSignUp}>Create one</button>
          </p>
        </div>
      )}

      {/* ── EMAIL SIGN-IN ── */}
      {v === 'email' && (
        <div key="b" className="sk-card sk-in">
          <Back onClick={() => { setV('landing'); setErr(''); setNotFound(false); }} />

          <div className="sk-heading">
            <h1 className="sk-h1" style={{ fontSize: 22 }}>Sign in</h1>
            <p className="sk-lead">Enter your credentials to continue</p>
          </div>

          <form onSubmit={doEmail} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
            <F label="Email">
              <input className="sk-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email"
                required placeholder="you@example.com" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </F>

            <F label="Password">
              <div style={{ position:'relative' }}>
                <input className="sk-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)}
                  required autoComplete="current-password" placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{
                    position:'absolute', right: 0, top: 0, bottom: 0, width: 42,
                    background:'none', border:'none', cursor:'pointer',
                    color: T.muted, display:'flex', alignItems:'center', justifyContent:'center',
                    transition:'color 130ms'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.color = T.deep)}
                  onMouseLeave={e => (e.currentTarget.style.color = T.muted)}
                >
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </F>

            {err && <p className="sk-err">{err}</p>}

            <div style={{ display:'flex', flexDirection:'column', gap: 8, marginTop: 2 }}>
              <button className="sk-btn-primary" type="submit" disabled={busy}>
                {busy ? <Spin /> : 'Sign in'}
              </button>
              {notFound && (
                <button className="sk-btn-secondary" type="button" onClick={onShowSignUp}>
                  Create an account instead
                </button>
              )}
            </div>

            <button className="sk-forgot" type="button"
              onClick={() => { setFEmail(email); setFErr(''); setV('forgot'); }}>
              Forgot your password?
            </button>
          </form>
        </div>
      )}

      {/* ── FORGOT PASSWORD ── */}
      {v === 'forgot' && (
        <div key="c" className="sk-card sk-in">
          <Back onClick={() => { setV('email'); setFErr(''); }} />

          <div className="sk-heading">
            <h1 className="sk-h1" style={{ fontSize: 22 }}>Reset password</h1>
            <p className="sk-lead">We'll send a reset link to your inbox</p>
          </div>

          <form onSubmit={doForgot} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
            <F label="Email">
              <input className="sk-input" type="email" value={fEmail}
                onChange={e => setFEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email"
                required placeholder="you@example.com" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </F>
            {fErr && <p className="sk-err">{fErr}</p>}
            <button className="sk-btn-primary" type="submit" disabled={fBusy}>
              {fBusy ? <Spin /> : 'Send reset link'}
            </button>
          </form>
        </div>
      )}

      {/* ── RESET LINK SENT ── */}
      {v === 'sent' && (
        <div key="d" className="sk-card sk-in">
          <div className="sk-ibox">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>
            Check your inbox
          </h2>
          <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
            Reset link sent to <span style={{ color: T.text, fontWeight: 500 }}>{fEmail}</span>.
            Follow the instructions in the email.
          </p>
          <button className="sk-btn-secondary" onClick={() => { setV('email'); setFEmail(''); }}>
            Back to sign in
          </button>
        </div>
      )}

      {/* Footer */}
      <div className="sk-footer">
        <hr />
        <span className="sk-footer-text">Discipline · Tradition · Excellence</span>
        <hr />
      </div>
    </Shell>
  );
}

// ─── Reset Password ────────────────────────────────────────────────────────────
export function ResetPasswordScreen({ onUpdatePassword, onDone }) {
  const [pw, setPw] = React.useState('');
  const [pw2, setPw2] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [done, setDone] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw !== pw2) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    const er = await onUpdatePassword(pw);
    setBusy(false);
    if (er) setErr(er.message || 'Could not update password.');
    else setDone(true);
  }

  if (done) return (
    <Shell>
      <Brand />
      <div className="sk-card sk-in">
        <div className="sk-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Password updated</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
          Your new password is set. You can now sign in.
        </p>
        <button className="sk-btn-primary" onClick={onDone}>Continue to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <Brand />
      <div className="sk-card sk-in">
        <div className="sk-heading">
          <h1 className="sk-h1" style={{ fontSize: 22 }}>New password</h1>
          <p className="sk-lead">Choose a strong password for your account</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
          <F label="New password">
            <div style={{ position:'relative' }}>
              <input className="sk-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)}
                required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters"
              />
              <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 42, background:'none', border:'none', cursor:'pointer', color: T.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </F>
          <F label="Confirm password">
            <input className="sk-input" type="password" value={pw2}
              onChange={e => setPw2(e.target.value)}
              required autoComplete="new-password" placeholder="Re-enter password"
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          {err && <p className="sk-err">{err}</p>}
          <button className="sk-btn-primary" type="submit" disabled={busy}>
            {busy ? <Spin /> : 'Update password'}
          </button>
        </form>
      </div>
    </Shell>
  );
}

// ─── No Profile ────────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <Shell>
      <Brand />
      <div className="sk-card sk-in">
        <div className="sk-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>
          Account not activated
        </h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 4 }}>
          <span style={{ color: T.text, fontWeight: 500 }}>{email}</span> is not linked to a member profile.
        </p>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
          Contact your coach to activate your account.
        </p>
        <button className="sk-btn-secondary" onClick={onSignOut}>Sign out</button>
      </div>
    </Shell>
  );
}

// ─── Sign Up ───────────────────────────────────────────────────────────────────
export function SignUpScreen({ onSignUp, onSignInWithOAuth, onBackToLogin }) {
  const [view, setView] = React.useState<'landing' | 'form'>('landing');
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [pw, setPw] = React.useState('');
  const [pw2, setPw2] = React.useState('');
  const [showPw, setShowPw] = React.useState(false);
  const [err, setErr] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const [success, setSuccess] = React.useState(false);
  const [gBusy, setGBusy] = React.useState(false);
  const [gErr, setGErr] = React.useState('');

  async function doGoogle() {
    setGErr(''); setGBusy(true);
    const e = await onSignInWithOAuth('google');
    if (e) { setGErr('Google sign-in failed. Please try again.'); setGBusy(false); }
  }

  async function doSignUp(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (!name.trim()) { setErr('Full name is required.'); return; }
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw !== pw2) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    const er = await onSignUp(email.trim(), pw, name.trim());
    setBusy(false);
    if (er) {
      setErr(
        er.message?.includes('already registered') || er.message?.includes('already been registered')
          ? 'This email is already registered. Sign in instead.'
          : (er.message || 'Could not create account.')
      );
    } else setSuccess(true);
  }

  if (success) return (
    <Shell>
      <Brand />
      <div className="sk-card sk-in">
        <div className="sk-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Account created</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
          Your account has been created successfully. You can now sign in.
        </p>
        <button className="sk-btn-primary" onClick={onBackToLogin}>Go to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <Brand />

      {view === 'landing' && (
        <div key="x" className="sk-card sk-in">
          <div className="sk-heading">
            <h1 className="sk-h1">Create account</h1>
            <p className="sk-lead">Join Ananda College Karate</p>
          </div>

          {gErr && <p className="sk-err" style={{ marginBottom: 14 }}>{gErr}</p>}

          <div style={{ display:'flex', flexDirection:'column', gap: 10 }}>
            <button className="sk-btn-google" onClick={doGoogle} disabled={gBusy}>
              {gBusy ? <Spin dark /> : <GoogleLogo />}
              Continue with Google
            </button>
            <Or />
            <button className="sk-btn-primary" onClick={() => setView('form')}>
              <EmailIcon />
              Continue with Email
            </button>
          </div>

          <p className="sk-acct">
            Already have an account? <button className="sk-acct-link" onClick={onBackToLogin}>Sign in</button>
          </p>
        </div>
      )}

      {view === 'form' && (
        <div key="y" className="sk-card sk-in">
          <Back onClick={() => { setView('landing'); setErr(''); }} />

          <div className="sk-heading">
            <h1 className="sk-h1" style={{ fontSize: 22 }}>Your details</h1>
            <p className="sk-lead">Fill in your information below</p>
          </div>

          <form onSubmit={doSignUp} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
            <F label="Full name">
              <input className="sk-input" type="text" value={name}
                onChange={e => setName(e.target.value)}
                required placeholder="Your full name"
                autoComplete="name" autoFocus
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </F>
            <F label="Email">
              <input className="sk-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email"
                required placeholder="you@example.com"
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </F>
            <F label="Password">
              <div style={{ position:'relative' }}>
                <input className="sk-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)}
                  required autoComplete="new-password"
                  placeholder="At least 6 characters"
                />
                <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                  style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 42, background:'none', border:'none', cursor:'pointer', color: T.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </F>
            <F label="Confirm password">
              <input className="sk-input" type="password" value={pw2}
                onChange={e => setPw2(e.target.value)}
                required autoComplete="new-password" placeholder="Re-enter password"
                style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </F>
            {err && <p className="sk-err">{err}</p>}
            <button className="sk-btn-primary" type="submit" disabled={busy} style={{ marginTop: 4 }}>
              {busy ? <Spin /> : 'Create account'}
            </button>
          </form>
        </div>
      )}

      <div className="sk-footer">
        <hr />
        <span className="sk-footer-text">Discipline · Tradition · Excellence</span>
        <hr />
      </div>
    </Shell>
  );
}
