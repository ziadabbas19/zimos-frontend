import { lazy, Suspense } from "react";
import { cn } from "@store-builder/ui";

// The same file the corner's button opens: its written answers never hold the page back.
const HelpPanel = lazy(() => import("./HelpPanel").then((m) => ({ default: m.HelpPanel })));

const nothing = () => {};

/**
 * The assistant as a part of Home: the same conversation as the one behind his
 * button (HelpChat.tsx, which steps aside while this is on the page), opened on
 * the page with every topic's questions laid out.
 */
export function HelpHome({ className }: { className?: string }) {
  return (
    <div data-slot="help-home" className={cn("min-w-0", className)}>
      <Suspense fallback={<div className="min-h-[34rem]" />}>
        <HelpPanel open inline onClose={nothing} />
      </Suspense>
    </div>
  );
}
