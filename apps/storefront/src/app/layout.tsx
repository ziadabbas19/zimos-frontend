import type { Metadata } from "next";
import "./globals.css";
// The original look's Fraunces, Plus Jakarta Sans and Tajawal, self-hosted (baseFonts.ts).
import "./baseFonts";
import { CartProvider } from "@/lib/CartProvider";
import { documentLocale } from "@/lib/documentLocale";
import { ALWAYS_LIGHT_ENABLED } from "@/lib/features";

export const metadata: Metadata = {
  title: "Zimos Store",
  description: "Storefront powered by Zimos",
  // Named here and kept in public/, not as Next's icon files in app/: those are written into every page beside
  // whatever a store names, and a browser given a 48px .ico next to the merchant's picture took the .ico.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon.png", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
};

/** Set the theme class before first paint — no flash of the wrong theme. */
const deviceThemeScript = `(function(){try{var e=document.documentElement,s=null;try{s=localStorage.getItem("theme")}catch(_){}var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);e.classList.toggle("dark",d);e.style.colorScheme=d?"dark":"light"}catch(_){}})();`;
/** With ALWAYS_LIGHT_ENABLED the device is not asked: every page opens light, and the browser draws its own parts light too. */
const themeScript = ALWAYS_LIGHT_ENABLED ? `(function(){try{document.documentElement.style.colorScheme="light"}catch(_){}})();` : deviceThemeScript;

/**
 * `lang`/`dir` are the store's in the server's own HTML, for search engines and
 * screen readers: the proxy names the store the request is for (lib/documentLocale).
 * A page of no store keeps the neutral default. DocumentLocale keeps <html> in
 * step after that, when the shopper changes the language.
 */
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { lang, dir } = await documentLocale();
  return (
    <html lang={lang} dir={dir} suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
