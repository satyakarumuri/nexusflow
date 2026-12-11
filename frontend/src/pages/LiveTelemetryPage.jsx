import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { Flame, Play, RefreshCw, Square } from 'lucide-react';
import { api } from '../api/client';

const METRICS = [
  { key: 'temperature', label: 'Temperature (°C)', color: '#2563eb', warnLine: 80 },
  { key: 'pressure', label: 'Pressure (kPa)', color: '#7c3aed', warnLine: null },
  { key: 'vibration', label: 'Vibration (mm/s)', color: '#d97706', warnLine: 4 },
  { key: 'rpm', label: 'RPM', color: '#059669', warnLine: null },
  { key: 'power', label: 'Power (kW)', color: '#0284c7', warnLine: null }
];

const RANGES = [
  { value: '15m', label: 'Last 15 Min' },
  { value: '1h', label: 'Last 1 Hour' },
  { value: '24h', label: 'Last 24 Hours' },
  { value: '7d', label: 'Last 7 Days' }
];

export function LiveTelemetryPage({
  devices = [],
  telemetryByDevice = {},
  defaultRange = '1h',
  simRunning,
  onStartSim,
  onStopSim,
  onInjectSpike
}) {
  const [selectedDevice, setSelectedDevice] = useState(devices[0]?.deviceId || 'turbine-01');
  const [selectedMetric, setSelectedMetric] = useState('temperature');
  const [timeRange, setTimeRange] = useState(defaultRange || '1h');
  const [historicalReadings, setHistoricalReadings] = useState([]);
  const [loading, setLoading] = useState(false);

  const metricInfo = METRICS.find((m) => m.key === selectedMetric) || METRICS[0];

  const fetchHistory = () => {
    setLoading(true);
    api
      .getRecentTelemetry(selectedDevice, 120, timeRange)
      .then((res) => setHistoricalReadings(res.readings || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDevice, timeRange]);

  // Merge stored historical points with incoming live WebSocket samples
  const mergedReadings = useMemo(() => {
    const live = telemetryByDevice[selectedDevice] || [];
    const byTime = new Map();
    for (const r of historicalReadings) {
      byTime.set(new Date(r.timestamp).toISOString(), r);
    }
    for (const r of live) {
      byTime.set(new Date(r.timestamp).toISOString(), r);
    }
    return Array.from(byTime.values())
      .sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp))
      .slice(-120);
  }, [historicalReadings, selectedDevice, telemetryByDevice]);

  const chartData = useMemo(
    () =>
      mergedReadings.map((pt) => ({
        time: new Date(pt.timestamp).toLocaleTimeString([], {
          hour12: false,
          minute: '2-digit',
          second: '2-digit'
        }),
        value: pt.metrics?.[selectedMetric] ?? null
      })),
    [mergedReadings, selectedMetric]
  );

  const tableRows = useMemo(() => [...mergedReadings].reverse().slice(0, 20), [mergedReadings]);

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 1480, margin: '0 auto' }}>
      {/* Filters & Simulator Controls */}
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
          <select
            className="nf-select"
            style={{ width: 190 }}
            value={selectedDevice}
            onChange={(e) => setSelectedDevice(e.target.value)}
          >
            {(devices.length > 0 ? devices : [{ deviceId: 'turbine-01', name: 'turbine-01' }]).map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.deviceId} ({d.name || d.deviceId})
              </option>
            ))}
          </select>

          <select
            className="nf-select"
            style={{ width: 175 }}
            value={selectedMetric}
            onChange={(e) => setSelectedMetric(e.target.value)}
          >
            {METRICS.map((m) => (
              <option key={m.key} value={m.key}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            className="nf-select"
            style={{ width: 145 }}
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
          >
            {RANGES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>

          <button type="button" className="nf-btn" onClick={fetchHistory} disabled={loading}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8 }}>
          {!simRunning ? (
            <button type="button" className="nf-btn nf-btn-primary" onClick={onStartSim}>
              <Play size={13} /> Start Stream
            </button>
          ) : (
            <button type="button" className="nf-btn nf-btn-danger" onClick={onStopSim}>
              <Square size={13} /> Stop Stream
            </button>
          )}
          <button
            type="button"
            className="nf-btn nf-btn-amber"
            onClick={() => onInjectSpike?.(selectedDevice, selectedMetric)}
          >
            <Flame size={13} /> Inject Spike
          </button>
        </div>
      </div>

      {/* Live Recharts Visualization */}
      <div className="nf-card" style={{ padding: 18 }}>
        <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
              Live Stream: <span className="mono" style={{ color: metricInfo.color }}>{selectedDevice}</span> — {metricInfo.label}
            </h3>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
              Showing {chartData.length} combined historical &amp; real-time WebSocket points
            </div>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div
            style={{
              height: 280,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'var(--bg-elevated)',
              borderRadius: 8,
              color: 'var(--text-muted)',
              fontSize: 13
            }}
          >
            {loading ? 'Loading telemetry history...' : 'No telemetry points found for this device and time range.'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={290}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="ltGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={metricInfo.color} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={metricInfo.color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fontSize: 11 }} minTickGap={22} />
              <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
              <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
              {metricInfo.warnLine !== null && (
                <ReferenceLine
                  y={metricInfo.warnLine}
                  stroke="#e11d48"
                  strokeDasharray="4 4"
                  label={{ value: `Threshold ${metricInfo.warnLine}`, fill: '#e11d48', fontSize: 11, position: 'insideTopRight' }}
                />
              )}
              <Area type="monotone" dataKey="value" stroke={metricInfo.color} strokeWidth={2} fill="url(#ltGrad)" isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Live Sensor Readings Table */}
      <div className="nf-card">
        <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', fontSize: 14, fontWeight: 700 }}>
          Latest Telemetry Packets ({selectedDevice})
        </div>
        <div className="nf-table-wrap">
          <table className="nf-table">
            <thead>
              <tr>
                <th>Device ID</th>
                <th>Temperature</th>
                <th>Pressure</th>
                <th>Vibration</th>
                <th>RPM</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--text-muted)' }}>
                    No sensor readings available yet.
                  </td>
                </tr>
              ) : (
                tableRows.map((row, idx) => (
                  <tr key={`${row.timestamp}-${idx}`}>
                    <td className="mono" style={{ fontWeight: 600 }}>{row.deviceId}</td>
                    <td className="mono">{row.metrics?.temperature !== undefined ? `${row.metrics.temperature} °C` : '--'}</td>
                    <td className="mono">{row.metrics?.pressure !== undefined ? `${row.metrics.pressure} kPa` : '--'}</td>
                    <td className="mono">{row.metrics?.vibration !== undefined ? `${row.metrics.vibration} mm/s` : '--'}</td>
                    <td className="mono">{row.metrics?.rpm ?? '--'}</td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                      {new Date(row.timestamp).toLocaleString()}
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
