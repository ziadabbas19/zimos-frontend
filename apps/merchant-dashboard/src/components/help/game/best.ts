/** The best score on this device, and whether the game may make a sound. Kept by the browser alone: the server never hears of the game. */
const BEST = "zimos.game.best";
const MUTED = "zimos.game.muted";

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private mode or a full disk: nothing is kept.
  }
}

export const readBest = (): number => Math.max(0, Math.floor(Number(read(BEST)) || 0));
export const saveBest = (score: number) => write(BEST, String(score));
export const readMuted = (): boolean => read(MUTED) === "1";
export const saveMuted = (muted: boolean) => write(MUTED, muted ? "1" : "0");
