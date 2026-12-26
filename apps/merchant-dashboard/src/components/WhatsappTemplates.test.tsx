import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { api } from "@/test/mocks";
import { renderWithProviders } from "@/test/renderWithProviders";
import { TemplatePicker } from "./WhatsappTemplates";

/**
 * A template is asked for once: from the synced list, or by typing its name
 * where the list cannot answer — never both.
 */

const synced = { name: "order_shipped", language: "ar", status: "APPROVED", category: "UTILITY", bodyText: "Your order is on its way", paramsCount: 1 };

function open(name: string, templates: unknown[]) {
  api.request.mockResolvedValue({ templates, syncedAt: null });
  return renderWithProviders(
    <TemplatePicker name={name} language="ar" onPick={vi.fn()}>
      <input aria-label="Template name" />
    </TemplatePicker>
  );
}

describe("picking a WhatsApp template", () => {
  it("is a list, with no box to type the name again", async () => {
    open("", [synced]);
    expect(await screen.findByRole("combobox")).toBeInTheDocument();
    expect(screen.queryByLabelText("Template name")).not.toBeInTheDocument();
  });

  it("is typed by hand while nothing is synced", async () => {
    open("", []);
    expect(await screen.findByLabelText("Template name")).toBeInTheDocument();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("keeps a saved name the list does not have within reach", async () => {
    open("an_older_one", [synced]);
    expect(await screen.findByRole("combobox")).toBeInTheDocument();
    expect(screen.getByLabelText("Template name")).toBeInTheDocument();
  });
});
