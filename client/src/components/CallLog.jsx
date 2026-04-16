import { useState, useEffect, useRef } from 'react';
import { SyncClient } from 'twilio-sync';

const DAY_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function formatDate(isoString) {
  const d = new Date(isoString);
  return `${DAY_ABBR[d.getDay()]} ${d.toLocaleDateString([], { month: 'short', day: 'numeric' })}`;
}

function RouteTag({ routedTo, forwardingLabel, forwardingNumber }) {
  if (routedTo === 'ai') {
    return <span style={styles.tag('ai')}>🤖 AI Agent</span>;
  }
  if (routedTo === 'staff') {
    const dest = forwardingLabel
      ? `${forwardingLabel} (${forwardingNumber})`
      : forwardingNumber || 'Staff';
    return <span style={styles.tag('staff')}>👤 Staff — {dest}</span>;
  }
  return <span style={styles.tag('error')}>⚠ Error</span>;
}

const styles = {
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: '18px',
  },
  title: {
    fontSize: '1.05rem',
    fontWeight: '600',
    color: '#1a1a2e',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  liveBadge: (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '0.75rem',
    fontWeight: '600',
    background: active ? '#fdecea' : '#f0f0f0',
    color: active ? '#c0392b' : '#aaa',
    border: `1px solid ${active ? '#f5b7b1' : '#e0e0e0'}`,
    transition: 'all 0.3s',
  }),
  liveDot: (active) => ({
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: active ? '#e03e2d' : '#ccc',
    animation: active ? 'pulse 1.2s infinite' : 'none',
  }),
  incomingBanner: {
    background: 'linear-gradient(135deg, #fff3e0, #ffe0b2)',
    border: '1px solid #ffcc80',
    borderRadius: '10px',
    padding: '14px 18px',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    animation: 'fadeIn 0.3s ease',
  },
  incomingIcon: {
    fontSize: '1.5rem',
    animation: 'ring 0.6s infinite alternate',
  },
  incomingText: { flex: 1 },
  incomingFrom: {
    fontWeight: '600',
    fontSize: '0.95rem',
    color: '#e65100',
  },
  incomingLabel: {
    fontSize: '0.8rem',
    color: '#bf360c',
    marginTop: '2px',
  },
  emptyState: {
    textAlign: 'center',
    color: '#bbb',
    fontSize: '0.9rem',
    padding: '32px 0',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
  },
  th: {
    textAlign: 'left',
    fontSize: '0.72rem',
    fontWeight: '600',
    color: '#999',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    padding: '6px 8px',
    borderBottom: '1px solid #f0f0f0',
  },
  td: {
    padding: '10px 8px',
    fontSize: '0.875rem',
    color: '#333',
    borderBottom: '1px solid #f7f7f7',
    verticalAlign: 'middle',
  },
  newRow: {
    background: '#fffde7',
    transition: 'background 2s',
  },
  caller: {
    fontFamily: 'monospace',
    fontSize: '0.85rem',
    color: '#1a1a2e',
  },
  tag: (type) => ({
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: '12px',
    fontSize: '0.78rem',
    fontWeight: '600',
    background: type === 'ai' ? '#e8f5e9' : type === 'staff' ? '#e3f2fd' : '#fdecea',
    color: type === 'ai' ? '#2e7d32' : type === 'staff' ? '#1565c0' : '#c62828',
    whiteSpace: 'nowrap',
  }),
  timeCol: {
    color: '#aaa',
    fontSize: '0.78rem',
    whiteSpace: 'nowrap',
  },
};

function simBtn(type) {
  return {
    padding: '4px 12px',
    borderRadius: '8px',
    border: `1px solid ${type === 'ai' ? '#a5d6a7' : '#90caf9'}`,
    background: type === 'ai' ? '#e8f5e9' : '#e3f2fd',
    color: type === 'ai' ? '#2e7d32' : '#1565c0',
    fontSize: '0.78rem',
    fontWeight: '600',
    cursor: 'pointer',
  };
}

// Inject keyframe animations once
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes pulse {
    0% { opacity: 1; transform: scale(1); }
    100% { opacity: 0.4; transform: scale(0.85); }
  }
  @keyframes ring {
    0% { transform: rotate(-15deg); }
    100% { transform: rotate(15deg); }
  }
  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: translateY(0); }
  }
`;
document.head.appendChild(styleSheet);

export default function CallLog() {
  const [calls, setCalls] = useState([]);
  const [activeCall, setActiveCall] = useState(null);
  const [connected, setConnected] = useState(false);
  const [newIds, setNewIds] = useState(new Set());
  const [simulating, setSimulating] = useState(false);
  const [clearing, setClearing] = useState(false);
  const activeTimer = useRef(null);
  const syncClientRef = useRef(null);

  function handleNewEntry(data) {
    const id = data.callSid || data.timestamp;

    setActiveCall(data);
    clearTimeout(activeTimer.current);
    activeTimer.current = setTimeout(() => setActiveCall(null), 6000);

    setCalls((prev) => [data, ...prev].slice(0, 50));

    setNewIds((prev) => new Set([...prev, id]));
    setTimeout(() => {
      setNewIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 3000);
  }

  // Load history on mount
  useEffect(() => {
    fetch('/calls')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setCalls(data);
      })
      .catch(() => {});
  }, []);

  // Subscribe to Sync List for real-time updates
  useEffect(() => {
    let cancelled = false;

    async function connectSync() {
      try {
        const res = await fetch('/sync-token');
        const { token } = await res.json();
        if (cancelled) return;

        const syncClient = new SyncClient(token);
        syncClientRef.current = syncClient;

        syncClient.on('connectionStateChanged', (state) => {
          setConnected(state === 'connected');
        });

        syncClient.on('tokenAboutToExpire', async () => {
          const r = await fetch('/sync-token');
          const { token: newToken } = await r.json();
          syncClient.updateToken(newToken);
        });

        const list = await syncClient.list('call-log');
        list.on('itemAdded', ({ item }) => {
          handleNewEntry(item.data);
        });

        setConnected(true);
      } catch (err) {
        console.error('Sync connect error:', err);
        setConnected(false);
        // Retry after 5s
        if (!cancelled) setTimeout(connectSync, 5000);
      }
    }

    connectSync();

    return () => {
      cancelled = true;
      clearTimeout(activeTimer.current);
      syncClientRef.current?.shutdown();
    };
  }, []);

  async function simulateCall(routedTo) {
    setSimulating(true);
    try {
      await fetch('/calls-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          caller: `+1555${Math.floor(1000000 + Math.random() * 9000000)}`,
          routedTo,
          forwardingNumber: routedTo === 'staff' ? '+15550001234' : '',
          forwardingLabel: routedTo === 'staff' ? 'Main Office' : '',
        }),
      });
    } finally {
      setSimulating(false);
    }
  }

  async function clearCalls() {
    if (!window.confirm('Clear all call logs?')) return;
    setClearing(true);
    try {
      await fetch('/calls-clear', { method: 'POST' });
      setCalls([]);
      setActiveCall(null);
    } finally {
      setClearing(false);
    }
  }

  const rowId = (c) => c.callSid || c.timestamp;

  return (
    <div style={styles.card}>
      <div style={styles.header}>
        <div style={styles.title}>
          <span>📋</span> Call Log
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            style={simBtn('ai')}
            disabled={simulating}
            onClick={() => simulateCall('ai')}
            title="Simulate an AI-routed call"
          >
            Simulate AI
          </button>
          <button
            style={simBtn('staff')}
            disabled={simulating}
            onClick={() => simulateCall('staff')}
            title="Simulate a staff-forwarded call"
          >
            Simulate Staff
          </button>
          <button
            style={{
              padding: '4px 12px',
              borderRadius: '8px',
              border: '1px solid #ffcdd2',
              background: '#fdecea',
              color: '#c62828',
              fontSize: '0.78rem',
              fontWeight: '600',
              cursor: 'pointer',
            }}
            disabled={clearing || calls.length === 0}
            onClick={clearCalls}
            title="Clear all call logs"
          >
            {clearing ? 'Clearing…' : 'Clear Logs'}
          </button>
          <span style={styles.liveBadge(connected)}>
            <span style={styles.liveDot(connected)} />
            {connected ? 'Live' : 'Connecting…'}
          </span>
        </div>
      </div>

      {activeCall && (
        <div style={styles.incomingBanner}>
          <div style={styles.incomingIcon}>📲</div>
          <div style={styles.incomingText}>
            <div style={styles.incomingFrom}>
              Incoming call from {activeCall.caller}
            </div>
            <div style={styles.incomingLabel}>
              {activeCall.routedTo === 'staff'
                ? `Routing to staff${activeCall.forwardingLabel ? ` — ${activeCall.forwardingLabel}` : ''}`
                : activeCall.routedTo === 'ai'
                ? 'Routing to AI voice agent'
                : 'Routing error'}
            </div>
          </div>
        </div>
      )}

      {calls.length === 0 ? (
        <div style={styles.emptyState}>
          No calls yet. Calls will appear here in real time.
        </div>
      ) : (
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Time</th>
              <th style={styles.th}>Caller</th>
              <th style={styles.th}>Routed To</th>
            </tr>
          </thead>
          <tbody>
            {calls.map((c) => {
              const id = rowId(c);
              return (
                <tr key={id} style={newIds.has(id) ? styles.newRow : {}}>
                  <td style={{ ...styles.td, ...styles.timeCol }}>
                    <div>{formatTime(c.timestamp)}</div>
                    <div>{formatDate(c.timestamp)}</div>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.caller}>{c.caller}</span>
                  </td>
                  <td style={styles.td}>
                    <RouteTag
                      routedTo={c.routedTo}
                      forwardingLabel={c.forwardingLabel}
                      forwardingNumber={c.forwardingNumber}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
