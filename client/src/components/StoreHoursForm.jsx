import { useState, useEffect } from 'react';

const DAYS = [
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 1 },
  { label: 'Tue', value: 2 },
  { label: 'Wed', value: 3 },
  { label: 'Thu', value: 4 },
  { label: 'Fri', value: 5 },
  { label: 'Sat', value: 6 },
];

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Phoenix',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Australia/Sydney',
];

const styles = {
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: '600',
    marginBottom: '18px',
    color: '#1a1a2e',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  row: {
    display: 'flex',
    gap: '16px',
    marginBottom: '16px',
    flexWrap: 'wrap',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    flex: 1,
    minWidth: '120px',
  },
  label: {
    fontSize: '0.8rem',
    fontWeight: '500',
    color: '#666',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  input: {
    padding: '8px 12px',
    border: '1px solid #dde1e7',
    borderRadius: '8px',
    fontSize: '0.95rem',
    outline: 'none',
    transition: 'border-color 0.2s',
  },
  select: {
    padding: '8px 12px',
    border: '1px solid #dde1e7',
    borderRadius: '8px',
    fontSize: '0.95rem',
    background: '#fff',
    outline: 'none',
  },
  daysRow: {
    display: 'flex',
    gap: '8px',
    flexWrap: 'wrap',
    marginBottom: '16px',
  },
  dayBtn: (active) => ({
    padding: '6px 12px',
    borderRadius: '20px',
    border: `1px solid ${active ? '#e03e2d' : '#dde1e7'}`,
    background: active ? '#e03e2d' : '#fff',
    color: active ? '#fff' : '#555',
    fontSize: '0.85rem',
    fontWeight: '500',
    cursor: 'pointer',
    transition: 'all 0.15s',
  }),
  toggleRow: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    marginBottom: '20px',
  },
  toggle: {
    position: 'relative',
    width: '40px',
    height: '22px',
  },
  saveBtn: {
    background: '#e03e2d',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 24px',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  },
  status: (type) => ({
    marginTop: '12px',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '0.85rem',
    background: type === 'success' ? '#e6f7ed' : '#fdecea',
    color: type === 'success' ? '#1a7a4a' : '#c0392b',
  }),
};

export default function StoreHoursForm({ initialData, onSaved }) {
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('16:00');
  const [days, setDays] = useState([1, 2, 3, 4, 5]);
  const [timezone, setTimezone] = useState('America/New_York');
  const [enabled, setEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (initialData) {
      setStartTime(initialData.startTime || '14:00');
      setEndTime(initialData.endTime || '16:00');
      setDays(initialData.days || [1, 2, 3, 4, 5]);
      setTimezone(initialData.timezone || 'America/New_York');
      setEnabled(initialData.enabled !== false);
    }
  }, [initialData]);

  function toggleDay(val) {
    setDays((prev) =>
      prev.includes(val) ? prev.filter((d) => d !== val) : [...prev, val]
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/config-hours', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ startTime, endTime, days, timezone, enabled }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setStatus({ type: 'success', msg: 'Staff hours saved successfully.' });
      onSaved();
    } catch (err) {
      setStatus({ type: 'error', msg: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={styles.card}>
      <div style={styles.title}>
        <span>🕐</span> Staff Bypass Hours
      </div>
      <form onSubmit={handleSave}>
        <div style={styles.row}>
          <div style={styles.field}>
            <label style={styles.label}>Start Time</label>
            <input
              type="time"
              style={styles.input}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              required
            />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>End Time</label>
            <input
              type="time"
              style={styles.input}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={styles.field}>
          <label style={styles.label}>Timezone</label>
          <select
            style={{ ...styles.select, marginBottom: '16px' }}
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          >
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz}</option>
            ))}
          </select>
        </div>

        <label style={{ ...styles.label, marginBottom: '8px', display: 'block' }}>
          Active Days
        </label>
        <div style={styles.daysRow}>
          {DAYS.map((d) => (
            <button
              key={d.value}
              type="button"
              style={styles.dayBtn(days.includes(d.value))}
              onClick={() => toggleDay(d.value)}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div style={styles.toggleRow}>
          <input
            type="checkbox"
            id="enabled"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            style={{ width: '18px', height: '18px', accentColor: '#e03e2d' }}
          />
          <label htmlFor="enabled" style={{ fontSize: '0.9rem', color: '#444', cursor: 'pointer' }}>
            Enable staff bypass routing
          </label>
        </div>

        <button type="submit" style={styles.saveBtn} disabled={saving}>
          {saving ? 'Saving…' : 'Save Hours'}
        </button>
      </form>

      {status && <div style={styles.status(status.type)}>{status.msg}</div>}
    </div>
  );
}
