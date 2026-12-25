import { useSyncExternalStore } from "react";

/**
 * The code of the "HTML code" sections that is not stored yet, by block
 * (HtmlCodeField.tsx). It is saved apart from the page, so the editor asks here
 * before it publishes, opens another page or lets the merchant leave. A save
 * that failed stays here after its field is closed, to be tried again.
 */

const waiting = new Map<string, () => Promise<boolean>>();
const readers = new Set<() => void>();
const tell = () => readers.forEach((read) => read());

/** `send` stores the newest code of the block; it answers whether it did. */
export function codeWaits(blockId: string, send: () => Promise<boolean>): void {
  waiting.set(blockId, send);
  tell();
}

export function codeStored(blockId: string): void {
  if (waiting.delete(blockId)) tell();
}

/** Sends what waits, of one block or of all; false when something is still not stored. */
export async function storeWaitingCode(blockId?: string): Promise<boolean> {
  const sends = [...waiting].filter(([id]) => blockId === undefined || id === blockId).map(([, send]) => send());
  return (await Promise.all(sends)).every(Boolean);
}

/** The editor closed: one more try, and what still fails is let go with it. */
export function leaveWaitingCode(): void {
  void storeWaitingCode().finally(() => {
    waiting.clear();
    tell();
  });
}

export const isCodeWaiting = () => waiting.size > 0;

export function useCodeWaiting(): boolean {
  return useSyncExternalStore((read) => {
    readers.add(read);
    return () => readers.delete(read);
  }, isCodeWaiting);
}
