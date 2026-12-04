import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import useResource from '@/hooks/useResource';
import { getUsage } from '@/services/api';
import { flushPendingSaves } from '@/services/applicationSaver';
import Sidebar from './Sidebar';
import CvLimitNotice from './CvLimitNotice';
import { ErrorBanner } from './Status';

// Layout for every signed-in screen: sidebar on the left, the routed page on the right.
// On entering the app, downloads that couldn't be saved to the Database last time are retried once each
// (applicationSaver.js, Day 2 fallback C). One that can never be saved is reported, not dropped silently.
export default function AppShell() {
  const [lost, setLost] = useState(0);
  const usage = useResource(getUsage);
  const { reload } = usage;

  useEffect(() => {
    const interval = window.setInterval(reload, 15000);
    window.addEventListener('focus', reload);
    window.addEventListener('honne-beta-usage', reload);
    window.addEventListener('honne-beta-limit', reload);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', reload);
      window.removeEventListener('honne-beta-usage', reload);
      window.removeEventListener('honne-beta-limit', reload);
    };
  }, [reload]);

  useEffect(() => {
    let live = true;
    flushPendingSaves().then((r) => { if (live && r.dropped.length) setLost(r.dropped.length); });
    return () => { live = false; };
  }, []);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--hc-app-ground)', display: 'flex' }}>
      <Sidebar usage={usage} />
      <CvLimitNotice usage={usage.data} />
      <div style={{ flex: '1 1 0', minWidth: 0 }}>
        {lost > 0 && (
          <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 20px' }}>
            <ErrorBanner
              error={`${lost === 1 ? 'A download' : `${lost} downloads`} couldn’t be saved to your Database. Open the CV and download it again to save it.`}
              action={{ label: 'Dismiss', onClick: () => setLost(0) }}
            />
          </div>
        )}
        <Outlet />
      </div>
    </div>
  );
}
