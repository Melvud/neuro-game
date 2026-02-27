import * as Tone from 'tone';
import { NodeType } from '../types/game';

// Ultra-limited pentatonic scale for maximum harmony
const SCALES = {
    zen: ['C3', 'D3', 'F3', 'G3', 'A3', 'C4', 'D4', 'F4', 'G4', 'A4'],
    low: ['C2', 'G2', 'C3'],
};

class GenerativeAudio {
    private synths: Map<string, Tone.PolySynth | Tone.MonoSynth | Tone.FMSynth> = new Map();
    private filter: Tone.Filter;
    private reverb: Tone.Reverb;
    private delay: Tone.FeedbackDelay;
    private limiter: Tone.Limiter;
    private volume: Tone.Volume;
    private isStarted = false;

    constructor() {
        // ── Global FX Chain ──────────────────────────────────────────────────────
        this.limiter = new Tone.Limiter(-5).toDestination();
        this.filter = new Tone.Filter(800, 'lowpass').connect(this.limiter); // Muffler highs by default
        this.reverb = new Tone.Reverb({ decay: 10, wet: 0.6 }).connect(this.filter); // Very wet
        this.delay = new Tone.FeedbackDelay("4n", 0.4).connect(this.reverb);
        this.volume = new Tone.Volume(-10).connect(this.delay); // Lower base gain

        // ── Instrument Setup (Sine/Triangle ONLY for soft sound) ─────────────────

        // 1. Input: Gentle low swell
        const inputSynth = new Tone.MonoSynth({
            oscillator: { type: 'sine' },
            envelope: { attack: 2, release: 4 },
            filterEnvelope: { baseFrequency: 100, octaves: 1, attack: 2 }
        }).connect(this.reverb);
        this.synths.set('input', inputSynth as any);

        // 2. Hidden: Very soft triangle plucks
        const hiddenSynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.5, decay: 1, sustain: 0.2, release: 3 }
        }).connect(this.volume);
        this.synths.set('hidden', hiddenSynth as any);

        // 3. Output: Soft FM sine bell
        const outputSynth = new Tone.PolySynth(Tone.FMSynth, {
            harmonicity: 1,
            modulationIndex: 1,
            oscillator: { type: 'sine' },
            envelope: { attack: 0.2, release: 4 }
        }).connect(this.reverb);
        this.synths.set('output', outputSynth as any);

        // 4. Attention: Shimmering sine high notes
        const attentionSynth = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: 'sine' },
            envelope: { attack: 1.5, release: 3 }
        }).connect(this.reverb);
        this.synths.set('attention', attentionSynth as any);

        // 5. Generative: Swelling sine texture
        const generativeSynth = new Tone.MonoSynth({
            oscillator: { type: 'sine' },
            envelope: { attack: 3, release: 5 }
        }).connect(this.reverb);
        this.synths.set('generative', generativeSynth as any);
    }

    async start() {
        if (this.isStarted) return;
        await Tone.start();
        this.isStarted = true;
        console.log("Zen Audio Engine Started (Silent Mode)");
    }

    stop() {
        this.synths.forEach(s => {
            if ('releaseAll' in s) s.releaseAll();
            else if ('triggerRelease' in s) (s as any).triggerRelease();
        });
        this.isStarted = false;
    }

    playNodePulse(type: NodeType, intensity: number = 0.5) {
        if (!this.isStarted) return;
        const synth = this.synths.get(type);
        if (!synth) return;

        // MASSIVE DENSITY REDUCTION
        // Only 5% of pulses actually make a sound to avoid cacophony
        let probability = 0.05;
        if (type === 'output') probability = 0.4; // Delivery is more important to hear
        if (type === 'input') probability = 0.1;

        if (Math.random() > probability) return;

        let note = 'C4';
        let duration = '4n';
        let velocity = intensity * 0.15; // Lower velocity

        switch (type) {
            case 'input':
                note = SCALES.low[Math.floor(Math.random() * SCALES.low.length)];
                duration = '1n';
                break;
            case 'hidden':
                note = SCALES.zen[Math.floor(Math.random() * SCALES.zen.length)];
                duration = '2n';
                break;
            case 'output':
                note = SCALES.zen[Math.floor(Math.random() * SCALES.zen.length / 2) + 5]; // Higher notes
                duration = '1n';
                velocity = 0.25;
                break;
            case 'attention':
                note = SCALES.zen[Math.floor(Math.random() * SCALES.zen.length / 2) + 3];
                duration = '2n';
                velocity = 0.1;
                break;
            case 'generative':
                note = SCALES.zen[0];
                duration = '1b';
                velocity = 0.05;
                break;
        }

        synth.triggerAttackRelease(note, duration, undefined, velocity);
    }

    playConnection() {
        if (!this.isStarted) return;
        const synth = this.synths.get('hidden');
        if (synth) {
            const note = SCALES.zen[0];
            synth.triggerAttackRelease(note, '1n', undefined, 0.2);
        }
    }

    updateStress(stress: number) {
        if (!this.isStarted) return;
        // Aggressive filtering as stress increases
        const cutoff = Math.max(100, 800 * (1 - stress * 0.95));
        this.filter.set({ frequency: cutoff });
        this.reverb.set({ wet: 0.6 + stress * 0.3 });
    }

    updateTempo(speed: number) {
        // Keep internal tempo slow regardless of game speed to keep it calming
        if (!this.isStarted) return;
        Tone.Transport.bpm.value = 40;
    }
}

export const audioManager = new GenerativeAudio();
