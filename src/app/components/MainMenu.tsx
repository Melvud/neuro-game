import { useNavigate } from 'react-router';
import { motion } from 'motion/react';

const LEGEND = [
  { color: '#06b6d4', label: 'Входной узел', desc: 'Генерирует пакеты данных' },
  { color: '#818cf8', label: 'Скрытый слой', desc: 'Обрабатывает и маршрутизирует' },
  { color: '#f472b6', label: 'Выходной узел', desc: 'Конечная цель данных' },
  { color: '#fbbf24', label: 'Слой Внимания', desc: 'Умный балансировщик' },
  { color: '#34d399', label: 'Генеративный', desc: 'Создаёт подсети' },
];

export function MainMenu() {
  const navigate = useNavigate();

  return (
    <div
      style={{
        width: '100vw',
        height: '100vh',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        background: 'radial-gradient(ellipse at 25% 30%, #ede9fe 0%, #e0f2fe 55%, #fce7f3 100%)',
        fontFamily: "'Space Grotesk', 'Inter', sans-serif",
        position: 'relative',
      }}
    >
      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.8, delay: 0.1 }}
        style={{
          fontSize: 'clamp(3.5rem, 10vw, 7rem)',
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 700,
          background: 'linear-gradient(135deg, #7c3aed 0%, #0ea5e9 50%, #ec4899 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          lineHeight: 1.1,
          marginBottom: '1rem',
          textAlign: 'center',
        }}
      >
        LATENT
        <br />
        FLOW
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.25 }}
        style={{
          color: '#64748b',
          fontSize: '1.05rem',
          fontFamily: "'Inter', sans-serif",
          maxWidth: '420px',
          lineHeight: 1.7,
          marginBottom: '2.5rem',
          textAlign: 'center',
          padding: '0 1rem',
        }}
      >
        Постройте элегантную нейросетевую архитектуру. Направляйте потоки данных. Найдите состояние цифрового дзена.
      </motion.p>

      {/* Start button */}
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.4 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.97 }}
        onClick={() => navigate('/play')}
        style={{
          padding: '14px 48px',
          borderRadius: '16px',
          background: 'linear-gradient(135deg, #7c3aed 0%, #0ea5e9 100%)',
          color: 'white',
          fontSize: '1.05rem',
          fontFamily: "'Space Grotesk', sans-serif",
          fontWeight: 600,
          letterSpacing: '0.05em',
          border: 'none',
          cursor: 'pointer',
          boxShadow: '0 8px 32px rgba(124, 58, 237, 0.35), 0 2px 8px rgba(0,0,0,0.1)',
          marginBottom: '3rem',
        }}
      >
        Начать Эпоху 1
      </motion.button>

      {/* Node legend */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.55 }}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '12px',
          padding: '0 1rem',
        }}
      >
        {LEGEND.map((item) => (
          <div
            key={item.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 12px',
              borderRadius: '12px',
              background: 'rgba(255,255,255,0.6)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255,255,255,0.85)',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            <div
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '50%',
                background: item.color,
                boxShadow: `0 0 8px ${item.color}80`,
                flexShrink: 0,
              }}
            />
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#374151', lineHeight: 1.2, fontFamily: "'Space Grotesk', sans-serif" }}>
                {item.label}
              </div>
              <div style={{ fontSize: '0.63rem', color: '#9ca3af', fontFamily: "'Inter', sans-serif" }}>
                {item.desc}
              </div>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Bottom credits */}
      <div
        style={{
          position: 'absolute',
          bottom: '24px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: '#94a3b8',
          fontSize: '0.7rem',
          fontFamily: "'Inter', sans-serif",
          letterSpacing: '0.05em',
          textAlign: 'center',
        }}
      >
        V — Выбор · C — Связь · D — Дропаут · A — Внимание
      </div>
    </div>
  );
}
