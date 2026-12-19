export interface Tone {
  freq: number;
  duration: number;
  type?: OscillatorType;
  delay?: number;
  gain?: number;
}

// Broadcast-desk audio cues: warm triangles and soft sines so repeated clicks
// stay crisp without harsh buzz. Exported into native bundles as sound-cues.json.
export const SOUND_CUES: Record<string, Tone[]> = {
  turnAdvance: [
    { freq: 392, duration: 0.11, type: "triangle", gain: 0.16 },
    { freq: 523.25, duration: 0.15, delay: 0.06, type: "triangle", gain: 0.18 },
    { freq: 659.25, duration: 0.18, delay: 0.13, type: "sine", gain: 0.12 },
  ],
  queueAdd: [
    { freq: 520, duration: 0.055, type: "triangle", gain: 0.11 },
  ],
  comboBonus: [
    { freq: 587.33, duration: 0.1, delay: 0, type: "triangle", gain: 0.15 },
    { freq: 880, duration: 0.18, delay: 0.07, type: "sine", gain: 0.16 },
  ],
  pollUp: [
    { freq: 587.33, duration: 0.08, delay: 0, type: "sine", gain: 0.13 },
    { freq: 783.99, duration: 0.12, delay: 0.05, type: "sine", gain: 0.14 },
  ],
  pollDown: [
    { freq: 349.23, duration: 0.1, delay: 0, type: "triangle", gain: 0.12 },
    { freq: 293.66, duration: 0.14, delay: 0.07, type: "sine", gain: 0.12 },
  ],
  eventPopup: [
    { freq: 440, duration: 0.09, delay: 0, type: "triangle", gain: 0.14 },
    { freq: 587.33, duration: 0.12, delay: 0.1, type: "triangle", gain: 0.15 },
  ],
  win: [
    { freq: 523.25, duration: 0.14, delay: 0, type: "triangle", gain: 0.2 },
    { freq: 659.25, duration: 0.14, delay: 0.09, type: "triangle", gain: 0.2 },
    { freq: 783.99, duration: 0.16, delay: 0.18, type: "triangle", gain: 0.21 },
    { freq: 1046.5, duration: 0.26, delay: 0.27, type: "sine", gain: 0.18 },
  ],
  lose: [
    { freq: 392, duration: 0.16, delay: 0, type: "triangle", gain: 0.16 },
    { freq: 349.23, duration: 0.18, delay: 0.12, type: "triangle", gain: 0.14 },
    { freq: 293.66, duration: 0.26, delay: 0.24, type: "sine", gain: 0.15 },
  ],
};
