import { useCallback } from 'react';
import { Tool, GameState, UpgradeOption } from '../types/game';
import { motion, AnimatePresence } from 'motion/react';

const TOOLS: { id: Tool; label: string; icon: string; shortcut: string; desc: string }[] = [
  { id: 'select', label: 'Выбор', icon: '⊹', shortcut: '1', desc: 'Выделить / перемещать узлы' },
  { id: 'connect', label: 'Синапс', icon: '↗', shortcut: '2', desc: 'Провести связь между узлами' },
  { id: 'dropout', label: 'Дропаут', icon: '✂', shortcut: '3', desc: 'Удалить узел или синапс' },
  { id: 'place_hidden', label: 'Слой', icon: '◉', shortcut: '4', desc: 'Разместить Скрытый слой' },
  { id: 'place_input', label: 'Вход', icon: '⊕', shortcut: '5', desc: 'Разместить Входной узел' },
  { id: 'place_output', label: 'Выход', icon: '⊗', shortcut: '6', desc: 'Разместить Выходной узел' },
  { id: 'place_attention', label: 'Внимание', icon: '👁', shortcut: '7', desc: 'Разместить Слой Внимания' },
  { id: 'place_generative', label: 'Генера.', icon: '✦', shortcut: '8', desc: 'Разместить Генеративный узел' },
];

const TOOL_COLORS: Record<Tool, string> = {
  select: '#818cf8',
  connect: '#0ea5e9',
  dropout: '#ef4444',
  place_hidden: '#818cf8',
  place_input: '#0ea5e9',
  place_output: '#ec4899',
  place_attention: '#f59e0b',
  place_generative: '#10b981',
};

const TOOL_TO_NODE: Record<string, string> = {
  place_hidden: 'hidden',
  place_input: 'input',
  place_output: 'output',
  place_attention: 'attention',
  place_generative: 'generative',
};

interface HUDProps {
  state: GameState;
  onToolSelect: (tool: Tool) => void;
  onUpgradeApply: (upgrade: UpgradeOption) => void;
}


export function HUD({ state, onToolSelect, onUpgradeApply }: HUDProps) {
  const handleKeyTool = useCallback((e: React.KeyboardEvent) => {
    if (e.code === 'Space') return; // Handled by global listener in useGameEngine
    const keyMap: Record<string, Tool> = {
      '1': 'select',
      '2': 'connect',
      '3': 'dropout',
      '4': 'place_hidden',
      '5': 'place_input',
      '6': 'place_output',
      '7': 'place_attention',
      '8': 'place_generative'
    };
    const t = keyMap[e.key];
    if (t) onToolSelect(t);
  }, [onToolSelect]);

  const getCost = (upgrade: UpgradeOption) => {
    const baseCosts: Record<string, number> = {
      speed: 150, capacity: 120, dropout_clear: 80, add_attention: 200,
      add_generative: 250, add_input: 100, add_output: 100, add_hidden: 130,
      bandwidth: 180, repair_nodes: 150,
    };
    const baseCost = baseCosts[upgrade.id] || 100;
    const purchaseCount = state.upgradePurchases[upgrade.id] || 0;
    return Math.floor(baseCost * Math.pow(1.5, purchaseCount));
  };

  const frozenRatio = state.nodes
    .filter(n => ['hidden', 'attention', 'generative'].includes(n.type))
    .reduce((acc, n) => acc + (n.frozen ? 1 : 0), 0)
    / Math.max(1, state.nodes.filter(n => ['hidden', 'attention', 'generative'].includes(n.type)).length);

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyTool}
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100, fontFamily: "'Inter', sans-serif" }}
    >
      {/* PAUSE OVERLAY - Subtle & Non-blocking */}
      <AnimatePresence>
        {state.paused && (
          <motion.div
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            style={{
              position: 'absolute',
              bottom: 110, // Above status messages
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 1000,
              pointerEvents: 'none',
            }}
          >
            <div style={{
              padding: '10px 24px',
              background: 'rgba(30, 27, 75, 0.85)',
              backdropFilter: 'blur(8px)',
              borderRadius: 20,
              boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              border: '1px solid rgba(255,255,255,0.1)',
            }}>
              <span style={{ fontSize: '1.2rem', animation: 'pulse 2s infinite' }}>⏸</span>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 700, color: 'white', fontSize: '0.85rem', letterSpacing: '0.02em' }}>СИМУЛЯЦИЯ ПРИОСТАНОВЛЕНА</span>
                <span style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.65rem' }}>Нажмите Пробел для запуска • Вы можете строить сейчас</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP BAR */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '8px 20px',
          borderRadius: 20,
          background: 'rgba(255,255,255,0.78)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.95)',
          boxShadow: '0 4px 24px rgba(100,80,200,0.08), 0 1px 0 rgba(255,255,255,0.9) inset',
          pointerEvents: 'all',
          zIndex: 10,
        }}
      >
        {/* Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{
            width: 20, height: 20, borderRadius: '50%',
            background: 'linear-gradient(135deg, #818cf8, #0ea5e9)',
            boxShadow: '0 0 8px rgba(129,140,248,0.5)',
          }} />
          <span style={{ fontWeight: 700, fontSize: '0.85rem', letterSpacing: '0.08em', color: '#1e1b4b' }}>
            LATENT FLOW
          </span>
        </div>

        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.08)' }} />

        {/* Epoch */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3, minWidth: 110 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: '0.65rem', color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              Эпоха {state.epoch}
            </span>
            <span style={{ fontSize: '0.65rem', color: '#818cf8', fontWeight: 600 }}>
              {Math.round(state.epochProgress)}%
            </span>
          </div>
          <div style={{ width: 110, height: 4, borderRadius: 4, background: 'rgba(0,0,0,0.07)', overflow: 'hidden' }}>
            <div style={{
              height: '100%',
              width: `${state.epochProgress}%`,
              borderRadius: 4,
              background: frozenRatio > 0.3
                ? 'linear-gradient(90deg, #818cf8, #fb923c)'
                : 'linear-gradient(90deg, #818cf8, #0ea5e9)',
              transition: 'width 0.3s ease',
            }} />
          </div>
        </div>

        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.08)' }} />

        {/* Score */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 70 }}>
          <span style={{ fontSize: '0.6rem', color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block' }}>Счёт</span>
          <motion.span
            key={Math.floor(state.score / 10)}
            initial={{ y: -4, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            style={{ fontSize: '1.1rem', fontWeight: 700, color: '#312e81', display: 'block', lineHeight: 1 }}
          >
            {state.score.toLocaleString()}
          </motion.span>
        </div>

        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.08)' }} />

        {/* Upgrade Points */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, minWidth: 70 }}>
          <span style={{ fontSize: '0.55rem', color: '#94a3b8', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block' }}>Очки</span>
          <motion.span
            initial={{ scale: 1.1 }}
            animate={{ scale: 1 }}
            style={{ fontSize: '1rem', fontWeight: 700, color: '#10b981', display: 'block', lineHeight: 1 }}
          >
            💎 {state.upgradePoints.toLocaleString()}
          </motion.span>
        </div>

        <div style={{ width: 1, height: 24, background: 'rgba(0,0,0,0.08)' }} />
      </div>

      {/* LEFT TOOL PANEL */}
      <div
        style={{
          position: 'absolute',
          left: 12,
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          padding: '10px 8px',
          borderRadius: 20,
          background: 'rgba(255,255,255,0.78)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.95)',
          boxShadow: '0 4px 24px rgba(100,80,200,0.08)',
          pointerEvents: 'all',
        }}
      >
        {TOOLS.map(tool => {
          const isActive = state.selectedTool === tool.id;
          const color = TOOL_COLORS[tool.id];
          const nodeType = TOOL_TO_NODE[tool.id];
          const count = nodeType ? (state.inventory as any)[nodeType] : null;
          const displayValue = count !== null ? count : tool.shortcut;
          const isZero = count !== null && count <= 0;

          return (
            <button
              key={tool.id}
              disabled={isZero}
              title={`${tool.desc} ${count !== null ? `(В наличии: ${count})` : `[${tool.shortcut}]`}`}
              onClick={() => onToolSelect(tool.id)}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: `1.5px solid ${isActive ? color : 'rgba(0,0,0,0.06)'}`,
                background: isActive ? `${color}20` : 'transparent',
                cursor: isZero ? 'not-allowed' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                transition: 'all 0.15s ease',
                position: 'relative',
                outline: 'none',
                opacity: isZero ? 0.4 : 1,
              }}
            >
              <span style={{ fontSize: '1rem', lineHeight: 1 }}>{tool.icon}</span>
              <span style={{ fontSize: '0.45rem', color: isActive ? color : '#94a3b8', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                {displayValue}
              </span>
            </button>
          );
        })}

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(0,0,0,0.07)', margin: '2px 4px' }} />

        {/* Packet counter */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, padding: '2px 0' }}>
          <span style={{ fontSize: '0.9rem' }}>📦</span>
          <span style={{ fontSize: '0.55rem', color: '#94a3b8', fontWeight: 600 }}>
            {state.packetsProcessed}
          </span>
        </div>
      </div>

      {/* RIGHT UPGRADE PANEL */}
      <div
        style={{
          position: 'absolute',
          right: 12,
          top: '50%',
          transform: 'translateY(-50%)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          padding: '16px',
          borderRadius: 24,
          background: 'rgba(255,255,255,0.85)',
          backdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.95)',
          boxShadow: '0 8px 32px rgba(30,27,75,0.1)',
          pointerEvents: 'all',
          width: 260,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4, padding: '0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: '1.1rem' }}>⚡</span>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#1e1b4b', letterSpacing: '0.05em' }}>УЛУЧШЕНИЯ</span>
          </div>
        </div>

        {state.upgradeChoices.map((upgrade, idx) => {
          const cost = getCost(upgrade);
          const canAfford = state.upgradePoints >= cost;
          return (
            <motion.div
              layout
              key={upgrade.id + idx}
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              whileHover={canAfford ? { scale: 1.02, x: -4 } : {}}
              onClick={() => canAfford && onUpgradeApply(upgrade)}
              style={{
                padding: '14px',
                borderRadius: 18,
                background: canAfford ? 'white' : 'rgba(255,255,255,0.4)',
                border: `1.5px solid ${canAfford ? `${upgrade.color}60` : 'transparent'}`,
                cursor: canAfford ? 'pointer' : 'default',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
                transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                opacity: canAfford ? 1 : 0.5,
                boxShadow: canAfford ? '0 4px 15px rgba(30,27,75,0.05)' : 'none',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 12,
                  background: `${upgrade.color}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.2rem',
                }}>
                  {upgrade.icon}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1e1b4b' }}>{upgrade.nameRu}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: canAfford ? '#10b981' : '#94a3b8' }}>
                      {cost.toLocaleString()}
                    </span>
                    <span style={{ fontSize: '0.65rem' }}>💎</span>
                  </div>
                </div>
              </div>
              <p style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                {upgrade.description}
              </p>
              {!canAfford && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.1)',
                  pointerEvents: 'none',
                }} />
              )}
            </motion.div>
          );
        })}
      </div>

      {/* BOTTOM INFO PANEL */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          display: 'flex',
          gap: 12,
          pointerEvents: 'none',
        }}
      >
        <div style={{
          padding: '8px 16px', borderRadius: 14, background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.9)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: '0.65rem', color: '#94a3b8', letterSpacing: '0.08em', fontWeight: 700 }}>СКОРОСТЬ</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#818cf8' }}>×{state.packetSpeed.toFixed(1)}</span>
        </div>
        <div style={{
          padding: '8px 16px', borderRadius: 14, background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.9)',
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: '0.65rem', color: '#94a3b8', letterSpacing: '0.08em', fontWeight: 700 }}>МАСШТАБ</span>
          <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#818cf8' }}>×{state.viewScale.toFixed(2)}</span>
        </div>
      </div>

      {/* CAMERA HINT */}
      <div
        style={{
          position: 'absolute',
          bottom: 16,
          left: 16,
          padding: '8px 16px',
          borderRadius: 14,
          background: 'rgba(255,255,255,0.8)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255,255,255,0.9)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700 }}>ПАУЗА</span>
          <kbd style={{ padding: '2px 8px', borderRadius: 6, background: '#f1f5f9', color: '#64748b', fontSize: '0.7rem', fontWeight: 800, border: '1px solid #e2e8f0' }}>SPACE</kbd>
        </div>
        <div style={{ width: 1, height: 16, background: '#e2e8f0' }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 700 }}>КАМЕРА</span>
          <div style={{ display: 'flex', gap: 2 }}>
            {['W', 'A', 'S', 'D'].map(k => (
              <kbd key={k} style={{ padding: '2px 6px', borderRadius: 4, background: '#f1f5f9', color: '#64748b', fontSize: '0.65rem', fontWeight: 800, border: '1px solid #e2e8f0' }}>{k}</kbd>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM CENTER — status message */}
      <AnimatePresence>
        {state.message && (
          <motion.div
            key={state.message}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            style={{
              position: 'absolute',
              bottom: 56,
              left: '50%',
              transform: 'translateX(-50%)',
              padding: '8px 20px',
              borderRadius: 24,
              background: 'rgba(30, 27, 75, 0.85)',
              color: 'white',
              fontSize: '0.78rem',
              fontFamily: "'Inter', sans-serif",
              boxShadow: '0 4px 20px rgba(30,27,75,0.3)',
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {state.message}
          </motion.div>
        )}
      </AnimatePresence>

      {/* HINT */}
      {
        state.packetsProcessed < 10 && (
          <div
            style={{
              position: 'absolute',
              top: 76,
              right: 16,
              padding: '10px 14px',
              borderRadius: 14,
              background: 'rgba(255,255,255,0.8)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.9)',
              maxWidth: 200,
              pointerEvents: 'none',
            }}
          >
            <p style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.5, fontFamily: "'Inter', sans-serif" }}>
              💡 Используйте инструмент <strong>Синапс</strong> для соединения узлов. Не давайте узлам перегружаться!
            </p>
          </div>
        )
      }
    </div>
  );
}