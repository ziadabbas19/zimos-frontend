import type { CartLine, LostOrderRecovery } from "@store-builder/api-client";

type RecoveredLine = LostOrderRecovery["items"][number];

const sorted = (list: string[]) => [...list].sort().join(",");

/** The same product as the cart tells lines apart: its offer, its choices and its answers too; a combo by its picks. */
function identityOf(line: RecoveredLine): string {
  if (line.comboId) return JSON.stringify([line.comboId, sorted((line.comboSelection ?? []).map((s) => `${s.itemId}:${s.variantId}`))]);
  const options = sorted((line.options ?? []).flatMap((g) => g.choiceIds));
  const answers = sorted(Object.entries(line.customizations ?? {}).map(([field, value]) => `${field}:${value}`));
  return JSON.stringify([line.variantId, line.offerId ?? null, options, answers]);
}

/** A cart line as it was added: what the autosave keeps of it, and a recovery link brings back. */
export function lineAsAdded(line: CartLine): RecoveredLine {
  const options = (line.options ?? []).map((g) => ({ groupId: g.groupId ?? "", choiceIds: g.choices.flatMap((c) => c.choiceId ?? []) })).filter((g) => g.groupId && g.choiceIds.length > 0);
  const answers = (line.customizations ?? []).map((c) => [c.fieldId, c.uploadId ?? c.value ?? ""]);
  return {
    variantId: line.variantId,
    offerId: line.offerId,
    quantity: line.quantity,
    ...(options.length > 0 ? { options } : {}),
    ...(answers.length > 0 ? { customizations: Object.fromEntries(answers) } : {}),
    ...(line.comboId ? { comboId: line.comboId, comboSelection: line.comboSelection ?? [] } : {}),
  };
}

/** The recovered lines the cart does not hold: a link opened with the cart still there, or twice, adds nothing again. */
export function linesToBringBack(items: LostOrderRecovery["items"], cart: CartLine[]): LostOrderRecovery["items"] {
  const there = new Set(cart.map((line) => identityOf(lineAsAdded(line))));
  return items.filter((item) => !there.has(identityOf(item)));
}
