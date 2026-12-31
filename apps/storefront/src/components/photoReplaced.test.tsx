import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import type { CustomField } from "@store-builder/api-client";
import { StoreContextProvider, type StoreInfo } from "@/lib/StoreContext";

// Photo A is on its way when the shopper picks photo B, and A's upload is the last to answer: the order
// carries the photo on screen, B.

const uploads = vi.hoisted(() => new Map<string, (answer: { uploadId: string }) => void>());
vi.mock("@/lib/apiClient", () => ({
  createStorefrontApiClient: () => ({ uploadCustomerPhoto: (_shop: string, file: File) => new Promise((done) => uploads.set(file.name, done)) }),
}));
vi.mock("@store-builder/image-tools", () => ({ compressImageIfNeeded: async (file: File) => file }));

const { useCustomFieldAnswers } = await import("./product/CustomFieldInputs");
const { FormPhotoInput } = await import("./page-renderer/builderMoreClient");

const photo = (name: string) => new File(["x"], name, { type: "image/png" });
const inStore = (node: React.ReactNode) => render(<StoreContextProvider locale="en" store={{ currency: "EGP" } as StoreInfo}>{node}</StoreContextProvider>);
const answer = (name: string) => act(async () => uploads.get(name)!({ uploadId: `id-${name}` }));

beforeEach(() => {
  uploads.clear();
  let n = 0;
  URL.createObjectURL = () => `blob:${++n}`;
  URL.revokeObjectURL = () => {};
});
afterEach(cleanup);

it("a product's photo field sends the photo on screen", async () => {
  const field = { id: "f1", type: "image", required: true, label: { ar: "", en: "Photo" } } as unknown as CustomField;
  let form!: ReturnType<typeof useCustomFieldAnswers>;
  function Form() {
    form = useCustomFieldAnswers("shop", "p1", [field]);
    return null;
  }
  inStore(<Form />);
  await act(async () => form.pickPhoto(field, photo("a.png")));
  await act(async () => form.pickPhoto(field, photo("b.png")));
  await answer("b.png");
  await answer("a.png");
  expect(form.answers.f1).toBe("id-b.png");
  // Removed while on its way: nothing to send.
  await act(async () => form.pickPhoto(field, photo("c.png")));
  await act(async () => form.removePhoto("f1"));
  await answer("c.png");
  expect(form.answers.f1).toBe("");
});

it("a page form's photo field sends the photo on screen", async () => {
  const onChange = vi.fn();
  inStore(<FormPhotoInput workspaceId="shop" label="Photo" required={false} id="photo" onChange={onChange} />);
  const input = document.getElementById("photo")!;
  await act(async () => void fireEvent.change(input, { target: { files: [photo("a.png")] } }));
  await act(async () => void fireEvent.change(input, { target: { files: [photo("b.png")] } }));
  await answer("b.png");
  await answer("a.png");
  expect(onChange.mock.lastCall).toEqual(["id-b.png", false]);
});
