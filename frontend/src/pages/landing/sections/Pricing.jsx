import { Link } from 'react-router-dom';
import { Check } from './parts';

// Launch plans (design: Landing.dc.html pricing cards, 8 Dec 2026). Display only for now.
// TODO(payments): every button goes to sign-in until Razorpay checkout and these quotas are
// enforced by the backend (config/limits.yaml + rate limits). Then point each paid plan at
// checkout. Until then the numbers here are the plan, not what the app enforces.
const PLANS = [
  {
    name: 'Free trial', tag: 'Try it on a real job.', price: '₹0', per: 'free', meta: 'No card required',
    points: ['2 tailored CVs', '2 ATS checks per CV', '2 AI uses a day for agent messages', 'Bullet rewrites from the same 2 daily uses'],
    cta: 'Start free', note: 'No card required',
  },
  {
    name: 'Daily pass', tag: 'One big application day.', price: '₹79', per: '/ 24 hours', meta: '24 hours of access',
    points: ['15 tailored CVs', 'Up to 2 ATS checks per CV, 30 in total', '15 agent messages, shared across agents', 'Up to 3 bullet rewrites per CV'],
    cta: 'Get Daily pass', note: 'Access ends after 24 hours',
  },
  {
    name: 'Weekly pass', tag: 'A focused week of applying.', price: '₹149', per: '/ 7 days', meta: '7 days of access',
    points: ['70 tailored CVs', 'Up to 2 ATS checks per CV, 140 in total', '35 agent messages, shared across agents', 'Up to 3 bullet rewrites per CV'],
    cta: 'Get Weekly pass', note: 'Access ends after 7 days',
  },
  {
    name: 'Monthly', tag: 'Built for placement season.', price: '₹399', per: '/ month', meta: '1 month of access', featured: true,
    points: ['200 tailored CVs, up to 20 a day', 'Up to 2 ATS checks per CV, 400 in total', '100 agent messages, shared across agents', 'Up to 3 bullet rewrites per CV'],
    cta: 'Get Monthly', note: '1 month of access',
  },
  {
    name: 'Unlimited', tag: 'Apply without counting.', price: '₹999', per: '/ month', meta: '1 month of access', accent: 'no caps on any feature',
    points: ['Unlimited tailored CVs', 'Unlimited ATS checks', 'Unlimited agent messages', 'Unlimited bullet rewrites'],
    cta: 'Get Unlimited', note: '1 month of access',
  },
];

function Arrow() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6"></path>
    </svg>
  );
}

export default function Pricing() {
  return (
    <section id="pricing" className="pricing-section" aria-labelledby="pricing-heading">
      <div className="wrap frame sec">
        <span className="lbl">Plans for your search</span>
        <h2 id="pricing-heading" className="h2">Choose the time you need.</h2>
        <p className="sub">Whether you are preparing for one application or an active job search, find a plan that fits.</p>
        <div className="pz-grid">
          {PLANS.map((p) => (
            <article key={p.name} className={`pz-card${p.featured ? ' pz-feat' : ''}`}>
              <div className="pz-head"><h3>{p.name}</h3>{p.featured && <span className="pz-badge">Recommended</span>}</div>
              <p className="pz-tag">{p.tag}</p>
              <p className="pz-price"><span>{p.price}</span><small>{p.per}</small></p>
              <p className="pz-meta">{p.meta}</p>
              {p.accent && <p className="pz-meta pz-accent">{p.accent}</p>}
              <ul className="pz-list">
                {p.points.map((t) => <li key={t}><Check size={16} width={2.4} style={{ flex: 'none', marginTop: 2, color: '#6655E8' }} /><span>{t}</span></li>)}
              </ul>
              <Link className={`pz-btn${p.featured ? ' pz-btn-p' : ''}`} to="/login">{p.cta} <Arrow /></Link>
              <p className="pz-note">{p.note}</p>
            </article>
          ))}
        </div>
        <p className="pz-foot">Prices in Indian rupees. ATS checks and bullet rewrites are counted per tailored CV.</p>
      </div>
    </section>
  );
}
