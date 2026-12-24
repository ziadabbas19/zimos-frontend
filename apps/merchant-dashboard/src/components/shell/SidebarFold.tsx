import { IconCaretLeft } from "@/components/icons";
import { useT, type Messages } from "@/i18n/LocaleContext";

const STRINGS = {
  en: { fold: "Fold the side menu", unfold: "Unfold the side menu" },
  ar: { fold: "طي القائمة الجانبية", unfold: "توسيع القائمة الجانبية" },
} satisfies Messages;

/**
 * The arrow across from the logo that folds the side menu to a rail of icons
 * and opens it again; on the rail it stands under the mark. It points the way
 * the menu's edge will move: mirrored in Arabic, turned round when folded.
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
      className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20 transition-[background-color,color,scale] duration-150 ring-inset hover:bg-primary hover:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary active:scale-[0.94] motion-reduce:transition-none motion-reduce:active:scale-100 pointer-coarse:size-11"
    >
      <span className="flex transition-[rotate] duration-200 group-data-rail/menu:rotate-180 motion-reduce:transition-none">
        <IconCaretLeft className="size-[18px] rtl:-scale-x-100" strokeWidth={2.25} aria-hidden />
      </span>
    </button>
  );
}
