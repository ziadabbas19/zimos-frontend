import { HelpMark } from "@/components/HelpMark";
import { useRef, useState } from "react";
import { IconClose, IconDelete, IconImage, IconMedia, IconUpload } from "@/components/icons";
import { Alert, Button, Label, ZLoader, cn } from "@store-builder/ui";
import { apiClient } from "@/lib/apiClient";
import { useWorkspaceId } from "@/lib/useWorkspaceId";
import { getErrorMessage } from "@/lib/errors";
import { ACCEPTED_IMAGE_ACCEPT, compressImageIfNeeded, storePictureSrc, validateImageFile } from "@/lib/media";
import { editorUi, useEditorLocale } from "./editorUi";
import { useInspectorEnv, type RequestImage } from "./inspector/env";
import { inspectorNumber, inspectorUi } from "./inspector/strings";

/**
 * Image picker for a page element's props. Uploads through the same R2 flow the
 * catalog uses (`apiClient.uploadMedia` → POST /workspaces/:id/media) and stores
 * the returned **absolute** `url` in the tree: unlike the dashboard's product
 * images, a page tree is rendered by the public storefront on a different host,
 * where a host-relative path would not resolve.
 *
 * Inside the store editor the field also offers «اختار من المكتبة»: it asks
 * the editor for a picture already in the media library (`onRequestImage`,
 * or the inspector's own request when the prop is left out). Anywhere else
 * nothing provides it and the field is the upload-only one it always was.
 */

/**
 * The newest version of a callback, for an answer that comes later: a picture
 * that took a while to choose or to upload never writes over what was changed
 * in between.
 */
function useLatest<A extends unknown[]>(callback: (...args: A) => void): (...args: A) => void {
  const latest = useRef(callback);
  latest.current = callback;
  return (...args) => latest.current(...args);
}

/** How to open the media library for this field, or null when nobody offers one. */
function useLibraryRequest(explicit: RequestImage | undefined, onUrl: (url: string) => void): (() => void) | null {
  const env = useInspectorEnv();
  const request = explicit ?? env.requestImage;
  const apply = useLatest(onUrl);
  if (!request) return null;
  return () => request(apply);
}

function LibraryButton({ onClick }: { onClick: () => void }) {
  const t = inspectorUi(useEditorLocale());
  return (
    <Button type="button" size="sm" variant="outline" className="h-auto min-h-8 max-w-full whitespace-normal py-1.5 text-start" onClick={onClick}>
      <IconMedia className="size-4 shrink-0" aria-hidden />
      {t.fromLibrary}
    </Button>
  );
}

function useUpload(validateFile?: (file: File) => Promise<string | null>) {
  const workspaceId = useWorkspaceId();
  const ui = editorUi(useEditorLocale());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: File[]): Promise<string[]> {
    if (files.length === 0) return [];

    // Over-limit images are resized in the browser first, so validateImageFile
    // only rejects what could not be brought under the cap.
    setBusy(true);
    const prepared: File[] = [];
    try {
      for (const file of files) prepared.push(await compressImageIfNeeded(file));
    } catch {
      setBusy(false);
      setError(ui.prepareFailed);
      return [];
    }

    const rejected: string[] = [];
    const valid: File[] = [];
    for (const file of prepared) {
      const problem = validateImageFile(file) ?? (await validateFile?.(file)) ?? null;
      if (problem) rejected.push(problem);
      else valid.push(file);
    }
    setError(rejected.length > 0 ? rejected.join(" ") : null);
    if (valid.length === 0) {
      setBusy(false);
      return [];
    }

    const urls: string[] = [];
    try {
      for (const file of valid) {
        const media = await apiClient.uploadMedia(workspaceId, file);
        urls.push(media.url);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
    return urls;
  }

  return { upload, busy, error };
}

/** The empty field's square: drawn only when there is no picture at all. */
function EmptyThumb() {
  return (
    <div
      data-slot="image-placeholder"
      className="flex size-20 shrink-0 items-center justify-center rounded-[0.5rem] border border-dashed border-line text-ink-soft"
    >
      <IconImage className="size-5" aria-hidden />
    </div>
  );
}

/**
 * The stored picture itself. A host-relative address (a template's own art)
 * is asked of the storefront that serves it (storePictureSrc). A skeleton
 * holds the square while it loads; one that will not load falls back to the
 * empty field's icon, and its remove button stays so a dead address can be
 * cleared.
 */
function Thumb({ src, alt, onRemove }: { src: string; alt: string; onRemove: () => void }) {
  const ui = editorUi(useEditorLocale());
  const shown = storePictureSrc(src);
  // The outcome belongs to one address: a new picture in the same box loads afresh.
  const [settled, setSettled] = useState<{ src: string; ok: boolean } | null>(null);
  const status = !shown ? "error" : settled?.src === shown ? (settled.ok ? "ready" : "error") : "loading";
  return (
    <div
      className={cn(
        "group relative size-20 shrink-0 overflow-hidden rounded-[0.5rem] border border-line",
        status === "error" ? "border-dashed" : "bg-paper"
      )}
    >
      {status === "error" || !shown ? (
        <div data-slot="image-placeholder" className="flex size-full items-center justify-center text-ink-soft">
          <IconImage className="size-5" aria-hidden />
        </div>
      ) : (
        <>
          {status === "loading" && (
            <span
              aria-hidden
              data-slot="image-skeleton"
              className="absolute inset-0 animate-pulse bg-paper-sunken motion-reduce:animate-none"
            />
          )}
          <img
            src={shown}
            alt={alt}
            decoding="async"
            className={cn("relative size-full object-cover", status === "loading" && "opacity-0")}
            onLoad={() => setSettled({ src: shown, ok: true })}
            onError={() => setSettled({ src: shown, ok: false })}
          />
        </>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={ui.removeImage}
        // Nothing hovers on a touch screen: there the button stays on, at a thumb's size.
        className="cursor-pointer absolute inset-e-1 top-1 flex size-9 items-center justify-center rounded-full bg-ink/70 text-paper transition-opacity pointer-fine:size-auto pointer-fine:p-1 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:focus-visible:opacity-100"
      >
        <IconClose className="size-4 pointer-fine:size-3" aria-hidden />
      </button>
    </div>
  );
}

/** Single image: one thumbnail plus an upload button. */
export function ImageField({
  label,
  value,
  hint,
  onChange,
  onRequestImage,
  labelHidden = false,
  accept = ACCEPTED_IMAGE_ACCEPT,
  validateFile,
}: {
  label: string;
  value: string;
  hint?: string;
  onChange: (url: string) => void;
  /** The file types the picker offers. */
  accept?: string;
  /** A check of its own, after the usual ones: the reason a file can't be used, or null. */
  validateFile?: (file: File) => Promise<string | null>;
  /** Opens the media library and applies the chosen picture. Absent: upload only, as before. */
  onRequestImage?: RequestImage;
  /** Keeps the label for screen readers only — where a heading right above already names the picture. */
  labelHidden?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, busy, error } = useUpload(validateFile);
  const ui = editorUi(useEditorLocale());
  const openLibrary = useLibraryRequest(onRequestImage, onChange);
  const applyUpload = useLatest(onChange);
  // Blank is empty: the storefront draws nothing for it either.
  const filled = value.trim() !== "";
  const uploadButton = (
    <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => inputRef.current?.click()}>
      {busy ? <ZLoader size="sm" /> : <IconUpload className="size-4" aria-hidden />}
      {filled ? ui.replace : ui.upload}
    </Button>
  );

  async function pick(list: FileList | null) {
    if (!list || list.length === 0) return;
    const [url] = await upload([list[0]]);
    if (url) applyUpload(url);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label className={labelHidden ? "sr-only" : undefined}>{label}</Label>
        {hint && <HelpMark>{hint}</HelpMark>}
      </div>
      <div className="flex items-center gap-3">
        {filled ? <Thumb src={value} alt={label} onRemove={() => onChange("")} /> : <EmptyThumb />}
        <div className="min-w-0 space-y-1">
          {openLibrary ? (
            <div className="flex flex-wrap gap-2">
              {uploadButton}
              <LibraryButton onClick={openLibrary} />
            </div>
          ) : (
            uploadButton
          )}
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          void pick(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}

/** Multiple images (gallery): a strip of thumbnails plus multi-file upload. */
export function ImageListField({
  label,
  value,
  hint,
  onChange,
  onRequestImage,
}: {
  label: string;
  value: string[];
  hint?: string;
  onChange: (urls: string[]) => void;
  /** Opens the media library; the chosen picture is added to the end. Absent: upload only, as before. */
  onRequestImage?: RequestImage;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { upload, busy, error } = useUpload();
  const locale = useEditorLocale();
  const ui = editorUi(locale);
  const addAtEnd = useLatest((urls: string[]) => onChange([...value, ...urls]));
  const openLibrary = useLibraryRequest(onRequestImage, (url) => addAtEnd([url]));

  async function add(list: FileList | null) {
    if (!list || list.length === 0) return;
    const urls = await upload(Array.from(list));
    if (urls.length > 0) addAtEnd(urls);
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label>{label}</Label>
        {hint && <HelpMark>{hint}</HelpMark>}
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {value.map((src, i) => (
            <Thumb
              key={`${src}-${i}`}
              src={src}
              alt={`${label} ${inspectorNumber(i + 1, locale)}`}
              onRemove={() => onChange(value.filter((_, j) => j !== i))}
            />
          ))}
        </div>
      )}
      <div className={openLibrary ? "flex flex-wrap items-center gap-2" : "flex items-center gap-2"}>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? <ZLoader size="sm" /> : <IconUpload className="size-4" aria-hidden />}
          {ui.addImages}
        </Button>
        {openLibrary && <LibraryButton onClick={openLibrary} />}
        {value.length > 0 && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange([])}>
            <IconDelete className="size-4" aria-hidden />
            {ui.clear}
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_ACCEPT}
        multiple
        className="hidden"
        onChange={(e) => {
          void add(e.target.files);
          e.target.value = "";
        }}
      />
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}
