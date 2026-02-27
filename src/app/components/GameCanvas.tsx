import { useRef, useCallback, useEffect } from 'react';
import { GameState, GameConnection, GameNode } from '../types/game';
import { NodeRenderer } from './NodeRenderer';
import { getBezierPath } from '../hooks/useGameEngine';

const CONN_COLORS: Record<string, { base: string; glow: string }> = {
  input: { base: '#0ea5e9', glow: '#38bdf8' },
  hidden: { base: '#818cf8', glow: '#a5b4fc' },
  output: { base: '#ec4899', glow: '#f9a8d4' },
  attention: { base: '#f59e0b', glow: '#fcd34d' },
  generative: { base: '#10b981', glow: '#6ee7b7' },
};

interface ConnectionPreviewLineProps {
  from: GameNode;
}

function ConnectionPreviewLine({ from }: ConnectionPreviewLineProps) {
  // Preview line that pulses gently to indicate connection mode
  return (
    <circle
      cx={from.x}
      cy={from.y}
      r={30}
      fill="none"
      stroke="#fbbf24"
      strokeWidth={2}
      strokeDasharray="4 4"
      opacity={0.6}
      style={{ animation: 'connect-pulse 2s ease-in-out infinite' }}
    />
  );
}

interface GameCanvasProps {
  state: GameState;
  onNodeClick: (id: string) => void;
  onConnectionClick: (id: string) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onCanvasClick: (worldX: number, worldY: number) => void;
  onWheelZoom: (deltaY: number, mouseX: number, mouseY: number) => void;
}

export function GameCanvas({
  state, onNodeClick, onConnectionClick, onMoveNode, onCanvasClick, onWheelZoom,
}: GameCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const isPanRef = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const nodeMap = new Map(state.nodes.map(n => [n.id, n]));

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();

    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;

    // Get mouse position relative to viewport
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    onWheelZoom(e.deltaY, mouseX, mouseY);
  }, [onWheelZoom]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel]);

  const getConnectionColor = (conn: GameConnection) => {
    const fromNode = nodeMap.get(conn.from);
    const baseColor = fromNode ? CONN_COLORS[fromNode.type]?.base || '#818cf8' : '#818cf8';
    if (conn.load > 0.7) return '#fb923c';
    if (conn.load > 0.4) return '#fbbf24';
    return baseColor;
  };

  const getConnectionOpacity = (conn: GameConnection) => {
    if (state.selectedTool === 'dropout') return 0.7;
    return 0.35 + conn.load * 0.45;
  };

  const getConnectionWidth = (conn: GameConnection) => {
    return 1.5 + conn.load * 2;
  };

  // Pan handling
  const handleViewportMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return;
    if ((e.target as HTMLElement).closest('svg path[data-conn]')) return;
    isPanRef.current = true;
    panStartRef.current = {
      x: e.clientX, y: e.clientY,
      ox: state.viewOffsetX, oy: state.viewOffsetY,
    };
  }, [state.viewOffsetX, state.viewOffsetY]);

  const handleViewportClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-node]')) return;
    if ((e.target as HTMLElement).closest('path[data-conn]')) return;

    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return;
    const worldX = (e.clientX - rect.left - state.viewOffsetX) / state.viewScale;
    const worldY = (e.clientY - rect.top - state.viewOffsetY) / state.viewScale;
    onCanvasClick(worldX, worldY);
  }, [state.viewOffsetX, state.viewOffsetY, state.viewScale, onCanvasClick]);

  const isPendingNode = !!state.pendingNodeType;

  return (
    <div
      ref={viewportRef}
      className="relative w-full h-full"
      style={{
        overflow: 'hidden',
        cursor: isPendingNode ? 'crosshair' : state.selectedTool === 'select' ? 'default' : 'crosshair',
        background: '#f8fafc', // Base light color
      }}
      onMouseDown={handleViewportMouseDown}
      onClick={handleViewportClick}
    >
      {/* 1. Fixed Atmosphere Layer (Doesn't move or scale) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(ellipse at 40% 30%, #f5f3ff 0%, #e0f2fe 50%, #fdf2f8 100%)',
          pointerEvents: 'none',
        }}
      />

      {/* 2. Moving Grid Layer (Moves with offset, but doesn't scale for infinite feel) */}
      <div
        style={{
          position: 'absolute',
          inset: '-200%', // Overscan to prevent seams at edges
          backgroundImage: 'radial-gradient(circle, rgba(148,163,184,0.1) 1px, transparent 1px)',
          backgroundSize: `${40 * state.viewScale}px ${40 * state.viewScale}px`,
          backgroundPosition: `${state.viewOffsetX}px ${state.viewOffsetY}px`,
          pointerEvents: 'none',
        }}
      />

      {/* 3. World container (The actual game objects) */}
      <div
        style={{
          position: 'absolute',
          transform: `translate(${state.viewOffsetX}px, ${state.viewOffsetY}px) scale(${state.viewScale})`,
          transformOrigin: '0 0',
          width: 0,
          height: 0,
        }}
      >
        {/* SVG layer: connections + packets */}
        <svg
          width={1100}
          height={740}
          style={{ position: 'absolute', top: 0, left: 0, overflow: 'visible' }}
        >
          <defs>
            <filter id="glow-filter">
              <feGaussianBlur in="SourceGraphic" stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="packet-glow">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Connections */}
          {state.connections.map(conn => {
            const from = nodeMap.get(conn.from);
            const to = nodeMap.get(conn.to);
            if (!from || !to) return null;
            const d = getBezierPath(from, to);
            const color = getConnectionColor(conn);
            const opacity = getConnectionOpacity(conn);
            const width = getConnectionWidth(conn);

            return (
              <g key={conn.id}>
                {/* Hit area — larger stroke for easier clicking */}
                <path
                  d={d}
                  stroke="transparent"
                  strokeWidth={20}
                  fill="none"
                  style={{
                    pointerEvents: 'stroke',
                    cursor: state.selectedTool === 'dropout' ? 'crosshair' : 'default',
                  }}
                  data-conn={conn.id}
                  onClick={(e) => { e.stopPropagation(); onConnectionClick(conn.id); }}
                />
                {/* Glow layer */}
                <path
                  d={d}
                  stroke={color}
                  strokeWidth={width + 4}
                  fill="none"
                  opacity={opacity * 0.25}
                  filter="url(#glow-filter)"
                  style={{ pointerEvents: 'none' }}
                />
                {/* Main path — animated dashes */}
                <path
                  d={d}
                  stroke={color}
                  strokeWidth={width}
                  fill="none"
                  opacity={opacity}
                  strokeDasharray={conn.load > 0.2 ? "6 4" : undefined}
                  style={{
                    animation: conn.load > 0.2 ? 'flow-dash 1.2s linear infinite' : undefined,
                    pointerEvents: 'none',
                  }}
                />
                {/* Connection selected highlight */}
                {state.selectedTool === 'dropout' && (
                  <path
                    d={d}
                    stroke="#ef4444"
                    strokeWidth={width + 2}
                    fill="none"
                    opacity={0.15}
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}

          {/* Packets */}
          {state.packets.map(p => (
            <g key={p.id} filter="url(#packet-glow)">
              <circle
                cx={p.x}
                cy={p.y}
                r={4.5}
                fill="white"
                opacity={0.95}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={7}
                fill="rgba(255,255,255,0.25)"
                opacity={0.7}
              />
            </g>
          ))}

          {/* Connect mode: draw temp line from connectFrom */}
          {state.connectFrom && state.selectedTool === 'connect' && (() => {
            const fromNode = nodeMap.get(state.connectFrom);
            if (!fromNode) return null;
            return (
              <ConnectionPreviewLine from={fromNode} />
            );
          })()}
        </svg>

        {/* Node layer */}
        {state.nodes.map(node => (
          <div key={node.id} data-node={node.id}>
            <NodeRenderer
              node={node}
              selectedTool={state.selectedTool}
              isSelected={state.selectedId === node.id}
              isConnectFrom={state.connectFrom === node.id}
              viewScale={state.viewScale}
              onClick={onNodeClick}
              onMove={onMoveNode}
            />
          </div>
        ))}
      </div>

      {/* Pending node placement indicator */}
      {isPendingNode && (
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 20px',
            borderRadius: 24,
            background: 'rgba(251,191,36,0.9)',
            color: '#78350f',
            fontSize: '0.8rem',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            boxShadow: '0 4px 16px rgba(251,191,36,0.4)',
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          {(() => {
            const pendingNodeLabels: Record<string, string> = {
              input: 'Входной узел',
              hidden: 'Скрытый слой',
              output: 'Выходной узел',
              attention: 'Слой Внимания',
              generative: 'Генеративный узел',
            };
            const label = pendingNodeLabels[state.pendingNodeType!] || 'Узел';
            return `✦ Кликните для размещения: ${label}`;
          })()}
        </div>
      )}

      {/* Connect mode indicator */}
      {state.selectedTool === 'connect' && state.connectFrom && (
        <div
          style={{
            position: 'absolute',
            bottom: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 20px',
            borderRadius: 24,
            background: 'rgba(245, 158, 11, 0.9)',
            color: '#78350f',
            fontSize: '0.8rem',
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 600,
            boxShadow: '0 4px 16px rgba(245,158,11,0.4)',
            pointerEvents: 'none',
            zIndex: 50,
          }}
        >
          → Теперь кликните на целевой узел
        </div>
      )}
    </div>
  );
}