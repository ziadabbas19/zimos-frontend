"use client";

import { useEffect } from "react";
import { btnPrimary, container } from "@/components/ui";
import { useCopy } from "@/lib/StoreContext";

const TEXT = {
  en: { title: "This page didn't load", body: "The connection to the store was interrupted. Try again in a moment.", retry: "Try again" },
  ar: { title: "تعذّر تحميل هذه الصفحة", body: "انقطع الاتصال بالمتجر. حاول مرة أخرى بعد لحظات.", retry: "حاول مرة أخرى" },
  fr: { title: "Cette page ne s'est pas chargée", body: "La connexion à la boutique a été interrompue. Réessayez dans un instant.", retry: "Réessayer" },
};

/**
 * A store page that failed on the way: the API answered an error, or nothing.
 * The store's header and footer stay around it. When the store itself could not
 * be read there is nothing around it, and app/global-error.tsx is shown.
 */
export default function StoreError({ error, retry }: { error: unknown; retry: () => void }) {
  const text = useCopy(TEXT);
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className={`${container} flex flex-1 flex-col items-center justify-center py-24 text-center`}>
      <div role="alert">
        <h1 className="font-display text-2xl font-medium text-ink">{text.title}</h1>
        <p className="mt-2 max-w-md text-sm text-ink-soft">{text.body}</p>
      </div>
      <button type="button" onClick={() => retry()} className={`${btnPrimary} mt-8`}>
        {text.retry}
      </button>
    </main>
  );
}
