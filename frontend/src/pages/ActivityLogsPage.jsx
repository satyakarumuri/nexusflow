import { useEffect, useState } from 'react';
import { RefreshCw, ScrollText, Search } from 'lucide-react';
import { api } from '../api/client';

const CATEGORIES = [
  { id: 'all', label: 'All Events' },
  { id: 'auth', label: 'Authentication' },
  { id: 'rule', label: 'Rules' },
  { id: 'device', label: 'Devices' },
  { id: 'alert', label: 'Alerts' }
];

export function ActivityLogsPage({ liveActivities = [], notify }) {
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [items, setItems] = useState(liveActivities);
  const [loading, setLoading] = useState(false);

  const loadLogs = () => {
    setLoading(true);
    api
      .listActivities({ category, search, limit: 150 })
      .then((res) => setItems(res.activities || []))
      .catch((err) => notify?.('error', err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadLogs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const displayed = items.filter((act) => {
    if (category !== 'all' && act.category !== category) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (act.title || '').toLowerCase().includes(q) ||
        (act.description || '').toLowerCase().includes(q) ||
        (act.actor || '').toLowerCase().includes(q) ||
        (act.type || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'inline-flex', background: 'var(--bg-surface)', borderRadius: 8, padding: 3, border: '1px solid var(--border-subtle)' }}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                style={{
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 11px',
                  fontSize: 12,
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: category === c.id ? 'var(--bg-panel)' : 'transparent',
                  color: category === c.id ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  boxShadow: category === c.id ? 'var(--shadow-sm)' : 'none'
                }}
              >
                {c.label}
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
              placeholder="Search audit events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>
        </div>

        <button type="button" className="nf-btn" onClick={loadLogs} disabled={loading}>
          <RefreshCw size={13} /> {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <div className="nf-card">
        <div className="nf-table-wrap">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Event</th>
                <th>Details</th>
                <th>Actor</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {displayed.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    <ScrollText size={20} style={{ marginBottom: 6, opacity: 0.5 }} />
                    <div>No activity events recorded for this filter.</div>
                  </td>
                </tr>
              ) : (
                displayed.map((act) => (
                  <tr key={act.activityId}>
                    <td>
                      <span
                        className={`nf-badge ${
                          act.category === 'alert'
                            ? 'nf-badge-danger'
                            : act.category === 'rule'
                            ? 'nf-badge-info'
                            : act.category === 'device'
                            ? 'nf-badge-success'
                            : 'nf-badge-neutral'
                        }`}
                      >
                        {act.category}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{act.title}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {act.type}
                      </div>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{act.description}</td>
                    <td className="mono" style={{ fontSize: 12 }}>{act.actor}</td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {new Date(act.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
