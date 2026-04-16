import { useState, useEffect, useCallback } from 'react';
import StoreHoursForm from './components/StoreHoursForm.jsx';
import ForwardingForm from './components/ForwardingForm.jsx';
import StatusPanel from './components/StatusPanel.jsx';
import CallLog from './components/CallLog.jsx';

const styles = {
  header: {
    background: 'linear-gradient(135deg, #e03e2d 0%, #c0392b 100%)',
    color: '#fff',
    padding: '20px 32px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
  },
  logo: {
    fontSize: '1.6rem',
    fontWeight: '700',
    letterSpacing: '-0.5px',
  },
  subtitle: {
    fontSize: '0.9rem',
    opacity: 0.85,
    marginTop: '2px',
  },
  main: {
    maxWidth: '1100px',
    margin: '32px auto',
    padding: '0 24px 40px',
  },
  topGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px',
    alignItems: 'start',
    marginBottom: '24px',
  },
  leftCol: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px',
  },
};

export default function App() {
  const [config, setConfig] = useState({ hours: null, forwarding: null });
  const [loading, setLoading] = useState(true);

  const refreshConfig = useCallback(async () => {
    try {
      const res = await fetch('/config');
      const data = await res.json();
      setConfig(data);
    } catch (err) {
      console.error('Failed to load config:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshConfig();
  }, [refreshConfig]);

  return (
    <div>
      <header style={styles.header}>
        <div>
          <div style={styles.logo}>Twilio Call Routing</div>
          <div style={styles.subtitle}>Time-based AI vs. Staff routing demo</div>
        </div>
      </header>

      <main style={styles.main}>
        <div style={styles.topGrid}>
          <div style={styles.leftCol}>
            <StoreHoursForm initialData={config.hours} onSaved={refreshConfig} />
            <ForwardingForm initialData={config.forwarding} onSaved={refreshConfig} />
          </div>
          <div>
            <StatusPanel config={config} loading={loading} onRefresh={refreshConfig} />
          </div>
        </div>

        <CallLog />
      </main>
    </div>
  );
}
