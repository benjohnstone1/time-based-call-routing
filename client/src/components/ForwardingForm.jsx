import { useState, useEffect } from 'react';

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
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    marginBottom: '16px',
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
  },
  status: (type) => ({
    marginTop: '12px',
    padding: '8px 12px',
    borderRadius: '8px',
    fontSize: '0.85rem',
    background: type === 'success' ? '#e6f7ed' : '#fdecea',
    color: type === 'success' ? '#1a7a4a' : '#c0392b',
  }),
  hint: {
    fontSize: '0.78rem',
    color: '#999',
    marginTop: '4px',
  },
};

export default function ForwardingForm({ initialData, onSaved }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    if (initialData) {
      setPhoneNumber(initialData.phoneNumber || '');
      setLabel(initialData.label || '');
    }
  }, [initialData]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch('/config-forwarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber, label }),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      setStatus({ type: 'success', msg: 'Forwarding number saved successfully.' });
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
        <span>📞</span> Staff Forwarding Number
      </div>
      <form onSubmit={handleSave}>
        <div style={styles.field}>
          <label style={styles.label}>Phone Number</label>
          <input
            type="tel"
            style={styles.input}
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+15551234567"
            required
          />
          <span style={styles.hint}>E.164 format recommended (e.g. +15551234567)</span>
        </div>
        <div style={styles.field}>
          <label style={styles.label}>Label (optional)</label>
          <input
            type="text"
            style={styles.input}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Main Office"
          />
        </div>
        <button type="submit" style={styles.saveBtn} disabled={saving}>
          {saving ? 'Saving…' : 'Save Number'}
        </button>
      </form>
      {status && <div style={styles.status(status.type)}>{status.msg}</div>}
    </div>
  );
}
