import { textIn } from "@/i18n/LocaleContext";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { IconArrowDown, IconArrowUp, IconCaretDown, IconCopy, IconDelete, IconDragHandle, IconPlus } from "@/components/icons";
import { Button, Input, Label, cn } from "@store-builder/ui";
import { HelpMark } from "@/components/HelpMark";
import { Select } from "@/components/Select";
import { Textarea } from "@/components/Textarea";
import { storePictureSrc } from "@/lib/media";
import { ImageField } from "./ImageField";
import { useEditorLocale } from "./editorLocale";
import { plainText } from "./plainText";
import { ProductPickerField } from "./ProductPickerField";
import { VideoSourceField } from "./VideoSourceField";
import { VideoField } from "./VideoField";
import { ChoiceField, NumberField } from "./inspector/controls";
import { BilingualField, LinkTargetNote, isLinkKey, pairByLanguage, type LanguageSlot } from "./inspector/fields";
import { CollectionSlugField, isCollectionSlugKey } from "./inspector/PlacePickers";
import { useInspectorEnv } from "./inspector/env";
import { inspectorNumber, inspectorUi } from "./inspector/strings";

/**
 * The inspector's editor for a list of objects — a slider's slides, a row of
 * category tiles, a need picker's needs, a shelf of videos. Each entry is a
 * card that folds under its own title (and its picture, when it has one);
 * one is open at a time. An open card starts with its own actions — move up,
 * move down, copy, remove — and then the fields its spec names. A card is
 * also dragged by the grip at its start to another place in the list.
 *
 * A sub-field with an English twin (`title` + `titleEn`) is drawn once, as a
 * two-language field (inspector/fields.tsx); both keys are stored exactly as
 * before.
 *
 * Sub-fields carry both wordings (`label` / `labelAr`) so this file needs no
 * entry in editorLocale's tables.
 */

export type ItemSubField =
  // `plain` and `maxLength` (words only): as on an element's own field (blocks.ts FieldSpec, plainText.ts).
  | { key: string; label: string; labelAr: string; kind: "text" | "textarea" | "image" | "lines"; ltr?: boolean; plain?: boolean; maxLength?: number }
  // Picked from the catalogue, stored as the product's id (ProductPickerField.tsx).
  | { key: string; label: string; labelAr: string; kind: "product"; by?: "slug" }
  | {
      key: string;
      label: string;
      labelAr: string;
      kind: "select";
      options: Array<{ value: string; label: string; labelAr: string }>;
    }
  // A whole number inside a range. Emptied, the key is dropped and the store's own value applies.
  | { key: string; label: string; labelAr: string; kind: "number"; min: number; max: number; step?: number; startAt?: number; hint?: string; hintAr?: string }
  // One of a few values. With `fallback` it is always one of them: the fallback shows (and is what the store draws)
  // while nothing is stored. With `unset` a first choice stores nothing at all — "same as…" — and picking it drops the key.
  | {
      key: string;
      label: string;
      labelAr: string;
      kind: "choice";
      options: Array<{ value: string; label: string; labelAr: string }>;
      fallback?: string;
      unset?: { label: string; labelAr: string };
      hint?: string;
      hintAr?: string;
    }
  // A background video from the media library (VideoField.tsx). Its size in bytes is kept under `sizeKey`;
  // `posterKey` names the entry's picture that stands in for the video.
  // A pasted link (Facebook, Instagram, YouTube…) or an uploaded file; only the clean address is stored (VideoSourceField.tsx).
  | { key: string; label: string; labelAr: string; kind: "videoSource" }
  | { key: string; label: string; labelAr: string; kind: "video"; sizeKey: string; posterKey: string; hint?: string; hintAr?: string };

type Item = Record<string, unknown>;

/** The kinds a second language makes sense for. */
const PAIRABLE = ["text", "textarea", "lines", "image"] as const;

function asItems(raw: unknown): Item[] {
  return Array.isArray(raw)
    ? raw.filter((entry): entry is Item => !!entry && typeof entry === "object" && !Array.isArray(entry))
    : [];
}

const str = (v: unknown) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");
const lines = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").join("\n") : "");
/** Whether a value holds anything a shopper would see. */
const filled = (v: unknown) => (Array.isArray(v) ? v.some((x) => typeof x === "string" && x.trim() !== "") : str(v).trim() !== "");

export function ItemListField({
  label,
  hint,
  value,
  itemLabel,
  itemLabelAr,
  titleKey,
  fields,
  max,
  onChange,
  arrange = false,
  listKey,
}: {
  label: string;
  hint?: string;
  value: unknown;
  itemLabel: string;
  itemLabelAr: string;
  /** The sub-field whose text names an entry in its folded header. */
  titleKey: string;
  fields: ItemSubField[];
  max: number;
  onChange: (next: Item[]) => void;
  /**
   * Each card also has a grip to drag it to another place, and a copy button:
   * an imported template's band (ElementFields). Off, the list is as it was.
   */
  arrange?: boolean;
  /** The prop the list is kept in ("slides"): when the preview presses one of its entries, that card opens. */
  listKey?: string;
}) {
  const locale = useEditorLocale();
  const t = inspectorUi(locale);
  const uid = useId();
  const items = asItems(value);
  const noun = textIn({ en: itemLabel, ar: itemLabelAr }, locale);
  // An entry pressed in the preview (a slide, a card) opens here, and is brought into view.
  const pressed = useInspectorEnv().focusItem;
  const focus = pressed && listKey && pressed.list === listKey && pressed.index < items.length ? pressed : null;
  const [open, setOpen] = useState<number | null>(() => (focus ? focus.index : asItems(value).length === 1 ? 0 : null));
  const [seenFocus, setSeenFocus] = useState<number | null>(focus?.nonce ?? null);
  if (focus && focus.nonce !== seenFocus) {
    setSeenFocus(focus.nonce);
    setOpen(focus.index);
  }
  const listRef = useRef<HTMLUListElement>(null);
  const focusNonce = focus?.nonce;
  const focusIndex = focus?.index;
  useEffect(() => {
    if (focusNonce === undefined) return;
    listRef.current?.querySelector(`[data-item-index="${focusIndex}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [focusNonce, focusIndex]);

  const paired = pairByLanguage(fields, PAIRABLE);
  const pictureKey = fields.find((f) => f.kind === "image")?.key;

  // `undefined` takes a key out of the entry instead of storing an empty value.
  const patchMany = (i: number, changes: Record<string, unknown>) =>
    onChange(
      items.map((item, j) => {
        if (j !== i) return item;
        const next = { ...item };
        for (const [key, v] of Object.entries(changes)) {
          if (v === undefined) delete next[key];
          else next[key] = v;
        }
        return next;
      })
    );
  const patch = (i: number, key: string, v: unknown) => patchMany(i, { [key]: v });
  // Dragging a card by its grip: where it was picked up, and the card it is over.
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);
  const dropAt = (to: number) => {
    const from = dragFrom;
    setDragFrom(null);
    setDragOver(null);
    if (from === null || from === to) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
    // The open card stays the open card, wherever it went.
    if (open !== null) setOpen(open === from ? to : open > from && open <= to ? open - 1 : open < from && open >= to ? open + 1 : open);
  };
  const copyOf = (i: number) => {
    if (items.length >= max) return;
    onChange([...items.slice(0, i + 1), JSON.parse(JSON.stringify(items[i])) as Record<string, unknown>, ...items.slice(i + 1)]);
    setOpen(i + 1);
  };

  const move = (i: number, delta: -1 | 1) => {
    const j = i + delta;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
    // The open card travels with its entry.
    setOpen(j);
  };

  /** One sub-field of one entry. `slot` is given for one language of a two-language field. */
  function control(i: number, item: Item, field: ItemSubField, slot?: LanguageSlot): ReactNode {
    const id = `${uid}-${i}-${field.key}`;
    const name = slot?.label ?? (textIn({ en: field.label, ar: field.labelAr }, locale));
    const hidden = slot?.labelHidden ?? false;

    if (field.kind === "product") {
      return <ProductPickerField key={field.key} kind="product" by={field.by} label={name} value={str(item[field.key])} onChange={(v) => patch(i, field.key, v)} />;
    }
    if (field.kind === "image") {
      return <ImageField key={field.key} label={name} labelHidden={hidden} value={str(item[field.key])} onChange={(url) => patch(i, field.key, url)} />;
    }
    if (field.kind === "videoSource") {
      return <VideoSourceField key={field.key} label={name} value={str(item[field.key])} onChange={(_, url) => patch(i, field.key, url)} />;
    }
    if (field.kind === "video") {
      const size = item[field.sizeKey];
      return (
        <VideoField
          key={field.key}
          label={name}
          hint={textIn({ en: field.hint, ar: field.hintAr }, locale)}
          value={str(item[field.key])}
          bytes={typeof size === "number" && Number.isFinite(size) ? size : null}
          posterMissing={!filled(item[field.posterKey])}
          // The address and the size travel together: a new video never keeps the old one's size.
          onChange={(next) => patchMany(i, { [field.key]: next?.url, [field.sizeKey]: next?.bytes ?? undefined })}
        />
      );
    }
    if (field.kind === "number") {
      const stored = item[field.key];
      return (
        <NumberField
          key={field.key}
          label={name}
          hint={textIn({ en: field.hint, ar: field.hintAr }, locale)}
          min={field.min}
          max={field.max}
          step={field.step}
          startAt={field.startAt}
          placeholder={field.startAt === undefined ? undefined : String(field.startAt)}
          // Only a whole number inside the range is ever stored: the server refuses anything else.
          strict
          integer
          value={typeof stored === "number" && Number.isFinite(stored) ? stored : ""}
          onChange={(v) => patch(i, field.key, v === "" ? undefined : v)}
        />
      );
    }
    if (field.kind === "choice") {
      const stored = str(item[field.key]);
      const known = field.options.some((option) => option.value === stored);
      const options = field.options.map((option) => ({ value: option.value, label: textIn({ en: option.label, ar: option.labelAr }, locale) }));
      // "" is the choice that stores nothing; it is never written, the key is dropped instead.
      if (field.unset) options.unshift({ value: "", label: textIn({ en: field.unset.label, ar: field.unset.labelAr }, locale) });
      return (
        <ChoiceField
          key={field.key}
          label={name}
          hint={textIn({ en: field.hint, ar: field.hintAr }, locale)}
          value={known ? stored : field.unset ? "" : (field.fallback ?? field.options[0]?.value ?? "")}
          options={options}
          onChange={(v) => patch(i, field.key, v === "" ? undefined : v)}
        />
      );
    }
    if (field.kind === "select") {
      return (
        <div key={field.key} className="space-y-1.5">
          <Label htmlFor={id}>{name}</Label>
          {/* "—" is "not set": the key is dropped, never stored as "" (the server refuses "" where it checks the value against a list). */}
          <Select id={id} value={str(item[field.key])} onChange={(e) => patch(i, field.key, e.target.value === "" ? undefined : e.target.value)}>
            <option value="">—</option>
            {field.options.map((option) => (
              <option key={option.value} value={option.value}>
                {textIn({ en: option.label, ar: option.labelAr }, locale)}
              </option>
            ))}
          </Select>
        </div>
      );
    }
    const dir = slot?.dir ?? (field.ltr ? "ltr" : "auto");
    const typed = (v: string) => (field.plain ? plainText(v) : v);
    if (field.kind === "textarea" || field.kind === "lines") {
      return (
        <div key={field.key} className="space-y-1.5">
          <Label htmlFor={id} className={hidden ? "sr-only" : undefined}>
            {name}
          </Label>
          <Textarea
            id={id}
            rows={3}
            dir={dir}
            maxLength={field.maxLength}
            value={field.kind === "lines" ? lines(item[field.key]) : str(item[field.key])}
            onChange={(e) =>
              patch(
                i,
                field.key,
                // One line per entry; blank lines are kept while typing and dropped by the storefront.
                field.kind === "lines" ? typed(e.target.value).split("\n") : typed(e.target.value)
              )
            }
          />
        </div>
      );
    }
    if (isCollectionSlugKey(field.key, field.kind)) {
      return <CollectionSlugField key={field.key} label={name} value={str(item[field.key])} onChange={(slug) => patch(i, field.key, slug)} />;
    }
    const link = isLinkKey(field.key);
    return (
      <div key={field.key} className="space-y-1.5">
        <Label htmlFor={id} className={hidden ? "sr-only" : undefined}>
          {name}
        </Label>
        <Input id={id} dir={dir} maxLength={field.maxLength} value={str(item[field.key])} onChange={(e) => patch(i, field.key, typed(e.target.value))} />
        {link && <LinkTargetNote href={str(item[field.key])} onPick={(href) => patch(i, field.key, href)} />}
      </div>
    );
  }

  return (
    <div data-slot="inspector-items" className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Label>{label}</Label>
        {hint && <HelpMark>{hint}</HelpMark>}
      </div>
      {items.length === 0 ? (
        <p className="text-sm leading-5 text-ink-soft">{t.itemsEmpty}</p>
      ) : (
        <ul ref={listRef} className="space-y-2">
          {items.map((item, i) => {
            const isOpen = open === i;
            const title = str(item[titleKey]).trim() || `${noun} ${inspectorNumber(i + 1, locale)}`;
            // A template's own art is a host-relative path the storefront serves (storePictureSrc).
            const picture = pictureKey ? (storePictureSrc(str(item[pictureKey])) ?? "") : "";
            const bodyId = `${uid}-${i}`;
            return (
              <li
                key={i}
                data-slot="inspector-item"
                data-item-index={i}
                data-open={isOpen ? "" : undefined}
                className={cn(
                  "overflow-hidden rounded-[1rem] bg-paper-raised ring-1 ring-line",
                  arrange && "relative",
                  dragFrom === i && "opacity-50",
                  dragOver === i && dragFrom !== null && dragFrom !== i && "ring-2 ring-primary"
                )}
                onDragOver={(e) => {
                  if (dragFrom === null) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  if (dragOver !== i) setDragOver(i);
                }}
                onDrop={(e) => {
                  if (dragFrom === null) return;
                  e.preventDefault();
                  dropAt(i);
                }}
              >
                {arrange && items.length > 1 && (
                  <span
                    draggable
                    role="img"
                    aria-label={t.itemDrag(title)}
                    title={t.itemDrag(title)}
                    className="absolute start-1 top-3 z-10 grid h-6 w-5 cursor-grab place-items-center text-ink-soft hover:text-ink active:cursor-grabbing"
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(i));
                      setDragFrom(i);
                    }}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDragOver(null);
                    }}
                  >
                    <IconDragHandle className="size-4" aria-hidden />
                  </span>
                )}
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={bodyId}
                  onClick={() => setOpen(isOpen ? null : i)}
                  className={cn(
                    "flex min-h-12 w-full cursor-pointer items-center gap-2.5 px-3 py-1.5 text-start focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                    // Room for the grip.
                    arrange && items.length > 1 && "ps-7"
                  )}
                >
                  {picture && (
                    <img
                      src={picture}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-8 shrink-0 rounded-[0.5rem] bg-paper-sunken object-cover"
                      onError={(e) => {
                        e.currentTarget.style.visibility = "hidden";
                      }}
                    />
                  )}
                  <span className="min-w-0 flex-1 break-words text-sm font-medium text-ink" dir="auto">
                    {title}
                  </span>
                  <IconCaretDown
                    className={cn(
                      "size-4 shrink-0 text-ink-soft transition-transform duration-[var(--dur-fade)] ease-[var(--ease-out)] motion-reduce:transition-none",
                      !isOpen && "-rotate-90 rtl:rotate-90"
                    )}
                    aria-hidden
                  />
                </button>
                {isOpen && (
                  <div id={bodyId} className="zimos-inspector-reveal space-y-3 border-t border-line p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button type="button" size="sm" variant="outline" aria-label={t.itemMoveUp(title)} disabled={i === 0} onClick={() => move(i, -1)}>
                        <IconArrowUp className="size-4" aria-hidden />
                        {t.itemUp}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-label={t.itemMoveDown(title)}
                        disabled={i === items.length - 1}
                        onClick={() => move(i, 1)}
                      >
                        <IconArrowDown className="size-4" aria-hidden />
                        {t.itemDown}
                      </Button>
                      {arrange && (
                        <Button type="button" size="sm" variant="outline" aria-label={t.itemCopyOf(title)} disabled={items.length >= max} onClick={() => copyOf(i)}>
                          <IconCopy className="size-4" aria-hidden />
                          {t.itemCopy}
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={t.itemRemove(title)}
                        className="ms-auto text-danger hover:bg-danger-soft hover:text-danger"
                        onClick={() => {
                          onChange(items.filter((_, j) => j !== i));
                          setOpen(null);
                        }}
                      >
                        <IconDelete className="size-4" aria-hidden />
                        {t.itemDelete}
                      </Button>
                    </div>
                    {paired.map(({ field, english }) =>
                      english ? (
                        <BilingualField
                          key={field.key}
                          label={textIn({ en: field.label, ar: field.labelAr }, locale)}
                          images={field.kind === "image"}
                          filled={{ ar: filled(item[field.key]), en: filled(item[english.key]) }}
                        >
                          {(language, slot) => control(i, item, language === "ar" ? field : english, slot)}
                        </BilingualField>
                      ) : (
                        control(i, item, field)
                      )
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="w-full"
        disabled={items.length >= max}
        onClick={() => {
          onChange([...items, {}]);
          setOpen(items.length);
        }}
      >
        <IconPlus className="size-4" aria-hidden />
        {t.itemAdd(noun)}
      </Button>
      {items.length >= max && <p className="text-sm leading-5 text-ink-soft">{t.itemsFull(inspectorNumber(max, locale))}</p>}
    </div>
  );
}
