import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Alert, Button } from "@store-builder/ui";
import { FontPicker, loadSampleFont, sampleStack } from "@store-builder/ui/font-picker";
import { FONT_ROLES, readStoreFonts, storeFontsValue, storeLevel, type ResolvedFontPair, type StoreFonts } from "@store-builder/ui/fonts";
import { ApiError } from "@store-builder/api-client";
import { AccordionSection } from "@/components/Accordion";
import { IconHeading, IconPackage, IconPanelBottom, IconPanelTop } from "@/components/icons";
import { HelpMark } from "@/components/HelpMark";
import { useFontCatalog } from "@/lib/fontCatalog";
import { useSaveThemeSettings } from "@/lib/themeSettingsSave";
import { useErrorMessage } from "@/lib/errorMessages";
import { useReportDirty } from "@/lib/useUnsavedGuard";
import { useWorkspace } from "@/context/WorkspaceContext";
import { inLanguage, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { FontPairField } from "@/components/fonts/FontPairField";

/**
 * Store settings → Fonts: the store's Arabic and English faces, and, folded
 * under them, the faces of its headings, its header, its footer and its products for the few
 * stores that want one part different, each from the store font catalog
 * (GET /fonts). Saved to `themeSettings.fonts` (@store-builder/ui/fonts);
 * "store default" everywhere means the store keeps the look it had.
 *
 * Under each picker is its own sample, drawn in the picked faces the way the
 * store draws them, and only the samples: the dashboard's own type never
 * changes. Sections, elements and single products can have their own fonts
 * too (the website editor and the product page).
 */

const EDITOR_ROLES: ReadonlySet<string> = new Set(["owner", "workspace_manager", "editor"]);

/** What the two fonts are shown on: each line is in its font's own language, whatever the page's. */
const SAMPLE = {
  arabicHeading: "تشكيلة جديدة",
  latinHeading: "New collection",
  arabicLine: "اطلب الآن والدفع عند الاستلام. شحن سريع لكل المحافظات خلال 2–4 أيام.",
  latinLine: "Order now and pay on delivery. Fast shipping to every city in 2–4 days.",
};

const STRINGS = {
  en: {
    title: "The whole store",
    description: "One font for Arabic text and one for English. A mixed line uses each for its own words.",
    primaryAr: "Arabic font",
    primaryEn: "English font",
    hint: "Store default keeps your theme's own fonts.",
    hintTemplate: "Store default keeps your template's own fonts.",
    sampleOfAr: "Arabic sample",
    sampleOfEn: "English sample",
    parts: "A different font for one part",
    partsHint: "Optional. Most stores read better with the same fonts everywhere.",
    asStore: "Same as the whole store",
    headings: "Headings",
    headingsHint: "The headings of every section and page. The rest of the words keep the fonts above.",
    header: "Header",
    headerHint: "The store name, the menu and the announcement bar.",
    footer: "Footer",
    footerHint: "Everything in the footer.",
    products: "Products",
    productsHint: "Product pages and product cards. A product can also have its own font, on its page settings.",
    readOnly: "Only the store owner, a workspace manager or an editor can change the store fonts.",
    save: "Save fonts",
    saving: "Saving…",
    reset: "Discard changes",
    saved: "Store fonts saved.",
  },
  ar: {
    title: "المتجر كله",
    description: "خط للنص العربي وخط للنص الإنجليزي. السطر المختلط يستخدم كل خط لكلماته.",
    primaryAr: "الخط العربي",
    primaryEn: "الخط الإنجليزي",
    hint: "الخط الافتراضي يُبقي خطوط الثيم كما هي.",
    hintTemplate: "الخط الافتراضي يُبقي خطوط القالب كما هي.",
    sampleOfAr: "نموذج عربي",
    sampleOfEn: "نموذج إنجليزي",
    parts: "خط مختلف لجزء معيّن",
    partsHint: "اختياري. معظم المتاجر تُقرأ أسهل بنفس الخطوط في كل مكان.",
    asStore: "مثل المتجر كله",
    headings: "العناوين",
    headingsHint: "عناوين كل الأقسام والصفحات. ويبقى باقي الكلام بالخطوط المحددة بالأعلى.",
    header: "رأس الصفحة",
    headerHint: "اسم المتجر والقائمة وشريط الإعلان.",
    footer: "تذييل الصفحة",
    footerHint: "كل ما في تذييل الصفحة.",
    products: "المنتجات",
    productsHint: "صفحات المنتجات وبطاقاتها. ويمكن لكل منتج أن يكون له خط خاص من إعدادات صفحته.",
    readOnly: "يمكن لمالك المتجر أو مدير مساحة العمل أو المحرر فقط تغيير خطوط المتجر.",
    save: "حفظ الخطوط",
    saving: "جارٍ الحفظ…",
    reset: "تجاهل التغييرات",
    saved: "تم حفظ خطوط المتجر.",
  },
} satisfies Messages;

/** The parts of the store that can wear fonts of their own. */
const PARTS = [
  { key: "headings", icon: IconHeading, tone: "blue" },
  { key: "header", icon: IconPanelTop, tone: "blue" },
  { key: "footer", icon: IconPanelBottom, tone: "blue" },
  { key: "products", icon: IconPackage, tone: "blue" },
] as const;
type Part = (typeof PARTS)[number]["key"];

const same = (a: StoreFonts, b: StoreFonts) => JSON.stringify(storeFontsValue(a)) === JSON.stringify(storeFontsValue(b));

export function FontsSection() {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const { currentWorkspace } = useWorkspace();
  const saveThemeSettings = useSaveThemeSettings();
  const fonts = useFontCatalog();
  const byId = useMemo(() => new Map((fonts ?? []).map((f) => [f.id, f])), [fonts]);

  const stored = useMemo(() => readStoreFonts(currentWorkspace?.themeSettings), [currentWorkspace?.themeSettings]);
  const [saved, setSaved] = useState(stored);
  const [draft, setDraft] = useState(stored);
  const [forbidden, setForbidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editable = EDITOR_ROLES.has(currentWorkspace?.role ?? "") && !forbidden;
  const dirty = !same(draft, saved);
  useReportDirty(editable && dirty);
  const wearsTemplate = typeof currentWorkspace?.themeSettings?.xsLook === "string";

  // The sample's faces: only the picked ones, each for its own letters.
  useEffect(() => {
    for (const [role, id] of [
      ["ar", draft.primary.ar],
      ["en", draft.primary.en],
    ] as const) {
      const font = id ? byId.get(id) : undefined;
      if (font) void loadSampleFont(font, role);
    }
  }, [draft.primary.ar, draft.primary.en, byId]);

  const setPair = (key: Part, pair: ResolvedFontPair | null) => setDraft((d) => ({ ...d, [key]: pair ?? { ar: null, en: null } }));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      // On the server's copy, never this tab's: the same blob holds the site editor's header, footer and colours.
      const workspace = await saveThemeSettings((current) => {
        const themeSettings = { ...current };
        const value = storeFontsValue(draft);
        if (value) themeSettings.fonts = value;
        else delete themeSettings.fonts;
        return { themeSettings };
      });
      const next = readStoreFonts(workspace?.themeSettings);
      setSaved(next);
      setDraft(next);
      toast.success(t.saved);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
        setDraft(saved);
      } else {
        setError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  const stack = sampleStack(draft.primary);
  const above = [storeLevel(draft)];
  const locked = !editable || saving;

  /** The closed row of a part: the fonts it has of its own, or that it follows the store. */
  function partSummary(key: Part): ReactNode {
    const own = [draft[key].ar, draft[key].en].filter((id): id is string => id !== null).map((id) => byId.get(id)?.family ?? id);
    return own.length > 0 ? <bdi>{[...new Set(own)].join(" · ")}</bdi> : t.asStore;
  }

  return (
    <div id="store-fonts" className="scroll-mt-24 space-y-5" data-slot="store-fonts">
      {!editable && <Alert>{t.readOnly}</Alert>}

      <section className="rounded-[var(--radius-card)] border border-line p-5">
        <div className="flex items-center gap-1.5">
          <h2 className="font-display text-base font-semibold text-ink">{t.title}</h2>
          <HelpMark>{t.description}</HelpMark>
        </div>
        <p className="mt-1 text-sm text-ink-soft">{wearsTemplate ? t.hintTemplate : t.hint}</p>

        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          {FONT_ROLES.map((role) => {
            const arabic = role === "ar";
            return (
              <div key={role} className="flex min-w-0 flex-col gap-3">
                <FontPicker
                  translate={inLanguage}
                  fonts={fonts}
                  role={role}
                  value={draft.primary[role]}
                  onChange={(id) => setDraft((d) => ({ ...d, primary: { ...d.primary, [role]: id } }))}
                  locale={locale}
                  label={arabic ? t.primaryAr : t.primaryEn}
                  disabled={locked}
                />
                <figure
                  className="flex-1 rounded-[0.75rem] bg-paper-sunken p-4"
                  aria-label={arabic ? t.sampleOfAr : t.sampleOfEn}
                  dir={arabic ? "rtl" : "ltr"}
                  lang={role}
                  style={{ fontFamily: stack }}
                  data-slot="font-sample"
                >
                  <p className="text-xl font-bold text-ink">{arabic ? SAMPLE.arabicHeading : SAMPLE.latinHeading}</p>
                  <p className="mt-1 text-base leading-7 text-ink">{arabic ? SAMPLE.arabicLine : SAMPLE.latinLine}</p>
                </figure>
              </div>
            );
          })}
        </div>
      </section>

      <div>
        <h2 className="font-display text-base font-semibold text-ink">{t.parts}</h2>
        <p className="mt-1 text-sm text-ink-soft">{t.partsHint}</p>
        <div className="mt-3 flex flex-col gap-2">
          {PARTS.map(({ key, icon, tone }) => (
            <AccordionSection key={key} title={t[key]} summary={partSummary(key)} icon={icon} tone={tone}>
              <FontPairField
                value={draft[key]}
                onChange={(pair) => setPair(key, pair)}
                locale={locale}
                hint={t[`${key}Hint`]}
                level={key}
                inherits={above}
                template={wearsTemplate}
                sideBySide
                disabled={locked}
              />
            </AccordionSection>
          ))}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {editable && (
        <div className="flex flex-wrap justify-end gap-2">
          {dirty && (
            <Button variant="outline" className="min-h-11" disabled={saving} onClick={() => setDraft(saved)}>
              {t.reset}
            </Button>
          )}
          <Button className="min-h-11" disabled={saving || !dirty} onClick={() => void save()}>
            {saving ? t.saving : t.save}
          </Button>
        </div>
      )}
    </div>
  );
}
