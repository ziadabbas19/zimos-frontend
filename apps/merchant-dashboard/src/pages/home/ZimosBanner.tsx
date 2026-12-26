import { cn } from "@store-builder/ui";
import { IconClose } from "@/components/icons";
import { ViewLink } from "@/components/ViewLink";
import { useAuth } from "@/context/AuthContext";
import { useWorkspace } from "@/context/WorkspaceContext";
import { useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { findNavItem, isNavItemVisible } from "@/lib/navigation";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { SETUP_AT } from "@/lib/appPages";
import { useDeviceChoice } from "./homeMetrics";
import "./homeNumbers.css";

const STRINGS = {
  en: {
    hide: "Hide this banner",
    startTitle: "Every big store began with one order",
    startText: "Pick a design, add your product and publish today. Cash on delivery, confirmation and shipping are ready for you.",
    startDesign: "Pick your store's design",
    startNext: "Add a product",
    sellTitle: "Behind every order is someone who trusted you",
    sellText: "Give them a reason to come back: a new look for the season, or an offer on the product they loved.",
    sellDesign: "Refresh your store's look",
    sellNext: "Create an offer",
  },
  ar: {
    hide: "إخفاء هذا الشريط",
    startTitle: "كل متجر كبير بدأ بطلب واحد",
    startText: "اختر تصميمًا، وأضِف منتجك، وانشر متجرك اليوم. الدفع عند الاستلام والتأكيد والشحن جاهزة لك.",
    startDesign: "اختر تصميم متجرك",
    startNext: "أضِف منتجًا",
    sellTitle: "خلف كل طلب شخص وثق بك",
    sellText: "أعطِه سببًا ليعود: شكل جديد لمتجرك هذا الموسم، أو عرض على المنتج الذي أحبه.",
    sellDesign: "جدّد شكل متجرك",
    sellNext: "أنشئ عرضًا",
  },
} satisfies Messages;

/** Stores made from Zimos's own designs, in both languages (public/stores, the marketing site's pictures of them), by column. */
const WALL = [
  ["02", "18", "14"],
  ["10", "24", "05"],
  ["17", "01", "23"],
];

/**
 * Zimos's own word on Home, above the help assistant and in front of a wall of stores made with Zimos: to
 * begin, for a store with no order yet, and to bring its buyers back for one
 * that sells. A place this role may not open is left out, and a member who has
 * read it puts it away for good.
 */
export function ZimosBanner({ starting, className }: { starting: boolean; className?: string }) {
  const t = useT(STRINGS);
  const { locale } = useLocale();
  const { user } = useAuth();
  const { currentWorkspace } = useWorkspace();
  const [hidden, hide] = useDeviceChoice("homeBanner", user?.id, useWorkspaceId());
  const words = starting
    ? { title: t.startTitle, text: t.startText, design: t.startDesign, next: t.startNext, to: "/catalog" }
    : { title: t.sellTitle, text: t.sellText, design: t.sellDesign, next: t.sellNext, to: SETUP_AT.offers };
  const actions = [
    { to: "/website", label: words.design },
    { to: words.to, label: words.next },
  ].filter(({ to }) => {
    const item = findNavItem(to.split("?")[0]);
    return item && isNavItemVisible(item, currentWorkspace?.permissions);
  });
  if (hidden || actions.length === 0) return null;
  return (
    <section aria-labelledby="home-zimos" data-slot="zimos-banner" className={cn("zimos-banner relative grid overflow-hidden rounded-[1.5rem] text-ink md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]", className)}>
      <div className="relative z-10 flex flex-col items-start justify-center gap-4 p-8 md:min-h-88 max-sm:p-5">
        <h2 id="home-zimos" className="text-[1.75rem] leading-snug font-bold text-balance text-ink xl:text-[2.25rem] max-sm:pe-10 max-sm:text-2xl">
          {words.title}
        </h2>
        <p className="max-w-md text-base leading-7 text-ink-soft">{words.text}</p>
        <div className="mt-1 flex flex-wrap gap-2.5">
          {actions.map(({ to, label }, index) => (
            <ViewLink
              key={to}
              to={to}
              className={cn(
                "inline-flex h-11 items-center rounded-xl px-5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none",
                index === 0 ? "home-main" : "bg-paper-raised text-ink ring-1 ring-line ring-inset hover:bg-paper-sunken"
              )}
            >
              {label}
            </ViewLink>
          ))}
        </div>
      </div>
      {/* Decoration: the words beside it say what it is about. */}
      <div aria-hidden className="relative overflow-hidden max-md:h-60">
        <div className="store-wall absolute -inset-x-4 -inset-y-10 grid grid-cols-3 gap-3">
          {WALL.map((column) => (
            <div key={column[0]} className="store-column flex flex-col justify-center gap-3">
              {column.map((look) => (
                <img key={look} src={`/stores/look-${look}-${locale}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" className="aspect-[16/10] w-full rounded-xl object-cover object-top shadow-md" />
              ))}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        aria-label={t.hide}
        onClick={() => hide("hidden")}
        className="absolute end-3 top-3 z-20 grid size-9 cursor-pointer place-items-center rounded-full bg-paper-raised text-ink-soft shadow-sm ring-1 ring-line hover:text-ink focus-visible:outline-2 focus-visible:outline-primary pointer-coarse:size-11"
      >
        <IconClose className="size-4" aria-hidden />
      </button>
    </section>
  );
}
