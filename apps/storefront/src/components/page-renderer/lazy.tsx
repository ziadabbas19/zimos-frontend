"use client";

import dynamic from "next/dynamic";

/**
 * The imported templates' (xs) interactive parts — their sliders, product
 * grid, quotes, countdown and forms — each split into its own chunk, the way
 * the immersive ones are (components/immersive/lazy.tsx): a store page that
 * draws none of them downloads none of their code. They still render on the
 * server (next/dynamic's default), so nothing pops in after load.
 */
export const XsSlider = dynamic(() => import("./xs/XsSlider").then((m) => m.XsSlider));
// A slide's background video: only a slider that has one loads it.
export const HeroVideo = dynamic(() => import("./showcase/HeroVideo").then((m) => m.HeroVideo));
export const XsProductGrid = dynamic(() => import("./xs/XsProductGrid").then((m) => m.XsProductGrid));
export const XsBannerRow = dynamic(() => import("./xs/XsBannerRow").then((m) => m.XsBannerRow));
export const XsQuotes = dynamic(() => import("./xs/XsQuotes").then((m) => m.XsQuotes));
export const XsCountdown = dynamic(() => import("./xs/XsCountdown").then((m) => m.XsCountdown));
export const XsNewsletterForm = dynamic(() => import("./xs/XsNewsletterForm").then((m) => m.XsNewsletterForm));
export const XsContactForm = dynamic(() => import("./xs/XsContactForm").then((m) => m.XsContactForm));
export const XsStack = dynamic(() => import("./xs/XsStack").then((m) => m.XsStack));
// The frame of an HTML block (HtmlBlock.tsx): only a page that has one loads it.
export const HtmlBlockFrame = dynamic(() => import("./HtmlBlockFrame").then((m) => m.HtmlBlockFrame));
export const XsJourney = dynamic(() => import("./xs/XsJourney").then((m) => m.XsJourney));
export const VideoSection = dynamic(() => import("./VideoSection").then((m) => m.VideoSection));
export const XsReels = dynamic(() => import("./xs/XsReels").then((m) => m.XsReels));
// The order form, a product's reviews and the builder's own galleries and form: only a page that has the block loads it.
export const ProductLanding = dynamic(() => import("@/components/product/ProductLanding").then((m) => m.ProductLanding));
export const ProductReviews = dynamic(() => import("@/components/product/ProductReviews").then((m) => m.ProductReviews));
export const StoryGalleryElement = dynamic(() => import("./StoryGallery").then((m) => m.StoryGalleryElement));
export const GallerySlideshow = dynamic(() => import("./GallerySlideshow").then((m) => m.GallerySlideshow));
export const PageForm = dynamic(() => import("./PageForm").then((m) => m.PageForm));
