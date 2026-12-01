import { useEffect, useRef, useState } from 'react';
import { getUsage } from '@/services/api';
import './betaUsage.css';

export default function BetaUsage() {
  const [cv, setCv] = useState(null);
  const [monthly, setMonthly] = useState(false);
  const dialog = useRef(null);

  useEffect(() => {
    let active = true;
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const result = await getUsage();
        if (active && current === request) {
          const usage = result.items.find((item) => item.key === 'full_tailor' && item.daily);
          setCv(usage);
          if (usage && usage.used >= usage.limit) {
            const key = `honne-daily-limit:${usage.resets_at}`;
            if (!sessionStorage.getItem(key)) {
              sessionStorage.setItem(key, 'shown');
              setMonthly(false);
              if (!dialog.current?.open) dialog.current?.showModal();
            }
          }
        }
      } catch {
        // Keep the last confirmed count if a refresh fails.
      }
    };
    const showLimit = (event) => {
      setMonthly(event.detail?.monthly ?? false);
      if (!dialog.current?.open) dialog.current?.showModal();
      refresh();
    };
    const interval = window.setInterval(refresh, 15000);
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('honne-beta-usage', refresh);
    window.addEventListener('honne-beta-limit', showLimit);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('honne-beta-usage', refresh);
      window.removeEventListener('honne-beta-limit', showLimit);
    };
  }, []);

  return (
    <>
      {cv && (
        <section className="hc-beta-usage" aria-label="Daily usage">
          <div>
            <div className="hc-lbl">Daily usage</div>
            <strong>{cv.used} of {cv.limit} CVs tailored today</strong>
          </div>
          <div className="hc-beta-segments" role="progressbar" aria-label="CVs tailored today"
            aria-valuenow={Math.min(cv.used, cv.limit)} aria-valuemin={0} aria-valuemax={cv.limit}>
            {Array.from({ length: cv.limit }, (_, index) => (
              <span key={index} data-filled={index < cv.used} aria-hidden="true">{index + 1}</span>
            ))}
          </div>
        </section>
      )}
      <dialog ref={dialog} className="hc-beta-dialog" aria-labelledby="beta-limit-title">
        <h2 id="beta-limit-title" className="hc-disp">{monthly ? 'You’ve reached your monthly CV limit' : 'You’ve reached your daily CV limit'}</h2>
        <p>{monthly ? 'You have used your 300 CV tailorings for this month. Your allowance resets on the first of next month at midnight IST.' : 'You have used your 20 CV tailorings for today. Your allowance resets at midnight IST.'}</p>
        <form method="dialog"><button className="hc-btn-p" autoFocus>Got it</button></form>
      </dialog>
    </>
  );
}
