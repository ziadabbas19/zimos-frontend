import { IconCaretLeft } from "@/components/icons";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { fold: "Fold the side menu", unfold: "Unfold the side menu" },
  ar: { fold: "طي القائمة الجانبية", unfold: "توسيع القائمة الجانبية" },
} satisfies Messages;

/**
 * The arrow across from the logo that folds the side menu to a rail of icons
 * and opens it again; on the rail it stands under the mark. It points the way
 * the menu's edge will move: mirrored in Arabic, turned round when folded. Under
 * the pointer it leans that way.
 */
export function SidebarFold({ rail, onToggle, controls }: { rail: boolean; onToggle: () => void; controls: string }) {
  const t = useT(STRINGS);
  const label = rail ? t.unfold : t.fold;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!rail}
      aria-controls={controls}
      aria-label={label}
      title={label}
      data-slot="menu-fold"
      className="group/fold flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl text-primary transition-colors duration-150 hover:bg-primary/10 focus-visible:outline-2 focus-visible:outline-primary motion-reduce:transition-none pointer-coarse:size-11"
    >
      {/* Turned on the house spring when the menu folds; the lean is inside the turn and the mirror, so it always leans the way it points. */}
      <span className="flex transition-[rotate] duration-[var(--dur-move)] ease-[var(--ease-spring)] group-data-rail/menu:rotate-180 motion-reduce:transition-none">
        <span className="flex rtl:-scale-x-100">
          <IconCaretLeft
            className="size-7 transition-[translate] duration-200 ease-[var(--ease-out)] group-hover/fold:-translate-x-1 group-active/fold:-translate-x-1.5 motion-reduce:transition-none"
            strokeWidth={2.5}
            aria-hidden
          />
        </span>
      </span>
    </button>
  );
}
