import { useEffect, useRef, useState } from 'react';
import { Box, Cpu, Pause, Play, RotateCcw } from 'lucide-react';
import { Machine3DViewer } from './Machine3DViewer';

const FLOOR_SLOTS = [
  { left: '14%', top: '18%' },
  { left: '62%', top: '16%' },
  { left: '16%', top: '58%' },
  { left: '64%', top: '56%' },
  { left: '40%', top: '38%' },
  { left: '40%', top: '12%' }
];

function getMachinePalette(device) {
  const temp = device?.latestMetrics?.temperature;
  const vib = device?.latestMetrics?.vibration;
  const isAlert =
    device?.online && ((typeof temp === 'number' && temp > 80) || (typeof vib === 'number' && vib > 4));

  if (isAlert) {
    return {
      mode: 'alert',
      top: 'linear-gradient(135deg, #fb7185, #e11d48)',
      front: '#be123c',
      side: '#9f1239',
      ring: 'rgba(244, 63, 94, 0.55)',
      beacon: '#f43f5e'
    };
  }
  if (device?.online) {
    return {
      mode: 'online',
      top: 'linear-gradient(135deg, #38bdf8, #2563eb)',
      front: '#1d4ed8',
      side: '#1e40af',
      ring: 'rgba(37, 99, 235, 0.5)',
      beacon: '#10b981'
    };
  }
  return {
    mode: 'offline',
    top: 'linear-gradient(135deg, #cbd5e1, #94a3b8)',
    front: '#64748b',
    side: '#475569',
    ring: 'rgba(148, 163, 184, 0.35)',
    beacon: '#94a3b8'
  };
}

/**
 * Interactive 3D Isometric Digital Twin Factory Floor with smooth Auto-Orbit camera motion.
 */
export function DigitalTwin3D({ devices = [], onInspectDevice }) {
  const [rotateX, setRotateX] = useState(54);
  const [rotateZ, setRotateZ] = useState(-32);
  const [autoOrbit, setAutoOrbit] = useState(true);
  const [selectedId, setSelectedId] = useState(devices[0]?.deviceId || 'turbine-01');
  const dragRef = useRef(null);

  const selectedDevice =
    devices.find((d) => d.deviceId === selectedId) || devices[0] || null;

  // Continuous gentle 3D camera orbit so 3D depth & parallax are immediately visible
  useEffect(() => {
    if (!autoOrbit) return;
    let rafId = 0;
    const start = performance.now();

    function tick(now) {
      if (!dragRef.current) {
        const elapsed = (now - start) / 1000;
        setRotateZ(-26 + Math.sin(elapsed * 0.65) * 18);
        setRotateX(54 + Math.cos(elapsed * 0.45) * 5);
      }
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoOrbit]);

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
    setAutoOrbit(false);
    dragRef.current = { x: e.clientX, y: e.clientY, rx: rotateX, rz: rotateZ };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    setRotateZ(Math.max(-75, Math.min(75, dragRef.current.rz + dx * 0.35)));
    setRotateX(Math.max(30, Math.min(72, dragRef.current.rx - dy * 0.25)));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="nf-card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Box size={17} color="var(--accent-blue)" />
          <div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
              3D Plant Floor Digital Twin
            </h3>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Live 3D perspective floor • Drag anywhere to rotate manually or click any machine
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`nf-btn ${autoOrbit ? 'nf-btn-primary' : ''}`}
            style={{ padding: '5px 10px' }}
            onClick={() => setAutoOrbit((v) => !v)}
          >
            {autoOrbit ? <Pause size={12} /> : <Play size={12} />}
            {autoOrbit ? '3D Orbit: On' : '3D Orbit: Off'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
            <span>Angle</span>
            <input
              type="range"
              min={-70}
              max={70}
              value={Math.round(rotateZ)}
              onChange={(e) => {
                setAutoOrbit(false);
                setRotateZ(Number(e.target.value));
              }}
              style={{ width: 90 }}
            />
          </div>

          <button
            type="button"
            className="nf-btn"
            style={{ padding: '5px 10px' }}
            onClick={() => {
              setRotateX(54);
              setRotateZ(-32);
              setAutoOrbit(true);
            }}
          >
            <RotateCcw size={12} /> Reset
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.8fr) minmax(250px, 1fr)',
          gap: 16
        }}
        className="nf-twin-grid"
      >
        {/* 3D Isometric Viewport */}
        <div
          className="nf-3d-viewport"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          style={{ cursor: 'grab' }}
        >
          <div
            className="nf-3d-floor"
            style={{
              transform: `rotateX(${rotateX.toFixed(2)}deg) rotateZ(${rotateZ.toFixed(2)}deg)`
            }}
          >
            {devices.slice(0, 6).map((device, index) => {
              const slot = FLOOR_SLOTS[index % FLOOR_SLOTS.length];
              const palette = getMachinePalette(device);
              const isSelected = selectedDevice?.deviceId === device.deviceId;

              return (
                <button
                  key={device.deviceId}
                  type="button"
                  className="nf-3d-machine-btn"
                  style={{ left: slot.left, top: slot.top }}
                  onClick={() => setSelectedId(device.deviceId)}
                >
                  <div className="nf-3d-box">
                    <div
                      className="nf-3d-base-ring"
                      style={{ borderColor: palette.ring }}
                    />
                    <div
                      className="nf-3d-face nf-3d-face-top"
                      style={{
                        background: palette.top,
                        boxShadow: isSelected ? '0 0 0 3px #ffffff, 0 0 20px rgba(37, 99, 235, 0.75)' : 'none'
                      }}
                    >
                      <Cpu size={20} color="#ffffff" />
                    </div>
                    <div className="nf-3d-face nf-3d-face-front" style={{ background: palette.front }} />
                    <div className="nf-3d-face nf-3d-face-back" style={{ background: palette.front }} />
                    <div className="nf-3d-face nf-3d-face-right" style={{ background: palette.side }} />
                    <div className="nf-3d-face nf-3d-face-left" style={{ background: palette.side }} />

                    <div className="nf-3d-rotor" />
                    <div
                      className="nf-3d-beacon"
                      style={{
                        background: palette.beacon,
                        boxShadow: `0 0 14px ${palette.beacon}`
                      }}
                    />
                  </div>

                  <div className="nf-3d-label mono">{device.deviceId}</div>
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div
            style={{
              position: 'absolute',
              left: 12,
              bottom: 10,
              display: 'flex',
              gap: 10,
              fontSize: 10,
              fontWeight: 700,
              background: 'var(--bg-panel)',
              padding: '5px 10px',
              borderRadius: 999,
              border: '1px solid var(--border-subtle)',
              boxShadow: 'var(--shadow-sm)'
            }}
          >
            <span style={{ color: 'var(--accent-blue)' }}>● Online</span>
            <span style={{ color: 'var(--accent-rose)' }}>● Overheat / Alert</span>
            <span style={{ color: 'var(--text-muted)' }}>● Offline</span>
          </div>
        </div>

        {/* Selected 3D Machine Telemetry Readout */}
        <div
          style={{
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 12,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 12
          }}
        >
          {selectedDevice ? (
            <>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="mono" style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent-blue)' }}>
                    {selectedDevice.deviceId}
                  </span>
                  <span className={`nf-badge ${selectedDevice.online ? 'nf-badge-success' : 'nf-badge-neutral'}`}>
                    {selectedDevice.online && <span className="nf-live-dot" />}
                    {selectedDevice.online ? 'Online' : 'Offline'}
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, marginTop: 4 }}>{selectedDevice.name}</div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                  {selectedDevice.location} • {selectedDevice.deviceType}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <MetricMini label="Temperature" value={selectedDevice.latestMetrics?.temperature !== undefined ? `${selectedDevice.latestMetrics.temperature}°C` : '--'} />
                <MetricMini label="Pressure" value={selectedDevice.latestMetrics?.pressure !== undefined ? `${selectedDevice.latestMetrics.pressure} kPa` : '--'} />
                <MetricMini label="Vibration" value={selectedDevice.latestMetrics?.vibration !== undefined ? `${selectedDevice.latestMetrics.vibration} mm/s` : '--'} />
                <MetricMini label="RPM" value={selectedDevice.latestMetrics?.rpm ?? '--'} />
              </div>

              <Machine3DViewer device={selectedDevice} height={220} />

              <button
                type="button"
                className="nf-btn nf-btn-primary"
                onClick={() => onInspectDevice?.(selectedDevice.deviceId)}
              >
                Inspect Device History
              </button>
            </>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', margin: 'auto', textAlign: 'center' }}>
              No registered devices to render in 3D view.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function MetricMini({ label, value }) {
  return (
    <div
      style={{
        background: 'var(--bg-panel)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 8,
        padding: '8px 10px'
      }}
    >
      <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
        {label}
      </div>
      <div className="mono" style={{ fontSize: 14, fontWeight: 800, marginTop: 3 }}>
        {value}
      </div>
    </div>
  );
}
