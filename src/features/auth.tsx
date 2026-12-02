import React from 'react';
import { Eye, EyeOff } from '../icons';

/*
  Design reference: full-bleed cinematic mobile-first login.
  - Near-black ground with the karate logo as a large background figure
  - Top-left: crest + divider + wordmark
  - Top-right: faint 空手 kanji ghost text
  - Red accent line above heading
  - "Welcome back" with crimson accent on "back"
  - Bottom: Google (outline) / OR / Email (crimson fill) / gold link
  - Footer: brushstroke accent + motto strip
*/

const BG   = '#0A0A0A';
const RED  = '#CC1414';
const REDB = '#B01010';    // button hover
const GOLD = '#D4AF37';
const WHT  = '#F2ECE4';    // warm white
const MUT  = '#7A746E';
const SUB  = '#3A3632';

// ─── Global CSS ───────────────────────────────────────────────────────────────
const CSS = `
  .lk *, .lk *::before, .lk *::after {
    box-sizing: border-box; margin: 0; padding: 0;
  }

  /* ── Outer wrapper — always full-bleed single column ── */
  .lk {
    min-height: 100dvh;
    background: ${BG};
    display: flex; flex-direction: column;
    font-family: 'Inter', system-ui, sans-serif;
    position: relative; overflow: hidden;
  }

  /* ── Atmospheric background figure ── */
  /* The karate PNG (white bg) is used here as a large background figure.
     We desaturate + darken it via CSS filters and position it in the
     upper-center of the screen so only the dark silhouette reads through. */
  .lk-bgfig {
    position: absolute;
    top: 0; left: 50%; transform: translateX(-50%);
    width: min(100%, 480px);
    height: 62%;
    pointer-events: none; z-index: 0;
    display: flex; align-items: flex-start; justify-content: center;
    overflow: hidden;
  }
  .lk-bgfig img {
    width: 100%; height: 100%; object-fit: cover; object-position: top center;
    filter: grayscale(1) brightness(0.22) contrast(1.4);
    mix-blend-mode: lighten;
    opacity: 0.95;
    transform: scale(1.05);
  }

  /* ── Top gradient — fades background figure into black at bottom ── */
  .lk-topfade {
    position: absolute;
    top: 0; left: 0; right: 0; height: 100%;
    background: linear-gradient(
      180deg,
      rgba(10,10,10,0.08) 0%,
      rgba(10,10,10,0.00) 20%,
      rgba(10,10,10,0.00) 45%,
      rgba(10,10,10,0.75) 62%,
      rgba(10,10,10,0.97) 75%,
      rgba(10,10,10,1.00) 85%
    );
    pointer-events: none; z-index: 1;
  }

  /* ── Red left-edge paint strokes (top + bottom) ── */
  .lk-stroke-t {
    position: absolute; top: 0; left: 0;
    width: 14px; height: 42%;
    background: linear-gradient(180deg, #A00000 0%, #7A0000 40%, transparent 100%);
    clip-path: polygon(0 0, 100% 0, 85% 70%, 100% 100%, 0 100%);
    opacity: 0.75; pointer-events: none; z-index: 2;
  }
  .lk-stroke-b {
    position: absolute; bottom: 0; right: 0;
    width: 18px; height: 36%;
    background: linear-gradient(0deg, #9A0000 0%, #700000 50%, transparent 100%);
    clip-path: polygon(15% 0, 100% 0, 100% 100%, 0 100%, 20% 30%);
    opacity: 0.80; pointer-events: none; z-index: 2;
  }

  /* ── Kanji ghost — top right ── */
  .lk-kanji {
    position: absolute; top: 48px; right: 20px;
    font-size: clamp(72px, 18vw, 100px);
    font-weight: 900; line-height: 1;
    color: rgba(255,255,255,0.055);
    pointer-events: none; z-index: 2;
    letter-spacing: -0.02em;
    font-family: 'Poppins', 'Inter', sans-serif;
    user-select: none;
  }

  /* ── Page inner layout ── */
  .lk-inner {
    position: relative; z-index: 5;
    display: flex; flex-direction: column;
    min-height: 100dvh;
    padding: 0 28px;
    max-width: 480px; margin: 0 auto; width: 100%;
  }

  /* ── Header: crest + wordmark ── */
  .lk-header {
    display: flex; align-items: center; gap: 12px;
    padding-top: max(env(safe-area-inset-top), 20px);
    padding-top: max(env(safe-area-inset-top), 44px);
  }
  .lk-crest { width: 42px; height: 42px; object-fit: contain; flex-shrink: 0; }
  .lk-hdiv {
    width: 1px; height: 32px;
    background: rgba(255,255,255,0.22); flex-shrink: 0;
  }
  .lk-wm { display: flex; flex-direction: column; }
  .lk-wm-top {
    font-size: 9px; font-weight: 500; letter-spacing: 0.22em;
    text-transform: uppercase; color: rgba(255,255,255,0.55);
    line-height: 1;
  }
  .lk-wm-bot {
    font-size: 17px; font-weight: 800; letter-spacing: 0.16em;
    text-transform: uppercase; color: ${WHT};
    font-family: 'Poppins', sans-serif; line-height: 1.1;
  }

  /* ── Content block — pushed down ── */
  .lk-content {
    flex: 1;
    display: flex; flex-direction: column; justify-content: flex-end;
    padding-bottom: 28px;
  }

  /* ── Red accent bar ── */
  .lk-accentbar {
    width: 36px; height: 3px; background: ${RED};
    border-radius: 2px; margin-bottom: 20px;
  }

  /* ── Heading ── */
  .lk-h1 {
    font-size: clamp(32px, 9vw, 42px);
    font-weight: 800; line-height: 1.1; letter-spacing: -0.025em;
    color: ${WHT}; font-family: 'Poppins', sans-serif;
    margin-bottom: 10px;
  }
  .lk-h1 em {
    font-style: normal; color: ${RED};
  }

  .lk-lead {
    font-size: 14px; color: ${MUT};
    line-height: 1.6; letter-spacing: 0.01em;
    margin-bottom: 32px;
  }

  /* ── Buttons ── */
  .lk-btn-g {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 54px;
    border-radius: 10px;
    background: rgba(255,255,255,0.05);
    border: 1.5px solid rgba(255,255,255,0.14);
    color: ${WHT}; font-size: 15px; font-weight: 500;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, border-color 140ms, transform 100ms;
    margin-bottom: 16px;
  }
  .lk-btn-g:hover:not(:disabled) {
    background: rgba(255,255,255,0.09);
    border-color: rgba(255,255,255,0.22);
  }
  .lk-btn-g:active:not(:disabled) { transform: scale(0.985); }
  .lk-btn-g:disabled { opacity: 0.35; cursor: not-allowed; }
  .lk-btn-g:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }

  .lk-or {
    display: flex; align-items: center; gap: 12px;
    margin-bottom: 16px;
  }
  .lk-or hr { flex: 1; border: none; border-top: 1px solid rgba(255,255,255,0.10); }
  .lk-or span {
    font-size: 11px; font-weight: 600; letter-spacing: 0.18em;
    text-transform: uppercase; color: ${SUB};
  }

  .lk-btn-r {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 54px;
    border-radius: 10px; border: none;
    background: ${RED}; color: #fff;
    font-size: 15px; font-weight: 600;
    font-family: inherit; cursor: pointer;
    transition: background 140ms, transform 100ms;
    margin-bottom: 20px;
  }
  .lk-btn-r:hover:not(:disabled) { background: ${REDB}; }
  .lk-btn-r:active:not(:disabled) { transform: scale(0.985); }
  .lk-btn-r:disabled { opacity: 0.35; cursor: not-allowed; }
  .lk-btn-r:focus-visible { outline: 2px solid ${GOLD}; outline-offset: 2px; }

  /* ── Account link ── */
  .lk-acct {
    text-align: center; font-size: 13px; color: ${MUT};
    margin-bottom: 28px;
  }
  .lk-acct-link {
    background: none; border: none; padding: 0; cursor: pointer;
    color: ${GOLD}; font-size: 13px; font-weight: 500; font-family: inherit;
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: rgba(212,175,55,0.35);
    transition: color 130ms;
  }
  .lk-acct-link:hover { color: #E8C94A; text-decoration-color: #E8C94A; }

  /* ── Footer motto ── */
  .lk-footer {
    display: flex; align-items: center; gap: 10px;
    padding-bottom: max(env(safe-area-inset-bottom), 20px);
    margin-bottom: 8px;
  }
  .lk-footer hr { flex: 1; border: none; border-top: 1px solid rgba(255,255,255,0.08); }
  .lk-footer span {
    font-size: 9px; font-weight: 500; letter-spacing: 0.22em;
    text-transform: uppercase; color: rgba(255,255,255,0.22);
    white-space: nowrap;
  }

  /* ── Form screens (email, forgot) ── */
  /* On sub-views the background figure is hidden; ground is solid dark */
  .lk-form-wrap {
    flex: 1; display: flex; flex-direction: column; justify-content: center;
    padding: 32px 0;
  }
  .lk-h2 {
    font-size: 24px; font-weight: 700; letter-spacing: -0.02em;
    color: ${WHT}; font-family: 'Poppins', sans-serif;
    margin-bottom: 7px;
  }
  .lk-sub { font-size: 13px; color: ${MUT}; line-height: 1.6; margin-bottom: 28px; }

  /* Field label */
  .lk-label {
    display: block; font-size: 11px; font-weight: 500;
    letter-spacing: 0.08em; text-transform: uppercase;
    color: ${MUT}; margin-bottom: 7px;
  }

  /* Input */
  .lk-input {
    display: block; width: 100%; height: 50px;
    background: rgba(255,255,255,0.05);
    border: 1.5px solid rgba(255,255,255,0.10);
    border-radius: 8px;
    padding: 0 44px 0 14px;
    font-size: 15px; font-family: inherit;
    color: ${WHT}; letter-spacing: 0.01em;
    outline: none;
    transition: border-color 150ms, background 150ms;
    caret-color: ${GOLD}; color-scheme: dark;
  }
  .lk-input::placeholder { color: rgba(255,255,255,0.22); }
  .lk-input:hover { border-color: rgba(255,255,255,0.18); }
  .lk-input:focus { border-color: ${GOLD}; background: rgba(212,175,55,0.04); }
  .lk-input::selection { background: rgba(212,175,55,0.22); color: ${WHT}; }
  .lk-input:-webkit-autofill,
  .lk-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${WHT};
    -webkit-box-shadow: 0 0 0 1000px #111 inset;
    caret-color: ${GOLD}; transition: background-color 5000s;
  }

  /* Back button */
  .lk-back {
    display: flex; align-items: center; gap: 7px;
    background: none; border: none; cursor: pointer;
    color: ${MUT}; font-size: 12px; font-family: inherit;
    padding: 0; margin-bottom: 24px; transition: color 130ms;
  }
  .lk-back:hover { color: ${WHT}; }

  /* Error */
  .lk-err {
    font-size: 12px; color: #EF8080;
    padding: 9px 12px;
    background: rgba(185,28,28,0.10);
    border: 1px solid rgba(185,28,28,0.22);
    border-radius: 6px;
  }

  /* Icon box */
  .lk-ibox {
    width: 42px; height: 42px; border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    background: rgba(212,175,55,0.08);
    border: 1px solid rgba(212,175,55,0.18);
    margin-bottom: 18px;
  }

  /* Spinner */
  @keyframes lk-s { to { transform: rotate(360deg); } }
  .lk-spin {
    width: 15px; height: 15px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.14);
    border-top-color: #fff; flex-shrink: 0;
    animation: lk-s 0.65s linear infinite; display: inline-block;
  }

  /* Entrance */
  @keyframes lk-up {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .lk-in { animation: lk-up 0.28s cubic-bezier(0.22,1,0.36,1) both; }

  @media(prefers-reduced-motion: reduce) {
    .lk-in { animation: none; }
  }
`;

// ─── Google logo ──────────────────────────────────────────────────────────────
function GIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

// Email icon (envelope)
function EIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}

function Spin() { return <span className="lk-spin" />; }

function Back({ onClick }: { onClick(): void }) {
  return (
    <button className="lk-back" type="button" onClick={onClick}>
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      Back
    </button>
  );
}

function FRow({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="lk-label">{label}</label>{children}</div>;
}

// ─── Shared page chrome (background, strokes, etc.) ───────────────────────────
function PageBG({ showFig = true }: { showFig?: boolean }) {
  return (
    <>
      {/* Atmospheric karate figure in background */}
      {showFig && (
        <div className="lk-bgfig">
          <img src="/logos/karate.png" alt="" aria-hidden draggable={false} />
        </div>
      )}
      {/* Gradient that fades the figure into black */}
      <div className="lk-topfade" />
      {/* Red paint stroke accents */}
      <div className="lk-stroke-t" />
      <div className="lk-stroke-b" />
      {/* Faint kanji 空手 top-right */}
      <div className="lk-kanji" aria-hidden>空手</div>
    </>
  );
}

// ─── Top header (crest + wordmark) ───────────────────────────────────────────
function Header() {
  return (
    <div className="lk-header">
      <img src="/logos/crest.png" alt="Ananda College" className="lk-crest" draggable={false} />
      <div className="lk-hdiv" />
      <div className="lk-wm">
        <span className="lk-wm-top">Ananda College</span>
        <span className="lk-wm-bot">Karate</span>
      </div>
    </div>
  );
}

// ─── Footer motto ─────────────────────────────────────────────────────────────
function Footer() {
  return (
    <div className="lk-footer">
      <hr />
      <span>Discipline · Tradition · Excellence</span>
      <hr />
    </div>
  );
}

// ─── Splash ───────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <div className="lk">
      <style>{CSS}</style>
      <PageBG />
      <div className="lk-inner">
        <Header />
        <div className="lk-content">
          <div style={{ display:'flex', flexDirection:'column', gap: 12, marginBottom: 40 }}>
            <div style={{ width: 20, height: 1, background: GOLD, opacity: 0.5 }} />
            <p style={{ fontSize: 10, letterSpacing:'0.16em', color: MUT, textTransform:'uppercase' }}>Loading</p>
            <div style={{ width: 48, height: 1, background: 'rgba(255,255,255,0.1)', overflow:'hidden' }}>
              <div style={{ height:'100%', background: GOLD, animation:'splashBar 1.4s ease-in-out infinite' }} />
            </div>
            <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
          </div>
          <Footer />
        </div>
      </div>
    </div>
  );
}

// ─── Login ────────────────────────────────────────────────────────────────────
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
    <div className="lk">
      <style>{CSS}</style>
      <PageBG showFig={v === 'landing'} />

      <div className="lk-inner">
        <Header />

        {/* ── LANDING ── */}
        {v === 'landing' && (
          <div className="lk-content lk-in">
            <div className="lk-accentbar" />
            <h1 className="lk-h1">
              Welcome <em>back</em>
            </h1>
            <p className="lk-lead">
              Sign in to continue your<br />Ananda College Karate journey
            </p>

            {gErr && <p className="lk-err" style={{ marginBottom: 12 }}>{gErr}</p>}

            <button className="lk-btn-g" onClick={doGoogle} disabled={gBusy}>
              {gBusy ? <Spin /> : <GIcon />}
              Continue with Google
            </button>

            <div className="lk-or"><hr /><span>OR</span><hr /></div>

            <button className="lk-btn-r" onClick={() => setV('email')}>
              <EIcon />
              Continue with Email
            </button>

            <p className="lk-acct">
              No account? <button className="lk-acct-link" onClick={onShowSignUp}>Create one</button>
            </p>

            <Footer />
          </div>
        )}

        {/* ── EMAIL SIGN-IN ── */}
        {v === 'email' && (
          <div className="lk-form-wrap lk-in">
            <Back onClick={() => { setV('landing'); setErr(''); setNotFound(false); }} />
            <h2 className="lk-h2">Sign in</h2>
            <p className="lk-sub">Enter your credentials to continue</p>

            <form onSubmit={doEmail} noValidate style={{ display:'flex', flexDirection:'column', gap: 16 }}>
              <FRow label="Email">
                <input className="lk-input" type="email" value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoCapitalize="none" autoComplete="email"
                  required placeholder="you@example.com" autoFocus
                  style={{ paddingLeft: 14, paddingRight: 14 }}
                />
              </FRow>

              <FRow label="Password">
                <div style={{ position:'relative' }}>
                  <input className="lk-input" type={showPw ? 'text' : 'password'} value={pw}
                    onChange={e => setPw(e.target.value)}
                    required autoComplete="current-password" placeholder="••••••••"
                  />
                  <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    style={{
                      position:'absolute', right: 0, top: 0, bottom: 0, width: 44,
                      background:'none', border:'none', cursor:'pointer',
                      color: MUT, display:'flex', alignItems:'center', justifyContent:'center',
                      transition:'color 130ms'
                    }}
                    onMouseEnter={e => (e.currentTarget.style.color = WHT)}
                    onMouseLeave={e => (e.currentTarget.style.color = MUT)}
                  >
                    {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
              </FRow>

              {err && <p className="lk-err">{err}</p>}

              <div style={{ display:'flex', flexDirection:'column', gap: 9, marginTop: 4 }}>
                <button className="lk-btn-r" type="submit" disabled={busy}>
                  {busy ? <><Spin /> Signing in</> : 'Sign in'}
                </button>
                {notFound && (
                  <button className="lk-btn-g" type="button" onClick={onShowSignUp}>
                    Create an account instead
                  </button>
                )}
              </div>

              <p style={{ textAlign:'center', marginTop: 6 }}>
                <button className="lk-back" type="button" style={{ display:'inline-flex', margin: 0 }}
                  onClick={() => { setFEmail(email); setFErr(''); setV('forgot'); }}>
                  Forgot your password?
                </button>
              </p>
            </form>
          </div>
        )}

        {/* ── FORGOT PASSWORD ── */}
        {v === 'forgot' && (
          <div className="lk-form-wrap lk-in">
            <Back onClick={() => { setV('email'); setFErr(''); }} />
            <h2 className="lk-h2">Reset password</h2>
            <p className="lk-sub">We'll email you a link to reset your password</p>

            <form onSubmit={doForgot} noValidate style={{ display:'flex', flexDirection:'column', gap: 16 }}>
              <FRow label="Email">
                <input className="lk-input" type="email" value={fEmail}
                  onChange={e => setFEmail(e.target.value)}
                  autoCapitalize="none" autoComplete="email"
                  required placeholder="you@example.com" autoFocus
                  style={{ paddingLeft: 14, paddingRight: 14 }}
                />
              </FRow>
              {fErr && <p className="lk-err">{fErr}</p>}
              <button className="lk-btn-r" type="submit" disabled={fBusy}>
                {fBusy ? <><Spin /> Sending</> : 'Send reset link'}
              </button>
            </form>
          </div>
        )}

        {/* ── RESET LINK SENT ── */}
        {v === 'sent' && (
          <div className="lk-form-wrap lk-in">
            <div className="lk-ibox">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="4" width="20" height="16" rx="2"/>
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
              </svg>
            </div>
            <h2 className="lk-h2">Check your inbox</h2>
            <p className="lk-sub">
              Reset link sent to <span style={{ color: WHT, fontWeight: 500 }}>{fEmail}</span>. Check your email and follow the instructions.
            </p>
            <button className="lk-btn-g" onClick={() => { setV('email'); setFEmail(''); }}>
              Back to sign in
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Reset Password ───────────────────────────────────────────────────────────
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
    <div className="lk"><style>{CSS}</style><PageBG showFig={false} />
      <div className="lk-inner">
        <Header />
        <div className="lk-form-wrap lk-in">
          <div className="lk-ibox">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="lk-h2">Password updated</h2>
          <p className="lk-sub">You can now sign in with your new password.</p>
          <button className="lk-btn-r" onClick={onDone}>Continue to Sign In</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lk"><style>{CSS}</style><PageBG showFig={false} />
      <div className="lk-inner">
        <Header />
        <div className="lk-form-wrap lk-in">
          <h2 className="lk-h2">New password</h2>
          <p className="lk-sub">Choose a strong password for your account</p>
          <form onSubmit={submit} noValidate style={{ display:'flex', flexDirection:'column', gap: 16 }}>
            <FRow label="New password">
              <div style={{ position:'relative' }}>
                <input className="lk-input" type={showPw ? 'text' : 'password'} value={pw}
                  onChange={e => setPw(e.target.value)} required autoFocus autoComplete="new-password"
                  placeholder="At least 6 characters"
                />
                <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                  style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 44, background:'none', border:'none', cursor:'pointer', color: MUT, display:'flex', alignItems:'center', justifyContent:'center' }}>
                  {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                </button>
              </div>
            </FRow>
            <FRow label="Confirm password">
              <input className="lk-input" type="password" value={pw2}
                onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
                placeholder="Re-enter password" style={{ paddingLeft: 14, paddingRight: 14 }}
              />
            </FRow>
            {err && <p className="lk-err">{err}</p>}
            <button className="lk-btn-r" type="submit" disabled={busy}>
              {busy ? <><Spin /> Updating</> : 'Update password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// ─── No Profile ───────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <div className="lk"><style>{CSS}</style><PageBG showFig={false} />
      <div className="lk-inner">
        <Header />
        <div className="lk-form-wrap lk-in">
          <div className="lk-ibox">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <h2 className="lk-h2">Account not activated</h2>
          <p className="lk-sub">
            <span style={{ color: WHT }}>{email}</span> is not linked to a member profile. Contact your coach to activate your account.
          </p>
          <button className="lk-btn-g" onClick={onSignOut}>Sign out</button>
        </div>
      </div>
    </div>
  );
}

// ─── Sign Up ──────────────────────────────────────────────────────────────────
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
    <div className="lk"><style>{CSS}</style><PageBG showFig={false} />
      <div className="lk-inner">
        <Header />
        <div className="lk-form-wrap lk-in">
          <div className="lk-ibox">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"/>
            </svg>
          </div>
          <h2 className="lk-h2">Account created</h2>
          <p className="lk-sub">Your account has been created successfully.</p>
          <button className="lk-btn-r" onClick={onBackToLogin}>Go to Sign In</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="lk"><style>{CSS}</style><PageBG showFig={view === 'landing'} />
      <div className="lk-inner">
        <Header />

        {view === 'landing' && (
          <div className="lk-content lk-in">
            <div className="lk-accentbar" />
            <h1 className="lk-h1">Create <em>account</em></h1>
            <p className="lk-lead">
              Join the Ananda College<br />Karate community
            </p>

            {gErr && <p className="lk-err" style={{ marginBottom: 12 }}>{gErr}</p>}

            <button className="lk-btn-g" onClick={doGoogle} disabled={gBusy}>
              {gBusy ? <Spin /> : <GIcon />}
              Continue with Google
            </button>

            <div className="lk-or"><hr /><span>OR</span><hr /></div>

            <button className="lk-btn-r" onClick={() => setView('form')}>
              <EIcon />
              Continue with Email
            </button>

            <p className="lk-acct">
              Already have an account? <button className="lk-acct-link" onClick={onBackToLogin}>Sign in</button>
            </p>

            <Footer />
          </div>
        )}

        {view === 'form' && (
          <div className="lk-form-wrap lk-in">
            <Back onClick={() => { setView('landing'); setErr(''); }} />
            <h2 className="lk-h2">Your details</h2>
            <p className="lk-sub">Fill in your information below</p>

            <form onSubmit={doSignUp} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
              <FRow label="Full name">
                <input className="lk-input" type="text" value={name}
                  onChange={e => setName(e.target.value)} required placeholder="Your full name"
                  autoComplete="name" autoFocus style={{ paddingLeft: 14, paddingRight: 14 }}
                />
              </FRow>
              <FRow label="Email">
                <input className="lk-input" type="email" value={email}
                  onChange={e => setEmail(e.target.value)} autoCapitalize="none"
                  autoComplete="email" required placeholder="you@example.com"
                  style={{ paddingLeft: 14, paddingRight: 14 }}
                />
              </FRow>
              <FRow label="Password">
                <div style={{ position:'relative' }}>
                  <input className="lk-input" type={showPw ? 'text' : 'password'} value={pw}
                    onChange={e => setPw(e.target.value)} required autoComplete="new-password"
                    placeholder="At least 6 characters"
                  />
                  <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                    style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 44, background:'none', border:'none', cursor:'pointer', color: MUT, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
              </FRow>
              <FRow label="Confirm password">
                <input className="lk-input" type="password" value={pw2}
                  onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
                  placeholder="Re-enter password" style={{ paddingLeft: 14, paddingRight: 14 }}
                />
              </FRow>
              {err && <p className="lk-err">{err}</p>}
              <button className="lk-btn-r" type="submit" disabled={busy} style={{ marginTop: 4 }}>
                {busy ? <><Spin /> Creating account</> : 'Create account'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
