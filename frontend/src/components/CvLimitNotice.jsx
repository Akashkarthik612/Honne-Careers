import { useEffect, useRef } from 'react';
import { resetDateTime } from '@/data/usage';
import './usage.css';

export default function CvLimitNotice({ usage }) {
  const dialog = useRef(null);
  const message = useRef(null);
  const daily = usage?.items.find((item) => item.key === 'full_tailor' && item.daily);

  useEffect(() => {
    const showLimit = (event) => {
      message.current.textContent = event.detail.message;
      if (!dialog.current.open) dialog.current.showModal();
    };
    window.addEventListener('honne-beta-limit', showLimit);
    return () => window.removeEventListener('honne-beta-limit', showLimit);
  }, []);

  const dailyLimit = daily?.limit;
  const dailyUsed = daily?.used;
  const dailyReset = daily?.resets_at ?? usage?.resets_at;
  useEffect(() => {
    if (dailyLimit == null || dailyUsed < dailyLimit || !dailyReset || dialog.current.open) return;
    const key = `honne-daily-limit:${dailyReset}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, 'shown');
    message.current.textContent = `You’ve used your daily CV allowance. It resets ${resetDateTime(new Date(dailyReset))}.`;
    dialog.current.showModal();
  }, [dailyLimit, dailyUsed, dailyReset]);

  return (
    <dialog ref={dialog} className="hc-cv-limit-dialog" aria-labelledby="cv-limit-title" aria-describedby="cv-limit-detail">
      <h2 id="cv-limit-title" className="hc-disp">CV tailoring limit reached</h2>
      <p ref={message} id="cv-limit-detail" />
      <form method="dialog"><button className="hc-btn-p" autoFocus>Got it</button></form>
    </dialog>
  );
}
