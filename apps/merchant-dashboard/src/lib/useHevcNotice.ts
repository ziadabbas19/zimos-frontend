import { useCallback } from "react";
import { useToast } from "@/components/Toast";
import { useT, type Messages } from "@/i18n/LocaleContext";
import { isHevcVideo } from "./videoCodec";

const STRINGS = {
  en: {
    hevc: "The video is uploaded, but some phones and browsers can't play it: its format is HEVC. Save it as H.264 (MP4) and upload it again. On an iPhone: Settings, Camera, Formats, Most Compatible.",
  },
  ar: {
    hevc: "رُفع الفيديو، لكنه لن يعمل على بعض الهواتف والمتصفحات لأن صيغته HEVC. احفظه بصيغة H.264 (MP4) ثم ارفعه من جديد. على الآيفون: الإعدادات، الكاميرا، التنسيقات، الأكثر توافقًا.",
  },
} satisfies Messages;

/** Says so when a video just uploaded will not play for every shopper (videoCodec.ts). */
export function useHevcNotice(): (file: File) => Promise<void> {
  const t = useT(STRINGS);
  const toast = useToast();
  return useCallback(
    async (file) => {
      if (file.type === "video/mp4" && (await isHevcVideo(file))) toast.error(t.hevc);
    },
    [t, toast]
  );
}
