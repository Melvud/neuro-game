import { motion } from 'motion/react';
import { GameState } from '../types/game';

interface EpochEndModalProps {
  state: GameState;
  onNewEpoch: (continueNet: boolean) => void;
}

const STAT_ITEMS = [
  { key: 'score', label: 'Итоговый счёт', icon: '⚡', color: '#818cf8' },
  { key: 'packetsProcessed', label: 'Пакетов обработано', icon: '📦', color: '#0ea5e9' },
  { key: 'epoch', label: 'Эпоха', icon: '🕰', color: '#f59e0b' },
  { key: 'upgradePoints', label: 'Очков улучшения', icon: '💎', color: '#10b981' },
];

export function EpochEndModal({ state, onNewEpoch }: EpochEndModalProps) {
  const frozenNodes = state.nodes.filter(n =>
    ['hidden', 'attention', 'generative'].includes(n.type) && n.frozen
  );
  const allProcess = state.nodes.filter(n =>
    ['hidden', 'attention', 'generative'].includes(n.type)
  );
  const frozenPct = allProcess.length > 0
    ? Math.round((frozenNodes.length / allProcess.length) * 100)
    : 0;

  const isEpochComplete = state.epochProgress >= 99;
  const isOverloaded = frozenPct >= 55;
  const canContinue = !isOverloaded;

  const nextEpoch = state.epoch + 1;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 300,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(10, 5, 30, 0.65)',
        backdropFilter: 'blur(16px)',
        fontFamily: "'Space Grotesk', sans-serif",
      }}
    >
      <motion.div
        initial={{ scale: 0.88, y: 30, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ type: 'spring', damping: 18, stiffness: 220, delay: 0.1 }}
        style={{
          background: 'rgba(255,255,255,0.94)',
          backdropFilter: 'blur(30px)',
          border: '1px solid rgba(255,255,255,0.98)',
          borderRadius: 32,
          padding: '44px 48px',
          maxWidth: 620,
          width: '90%',
          boxShadow: '0 30px 100px rgba(60,40,180,0.18)',
          textAlign: 'center',
        }}
      >
        {/* Animated title */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
          style={{ fontSize: '3.5rem', marginBottom: 16 }}
        >
          {isOverloaded ? '❄️' : '🌸'}
        </motion.div>

        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 7,
          padding: '4px 14px',
          borderRadius: 20,
          background: isOverloaded ? 'rgba(186,230,253,0.2)' : 'rgba(236,72,153,0.08)',
          border: `1px solid ${isOverloaded ? 'rgba(186,230,253,0.5)' : 'rgba(236,72,153,0.2)'}`,
          marginBottom: 14,
        }}>
          <span style={{
            fontSize: '0.65rem',
            color: isOverloaded ? '#0ea5e9' : '#ec4899',
            letterSpacing: '0.12em',
            fontWeight: 600,
            textTransform: 'uppercase',
          }}>
            {isOverloaded ? 'Архитектура перегружена' : 'Эпоха завершена'}
          </span>
        </div>

        <h2 style={{ fontSize: '1.7rem', fontWeight: 700, color: '#1e1b4b', lineHeight: 1.2, marginBottom: 10 }}>
          {isOverloaded ? 'Цифровой мороз сковал сеть' : 'Сеть отработала полный цикл'}
        </h2>

        <p style={{
          fontSize: '0.84rem',
          color: '#64748b',
          lineHeight: 1.7,
          marginBottom: 28,
          fontFamily: "'Inter', sans-serif",
        }}>
          {isOverloaded
            ? `${frozenPct}% узлов обработки заморожены. Полюбуйтесь кристаллизованным результатом своего труда — каждая связь была частью этого цифрового сада.`
            : 'Поток данных завершён. Ваша архитектура оказалась достаточно устойчивой, чтобы пережить полную эпоху.'}
        </p>

        {/* Stats grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 10,
          marginBottom: 28,
        }}>
          {STAT_ITEMS.map((item, idx) => {
            const raw = (state as any as Record<string, any>)[item.key];
            const val = typeof raw === 'number'
              ? raw.toLocaleString()
              : '—';
            return (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.1 }}
                style={{
                  padding: '14px 16px',
                  borderRadius: 18,
                  background: `${item.color}08`,
                  border: `1px solid ${item.color}20`,
                  textAlign: 'left',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  <span style={{ fontSize: '0.9rem' }}>{item.icon}</span>
                  <span style={{ fontSize: '0.55rem', color: '#94a3b8', letterSpacing: '0.08em', textTransform: 'uppercase', fontWeight: 600 }}>
                    {item.label}
                  </span>
                </div>
                <div style={{ fontSize: '1.3rem', fontWeight: 700, color: item.color }}>
                  {val}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Frozen node visualization */}
        {frozenNodes.length > 0 && (
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 6,
            marginBottom: 24,
            flexWrap: 'wrap',
          }}>
            {allProcess.map((n) => (
              <div
                key={n.id}
                title={n.label}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: '50%',
                  background: n.frozen
                    ? 'linear-gradient(135deg, #bae6fd, #e0f2fe)'
                    : 'linear-gradient(135deg, #818cf8, #a5b4fc)',
                  border: n.frozen ? '1px solid #bae6fd' : '1px solid #a5b4fc',
                  boxShadow: n.frozen
                    ? '0 0 8px rgba(186,230,253,0.6)'
                    : '0 0 8px rgba(129,140,248,0.4)',
                  fontSize: n.frozen ? '0.55rem' : undefined,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {n.frozen ? '❄' : ''}
              </div>
            ))}
          </div>
        )}

        {/* CTA buttons */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          {canContinue && (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onNewEpoch(true)}
              style={{
                padding: '14px 28px',
                borderRadius: 16,
                background: 'linear-gradient(135deg, #10b981, #34d399)',
                color: 'white',
                fontSize: '0.9rem',
                fontWeight: 700,
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 28px rgba(16,185,129,0.35)',
                letterSpacing: '0.03em',
              }}
            >
              ✦ Продолжить с сетью
            </motion.button>
          )}
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onNewEpoch(false)}
            style={{
              padding: '14px 28px',
              borderRadius: 16,
              background: isOverloaded
                ? 'linear-gradient(135deg, #7c3aed, #0ea5e9)'
                : 'linear-gradient(135deg, #f59e0b, #fbbf24)',
              color: 'white',
              fontSize: '0.9rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 8px 28px rgba(124,58,237,0.35)',
              letterSpacing: '0.03em',
            }}
          >
            {isOverloaded ? '✦ Начать Эпоху ' + nextEpoch : '↻ Пересоздать сеть'}
          </motion.button>
        </div>

        <p style={{ marginTop: 14, fontSize: '0.68rem', color: '#cbd5e1', fontFamily: "'Inter', sans-serif" }}>
          {canContinue
            ? 'Сохраните архитектуру и продолжите развитие сети.'
            : 'Знания накапливаются. В следующей эпохе откроются новые возможности.'}
        </p>
      </motion.div>
    </motion.div>
  );
}
