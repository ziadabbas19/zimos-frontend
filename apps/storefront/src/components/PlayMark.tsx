/** The round play sign over a video's picture. The button around it is what says "Play video". */
export function PlayMark() {
  return (
    <span
      aria-hidden
      className="relative flex size-16 items-center justify-center rounded-full bg-[var(--store-primary,#111)] text-[var(--store-on-primary,#fff)] shadow-lg transition-transform group-hover:scale-105 motion-reduce:transition-none"
    >
      <svg viewBox="0 0 24 24" className="size-7 fill-current" aria-hidden>
        <path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5Z" />
      </svg>
    </span>
  );
}
