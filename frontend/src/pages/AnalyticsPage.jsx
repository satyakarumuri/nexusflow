import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { Download, RefreshCw } from 'lucide-react';
import { api } from '../api/client';

export function AnalyticsPage({ devices = [], notify }) {
  const [range, setRange] = useState('daily');
  const [deviceId, setDeviceId] = useState('all');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = () => {
    setLoading(true);
    api
      .getAnalytics({ range, deviceId })
      .then((res) => setData(res))
      .catch((err) => notify?.('error', err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, deviceId]);

  const handleExportCsv = () => {
    const trends = data?.trends || [];
    if (trends.length === 0) {
      notify?.('info', 'No analytics data available to export.');
      return;
    }

    const headers = [
      'Bucket',
      'Avg Temperature (C)',
      'Max Temperature (C)',
      'Avg Pressure (kPa)',
      'Avg Vibration (mm/s)',
      'Samples'
    ];
    const rows = trends.map((t) => [
      t.bucket,
      t.avgTemperature ?? '',
      t.maxTemperature ?? '',
      t.avgPressure ?? '',
      t.avgVibration ?? '',
      t.sampleCount ?? 0
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexusflow-analytics-${deviceId}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const curr = data?.comparison?.current || {};
  const prev = data?.comparison?.previous || {};

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1480, margin: '0 auto' }}>
      {/* Filter Toolbar */}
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
            {['daily', 'weekly', 'monthly'].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                style={{
                  border: 'none',
                  borderRadius: 6,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                  background: range === r ? 'var(--bg-panel)' : 'transparent',
                  color: range === r ? 'var(--accent-blue)' : 'var(--text-secondary)',
                  boxShadow: range === r ? 'var(--shadow-sm)' : 'none'
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <select
            className="nf-select"
            style={{ width: 190 }}
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
          >
            <option value="all">All Devices</option>
            {devices.map((d) => (
              <option key={d.deviceId} value={d.deviceId}>
                {d.deviceId} ({d.name})
              </option>
            ))}
          </select>

          <button type="button" className="nf-btn" onClick={loadAnalytics} disabled={loading}>
            <RefreshCw size={13} /> {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>

        <button type="button" className="nf-btn nf-btn-primary" onClick={handleExportCsv}>
          <Download size={14} /> Export CSV
        </button>
      </div>

      {/* Period-over-Period Comparison Cards */}
      <div className="nf-grid-kpis nf-stagger-grid">
        <ComparisonCard label="Avg Temperature" current={curr.avgTemperature} previous={prev.avgTemperature} unit="°C" />
        <ComparisonCard label="Avg Pressure" current={curr.avgPressure} previous={prev.avgPressure} unit="kPa" />
        <ComparisonCard label="Avg Vibration" current={curr.avgVibration} previous={prev.avgVibration} unit="mm/s" />
        <ComparisonCard label="Period Samples" current={curr.sampleCount} previous={prev.sampleCount} unit="pts" />
      </div>

      {/* Trend Charts */}
      <div className="nf-grid-2 nf-stagger-grid">
        <AnalyticsChartCard title="Temperature Trends" subtitle="Average & Peak temperature (°C)">
          {(data?.trends || []).length === 0 ? (
            <EmptyBox loading={loading} />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="bucket" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Legend />
                <Area type="monotone" dataKey="avgTemperature" name="Avg °C" stroke="#2563eb" fill="rgba(37, 99, 235, 0.16)" strokeWidth={2} />
                <Area type="monotone" dataKey="maxTemperature" name="Max °C" stroke="#e11d48" fill="rgba(225, 29, 72, 0.08)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </AnalyticsChartCard>

        <AnalyticsChartCard title="Pressure Trends" subtitle="Average pressure (kPa)">
          {(data?.trends || []).length === 0 ? (
            <EmptyBox loading={loading} />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="bucket" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="avgPressure" name="Avg kPa" stroke="#7c3aed" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </AnalyticsChartCard>

        <AnalyticsChartCard title="Vibration Trends" subtitle="Average mechanical vibration (mm/s)">
          {(data?.trends || []).length === 0 ? (
            <EmptyBox loading={loading} />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={data.trends}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="bucket" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="avgVibration" name="Avg mm/s" stroke="#d97706" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </AnalyticsChartCard>

        <AnalyticsChartCard title="Device Performance & Alert Frequency" subtitle="Average temperature per device & anomaly counts">
          {(data?.devicePerformance || []).length === 0 && (data?.alertFrequency || []).length === 0 ? (
            <EmptyBox loading={loading} />
          ) : (
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={data?.devicePerformance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="deviceId" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Legend />
                <Bar dataKey="avgTemperature" name="Avg Temp (°C)" fill="#2563eb" radius={[5, 5, 0, 0]} />
                <Bar dataKey="avgPressure" name="Avg Pressure (kPa)" fill="#0284c7" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </AnalyticsChartCard>
      </div>

      {/* Alert Frequency Table & Chart */}
      {(data?.alertFrequency || []).length > 0 && (
        <AnalyticsChartCard title="Alert Frequency Breakdown" subtitle="Alerts triggered by severity over the selected period">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data.alertFrequency}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
              <XAxis dataKey="bucket" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
              <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
              <Legend />
              <Bar dataKey="critical" name="Critical" stackId="a" fill="#e11d48" />
              <Bar dataKey="warning" name="Warning" stackId="a" fill="#d97706" />
              <Bar dataKey="info" name="Info" stackId="a" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </AnalyticsChartCard>
      )}
    </div>
  );
}

function ComparisonCard({ label, current, previous, unit }) {
  const hasBoth = typeof current === 'number' && typeof previous === 'number' && previous !== 0;
  const delta = hasBoth ? Number((((current - previous) / previous) * 100).toFixed(1)) : null;

  return (
    <div className="nf-card" style={{ padding: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div className="mono" style={{ fontSize: 22, fontWeight: 800, marginTop: 6 }}>
        {current !== null && current !== undefined ? `${current} ${unit}` : '--'}
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', marginTop: 4 }}>
        Prior period: {previous !== null && previous !== undefined ? `${previous} ${unit}` : '--'}
        {delta !== null && (
          <span style={{ marginLeft: 6, fontWeight: 700, color: delta > 0 ? 'var(--accent-amber)' : 'var(--accent-emerald)' }}>
            ({delta > 0 ? `+${delta}%` : `${delta}%`})
          </span>
        )}
      </div>
    </div>
  );
}

function AnalyticsChartCard({ title, subtitle, children }) {
  return (
    <div className="nf-card" style={{ padding: 16 }}>
      <div style={{ marginBottom: 12 }}>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{title}</h3>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

function EmptyBox({ loading }) {
  return (
    <div
      style={{
        height: 250,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg-elevated)',
        borderRadius: 8,
        color: 'var(--text-muted)',
        fontSize: 12
      }}
    >
      {loading ? 'Aggregating MongoDB Time-Series data...' : 'No data available for this range yet.'}
    </div>
  );
}
