import { useEffect, useState } from 'react';
import { Bell, LogOut, Moon, Save, ShieldCheck, Sun, User } from 'lucide-react';
import { api } from '../api/client';

export function SettingsPage({ user, onUserUpdated, onNavigate, onLogout, notify }) {
  const prefs = user?.preferences || {};
  const [alertNotifications, setAlertNotifications] = useState(prefs.alertNotifications ?? true);
  const [criticalOnly, setCriticalOnly] = useState(prefs.criticalOnly ?? false);
  const [theme, setTheme] = useState(prefs.theme || 'light');
  const [defaultRange, setDefaultRange] = useState(prefs.defaultRange || '1h');
  const [saving, setSaving] = useState(false);

  const [sessionInfo, setSessionInfo] = useState(null);

  useEffect(() => {
    api
      .getSession()
      .then((res) => setSessionInfo(res.session))
      .catch(() => {});
  }, []);

  const handleSavePreferences = async () => {
    setSaving(true);
    try {
      const res = await api.updatePreferences({
        alertNotifications,
        criticalOnly,
        theme,
        defaultRange
      });
      onUserUpdated?.(res.user);
      notify?.('success', 'Settings saved to your operator account.');
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1120, margin: '0 auto' }}>
      <div className="nf-grid-2">
        {/* Account Settings Summary */}
        <div className="nf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <User size={16} color="var(--accent-blue)" />
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Account Settings</h3>
            </div>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
              Signed in as <strong>{user?.name}</strong> ({user?.email}). Manage your personal details, job role, and password from your profile.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="nf-btn" onClick={() => onNavigate('profile')}>
              Manage Personal Info &amp; Password
            </button>
          </div>
        </div>

        {/* Security & Active Session */}
        <div className="nf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={16} color="var(--accent-emerald)" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Security &amp; Active Session</h3>
          </div>

          <div style={{ fontSize: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
            <SessionRow label="Session User ID" value={sessionInfo?.userId || user?.userId || '--'} />
            <SessionRow
              label="Issued At"
              value={sessionInfo?.issuedAt ? new Date(sessionInfo.issuedAt).toLocaleString() : '--'}
            />
            <SessionRow
              label="Expires At"
              value={sessionInfo?.expiresAt ? new Date(sessionInfo.expiresAt).toLocaleString() : '--'}
            />
          </div>

          <div style={{ marginTop: 4 }}>
            <button type="button" className="nf-btn nf-btn-danger" onClick={onLogout}>
              <LogOut size={13} /> Sign Out of Session
            </button>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="nf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={16} color="var(--accent-amber)" />
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Notification Preferences</h3>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, cursor: 'pointer' }}>
            <span>Enable real-time alert toast notifications</span>
            <input
              type="checkbox"
              checked={alertNotifications}
              onChange={(e) => setAlertNotifications(e.target.checked)}
            />
          </label>

          <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13, cursor: 'pointer' }}>
            <span>Critical alerts only (suppress warning popups)</span>
            <input
              type="checkbox"
              checked={criticalOnly}
              onChange={(e) => setCriticalOnly(e.target.checked)}
            />
          </label>
        </div>

        {/* Appearance & Dashboard Preferences */}
        <div className="nf-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {theme === 'dark' ? <Moon size={16} color="var(--accent-violet)" /> : <Sun size={16} color="var(--accent-amber)" />}
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Appearance &amp; Dashboard</h3>
          </div>

          <div className="nf-field">
            <label>Color Theme</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button
                type="button"
                className={`nf-btn ${theme === 'light' ? 'nf-btn-primary' : ''}`}
                onClick={() => setTheme('light')}
              >
                <Sun size={13} /> Light Theme
              </button>
              <button
                type="button"
                className={`nf-btn ${theme === 'dark' ? 'nf-btn-primary' : ''}`}
                onClick={() => setTheme('dark')}
              >
                <Moon size={13} /> Dark Theme
              </button>
            </div>
          </div>

          <div className="nf-field">
            <label>Default Telemetry Time Range</label>
            <select value={defaultRange} onChange={(e) => setDefaultRange(e.target.value)}>
              <option value="15m">Last 15 Minutes</option>
              <option value="1h">Last 1 Hour</option>
              <option value="24h">Last 24 Hours</option>
              <option value="7d">Last 7 Days</option>
            </select>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" className="nf-btn nf-btn-primary" disabled={saving} onClick={handleSavePreferences}>
          <Save size={14} /> {saving ? 'Saving Preferences...' : 'Save Preferences'}
        </button>
      </div>
    </div>
  );
}

function SessionRow({ label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        padding: '7px 10px',
        background: 'var(--bg-elevated)',
        borderRadius: 7,
        border: '1px solid var(--border-subtle)'
      }}
    >
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className="mono" style={{ fontWeight: 600 }}>{value}</span>
    </div>
  );
}
