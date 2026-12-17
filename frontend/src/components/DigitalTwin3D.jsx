import { useRef, useState } from 'react';
import { Box, Cpu, RotateCcw } from 'lucide-react';

const FLOOR_SLOTS = [
  { left: '14%', top: '20%' },
  { left: '62%', top: '18%' },
  { left: '18%', top: '60%' },
  { left: '66%', top: '58%' },
  { left: '40%', top: '38%' },
  { left: '42%', top: '14%' }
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
      beacon: '#f43f5e'
    };
  }
  if (device?.online) {
    return {
      mode: 'online',
      top: 'linear-gradient(135deg, #38bdf8, #2563eb)',
      front: '#1d4ed8',
      side: '#1e40af',
      beacon: '#10b981'
    };
  }
  return {
    mode: 'offline',
    top: 'linear-gradient(135deg, #cbd5e1, #94a3b8)',
    front: '#64748b',
    side: '#475569',
    beacon: null
  };
}

/**
 * Interactive 3D Isometric Digital Twin Factory Floor visualizing real-time device health.
 */
export function DigitalTwin3D({ devices = [], onInspectDevice }) {
  const [rotateX, setRotateX] = useState(55);
  const [rotateZ, setRotateZ] = useState(-34);
  const [selectedId, setSelectedId] = useState(devices[0]?.deviceId || 'turbine-01');
  const dragRef = useRef(null);

  const selectedDevice =
    devices.find((d) => d.deviceId === selectedId) || devices[0] || null;

  const handlePointerDown = (e) => {
    if (e.target.closest('button')) return;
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
              Drag the floor to rotate in 3D • Click any machine to inspect live readings
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-secondary)' }}>
            <span>Angle</span>
            <input
              type="range"
              min={-70}
              max={70}
              value={rotateZ}
              onChange={(e) => setRotateZ(Number(e.target.value))}
              style={{ width: 90 }}
            />
          </div>
          <button
            type="button"
            className="nf-btn"
            style={{ padding: '5px 10px' }}
            onClick={() => {
              setRotateX(55);
              setRotateZ(-34);
            }}
          >
            <RotateCcw size={12} /> Reset View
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
              transform: `rotateX(${rotateX}deg) rotateZ(${rotateZ}deg)`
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
                      className="nf-3d-face nf-3d-face-top"
                      style={{
                        background: palette.top,
                        boxShadow: isSelected ? '0 0 0 3px #ffffff, 0 0 18px rgba(37, 99, 235, 0.7)' : 'none'
                      }}
                    >
                      <Cpu size={20} color="#ffffff" />
                    </div>
                    <div className="nf-3d-face nf-3d-face-front" style={{ background: palette.front }} />
                    <div className="nf-3d-face nf-3d-face-back" style={{ background: palette.front }} />
                    <div className="nf-3d-face nf-3d-face-right" style={{ background: palette.side }} />
                    <div className="nf-3d-face nf-3d-face-left" style={{ background: palette.side }} />

                    {device.online && <div className="nf-3d-rotor" />}
                    {palette.beacon && (
                      <div
                        className="nf-3d-beacon"
                        style={{
                          background: palette.beacon,
                          boxShadow: `0 0 14px ${palette.beacon}`
                        }}
                      />
                    )}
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
