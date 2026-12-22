import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { Cpu, Plus, Search, Trash2, X, Eye } from 'lucide-react';
import { api } from '../api/client';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Machine3DViewer } from '../components/Machine3DViewer';

const DEVICE_TYPES = [
  'steam-turbine',
  'air-compressor',
  'cnc-spindle',
  'thermal-boiler',
  'industrial-sensor'
];

export function DevicesPage({ devices = [], onRefreshDevices, notify, preselectedDeviceId }) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState(null);
  const [formState, setFormState] = useState({
    deviceId: '',
    name: '',
    deviceType: 'industrial-sensor',
    location: '',
    description: ''
  });
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [detailDeviceId, setDetailDeviceId] = useState(preselectedDeviceId || null);
  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    if (preselectedDeviceId) {
      setDetailDeviceId(preselectedDeviceId);
    }
  }, [preselectedDeviceId]);

  useEffect(() => {
    if (!detailDeviceId) {
      setDetailData(null);
      return;
    }
    setDetailLoading(true);
    api
      .getDeviceDetails(detailDeviceId, 60)
      .then((res) => setDetailData(res))
      .catch((err) => notify?.('error', err.message))
      .finally(() => setDetailLoading(false));
  }, [detailDeviceId, notify]);

  const filteredDevices = devices.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (typeFilter !== 'all' && d.deviceType !== typeFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        d.deviceId.toLowerCase().includes(q) ||
        (d.name || '').toLowerCase().includes(q) ||
        (d.location || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openAddModal = () => {
    setEditingDevice(null);
    setFormState({
      deviceId: '',
      name: '',
      deviceType: 'industrial-sensor',
      location: 'Floor A',
      description: ''
    });
    setFormOpen(true);
  };

  const openEditModal = (device) => {
    setEditingDevice(device);
    setFormState({
      deviceId: device.deviceId,
      name: device.name,
      deviceType: device.deviceType,
      location: device.location,
      description: device.description || ''
    });
    setFormOpen(true);
  };

  const handleSaveDevice = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingDevice) {
        await api.updateDevice(editingDevice.deviceId, {
          name: formState.name,
          deviceType: formState.deviceType,
          location: formState.location,
          description: formState.description
        });
        notify?.('success', `Updated device "${formState.name}".`);
      } else {
        await api.createDevice(formState);
        notify?.('success', `Registered device "${formState.deviceId}".`);
      }
      setFormOpen(false);
      await onRefreshDevices?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteDevice(deleteTarget.deviceId);
      if (detailDeviceId === deleteTarget.deviceId) setDetailDeviceId(null);
      setDeleteTarget(null);
      notify?.('info', `Removed device "${deleteTarget.deviceId}".`);
      await onRefreshDevices?.();
    } catch (err) {
      notify?.('error', err.message);
    } finally {
      setDeleting(false);
    }
  };

  const historyChart = (detailData?.history || []).map((pt) => ({
    time: new Date(pt.timestamp).toLocaleTimeString([], {
      hour12: false,
      minute: '2-digit',
      second: '2-digit'
    }),
    temperature: pt.metrics?.temperature ?? null,
    pressure: pt.metrics?.pressure ?? null,
    vibration: pt.metrics?.vibration ?? null
  }));

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1480, margin: '0 auto' }}>
      {/* Header & Controls */}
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <div style={{ position: 'relative', minWidth: 220, flex: '0 1 280px' }}>
            <Search
              size={14}
              color="var(--text-muted)"
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="text"
              className="nf-input"
              placeholder="Search device ID, name, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32 }}
            />
          </div>

          <select
            className="nf-select"
            style={{ width: 140 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All Status</option>
            <option value="online">Online Only</option>
            <option value="offline">Offline Only</option>
          </select>

          <select
            className="nf-select"
            style={{ width: 170 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="all">All Device Types</option>
            {DEVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <button type="button" className="nf-btn nf-btn-primary" onClick={openAddModal}>
          <Plus size={14} /> Add Device
        </button>
      </div>

      {/* Devices Table */}
      <div className="nf-card">
        <div className="nf-table-wrap">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Device</th>
                <th>Type</th>
                <th>Location</th>
                <th>Status</th>
                <th>Latest Readings</th>
                <th>Last Communication</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDevices.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No devices match the current filters.
                  </td>
                </tr>
              ) : (
                filteredDevices.map((d) => (
                  <tr key={d.deviceId}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Cpu size={15} color="var(--accent-blue)" />
                        <div>
                          <div style={{ fontWeight: 700 }}>{d.name}</div>
                          <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                            {d.deviceId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="nf-badge nf-badge-neutral mono">{d.deviceType}</span>
                    </td>
                    <td>{d.location}</td>
                    <td>
                      <span className={`nf-badge ${d.online ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                        {d.online ? 'Online' : 'Offline'}
                      </span>
                    </td>
                    <td className="mono" style={{ fontSize: 12 }}>
                      {d.latestMetrics
                        ? `T:${d.latestMetrics.temperature ?? '--'}°C  P:${d.latestMetrics.pressure ?? '--'}  V:${d.latestMetrics.vibration ?? '--'}`
                        : 'No telemetry yet'}
                    </td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {d.lastSeen ? new Date(d.lastSeen).toLocaleString() : 'Never connected'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button
                          type="button"
                          className="nf-btn"
                          style={{ padding: '5px 9px' }}
                          onClick={() => setDetailDeviceId(d.deviceId)}
                        >
                          <Eye size={13} /> Details
                        </button>
                        <button
                          type="button"
                          className="nf-btn"
                          style={{ padding: '5px 9px' }}
                          onClick={() => openEditModal(d)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="nf-btn nf-btn-danger"
                          style={{ padding: '5px 9px' }}
                          onClick={() => setDeleteTarget(d)}
                          title="Delete device"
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

      {/* Individual Device Telemetry History Detail Panel */}
      {detailDeviceId && (
        <div className="nf-card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
                Device Details: {detailData?.device?.name || detailDeviceId}
              </h3>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                {detailData?.device?.description || 'Historical Time-Series telemetry from MongoDB'}
              </div>
            </div>
            <button type="button" className="nf-btn" onClick={() => setDetailDeviceId(null)}>
              <X size={14} /> Close
            </button>
          </div>

          {detailLoading ? (
            <div style={{ padding: 28, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
              Loading device telemetry history...
            </div>
          ) : (
            <div className="nf-twin-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 1fr) minmax(0, 1.5fr)', gap: 16, alignItems: 'stretch' }}>
              <Machine3DViewer
                device={detailData?.device || devices.find((d) => d.deviceId === detailDeviceId)}
                height={260}
              />

              {historyChart.length === 0 ? (
                <div style={{ padding: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 13, color: 'var(--text-muted)', background: 'var(--bg-elevated)', borderRadius: 8 }}>
                  No telemetry samples stored for <span className="mono">{detailDeviceId}</span> yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={historyChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                    <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                    <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                    <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                    <Area type="monotone" dataKey="temperature" stroke="#2563eb" fill="rgba(37, 99, 235, 0.14)" strokeWidth={2} isAnimationActive={false} />
                    <Area type="monotone" dataKey="pressure" stroke="#7c3aed" fill="rgba(124, 58, 237, 0.08)" strokeWidth={2} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Device Modal */}
      {formOpen && (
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
          <div className="nf-card" style={{ width: 'min(480px, 100%)', padding: 22, boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                {editingDevice ? `Edit Device: ${editingDevice.deviceId}` : 'Register New IoT Device'}
              </h3>
              <button type="button" className="nf-btn" style={{ padding: '4px 8px' }} onClick={() => setFormOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <form onSubmit={handleSaveDevice} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="nf-field">
                <label>Device ID</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingDevice)}
                  placeholder="e.g. pump-05"
                  value={formState.deviceId}
                  onChange={(e) => setFormState((s) => ({ ...s, deviceId: e.target.value }))}
                />
              </div>

              <div className="nf-field">
                <label>Display Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Coolant Pump #05"
                  value={formState.name}
                  onChange={(e) => setFormState((s) => ({ ...s, name: e.target.value }))}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div className="nf-field">
                  <label>Device Type</label>
                  <select
                    value={formState.deviceType}
                    onChange={(e) => setFormState((s) => ({ ...s, deviceType: e.target.value }))}
                  >
                    {DEVICE_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="nf-field">
                  <label>Location</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Floor B — Cooling Bay"
                    value={formState.location}
                    onChange={(e) => setFormState((s) => ({ ...s, location: e.target.value }))}
                  />
                </div>
              </div>

              <div className="nf-field">
                <label>Description</label>
                <textarea
                  rows={2}
                  value={formState.description}
                  onChange={(e) => setFormState((s) => ({ ...s, description: e.target.value }))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="nf-btn" onClick={() => setFormOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="nf-btn nf-btn-primary" disabled={submitting}>
                  {submitting ? 'Saving...' : editingDevice ? 'Save Changes' : 'Register Device'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Device"
        message={`Are you sure you want to remove "${deleteTarget?.deviceId}" from the device registry? Historical telemetry in MongoDB will remain intact.`}
        confirmLabel="Delete Device"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
