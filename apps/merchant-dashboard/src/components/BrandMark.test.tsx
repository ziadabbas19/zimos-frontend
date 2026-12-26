import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/test/renderWithProviders";
import { BrandMark } from "./BrandMark";
import { brandOf } from "./brandIcons";
import { IconButton } from "./IconButton";
import { IconEdit } from "./icons";

describe("BrandMark", () => {
  it("shows a known service by its logo, with its name for hover and screen readers only", () => {
    const { container } = renderWithProviders(<BrandMark code="Claude" />);
    expect(screen.getByRole("img", { name: "Claude" })).toHaveAttribute("title", "Claude");
    expect(container).not.toHaveTextContent("Claude");
  });

  it("keeps the words of a service with no logo", () => {
    renderWithProviders(<BrandMark code="jumia.com.eg" label="Jumia" />);
    expect(screen.getByText("Jumia")).toBeInTheDocument();
  });

  it("knows a service by its code or its address", () => {
    expect(brandOf("l.instagram.com")?.name).toBe("Instagram");
    expect(brandOf("fb")?.name).toBe("Facebook");
    expect(brandOf("meta")?.name).toBe("Meta");
    expect(brandOf("chatgpt.com")?.name).toBe("ChatGPT");
    // A lone x in a name is not X.
    expect(brandOf("example.com")).toBeUndefined();
  });
});

describe("IconButton", () => {
  it("is a button, or a link, whose word is not drawn", async () => {
    const onClick = vi.fn();
    const { user, container } = renderWithProviders(
      <>
        <IconButton icon={IconEdit} label="Edit" onClick={onClick} />
        <IconButton icon={IconEdit} label="Open it" to="/catalog/p1" />
      </>
    );
    await user.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container.querySelector('a[href="/catalog/p1"]')).toHaveAccessibleName("Open it");
    expect(container).not.toHaveTextContent("Edit");
  });
});
