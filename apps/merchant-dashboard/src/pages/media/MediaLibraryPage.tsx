import { useRef, useState } from "react";
import { IconButton } from "@/components/IconButton";
import { IconDelete, IconImage, IconImageMissing, IconUpload } from "@/components/icons";
import { Alert, Button, ZLoader } from "@store-builder/ui";
import type { MediaAsset } from "@store-builder/api-client";
import { apiClient } from "@/lib/apiClient";
import { useCursorList } from "@/lib/useCursorList";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { getErrorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import { ACCEPTED_IMAGE_ACCEPT, imageSrc, prepareImageForUpload, validateImageFile } from "@/lib/media";
import { fmt, useT, type Messages } from "@/i18n/LocaleContext";
import { PageHeader } from "@/components/PageHeader";
import { DataState } from "@/components/DataState";
import { EmptyState } from "@/components/EmptyState";
import { LoadMore } from "@/components/LoadMore";
import { CopyButton } from "@/components/CopyButton";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";

const PAGE_LIMIT = 60;
// Files sent at once; the rest wait for a free slot.
const UPLOAD_CONCURRENCY = 3;

const STRINGS = {
  en: {
    title: "Media library",
    description:
      "Every image uploaded to this store, from products and website pages, newest first.",
    upload: "Upload images",
    uploading: "Uploading…",
    preparing: "Resizing… {done}/{total}",
    uploadingOf: "Uploading… {done}/{total}",
    saved: "Resizing saved {size}.",
    uploaded: "{n} image uploaded.",
    uploadedMany: "{n} images uploaded.",
    empty: "No images yet",
    emptyDesc:
      "Upload one here, or add one to a product or a website page.",
    copyUrl: "Copy image link",
    delete: "Remove",
    deleteTitle: "Remove this image from the library?",
    deleteDesc:
      "The file stays on the server, so a product or page already using it keeps working. It just stops being listed here.",
    deleted: "Image removed from the library.",
    size: "{kb} KB",
    sizeMb: "{mb} MB",
    preview: "Uploaded image",
    broken: "This image can't be loaded",
  },
  ar: {
    title: "مكتبة الصور",
    description:
      "كل الصور المرفوعة إلى هذا المتجر، من المنتجات وصفحات الموقع، والأحدث أولًا.",
    upload: "ارفع صور",
    uploading: "جارٍ الرفع…",
    preparing: "جارٍ تصغير الصور… {done}/{total}",
    uploadingOf: "جارٍ الرفع… {done}/{total}",
    saved: "التصغير وفّر {size}.",
    uploaded: "رُفعت {n} صورة.",
    uploadedMany: "رُفعت {n} صورة.",
    empty: "لا توجد صور بعد",
    emptyDesc: "ارفع صورة من هنا، أو أضف واحدة إلى منتج أو صفحة في الموقع.",
    copyUrl: "انسخ رابط الصورة",
    delete: "شيل",
    deleteTitle: "إزالة هذه الصورة من المكتبة؟",
    deleteDesc:
      "يبقى الملف على الخادم، فأي منتج أو صفحة تستخدمه تظل تعمل. لكنه لن يُعرض هنا بعد الآن.",
    deleted: "أُزيلت الصورة من المكتبة.",
    size: "{kb} كيلوبايت",
    sizeMb: "{mb} ميجابايت",
    preview: "صورة مرفوعة",
    broken: "تعذّر تحميل هذه الصورة",
  },
} satisfies Messages;

type Strings = (typeof STRINGS)["en"];

function humanSize(bytes: number, t: Strings): string {
  if (bytes >= 1024 * 1024) return fmt(t.sizeMb, { mb: (bytes / (1024 * 1024)).toFixed(1) });
  return fmt(t.size, { kb: Math.max(1, Math.round(bytes / 1024)) });
}

function Thumb({
  asset,
  t,
  onDelete,
}: {
  asset: MediaAsset;
  t: Strings;
  onDelete: () => void;
}) {
  const [broken, setBroken] = useState(false);
  return (
    <li className="group overflow-hidden rounded-xl bg-paper-raised shadow-xs ring-1 ring-foreground/10">
      <div className="flex aspect-square items-center justify-center bg-paper">
        {broken ? (
          <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-ink-soft">
            <IconImageMissing className="size-5" aria-hidden />
            {t.broken}
          </span>
        ) : (
          <img
            src={imageSrc(asset.thumbnailUrl ?? asset.url) ?? asset.url}
            alt={t.preview}
            loading="lazy"
            className="size-full object-cover"
            onError={() => setBroken(true)}
          />
        )}
      </div>
      <div className="border-t border-line px-2 py-1.5">
        <p className="text-xs text-ink-soft">{formatDateTime(asset.createdAt)}</p>
        <p className="tabular-nums text-xs text-ink-soft">{humanSize(asset.size, t)}</p>
        <div className="mt-1 flex items-center justify-between gap-1">
          <CopyButton value={asset.url} label={t.copyUrl} labelClassName="sr-only" />
          <IconButton icon={IconDelete} label={`${t.delete} — ${formatDateTime(asset.createdAt)}`}
            className="text-danger hover:bg-danger-soft"
            onClick={onDelete}
          />
        </div>
      </div>
    </li>
  );
}

export function MediaLibraryPage() {
  const t = useT(STRINGS);
  const workspaceId = useWorkspaceId();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<{ phase: "preparing" | "uploading"; done: number; total: number } | null>(
    null
  );
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<MediaAsset | null>(null);

  const list = useCursorList<MediaAsset>(
    async (before) => {
      const page = await apiClient.listMedia(workspaceId, {
        limit: PAGE_LIMIT,
        ...(before ? { before } : {}),
      });
      return { items: page.media, nextCursor: page.nextCursor };
    },
    [workspaceId]
  );

  async function uploadFiles(files: File[]) {
    if (files.length === 0) return;
    setUploading(true);
    setUploadError(null);

    // Big photos are scaled down in the browser first (lib/imageResize), and
    // anything still over the limit shrunk further, exactly as the catalog and
    // the website editor do: the merchant neither waits for a 10 MB upload nor
    // resizes a photo by hand.
    const problems: string[] = [];
    const ready: File[] = [];
    let savedBytes = 0;
    for (const [index, file] of files.entries()) {
      setProgress({ phase: "preparing", done: index + 1, total: files.length });
      let prepared = file;
      try {
        const result = await prepareImageForUpload(file);
        prepared = result.file;
        savedBytes += result.savedBytes;
      } catch {
        // Undecodable here; let validate + the server have the final say.
      }
      const problem = validateImageFile(prepared);
      if (problem) problems.push(problem);
      else ready.push(prepared);
    }

    // A few at a time instead of one after another; a failed file no longer
    // stops the ones after it.
    let uploaded = 0;
    let next = 0;
    setProgress({ phase: "uploading", done: 0, total: ready.length });
    const worker = async () => {
      while (next < ready.length) {
        const file = ready[next];
        next += 1;
        try {
          await apiClient.uploadMedia(workspaceId, file);
          uploaded += 1;
          setProgress({ phase: "uploading", done: uploaded, total: ready.length });
        } catch (err) {
          problems.push(getErrorMessage(err));
        }
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(UPLOAD_CONCURRENCY, ready.length) }, worker));
    } finally {
      setUploading(false);
      setProgress(null);
    }

    setUploadError(problems.length > 0 ? [...new Set(problems)].join(" ") : null);
    if (uploaded > 0) {
      const done = fmt(uploaded === 1 ? t.uploaded : t.uploadedMany, { n: uploaded });
      toast.success(savedBytes > 0 ? `${done} ${fmt(t.saved, { size: humanSize(savedBytes, t) })}` : done);
      // The upload response is a single asset without `createdAt`, so the list
      // is re-read rather than patched — that also keeps the cursor honest.
      list.reload();
    }
  }

  const progressText = progress
    ? fmt(progress.phase === "preparing" ? t.preparing : t.uploadingOf, { done: progress.done, total: progress.total })
    : null;

  return (
    <div className="min-w-0 max-w-6xl">
      <PageHeader
        title={t.title}
        description={t.description}
        // The empty page offers it itself; it comes back while a first upload runs, to say how far it got.
        primaryAction={
          !list.loading && !list.error && list.items.length === 0 && !uploading ? undefined : (
            <Button disabled={uploading} onClick={() => inputRef.current?.click()}>
              {uploading ? <ZLoader size="sm" /> : <IconUpload aria-hidden />}
              {uploading ? (progressText ?? t.uploading) : t.upload}
            </Button>
          )
        }
      />

      {progressText && (
        <p role="status" className="mb-4 text-sm text-ink-soft tabular-nums">
          {progressText}
        </p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT}
        multiple
        className="hidden"
        aria-label={t.upload}
        onChange={(e) => {
          void uploadFiles(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />

      {uploadError && (
        <Alert variant="danger" className="mb-4">
          {uploadError}
        </Alert>
      )}

      <DataState loading={list.loading} error={list.error} onRetry={list.reload}>
        {list.items.length === 0 ? (
          <EmptyState
            icon={<IconImage />}
            title={t.empty}
            description={t.emptyDesc}
            action={
              <Button disabled={uploading} onClick={() => inputRef.current?.click()}>
                <IconUpload aria-hidden />
                {t.upload}
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {list.items.map((asset) => (
              <Thumb key={asset.id} asset={asset} t={t} onDelete={() => setRemoving(asset)} />
            ))}
          </ul>
        )}
        <LoadMore hasMore={list.hasMore} loading={list.loadingMore} onClick={list.loadMore} />
      </DataState>

      <ConfirmDialog
        open={removing !== null}
        title={t.deleteTitle}
        description={t.deleteDesc}
        confirmLabel={t.delete}
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          const id = removing.id;
          try {
            await apiClient.deleteMedia(workspaceId, id);
          } catch (err) {
            throw new Error(getErrorMessage(err));
          }
          list.setItems((prev) => prev.filter((asset) => asset.id !== id));
          toast.success(t.deleted);
          setRemoving(null);
        }}
      />
    </div>
  );
}
