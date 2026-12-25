"use client";

import { whatsappNumber } from "@/lib/egypt";
import { useStore } from "@/lib/StoreContext";
import { WhatsAppIcon } from "./Icons";

/**
 * The floating WhatsApp button (settings → general): a chat link pinned to the
 * corner of every store page, opening wa.me with the merchant's number and
 * their opening message. Sits above the product page's sticky buy bar on phones.
 */
export function FloatingWhatsapp({ phone, message }: { phone: string; message: string }) {
  const { t } = useStore();
  // wa.me opens a number only with its country code: a stored "010…" goes out as "2010…".
  const number = whatsappNumber(phone);
  if (!number) return null;
  const href = `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.thankYou.whatsapp}
      data-floating-whatsapp=""
      className="fixed bottom-24 end-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary md:bottom-6"
    >
      <WhatsAppIcon size={28} />
    </a>
  );
}
