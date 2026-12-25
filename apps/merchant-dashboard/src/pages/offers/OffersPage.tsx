import {
  IconBellRinging,
  IconChecklist,
  IconCourier,
  IconDoor,
  IconEmail,
  IconLayers,
  IconLink,
  IconPackage,
  IconRss,
  IconShuffle,
  IconSparkle,
  IconTrophy,
} from "@/components/icons";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { CART_REWARDS_ENABLED, PRODUCT_COMBOS_ENABLED } from "@/lib/features";
import { useInstalledApps } from "@/lib/installedApps";
import { usePlanFeatures } from "@/lib/usePlanFeatures";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { OffersHub } from "./hub/OffersHub";
import { OfferTools, type OfferToolGroup } from "./hub/OfferTools";
import { useOfferNumbers } from "./hub/useOfferNumbers";

// Other screens keep importing the card from here.
export { OfferToolCard, type OfferTool } from "./hub/OfferToolCard";

/**
 * The offers tab of «العروض والخصومات»: every tool that raises
 * the value of an order or brings a customer, grouped by what it is for. Each
 * card opens the tool's own screen; its numbers for the last 30 days and how
 * many of its rules are running come from one summary call, and the cards work
 * without them while it loads or if it fails.
 */

const STRINGS = {
  en: {
    groupValue: "Raise the order's value",
    groupUrgency: "Give a reason to buy now",
    groupReach: "Bring customers",
    bundles: "Bundles",
    bundlesHint: "Buy more, pay less per piece: one bundle for many products.",
    combos: "Combos",
    combosHint: "Different products sold together at one price.",
    cartRewards: "Cart rewards",
    cartRewardsHint: "A progress bar in the cart: spend more to unlock a discount or free shipping.",
    bumps: "Order bumps",
    bumpsHint: "A tick box on the order form: add this to your order.",
    crossSell: "Cross-sell",
    crossSellHint: "Suggest products that go with what is in the cart.",
    upsells: "Post-purchase upsell",
    upsellsHint: "One more offer on the thank-you page, added with one tap.",
    exit: "Exit popup",
    exitHint: "A last offer with a coupon for a visitor who is leaving.",
    rules: "Minimum order and free shipping",
    rulesHint: "A floor under small orders, and a bar that shows what is left for free shipping.",
    social: "Sales notifications",
    socialHint: "“Ahmed from Mansoura bought this”, from real orders only.",
    newsletter: "Newsletter sign-up",
    newsletterHint: "Collect mobile numbers from visitors who want to hear from you.",
    referrals: "Referral links",
    referralsHint: "A link per marketer, and the orders each one brought.",
    feed: "Product feed",
    feedHint: "A catalog link for Meta, Google, TikTok and Snapchat.",
  },
  ar: {
    groupValue: "زيادة قيمة الطلب",
    groupUrgency: "تحفيز الشراء",
    groupReach: "جذب العملاء",
    bundles: "الباقات",
    bundlesHint: "اشترِ أكثر وادفع أقل للقطعة: باقة واحدة لمنتجات كثيرة.",
    combos: "باقات المنتجات",
    combosHint: "منتجات مختلفة تُباع معًا بسعر واحد.",
    cartRewards: "مكافآت السلة",
    cartRewardsHint: "شريط تقدّم في السلة: كلما زادت المشتريات فُتح خصم أو شحن مجاني.",
    bumps: "إضافات الطلب",
    bumpsHint: "مربع اختيار في نموذج الطلب: أضف هذا إلى طلبك.",
    crossSell: "منتجات مقترحة",
    crossSellHint: "اقترح منتجات تناسب ما في السلة.",
    upsells: "عرض بعد الشراء",
    upsellsHint: "عرض إضافي في صفحة الشكر، يُضاف بضغطة واحدة.",
    exit: "نافذة الخروج",
    exitHint: "عرض أخير بكوبون لزائر يغادر.",
    rules: "الحد الأدنى للطلب والشحن المجاني",
    rulesHint: "حد أدنى للطلبات الصغيرة، وشريط يوضح المتبقي للشحن المجاني.",
    social: "إشعارات المبيعات",
    socialHint: "«أحمد من المنصورة اشترى هذا»، من طلبات حقيقية فقط.",
    newsletter: "الاشتراك في النشرة",
    newsletterHint: "اجمع أرقام الزوار الذين يريدون متابعتك.",
    referrals: "روابط الإحالة",
    referralsHint: "رابط لكل مسوّق، والطلبات التي جاءت منه.",
    feed: "ملف المنتجات",
    feedHint: "رابط كتالوج لـ Meta وGoogle وTikTok وSnapchat.",
  },
} satisfies Messages;

export function OffersPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const plan = usePlanFeatures();
  const apps = useInstalledApps();
  // Each tool's numbers; the cards work without them while they load or if they fail.
  const numbers = useOfferNumbers(workspaceId);

  const all: OfferToolGroup[] = [
    {
      id: "value",
      title: t.groupValue,
      tone: "green",
      tools: [
        {
          to: "/offers/bundles",
          icon: <IconLayers />,
          title: t.bundles,
          hint: t.bundlesHint,
          state: numbers.running["/offers/bundles"],
          stat: numbers.stats["/offers/bundles"],
        },
        // Product combos (lib/features): no card while the switch is off, nor while the plan lacks them.
        ...(PRODUCT_COMBOS_ENABLED && !plan.gated("combos") ? [{ to: "/offers/combos", icon: <IconPackage />, title: t.combos, hint: t.combosHint }] : []),
        // Cart rewards (lib/features): no card while the switch is off, nor while the plan lacks them.
        ...(CART_REWARDS_ENABLED && !plan.gated("cart_rewards") ? [{ to: "/offers/cart-rewards", icon: <IconTrophy />, title: t.cartRewards, hint: t.cartRewardsHint }] : []),
        {
          to: "/offers/order-bumps",
          icon: <IconChecklist />,
          title: t.bumps,
          hint: t.bumpsHint,
          state: numbers.running["/offers/order-bumps"],
          stat: numbers.stats["/offers/order-bumps"],
        },
        {
          to: "/offers/upsells",
          icon: <IconSparkle />,
          title: t.upsells,
          hint: t.upsellsHint,
          state: numbers.running["/offers/upsells"],
          stat: numbers.stats["/offers/upsells"],
        },
        { to: "/offers/cross-sell", icon: <IconShuffle />, title: t.crossSell, hint: t.crossSellHint, state: numbers.running["/offers/cross-sell"] },
        { to: "/offers/order-rules", icon: <IconCourier />, title: t.rules, hint: t.rulesHint },
      ],
    },
    {
      id: "urgency",
      title: t.groupUrgency,
      tone: "amber",
      tools: [
        { to: "/offers/exit-popup", icon: <IconDoor />, title: t.exit, hint: t.exitHint },
        { to: "/offers/social-proof", icon: <IconBellRinging />, title: t.social, hint: t.socialHint },
      ],
    },
    {
      id: "reach",
      title: t.groupReach,
      tone: "cyan",
      tools: [
        {
          to: "/offers/newsletter",
          icon: <IconEmail />,
          title: t.newsletter,
          hint: t.newsletterHint,
          stat: numbers.stats["/offers/newsletter"],
        },
        { to: "/offers/referrals", icon: <IconLink />, title: t.referrals, hint: t.referralsHint },
        { to: "/offers/feed", icon: <IconRss />, title: t.feed, hint: t.feedHint },
      ],
    },
  ];

  // A tool the store removed (pages/apps) has no card; it goes back in from the app library.
  const groups = all.map((group) => ({ ...group, tools: group.tools.filter((tool) => !apps.hides(tool.to)) }));

  // The period is named only when a card shows a number it applies to.
  const hasStats = groups.some((group) => group.tools.some((tool) => tool.stat));

  return (
    <OffersHub tab="offers">
      <OfferTools groups={groups} note={hasStats ? numbers.note : undefined} />
    </OffersHub>
  );
}
