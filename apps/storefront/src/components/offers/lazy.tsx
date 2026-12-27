"use client";

import dynamic from "next/dynamic";

/**
 * The offers a store switches on (GET /store/:id `offersOn`), each in its own
 * chunk: the layout draws the ones that are on, and a store without them
 * downloads none of their code.
 */
export const NewsletterSignup = dynamic(() => import("./Engagement").then((m) => m.NewsletterSignup));
export const SocialProofPopup = dynamic(() => import("./Engagement").then((m) => m.SocialProofPopup));
export const CrossSellStrip = dynamic(() => import("./StoreOffers").then((m) => m.CrossSellStrip));
export const ExitDownsell = dynamic(() => import("./StoreOffers").then((m) => m.ExitDownsell));
