import { useCallback, useEffect, useRef } from 'react';
import Lenis from 'lenis';
import { NAV_OFFSET, ScrollContext, useReducedMotion } from './landingHooks';
import { FitPreview, TrackerPreview } from './sections/LaunchSections';
import Multiplayer from './sections/Multiplayer';
import Closing from './sections/Closing';
import Hero from './sections/Hero';
import HonneIq from './sections/HonneIq';
import Nav from './sections/Nav';
import ProductDemo from './sections/ProductDemo';
import { RibbonDefs } from './sections/parts';
import Tailoring from './sections/Tailoring';
import './landing.css';
import { Link } from 'react-router-dom';

const SCROLL_S = 1.1;

// Landing page from the Claude Design canvas "Honne Careers Landing Page" (Landing.dc.html,
// "Landing v4 · Stripe direction"). Each section owns its own state, so the hero's demo loop and
// the scroll-driven scenes re-render only themselves. Lenis smooths wheel scrolling; with
// reduced motion it is off and nothing moves.
export default function LandingPage() {
  const reduce = useReducedMotion();
  const lenisRef = useRef(null);

  useEffect(() => {
    if (reduce) return undefined;
    const lenis = new Lenis({ autoRaf: true, lerp: 0.1 });
    lenisRef.current = lenis;
    return () => { lenis.destroy(); lenisRef.current = null; };
  }, [reduce]);

  const scrollTo = useCallback((target) => {
    const el = typeof target === 'string' ? document.getElementById(target) : null;
    if (typeof target === 'string' && !el) return;
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.scrollTo(el || target, { offset: el ? -NAV_OFFSET : 0, duration: SCROLL_S });
      return;
    }
    const y = el ? el.getBoundingClientRect().top + window.scrollY - NAV_OFFSET : target;
    window.scrollTo({ top: Math.max(0, y), behavior: reduce ? 'auto' : 'smooth' });
  }, [reduce]);

  return (
    <ScrollContext.Provider value={scrollTo}>
      <div className="hc-landing">
        <RibbonDefs />
        <Nav />
        <main>
          <Hero />
          <ProductDemo />
          <HonneIq />
          <Tailoring />
          <FitPreview />
          <TrackerPreview />
          <Multiplayer />
          <section id="pricing" aria-labelledby="pricing-heading" style={{ borderTop: '1px solid #E8E6E3' }}>
            <div className="wrap frame" style={{ padding: '96px 32px' }}>
              <h2 id="pricing-heading" className="h" style={{ fontSize: 'clamp(34px,4vw,52px)', margin: '0 0 24px' }}>Simple pricing for your job search.</h2>
              <div style={{ maxWidth: 520, border: '1px solid #E8E6E3', borderRadius: 24, padding: 32, background: '#fff' }}>
                <span className="pill">Launch offer · Coming soon</span>
                <p style={{ fontSize: 42, fontWeight: 700, margin: '20px 0 4px' }}>₹349 <span style={{ fontSize: 16, fontWeight: 400 }}>/ month</span></p>
                <p style={{ color: '#555' }}>7-day free trial planned. Paid subscriptions are coming soon.</p>
                <ul style={{ lineHeight: 2, paddingLeft: 20 }}>
                  <li>Up to 300 tailored CVs per month, capped at 20 per day</li>
                  <li>Up to 50 AI messages per day</li>
                  <li>CV fit analysis, application tracking, and AI agents</li>
                </ul>
                <Link className="btn-p" to="/login">Get started</Link>
              </div>
            </div>
          </section>
        </main>
        <Closing />
      </div>
    </ScrollContext.Provider>
  );
}
