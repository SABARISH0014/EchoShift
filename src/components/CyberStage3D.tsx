import React, { useEffect, useState } from 'react';

interface CyberStage3DProps {
  accent?: 'cyan' | 'fuchsia' | 'rose' | 'amber' | 'emerald' | 'blue' | 'violet' | 'orange' | 'sky';
  reducedMotion?: boolean;
  intense?: boolean;
}

const ACCENT_GLOW: Record<NonNullable<CyberStage3DProps['accent']>, { top: string; rim: string }> = {
  cyan: { top: 'rgba(6, 182, 212, 0.2)', rim: 'rgba(34, 211, 238, 0.22)' },
  fuchsia: { top: 'rgba(217, 70, 239, 0.22)', rim: 'rgba(232, 121, 249, 0.26)' },
  rose: { top: 'rgba(244, 63, 94, 0.22)', rim: 'rgba(251, 113, 133, 0.25)' },
  amber: { top: 'rgba(245, 158, 11, 0.18)', rim: 'rgba(251, 191, 36, 0.22)' },
  emerald: { top: 'rgba(16, 185, 129, 0.19)', rim: 'rgba(52, 211, 153, 0.22)' },
  blue: { top: 'rgba(59, 130, 246, 0.2)', rim: 'rgba(96, 165, 250, 0.24)' },
  violet: { top: 'rgba(139, 92, 246, 0.22)', rim: 'rgba(167, 139, 250, 0.24)' },
  orange: { top: 'rgba(249, 115, 22, 0.2)', rim: 'rgba(251, 146, 60, 0.24)' },
  sky: { top: 'rgba(14, 165, 233, 0.2)', rim: 'rgba(56, 189, 248, 0.24)' },
};

export const CyberStage3D: React.FC<CyberStage3DProps> = ({
  accent = 'cyan',
  reducedMotion = false,
  intense = false,
}) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const glow = ACCENT_GLOW[accent] ?? ACCENT_GLOW.cyan;

  // Gentle laptop mouse parallax (skipped on touch devices & reducedMotion)
  useEffect(() => {
    if (reducedMotion) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 16;
      const ny = (e.clientY / window.innerHeight - 0.5) * 10;
      setParallax({ x: nx, y: ny });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none"
      aria-hidden="true"
    >
      {/* Volumetric 3D chamber zenith lighting */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(ellipse 75% 50% at 50% -5%, ${glow.top}, transparent 68%), radial-gradient(ellipse 60% 45% at 85% 92%, rgba(168, 85, 247, 0.14), transparent 70%), linear-gradient(180deg, #050812 0%, #070C1A 52%, #050811 100%)`,
        }}
      />

      {/* Receding 3D Perspective Cyber Floor Horizon */}
      <div
        className="absolute inset-x-[-20%] bottom-[-14%] h-[58vh] overflow-hidden opacity-60"
        style={{
          transform: reducedMotion
            ? undefined
            : `translate3d(${-parallax.x * 0.45}px, ${-parallax.y * 0.3}px, 0)`,
          transition: 'transform 180ms ease-out',
        }}
      >
        <div
          className={`w-full h-[180%] cyber-floor-plane ${
            reducedMotion ? '' : 'animate-grid-drift'
          }`}
        />
      </div>

      {/* Glowing Horizon Light Line */}
      <div
        className="absolute inset-x-0 top-[44%] h-px opacity-35"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${glow.rim} 50%, transparent 95%)`,
        }}
      />

      {/* Floating 3D Wireframe Geometric Prism Nodes (hidden on narrow mobile for clean performance) */}
      <div
        className="hidden md:block absolute top-[14%] left-[4%] w-28 h-28 opacity-25 animate-float-3d"
        style={{
          transform: reducedMotion
            ? undefined
            : `translate3d(${parallax.x * 0.8}px, ${parallax.y * 0.8}px, 0)`,
        }}
      >
        <svg viewBox="0 0 120 120" className="w-full h-full">
          <polygon
            points="60,10 105,36 105,84 60,110 15,84 15,36"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1.2"
          />
          <polyline points="15,36 60,62 105,36" fill="none" stroke="#22D3EE" strokeWidth="1" opacity="0.7" />
          <line x1="60" y1="62" x2="60" y2="110" stroke="#22D3EE" strokeWidth="1" opacity="0.7" />
        </svg>
      </div>

      <div
        className="hidden md:block absolute bottom-[16%] right-[4%] w-36 h-36 opacity-22 animate-float-3d"
        style={{
          animationDelay: '-2.6s',
          transform: reducedMotion
            ? undefined
            : `translate3d(${-parallax.x * 0.9}px, ${-parallax.y * 0.7}px, 0)`,
        }}
      >
        <svg viewBox="0 0 140 140" className="w-full h-full">
          <polygon
            points="70,12 126,70 70,128 14,70"
            fill="none"
            stroke={intense ? '#F43F5E' : '#E879F9'}
            strokeWidth="1.2"
          />
          <polygon
            points="70,30 108,70 70,110 32,70"
            fill="none"
            stroke="#22D3EE"
            strokeWidth="1"
            strokeDasharray="5 4"
          />
          <line x1="14" y1="70" x2="126" y2="70" stroke="#E879F9" strokeWidth="0.8" opacity="0.45" />
          <line x1="70" y1="12" x2="70" y2="128" stroke="#E879F9" strokeWidth="0.8" opacity="0.45" />
        </svg>
      </div>
    </div>
  );
};
