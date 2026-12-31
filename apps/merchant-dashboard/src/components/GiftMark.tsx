import { cn } from "@store-builder/ui";

/**
 * A wrapped present in the brand's blue with its gold ribbon: "Refer & earn",
 * on its row of the menu and at the top of its page. Decoration, the words
 * beside it say what it is. Inside a `group/row` the lid lifts under the
 * pointer; `open` takes it off, and the paper with the `share` on it comes up.
 * `onBrand`: on the brand's own colour (the current row), where a blue box would be lost.
 */
export function GiftMark({ open = false, onBrand = false, share, className }: { open?: boolean; onBrand?: boolean; share?: string; className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden data-slot="gift-mark" data-open={open || undefined} className={cn("group/gift overflow-visible", className)}>
      {share && (
        <g className="opacity-0 transition-[translate,opacity] duration-[var(--dur-move)] ease-[var(--ease-spring)] [translate:0_1rem] group-data-open/gift:opacity-100 group-data-open/gift:[translate:0_0] motion-reduce:transition-none">
          <rect x="15" y="13" width="34" height="30" rx="4" className="fill-paper-raised stroke-primary" strokeWidth="1.25" />
          <text x="32" y="26.5" textAnchor="middle" fontSize="10.5" fontWeight="700" className="fill-primary font-sans">
            {share}
          </text>
        </g>
      )}
      <path d="M10 31H54V53A6 6 0 0 1 48 59H16A6 6 0 0 1 10 53Z" className={onBrand ? "fill-current" : "fill-primary"} />
      <path d="M27.5 31H36.5V59H27.5Z" className="fill-accent" />
      <g
        className={cn(
          "origin-[8%_100%] transition-[rotate,translate] duration-[var(--dur-move)] ease-[var(--ease-spring)] [transform-box:fill-box] motion-reduce:transition-none",
          "group-hover/row:[rotate:-7deg] group-hover/row:[translate:0_-1px]",
          "group-data-open/gift:[rotate:-13deg] group-data-open/gift:[translate:-4px_-19px]"
        )}
      >
        <path d="M32 20C27 9 16 6 15 12C14 18 24 20 32 20ZM32 20C37 9 48 6 49 12C50 18 40 20 32 20Z" className="stroke-accent" strokeWidth="4.5" strokeLinejoin="round" />
        <rect x="6" y="20" width="52" height="13" rx="4" className={onBrand ? "fill-current" : "fill-primary-dark"} />
        <path d="M27.5 20H36.5V33H27.5Z" className="fill-accent" />
      </g>
    </svg>
  );
}
