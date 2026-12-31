import { useSyncExternalStore } from "react";

/**
 * The code of the "HTML code" sections that is not stored yet, by block
 * (HtmlCodeField.tsx). It is saved apart from the page, so the editor asks here
 * before it publishes, opens another page or lets the merchant leave. A save
 * that failed stays here after its field is closed, to be tried again.
 *
 * Code the server refused because a newer one is stored (another tab saved it)
 * is not tried again: it is kept here as `clashed` until the merchant chooses
 * in the field, which opens on it.
 */

interface Code {
  html: string;
  css: string;
}

const waiting = new Map<string, () => Promise<boolean>>();
const clashed = new Map<string, Code>();
const readers = new Set<() => void>();
const savedReaders = new Set<(blockId: string, at: string) => void>();
const tell = () => readers.forEach((read) => read());

/** `send` stores the newest code of the block; it answers whether it did. */
export function codeWaits(blockId: string, send: () => Promise<boolean>): void {
  waiting.set(blockId, send);
  tell();
}

export function codeStored(blockId: string): void {
  const settled = clashed.delete(blockId);
  if (waiting.delete(blockId) || settled) tell();
}

export function codeClashes(blockId: string, code: Code): void {
  clashed.set(blockId, code);
  tell();
}

/** The merchant's code that a newer one stands against, when there is one. */
export const clashedCode = (blockId: string) => clashed.get(blockId);

/** The merchant chose theirs: the next save sends it. */
export function codeClashSettled(blockId: string): void {
  if (clashed.delete(blockId)) tell();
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
    clashed.clear();
    tell();
  });
}

/** The code of a block was stored, also after its field closed: the page it is on is told, to have it to publish. */
export function codeSaved(blockId: string, at: string): void {
  savedReaders.forEach((read) => read(blockId, at));
}

export function onCodeSaved(read: (blockId: string, at: string) => void): () => void {
  savedReaders.add(read);
  return () => {
    savedReaders.delete(read);
  };
}

export const isCodeWaiting = () => waiting.size > 0;

export const isCodeClashed = () => clashed.size > 0;

function subscribe(read: () => void) {
  readers.add(read);
  return () => readers.delete(read);
}

export const useCodeWaiting = (): boolean => useSyncExternalStore(subscribe, isCodeWaiting);
export const useCodeClashed = (): boolean => useSyncExternalStore(subscribe, isCodeClashed);
