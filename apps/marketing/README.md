# marketing

The public marketing site for Zimos, served at the domain root (`zimos.co`).
Next.js (App Router), Tailwind v4, no auth. The plans and the company's details
come from the API; everything else is in this folder.

Separate from `apps/storefront` (the per-merchant shops): this app owns only
the top-level marketing pages and links out to `app.zimos.co` for register /
login. It never links to platform-admin — that tool is staff-only, reached by
direct URL.

## Internationalization

Two locales, routed by the first path segment:

- `ar` — Arabic, **default**, RTL (`<html dir="rtl">`)
- `en` — English, LTR

All routes live under `src/app/[locale]/…`. `src/proxy.ts` redirects
locale-less requests (`/`, `/pricing`, …) to Arabic, whatever language the
visitor's browser asks for; English is reached from the language switch.

## Copy

No component holds words of its own. Both languages are typed by the same
interface, so a line added in one has to be written in the other, and a title
or a button can change without touching a component.

| What | Where |
| --- | --- |
| The home page, section by section in the page's order | `src/content/home/{en,ar}.ts` (`types.ts` says what each line is for) |
| The features page | `src/content/features/{en,ar}.ts` |
| Shared words: menu, footer, plans, credits | `src/i18n/dictionaries/{en,ar}.ts` |
| The policies | `src/content/policies.json` |

`getHome`, `getFeatures` and `getDictionary` are for server components; a
client component gets its part as props (or the shared words from `useI18n()`).
What the copy may not say (courier and gateway names, a free trial, anything
the platform does not do) is held by `src/i18n/home-copy.test.tsx` and
`src/content/features/features.test.ts`.

Prices, limits and features of the plans are never written here: they are the
console's, read on every visit (`src/components/use-live-offer.ts`).

## Theming

Light/dark via a `.dark` class on `<html>`. The palette is defined as CSS
custom properties in `src/app/globals.css` that flip under `.dark`, exposed
to Tailwind through `@theme inline`. An inline script in the root layout
sets the class before first paint (no flash); the choice is persisted to
`localStorage` and defaults to the system `prefers-color-scheme`.

The same file holds the site's other tokens: type, space, corners, shadows and
motion. The dashboard and the stores have their own; nothing here reaches them.
`landing.css` is the kit every page shares (`lz-*`), `home.css` the home page
(`zm-*`), `plans.css` the plans (`zp-*`). `src/app/motion-css.test.ts` holds
their rules: contrast, no colour outside the tokens, no endless animation, and
nothing moving for a visitor who asked for less of it.

## Fonts

Alexandria, the dashboard's own typeface, for titles and text in both
languages: loaded with `next/font/google` in `src/app/fonts.ts`, sized and
spaced per language by the `lang-*` class the root layout puts on `<html>`.

## Pictures

- `public/product`: screens of the dashboard and of a sample store, in both
  languages, at a computer's and a phone's size, light and dark
  (`src/lib/product-shots.ts`). Their figures are a sample and add up
  (`src/lib/sample-store.ts`); change both together.
- `public/stores`: the templates (`src/lib/store-shots.ts`).
- `public/og`: the link previews. After a change to the home page's title or
  its two first screens: `node scripts/generate-og-images.mjs`.

## Scripts

```bash
npm run dev -w apps/marketing      # http://localhost:3000
npm run build -w apps/marketing
npm run start -w apps/marketing
```

From the repo root: `npm run dev:marketing` / `npm run build:marketing`.

## Tracking

- `NEXT_PUBLIC_SITE_ANALYTICS_ENABLED=true`: the site's own visit counting, shown in the platform console (`src/lib/site-analytics.ts`).
- `NEXT_PUBLIC_GTM_ID=GTM-XXXXXXX`: loads Google Tag Manager and puts every page view, section seen and click on its dataLayer (`src/lib/gtm.ts`, `src/components/gtm.tsx`). Unset, nothing loads. Like the visit counting, it stays off for a visitor whose browser sends Do Not Track or Global Privacy Control.

Both are read at build time: rebuild after changing them.
