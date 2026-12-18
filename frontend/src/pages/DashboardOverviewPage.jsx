import { useMemo, useState } from 'react';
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
  Tooltip
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Bell,
  Cpu,
  Database,
  GitBranch,
  Radio,
  Wifi,
  WifiOff,
  Flame,
  Play,
  Square
} from 'lucide-react';
import { DigitalTwin3D } from '../components/DigitalTwin3D';
import { Tilt3DCard } from '../components/common/Tilt3DCard';
import { AnimatedNumber } from '../components/common/AnimatedNumber';

export function DashboardOverviewPage({
  devices = [],
  rules = [],
  alerts = [],
  alertSummary,
  activities = [],
  telemetryByDevice = {},
  analytics,
  stats,
  wsConnected,
  simRunning,
  onStartSim,
  onStopSim,
  onInjectSpike,
  onInspectDevice,
  onNavigate
}) {
  const [guideDismissed, setGuideDismissed] = useState(false);

  const totalDevices = devices.length;
  const onlineDevices = devices.filter((d) => d.online).length;
  const offlineDevices = totalDevices - onlineDevices;
  const activeRulesCount = rules.filter((r) => r.running).length;
  const totalAlertsCount = alertSummary?.total ?? alerts.length;
  const criticalAlertsCount =
    alertSummary?.criticalOpen ?? alerts.filter((a) => a.severity === 'critical' && !a.resolved).length;

  // Build real-time temperature & pressure series from primary device or most active device
  const primaryDeviceId =
    devices.find((d) => d.online)?.deviceId || devices[0]?.deviceId || 'turbine-01';

  const liveSeries = useMemo(() => {
    const list = telemetryByDevice[primaryDeviceId] || [];
    return list.slice(-40).map((pt) => ({
      time: new Date(pt.timestamp).toLocaleTimeString([], {
        hour12: false,
        minute: '2-digit',
        second: '2-digit'
      }),
      temperature: pt.metrics?.temperature ?? null,
      pressure: pt.metrics?.pressure ?? null
    }));
  }, [primaryDeviceId, telemetryByDevice]);

  const deviceActivityData = useMemo(
    () =>
      devices.map((d) => ({
        deviceId: d.deviceId,
        samples: d.sampleCount || 0
      })),
    [devices]
  );

  const alertFrequencyData = useMemo(() => {
    if (analytics?.alertFrequency?.length) {
      return analytics.alertFrequency.map((b) => ({
        bucket: b.bucket.slice(-5),
        critical: b.critical || 0,
        warning: b.warning || 0
      }));
    }
    // Fallback grouping from live alerts in memory if analytics buckets are empty
    const map = new Map();
    for (const a of alerts.slice(0, 50)) {
      const label = new Date(a.createdAt).toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit'
      });
      if (!map.has(label)) map.set(label, { bucket: label, critical: 0, warning: 0 });
      const entry = map.get(label);
      if (a.severity === 'critical') entry.critical += 1;
      else entry.warning += 1;
    }
    return Array.from(map.values()).reverse();
  }, [alerts, analytics]);

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 1480, margin: '0 auto' }}>
      {/* Friendly 3-Step Quick Start Guide */}
      {!guideDismissed && (
        <div
          className="nf-card"
          style={{
            padding: 16,
            background: 'linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)',
            borderColor: 'rgba(37, 99, 235, 0.25)',
            display: 'flex',
            flexDirection: 'column',
            gap: 12
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
                Quick Start: Watch NexusFlow in Action
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                Follow these 3 simple steps to stream sensor data, see live wires glow, and trigger an alert.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setGuideDismissed(true)}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              Hide
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>1. Start Live Sensors</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Stream turbine &amp; plant data</div>
              </div>
              {!simRunning ? (
                <button type="button" className="nf-btn nf-btn-primary" style={{ padding: '5px 10px' }} onClick={onStartSim}>
                  Start
                </button>
              ) : (
                <span className="nf-badge nf-badge-success">Running</span>
              )}
            </div>

            <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>2. View Visual Rules</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Edit or drag &amp; drop rules</div>
              </div>
              <button type="button" className="nf-btn" style={{ padding: '5px 10px' }} onClick={() => onNavigate('builder')}>
                Open Builder
              </button>
            </div>

            <div style={{ padding: 12, borderRadius: 9, background: 'var(--bg-panel)', border: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>3. Test Heat Alert</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Spike turbine temp &gt; 80°C</div>
              </div>
              <button type="button" className="nf-btn nf-btn-amber" style={{ padding: '5px 10px' }} onClick={onInjectSpike}>
                Trigger Spike
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Action Bar */}
      <div
        className="nf-card"
        style={{
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {simRunning ? (
            <span className="nf-eq-bars" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          ) : (
            <Radio size={16} color="var(--accent-blue)" />
          )}
          <span style={{ fontSize: 13, fontWeight: 600 }}>
            Plant Telemetry Overview — Monitoring{' '}
            <span className="mono">{primaryDeviceId}</span>
          </span>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            ({(stats?.ingestion?.writesPerSec || 0).toLocaleString()} writes/sec)
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!simRunning ? (
            <button type="button" className="nf-btn nf-btn-primary" onClick={onStartSim}>
              <Play size={13} /> Start Telemetry Simulator
            </button>
          ) : (
            <button type="button" className="nf-btn nf-btn-danger" onClick={onStopSim}>
              <Square size={13} /> Stop Simulator
            </button>
          )}
          <button type="button" className="nf-btn nf-btn-amber" onClick={onInjectSpike}>
            <Flame size={13} /> Inject Anomaly Spike
          </button>
        </div>
      </div>

      {/* 6 KPI Cards */}
      <div className="nf-grid-kpis nf-stagger-grid">
        <KpiCard icon={Cpu} accent="var(--accent-blue)" label="Total Devices" value={totalDevices} sub="Registered assets" onClick={() => onNavigate('devices')} />
        <KpiCard icon={Wifi} accent="var(--accent-emerald)" label="Online Devices" value={onlineDevices} sub="Active in last 15s" onClick={() => onNavigate('devices')} />
        <KpiCard icon={WifiOff} accent="var(--text-muted)" label="Offline Devices" value={offlineDevices} sub="No recent heartbeat" onClick={() => onNavigate('devices')} />
        <KpiCard icon={GitBranch} accent="var(--accent-violet)" label="Active Rules" value={activeRulesCount} sub={`${rules.length} total rules`} onClick={() => onNavigate('rules')} />
        <KpiCard icon={Bell} accent="var(--accent-amber)" label="Total Alerts" value={totalAlertsCount} sub="Persisted in MongoDB" onClick={() => onNavigate('alerts')} />
        <KpiCard icon={AlertTriangle} accent="var(--accent-rose)" label="Critical Alerts" value={criticalAlertsCount} sub="Open critical issues" onClick={() => onNavigate('alerts')} />
      </div>

      {/* 3D Isometric Digital Twin Plant Floor */}
      <DigitalTwin3D
        devices={devices}
        onInspectDevice={(deviceId) => {
          if (onInspectDevice) onInspectDevice(deviceId);
          else onNavigate('devices');
        }}
      />

      {/* 4 Real-Time Charts */}
      <div className="nf-grid-2 nf-stagger-grid">
        <ChartCard title={`Real-Time Temperature (${primaryDeviceId})`} subtitle="Live WebSocket & Time-Series stream (°C)">
          {liveSeries.length === 0 ? (
            <EmptyChartState label="No telemetry points yet. Start the simulator to stream temperature data." />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <AreaChart data={liveSeries}>
                <defs>
                  <linearGradient id="ovTempGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fontSize: 11 }} minTickGap={22} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="temperature" stroke="#2563eb" strokeWidth={2} fill="url(#ovTempGrad)" isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title={`Pressure Monitoring (${primaryDeviceId})`} subtitle="Real-time pressure telemetry (kPa)">
          {liveSeries.length === 0 ? (
            <EmptyChartState label="Waiting for pressure readings from MongoDB or WebSocket stream." />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <LineChart data={liveSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="time" stroke="var(--text-muted)" tick={{ fontSize: 11 }} minTickGap={22} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} domain={['auto', 'auto']} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Line type="monotone" dataKey="pressure" stroke="#7c3aed" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Device Activity" subtitle="Total telemetry samples ingested per device">
          {deviceActivityData.every((d) => d.samples === 0) ? (
            <EmptyChartState label="No samples ingested yet across registered devices." />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={deviceActivityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="deviceId" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="samples" fill="#0284c7" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Alert Frequency" subtitle="Critical & warning anomalies over time">
          {alertFrequencyData.length === 0 ? (
            <EmptyChartState label="No alerts recorded in the selected window." />
          ) : (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={alertFrequencyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" />
                <XAxis dataKey="bucket" stroke="var(--text-muted)" tick={{ fontSize: 11 }} />
                <YAxis stroke="var(--text-muted)" tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={{ background: 'var(--bg-panel)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="critical" stackId="a" fill="#e11d48" radius={[0, 0, 0, 0]} />
                <Bar dataKey="warning" stackId="a" fill="#d97706" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      {/* Device Health & System Connection Row */}
      <div className="nf-grid-2">
        <div className="nf-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Device Health Overview</h3>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Live connectivity based on latest telemetry timestamp</div>
            </div>
            <button type="button" className="nf-btn" onClick={() => onNavigate('devices')}>
              Manage Devices
            </button>
          </div>
          <div className="nf-table-wrap">
            <table className="nf-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Status</th>
                  <th>Temp</th>
                  <th>Pressure</th>
                  <th>Last Seen</th>
                </tr>
              </thead>
              <tbody>
                {devices.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No registered devices.
                    </td>
                  </tr>
                ) : (
                  devices.slice(0, 6).map((d) => (
                    <tr key={d.deviceId}>
                      <td>
                        <div style={{ fontWeight: 600 }}>{d.name}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{d.deviceId}</div>
                      </td>
                      <td>
                        <span className={`nf-badge ${d.online ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                          {d.online ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="mono">{d.latestMetrics?.temperature !== undefined ? `${d.latestMetrics.temperature}°C` : '--'}</td>
                      <td className="mono">{d.latestMetrics?.pressure !== undefined ? `${d.latestMetrics.pressure} kPa` : '--'}</td>
                      <td className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {d.lastSeen ? new Date(d.lastSeen).toLocaleTimeString([], { hour12: false }) : 'Never'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="nf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>System Connection &amp; Active Rules</h3>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Live backend &amp; RxJS execution status</div>
            </div>
            <button type="button" className="nf-btn" onClick={() => onNavigate('health')}>
              System Health
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <StatusTile
              icon={Database}
              label="MongoDB Time-Series"
              value={`${(stats?.storage?.count || 0).toLocaleString()} docs`}
              badge={`${stats?.storage?.compressionRatio || 1}x ratio`}
              ok={Boolean(stats)}
            />
            <StatusTile
              icon={Activity}
              label="WebSocket Stream"
              value={wsConnected ? 'Connected' : 'Disconnected'}
              badge={`${stats?.ingestion?.writesPerSec || 0} /s`}
              ok={wsConnected}
            />
          </div>

          <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Active Rule Summary</span>
              <button type="button" className="nf-btn" style={{ padding: '4px 10px' }} onClick={() => onNavigate('rules')}>
                All Rules
              </button>
            </div>
            {rules.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No rules configured yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {rules.slice(0, 4).map((r) => (
                  <div
                    key={r.ruleId}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--bg-elevated)',
                      border: '1px solid var(--border-subtle)'
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600 }}>{r.name}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Devices: {(r.targetDevices || []).join(', ') || 'All'}
                      </div>
                    </div>
                    <span className={`nf-badge ${r.running ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                      {r.running ? 'Running' : 'Stopped'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Alerts & Recent Activities */}
      <div className="nf-grid-2">
        <div className="nf-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Recent Alerts</h3>
            <button type="button" className="nf-btn" onClick={() => onNavigate('alerts')}>
              Alert Center
            </button>
          </div>
          {alerts.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
              No alerts triggered yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {alerts.slice(0, 5).map((a) => (
                <div
                  key={a.alertId}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span className={`nf-badge ${a.severity === 'critical' ? 'nf-badge-danger' : 'nf-badge-warning'}`}>
                        {a.severity}
                      </span>
                      <span className="mono" style={{ fontSize: 11, fontWeight: 600 }}>{a.deviceId}</span>
                      {a.delivery?.simulated && (
                        <span className="nf-badge nf-badge-neutral">Mock SMS</span>
                      )}
                    </div>
                    <div style={{ fontSize: 12, marginTop: 4 }}>{a.message}</div>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(a.createdAt).toLocaleTimeString([], { hour12: false })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="nf-card" style={{ padding: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>Recent Activities</h3>
            <button type="button" className="nf-btn" onClick={() => onNavigate('activities')}>
              Full Audit Log
            </button>
          </div>
          {activities.length === 0 ? (
            <div style={{ padding: 20, textAlign: 'center', fontSize: 12, color: 'var(--text-muted)' }}>
              No activities recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {activities.slice(0, 5).map((act) => (
                <div
                  key={act.activityId}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'var(--bg-elevated)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 10
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600 }}>{act.title}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                      {act.description} • <span className="mono">{act.actor}</span>
                    </div>
                  </div>
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {new Date(act.createdAt).toLocaleTimeString([], { hour12: false })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ icon: Icon, accent, label, value, sub, onClick }) {
  return (
    <Tilt3DCard
      className={onClick ? 'nf-card-interactive' : ''}
      onClick={onClick}
      style={{
        padding: 16,
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          {label}
        </span>
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 7,
            background: 'var(--bg-elevated)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: accent,
            transform: 'translateZ(12px)'
          }}
        >
          <Icon size={15} />
        </div>
      </div>
      <div className="mono" style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)', transform: 'translateZ(16px)' }}>
        <AnimatedNumber value={value} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>{sub}</div>
    </Tilt3DCard>
  );
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="nf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700 }}>{title}</h3>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</div>
      </div>
      {children}
    </div>
  );
}

function EmptyChartState({ label }) {
  return (
    <div
      style={{
        height: 230,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: 20,
        fontSize: 12,
        color: 'var(--text-muted)',
        background: 'var(--bg-elevated)',
        borderRadius: 8,
        border: '1px dashed var(--border-strong)'
      }}
    >
      {label}
    </div>
  );
}

function StatusTile({ icon: Icon, label, value, badge, ok }) {
  return (
    <div
      style={{
        padding: 12,
        borderRadius: 8,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Icon size={14} color={ok ? 'var(--accent-emerald)' : 'var(--accent-rose)'} />
        <span className={`nf-badge ${ok ? 'nf-badge-success' : 'nf-badge-danger'}`}>{badge}</span>
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</div>
      <div className="mono" style={{ fontSize: 14, fontWeight: 700 }}>{value}</div>
    </div>
  );
}
