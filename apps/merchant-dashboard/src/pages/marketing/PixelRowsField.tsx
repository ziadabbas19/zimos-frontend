import { Button } from "@store-builder/ui";
import type { TrackingPixelPlatform } from "@store-builder/api-client";
import { IconClose, IconPlus } from "@/components/icons";
import { TextField } from "@/components/Field";
import { IconButton } from "@/components/IconButton";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { useAdPlatformIdField } from "./AdPlatformPixelFields";
import { PLATFORM_META } from "./pixelPlatforms";
import { MAX_ROWS, isAdsId, newRow, readPixelList, rowProblem, takesServerEvents, type PixelRow } from "./pixelRows";

const STRINGS = {
  en: {
    name: "Name",
    nameHint: "Only you see this. Name it after its ad account to tell your pixels apart.",
    nameExample: "e.g. Main ad account",
    pixelId: "Pixel / tag ID",
    idExample: "e.g. {id}",
    pixel: "Pixel {n}",
    invalid: "That doesn't look like a valid ID for this platform.",
    repeated: "This pixel is already added.",
    required: "Paste the pixel ID first.",
    adsLabel: "Ads conversion label",
    adsLabelHint: "For a Google Ads ID (AW-…): the label of the purchase conversion.",
    token: "Its access token",
    tokenHint: "Leave empty to use the first pixel's token.",
    add: "Add another pixel",
    remove: "Remove pixel {n}",
    pasteNote: "Have a list? Paste it in the ID box and each line becomes a pixel.",
  },
  ar: {
    name: "الاسم",
    nameHint: "يظهر لك فقط. سمّه باسم حسابه الإعلاني لتميّز بين البيكسلات.",
    nameExample: "مثال: الحساب الإعلاني الرئيسي",
    pixelId: "معرّف البيكسل / الكود",
    idExample: "مثال: {id}",
    pixel: "بيكسل {n}",
    invalid: "هذا المعرّف لا يبدو صحيحًا لهذه المنصة.",
    repeated: "هذا البيكسل مضاف بالفعل.",
    required: "الصق معرّف البيكسل أولًا.",
    adsLabel: "وسم التحويل للإعلانات (Conversion label)",
    adsLabelHint: "لمعرّف Google Ads (AW-…): وسم (label) تحويل الشراء.",
    token: "رمز الوصول الخاص به",
    tokenHint: "اتركه فارغًا لاستخدام رمز البيكسل الأول.",
    add: "إضافة بيكسل آخر",
    remove: "إزالة بيكسل {n}",
    pasteNote: "لديك قائمة؟ الصقها في خانة المعرّف، ويصبح كل سطر بيكسلًا.",
  },
} satisfies Messages;

/** The pixels of the form, each with its name and ID. A new one may be several (one per ad account); a saved one is alone. */
export function PixelRowsField({
  platform,
  rows,
  onChange,
  max,
  taken,
  tried,
  tokens,
  errors,
}: {
  platform: TrackingPixelPlatform;
  rows: PixelRow[];
  onChange: (rows: PixelRow[]) => void;
  /** How many this form may hold: one for a saved pixel. */
  max: number;
  /** The IDs the store already has on this platform. */
  taken: ReadonlySet<string>;
  /** Save was pressed: an empty ID is said. */
  tried: boolean;
  /** The Conversions API is on: each pixel after the first may have its own token. */
  tokens: boolean;
  /** The server's refusals: the first pixel's by field, the others' by "pixels.1.pixelId". */
  errors: Record<string, string>;
}) {
  const t = useT(STRINGS);
  const idField = useAdPlatformIdField(platform);
  const several = rows.length > 1;
  const limit = Math.min(max, MAX_ROWS);
  const edit = (index: number, values: Partial<PixelRow>) => onChange(rows.map((row, i) => (i === index ? { ...row, ...values } : row)));

  function paste(index: number, text: string): boolean {
    if (limit === 1) return false;
    const list = readPixelList(platform, text);
    if (list.length === 0) return false;
    const [first, ...rest] = list;
    const filled = { ...rows[index], pixelId: first.pixelId, label: first.label || rows[index].label };
    onChange([...rows.slice(0, index), filled, ...rest.map((item) => newRow(item)), ...rows.slice(index + 1)].slice(0, limit));
    return true;
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {rows.map((row, index) => {
          const n = index + 1;
          const error = (field: string) => errors[index === 0 ? field : `pixels.${index}.${field}`];
          const problem = rowProblem(platform, rows, index, taken);
          return (
            <li key={row.key} role={several ? "group" : undefined} aria-label={several ? fmt(t.pixel, { n }) : undefined} className={several ? "rounded-xl border border-line p-3" : undefined}>
              {several && (
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">{fmt(t.pixel, { n })}</span>
                  <IconButton icon={IconClose} label={fmt(t.remove, { n })} variant="ghost" className="-my-1.5" onClick={() => onChange(rows.filter((_, i) => i !== index))} />
                </div>
              )}
              <div className="grid gap-3 sm:grid-cols-2">
                <TextField
                  label={t.name}
                  value={row.label}
                  maxLength={120}
                  placeholder={t.nameExample}
                  hint={index === 0 ? t.nameHint : undefined}
                  onChange={(e) => edit(index, { label: e.target.value })}
                />
                <TextField
                  label={t.pixelId}
                  dir="ltr"
                  required
                  autoComplete="off"
                  value={row.pixelId}
                  placeholder={fmt(t.idExample, { id: PLATFORM_META[platform].example })}
                  hint={index === 0 ? idField?.hint : undefined}
                  onChange={(e) => edit(index, { pixelId: e.target.value })}
                  onPaste={(e) => {
                    if (paste(index, e.clipboardData.getData("text"))) e.preventDefault();
                  }}
                  error={problem ? t[problem] : tried && row.pixelId.trim() === "" ? t.required : error("pixelId")}
                />
                {isAdsId(platform, row.pixelId) && (
                  <TextField
                    label={t.adsLabel}
                    dir="ltr"
                    autoComplete="off"
                    value={row.adsConversionLabel}
                    hint={t.adsLabelHint}
                    onChange={(e) => edit(index, { adsConversionLabel: e.target.value })}
                    error={error("adsConversionLabel")}
                  />
                )}
                {tokens && index > 0 && takesServerEvents(platform, row.pixelId) && (
                  <TextField
                    label={t.token}
                    dir="ltr"
                    type="password"
                    autoComplete="off"
                    value={row.capiToken}
                    placeholder={t.tokenHint}
                    className="sm:col-span-2"
                    onChange={(e) => edit(index, { capiToken: e.target.value })}
                    error={error("capiToken")}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {limit > 1 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <Button type="button" size="sm" variant="outline" disabled={rows.length >= limit} onClick={() => onChange([...rows, newRow()])}>
            <IconPlus className="size-4" aria-hidden />
            {t.add}
          </Button>
          <p className="min-w-0 flex-1 basis-56 text-xs text-ink-soft">{t.pasteNote}</p>
        </div>
      )}
    </div>
  );
}
