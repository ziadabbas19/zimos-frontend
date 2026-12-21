/** The account's letter on the brand colour (an account has no picture here). */
export function Avatar({ letter, className }: { letter: string; className: string }) {
  return (
    <span
      aria-hidden
      className={`${className} zimos-store-tile flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground!`}
    >
      {letter}
    </span>
  );
}
