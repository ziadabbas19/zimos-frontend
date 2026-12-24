import { lazy, Suspense, useSyncExternalStore } from "react";
import { getGoLiveState, subscribeGoLive } from "@/lib/goLive";
import { getEmailConfirmState, subscribeEmailConfirm } from "@/lib/emailConfirm";

// Both dialogs, with the plan picker and the code panel they show, in files of
// their own: most visits never open them, so the first page doesn't wait for
// them. The open state lives in lib/goLive and lib/emailConfirm, which stay in
// the first file, so a refusal still opens its dialog; the dialog's file is
// fetched then, once.
const GoLiveDialog = lazy(() => import("@/components/GoLiveDialog").then((m) => ({ default: m.GoLiveDialog })));
const ConfirmEmailDialog = lazy(() => import("@/components/ConfirmEmailDialog").then((m) => ({ default: m.ConfirmEmailDialog })));

/** A draft store's subscribe dialog, opened from anywhere (lib/goLive). */
export function GoLiveDialogHost() {
  const { open } = useSyncExternalStore(subscribeGoLive, getGoLiveState);
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <GoLiveDialog />
    </Suspense>
  );
}

/** The email-confirmation code, above the subscribe dialog when both are open (lib/emailConfirm). */
export function ConfirmEmailDialogHost() {
  const { open } = useSyncExternalStore(subscribeEmailConfirm, getEmailConfirmState);
  if (!open) return null;
  return (
    <Suspense fallback={null}>
      <ConfirmEmailDialog />
    </Suspense>
  );
}
