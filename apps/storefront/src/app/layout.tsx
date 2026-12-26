import type { Metadata } from "next";
import "./globals.css";
// The original look's Fraunces, Plus Jakarta Sans and Tajawal, self-hosted (baseFonts.ts).
import "./baseFonts";
import { CartProvider } from "@/lib/CartProvider";
import { ALWAYS_LIGHT_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "Zimos Store",
  description: "Storefront powered by Zimos",
};

/** Set the theme class before first paint — no flash of the wrong theme. */
const deviceThemeScript = `(function(){try{var e=document.documentElement,s=null;try{s=localStorage.getItem("theme")}catch(_){}var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}catch(_){}})();`;
/** With ALWAYS_LIGHT_ENABLED the device is not asked: every page opens light, and the browser draws its own parts light too. */
const themeScript = ALWAYS_LIGHT_ENABLED ? `(function(){try{document.documentElement.style.colorScheme="light"}catch(_){}})();` : deviceThemeScript;

/**
 * The root layout can't know which store (or which locale) a request is for, so
 * `lang`/`dir` here are only the neutral default. Store routes set the real
 * values on their own wrapper and sync them onto <html> (see DocumentLocale).
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
