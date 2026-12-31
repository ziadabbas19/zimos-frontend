import { vi } from "vitest";

// The French words, as the store layout loads them on the server (lib/i18nFrWords).
import "@/lib/i18nFrWords";

/**
 * The imported templates' and the builder's interactive parts are split into chunks with
 * next/dynamic (components/page-renderer/lazy.tsx). Next's own server render
 * draws them in full; react-dom/server's renderToStaticMarkup, which these
 * tests render with, cannot wait for a chunk and draws nothing in their place.
 * So the tests get the parts themselves — the markup a shopper's page has.
 */
vi.mock("@/components/page-renderer/lazy", async () => {
  const [slider, grid, bannerRow, quotes, countdown, newsletter, contact, stack, journey, reels, order, reviews, story, slideshow, form, video] = await Promise.all([
    import("@/components/page-renderer/xs/XsSlider"),
    import("@/components/page-renderer/xs/XsProductGrid"),
    import("@/components/page-renderer/xs/XsBannerRow"),
    import("@/components/page-renderer/xs/XsQuotes"),
    import("@/components/page-renderer/xs/XsCountdown"),
    import("@/components/page-renderer/xs/XsNewsletterForm"),
    import("@/components/page-renderer/xs/XsContactForm"),
    import("@/components/page-renderer/xs/XsStack"),
    import("@/components/page-renderer/xs/XsJourney"),
    import("@/components/page-renderer/xs/XsReels"),
    import("@/components/product/ProductLanding"),
    import("@/components/product/ProductReviews"),
    import("@/components/page-renderer/StoryGallery"),
    import("@/components/page-renderer/GallerySlideshow"),
    import("@/components/page-renderer/PageForm"),
    import("@/components/page-renderer/VideoSection"),
  ]);
  return {
    XsSlider: slider.XsSlider,
    XsProductGrid: grid.XsProductGrid,
    XsBannerRow: bannerRow.XsBannerRow,
    XsQuotes: quotes.XsQuotes,
    XsCountdown: countdown.XsCountdown,
    XsNewsletterForm: newsletter.XsNewsletterForm,
    XsContactForm: contact.XsContactForm,
    XsStack: stack.XsStack,
    XsJourney: journey.XsJourney,
    XsReels: reels.XsReels,
    ProductLanding: order.ProductLanding,
    ProductReviews: reviews.ProductReviews,
    StoryGalleryElement: story.StoryGalleryElement,
    GallerySlideshow: slideshow.GallerySlideshow,
    PageForm: form.PageForm,
    VideoSection: video.VideoSection,
  };
});

/** The same for the immersive part a template's band draws: the clothing rail (`xs_rail`). */
vi.mock("@/components/immersive/lazy", async (importOriginal) => {
  const [actual, rail] = await Promise.all([importOriginal<typeof import("@/components/immersive/lazy")>(), import("@/components/immersive/ClothingRail")]);
  return { ...actual, ClothingRail: rail.ClothingRail };
});
