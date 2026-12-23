import { describe, expect, it } from "vitest";
import { fireEvent, render } from "@testing-library/react";
import { htmlBlockDocument } from "./HtmlBlock";
import { HtmlBlockFrame } from "./HtmlBlockFrame";

describe("html_block", () => {
  it("puts the CSS in the head and the HTML in the body, in the page's direction", () => {
    const doc = htmlBlockDocument({ html: '<div class="promo">خصم</div>', css: ".promo{color:red}" }, "rtl");
    expect(doc).toContain('<html dir="rtl">');
    expect(doc).toContain("<style>.promo{color:red}</style></head>");
    expect(doc).toContain('<body><div class="promo">خصم</div>');
    // Links open in the store's window, not inside the frame.
    expect(doc).toContain('<base target="_top">');
  });

  it("a </style> written in the CSS cannot end the style early", () => {
    const doc = htmlBlockDocument({ html: "", css: "a{}</style><script>alert(1)</script>" }, "ltr");
    expect(doc).not.toContain("a{}</style><script>");
    expect(doc).toContain("a{}<\\/style><script>alert(1)</script></style>");
  });

  it("draws in a frame with no same-origin, and takes its height only from that frame", () => {
    const { container } = render(<HtmlBlockFrame srcDoc="<p>hi</p>" title="HTML code" />);
    const frame = container.querySelector("iframe")!;
    const sandbox = frame.getAttribute("sandbox") ?? "";
    expect(sandbox).toContain("allow-scripts");
    expect(sandbox).not.toContain("allow-same-origin");
    expect(sandbox).not.toMatch(/allow-top-navigation(?!-by-user-activation)/);

    fireEvent(window, new MessageEvent("message", { data: { zimosHtmlBlock: 999 }, source: window }));
    expect(frame.style.height).toBe("160px");
    fireEvent(window, new MessageEvent("message", { data: { zimosHtmlBlock: 420.4 }, source: frame.contentWindow }));
    expect(frame.style.height).toBe("421px");
    fireEvent(window, new MessageEvent("message", { data: { zimosHtmlBlock: 1e9 }, source: frame.contentWindow }));
    expect(frame.style.height).toBe("8000px");
  });
});
