import { useEffect, useState } from 'react';
import { Activity, Cpu, Database, HeartPulse, RefreshCw, Wifi } from 'lucide-react';
import { api } from '../api/client';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(sec = 0) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}h ${m}m ${s}s`;
}

export function SystemHealthPage({ wsConnected, notify }) {
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadHealth = () => {
    setLoading(true);
    api
      .getSystemHealth()
      .then((res) => setHealth(res))
      .catch((err) => notify?.('error', err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHealth();
    const timer = setInterval(loadHealth, 5000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const apiInfo = health?.api || {};
  const mongoInfo = health?.mongodb || {};
  const wsInfo = health?.websocket || {};
  const ingestion = health?.ingestion || {};
  const storage = health?.storage || {};
  const runtime = health?.runtime || {};

  return (
    <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 1480, margin: '0 auto' }}>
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <HeartPulse size={18} color="var(--accent-emerald)" />
          <div>
            <div style={{ fontSize: 14, fontWeight: 700 }}>Infrastructure &amp; Runtime Telemetry</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Live metrics polled from Express, MongoDB, WebSocket server, and RxJS engine</div>
          </div>
        </div>
        <button type="button" className="nf-btn" onClick={loadHealth} disabled={loading}>
          <RefreshCw size={13} /> {loading ? 'Checking...' : 'Refresh Now'}
        </button>
      </div>

      {/* Primary Service Health Indicators */}
      <div className="nf-grid-kpis nf-stagger-grid">
        <HealthCard
          icon={Cpu}
          title="Backend API"
          status={apiInfo.status === 'online' ? 'Healthy' : 'Unknown'}
          ok={apiInfo.status === 'online'}
          primary={apiInfo.uptimeSec !== undefined ? formatUptime(apiInfo.uptimeSec) : '--'}
          details={[
            `Node ${apiInfo.nodeVersion || '--'}`,
            `Memory: ${apiInfo.heapUsedMb ?? '--'} / ${apiInfo.memoryRssMb ?? '--'} MB`
          ]}
        />
        <HealthCard
          icon={Database}
          title="MongoDB Time-Series"
          status={mongoInfo.connected ? 'Connected' : 'Disconnected'}
          ok={Boolean(mongoInfo.connected)}
          primary={`v${mongoInfo.version || '--'}`}
          details={[
            `Ping latency: ${mongoInfo.latencyMs ?? '--'} ms`,
            `Collection: ${storage.collection || 'telemetry'}`
          ]}
        />
        <HealthCard
          icon={Wifi}
          title="WebSocket Stream"
          status={wsConnected ? 'Live' : 'Disconnected'}
          ok={wsConnected}
          primary={`${wsInfo.connectedClients ?? 0} clients`}
          details={[
            `Endpoint: /ws`,
            `Simulator: ${runtime.simulatorRunning ? 'Running' : 'Idle'}`
          ]}
        />
        <HealthCard
          icon={Activity}
          title="RxJS & Ingestion"
          status="Operational"
          ok={Boolean(health)}
          primary={`${(ingestion.writesPerSec || 0).toLocaleString()} /s`}
          details={[
            `Active Rules: ${runtime.activePipelines ?? 0}`,
            `Flush latency: ${ingestion.lastFlushLatencyMs ?? 0} ms`
          ]}
        />
      </div>

      {/* Detailed Database & Ingestion Metrics */}
      <div className="nf-grid-2 nf-stagger-grid">
        <div className="nf-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700 }}>
            MongoDB Time-Series Storage Statistics
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <StatRow label="Total Telemetry Points" value={(storage.count || 0).toLocaleString()} />
            <StatRow label="Compressed Disk Footprint" value={formatBytes(storage.storageSizeBytes)} />
            <StatRow label="Uncompressed Data Size" value={formatBytes(storage.uncompressedSizeBytes)} />
            <StatRow label="Index Size" value={formatBytes(storage.totalIndexSizeBytes)} />
            <StatRow label="Average Document Size" value={`${storage.avgObjSizeBytes || 0} bytes`} />
            <StatRow label="Time-Series Compression Ratio" value={`${storage.compressionRatio || 1}x`} />
          </div>
        </div>

        <div className="nf-card" style={{ padding: 18 }}>
          <h3 style={{ margin: '0 0 14px', fontSize: 14, fontWeight: 700 }}>
            Ingestion Pipeline &amp; Buffer Diagnostics
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <StatRow label="Current Ingestion Rate" value={`${(ingestion.writesPerSec || 0).toLocaleString()} writes/sec`} />
            <StatRow label="Session Total Ingested" value={(ingestion.totalIngested || 0).toLocaleString()} />
            <StatRow label="Pending Write Buffer Depth" value={`${ingestion.bufferDepth ?? 0} docs`} />
            <StatRow label="Last Batch Flush Latency" value={`${ingestion.lastFlushLatencyMs ?? 0} ms`} />
            <StatRow label="Compiled RxJS Pipelines" value={`${runtime.activePipelines ?? 0} active`} />
            <StatRow label="MongoDB Ping Latency" value={`${mongoInfo.latencyMs ?? '--'} ms`} />
          </div>
        </div>
      </div>
    </div>
  );
}

function HealthCard({ icon: Icon, title, status, ok, primary, details = [] }) {
  return (
    <div className="nf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)' }}>
          <Icon size={15} color={ok ? 'var(--accent-blue)' : 'var(--accent-rose)'} />
          {title}
        </div>
        <span className={`nf-badge ${ok ? 'nf-badge-success' : 'nf-badge-danger'}`}>{status}</span>
      </div>
      <div className="mono" style={{ fontSize: 22, fontWeight: 800 }}>
        {primary}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {details.map((d) => (
          <div key={d} className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            {d}
          </div>
        ))}
      </div>
    </div>
  );
}

function StatRow({ label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '8px 10px',
        borderRadius: 8,
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-subtle)',
        fontSize: 13
      }}
    >
      <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
      <span className="mono" style={{ fontWeight: 700 }}>{value}</span>
    </div>
  );
}
