import { useState } from 'react';
import { Copy, Eye, Play, Plus, Search, Square, Trash2, X } from 'lucide-react';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';

export function RulesManagementPage({
  rules = [],
  onEditRule,
  onNewRule,
  onRefreshRules,
  notify
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewRule, setViewRule] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const filtered = rules.filter((r) => {
    if (statusFilter === 'running' && !r.running) return false;
    if (statusFilter === 'stopped' && r.running) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        (r.name || '').toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q) ||
        (r.targetDevices || []).join(',').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleDeploy = async (rule) => {
    setBusyId(rule.ruleId);
    try {
      await api.deployRule(rule.ruleId);
      notify?.('success', `Deployed RxJS rule "${rule.name}".`);
      await onRefreshRules?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleStop = async (rule) => {
    setBusyId(rule.ruleId);
    try {
      await api.stopRule(rule.ruleId);
      notify?.('info', `Stopped rule "${rule.name}".`);
      await onRefreshRules?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (rule) => {
    setBusyId(rule.ruleId);
    try {
      await api.duplicateRule(rule.ruleId);
      notify?.('success', `Duplicated "${rule.name}".`);
      await onRefreshRules?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.ruleId);
    try {
      await api.deleteRule(deleteTarget.ruleId);
      notify?.('info', `Deleted rule "${deleteTarget.name}".`);
      setDeleteTarget(null);
      await onRefreshRules?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setBusyId(null);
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
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
            <Search
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="nf-input"
              placeholder="Search rules or target devices..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>

          <select
            className="nf-select"
            style={{ width: 155 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Rules ({rules.length})</option>
            <option value="running">Running Only</option>
            <option value="stopped">Stopped Only</option>
          </select>
        </div>

        <button type="button" className="nf-btn nf-btn-primary" onClick={onNewRule}>
          <Plus size={14} /> Create Rule in Builder
        </button>
      </div>

      <div className="nf-card">
        <div className="nf-table-wrap">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Rule Name &amp; Description</th>
                <th>Target Device(s)</th>
                <th>Created</th>
                <th>Last Updated</th>
                <th>Deployment</th>
                <th>Execution</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No rules match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((rule) => (
                  <tr key={rule.ruleId}>
                    <td style={{ maxWidth: 320 }}>
                      <div style={{ fontWeight: 700 }}>{rule.name}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        {rule.description || `${rule.graph?.nodes?.length || 0} nodes, ${rule.graph?.edges?.length || 0} edges`}
                      </div>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {(rule.targetDevices || []).length > 0 ? rule.targetDevices.join(', ') : '--'}
                    </td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {rule.createdAt ? new Date(rule.createdAt).toLocaleDateString() : '--'}
                    </td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {rule.updatedAt ? new Date(rule.updatedAt).toLocaleString() : '--'}
                    </td>
                    <td>
                      <span className={`nf-badge ${rule.active ? 'nf-badge-info' : 'nf-badge-neutral'}`}>
                        {rule.active ? 'Deployed' : 'Draft'}
                      </span>
                    </td>
                    <td>
                      <span className={`nf-badge ${rule.running ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                        {rule.running ? 'Running' : 'Stopped'}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="nf-btn"
                          style={{ padding: '5px 8px' }}
                          onClick={() => setViewRule(rule)}
                          title="View JSON"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          className="nf-btn"
                          style={{ padding: '5px 9px' }}
                          onClick={() => onEditRule?.(rule)}
                        >
                          Edit
                        </button>
                        {!rule.running ? (
                          <button
                            type="button"
                            className="nf-btn nf-btn-primary"
                            style={{ padding: '5px 9px' }}
                            disabled={busyId === rule.ruleId}
                            onClick={() => handleDeploy(rule)}
                          >
                            <Play size={12} /> Deploy
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="nf-btn nf-btn-danger"
                            style={{ padding: '5px 9px' }}
                            disabled={busyId === rule.ruleId}
                            onClick={() => handleStop(rule)}
                          >
                            <Square size={12} /> Stop
                          </button>
                        )}
                        <button
                          type="button"
                          className="nf-btn"
                          style={{ padding: '5px 8px' }}
                          disabled={busyId === rule.ruleId}
                          onClick={() => handleDuplicate(rule)}
                          title="Duplicate Rule"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          className="nf-btn nf-btn-danger"
                          style={{ padding: '5px 8px' }}
                          disabled={busyId === rule.ruleId}
                          onClick={() => setDeleteTarget(rule)}
                          title="Delete Rule"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Rule Modal */}
      {viewRule && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(15, 23, 42, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16
          }}
        >
          <div className="nf-card" style={{ width: 'min(760px, 100%)', maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{viewRule.name}</h3>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{viewRule.description}</div>
              </div>
              <button type="button" className="nf-btn" onClick={() => setViewRule(null)}>
                <X size={14} /> Close
              </button>
            </div>
            <div style={{ padding: 16, overflowY: 'auto' }}>
              <pre className="mono" style={{ margin: 0, padding: 14, borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', fontSize: 11, overflowX: 'auto' }}>
                {JSON.stringify(viewRule, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Rule"
        message={`Permanently delete rule "${deleteTarget?.name}"? Any active RxJS stream for this rule will stop immediately.`}
        confirmLabel="Delete Rule"
        loading={busyId === deleteTarget?.ruleId}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
