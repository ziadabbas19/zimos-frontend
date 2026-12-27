/**
 * Whether an MP4 is HEVC (H.265), what an iPhone records unless told
 * otherwise. Many browsers and phones cannot play it, and nothing between the
 * upload and the shopper converts it, so the merchant is told.
 *
 * Reads the box headers and then the "moov" box alone, where the tracks name
 * their codec: the pictures themselves can hold any four letters.
 */
const HEVC = ["hvc1", "hev1"];
const MAX_MOOV = 16 * 1024 * 1024;

const ascii = (bytes: Uint8Array) => new TextDecoder("latin1").decode(bytes);
const read = async (file: Blob, from: number, to: number) => new Uint8Array(await file.slice(from, to).arrayBuffer());

export async function isHevcVideo(file: Blob): Promise<boolean> {
  try {
    let at = 0;
    while (at + 8 <= file.size) {
      const head = await read(file, at, at + 16);
      const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
      let size = view.getUint32(0);
      if (size === 1) size = Number(view.getBigUint64(8));
      else if (size === 0) size = file.size - at;
      if (size < 8) return false;
      if (ascii(head.subarray(4, 8)) === "moov") {
        const moov = ascii(await read(file, at, at + Math.min(size, MAX_MOOV)));
        return HEVC.some((codec) => moov.includes(codec));
      }
      at += size;
    }
  } catch {
    // Not a file this can read: the upload has the last word.
  }
  return false;
}
