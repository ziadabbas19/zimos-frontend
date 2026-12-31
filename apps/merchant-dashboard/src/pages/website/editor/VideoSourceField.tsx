import { useId, useRef, useState } from "react";
import { Button } from "@store-builder/ui";
import { videoLinkFollow } from "@store-builder/api-client";
import { isVideoShareLink, parseVideoSource, type VideoProblem, type VideoProvider } from "@store-builder/api-client/video-embed";
import { Field } from "@/components/Field";
import { IconCheck, IconUpload, IconWarning } from "@/components/icons";
import { MediaPicker } from "@/components/MediaPicker";
import { Textarea } from "@/components/Textarea";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useEditorLocale, type EditorLocale } from "./editorUi";
import { SwitchRow } from "./inspector/controls";

const HOSTS_EN = "YouTube, Vimeo, Facebook, Instagram, TikTok, Wistia, Loom, Google Drive or an MP4 link";
const HOSTS_AR = "يوتيوب أو فيميو أو فيسبوك أو إنستجرام أو تيك توك أو ويستيا أو لوم أو جوجل درايف أو رابط MP4";

const STRINGS = {
  en: {
    placeholder: "Paste a video link or embed code",
    hint: `Works with ${HOSTS_EN}.`,
    upload: "Upload an MP4",
    replace: "Upload another video",
    pickerTitle: "Choose a video",
    ready: (name: string) => `${name} is ready.`,
    following: "Opening the link…",
    followFailed: "We couldn't open this link. The video may be private or deleted. Open it yourself and copy its full address.",
    limits: "It must be public. Its player belongs to the site it is on, and it disappears from the store if it is deleted or made private there. Add a cover picture. An uploaded MP4 stays the fastest.",
    autoplay: "Play by itself, muted, on a loop",
    autoplayHint: "For uploaded videos and MP4 links.",
    problems: {
      empty: "",
      unsafe: "This code can't be used. Paste the video's link, or the embed code from the video site.",
      "unknown-host": `This site isn't supported. Use ${HOSTS_EN}.`,
      "short-link": "This is a short link. Open the video and copy its full address.",
      unreadable: "We couldn't find a video in this link. Check it and paste it again.",
    } satisfies Record<VideoProblem, string>,
    names: {
      youtube: "YouTube video",
      vimeo: "Vimeo video",
      facebook: "Facebook video",
      instagram: "Instagram video",
      tiktok: "TikTok video",
      wistia: "Wistia video",
      loom: "Loom video",
      drive: "Google Drive video",
      file: "Video file",
    } satisfies Record<VideoProvider, string>,
  },
  ar: {
    placeholder: "الصق رابط الفيديو أو كود التضمين",
    hint: `يعمل مع ${HOSTS_AR}.`,
    upload: "رفع ملف MP4",
    replace: "رفع فيديو آخر",
    pickerTitle: "اختيار فيديو",
    ready: (name: string) => `${name} جاهز.`,
    following: "جارٍ فتح الرابط…",
    followFailed: "لم نتمكن من فتح هذا الرابط. قد يكون الفيديو خاصا أو محذوفا. افتحه بنفسك وانسخ رابطه الكامل.",
    limits: "يجب أن يكون الفيديو عامًا. شكل المشغّل يتبع الموقع الموجود عليه، ويختفي من المتجر إذا حُذف هناك أو أصبح خاصًا. أضف صورة غلاف. ملف MP4 المرفوع يبقى الأسرع.",
    autoplay: "تشغيل تلقائي بدون صوت وبشكل متكرر",
    autoplayHint: "للفيديوهات المرفوعة وروابط MP4.",
    problems: {
      empty: "",
      unsafe: "لا يمكن استخدام هذا الكود. الصق رابط الفيديو أو كود التضمين من موقع الفيديو.",
      "unknown-host": `هذا الموقع غير مدعوم. استخدم ${HOSTS_AR}.`,
      "short-link": "هذا رابط مختصر. افتح الفيديو وانسخ رابطه الكامل.",
      unreadable: "لم نجد فيديو في هذا الرابط. راجعه والصقه مرة أخرى.",
    } satisfies Record<VideoProblem, string>,
    names: {
      youtube: "فيديو يوتيوب",
      vimeo: "فيديو فيميو",
      facebook: "فيديو فيسبوك",
      instagram: "فيديو إنستجرام",
      tiktok: "فيديو تيك توك",
      wistia: "فيديو ويستيا",
      loom: "فيديو لوم",
      drive: "فيديو جوجل درايف",
      file: "ملف الفيديو",
    } satisfies Record<VideoProvider, string>,
  },
} satisfies Record<EditorLocale, unknown>;

/**
 * Where a Video section's video comes from: a pasted link, pasted embed code or an
 * uploaded file. Only the clean address is stored; what was pasted stays in this box
 * until it is replaced, and something the store can't play is never stored. A link
 * from a phone app's Share button is followed by the server to the video it leads to.
 * `autoplay` left out: the section has no such setting, so it is not offered.
 */
export function VideoSourceField({
  label,
  value,
  autoplay,
  hint,
  upload = true,
  onChange,
}: {
  label: string;
  /** The stored address; "" when there is none. */
  value: string;
  autoplay?: boolean;
  hint?: string;
  /** false where the page has its own way to upload a file. */
  upload?: boolean;
  onChange: (key: "url" | "autoplay", value: string | boolean) => void;
}) {
  const t = STRINGS[useEditorLocale()];
  const noteId = useId();
  const workspaceId = useWorkspaceId();
  const [follow, setFollow] = useState<"idle" | "busy" | "failed">("idle");
  // The last paste: an answer for an older one is dropped.
  const turn = useRef(0);
  // A link takes a moment to follow: what it leads to goes into the section as it is by then.
  const latestChange = useRef(onChange);
  latestChange.current = onChange;
  const [picking, setPicking] = useState(false);
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const [sent, setSent] = useState(value);
  // Undo, or another section's video: the box follows what is stored. What was just pasted stays as pasted.
  if (value !== seen) {
    setSeen(value);
    if (value !== sent) setDraft(value);
  }

  const parsed = parseVideoSource(draft);
  const problem = follow === "failed" ? t.followFailed : follow === "idle" && !parsed.ok && parsed.problem !== "empty" ? t.problems[parsed.problem] : "";
  const ready = follow === "idle" && parsed.ok ? parsed : null;

  function paste(text: string) {
    setDraft(text);
    const mine = (turn.current += 1);
    if (isVideoShareLink(text)) {
      setFollow("busy");
      videoLinkFollow(apiClient, workspaceId, text.trim())
        .then((video) => {
          if (turn.current === mine) paste(video.url);
        })
        .catch(() => {
          if (turn.current === mine) setFollow("failed");
        });
      return;
    }
    setFollow("idle");
    const next = parseVideoSource(text);
    if (next.ok) {
      setSent(next.src);
      latestChange.current("url", next.src);
    } else if (next.problem === "empty") {
      setSent("");
      latestChange.current("url", "");
    }
  }

  return (
    <div data-slot="video-source" className="space-y-3">
      <Field label={label} hint={hint ?? t.hint}>
        {({ id }) => (
          <Textarea
            id={id}
            dir="ltr"
            rows={3}
            value={draft}
            placeholder={t.placeholder}
            aria-invalid={problem ? true : undefined}
            aria-describedby={noteId}
            onChange={(event) => paste(event.target.value)}
          />
        )}
      </Field>

      <div id={noteId} aria-live="polite">
        {follow === "busy" && <p className="text-sm leading-6 text-ink-soft">{t.following}</p>}
        {problem && (
          <p role="alert" data-slot="video-source-problem" className="flex items-start gap-2 text-sm leading-6 text-danger">
            <IconWarning className="mt-1 size-4 shrink-0" aria-hidden />
            <span className="min-w-0">{problem}</span>
          </p>
        )}
        {ready && (
          <p data-slot="video-source-ready" className="flex items-start gap-2 text-sm leading-6 text-ink">
            <IconCheck className="mt-1 size-4 shrink-0" aria-hidden />
            <span className="min-w-0">{t.ready(t.names[ready.provider])}</span>
          </p>
        )}
        {ready && (ready.provider === "facebook" || ready.provider === "instagram") && <p className="text-xs leading-5 text-ink-soft">{t.limits}</p>}
      </div>

      {upload && (
        <Button type="button" variant="outline" className="min-h-11 w-full" onClick={() => setPicking(true)}>
          <IconUpload className="size-4" aria-hidden />
          {ready?.kind === "file" ? t.replace : t.upload}
        </Button>
      )}

      {ready?.kind === "file" && autoplay !== undefined && (
        <SwitchRow label={t.autoplay} hint={t.autoplayHint} checked={autoplay} onChange={(checked) => onChange("autoplay", checked)} />
      )}

      {upload && <MediaPicker open={picking} onOpenChange={setPicking} accept="video" title={t.pickerTitle} onPick={(file) => paste(file.url)} />}
    </div>
  );
}
