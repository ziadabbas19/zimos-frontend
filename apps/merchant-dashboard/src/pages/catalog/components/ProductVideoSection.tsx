import { useState } from "react";
import { IconButton } from "@/components/IconButton";
import { BrandMark } from "@/components/BrandMark";
import { ToneIcon } from "@/components/IconTile";
import { IconDelete, IconUpload, IconVideo } from "@/components/icons";
import { Button, Card, CardContent, ZLoader } from "@store-builder/ui";
import { VIDEO_EMBED_MIME, type ProductMedia } from "@store-builder/api-client";
import { parseVideoSource, videoPage } from "@store-builder/api-client/video-embed";
import { apiClient } from "@/lib/apiClient";
import { useHevcNotice } from "@/lib/useHevcNotice";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { useErrorMessage } from "@/lib/errorMessages";
import { fmt, useLocale, useT, type Messages } from "@/i18n/LocaleContext";
import { useToast } from "@/components/Toast";
import { MediaPicker } from "@/components/MediaPicker";
import { VideoSourceField } from "@/pages/website/editor/VideoSourceField";
import { EditorLocaleContext } from "@/pages/website/editor/editorUi";

const STRINGS = {
  en: {
    title: "Video",
    help: "An MP4 or WebM video of the product, up to {mb} MB. It plays on the product page under the pictures.",
    upload: "Upload a video",
    uploading: "Uploading…",
    remove: "Remove video",
    tooBig: "The video is larger than {mb} MB.",
    wrongType: "Choose an MP4 or WebM video.",
    saved: "Video saved.",
    removed: "Video removed.",
    empty: "No video yet.",
    link: "Or paste a video link",
    linkHint: "From Instagram, Facebook, YouTube or TikTok.",
    addLink: "Add this video",
    linked: "Video on {site}",
    open: "Open the video",
    cover: "Choose a cover picture",
    changeCover: "Change the cover picture",
    coverSaved: "Cover saved.",
    already: "This video is already here.",
  },
  ar: {
    title: "الفيديو",
    help: "فيديو للمنتج بصيغة MP4 أو WebM، حتى {mb} ميجابايت. يعمل في صفحة المنتج أسفل الصور.",
    upload: "ارفع فيديو",
    uploading: "جارٍ الرفع…",
    remove: "شيل الفيديو",
    tooBig: "الفيديو أكبر من {mb} ميجا.",
    wrongType: "اختر فيديو بصيغة MP4 أو WebM.",
    saved: "تم حفظ الفيديو.",
    removed: "تم شيل الفيديو.",
    empty: "لا يوجد فيديو بعد.",
    link: "أو الصق رابط فيديو",
    linkHint: "من إنستجرام أو فيسبوك أو يوتيوب أو تيك توك.",
    addLink: "أضف هذا الفيديو",
    linked: "فيديو على {site}",
    open: "افتح الفيديو",
    cover: "اختر صورة غلاف",
    changeCover: "غيّر صورة الغلاف",
    coverSaved: "تم حفظ الغلاف.",
    already: "هذا الفيديو موجود هنا بالفعل.",
  },
} satisfies Messages;

/** A linked video's site, as its own name is written. */
const SITE: Record<string, string> = { facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", youtube: "YouTube", vimeo: "Vimeo", wistia: "Wistia", loom: "Loom", drive: "Google Drive" };

const MAX_MB = 30;
const ACCEPT = "video/mp4,video/webm";

/** A media entry that is a video (uploaded through the media library: mimeType video/*). */
export const isVideoMedia = (m: ProductMedia) => typeof (m as { mimeType?: unknown }).mimeType === "string" && String((m as { mimeType?: string }).mimeType).startsWith("video/");

/**
 * The product's video (SPEC §7.1): kept in `product.media` beside the
 * pictures, told apart by its video/* type, so the pictures section leaves it
 * alone and the storefront plays it under the gallery. Saved at once. A pasted
 * link (VIDEO_EMBED_MIME) keeps its player's address and a cover picture; with
 * no cover the storefront shows the product's own picture before it plays.
 */
export function ProductVideoSection({ productId, media, onChanged }: { productId: string; media: ProductMedia[]; onChanged: () => void }) {
  const t = useT(STRINGS);
  const { language } = useLocale();
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  // The linked video whose cover is being chosen.
  const [covering, setCovering] = useState<string | null>(null);
  const videos = media.filter(isVideoMedia);

  /** Pictures and videos are one list on the server: it is read again first, so what was saved meanwhile stays. */
  async function save(edit: (videos: ProductMedia[]) => ProductMedia[], message: string) {
    const stored = (await apiClient.getProduct(workspaceId, productId)).media ?? [];
    await apiClient.updateProduct(workspaceId, productId, { media: [...stored.filter((m) => !isVideoMedia(m)), ...edit(stored.filter(isVideoMedia))] });
    toast.success(message);
    onChanged();
  }

  const hevcNotice = useHevcNotice();
  async function upload(file: File) {
    if (!ACCEPT.split(",").includes(file.type)) return toast.error(t.wrongType);
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(fmt(t.tooBig, { mb: MAX_MB }));
    setBusy(true);
    try {
      const uploaded = await apiClient.uploadMedia(workspaceId, file);
      await save((now) => [...now, uploaded as ProductMedia], t.saved);
      void hevcNotice(file);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function change(edit: (videos: ProductMedia[]) => ProductMedia[], message: string) {
    setBusy(true);
    try {
      await save(edit, message);
      return true;
    } catch (err) {
      toast.error(errorMessage(err));
      return false;
    } finally {
      setBusy(false);
    }
  }
  const remove = (url: string) => change((now) => now.filter((v) => v.url !== url), t.removed);

  async function addLink() {
    const video = parseVideoSource(link);
    if (!video.ok) return;
    if (videos.some((v) => v.url === video.src)) return toast.error(t.already);
    const entry: ProductMedia = { url: video.src, path: "", mimeType: video.kind === "file" ? "video/mp4" : VIDEO_EMBED_MIME, size: 0 };
    if (await change((now) => [...now, entry], t.saved)) setLink("");
  }

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div>
          <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
            <ToneIcon icon={IconVideo} tone="red" />
            {t.title}
          </h2>
          <p className="mt-1 text-sm text-ink-soft">{fmt(t.help, { mb: MAX_MB })}</p>
        </div>
        {videos.length === 0 ? (
          <p className="text-sm text-ink-soft">{t.empty}</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {videos.map((v) => (
              <li key={v.url} className="space-y-2">
                {v.mimeType === VIDEO_EMBED_MIME ? (
                  <LinkedVideo media={v} disabled={busy} onCover={() => setCovering(v.url)} />
                ) : (
                  <video src={v.url} controls preload="metadata" className="aspect-video w-full rounded-[0.5rem] border border-line bg-black" />
                )}
                <IconButton icon={IconDelete} label={t.remove} className="hover:bg-danger-soft hover:text-danger" disabled={busy} onClick={() => void remove(v.url)} />
              </li>
            ))}
          </ul>
        )}
        <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[0.5rem] border border-line px-4 text-sm font-medium text-ink hover:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary/40">
          {busy ? <ZLoader size="sm" /> : <IconUpload className="size-4" aria-hidden />}
          {busy ? t.uploading : t.upload}
          <input
            type="file"
            accept={ACCEPT}
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void upload(file);
            }}
          />
        </label>
        <div className="space-y-3 border-t border-line pt-4">
          {/* The field is the editor's, which asks this context for its language. */}
          <EditorLocaleContext.Provider value={language === "ar" ? "ar" : "en"}>
            <VideoSourceField label={t.link} hint={t.linkHint} value={link} upload={false} onChange={(_, url) => setLink(String(url))} />
          </EditorLocaleContext.Provider>
          {link && (
            <Button type="button" className="min-h-11" disabled={busy} onClick={() => void addLink()}>
              {t.addLink}
            </Button>
          )}
        </div>
        <MediaPicker
          open={covering !== null}
          onOpenChange={(open) => !open && setCovering(null)}
          accept="image"
          title={t.cover}
          onPick={(file) => {
            const url = covering;
            setCovering(null);
            if (url !== null) void change((now) => now.map((v) => (v.url === url ? { ...v, posterUrl: file.url } : v)), t.coverSaved);
          }}
        />
      </CardContent>
    </Card>
  );
}

/** A linked video in the list: its cover, the site it is on, and the two things to do with it. Its player is the storefront's. */
function LinkedVideo({ media, disabled, onCover }: { media: ProductMedia; disabled: boolean; onCover: () => void }) {
  const t = useT(STRINGS);
  const video = parseVideoSource(media.url);
  const site = video.ok ? (SITE[video.provider] ?? "") : "";
  return (
    <div className="space-y-2">
      <div className="flex aspect-video w-full items-center justify-center overflow-hidden rounded-[0.5rem] border border-line bg-paper text-sm text-ink-soft">
        {media.posterUrl ? <img src={media.posterUrl} alt="" loading="lazy" decoding="async" className="size-full object-cover" /> : <BrandMark code={video.ok ? video.provider : ""} label={fmt(t.linked, { site })} className="size-10" />}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" variant="outline" className="min-h-11" disabled={disabled} onClick={onCover}>
          {media.posterUrl ? t.changeCover : t.cover}
        </Button>
        <a href={videoPage(video) ?? media.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-2 text-sm text-primary underline">
          {t.open}
        </a>
      </div>
    </div>
  );
}
