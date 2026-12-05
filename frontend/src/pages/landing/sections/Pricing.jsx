import { Link } from 'react-router-dom';

// Display-only launch plans. Checkout and usage enforcement will be connected later.
const plans = [
  { name: 'Free', price: '₹0', period: 'Get started', details: ['2 CV downloads'] },
  { name: 'Daily pass', price: '₹79', period: '24 hours of access', details: ['20 CVs'] },
  { name: 'Weekly pass', price: '₹159', period: '7 days of access', details: ['40 CVs', 'Up to 20 CVs per day'] },
  { name: 'Monthly', price: '₹300', period: '1 month of access', details: ['200 CVs'] },
  { name: 'Quarterly', price: '₹800', period: '3 months of access', details: ['CV allowance to be confirmed'] },
];

export default function Pricing() {
  return (
    <section id="pricing" className="pricing-section" aria-labelledby="pricing-heading">
      <div className="wrap frame sec">
        <span className="lbl">Plans for your search</span>
        <h2 id="pricing-heading" className="h2">Choose the time you need.</h2>
        <p className="sub">Whether you are preparing for one application or an active job search, find a plan that fits.</p>
        <p className="pricing-notice">Planned pricing · Paid plans are coming soon.</p>
        <div className="pricing-grid">
          {plans.map((plan) => (
            <article className={`pricing-card${plan.name === 'Monthly' ? ' pricing-card-featured' : ''}`} key={plan.name}>
              <h3>{plan.name}</h3>
              <p className="pricing-price">{plan.price}</p>
              <p className="pricing-period">{plan.period}</p>
              <ul>{plan.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>
              {plan.name === 'Free' ? <Link className="btn-s pricing-action" to="/login">Get started</Link> : <span className="pricing-coming">Coming soon</span>}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
