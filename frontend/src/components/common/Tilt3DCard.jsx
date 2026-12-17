import { useRef, useState } from 'react';

/**
 * Interactive 3D tilt card with mouse-tracked perspective rotation and subtle specular highlight.
 */
export function Tilt3DCard({
  className = '',
  style = {},
  maxTilt = 7,
  onClick,
  children
}) {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState('perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
  const [glare, setGlare] = useState({ x: 50, y: 50, active: false });

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setTransform(
      `perspective(900px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015, 1.015, 1.015)`
    );
    setGlare({ x: px * 100, y: py * 100, active: true });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(900px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlare((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      className={`nf-card ${className}`}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        position: 'relative',
        overflow: 'hidden',
        transform,
        transformStyle: 'preserve-3d',
        transition: glare.active
          ? 'transform 0.08s ease-out, box-shadow 0.18s ease'
          : 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease',
        boxShadow: glare.active ? 'var(--shadow-lg)' : 'var(--shadow-sm)',
        cursor: onClick ? 'pointer' : 'default',
        ...style
      }}
    >
      {glare.active && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255, 255, 255, 0.22), transparent 60%)`
          }}
        />
      )}
      {children}
    </div>
  );
}
