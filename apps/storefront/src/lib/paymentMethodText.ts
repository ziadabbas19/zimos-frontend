"use client";

import { useCopy } from "./StoreContext";

/**
 * Names for the ways to pay that the store dictionary does not have yet:
 * valU installments and kiosk cash (Aman / Masary), through the store's
 * gateway (backend payments/methodNames.js).
 */
const TEXT = {
  ar: {
    valu: "تقسيط valU",
    valuHint: "قسّط المبلغ مع valU على صفحة الدفع الآمنة.",
    kiosk: "الدفع في أقرب كشك",
    kioskHint: "ستحصل على رقم مرجعي للدفع نقدًا في أمان أو مصاري خلال يومين.",
  },
  en: {
    valu: "valU installments",
    valuHint: "Split the amount with valU. You finish on the secure payment page.",
    kiosk: "Pay at a kiosk",
    kioskHint: "You get a reference number and pay cash at Aman or Masary within two days.",
  },
  fr: {
    valu: "Paiement échelonné valU",
    valuHint: "Répartissez le montant avec valU, sur la page de paiement sécurisée.",
    kiosk: "Payer dans un point de paiement",
    kioskHint: "Vous recevez un numéro de référence et payez en espèces chez Aman ou Masary sous deux jours.",
  },
};

export function usePaymentMethodText() {
  return useCopy(TEXT);
}
