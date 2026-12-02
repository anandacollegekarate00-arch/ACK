import React from 'react';
import { Eye, EyeOff } from '../icons';

/*
  ACK Login — Athletic Heritage × Soft Sky Blue
  Composition: deep navy hero panel (top 42%) → overlapping white card (bottom)
  - ananda.png (white-on-transparent) used on navy hero — no white box
  - Card overlaps hero by 28px with 24px top-left/right radius
  - Footer pinned to screen bottom
  Colour: #245477 navy hero · #F0F6FB page · #FFFFFF card
*/

const T = {
  page:   '#F0F6FB',
  hero:   '#1A3D54',   // deep navy — slightly richer than #245477 alone
  card:   '#FFFFFF',
  pale:   '#E3F0F8',
  blue:   '#397BAA',
  deep:   '#245477',
  gold:   '#C5A467',
  text:   '#263746',
  muted:  '#718096',
  border: '#DFE8EF',
  err:    '#C65353',
};

const CSS = `
  .ak *, .ak *::before, .ak *::after {
    box-sizing: border-box; margin: 0; padding: 0;
  }

  /* ── Page shell ── */
  .ak {
    min-height: 100dvh;
    background: ${T.page};
    display: flex; flex-direction: column; align-items: center;
    font-family: -apple-system, 'Inter', system-ui, sans-serif;
    overflow-x: hidden;
  }

  /* ── Single-column, max 430px ── */
  .ak-col {
    width: 100%; max-width: 430px;
    min-height: 100dvh;
    display: flex; flex-direction: column;
    position: relative;
  }

  /* ══════════════════════════════════════════════════════
     HERO — deep navy athletic panel
     Height: 42vh on mobile, min 220px, max 320px
  ══════════════════════════════════════════════════════ */
  .ak-hero {
    background: ${T.hero};
    min-height: 220px;
    height: 42vh;
    max-height: 320px;
    flex-shrink: 0;
    position: relative;
    overflow: hidden;
    padding-top: max(env(safe-area-inset-top), 20px);
  }

  /* Subtle pale-blue radial — depth without noise */
  .ak-hero::before {
    content: '';
    position: absolute; inset: 0; pointer-events: none;
    background: radial-gradient(ellipse 90% 70% at 50% 110%,
      rgba(57,123,170,0.22) 0%, transparent 65%);
  }

  /* Thin gold accent stripe along the bottom of the hero */
  .ak-hero::after {
    content: '';
    position: absolute; bottom: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg,
      transparent 0%,
      ${T.gold} 20%,
      ${T.gold} 80%,
      transparent 100%);
    opacity: 0.55;
  }

  /* ── Top bar: crest + wordmark ── */
  .ak-hero-top {
    position: relative; z-index: 2;
    display: flex; align-items: center; gap: 10px;
    padding: 14px 20px 0;
  }
  .ak-hero-crest {
    width: 36px; height: 36px; object-fit: contain; flex-shrink: 0;
  }
  .ak-hero-wm { display: flex; flex-direction: column; }
  .ak-hero-wm-top {
    font-size: 8px; font-weight: 500; letter-spacing: 0.20em;
    text-transform: uppercase; color: rgba(255,255,255,0.55); line-height: 1;
  }
  .ak-hero-wm-name {
    font-size: 15px; font-weight: 800; letter-spacing: 0.10em;
    text-transform: uppercase; color: #fff; line-height: 1.1;
  }

  /* ── Large white karate silhouette ── */
  .ak-hero-fig {
    position: absolute;
    bottom: -4px; left: 50%; transform: translateX(-50%);
    height: 88%; width: auto;
    pointer-events: none; z-index: 1;
    display: flex; align-items: flex-end;
  }
  .ak-hero-fig img {
    height: 100%; width: auto;
    object-fit: contain;
    opacity: 0.92;
    /* ananda.png is white-on-transparent — renders cleanly on navy */
    filter: drop-shadow(0 2px 16px rgba(0,0,0,0.30));
  }

  /* ══════════════════════════════════════════════════════
     CARD — overlaps hero by 28px, curved top edge
  ══════════════════════════════════════════════════════ */
  .ak-card-outer {
    flex: 1;
    background: ${T.page};
    display: flex; flex-direction: column;
    margin-top: -28px;        /* overlap the hero */
  }

  .ak-card {
    background: ${T.card};
    border-radius: 24px 24px 0 0;
    padding: 28px 24px 24px;
    box-shadow:
      0 -2px 12px rgba(26,61,84,0.10),
      0 1px 0 rgba(255,255,255,0.8) inset;
    border-top: 1px solid rgba(26,61,84,0.07);
  }

  /* ── Card heading ── */
  .ak-ch { margin-bottom: 22px; }
  .ak-h1 {
    font-size: 23px; font-weight: 700; color: ${T.text};
    letter-spacing: -0.025em; line-height: 1.2; margin-bottom: 4px;
  }
  .ak-lead { font-size: 14px; color: ${T.muted}; line-height: 1.5; }

  /* ── Buttons ── */
  .ak-btn-g {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.card}; border: 1.5px solid ${T.border}; border-radius: 12px;
    color: ${T.text}; font-size: 15px; font-weight: 500; font-family: inherit;
    cursor: pointer; transition: background 140ms, border-color 140ms, transform 100ms;
  }
  .ak-btn-g:hover:not(:disabled) { background: ${T.pale}; border-color: #C6DAEA; }
  .ak-btn-g:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-g:disabled { opacity: 0.4; cursor: not-allowed; }
  .ak-btn-g:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  .ak-btn-p {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.deep}; border: none; border-radius: 12px;
    color: #fff; font-size: 15px; font-weight: 600; font-family: inherit;
    cursor: pointer;
    transition: background 140ms, box-shadow 140ms, transform 100ms;
    box-shadow: 0 2px 10px rgba(36,84,119,0.24);
  }
  .ak-btn-p:hover:not(:disabled) { background: #1E4668; box-shadow: 0 4px 16px rgba(36,84,119,0.34); }
  .ak-btn-p:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-p:disabled { opacity: 0.4; cursor: not-allowed; }
  .ak-btn-p:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  .ak-btn-s {
    display: flex; align-items: center; justify-content: center; gap: 10px;
    width: 100%; height: 50px;
    background: ${T.pale}; border: 1.5px solid #C6DAEA; border-radius: 12px;
    color: ${T.deep}; font-size: 15px; font-weight: 500; font-family: inherit;
    cursor: pointer; transition: background 140ms, transform 100ms;
  }
  .ak-btn-s:hover:not(:disabled) { background: #D4E9F4; }
  .ak-btn-s:active:not(:disabled) { transform: scale(0.985); }
  .ak-btn-s:disabled { opacity: 0.4; cursor: not-allowed; }
  .ak-btn-s:focus-visible { outline: 2px solid ${T.blue}; outline-offset: 2px; }

  /* ── Divider ── */
  .ak-or { display: flex; align-items: center; gap: 10px; margin: 6px 0; }
  .ak-or hr { flex: 1; border: none; border-top: 1px solid ${T.border}; }
  .ak-or span {
    font-size: 11px; font-weight: 500; letter-spacing: 0.12em;
    text-transform: uppercase; color: ${T.muted};
  }

  /* ── Field ── */
  .ak-label {
    display: block; font-size: 12px; font-weight: 500;
    letter-spacing: 0.04em; color: ${T.text}; margin-bottom: 7px;
  }
  .ak-input {
    display: block; width: 100%; height: 48px;
    background: ${T.pale}; border: 1.5px solid ${T.border}; border-radius: 10px;
    padding: 0 42px 0 14px; font-size: 15px; font-family: inherit;
    color: ${T.text}; outline: none;
    transition: border-color 150ms, background 150ms, box-shadow 150ms;
    caret-color: ${T.blue};
  }
  .ak-input::placeholder { color: #9FB7C8; }
  .ak-input:hover { border-color: #BACED9; }
  .ak-input:focus {
    border-color: ${T.blue}; background: ${T.card};
    box-shadow: 0 0 0 3px rgba(57,123,170,0.14);
  }
  .ak-input::selection { background: rgba(57,123,170,0.18); }
  .ak-input:-webkit-autofill, .ak-input:-webkit-autofill:focus {
    -webkit-text-fill-color: ${T.text};
    -webkit-box-shadow: 0 0 0 1000px ${T.pale} inset;
    caret-color: ${T.blue}; transition: background-color 5000s;
  }

  /* ── Misc ── */
  .ak-back {
    display: inline-flex; align-items: center; gap: 6px;
    background: none; border: none; cursor: pointer;
    color: ${T.muted}; font-size: 13px; font-family: inherit;
    padding: 0; margin-bottom: 20px; transition: color 130ms;
  }
  .ak-back:hover { color: ${T.deep}; }

  .ak-acct { text-align: center; font-size: 14px; color: ${T.muted}; margin-top: 18px; }
  .ak-acct-link {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: 14px; font-weight: 500; color: ${T.blue};
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: rgba(57,123,170,0.35);
    transition: color 130ms, text-decoration-color 130ms;
  }
  .ak-acct-link:hover { color: ${T.deep}; text-decoration-color: ${T.deep}; }

  .ak-forgot {
    background: none; border: none; padding: 0; cursor: pointer;
    font-family: inherit; font-size: 13px; color: ${T.muted};
    text-decoration: underline; text-underline-offset: 3px;
    text-decoration-color: transparent; transition: color 130ms;
    display: block; text-align: center; margin-top: 14px;
  }
  .ak-forgot:hover { color: ${T.blue}; }

  .ak-err {
    font-size: 13px; color: ${T.err}; padding: 10px 13px;
    background: rgba(198,83,83,0.07); border: 1px solid rgba(198,83,83,0.18);
    border-radius: 8px; line-height: 1.5;
  }

  .ak-ibox {
    width: 52px; height: 52px; border-radius: 13px;
    display: flex; align-items: center; justify-content: center;
    background: ${T.pale}; border: 1.5px solid #C6DAEA; margin-bottom: 18px;
  }

  /* ── Page footer — below the card, page bg ── */
  .ak-footer {
    background: ${T.page};
    display: flex; align-items: center; gap: 10px;
    padding: 14px 24px max(env(safe-area-inset-bottom), 16px);
  }
  .ak-footer hr { flex: 1; border: none; border-top: 1px solid ${T.border}; }
  .ak-footer-t {
    font-size: 10px; font-weight: 500; letter-spacing: 0.18em;
    text-transform: uppercase; color: ${T.muted}; opacity: 0.6; white-space: nowrap;
  }

  /* ── Sub-view shell (email/forgot/etc) — no hero, plain light bg ── */
  .ak-sub {
    min-height: 100dvh;
    background: ${T.page};
    display: flex; flex-direction: column; align-items: center;
    font-family: -apple-system, 'Inter', system-ui, sans-serif;
    padding: max(env(safe-area-inset-top), 32px) 20px
             max(env(safe-area-inset-bottom), 20px);
  }
  .ak-sub-inner {
    width: 100%; max-width: 390px; flex: 1;
    display: flex; flex-direction: column; justify-content: center;
  }
  .ak-sub-card {
    background: ${T.card};
    border-radius: 18px;
    padding: 28px 24px 24px;
    box-shadow: 0 1px 3px rgba(26,61,84,0.06), 0 6px 20px rgba(26,61,84,0.08);
    border: 1px solid ${T.border};
  }
  .ak-sub-footer {
    display: flex; align-items: center; gap: 10px; margin-top: 20px;
  }
  .ak-sub-footer hr { flex: 1; border: none; border-top: 1px solid ${T.border}; }

  /* ── Spinner ── */
  @keyframes ak-s { to { transform: rotate(360deg); } }
  .ak-spin {
    width: 15px; height: 15px; border-radius: 50%;
    border: 2px solid rgba(255,255,255,0.3); border-top-color: #fff;
    flex-shrink: 0; animation: ak-s 0.65s linear infinite; display: inline-block;
  }
  .ak-spin-dk { border-color: rgba(36,84,119,0.2); border-top-color: ${T.deep}; }

  /* ── Entrance ── */
  @keyframes ak-up { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:translateY(0); } }
  .ak-anim { animation: ak-up 0.26s cubic-bezier(0.22,1,0.36,1) both; }
  @media(prefers-reduced-motion:reduce) { .ak-anim { animation:none; } }

  /* ── Desktop: cap and centre ── */
  @media(min-width:640px) {
    .ak { justify-content: center; padding: 32px 20px; }
    .ak-col { min-height: unset; border-radius: 24px; overflow: hidden; box-shadow: 0 8px 48px rgba(26,61,84,0.14); }
    .ak-hero { max-height: 280px; }
    .ak-card { border-radius: 0; }
    .ak-sub { justify-content: center; padding: 48px 20px; }
  }
`;

// ─── Primitives ───────────────────────────────────────────────────────────────

function G() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function EI() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="4" width="20" height="16" rx="2"/>
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
    </svg>
  );
}

function Spin({ dk = false }: { dk?: boolean }) {
  return <span className={`ak-spin${dk ? ' ak-spin-dk' : ''}`} />;
}

function Back({ onClick }: { onClick(): void }) {
  return (
    <button className="ak-back" type="button" onClick={onClick}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M19 12H5M12 5l-7 7 7 7"/>
      </svg>
      Back
    </button>
  );
}

function Or() { return <div className="ak-or"><hr /><span>or</span><hr /></div>; }

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><label className="ak-label">{label}</label>{children}</div>;
}

// ─── Hero panel ───────────────────────────────────────────────────────────────
function Hero() {
  return (
    <div className="ak-hero">
      {/* Top bar: crest + wordmark */}
      <div className="ak-hero-top">
        <img src="/logos/crest.png" alt="Ananda College" className="ak-hero-crest" draggable={false} />
        <div className="ak-hero-wm">
          <span className="ak-hero-wm-top">Ananda College</span>
          <span className="ak-hero-wm-name">Karate</span>
        </div>
      </div>
      {/* White karate silhouette — ananda.png is white-on-transparent */}
      <div className="ak-hero-fig">
        <img src="/logos/ananda.png" alt="" aria-hidden draggable={false} />
      </div>
    </div>
  );
}

// ─── Footer strip ─────────────────────────────────────────────────────────────
function Footer() {
  return (
    <div className="ak-footer">
      <hr />
      <span className="ak-footer-t">Discipline · Tradition · Excellence</span>
      <hr />
    </div>
  );
}

// ─── Sub-view shell (no hero — email form, forgot, success) ───────────────────
function SubShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="ak-sub">
      <style>{CSS}</style>
      <div className="ak-sub-inner">
        {children}
        <div className="ak-sub-footer">
          <hr />
          <span style={{ fontSize: 10, fontWeight: 500, letterSpacing:'0.18em', textTransform:'uppercase', color: T.muted, opacity: 0.6, whiteSpace:'nowrap' }}>
            Discipline · Tradition · Excellence
          </span>
          <hr />
        </div>
      </div>
    </div>
  );
}

// ─── Splash ───────────────────────────────────────────────────────────────────
export function SplashScreen() {
  return (
    <div className="ak">
      <style>{CSS}</style>
      <div className="ak-col">
        <Hero />
        <div className="ak-card-outer">
          <div className="ak-card">
            <div style={{ display:'flex', flexDirection:'column', alignItems:'center', gap: 14, padding:'8px 0' }}>
              <div style={{ width: 24, height: 2, background: T.gold, borderRadius: 1, opacity: 0.65 }} />
              <p style={{ fontSize: 11, letterSpacing:'0.14em', color: T.muted, textTransform:'uppercase' }}>Loading</p>
              <div style={{ width: 48, height: 2, background: T.border, borderRadius: 1, overflow:'hidden' }}>
                <div style={{ height:'100%', background: T.blue, borderRadius: 1, animation:'splashBar 1.4s ease-in-out infinite' }} />
              </div>
            </div>
          </div>
          <Footer />
        </div>
      </div>
      <style>{`@keyframes splashBar{0%{width:0}60%{width:85%}100%{width:100%;opacity:0}}`}</style>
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

  // Sub-views use the plain shell
  if (v === 'email') return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <Back onClick={() => { setV('landing'); setErr(''); setNotFound(false); }} />
        <div className="ak-ch" style={{ marginBottom: 22 }}>
          <h1 className="ak-h1" style={{ fontSize: 22 }}>Sign in</h1>
          <p className="ak-lead">Enter your credentials to continue</p>
        </div>
        <form onSubmit={doEmail} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
          <F label="Email">
            <input className="ak-input" type="email" value={email}
              onChange={e => setEmail(e.target.value)} autoCapitalize="none"
              autoComplete="email" required placeholder="you@example.com" autoFocus
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          <F label="Password">
            <div style={{ position:'relative' }}>
              <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)} required autoComplete="current-password"
                placeholder="••••••••"
              />
              <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 42,
                  background:'none', border:'none', cursor:'pointer', color: T.muted,
                  display:'flex', alignItems:'center', justifyContent:'center', transition:'color 130ms' }}
                onMouseEnter={e => (e.currentTarget.style.color = T.deep)}
                onMouseLeave={e => (e.currentTarget.style.color = T.muted)}
              >
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </F>
          {err && <p className="ak-err">{err}</p>}
          <div style={{ display:'flex', flexDirection:'column', gap: 8, marginTop: 2 }}>
            <button className="ak-btn-p" type="submit" disabled={busy}>
              {busy ? <Spin /> : 'Sign in'}
            </button>
            {notFound && (
              <button className="ak-btn-s" type="button" onClick={onShowSignUp}>
                Create an account instead
              </button>
            )}
          </div>
          <button className="ak-forgot" type="button"
            onClick={() => { setFEmail(email); setFErr(''); setV('forgot'); }}>
            Forgot your password?
          </button>
        </form>
      </div>
    </SubShell>
  );

  if (v === 'forgot') return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <Back onClick={() => { setV('email'); setFErr(''); }} />
        <div className="ak-ch" style={{ marginBottom: 22 }}>
          <h1 className="ak-h1" style={{ fontSize: 22 }}>Reset password</h1>
          <p className="ak-lead">We'll send a reset link to your inbox</p>
        </div>
        <form onSubmit={doForgot} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
          <F label="Email">
            <input className="ak-input" type="email" value={fEmail}
              onChange={e => setFEmail(e.target.value)} autoCapitalize="none"
              autoComplete="email" required placeholder="you@example.com" autoFocus
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          {fErr && <p className="ak-err">{fErr}</p>}
          <button className="ak-btn-p" type="submit" disabled={fBusy}>
            {fBusy ? <Spin /> : 'Send reset link'}
          </button>
        </form>
      </div>
    </SubShell>
  );

  if (v === 'sent') return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <div className="ak-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="2" y="4" width="20" height="16" rx="2"/>
            <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Check your inbox</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
          Reset link sent to <span style={{ color: T.text, fontWeight: 500 }}>{fEmail}</span>. Follow the instructions in the email.
        </p>
        <button className="ak-btn-s" onClick={() => { setV('email'); setFEmail(''); }}>Back to sign in</button>
      </div>
    </SubShell>
  );

  // Landing view — hero + overlapping card
  return (
    <div className="ak">
      <style>{CSS}</style>
      <div className="ak-col">
        <Hero />
        <div className="ak-card-outer">
          <div className="ak-card ak-anim">
            <div className="ak-ch">
              <h1 className="ak-h1">Welcome back</h1>
              <p className="ak-lead">Sign in to your member account</p>
            </div>
            {gErr && <p className="ak-err" style={{ marginBottom: 14 }}>{gErr}</p>}
            <div style={{ display:'flex', flexDirection:'column', gap: 10 }}>
              <button className="ak-btn-g" onClick={doGoogle} disabled={gBusy}>
                {gBusy ? <Spin dk /> : <G />}
                Continue with Google
              </button>
              <Or />
              <button className="ak-btn-p" onClick={() => setV('email')}>
                <EI />
                Continue with Email
              </button>
            </div>
            <p className="ak-acct">
              No account? <button className="ak-acct-link" onClick={onShowSignUp}>Create one</button>
            </p>
          </div>
          <Footer />
        </div>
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
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <div className="ak-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Password updated</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>Your new password is set. You can now sign in.</p>
        <button className="ak-btn-p" onClick={onDone}>Continue to Sign In</button>
      </div>
    </SubShell>
  );

  return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <div style={{ marginBottom: 22 }}>
          <h1 className="ak-h1" style={{ fontSize: 22 }}>New password</h1>
          <p className="ak-lead">Choose a strong password for your account</p>
        </div>
        <form onSubmit={submit} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
          <F label="New password">
            <div style={{ position:'relative' }}>
              <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)} required autoFocus autoComplete="new-password"
                placeholder="At least 6 characters"
              />
              <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 42, background:'none', border:'none', cursor:'pointer', color: T.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </F>
          <F label="Confirm password">
            <input className="ak-input" type="password" value={pw2}
              onChange={e => setPw2(e.target.value)} required autoComplete="new-password"
              placeholder="Re-enter password" style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          {err && <p className="ak-err">{err}</p>}
          <button className="ak-btn-p" type="submit" disabled={busy}>
            {busy ? <Spin /> : 'Update password'}
          </button>
        </form>
      </div>
    </SubShell>
  );
}

// ─── No Profile ───────────────────────────────────────────────────────────────
export function NoProfileScreen({ email, onSignOut }) {
  return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <div className="ak-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Account not activated</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 4 }}>
          <span style={{ color: T.text, fontWeight: 500 }}>{email}</span> is not linked to a member profile.
        </p>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>
          Contact your coach to activate your account.
        </p>
        <button className="ak-btn-s" onClick={onSignOut}>Sign out</button>
      </div>
    </SubShell>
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
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <div className="ak-ibox">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={T.blue} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: T.text, marginBottom: 8, letterSpacing:'-0.015em' }}>Account created</h2>
        <p style={{ fontSize: 14, color: T.muted, lineHeight: 1.6, marginBottom: 24 }}>Your account has been created successfully.</p>
        <button className="ak-btn-p" onClick={onBackToLogin}>Go to Sign In</button>
      </div>
    </SubShell>
  );

  if (view === 'landing') return (
    <div className="ak">
      <style>{CSS}</style>
      <div className="ak-col">
        <Hero />
        <div className="ak-card-outer">
          <div className="ak-card ak-anim">
            <div className="ak-ch">
              <h1 className="ak-h1">Create account</h1>
              <p className="ak-lead">Join Ananda College Karate</p>
            </div>
            {gErr && <p className="ak-err" style={{ marginBottom: 14 }}>{gErr}</p>}
            <div style={{ display:'flex', flexDirection:'column', gap: 10 }}>
              <button className="ak-btn-g" onClick={doGoogle} disabled={gBusy}>
                {gBusy ? <Spin dk /> : <G />}
                Continue with Google
              </button>
              <Or />
              <button className="ak-btn-p" onClick={() => setView('form')}>
                <EI />
                Continue with Email
              </button>
            </div>
            <p className="ak-acct">
              Already have an account? <button className="ak-acct-link" onClick={onBackToLogin}>Sign in</button>
            </p>
          </div>
          <Footer />
        </div>
      </div>
    </div>
  );

  return (
    <SubShell>
      <div className="ak-sub-card ak-anim">
        <Back onClick={() => { setView('landing'); setErr(''); }} />
        <div style={{ marginBottom: 22 }}>
          <h1 className="ak-h1" style={{ fontSize: 22 }}>Your details</h1>
          <p className="ak-lead">Fill in your information below</p>
        </div>
        <form onSubmit={doSignUp} noValidate style={{ display:'flex', flexDirection:'column', gap: 14 }}>
          <F label="Full name">
            <input className="ak-input" type="text" value={name} onChange={e => setName(e.target.value)}
              required placeholder="Your full name" autoComplete="name" autoFocus
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          <F label="Email">
            <input className="ak-input" type="email" value={email} onChange={e => setEmail(e.target.value)}
              autoCapitalize="none" autoComplete="email" required placeholder="you@example.com"
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          <F label="Password">
            <div style={{ position:'relative' }}>
              <input className="ak-input" type={showPw ? 'text' : 'password'} value={pw}
                onChange={e => setPw(e.target.value)} required autoComplete="new-password"
                placeholder="At least 6 characters"
              />
              <button type="button" onClick={() => setShowPw(s => !s)} tabIndex={-1}
                style={{ position:'absolute', right: 0, top: 0, bottom: 0, width: 42, background:'none', border:'none', cursor:'pointer', color: T.muted, display:'flex', alignItems:'center', justifyContent:'center' }}>
                {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </F>
          <F label="Confirm password">
            <input className="ak-input" type="password" value={pw2} onChange={e => setPw2(e.target.value)}
              required autoComplete="new-password" placeholder="Re-enter password"
              style={{ paddingLeft: 14, paddingRight: 14 }}
            />
          </F>
          {err && <p className="ak-err">{err}</p>}
          <button className="ak-btn-p" type="submit" disabled={busy} style={{ marginTop: 4 }}>
            {busy ? <Spin /> : 'Create account'}
          </button>
        </form>
      </div>
    </SubShell>
  );
}
