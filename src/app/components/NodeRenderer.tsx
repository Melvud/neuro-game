import { useRef, useCallback, useState } from 'react';
import { GameNode, Tool } from '../types/game';

const NODE_COLORS: Record<string, { base: string; glow: string; border: string; light: string }> = {
  input: { base: '#0ea5e9', glow: 'rgba(14,165,233,0.45)', border: '#38bdf8', light: '#e0f7ff' },
  hidden: { base: '#818cf8', glow: 'rgba(129,140,248,0.4)', border: '#a5b4fc', light: '#eef0ff' },
  output: { base: '#ec4899', glow: 'rgba(236,72,153,0.4)', border: '#f9a8d4', light: '#fce7f3' },
  attention: { base: '#f59e0b', glow: 'rgba(245,158,11,0.45)', border: '#fcd34d', light: '#fffbeb' },
  generative: { base: '#10b981', glow: 'rgba(16,185,129,0.4)', border: '#6ee7b7', light: '#ecfdf5' },
};

const NODE_RADIUS: Record<string, number> = {
  input: 20, hidden: 22, output: 26, attention: 24, generative: 24,
};

const TYPE_LABELS: Record<string, string> = {
  input: 'IN', hidden: 'H', output: 'OUT', attention: 'ATT', generative: 'GEN',
};

interface NodeRendererProps {
  node: GameNode;
  selectedTool: Tool;
  isSelected: boolean;
  isConnectFrom: boolean;
  viewScale: number;
  onClick: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
}

export function NodeRenderer({
  node, selectedTool, isSelected, isConnectFrom, viewScale, onClick, onMove,
}: NodeRendererProps) {
  const [isHovered, setIsHovered] = useState(false);
  const c = NODE_COLORS[node.type];
  const r = NODE_RADIUS[node.type];
  const dragRef = useRef<{ startX: number; startY: number; nodeX: number; nodeY: number } | null>(null);
  const didMove = useRef(false);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedTool !== 'select') return;
    didMove.current = false;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      nodeX: node.x,
      nodeY: node.y,
    };

    const handleMouseMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const dx = (ev.clientX - dragRef.current.startX) / viewScale;
      const dy = (ev.clientY - dragRef.current.startY) / viewScale;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) didMove.current = true;
      onMove(node.id, dragRef.current.nodeX + dx, dragRef.current.nodeY + dy);
    };
    const handleMouseUp = () => {
      dragRef.current = null;
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [node.id, node.x, node.y, selectedTool, onMove]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedTool === 'select' && didMove.current) return;
    onClick(node.id);
  }, [node.id, selectedTool, onClick]);

  const frozenAlpha = node.frozenProgress;
  const stressColor = node.stress > 0.7
    ? `rgba(249, 115, 22, ${(node.stress - 0.7) * 1.5})`
    : 'transparent';

  return (
    <div
      style={{
        position: 'absolute',
        left: node.x - r,
        top: node.y - r,
        width: r * 2,
        height: r * 2,
        cursor: selectedTool === 'select' ? 'grab' : selectedTool === 'dropout' ? 'crosshair' : 'pointer',
        userSelect: 'none',
        zIndex: isSelected ? 20 : 10,
        transform: isHovered && selectedTool === 'select' ? 'scale(1.08)' : undefined,
        transition: 'transform 0.15s ease',
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Selection ring */}
      {(isSelected || isConnectFrom) && (
        <div
          style={{
            position: 'absolute',
            inset: -5,
            borderRadius: '50%',
            border: `2px solid ${isConnectFrom ? '#fbbf24' : c.base}`,
            animation: 'input-pulse 1.5s ease-out infinite',
            opacity: 0.8,
          }}
        />
      )}

      {/* Connection port indicators (connect mode) */}
      {selectedTool === 'connect' && node.type !== 'input' && (
        <>
          {[0, 90, 180, 270].map((angle, i) => (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: 'rgba(14, 165, 233, 0.6)',
                border: '2px solid white',
                top: '50%',
                left: '50%',
                marginTop: `${Math.sin(angle * Math.PI / 180) * (r + 4)}px`,
                marginLeft: `${Math.cos(angle * Math.PI / 180) * (r + 4)}px`,
                transform: 'translate(-50%, -50%)',
                animation: 'port-fade 2s ease-in-out infinite',
                animationDelay: `${i * 0.2}s`,
                pointerEvents: 'none',
              }}
            />
          ))}
        </>
      )}

      {/* Input pulse ring */}
      {node.type === 'input' && !node.frozen && (
        <>
          <div
            style={{
              position: 'absolute',
              inset: -4,
              borderRadius: '50%',
              border: `1.5px solid ${c.base}`,
              animation: 'input-pulse 2s ease-out infinite',
              opacity: 0.6,
            }}
          />
          <div
            style={{
              position: 'absolute',
              inset: -8,
              borderRadius: '50%',
              border: `1px solid ${c.base}`,
              animation: 'input-pulse 2s ease-out infinite',
              animationDelay: '0.5s',
              opacity: 0.35,
            }}
          />
        </>
      )}

      {/* Output bloom */}
      {node.type === 'output' && node.bloomLevel > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            background: c.glow,
            transform: `scale(${1 + node.bloomLevel * 2.5})`,
            opacity: node.bloomLevel * 0.8,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Attention orbiting dots */}
      {node.type === 'attention' && !node.frozen && (
        <>
          {[0, 1, 2].map(i => (
            <div
              key={i}
              style={{
                position: 'absolute',
                width: 6, height: 6,
                borderRadius: '50%',
                background: c.base,
                top: '50%', left: '50%',
                marginTop: -3, marginLeft: -3,
                boxShadow: `0 0 6px ${c.glow}`,
                animation: `attention-orbit${i > 0 ? i + 1 : ''} ${2.5 + i * 0.5}s linear infinite`,
              }}
            />
          ))}
        </>
      )}

      {/* Progress Ring (Jam Timer / Mini Metro style) */}
      {node.frozenProgress > 0 && !node.frozen && (
        <svg
          style={{
            position: 'absolute',
            inset: -8,
            width: r * 2 + 16,
            height: r * 2 + 16,
            transform: 'rotate(-90deg)',
            pointerEvents: 'none',
          }}
        >
          <circle
            cx={r + 8}
            cy={r + 8}
            r={r + 6}
            fill="none"
            stroke={node.stress > 0.8 ? '#ef4444' : '#fb923c'}
            strokeWidth={3}
            strokeDasharray={`${2 * Math.PI * (r + 6)}`}
            strokeDashoffset={`${2 * Math.PI * (r + 6) * (1 - node.frozenProgress)}`}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.2s' }}
          />
        </svg>
      )}

      {/* Generative/Attention spin ring (Base) */}
      {['attention', 'generative'].includes(node.type) && !node.frozen && (
        <div
          style={{
            position: 'absolute',
            inset: -4,
            borderRadius: '50%',
            border: `1.5px dashed ${c.border}`,
            animation: `generative-spin ${3 - node.stress * 2.5}s linear infinite`,
            opacity: 0.4 + node.stress * 0.4,
          }}
        />
      )}

      {/* Main node circle */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: '50%',
          background: `radial-gradient(circle at 38% 35%, ${c.light}, ${c.base} 120%)`,
          border: `2px solid ${c.border}`,
          boxShadow: `0 0 0 3px ${c.glow}, 0 4px 16px ${c.glow}, inset 0 1px 0 rgba(255,255,255,0.4)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Stress overlay */}
        {node.stress > 0.4 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background: stressColor,
              pointerEvents: 'none',
              animation: node.stress > 0.6 ? 'stress-pulse 1.5s ease-in-out infinite' : undefined,
            }}
          />
        )}

        {/* Frost / Frozen overlay */}
        {node.frozenProgress > 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: '50%',
              background: `rgba(186, 230, 253, ${frozenAlpha * 0.75})`,
              backdropFilter: `blur(${frozenAlpha * 3}px)`,
              border: `1px solid rgba(186,230,253,${frozenAlpha * 0.8})`,
              animation: node.frozen ? 'frozen-shimmer 2s ease-in-out infinite' : undefined,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Type badge top-left */}
        <div
          style={{
            position: 'absolute',
            top: 3, left: 4,
            fontSize: '0.42rem',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            color: 'rgba(255,255,255,0.75)',
            letterSpacing: '0.06em',
            lineHeight: 1,
          }}
        >
          {TYPE_LABELS[node.type]}
        </div>

        {/* Label */}
        <span
          style={{
            fontSize: '0.55rem',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            color: 'rgba(255,255,255,0.95)',
            letterSpacing: '0.04em',
            textShadow: '0 1px 4px rgba(0,0,0,0.3)',
            position: 'relative',
            zIndex: 1,
          }}
        >
          {node.label}
        </span>

        {/* Queue bar (hidden nodes) */}
        {['hidden', 'attention', 'generative'].includes(node.type) && (
          <div
            style={{
              position: 'absolute',
              bottom: 5, left: 5, right: 5,
              height: 3,
              borderRadius: 2,
              background: 'rgba(255,255,255,0.25)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${Math.min(100, (node.queue / node.capacity) * 100)}%`,
                borderRadius: 2,
                background: node.stress > 0.7
                  ? '#fb923c'
                  : node.stress > 0.4
                    ? '#fbbf24'
                    : 'rgba(255,255,255,0.7)',
                transition: 'width 0.2s ease',
              }}
            />
          </div>
        )}
      </div>

      {/* Frozen snowflake */}
      {node.frozen && (
        <div
          style={{
            position: 'absolute',
            top: -18,
            left: '50%',
            transform: 'translateX(-50%)',
            fontSize: '0.7rem',
            animation: 'frozen-shimmer 2s ease-in-out infinite',
          }}
        >
          ❄️
        </div>
      )}

      {/* Broken indicator */}
      {node.broken && (
        <div
          style={{
            position: 'absolute',
            top: -20,
            right: -8,
            fontSize: '0.8rem',
            animation: 'broken-crack 1.5s ease-in-out infinite',
            filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.6))',
          }}
        >
          💔
        </div>
      )}
    </div>
  );
}
