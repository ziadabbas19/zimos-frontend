"use client";

import { useEffect } from "react";

/**
 * Shown when the store itself could not be read, so there is no layout, no
 * name, no language and no stylesheet to lean on: both languages, and its own
 * few styles.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="ar" dir="rtl" style={{ colorScheme: "light" }}>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          padding: 24,
          boxSizing: "border-box",
          textAlign: "center",
          fontFamily: 'system-ui, "Segoe UI", Tahoma, sans-serif',
          color: "#1a1a1a",
          background: "#ffffff",
        }}
      >
        <title>تعذّر فتح المتجر</title>
        <div role="alert">
          <h1 style={{ margin: 0, fontSize: 24 }}>تعذّر فتح المتجر</h1>
          <p style={{ margin: "8px 0 0" }}>انقطع الاتصال. حاول مرة أخرى بعد لحظات.</p>
          <p lang="en" dir="ltr" style={{ margin: "16px 0 0", fontSize: 14, color: "#595959" }}>
            The store didn&apos;t open. The connection was interrupted; try again in a moment.
          </p>
        </div>
        <button
          type="button"
          onClick={() => retry()}
          style={{ marginTop: 28, minHeight: 44, padding: "0 20px", border: 0, borderRadius: 12, font: "inherit", fontWeight: 600, color: "#ffffff", background: "#1a1a1a", cursor: "pointer" }}
        >
          حاول مرة أخرى · <span lang="en">Try again</span>
        </button>
      </body>
    </html>
  );
}
