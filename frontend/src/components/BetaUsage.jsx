import { useEffect, useRef, useState } from 'react';
import { getUsage } from '@/services/api';
import './betaUsage.css';

export default function BetaUsage() {
  const [cv, setCv] = useState(null);
  const dialog = useRef(null);

  useEffect(() => {
    let active = true;
    let request = 0;
    const refresh = async () => {
      const current = ++request;
      try {
        const result = await getUsage();
        if (active && current === request) {
          setCv(result.items.find((item) => item.key === 'full_tailor' && item.daily));
        }
      } catch {
        // Keep the last confirmed count if a refresh fails.
      }
    };
    const showLimit = () => {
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
        <section className="hc-beta-usage" aria-label="Daily beta usage">
          <div>
            <div className="hc-lbl">Free beta</div>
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
        <h2 id="beta-limit-title" className="hc-disp">You’ve reached your daily CV limit</h2>
        <p>You can tailor more CVs after midnight IST. The full version launches December 7. Thanks for trying Honne Careers while we improve the app.</p>
        <form method="dialog"><button className="hc-btn-p" autoFocus>Got it</button></form>
      </dialog>
    </>
  );
}
