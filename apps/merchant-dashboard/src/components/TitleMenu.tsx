import { IconCaretDown } from "@/components/icons";

export interface TitleMenuProps {
  /** What the menu chooses, for a screen reader: «ما يعرضه الجدول 1». */
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  /** The level of the title in its page. */
  as?: "h2" | "h3";
  /** Of the title, for the card it names. */
  id?: string;
}

/**
 * A card's title that is also a menu: it turns the card into another one. The
 * title is as wide as its words and the platform's own menu lies over it,
 * unseen, so a phone opens the picker it knows.
 */
export function TitleMenu({ label, value, options, onChange, as: Title = "h3", id }: TitleMenuProps) {
  return (
    <span className="relative -ms-2 inline-flex min-h-9 max-w-full min-w-0 items-center gap-1.5 rounded-lg px-2 hover:bg-paper-sunken has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary pointer-coarse:min-h-11">
      <Title id={id} className="min-w-0 truncate text-[15px] leading-6 font-bold text-ink">
        {options.find((option) => option.value === value)?.label}
      </Title>
      <IconCaretDown aria-hidden className="size-4 shrink-0 text-ink-soft" />
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0 [&>option]:bg-paper-raised [&>option]:text-ink"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </span>
  );
}
