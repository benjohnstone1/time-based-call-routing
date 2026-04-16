import { useState, useEffect } from 'react';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function isWithinBypassWindow(hours) {
  if (!hours || !hours.enabled) return false;
  const { startTime, endTime, days, timezone } = hours;

  const now = new Date(
    new Date().toLocaleString('en-US', { timeZone: timezone })
  );
  const currentDay = now.getDay(); // 0=Sun..6=Sat

  if (!days.includes(currentDay)) return false;

  const [startH, startM] = startTime.split(':').map(Number);
  const [endH, endM] = endTime.split(':').map(Number);
  const startMins = startH * 60 + startM;
  const endMins = endH * 60 + endM;
  const nowMins = now.getHours() * 60 + now.getMinutes();

  return nowMins >= startMins && nowMins < endMins;
}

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
    justifyContent: 'space-between',
  },
  refreshBtn: {
    background: 'none',
    border: '1px solid #dde1e7',
    borderRadius: '8px',
    padding: '4px 10px',
    fontSize: '0.8rem',
    color: '#666',
    cursor: 'pointer',
  },
  badge: (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '12px 18px',
    borderRadius: '10px',
    background: active ? '#fff7e6' : '#e8f5e9',
    border: `1px solid ${active ? '#f5a623' : '#4caf50'}`,
    color: active ? '#b7620a' : '#2e7d32',
    fontWeight: '600',
    fontSize: '1rem',
    marginBottom: '20px',
    width: '100%',
  }),
  dot: (active) => ({
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    background: active ? '#f5a623' : '#4caf50',
    flexShrink: 0,
  }),
  section: {
    marginBottom: '18px',
  },
  sectionTitle: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '6px',
  },
  value: {
    fontSize: '0.95rem',
    color: '#1a1a2e',
  },
  dimValue: {
    fontSize: '0.9rem',
    color: '#aaa',
    fontStyle: 'italic',
  },
  dayPills: {
    display: 'flex',
    gap: '6px',
    flexWrap: 'wrap',
    marginTop: '4px',
  },
  pill: (active) => ({
    padding: '3px 10px',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '500',
    background: active ? '#e03e2d' : '#f0f0f0',
    color: active ? '#fff' : '#999',
  }),
  divider: {
    borderTop: '1px solid #f0f0f0',
    margin: '16px 0',
  },
  clock: {
    fontSize: '0.8rem',
    color: '#bbb',
    marginTop: '16px',
    textAlign: 'right',
  },
  webhookBox: {
    background: '#f7f8fa',
    borderRadius: '8px',
    padding: '12px',
    marginTop: '16px',
  },
  webhookLabel: {
    fontSize: '0.75rem',
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    marginBottom: '6px',
  },
  webhookUrl: {
    fontSize: '0.8rem',
    color: '#555',
    wordBreak: 'break-all',
    fontFamily: 'monospace',
  },
};

export default function StatusPanel({ config, loading, onRefresh }) {
  const { hours, forwarding } = config;
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 10000);
    return () => clearInterval(id);
  }, []);

  const bypassing = isWithinBypassWindow(hours);

  const webhookUrl = `${window.location.origin}/voice`;

  if (loading) {
    return (
      <div style={styles.card}>
        <div style={{ color: '#aaa', fontSize: '0.9rem' }}>Loading config…</div>
      </div>
    );
  }

  return (
    <div style={styles.card}>
      <div style={styles.title}>
        <span>Live Status</span>
        <button style={styles.refreshBtn} onClick={onRefresh}>↻ Refresh</button>
      </div>

      <div style={styles.badge(bypassing)}>
        <div style={styles.dot(bypassing)} />
        {bypassing
          ? 'Staff Bypass Active — Forwarding to staff'
          : 'AI Agent Active — Routing to voice AI'}
      </div>

      <div style={styles.section}>
        <div style={styles.sectionTitle}>Staff Bypass Window</div>
        {hours ? (
          <>
            <div style={styles.value}>
              {hours.startTime} – {hours.endTime}
              <span style={{ color: '#999', fontSize: '0.85rem', marginLeft: '8px' }}>
                ({hours.timezone})
              </span>
            </div>
            <div style={{ ...styles.value, marginTop: '4px' }}>
              {hours.enabled ? '✓ Enabled' : '✗ Disabled'}
            </div>
            <div style={styles.dayPills}>
              {DAY_NAMES.map((d, i) => (
                <span key={i} style={styles.pill(hours.days?.includes(i))}>
                  {d}
                </span>
              ))}
            </div>
          </>
        ) : (
          <div style={styles.dimValue}>Not configured yet</div>
        )}
      </div>

      <div style={styles.divider} />

      <div style={styles.section}>
        <div style={styles.sectionTitle}>Forwarding Number</div>
        {forwarding ? (
          <>
            <div style={styles.value}>{forwarding.phoneNumber}</div>
            {forwarding.label && (
              <div style={{ fontSize: '0.85rem', color: '#888' }}>{forwarding.label}</div>
            )}
          </>
        ) : (
          <div style={styles.dimValue}>Not configured yet</div>
        )}
      </div>

      <div style={styles.divider} />

      <div style={styles.webhookBox}>
        <div style={styles.webhookLabel}>Twilio Webhook URL</div>
        <div style={styles.webhookUrl}>{webhookUrl}</div>
        <div style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '6px' }}>
          Point your Twilio number's Voice webhook to this URL (HTTP POST)
        </div>
      </div>

      <div style={styles.clock}>
        Current time: {now.toLocaleTimeString()} (local)
      </div>
    </div>
  );
}
