import React from 'react';
import { Eye, EyeOff } from '../icons';

// ─── Tokens ────────────────────────────────────────────────────────────────────
const C = {
  // Brand
  crimson:    '#8B0C0C',
  crimsonMid: '#B01818',
  crimsonBtn: '#B91C1C',
  crimsonHov: '#9B1515',
  gold:       '#C9A227',
  goldText:   '#D4AF37',
  goldFaint:  'rgba(201,162,39,0.18)',

  // Surfaces
  ink:        '#09090B',      // deepest background
  ink2:       '#0F0F12',      // panel ground
  ink3:       '#161619',      // input fill
  charcoal:   '#1C1C20',      // subtle surface

  // Text
  snow:       '#F0EBE2',      // warm off-white — not cold #fff
  muted:      '#7A7570',
  subtle:     '#3F3D3A',
  placeholder:'#504D4A',

  // Borders
  wire:       '#252320',
  wireHov:    '#3A3734',
  wireFoc:    '#C9A227',      // gold focus ring
};

// ─── Injected CSS ──────────────────────────────────────────────────────────────
const CSS = `
  .ak *, .ak *::before, .ak *::after { box-sizing: border-box; margin: 0; padding: 0; }

  /* ═══ OUTER SHELL ═══════════════════════════════════════════════════════════ */
  .ak {
    display: flex; min-height: 100dvh;
    background: ${C.ink};
    font-family: 'Inter', system-ui, sans-serif;
  }

  /* ═══ BRAND PANEL ═══════════════════════════════════════════════════════════ */
  .ak-brand {
    width: 52%; flex-shrink: 0;
    display: none;
    position: relative; overflow: hidden;
    /* Layered background: deep ink base + crimson atmospheric bloom */
    background:
      /* Crimson radial light — the fire behind the fighter */
      radial-gradient(ellipse 70% 60% at 48% 55%,
        rgba(139,12,12,0.60) 0%,
        rgba(90,5,5,0.30) 40%,
        transparent 72%),
      /* Warm charcoal layer */
      radial-gradient(ellipse 100% 80% at 50% 100%,
        rgba(25,15,10,0.9) 0%,
        transparent 60%),
      /* Base ground */
      linear-gradient(160deg, #100A0A 0%, #0A0808 60%, #080808 100%);
  }
  @media(min-width: 880px) { .ak-brand { display: flex; flex-direction: column; } }
  @media(min-width: 1200px) { .ak-brand { width: 54%; } }

  /* Subtle vertical grain / texture on brand panel — pure CSS, no images */
  .ak-brand::before {
    content: ''; position: absolute; inset: 0; pointer-events: none; z-index: 1;
    background-image:
      repeating-linear-gradient(
        90deg,
        transparent 0px,
        transparent 3px,
        rgba(255,255,255,0.008) 3px,
        rgba(255,255,255,0.008) 4px
      );
  }

  /* Thin gold separator line on right edge */
  .ak-brand::after {
    content: ''; position: absolute; top: 0; right: 0; bottom: 0; width: 1px;
    background: linear-gradient(180deg,
      transparent 0%,
      rgba(201,162,39,0.35) 20%,
      rgba(201,162,39,0.5) 50%,
      rgba(201,162,39,0.35) 80%,
      transparent 100%);
    z-index: 10;
  }

  .ak-brand-body {
    position: relative; z-index: 5;
    display: flex; flex-direction: column; justify-content: space-between;
    height: 100%; padding: 44px 48px;
  }

  /* ── Hero figure: the karate logo, large and atmospheric ── */
  .ak-hero-wrap {
    position: absolute;
    /* Center the figure slightly lower — where the crimson bloom is */
    left: 50%; top: 50%;
    transform: translate(-50%, -48%);
    z-index: 3; pointer-events: none;
  }
  .ak-hero-img {
    /* Large: fills most of the panel height */
    height: min(68vh, 560px);
    width: auto;
    object-fit: contain;
    /* Multiply mode on the logo makes the white areas transparent —
       the red figure stands against the crimson atmosphere perfectly */
    mix-blend-mode: lighten;
    opacity: 0.88;
    filter: drop-shadow(0 0 60px rgba(139,12,12,0.6))
            drop-shadow(0 0 20px rgba(139,12,12,0.4));
    user-select: none;
  }

  /* ═══ FORM PANEL ═════════════════════════════════════════════════════════════ */
  .ak-form {
    flex: 1; display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    padding: 40px 24px; min-height: 100dvh;
    /* Subtle warm surface — not flat black */
    background:
      radial-gradient(ellipse 80% 50% at 50% 0%,
        rgba(201,162,39,0.025) 0%, transparent 60%),
      linear-gradient(180deg, ${C.ink2} 0%, ${C.ink} 100%);
  }
  .ak-form-inner { width: 100%; max-width: 358px; }

  /* ═══ MOBILE HEADER ══════════════════════════════════════════════════════════ */
  /*
     On mobile, the brand panel is hidden. We show a compact
     atmospheric header instead — crimson bloom behind the logo.
  */
  .ak-mhead {
    display: flex; flex-direction: column; align-items: center;
    padding: 32px 24px 28px;
    text-align: center;
    /* Mini crimson bloom on mobile */
    background: radial-gradient(ellipse 100% 100% at 50% 80%,
      rgba(139,12,12,0.45) 0%,
      rgba(100,8,8,0.15) 50%,
      transparent 75%);
    position: relative; overflow: hidden; margin: -40px -24px 32px;
  }
  .ak-mhead::after {
    /* Thin gold line at bottom of mobile header */
    content: ''; position: absolute; bottom: 0; left: 10%; right: 10%; height: 1px;
    background: linear-gradient(90deg, transparent, rgba(201,162,39,0.4), transparent);
  }
  .ak-mhead-logo {
    height: min(38vw, 160px); width: auto; object-fit: contain;
    mix-blend-mode: lighten; opacity: 0.9;
    filter: drop-shadow(0 0 24px rgba(139,12,12,0.7));
    margin-bottom: 12px;
  }
  @media(min-width: 880px) { .ak-mhead { display: none; } }

  /* ═══ INPUTS ═════════════════════════════════════════════════════════════════ */
  .ak-input {
    display: block; width: 100%; height: 46px;
    background: ${C.ink3}; border: 1px solid ${C.wire};
    border-radius: 5px; padding: 0 40px 0 13px;
    font-size: 14px; font-family: inherit;
    color: ${C.snow}; letter-spacing: 0.01em;
    outline: none;
    transition: border-color 150ms, background 150ms;
    caret-color: ${C.goldText}; color-scheme: dark;
  }
  .ak-input::placeholder { color: ${C.placeholder}; }
  .ak-input:hover { border-color: ${C.wireHov}; }
  .ak-input:focus { border-color: ${C.wireFoc}; background: rgba(201,162,39,0.025); }
  .ak-input::selection { background: rgba(201,162,39,0.22); }
  .ak-input:-webkit-autofill,
  .ak-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${C.snow};
    -webkit-box-shadow: 0 0 0 1000px ${C.ink3} inset;
    caret-color: ${C.goldText}; transition: background-color 5000s;
  }

  /* ═══ BUTTONS ════════════════════════════════════════════════════════════════ */
  /* Crimson primary */
  .ak-btn-red {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; height: 48px; border: none; border-radius: 5px;
    background: ${C.crimsonBtn}; color: #fff;
    font-size: 13px; font-weight: 600; letter-spacing: 0.07em; text-transform: uppercase;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, transform 100ms;
  }
  .ak-btn-red:hover:not(:disabled)  { background: ${C.crimsonHov}; }
  .ak-btn-red:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-red:disabled { opacity: 0.35; cursor: not-allowed; }
  .ak-btn-red:focus-visible { outline: 2px solid ${C.goldText}; outline-offset: 2px; }

  /* Ghost / secondary */
  .ak-btn-ghost {
    display: flex; align-items: center; justify-content: center; gap: 8px;
    width: 100%; height: 48px; border-radius: 5px;
    background: rgba(255,255,255,0.03); border: 1px solid ${C.wire};
    color: ${C.snow}; font-size: 13px; font-weight: 500; letter-spacing: 0.01em;
    font-family: inherit; cursor: pointer;
    transition: border-color 140ms, background 140ms, transform 100ms;
  }
  .ak-btn-ghost:hover:not(:disabled)  { border-color: ${C.wireHov}; background: rgba(255,255,255,0.055); }
  .ak-btn-ghost:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-ghost:disabled { opacity: 0.35; cursor: not-allowed; }
  .ak-btn-ghost:focus-visible { outline: 2px solid ${C.goldText}; outline-offset: 2px; }

  /* ═══ TYPOGRAPHY HELPERS ════════════════════════════════════════════════════ */
  .ak-eyebrow {
    font-size: 10px; font-weight: 600; letter-spacing: 0.18em;
    text-transform: uppercase; color: ${C.muted};
    display: block; margin-bottom: 8px;
  }
  .ak-h1 {
    font-size: 26px; font-weight: 700; color: ${C.snow};
    letter-spacing: -0.025em; line-height: 1.18;
    font-family: 'Poppins', sans-serif;
    margin-bottom: 7px;
  }
  .ak-lead { font-size: 13px; color: ${C.muted}; line-height: 1.55; }
  .ak-label {
    display: block; margin-bottom: 7px;
    font-size: 11px; font-weight: 500; letter-spacing: 0.09em;
    text-transform: uppercase; color: ${C.muted};
  }

  /* ═══ MISC COMPONENTS ════════════════════════════════════════════════════════ */
  .ak-divider {
    display: flex; align-items: center; gap: 10px; margin: 2px 0;
  }
  .ak-divider hr { flex: 1; border: none; border-top: 1px solid ${C.wire}; }
  .ak-divider span {
    font-size: 10px; font-weight: 500; letter-spacing: 0.16em;
    text-transform: uppercase; color: ${C.subtle};
  }

  .ak-link-gold {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: inherit; font-weight: 500;
    color: ${C.goldText}; text-decoration: underline;
    text-decoration-color: rgba(212,175,55,0.3); text-underline-offset: 3px;
    transition: color 130ms, text-decoration-color 130ms;
  }
  .ak-link-gold:hover { color: #E8C94A; text-decoration-color: #E8C94A; }

  .ak-link-muted {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: 12px; color: ${C.muted};
    text-decoration: underline; text-decoration-color: transparent;
    text-underline-offset: 3px; transition: color 130ms;
  }
  .ak-link-muted:hover { color: ${C.snow}; }

  .ak-back {
    display: flex; align-items: center; gap: 7px;
    background: none; border: none; cursor: pointer;
    color: ${C.muted}; font-size: 12px; font-family: inherit;
    padding: 0; margin-bottom: 24px;
    transition: color 130ms;
  }
  .ak-back:hover { color: ${C.snow}; }

  .ak-rule {
    height: 1px;
    background: linear-gradient(90deg, transparent, ${C.wire} 30%, ${C.wire} 70%, transparent);
    margin: 16px 0 0;
  }

  .ak-err {
    font-size: 12px; color: #EF8080;
    padding: 9px 11px;
    background: rgba(185,28,28,0.10);
    border: 1px solid rgba(185,28,28,0.22);
    border-radius: 4px; letter-spacing: 0.01em;
  }

  .ak-icon-box {
    width: 42px; height: 42px; border-radius: 5px;
    display: flex; align-items: center; justify-content: center;
    margin-bottom: 18px;
    background: rgba(201,162,39,0.07);
    border: 1px solid rgba(201,162,39,0.18);
  }

  /* ═══ SPINNER ════════════════════════════════════════════════════════════════ */
  @keyframes ak-spin { to { transform: rotate(360deg); } }
  .ak-spin {
    width: 15px; height: 15px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.15);
    border-top-color: #fff; flex-shrink: 0;
    animation: ak-spin 0.65s linear infinite;
    display: inline-block;
  }

  /* ═══ ENTRANCE ═══════════════════════════════════════════════════════════════ */
  @keyframes ak-up {
    from { opacity: 0; transform: translateY(8px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .ak-in { animation: ak-up 0.30s cubic-bezier(0.22,1,0.36,1) both; }
`;

// ─── Primitives ────────────────────────────────────────────────────────────────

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

function Spin() {
  return <span className="ak-spin" />;
}

function Back({ onClick }: { onClick: () => void }) {
  return (
    <button className="ak-back" onClick={onClick} type="button">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      Back
    </button>
  );
}

function Or() {
  return (
    <div className="ak-divider">
      <hr /><span>or</span><hr />
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="ak-label">{label}</label>{children}</div>;
}

// ─── Brand panel ───────────────────────────────────────────────────────────────
function BrandPanel() {
  return (
    <div className="ak-brand">
      <div className="ak-brand-body">

        {/* Top — crest + wordmark */}
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <img
            src="/logos/crest.png" alt="Ananda College"
            style={{ width:44, height:44, objectFit:'contain', flexShrink:0,
              filter:'drop-shadow(0 2px 8px rgba(0,0,0,0.6))' }}
            draggable={false}
          />
          <div>
            <span style={{ display:'block', fontSize:9, fontWeight:600,
              letterSpacing:'0.22em', color:'rgba(201,162,39,0.6)',
              textTransform:'uppercase' }}>
              Ananda College
            </span>
            <span style={{ display:'block', fontSize:19, fontWeight:800,
              letterSpacing:'0.14em', color:C.snow,
              textTransform:'uppercase', fontFamily:'Poppins,sans-serif',
              lineHeight:1 }}>
              Karate
            </span>
          </div>
        </div>

        {/* Bottom — motto */}
        <div>
          <div style={{ width:24, height:1, background:C.goldText, opacity:0.5, marginBottom:12 }} />
          <p style={{ fontSize:10, fontWeight:500, letterSpacing:'0.20em',
            color:'rgba(201,162,39,0.45)', textTransform:'uppercase',
            lineHeight:2.2 }}>
            Strength<br />Discipline<br />Excellence
          </p>
        </div>
      </div>

      {/* Hero figure — large karate logo, atmospheric */}
      <div className="ak-hero-wrap">
        <img
          src="/logos/karate.png" alt=""
          aria-hidden className="ak-hero-img"
          draggable={false}
        />
      </div>
    </div>
  );
}

// ─── Mobile header ─────────────────────────────────────────────────────────────
function MobileHead() {
  return (
    <div className="ak-mhead">
      <img src="/logos/karate.png" alt="" aria-hidden className="ak-mhead-logo" draggable={false} />
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <img src="/logos/crest.png" alt="Ananda College" style={{ width:28, height:28, objectFit:'contain', flexShrink:0 }} draggable={false} />
        <div style={{ textAlign:'left' }}>
          <span style={{ display:'block', fontSize:9, fontWeight:600, letterSpacing:'0.20em',
            color:'rgba(201,162,39,0.55)', textTransform:'uppercase' }}>Ananda College</span>
          <span style={{ display:'block', fontSize:16, fontWeight:800, letterSpacing:'0.12em',
            color:C.snow, textTransform:'uppercase', fontFamily:'Poppins,sans-serif', lineHeight:1.1 }}>Karate</span>
        </div>
      </div>
    </div>
  );
}

// ─── Shell ─────────────────────────────────────────────────────────────────────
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

// ─── Splash ────────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <Shell>
      <MobileHead />
      <div style={{ display:'flex', flexDirection:'column', gap:12, paddingTop:8 }}>
        <div style={{ width:24, height:1, background:C.goldText, opacity:0.5 }} />
        <p style={{ fontSize:10, letterSpacing:'0.16em', color:C.muted, textTransform:'uppercase' }}>Loading</p>
        <div style={{ width:48, height:1, background:C.wire, overflow:'hidden' }}>
          <div style={{ height:'100%', background:C.goldText, animation:'splashBar 1.4s ease-in-out infinite' }} />
        </div>
        <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
      </div>
    </Shell>
  );
}

// ─── Login ──────────────────────────────────────────────────────────────────────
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
      if (er.message?.includes('Invalid login credentials')) {
        setErr('No account found with these details.'); setNotFound(true);
      } else setErr(er.message || 'Sign in failed. Please try again.');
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
      <MobileHead />

      {view === 'landing' && (
        <div key="a" className="ak-in">
          <div style={{ marginBottom:36 }}>
            <span className="ak-eyebrow">Member portal</span>
            <h1 className="ak-h1">Welcome back</h1>
            <p className="ak-lead">Sign in to your Ananda College Karate account</p>
          </div>

          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            {gErr && <p className="ak-err">{gErr}</p>}
            <button className="ak-btn-ghost" onClick={signInGoogle} disabled={gBusy}>
              {gBusy ? <Spin /> : <GoogleLogo />}
              Continue with Google
            </button>
            <Or />
            <button className="ak-btn-red" onClick={() => setView('email')}>
              Continue with email
            </button>
          </div>

          <div className="ak-rule" />
          <p style={{ marginTop:18, fontSize:13, color:C.muted, textAlign:'center' }}>
            No account?{' '}<button className="ak-link-gold" onClick={onShowSignUp}>Create one</button>
          </p>
        </div>
      )}

      {view === 'email' && (
        <div key="b" className="ak-in">
          <Back onClick={() => { setView('landing'); setErr(''); setNotFound(false); }} />
          <div style={{ marginBottom:30 }}>
            <h1 className="ak-h1" style={{ fontSize:22 }}>Sign in</h1>
            <p className="ak-lead">Enter your credentials to continue</p>
          </div>
          <form onSubmit={signInEmail} noValidate style={{ display:'flex', flexDirection:'column', gap:15 }}>
            <F label="Email">
              <input className="ak-input" type="email" value={email}
                onChange={e => setEmail(e.target.value)} autoCapitalize="none"
                autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </F>
            <F label="Password">
              <div style={{ position:'relative' }}>
                <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)} required autoComplete="current-password"
                  placeholder="••••••••"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  style={{ position:'absolute', right:0, top:0, bottom:0, width:40,
                    background:'none', border:'none', cursor:'pointer', color:C.muted,
                    display:'flex', alignItems:'center', justifyContent:'center',
                    transition:'color 130ms' }}
                  onMouseEnter={e => (e.currentTarget.style.color = C.snow)}
                  onMouseLeave={e => (e.currentTarget.style.color = C.muted)}
                >
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </F>
            {err && <p className="ak-err">{err}</p>}
            <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:2 }}>
              <button className="ak-btn-red" type="submit" disabled={busy}>
                {busy ? <><Spin /> Signing in…</> : 'Sign in'}
              </button>
              {notFound && (
                <button className="ak-btn-ghost" type="button" onClick={onShowSignUp}>
                  Create an account instead
                </button>
              )}
            </div>
            <p style={{ textAlign:'center', marginTop:4 }}>
              <button className="ak-link-muted" type="button"
                onClick={() => { setFEmail(email); setFErr(''); setView('forgot'); }}>
                Forgot your password?
              </button>
            </p>
          </form>
        </div>
      )}

      {view === 'forgot' && (
        <div key="c" className="ak-in">
          <Back onClick={() => { setView('email'); setFErr(''); }} />
          <div style={{ marginBottom:30 }}>
            <h1 className="ak-h1" style={{ fontSize:22 }}>Reset password</h1>
            <p className="ak-lead">We'll email you a reset link</p>
          </div>
          <form onSubmit={forgot} noValidate style={{ display:'flex', flexDirection:'column', gap:15 }}>
            <F label="Email">
              <input className="ak-input" type="email" value={fEmail}
                onChange={e => setFEmail(e.target.value)} autoCapitalize="none"
                autoComplete="email" required placeholder="you@example.com" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </F>
            {fErr && <p className="ak-err">{fErr}</p>}
            <button className="ak-btn-red" type="submit" disabled={fBusy}>
              {fBusy ? <><Spin /> Sending…</> : 'Send reset link'}
            </button>
          </form>
        </div>
      )}

      {view === 'sent' && (
        <div key="d" className="ak-in">
          <div className="ak-icon-box">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={C.goldText} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="4" width="20" height="16" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>
          <h1 className="ak-h1" style={{ fontSize:21, marginBottom:8 }}>Check your inbox</h1>
          <p className="ak-lead" style={{ marginBottom:24 }}>
            Reset link sent to <span style={{ color:C.snow, fontWeight:500 }}>{fEmail}</span>.
          </p>
          <button className="ak-btn-ghost" onClick={() => { setView('email'); setFEmail(''); }}>
            Back to sign in
          </button>
        </div>
      )}
    </Shell>
  );
}

// ─── Reset Password ─────────────────────────────────────────────────────────────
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
    <Shell><MobileHead />
      <div className="ak-in">
        <div className="ak-icon-box">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={C.goldText} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1 className="ak-h1" style={{ fontSize:21, marginBottom:7 }}>Password updated</h1>
        <p className="ak-lead" style={{ marginBottom:24 }}>You can now sign in with your new password.</p>
        <button className="ak-btn-red" onClick={onDone}>Continue to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell><MobileHead />
      <div className="ak-in">
        <div style={{ marginBottom:30 }}>
          <h1 className="ak-h1" style={{ fontSize:22 }}>New password</h1>
          <p className="ak-lead">Choose a strong password for your account</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display:'flex', flexDirection:'column', gap:15 }}>
          <F label="New password">
            <div style={{ position:'relative' }}>
              <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)} required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters"
              />
              <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                style={{ position:'absolute', right:0, top:0, bottom:0, width:40, background:'none', border:'none', cursor:'pointer', color:C.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </F>
          <F label="Confirm password">
            <input className="ak-input" type="password" value={pw2}
              onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
              placeholder="Re-enter password" style={{ paddingLeft:13, paddingRight:13 }}
            />
          </F>
          {err && <p className="ak-err">{err}</p>}
          <button className="ak-btn-red" type="submit" disabled={busy}>
            {busy ? <><Spin /> Updating…</> : 'Update password'}
          </button>
        </form>
      </div>
    </Shell>
  );
}

// ─── No Profile ────────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <Shell><MobileHead />
      <div className="ak-in">
        <div className="ak-icon-box">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={C.goldText} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h1 className="ak-h1" style={{ fontSize:20, marginBottom:8 }}>Account not activated</h1>
        <p className="ak-lead" style={{ marginBottom:4 }}>
          <span style={{ color:C.snow }}>{email}</span> is not linked to a member profile.
        </p>
        <p style={{ fontSize:13, color:C.subtle, marginBottom:28 }}>Contact your coach to activate your account.</p>
        <button className="ak-btn-ghost" onClick={onSignOut}>Sign out</button>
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
    <Shell><MobileHead />
      <div className="ak-in">
        <div className="ak-icon-box">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke={C.goldText} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h1 className="ak-h1" style={{ fontSize:21, marginBottom:7 }}>Account created</h1>
        <p className="ak-lead" style={{ marginBottom:24 }}>Your account has been created successfully.</p>
        <button className="ak-btn-red" onClick={onBackToLogin}>Go to Sign In</button>
      </div>
    </Shell>
  );

  return (
    <Shell>
      <MobileHead />

      {view === 'landing' && (
        <div key="x" className="ak-in">
          <div style={{ marginBottom:36 }}>
            <span className="ak-eyebrow">Member portal</span>
            <h1 className="ak-h1" style={{ fontSize:24 }}>Create account</h1>
            <p className="ak-lead">Join Ananda College Karate</p>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
            {gErr && <p className="ak-err">{gErr}</p>}
            <button className="ak-btn-ghost" onClick={signInGoogle} disabled={gBusy}>
              {gBusy ? <Spin /> : <GoogleLogo />}
              Continue with Google
            </button>
            <Or />
            <button className="ak-btn-red" onClick={() => setView('form')}>Continue with email</button>
          </div>
          <div className="ak-rule" />
          <p style={{ marginTop:18, fontSize:13, color:C.muted, textAlign:'center' }}>
            Already have an account?{' '}<button className="ak-link-gold" onClick={onBackToLogin}>Sign in</button>
          </p>
        </div>
      )}

      {view === 'form' && (
        <div key="y" className="ak-in">
          <Back onClick={() => { setView('landing'); setErr(''); }} />
          <div style={{ marginBottom:28 }}>
            <h1 className="ak-h1" style={{ fontSize:22 }}>Your details</h1>
            <p className="ak-lead">Fill in your information below</p>
          </div>
          <form onSubmit={signUp} noValidate style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <F label="Full name">
              <input className="ak-input" type="text" value={name} onChange={e => setName(e.target.value)}
                required placeholder="Your full name" autoComplete="name" autoFocus
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </F>
            <F label="Email">
              <input className="ak-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
                autoCapitalize="none" autoComplete="email" required placeholder="you@example.com"
                style={{ paddingLeft:13, paddingRight:13 }}
              />
            </F>
            <F label="Password">
              <div style={{ position:'relative' }}>
                <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)} required autoComplete="new-password"
                  placeholder="At least 6 characters"
                />
                <button type="button" onClick={() => setShowPw(v => !v)} tabIndex={-1}
                  style={{ position:'absolute', right:0, top:0, bottom:0, width:40, background:'none', border:'none', cursor:'pointer', color:C.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </F>
            <F label="Confirm password">
              <input className="ak-input" type="password" value={pw2}
                onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
                placeholder="Re-enter password" style={{ paddingLeft:13, paddingRight:13 }}
              />
            </F>
            {err && <p className="ak-err">{err}</p>}
            <button className="ak-btn-red" type="submit" disabled={busy} style={{ marginTop:4 }}>
              {busy ? <><Spin /> Creating…</> : 'Create account'}
            </button>
          </form>
        </div>
      )}
    </Shell>
  );
}
