import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TextField } from "@/components/Field";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { SettingsSwitch } from "./SettingsRow";

/** What a setting does waits behind its question mark; what is read while filling in stays printed. */
describe("explanations behind the question mark", () => {
  it("the question mark of a switch explains it and never turns it", () => {
    const onChange = vi.fn();
    render(
      <LocaleProvider>
        <SettingsSwitch checked={false} onChange={onChange} label="Combine with codes" hint="Both apply." note="Applies at once." />
      </LocaleProvider>
    );
    expect(screen.getByText("Applies at once.")).toBeVisible();
    fireEvent.click(document.querySelector('[data-slot="help-mark"]')!);
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Combine with codes"));
    expect(onChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole("switch", { name: "Combine with codes" }));
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("a field prints its note and keeps its hint for whoever asks", () => {
    render(
      <LocaleProvider>
        <TextField label="Title" hint="Shown in Google." note="12 of 70" />
      </LocaleProvider>
    );
    expect(screen.getByText("12 of 70")).toBeVisible();
    expect(screen.getByText("Shown in Google.")).not.toBeVisible();
  });
});
