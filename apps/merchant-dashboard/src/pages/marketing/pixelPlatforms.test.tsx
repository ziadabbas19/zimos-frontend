import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { brandOf } from "@/components/brandIcons";
import { PLATFORM_META, platformLetter, platformName } from "./pixelPlatforms";
import { PlatformIcon } from "./PlatformIcon";

const platforms = Object.keys(PLATFORM_META);

describe("pixelPlatforms", () => {
  it("draws every platform by its own logo, but the three ad networks that have none here", () => {
    expect(platforms.filter((platform) => !brandOf(platform)).sort()).toEqual(["kwai", "outbrain", "taboola"]);
    // Google's and Microsoft's products are not drawn as the company.
    expect(brandOf("gtm")?.name).toBe("Google Tag Manager");
    expect(brandOf("google")?.name).toBe("Google");
    expect(brandOf("clarity")?.name).toBe("Microsoft Clarity");
    expect(brandOf("microsoft")?.name).toBe("Microsoft");
  });

  it("gives a platform the dashboard does not know yet its id as the name and the id's first letter", () => {
    expect(platformName("linkedin")).toBe("linkedin");
    expect(platformLetter("linkedin")).toBe("L");
  });

  it("renders every platform's icon hidden from screen readers, a logo or a letter in a circle", () => {
    for (const platform of platforms) {
      const { container, unmount } = render(<PlatformIcon platform={platform} />);
      const icon = container.querySelector(`[data-platform-icon="${platform}"]`);
      expect(icon, platform).toHaveAttribute("aria-hidden", "true");
      if (brandOf(platform)) expect(icon?.querySelector("svg path")?.getAttribute("d"), platform).toBeTruthy();
      else expect(icon?.textContent, platform).toMatch(/^[A-Z]$/);
      unmount();
    }
  });
});
