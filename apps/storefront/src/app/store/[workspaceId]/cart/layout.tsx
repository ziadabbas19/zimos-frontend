import type { Metadata } from "next";
import type { ReactNode } from "react";
import { storePageMetadata } from "@/lib/publishedPage";

/** The tab's title: the page itself is a client component, which cannot name it. */
export async function generateMetadata({ params }: { params: Promise<{ workspaceId: string }> }): Promise<Metadata> {
  return storePageMetadata((await params).workspaceId, "cart");
}

export default function CartLayout({ children }: { children: ReactNode }) {
  return children;
}
