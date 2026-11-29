import React from 'react';
import { Eye, EyeOff } from '../icons';

// ─── Design tokens ─────────────────────────────────────────────────────────────
// Extracted directly from the school crest: crimson shield, gold detail.
const D = {
  // Surfaces
  bg:        '#080809',
  panel:     '#0E0E10',
  brand:     '#7A0C0C',    // crest crimson, slightly darkened for legibility
  brandDark: '#5C0808',

  // Accents
  red:       '#B91C1C',
  redHov:    '#991717',
  gold:      '#C9A227',
  goldText:  '#D4AF37',

  // Text
  white:     '#F4EFE6',    // warm white — not cold #fff
  muted:     '#8B8580',
  subtle:    '#4A4642',
  placeholder: '#5A5450',

  // Borders
  border:    '#252320',
  borderFoc: '#C9A227',    // gold focus
  borderHov: '#3A3734',
};

// ─── Injected CSS ───────────────────────────────────────────────────────────────
const CSS = `
  .ak *, .ak *::before, .ak *::after { box-sizing: border-box; margin: 0; padding: 0; }

  /* ── Layout ── */
  .ak { display:flex; min-height:100dvh; background:${D.bg}; font-family:'Inter',system-ui,sans-serif; }

  /* Brand panel — hidden below 920px */
  .ak-brand {
    width: 420px; flex-shrink: 0;
    display: none;
    flex-direction: column;
    background: ${D.brand};
    position: relative; overflow: hidden;
  }
  @media(min-width:920px){ .ak-brand { display:flex; } }
  @media(min-width:1200px){ .ak-brand { width:480px; } }

  /* Subtle radial vignette on brand panel */
  .ak-brand::after {
    content:''; position:absolute; inset:0; pointer-events:none;
    background: radial-gradient(ellipse at 30% 70%, rgba(0,0,0,0.35) 0%, transparent 65%);
  }

  /* Thin gold rule at the right edge of brand panel */
  .ak-brand::before {
    content:''; position:absolute; top:0; right:0; bottom:0; width:1px;
    background: linear-gradient(180deg, transparent 0%, ${D.gold} 25%, ${D.gold} 75%, transparent 100%);
    opacity: 0.3; z-index: 2;
  }

  .ak-brand-inner {
    position: relative; z-index: 3;
    display: flex; flex-direction: column;
    height: 100%; padding: 48px 44px;
  }

  /* Form panel */
  .ak-form {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 40px 24px; min-height: 100dvh;
  }
  .ak-form-inner { width: 100%; max-width: 360px; }

  /* ── Mobile header (desktop hides it) ── */
  .ak-mhead {
    display: flex; align-items: center; gap: 14px;
    margin-bottom: 44px;
  }
  @media(min-width:920px){ .ak-mhead { display:none; } }

  /* ── Inputs ── */
  .ak-input {
    display: block; width: 100%; height: 46px;
    background: ${D.panel}; border: 1px solid ${D.border};
    border-radius: 5px; padding: 0 40px 0 13px;
    font-size: 14px; font-family: inherit;
    color: ${D.white}; letter-spacing: 0.01em;
    outline: none; transition: border-color 150ms, background 150ms;
    caret-color: ${D.goldText}; color-scheme: dark;
  }
  .ak-input::placeholder { color: ${D.placeholder}; }
  .ak-input:hover { border-color: ${D.borderHov}; }
  .ak-input:focus { border-color: ${D.borderFoc}; background: rgba(201,162,39,0.03); }
  .ak-input::selection { background: rgba(201,162,39,0.25); }
  .ak-input:-webkit-autofill,
  .ak-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${D.white};
    -webkit-box-shadow: 0 0 0 1000px ${D.panel} inset;
    caret-color: ${D.goldText}; transition: background-color 5000s;
  }

  /* ── Field label ── */
  .ak-label {
    display: block; margin-bottom: 7px;
    font-size: 11px; font-weight: 500; letter-spacing: 0.09em;
    text-transform: uppercase; color: ${D.muted};
  }

  /* ── Primary (red) button ── */
  .ak-btn-red {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; height: 46px; border: none; border-radius: 5px;
    background: ${D.red}; color: #fff;
    font-size: 13px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, transform 90ms;
  }
  .ak-btn-red:hover:not(:disabled) { background: ${D.redHov}; }
  .ak-btn-red:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-red:disabled { opacity: 0.38; cursor: not-allowed; }
  .ak-btn-red:focus-visible { outline: 2px solid ${D.gold}; outline-offset: 2px; }

  /* ── Ghost button (Google / secondary) ── */
  .ak-btn-ghost {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; height: 46px; border-radius: 5px;
    background: transparent; border: 1px solid ${D.border};
    color: ${D.white}; font-size: 13px; font-weight: 500; letter-spacing: 0.01em;
    font-family: inherit; cursor: pointer;
    transition: border-color 140ms, background 140ms, transform 90ms;
  }
  .ak-btn-ghost:hover:not(:disabled) { border-color: ${D.borderHov}; background: rgba(255,255,255,0.03); }
  .ak-btn-ghost:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-ghost:disabled { opacity: 0.38; cursor: not-allowed; }
  .ak-btn-ghost:focus-visible { outline: 2px solid ${D.gold}; outline-offset: 2px; }

  /* ── Divider ── */
  .ak-divider {
    display: flex; align-items: center; gap: 12px; margin: 4px 0;
  }
  .ak-divider hr {
    flex: 1; border: none; border-top: 1px solid ${D.border};
  }
  .ak-divider span {
    font-size: 10px; font-weight: 500; letter-spacing: 0.14em;
    text-transform: uppercase; color: ${D.subtle};
  }

  /* ── Links ── */
  .ak-link-gold {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: inherit; font-weight: 500;
    color: ${D.goldText}; text-decoration: underline;
    text-decoration-color: rgba(212,175,55,0.35);
    text-underline-offset: 3px; transition: color 140ms, text-decoration-color 140ms;
  }
  .ak-link-gold:hover { color: #E8C94A; text-decoration-color: #E8C94A; }

  .ak-link-muted {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: inherit;
    color: ${D.muted}; text-decoration: underline;
    text-decoration-color: transparent; text-underline-offset: 3px;
    transition: color 140ms;
  }
  .ak-link-muted:hover { color: ${D.white}; }

  /* ── Back row ── */
  .ak-back {
    display: flex; align-items: center; gap: 7px;
    background: none; border: none; cursor: pointer;
    color: ${D.muted}; font-size: 12px; font-family: inherit;
    margin-bottom: 24px; padding: 0;
    transition: color 130ms;
  }
  .ak-back:hover { color: ${D.white}; }

  /* ── Error ── */
  .ak-err {
    font-size: 12px; color: #EF7070; letter-spacing: 0.01em;
    padding: 8px 10px; background: rgba(185,28,28,0.12);
    border: 1px solid rgba(185,28,28,0.25); border-radius: 4px;
  }

  /* ── Icon box (success/warning) ── */
  .ak-icon-box {
    width: 42px; height: 42px; border-radius: 5px;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 18px;
  }

  /* ── Spinner ── */
  @keyframes ak-spin { to { transform:rotate(360deg); } }
  .ak-spinner {
    width:15px; height:15px; border-radius:50%;
    border: 2px solid rgba(255,255,255,0.18);
    border-top-color: #fff;
    animation: ak-spin 0.65s linear infinite;
    flex-shrink: 0;
  }

  /* ── Fade-up ── */
  @keyframes ak-up {
    from { opacity:0; transform:translateY(10px); }
    to   { opacity:1; transform:translateY(0); }
  }
  .ak-in   { animation: ak-up 0.32s cubic-bezier(0.22,1,0.36,1) both; }
  .ak-in-b { animation: ak-up 0.32s 0.055s cubic-bezier(0.22,1,0.36,1) both; }

  /* ── Misc ── */
  .ak-rule { height:1px; background:${D.border}; margin: 18px 0 0; }
`;

// ─── Primitives ─────────────────────────────────────────────────────────────────

function GoogleLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function Spinner() {
  return <span className="ak-spinner" />;
}

function ArrowLeft() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 12H5M12 5l-7 7 7 7"/>
    </svg>
  );
}

function FieldRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="ak-label">{label}</label>
      {children}
    </div>
  );
}

function Or() {
  return (
    <div className="ak-divider">
      <hr /><span>or</span><hr />
    </div>
  );
}

// ─── Brand panel ────────────────────────────────────────────────────────────────
function BrandPanel() {
  return (
    <div className="ak-brand">
      <div className="ak-brand-inner">
        {/* Crest + wordmark */}
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <img src="/logos/crest.png" alt="Ananda College" style={{ width:46, height:46, objectFit:'contain', flexShrink:0 }} draggable={false} />
          <div>
            <p style={{ fontSize:10, fontWeight:600, letterSpacing:'0.20em', color:'rgba(212,175,55,0.65)', textTransform:'uppercase' }}>
              Ananda College
            </p>
            <p style={{ fontSize:21, fontWeight:800, letterSpacing:'0.14em', color:D.white, textTransform:'uppercase', fontFamily:'Poppins,sans-serif', lineHeight:1 }}>
              Karate
            </p>
          </div>
        </div>

        {/* Karate logo — the hero of the brand panel */}
        <div style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center' }}>
          <img
            src="/logos/karate.png"
            alt=""
            aria-hidden
            style={{ width:280, height:280, objectFit:'contain', filter:'drop-shadow(0 12px 40px rgba(0,0,0,0.6))', userSelect:'none' }}
            draggable={false}
          />
        </div>

        {/* Footer — motto */}
        <div>
          <div style={{ width:28, height:1, background:D.gold, marginBottom:14, opacity:0.7 }} />
          <p style={{ fontSize:11, fontWeight:500, letterSpacing:'0.16em', color:'rgba(212,175,55,0.5)', textTransform:'uppercase', lineHeight:1.9 }}>
            Strength<br/>Discipline<br/>Excellence
          </p>
        </div>
      </div>

      {/* Large watermark crest */}
      <img
        src="/logos/crest.png" alt="" aria-hidden
        style={{ position:'absolute', right:'-15%', bottom:'-8%', width:380, height:380, objectFit:'contain', opacity:0.055, userSelect:'none', pointerEvents:'none', zIndex:1 }}
        draggable={false}
      />
    </div>
  );
}

// ─── Mobile header ───────────────────────────────────────────────────────────────
function MobileHeader() {
  return (
    <div className="ak-mhead">
      <img src="/logos/crest.png" alt="Ananda College" style={{ width:38, height:38, objectFit:'contain', flexShrink:0 }} draggable={false} />
      <div>
        <p style={{ fontSize:9, fontWeight:600, letterSpacing:'0.20em', color:D.muted, textTransform:'uppercase' }}>Ananda College</p>
        <p style={{ fontSize:17, fontWeight:800, letterSpacing:'0.14em', color:D.white, textTransform:'uppercase', fontFamily:'Poppins,sans-serif', lineHeight:1.1 }}>Karate</p>
      </div>
    </div>
  );
}

// ─── Shell ───────────────────────────────────────────────────────────────────────
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ak">
      <style>{CSS}</style>
      <BrandPanel />
      <div className="ak-form">
        <div className="ak-form-inner">{children}</div>
      </div>
    </div>
  );
}

// ─── Splash ──────────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <Shell>
      <MobileHeader />
      <div style={{ display:'flex', flexDirection:'column', gap:14, paddingTop:16 }}>
        <div style={{ width:28, height:1, background:D.gold, opacity:0.6 }} />
        <p style={{ fontSize:11, letterSpacing:'0.16em', color:D.muted, textTransform:'uppercase' }}>Loading</p>
        <div style={{ width:48, height:1, background:D.border, overflow:'hidden' }}>
          <div style={{ height:'100%', background:D.gold, animation:'splashBar 1.4s ease-in-out infinite' }} />
        </div>
        <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
      </div>
    </Shell>
  );
}

// ─── Login ───────────────────────────────────────────────────────────────────────
type LV = 'landing' | 'email' | 'forgot' | 'sent';

export function LoginScreen({ onSignIn, onSignInWithOAuth, onShowSignUp, onResetPassword }) {
  const [view, setView] = React.useState<LV>('landing');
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

  async function signInGoogle() {
    setGErr(''); setGBusy(true);
    const e = await onSignInWithOAuth('google');
    if (e) { setGErr('Google sign-in failed. Please try again.'); setGBusy(false); }
  }

  async function signInEmail(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setNotFound(false); setBusy(true);
    const er = await onSignIn(email.trim(), pw);
    setBusy(false);
    if (er) {
      if (er.message?.includes('Invalid login credentials')) { setErr('No account found with these details.'); setNotFound(true); }
      else setErr(er.message || 'Sign in failed. Please try again.');
    }
  }

  async function forgot(e: React.FormEvent) {
    e.preventDefault(); setFErr('');
    if (!fEmail.trim()) { setFErr('Enter your email address.'); return; }
    setFBusy(true);
    const er = await onResetPassword(fEmail.trim());
    setFBusy(false);
    if (er) setFErr(er.message || 'Could not send reset email.');
    else setView('sent');
  }

  return (
    <Shell>
      <MobileHeader />

      {/* ── LANDING ── */}
      {view === 'landing' && (
        <div key="l" className="ak-in">
          <div style={{ marginBottom:36 }}>
            <p style={{ fontSize:11, fontWeight:600, letterSpacing:'0.14em', color:D.muted, textTransform:'uppercase', marginBottom:10 }}>Member portal</p>
            <h1 style={{ fontSize:28, fontWeight:700, color:D.white, letterSpacing:'-0.025em', lineHeight:1.18, fontFamily:'Poppins,sans-serif' }}>
              Welcome back
            </h1>
            <p style={{ marginTop:7, fontSize:14, color:D.muted, lineHeight:1.5 }}>
              Sign in to your Ananda College Karate account
            </p>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            {gErr && <p className="ak-err">{gErr}</p>}

            {/* Google */}
            <button className="ak-btn-ghost" onClick={signInGoogle} disabled={gBusy}>
              {gBusy ? <Spinner /> : <GoogleLogo />}
              Continue with Google
            </button>

            <Or />

            {/* Email */}
            <button className="ak-btn-red" onClick={() => setView('email')}>
              Continue with email
            </button>
          </div>

          <div className="ak-rule" />
          <p style={{ marginTop:18, fontSize:13, color:D.muted, textAlign:'center' }}>
            No account?{' '}<button className="ak-link-gold" onClick={onShowSignUp}>Create one</button>
          </p>
        </div>
      )}

      {/* ── EMAIL SIGN-IN ── */}
      {view === 'email' && (
        <div key="e" className="ak-in">
          <button className="ak-back" onClick={() => { setView('landing'); setErr(''); setNotFound(false); }}>
            <ArrowLeft /> Back
          </button>

          <div style={{ marginBottom:30 }}>
            <h2 style={{ fontSize:22, fontWeight:700, color:D.white, letterSpacing:'-0.02em', fontFamily:'Poppins,sans-serif', marginBottom:5 }}>Sign in</h2>
            <p style={{ fontSize:13, color:D.muted }}>Enter your credentials to continue</p>
          </div>

          <form onSubmit={signInEmail} noValidate style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <FieldRow label="Email">
              <input className="ak-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)} autoCapitalize="none"
                autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </FieldRow>

            <FieldRow label="Password">
              <div style={{ position:'relative' }}>
                <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)} required autoComplete="current-password"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position:'absolute', right:0, top:0, bottom:0, width:40, background:'none', border:'none', cursor:'pointer', color:D.muted, display:'flex', alignItems:'center', justifyContent:'center', transition:'color 130ms' }}
                  onMouseEnter={e => (e.currentTarget.style.color = D.white)}
                  onMouseLeave={e => (e.currentTarget.style.color = D.muted)}
                >
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </FieldRow>

            {err && <p className="ak-err">{err}</p>}

            <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:2 }}>
              <button className="ak-btn-red" type="submit" disabled={busy}>
                {busy ? <><Spinner /> Signing in…</> : 'Sign in'}
              </button>
              {notFound && (
                <button className="ak-btn-ghost" type="button" onClick={onShowSignUp}>
                  Create an account instead
                </button>
              )}
            </div>

            <p style={{ textAlign:'center', marginTop:4 }}>
              <button className="ak-link-muted" type="button" style={{ fontSize:12 }}
                onClick={() => { setFEmail(email); setFErr(''); setView('forgot'); }}>
                Forgot your password?
              </button>
            </p>
          </form>
        </div>
      )}

      {/* ── FORGOT ── */}
      {view === 'forgot' && (
        <div key="f" className="ak-in">
          <button className="ak-back" onClick={() => { setView('email'); setFErr(''); }}>
            <ArrowLeft /> Back
          </button>
          <div style={{ marginBottom:30 }}>
            <h2 style={{ fontSize:22, fontWeight:700, color:D.white, letterSpacing:'-0.02em', fontFamily:'Poppins,sans-serif', marginBottom:5 }}>Reset password</h2>
            <p style={{ fontSize:13, color:D.muted }}>We'll email you a link to reset your password</p>
          </div>
          <form onSubmit={forgot} noValidate style={{ display:'flex', flexDirection:'column', gap:16 }}>
            <FieldRow label="Email">
              <input className="ak-input" type="email" value={fEmail}
                onChange={e => setFEmail(e.target.value)} autoCapitalize="none"
                autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </FieldRow>
            {fErr && <p className="ak-err">{fErr}</p>}
            <button className="ak-btn-red" type="submit" disabled={fBusy}>
              {fBusy ? <><Spinner /> Sending…</> : 'Send reset link'}
            </button>
          </form>
        </div>
      )}

      {/* ── SENT ── */}
      {view === 'sent' && (
        <div key="s" className="ak-in">
          <div className="ak-icon-box" style={{ background:'rgba(201,162,39,0.08)', border:`1px solid rgba(201,162,39,0.2)` }}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={D.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <h2 style={{ fontSize:21, fontWeight:700, color:D.white, letterSpacing:'-0.02em', fontFamily:'Poppins,sans-serif', marginBottom:8 }}>Check your inbox</h2>
          <p style={{ fontSize:13, color:D.muted, lineHeight:1.65, marginBottom:24 }}>
            Reset link sent to <span style={{ color:D.white, fontWeight:500 }}>{fEmail}</span>.
          </p>
          <button className="ak-btn-ghost" onClick={() => { setView('email'); setFEmail(''); }}>
            Back to sign in
          </button>
        </div>
      )}
    </Shell>
  );
}

// ─── Reset Password ───────────────────────────────────────────────────────────────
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
      <MobileHeader />
      <div className="ak-in">
        <div className="ak-icon-box" style={{ background:'rgba(201,162,39,0.08)', border:`1px solid rgba(201,162,39,0.2)` }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={D.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize:21, fontWeight:700, color:D.white, fontFamily:'Poppins,sans-serif', marginBottom:7 }}>Password updated</h2>
        <p style={{ fontSize:13, color:D.muted, marginBottom:24 }}>You can now sign in with your new password.</p>
        <button className="ak-btn-red" onClick={onDone}>Continue to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <MobileHeader />
      <div className="ak-in">
        <div style={{ marginBottom:30 }}>
          <h2 style={{ fontSize:22, fontWeight:700, color:D.white, letterSpacing:'-0.02em', fontFamily:'Poppins,sans-serif', marginBottom:5 }}>New password</h2>
          <p style={{ fontSize:13, color:D.muted }}>Choose a strong password</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display:'flex', flexDirection:'column', gap:16 }}>
          <FieldRow label="New password">
            <div style={{ position:'relative' }}>
              <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)} required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters"
              />
              <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                style={{ position:'absolute', right:0, top:0, bottom:0, width:40, background:'none', border:'none', cursor:'pointer', color:D.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </FieldRow>
          <FieldRow label="Confirm password">
            <input className="ak-input" type="password" value={pw2}
              onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
              placeholder="Re-enter password" style={{ paddingLeft:13, paddingRight:13 }}
            />
          </FieldRow>
          {err && <p className="ak-err">{err}</p>}
          <button className="ak-btn-red" type="submit" disabled={busy}>
            {busy ? <><Spinner /> Updating…</> : 'Update password'}
          </button>
        </form>
      </div>
    </Shell>
  );
}

// ─── No Profile ───────────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <Shell>
      <MobileHeader />
      <div className="ak-in">
        <div className="ak-icon-box" style={{ background:'rgba(201,162,39,0.08)', border:`1px solid rgba(201,162,39,0.2)` }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={D.gold} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ fontSize:20, fontWeight:700, color:D.white, fontFamily:'Poppins,sans-serif', marginBottom:8 }}>Account not activated</h2>
        <p style={{ fontSize:13, color:D.muted, lineHeight:1.65, marginBottom:4 }}>
          <span style={{ color:D.white }}>{email}</span> is not linked to a member profile.
        </p>
        <p style={{ fontSize:13, color:D.subtle, marginBottom:28 }}>Contact your coach to activate your account.</p>
        <button className="ak-btn-ghost" onClick={onSignOut}>Sign out</button>
      </div>
    </Shell>
  );
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────────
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

  async function signInGoogle() {
    setGErr(''); setGBusy(true);
    const e = await onSignInWithOAuth('google');
    if (e) { setGErr('Google sign-in failed. Please try again.'); setGBusy(false); }
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault(); setErr('');
    if (!name.trim()) { setErr('Full name is required.'); return; }
    if (pw.length < 6) { setErr('Password must be at least 6 characters.'); return; }
    if (pw !== pw2) { setErr('Passwords do not match.'); return; }
    setBusy(true);
    const er = await onSignUp(email.trim(), pw, name.trim());
    setBusy(false);
    if (er) {
      setErr(er.message?.includes('already registered') || er.message?.includes('already been registered')
        ? 'This email is already registered. Sign in instead.'
        : (er.message || 'Could not create account.'));
    } else setSuccess(true);
  }

  if (success) return (
    <Shell>
      <MobileHeader />
      <div className="ak-in">
        <div className="ak-icon-box" style={{ background:'rgba(201,162,39,0.08)', border:`1px solid rgba(201,162,39,0.2)` }}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={D.gold} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize:21, fontWeight:700, color:D.white, fontFamily:'Poppins,sans-serif', marginBottom:7 }}>Account created</h2>
        <p style={{ fontSize:13, color:D.muted, marginBottom:24 }}>Your account has been created successfully.</p>
        <button className="ak-btn-red" onClick={onBackToLogin}>Go to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <MobileHeader />

      {view === 'landing' && (
        <div key="l" className="ak-in">
          <div style={{ marginBottom:36 }}>
            <p style={{ fontSize:11, fontWeight:600, letterSpacing:'0.14em', color:D.muted, textTransform:'uppercase', marginBottom:10 }}>Member portal</p>
            <h1 style={{ fontSize:26, fontWeight:700, color:D.white, letterSpacing:'-0.025em', lineHeight:1.2, fontFamily:'Poppins,sans-serif' }}>Create account</h1>
            <p style={{ marginTop:7, fontSize:14, color:D.muted }}>Join Ananda College Karate</p>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            {gErr && <p className="ak-err">{gErr}</p>}
            <button className="ak-btn-ghost" onClick={signInGoogle} disabled={gBusy}>
              {gBusy ? <Spinner /> : <GoogleLogo />}
              Continue with Google
            </button>
            <Or />
            <button className="ak-btn-red" onClick={() => setView('form')}>Continue with email</button>
          </div>
          <div className="ak-rule" />
          <p style={{ marginTop:18, fontSize:13, color:D.muted, textAlign:'center' }}>
            Already have an account?{' '}<button className="ak-link-gold" onClick={onBackToLogin}>Sign in</button>
          </p>
        </div>
      )}

      {view === 'form' && (
        <div key="f" className="ak-in">
          <button className="ak-back" onClick={() => { setView('landing'); setErr(''); }}>
            <ArrowLeft /> Back
          </button>
          <div style={{ marginBottom:28 }}>
            <h2 style={{ fontSize:22, fontWeight:700, color:D.white, letterSpacing:'-0.02em', fontFamily:'Poppins,sans-serif', marginBottom:5 }}>Your details</h2>
            <p style={{ fontSize:13, color:D.muted }}>Fill in your information below</p>
          </div>
          <form onSubmit={signUp} noValidate style={{ display:'flex', flexDirection:'column', gap:15 }}>
            <FieldRow label="Full name">
              <input className="ak-input" type="text" value={name} onChange={e => setName(e.target.value)}
                required placeholder="Your full name" autoComplete="name" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </FieldRow>
            <FieldRow label="Email">
              <input className="ak-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" required placeholder="you@example.com"
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </FieldRow>
            <FieldRow label="Password">
              <div style={{ position:'relative' }}>
                <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)} required autoComplete="new-password"
                  placeholder="At least 6 characters"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  style={{ position:'absolute', right:0, top:0, bottom:0, width:40, background:'none', border:'none', cursor:'pointer', color:D.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </FieldRow>
            <FieldRow label="Confirm password">
              <input className="ak-input" type="password" value={pw2} onChange={e => setPw2(e.target.value)}
                required autoComplete="new-password" placeholder="Re-enter password"
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </FieldRow>
            {err && <p className="ak-err">{err}</p>}
            <button className="ak-btn-red" type="submit" disabled={busy} style={{ marginTop:4 }}>
              {busy ? <><Spinner /> Creating…</> : 'Create account'}
            </button>
          </form>
        </div>
      )}
    </Shell>
  );
}
