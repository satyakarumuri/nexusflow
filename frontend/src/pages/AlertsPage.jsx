import { useState } from 'react';
import { Bell, Check, CheckCheck, Search, Trash2, Webhook, MessageSquareWarning } from 'lucide-react';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

const TABS = [
  { id: 'all', label: 'All Alerts' },
  { id: 'critical', label: 'Critical' },
  { id: 'warning', label: 'Warning' },
  { id: 'unread', label: 'Unread' },
  { id: 'resolved', label: 'Resolved' }
];

export function AlertsPage({ alerts = [], onRefreshAlerts, notify }) {
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const filtered = alerts.filter((a) => {
    if (tab === 'critical' && a.severity !== 'critical') return false;
    if (tab === 'warning' && a.severity !== 'warning') return false;
    if (tab === 'unread' && a.read) return false;
    if (tab === 'resolved' && !a.resolved) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (a.message || '').toLowerCase().includes(q) ||
        (a.deviceId || '').toLowerCase().includes(q) ||
        (a.ruleName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleMarkRead = async (alertId) => {
    try {
      await api.markAlertRead(alertId, true);
      await onRefreshAlerts?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const handleResolve = async (alertId) => {
    try {
      await api.resolveAlert(alertId, true);
      notify?.('success', 'Alert marked as resolved.');
      await onRefreshAlerts?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllAlertsRead();
      notify?.('info', 'All alerts marked as read.');
      await onRefreshAlerts?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  const handleClearAll = async () => {
    try {
      await api.clearAlerts();
      setClearConfirmOpen(false);
      notify?.('info', 'Alert history cleared.');
      await onRefreshAlerts?.();
    } catch (err) {
      notify?.('error', err.message);
    }
  };

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1480, margin: '0 auto' }}>
      <div
        className="nf-card"
        style={{
          padding: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'inline-flex', background: 'var(--bg-surface)', borderRadius: 8, padding: 3, border: '1px solid var(--border-subtle)' }}>
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={{
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 11px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: tab === t.id ? 'var(--bg-panel)' : 'transparent',
                  color: tab === t.id ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  boxShadow: tab === t.id ? 'var(--shadow-sm)' : 'none'
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div style={{ position: 'relative', minWidth: 220 }}>
            <Search
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="nf-input"
              placeholder="Search device, rule, message..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="nf-btn" onClick={handleMarkAllRead}>
            <CheckCheck size={13} /> Mark All Read
          </button>
          <button
            type="button"
            className="nf-btn nf-btn-danger"
            disabled={alerts.length === 0}
            onClick={() => setClearConfirmOpen(true)}
          >
            <Trash2 size={13} /> Clear History
          </button>
        </div>
      </div>

      <div className="nf-card">
        <div className="nf-table-wrap">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Severity</th>
                <th>Device &amp; Rule</th>
                <th>Description</th>
                <th>Channel</th>
                <th>Status</th>
                <th>Timestamp</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 36, color: 'var(--text-muted)' }}>
                    <Bell size={20} style={{ marginBottom: 6, opacity: 0.5 }} />
                    <div>No alerts match this filter.</div>
                  </td>
                </tr>
              ) : (
                filtered.map((alert) => {
                  const isSms = alert.channel === 'sms';
                  return (
                    <tr
                      key={alert.alertId}
                      style={{ background: alert.read ? 'transparent' : 'var(--accent-blue-soft)' }}
                    >
                      <td>
                        <span
                          className={`nf-badge ${
                            alert.severity === 'critical'
                              ? 'nf-badge-danger'
                              : alert.severity === 'warning'
                              ? 'nf-badge-warning'
                              : 'nf-badge-info'
                          }`}
                        >
                          {alert.severity}
                        </span>
                      </td>
                      <td>
                        <div className="mono" style={{ fontWeight: 700, fontSize: 12 }}>{alert.deviceId}</div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{alert.ruleName}</div>
                      </td>
                      <td style={{ maxWidth: 360 }}>
                        <div style={{ fontSize: 12 }}>{alert.message}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                          {alert.metric}: {alert.value}
                        </div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600 }}>
                            {isSms ? <MessageSquareWarning size={13} color="var(--accent-amber)" /> : <Webhook size={13} color="var(--accent-blue)" />}
                            {isSms ? 'Mock SMS (Simulated)' : 'HTTP Webhook'}
                          </span>
                          <span className="mono" style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                            {alert.recipient} ({alert.delivery?.status || 'delivered'})
                          </span>
                        </div>
                      </td>
                      <td>
                        {alert.resolved ? (
                          <span className="nf-badge nf-badge-success">Resolved</span>
                        ) : alert.read ? (
                          <span className="nf-badge nf-badge-neutral">Read</span>
                        ) : (
                          <span className="nf-badge nf-badge-info">Unread</span>
                        )}
                      </td>
                      <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        {new Date(alert.createdAt).toLocaleString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: 6 }}>
                          {!alert.read && (
                            <button
                              type="button"
                              className="nf-btn"
                              style={{ padding: '4px 9px' }}
                              onClick={() => handleMarkRead(alert.alertId)}
                            >
                              Mark Read
                            </button>
                          )}
                          {!alert.resolved && (
                            <button
                              type="button"
                              className="nf-btn nf-btn-primary"
                              style={{ padding: '4px 9px' }}
                              onClick={() => handleResolve(alert.alertId)}
                            >
                              <Check size={12} /> Resolve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={clearConfirmOpen}
        title="Clear Alert History"
        message="This will permanently delete all persisted alert records from MongoDB. Continue?"
        confirmLabel="Clear All Alerts"
        onConfirm={handleClearAll}
        onCancel={() => setClearConfirmOpen(false)}
      />
    </div>
  );
}
