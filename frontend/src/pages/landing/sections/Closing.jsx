import { Link } from 'react-router-dom';
import { CONTACT_EMAIL } from '../landingData';
import { useJump } from '../landingHooks';
import { Chevron, Logo, Reveal, Wordmark } from './parts';

const FOOT_PRODUCT = [['Honne IQ', 'iq'], ['Tailor', 'tailor'], ['CV fit', 'fit'], ['Track applications', 'tracking'], ['Multiplayer AI', 'multiplayer'], ['Pricing', 'pricing']];

// The final call to action and the footer (Product / Get started / Company columns).
export default function Closing() {
  const jump = useJump();
  return (
    <>

      <section id="cta" aria-labelledby="cta-h" style={{ borderTop: '1px solid #E8E6E3' }}>
        <div className="wrap frame" style={{ padding: '96px 32px' }}>
          <Reveal style={{ position: 'relative', overflow: 'hidden', borderRadius: 24, padding: 'clamp(40px,7vw,88px) clamp(24px,6vw,72px)', background: 'linear-gradient(125deg,#FBFAF8 0%,#F0EDFF 30%,#E2EBFF 55%,#FCE6F0 78%,#FFF1E6 100%)', border: '1px solid #E8E6E3' }}>
            <svg viewBox="0 0 900 1000" aria-hidden="true" style={{ position: 'absolute', right: -260, top: -300, width: 760, height: 840, opacity: 0.55, pointerEvents: 'none' }}>
              <path fill="url(#lp-rA)" d="M330 -20 C 470 210 600 430 900 600 L 900 330 C 740 230 610 110 520 -20 Z"></path>
              <path fill="url(#lp-rB)" opacity=".8" d="M470 -20 C 590 260 700 540 900 900 L 900 580 C 770 420 680 200 640 -20 Z"></path>
            </svg>
            <div style={{ position: 'relative', maxWidth: 640 }}>
              <h2 id="cta-h" className="h" style={{ margin: 0, fontSize: 'clamp(36px,4.8vw,60px)', lineHeight: 1.02, letterSpacing: '-0.045em', fontWeight: 700 }}>
                Stay ahead of your crowd <span className="serif" style={{ color: '#6655E8', fontSize: '1.08em' }}>to be visible to recruiters.</span>
              </h2>
              <p style={{ margin: '20px 0 0', fontSize: 18, lineHeight: 1.6, color: '#4E4E4E' }}>Start with a role you want. Bring the job description and choose your CV template.</p>
              <div style={{ marginTop: 30, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Link className="btn-p" to="/new/template">Build my CV <Chevron /></Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <footer className="ft" aria-label="Site">
        <div className="wrap frame ft-in">
          <div className="ft-brand">
            <a href="#top" onClick={jump('top')} aria-label="Honne Careers, back to top" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: '#171717' }}>
              <Logo /><Wordmark />
            </a>
            <p>Your CVs, job descriptions and applications in one place, with AI agents that work from them.</p>
          </div>
          <nav className="ft-col" aria-label="Product">
            <h3>Product</h3>
            {FOOT_PRODUCT.map(([label, id]) => <a key={id} href={`#${id}`} onClick={jump(id)}>{label}</a>)}
          </nav>
          <nav className="ft-col" aria-label="Get started">
            <h3>Get started</h3>
            <Link to="/new/template">Build my CV</Link>
            <Link to="/login">Create an account</Link>
            <Link to="/login">Sign in</Link>
          </nav>
          <nav className="ft-col" aria-label="Company">
            <h3>Company</h3>
            <Link to="/privacy">Privacy</Link>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
          </nav>
        </div>
        <div className="wrap frame ft-base"><span>© 2026 Honne Careers</span><span>Built for job seekers in India</span></div>
      </footer>
    </>
  );
}
