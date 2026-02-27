import { motion, AnimatePresence } from 'motion/react';
import { Tool, GameState } from '../types/game';

interface TutorialOverlayProps {
  tutorialStep: number;
  tutorialCompleted: boolean;
  tutorialMessage: string | null;
  currentTool: Tool;
  onSkip: () => void;
}

const TOTAL_TUTORIAL_STEPS = 5;

const TOOL_ICONS: Record<Tool, { icon: string; color: string; glow: string }> = {
  select: { icon: '⊹', color: '#818cf8', glow: 'rgba(129, 140, 248, 0.4)' },
  connect: { icon: '↗', color: '#0ea5e9', glow: 'rgba(14, 165, 233, 0.4)' },
  dropout: { icon: '✂', color: '#f472b6', glow: 'rgba(244, 114, 182, 0.4)' },
  place_attention: { icon: '👁', color: '#f59e0b', glow: 'rgba(245, 158, 11, 0.4)' },
  place_generative: { icon: '✦', color: '#10b981', glow: 'rgba(16, 185, 129, 0.4)' },
  place_hidden: { icon: '◉', color: '#818cf8', glow: 'rgba(129, 140, 248, 0.4)' },
  place_input: { icon: '⊕', color: '#0ea5e9', glow: 'rgba(14, 165, 233, 0.4)' },
  place_output: { icon: '⊗', color: '#ec4899', glow: 'rgba(236, 72, 153, 0.4)' },
};

const TOOL_LABELS: Record<Tool, string> = {
  select: 'Выбор',
  connect: 'Синапс',
  dropout: 'Дропаут',
  place_attention: 'Внимание',
  place_generative: 'Генеративный',
  place_hidden: 'Слой',
  place_input: 'Вход',
  place_output: 'Выход',
};

export function TutorialOverlay({
  tutorialStep,
  tutorialCompleted,
  tutorialMessage,
  currentTool,
  onSkip,
}: TutorialOverlayProps) {
  if (tutorialCompleted || !tutorialMessage) {
    return null;
  }

  const showSkip = tutorialStep >= 2;
  const progress = Math.min(tutorialStep / TOTAL_TUTORIAL_STEPS, 1);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 30, filter: 'blur(8px)' }}
        transition={{
          duration: 0.5,
          ease: [0.25, 0.46, 0.45, 0.94],
        }}
        style={{
          position: 'fixed',
          bottom: 80,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 200,
          pointerEvents: 'none',
        }}
      >
        {/* Main Tutorial Panel */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            pointerEvents: 'all',
          }}
        >
          {/* Glass Panel */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              duration: 0.4,
              delay: 0.1,
              ease: [0.34, 1.56, 0.64, 1],
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              padding: '14px 24px',
              borderRadius: 20,
              background: 'linear-gradient(135deg, rgba(255, 255, 255, 0.85), rgba(248, 250, 255, 0.75))',
              backdropFilter: 'blur(24px) saturate(180%)',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: `
                0 8px 32px rgba(100, 116, 139, 0.12),
                0 2px 8px rgba(100, 116, 139, 0.08),
                inset 0 1px 0 rgba(255, 255, 255, 0.9)
              `,
            }}
          >
            {/* Tool Highlight Circle */}
            <motion.div
              animate={{
                scale: [1, 1.08, 1],
                boxShadow: [
                  `0 0 0 0 ${TOOL_ICONS[currentTool].glow}`,
                  `0 0 20px 8px ${TOOL_ICONS[currentTool].glow}`,
                  `0 0 0 0 ${TOOL_ICONS[currentTool].glow}`,
                ],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 48,
                height: 48,
                borderRadius: 14,
                background: `linear-gradient(135deg, ${TOOL_ICONS[currentTool].color}25, ${TOOL_ICONS[currentTool].color}15)`,
                border: `2px solid ${TOOL_ICONS[currentTool].color}`,
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: '1.4rem',
                  lineHeight: 1,
                  filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))',
                }}
              >
                {TOOL_ICONS[currentTool].icon}
              </span>
            </motion.div>

            {/* Divider */}
            <div
              style={{
                width: 1,
                height: 36,
                background: 'linear-gradient(to bottom, transparent, rgba(148, 163, 184, 0.4), transparent)',
              }}
            />

            {/* Message Content */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 200 }}>
              {/* Tool Name Label */}
              <motion.span
                key={`label-${currentTool}`}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                style={{
                  fontSize: '0.6rem',
                  fontWeight: 600,
                  color: TOOL_ICONS[currentTool].color,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                }}
              >
                {TOOL_LABELS[currentTool]}
              </motion.span>

              {/* Tutorial Message */}
              <motion.p
                key={`msg-${tutorialStep}`}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 8 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                style={{
                  fontSize: '0.85rem',
                  fontWeight: 400,
                  color: '#334155',
                  lineHeight: 1.5,
                  fontFamily: "'Inter', sans-serif",
                  margin: 0,
                }}
              >
                {tutorialMessage}
              </motion.p>
            </div>
          </motion.div>

          {/* Progress & Skip Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            {/* Progress Dots */}
            <div
              style={{
                display: 'flex',
                gap: 6,
                padding: '6px 10px',
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.6)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.8)',
              }}
            >
              {Array.from({ length: TOTAL_TUTORIAL_STEPS }).map((_, index) => {
                const isActive = index === tutorialStep;
                const isCompleted = index < tutorialStep;
                return (
                  <motion.div
                    key={index}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{
                      scale: isActive ? 1.1 : 1,
                      opacity: 1,
                    }}
                    transition={{
                      duration: 0.3,
                      delay: index * 0.05,
                      ease: [0.34, 1.56, 0.64, 1],
                    }}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      background: isCompleted
                        ? `linear-gradient(135deg, ${TOOL_ICONS[currentTool].color}, ${TOOL_ICONS[currentTool].color}aa)`
                        : isActive
                        ? TOOL_ICONS[currentTool].color
                        : 'rgba(148, 163, 184, 0.3)',
                      boxShadow: isActive
                        ? `0 0 12px ${TOOL_ICONS[currentTool].glow}`
                        : 'none',
                      transition: 'all 0.3s ease',
                    }}
                  />
                );
              })}
            </div>

            {/* Skip Button */}
            <AnimatePresence>
              {showSkip && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  onClick={onSkip}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 14,
                    background: 'rgba(255, 255, 255, 0.5)',
                    backdropFilter: 'blur(8px)',
                    border: '1px solid rgba(148, 163, 184, 0.3)',
                    cursor: 'pointer',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    color: '#94a3b8',
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    fontFamily: "'Inter', sans-serif",
                    transition: 'all 0.2s ease',
                    outline: 'none',
                  }}
                >
                  Пропустить
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
