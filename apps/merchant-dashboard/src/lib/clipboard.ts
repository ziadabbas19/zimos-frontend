/**
 * Every copy to the clipboard goes through here. `navigator.clipboard` is
 * missing outside HTTPS and localhost, and refused without permission; the
 * old selection way still works there, so a copy works wherever the
 * dashboard is served — not only from the copy button that knew the trick.
 */

/** Puts `value` on the clipboard; false when the browser would not. */
export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const field = document.createElement("textarea");
    field.value = value;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

/** The same, for a caller that says its failure from a `catch`: throws when nothing was copied. */
export async function copyOrThrow(value: string): Promise<void> {
  if (!(await copyText(value))) throw new Error("clipboard unavailable");
}
