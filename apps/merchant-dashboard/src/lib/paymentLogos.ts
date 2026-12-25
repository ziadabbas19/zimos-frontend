import instapay from "@/assets/payments/instapay.png";
import orange from "@/assets/payments/orange.png";
import vodafone from "@/assets/payments/vodafone.png";
import we from "@/assets/payments/we.png";

/** The marks of the ways to pay by hand (sources in assets/payments/CREDITS.md). */
export const INSTAPAY_LOGO = instapay;

/** The wallets a mobile-wallet transfer can be sent from, most used first. */
export const WALLET_LOGOS = [
  { src: vodafone, name: "Vodafone Cash" },
  { src: orange, name: "Orange Cash" },
  { src: we, name: "WE Pay" },
];
