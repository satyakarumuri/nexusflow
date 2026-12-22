import { useEffect, useRef, useState } from 'react';
import { Box, Pause, Play, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = Number.parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function shadeColor(hex, intensity, wireframeMode) {
  const [r, g, b] = hexToRgb(hex);
  const clamped = Math.max(0.25, Math.min(1.15, intensity));
  const rr = Math.min(255, Math.round(r * clamped));
  const gg = Math.min(255, Math.round(g * clamped));
  const bb = Math.min(255, Math.round(b * clamped));
  return wireframeMode ? `rgba(${rr}, ${gg}, ${bb}, 0.16)` : `rgb(${rr}, ${gg}, ${bb})`;
}

function getThermalColor(temp, fallbackHex) {
  if (typeof temp !== 'number') return fallbackHex;
  if (temp >= 85) return '#ef4444';
  if (temp >= 75) return '#f59e0b';
  if (temp >= 60) return '#0ea5e9';
  return '#2563eb';
}

function addBoxMesh(faces, cx, cy, cz, w, h, d, color, doubleSided = false) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const v = [
    [cx - hw, cy - hh, cz + hd], // 0 front-bot-left
    [cx + hw, cy - hh, cz + hd], // 1 front-bot-right
    [cx + hw, cy + hh, cz + hd], // 2 front-top-right
    [cx - hw, cy + hh, cz + hd], // 3 front-top-left
    [cx - hw, cy - hh, cz - hd], // 4 back-bot-left
    [cx + hw, cy - hh, cz - hd], // 5 back-bot-right
    [cx + hw, cy + hh, cz - hd], // 6 back-top-right
    [cx - hw, cy + hh, cz - hd]  // 7 back-top-left
  ];

  const quads = [
    [0, 1, 2, 3], // front
    [5, 4, 7, 6], // back
    [3, 2, 6, 7], // top
    [4, 5, 1, 0], // bottom
    [1, 5, 6, 2], // right
    [4, 0, 3, 7]  // left
  ];

  for (const q of quads) {
    faces.push({
      pts: q.map((idx) => v[idx]),
      color,
      doubleSided
    });
  }
}

function addCylinderMesh(
  faces,
  cx,
  cy,
  cz,
  rTop,
  rBot,
  length,
  segments,
  axis,
  color,
  capColor = color
) {
  const half = length / 2;
  const topRing = [];
  const botRing = [];

  for (let i = 0; i < segments; i += 1) {
    const theta = (i / segments) * Math.PI * 2;
    const c = Math.cos(theta);
    const s = Math.sin(theta);

    if (axis === 'y') {
      topRing.push([cx + c * rTop, cy + half, cz + s * rTop]);
      botRing.push([cx + c * rBot, cy - half, cz + s * rBot]);
    } else if (axis === 'z') {
      topRing.push([cx + c * rTop, cy + s * rTop, cz + half]);
      botRing.push([cx + c * rBot, cy + s * rBot, cz - half]);
    } else {
      topRing.push([cx + half, cy + c * rTop, cz + s * rTop]);
      botRing.push([cx - half, cy + c * rBot, cz + s * rBot]);
    }
  }

  for (let i = 0; i < segments; i += 1) {
    const next = (i + 1) % segments;
    faces.push({
      pts: [botRing[i], botRing[next], topRing[next], topRing[i]],
      color,
      doubleSided: true
    });
  }

  if (rTop > 0.01) {
    faces.push({ pts: topRing, color: capColor, doubleSided: true });
  }
  if (rBot > 0.01) {
    faces.push({ pts: [...botRing].reverse(), color: capColor, doubleSided: true });
  }
}

function buildMachineFaces(deviceType, animTime, temp, renderMode) {
  const faces = [];
  const isThermal = renderMode === 'thermal';
  const tempVal = typeof temp === 'number' ? temp : 62;
  const isHot = tempVal > 80;

  const primary = isThermal ? getThermalColor(tempVal, '#2563eb') : isHot ? '#e11d48' : '#2563eb';
  const secondary = isThermal ? getThermalColor(tempVal - 8, '#0ea5e9') : '#334155';
  const accent = isThermal ? getThermalColor(tempVal + 6, '#38bdf8') : isHot ? '#fb7185' : '#0ea5e9';
  const metal = '#64748b';
  const darkMetal = '#1e293b';

  if (deviceType === 'steam-turbine') {
    // Baseplate & pedestals
    addBoxMesh(faces, 0, -0.95, 0, 2.5, 0.22, 3.2, darkMetal);
    addBoxMesh(faces, 0, -0.58, -0.75, 1.3, 0.52, 0.45, metal);
    addBoxMesh(faces, 0, -0.58, 0.65, 1.3, 0.52, 0.45, metal);

    // Main turbine barrel & stepped exhaust cone
    addCylinderMesh(faces, 0, 0.05, -0.55, 0.85, 0.98, 1.35, 14, 'z', secondary, metal);
    addCylinderMesh(faces, 0, 0.05, 0.42, 0.72, 0.85, 0.75, 14, 'z', primary, accent);
    addCylinderMesh(faces, 0, 0.05, -1.35, 0.62, 0.85, 0.42, 12, 'z', darkMetal);

    // Rotating 3D Rotor Nose + 10 Angled Blades
    addCylinderMesh(faces, 0, 0.05, 1.05, 0.02, 0.34, 0.52, 10, 'z', accent);
    const bladeCount = 10;
    const spin = animTime * 2.8;
    for (let i = 0; i < bladeCount; i += 1) {
      const a = spin + (i / bladeCount) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);
      const rIn = 0.24;
      const rOut = 0.88;
      const z0 = 0.86;
      const z1 = 1.02;
      const twist = 0.14;

      faces.push({
        pts: [
          [cosA * rIn, 0.05 + sinA * rIn, z0],
          [cosA * rOut, 0.05 + sinA * rOut, z0 + twist],
          [cosA * rOut - sinA * 0.16, 0.05 + sinA * rOut + cosA * 0.16, z1],
          [cosA * rIn - sinA * 0.12, 0.05 + sinA * rIn + cosA * 0.12, z1 - 0.05]
        ],
        color: '#38bdf8',
        doubleSided: true
      });
    }
  } else if (deviceType === 'air-compressor') {
    // Base frame & legs
    addBoxMesh(faces, 0, -0.95, 0, 2.7, 0.2, 1.8, darkMetal);
    addBoxMesh(faces, -0.8, -0.68, 0, 0.28, 0.36, 1.1, metal);
    addBoxMesh(faces, 0.8, -0.68, 0, 0.28, 0.36, 1.1, metal);

    // Main horizontal pressure receiver tank
    addCylinderMesh(faces, 0, -0.18, 0, 0.68, 0.68, 2.5, 14, 'x', primary, accent);

    // Twin reciprocating vertical piston heads
    const stroke = Math.sin(animTime * 4) * 0.08;
    addCylinderMesh(faces, -0.45, 0.65 + stroke, 0, 0.28, 0.28, 0.65, 10, 'y', secondary, accent);
    addCylinderMesh(faces, 0.35, 0.65 - stroke, 0, 0.28, 0.28, 0.65, 10, 'y', secondary, accent);
    addBoxMesh(faces, -0.05, 1.02, 0, 1.15, 0.14, 0.38, metal);

    // Spinning side flywheel
    const wheelAngle = animTime * 3.2;
    addCylinderMesh(faces, 1.25, 0.25, 0.62, 0.45, 0.45, 0.14, 12, 'z', accent, darkMetal);
    const spX = Math.cos(wheelAngle) * 0.36;
    const spY = Math.sin(wheelAngle) * 0.36;
    addBoxMesh(faces, 1.25 + spX * 0.5, 0.25 + spY * 0.5, 0.72, 0.12, 0.12, 0.12, '#f8fafc');
  } else if (deviceType === 'cnc-spindle') {
    // Machine bed & worktable
    addBoxMesh(faces, 0, -0.88, 0, 2.8, 0.36, 2.2, darkMetal);
    const tableX = Math.sin(animTime * 1.4) * 0.35;
    addBoxMesh(faces, tableX, -0.58, 0.1, 1.4, 0.22, 1.2, metal);
    addBoxMesh(faces, tableX, -0.35, 0.1, 0.75, 0.24, 0.65, accent);

    // Twin gantry pillars & top bridge
    addBoxMesh(faces, -1.18, 0.18, -0.35, 0.34, 1.85, 0.48, secondary);
    addBoxMesh(faces, 1.18, 0.18, -0.35, 0.34, 1.85, 0.48, secondary);
    addBoxMesh(faces, 0, 1.0, -0.35, 2.75, 0.32, 0.55, primary);

    // Sliding spindle head + spinning cutting tool
    const headX = Math.cos(animTime * 1.8) * 0.55;
    const headY = 0.45 + Math.sin(animTime * 2.6) * 0.14;
    addBoxMesh(faces, headX, headY + 0.32, -0.05, 0.54, 0.64, 0.56, primary);
    addCylinderMesh(faces, headX, headY - 0.22, -0.05, 0.18, 0.06, 0.55, 10, 'y', '#38bdf8');
  } else if (deviceType === 'thermal-boiler') {
    // Base plinth
    addBoxMesh(faces, 0, -0.98, 0, 2.2, 0.22, 2.2, darkMetal);

    // Vertical pressure vessel + domed cap + chimney stack
    addCylinderMesh(faces, 0, 0.05, 0, 0.92, 0.92, 1.85, 16, 'y', primary, secondary);
    addCylinderMesh(faces, 0, 1.15, 0, 0.38, 0.9, 0.38, 16, 'y', secondary, accent);
    addCylinderMesh(faces, 0.35, 1.55, -0.25, 0.2, 0.22, 0.68, 10, 'y', metal, darkMetal);

    // Glowing front burner viewport + pulsing thermal bands
    const glow = Math.sin(animTime * 4) > 0 ? '#f97316' : '#ef4444';
    addBoxMesh(faces, 0, -0.25, 0.94, 0.65, 0.52, 0.12, isHot ? glow : accent);
    addCylinderMesh(faces, -1.05, 0.2, 0, 0.16, 0.16, 1.1, 8, 'y', metal);
  } else {
    // Generic multi-tier IoT Sensor Tower
    addBoxMesh(faces, 0, -0.95, 0, 2.0, 0.22, 2.0, darkMetal);
    addCylinderMesh(faces, 0, -0.15, 0, 0.55, 0.72, 1.4, 12, 'y', primary, accent);
    const rot = animTime * 2.2;
    addBoxMesh(
      faces,
      Math.cos(rot) * 0.55,
      0.8,
      Math.sin(rot) * 0.55,
      0.24,
      0.24,
      0.24,
      '#38bdf8'
    );
    addCylinderMesh(faces, 0, 0.75, 0, 0.14, 0.22, 0.45, 8, 'y', accent);
  }

  return faces;
}

function rotate3D(pt, rx, ry) {
  const [x, y, z] = pt;
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  return [x1, y2, z2];
}

function buildGridLines() {
  const lines = [];
  const y = -1.1;
  const range = 2.2;
  const step = 0.55;
  for (let v = -range; v <= range + 0.01; v += step) {
    lines.push([
      [-range, y, v],
      [range, y, v]
    ]);
    lines.push([
      [v, y, -range],
      [v, y, range]
    ]);
  }
  return lines;
}

const GRID_LINES = buildGridLines();

/**
 * Zero-dependency 3D polygonal machine model viewer with 360° orbit, zoom, wireframe, and thermal heatmap.
 */
export function Machine3DViewer({ device, height = 310 }) {
  const canvasRef = useRef(null);
  const [autoRotate, setAutoRotate] = useState(true);
  const [renderMode, setRenderMode] = useState('solid'); // 'solid' | 'wireframe' | 'thermal'
  const [zoom, setZoom] = useState(1.0);

  const cameraRef = useRef({ rx: 0.42, ry: -0.58 });
  const dragRef = useRef(null);
  const stateRef = useRef({ autoRotate, renderMode, zoom, device });
  stateRef.current = { autoRotate, renderMode, zoom, device };

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    function render(now) {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const { autoRotate: spinOn, renderMode: mode, zoom: zFactor, device: dev } = stateRef.current;
      if (spinOn && !dragRef.current) {
        cameraRef.current.ry += 0.009;
      }

      const dpr = window.devicePixelRatio || 1;
      const cssW = canvas.clientWidth || 420;
      const cssH = canvas.clientHeight || height;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }

      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const cx = cssW / 2;
      const cy = cssH / 2 + 12;
      const fov = 420 * zFactor;
      const camDist = 5.4;
      const { rx, ry } = cameraRef.current;

      const project = (pt3) => {
        const [x, y, z] = rotate3D(pt3, rx, ry);
        const scale = fov / Math.max(0.5, camDist + z);
        return {
          x: cx + x * scale,
          y: cy - y * scale,
          z,
          pos3: [x, y, z]
        };
      };

      // Draw 3D perspective floor grid
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.24)';
      for (const [p0, p1] of GRID_LINES) {
        const a = project(p0);
        const b = project(p1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      const animTime = ((now - start) / 1000) * (dev?.online ? 1.35 : 0.35);
      const rawFaces = buildMachineFaces(
        dev?.deviceType || 'steam-turbine',
        animTime,
        dev?.latestMetrics?.temperature,
        mode
      );

      // Light vector (normalized)
      const lx = -0.45;
      const ly = 0.75;
      const lz = -0.48;

      const projectedFaces = [];
      for (const face of rawFaces) {
        const projPts = face.pts.map(project);
        const p0 = projPts[0].pos3;
        const p1 = projPts[1].pos3;
        const p2 = projPts[2].pos3;

        const ux = p1[0] - p0[0];
        const uy = p1[1] - p0[1];
        const uz = p1[2] - p0[2];
        const vx = p2[0] - p0[0];
        const vy = p2[1] - p0[1];
        const vz = p2[2] - p0[2];

        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        const nnx = nx / len;
        const nny = ny / len;
        const nnz = nz / len;

        // Backface cull when solid and not double-sided
        if (!face.doubleSided && mode !== 'wireframe' && nnz > 0.2) {
          continue;
        }

        const avgZ = projPts.reduce((s, p) => s + p.z, 0) / projPts.length;
        const dot = Math.abs(nnx * lx + nny * ly + nnz * lz);
        const light = 0.38 + dot * 0.72;

        projectedFaces.push({
          pts: projPts,
          avgZ,
          fill: shadeColor(face.color, light, mode === 'wireframe'),
          stroke: mode === 'wireframe' ? face.color : 'rgba(15, 23, 42, 0.22)'
        });
      }

      // Sort back-to-front (higher z = farther away)
      projectedFaces.sort((a, b) => b.avgZ - a.avgZ);

      for (const f of projectedFaces) {
        ctx.beginPath();
        ctx.moveTo(f.pts[0].x, f.pts[0].y);
        for (let i = 1; i < f.pts.length; i += 1) {
          ctx.lineTo(f.pts[i].x, f.pts[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = f.fill;
        ctx.fill();
        ctx.lineWidth = mode === 'wireframe' ? 1.25 : 0.7;
        ctx.strokeStyle = f.stroke;
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [height]);

  const handlePointerDown = (e) => {
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      rx: cameraRef.current.rx,
      ry: cameraRef.current.ry
    };
  };

  const handlePointerMove = (e) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.x;
    const dy = e.clientY - dragRef.current.y;
    cameraRef.current.ry = dragRef.current.ry + dx * 0.01;
    cameraRef.current.rx = Math.max(-1.2, Math.min(1.2, dragRef.current.rx + dy * 0.01));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      style={{
        position: 'relative',
        borderRadius: 12,
        border: '1px solid var(--border-subtle)',
        background: 'radial-gradient(circle at 50% 45%, rgba(37, 99, 235, 0.1), var(--bg-elevated) 75%)',
        overflow: 'hidden'
      }}
    >
      {/* Top Floating Controls */}
      <div
        style={{
          position: 'absolute',
          top: 10,
          left: 10,
          right: 10,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 6,
          pointerEvents: 'none'
        }}
      >
        <div
          style={{
            pointerEvents: 'auto',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '4px 10px',
            borderRadius: 999,
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-subtle)',
            boxShadow: 'var(--shadow-sm)',
            fontSize: 11,
            fontWeight: 700
          }}
        >
          <Box size={13} color="var(--accent-blue)" />
          <span className="mono">{device?.deviceId || '3D Model'}</span>
          <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>• 360° Drag</span>
        </div>

        <div style={{ pointerEvents: 'auto', display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          <div
            style={{
              display: 'inline-flex',
              background: 'var(--bg-panel)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              padding: 2
            }}
          >
            {['solid', 'wireframe', 'thermal'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setRenderMode(m)}
                style={{
                  border: 'none',
                  borderRadius: 6,
                  padding: '4px 8px',
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'capitalize',
                  cursor: 'pointer',
                  background: renderMode === m ? 'var(--accent-blue)' : 'transparent',
                  color: renderMode === m ? '#ffffff' : 'var(--text-secondary)'
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="nf-btn"
            style={{ padding: '4px 7px' }}
            title={autoRotate ? 'Pause 3D spin' : 'Auto-spin 3D model'}
            onClick={() => setAutoRotate((v) => !v)}
          >
            {autoRotate ? <Pause size={12} /> : <Play size={12} />}
          </button>

          <button
            type="button"
            className="nf-btn"
            style={{ padding: '4px 7px' }}
            title="Zoom in"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
          >
            <ZoomIn size={12} />
          </button>

          <button
            type="button"
            className="nf-btn"
            style={{ padding: '4px 7px' }}
            title="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
          >
            <ZoomOut size={12} />
          </button>

          <button
            type="button"
            className="nf-btn"
            style={{ padding: '4px 7px' }}
            title="Reset 3D camera"
            onClick={() => {
              cameraRef.current = { rx: 0.42, ry: -0.58 };
              setZoom(1.0);
              setAutoRotate(true);
            }}
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          width: '100%',
          height,
          display: 'block',
          cursor: 'grab',
          touchAction: 'none'
        }}
      />
    </div>
  );
}
