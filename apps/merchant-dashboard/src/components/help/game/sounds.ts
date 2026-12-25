import type { Happening } from "./course";

/** One note: from this pitch to that one, how long, and its colour. */
type Note = [from: number, to: number, seconds: number, wave: OscillatorType, after?: number];

const NOTES: Record<Happening, Note[]> = {
  jump: [[320, 620, 0.12, "square"]],
  land: [[150, 90, 0.06, "sine"]],
  order: [
    [990, 990, 0.06, "triangle"],
    [1480, 1480, 0.12, "triangle", 0.06],
  ],
  level: [
    [523, 523, 0.09, "triangle"],
    [659, 659, 0.09, "triangle", 0.09],
    [784, 784, 0.09, "triangle", 0.18],
    [1047, 1047, 0.2, "triangle", 0.27],
  ],
  crash: [
    [300, 45, 0.45, "sawtooth"],
    [110, 40, 0.5, "square", 0.04],
  ],
};
const LOUD = 0.07;

/**
 * The game's sounds, made by the Web Audio API like the new-order chime
 * (lib/newOrderChime): no file to ship. Made on a press, which is when a
 * browser first allows sound; a device without it plays in silence.
 */
export function gameSounds() {
  let audio: AudioContext | null = null;
  return {
    wake() {
      try {
        audio ??= new AudioContext();
        void audio.resume();
      } catch {
        audio = null;
      }
    },
    play(what: Happening) {
      if (!audio || audio.state !== "running") return;
      for (const [from, to, seconds, wave, after = 0] of NOTES[what]) {
        const at = audio.currentTime + after;
        const note = audio.createOscillator();
        const volume = audio.createGain();
        note.type = wave;
        note.frequency.setValueAtTime(from, at);
        note.frequency.exponentialRampToValueAtTime(to, at + seconds);
        volume.gain.setValueAtTime(LOUD, at);
        volume.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
        note.connect(volume).connect(audio.destination);
        note.start(at);
        note.stop(at + seconds + 0.02);
      }
    },
    close() {
      void audio?.close().catch(() => undefined);
      audio = null;
    },
  };
}
