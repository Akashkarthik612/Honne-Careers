import { useId, useRef } from 'react';
import { Gauge } from 'lucide-react';
import { Link } from 'react-router-dom';
import { resetDateTime, toUsage } from '@/data/usage';
import './usage.css';

export default function UsagePopover({ expanded, itemStyle, usage }) {
  const id = useId();
  const panel = useRef(null);
  const rows = usage.data ? toUsage(usage.data).rows : [];

  function position(event) {
    const anchor = event.currentTarget.getBoundingClientRect();
    panel.current.style.setProperty('--usage-left', `${anchor.left}px`);
    panel.current.style.setProperty('--usage-bottom', `${window.innerHeight - anchor.top + 8}px`);
  }

  return (
    <>
      <button type="button" aria-label="Usage" title="Usage" popoverTarget={id}
        className="hc-usage-trigger" onClick={position} style={itemStyle(false)}>
        <Gauge size={20} strokeWidth={2} aria-hidden="true" />
        {expanded && <span>Usage</span>}
      </button>
      <section ref={panel} id={id} popover="auto" className="hc-usage-popover" aria-labelledby={`${id}-title`}
        onToggle={(event) => { if (event.currentTarget.matches(':popover-open')) usage.reload(); }}>
        <h2 id={`${id}-title`}>Usage</h2>
        <div className="hc-usage-content">
          {usage.error && (
            <div className="hc-usage-state">
              <p role="status">Couldn’t load usage.</p>
              <button type="button" className="hc-btn-s" onClick={usage.reload}>Retry</button>
            </div>
          )}
          {usage.loading && !usage.data && <p className="hc-usage-state" role="status">Loading usage…</p>}
          {usage.data && (rows.length ? (
            <dl className="hc-usage-rows">
              {rows.map((row) => (
                <div key={row.key} className="hc-usage-row">
                  <dt>{row.label}{row.unit && <small>{row.unit}</small>}</dt>
                  <dd>
                    <strong>{row.left} of {row.limit} left</strong>
                    {row.resetsAt && <small>Resets {resetDateTime(row.resetsAt)}</small>}
                  </dd>
                </div>
              ))}
            </dl>
          ) : <p className="hc-usage-state">No usage limits to display.</p>)}
        </div>
        <Link to="/settings#st-limits" className="hc-usage-manage" onClick={() => panel.current.hidePopover()}>
          Manage usage
        </Link>
      </section>
    </>
  );
}
