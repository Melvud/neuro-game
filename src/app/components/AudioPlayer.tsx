import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import * as Tone from 'tone';
import { audioManager } from '../hooks/GenerativeAudio';

export function AudioPlayer() {
    const [isPlaying, setIsPlaying] = useState(false);
    const [volume, setVolume] = useState(0.4);

    const toggleAudio = useCallback(async () => {
        if (!isPlaying) {
            await audioManager.start();
            setIsPlaying(true);
        } else {
            audioManager.stop();
            setIsPlaying(false);
        }
    }, [isPlaying]);

    const handleVolumeChange = (v: number) => {
        setVolume(v);
        // Ramp Tone.Destination volume (-60dB to 0dB)
        const db = v <= 0 ? -100 : 20 * Math.log10(v);
        Tone.getDestination().volume.rampTo(db, 0.1);
    };

    return (
        <div
            style={{
                position: 'absolute',
                top: 12,
                right: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '8px 12px',
                borderRadius: 16,
                background: 'rgba(255,255,255,0.7)',
                backdropFilter: 'blur(10px)',
                border: '1px solid rgba(255,255,255,0.9)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.05)',
                pointerEvents: 'all',
                zIndex: 200,
            }}
        >
            <button
                onClick={toggleAudio}
                style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    fontSize: '1.2rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    color: isPlaying ? '#818cf8' : '#94a3b8',
                }}
                title={isPlaying ? "Выключить музыку" : "Включить музыку"}
            >
                {isPlaying ? '🔊' : '🔇'}
            </button>

            {isPlaying && (
                <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 60, opacity: 1 }}
                    style={{ overflow: 'hidden', display: 'flex', alignItems: 'center' }}
                >
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.01"
                        value={volume}
                        onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                        style={{
                            width: 60,
                            height: 4,
                            accentColor: '#818cf8',
                            cursor: 'pointer',
                        }}
                    />
                </motion.div>
            )}

            <span style={{ fontSize: '0.65rem', color: '#94a3b8', fontWeight: 600, letterSpacing: '0.05em' }}>
                {isPlaying ? 'PROCEDURAL ZEN' : 'ENABLE AUDIO'}
            </span>
        </div>
    );
}
