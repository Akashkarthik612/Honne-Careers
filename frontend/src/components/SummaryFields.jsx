export default function SummaryFields({ id, value, onChange }) {
  const { text = '', enabled = false } = value ?? {};
  return (
    <div style={{ display: 'grid', gap: 10 }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 14 }}>
        <input type="checkbox" checked={enabled}
          style={{ width: 18, height: 18, accentColor: 'var(--hc-brand)', margin: 0 }}
          onChange={(event) => onChange({ text, enabled: event.target.checked })} />
        Include summary on CV
      </label>
      <label className="hc-flabel" htmlFor={id}>Summary text</label>
      <textarea id={id} className="hc-in" rows={4} maxLength={1200} value={text}
        onChange={(event) => onChange({ enabled, text: event.target.value })} />
    </div>
  );
}
