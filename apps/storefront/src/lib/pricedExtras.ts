import {
  customFieldPrice,
  customizationPrice,
  type CartLine,
  type CustomField,
  type CustomizationInput,
  type MenuOptionsInput,
  type StorefrontOptionGroup,
} from "@store-builder/api-client";
import type { QuoteLine } from "./useShippingQuote";

/**
 * What a line's extras add to its price, for the quote: the menu options and
 * the custom fields that cost something. The free ones are left out, and a
 * field's answer goes as a mark that it is filled in, so the quote is not asked
 * again for every letter typed.
 */
type PricedExtras = Pick<QuoteLine, "options" | "customizations">;

const FILLED = "1";

const only = (options: MenuOptionsInput, customizations: CustomizationInput): PricedExtras => ({
  ...(options.length > 0 ? { options } : {}),
  ...(Object.keys(customizations).length > 0 ? { customizations } : {}),
});

/** On a product's own page: what is picked and typed there. */
export function pricedChoices(
  fields: CustomField[] | undefined,
  answers: CustomizationInput | undefined,
  groups: StorefrontOptionGroup[],
  picked: MenuOptionsInput
): PricedExtras {
  const costs = new Set(groups.flatMap((g) => g.choices.filter((c) => c.priceDeltaAmount > 0).map((c) => c.id)));
  const filled = (fields ?? []).filter((f) => customFieldPrice(f) > 0 && answers?.[f.id]?.trim());
  return only(
    picked.map((g) => ({ ...g, choiceIds: g.choiceIds.filter((id) => costs.has(id)) })).filter((g) => g.choiceIds.length > 0),
    Object.fromEntries(filled.map((f) => [f.id, FILLED]))
  );
}

/** On a cart line, as the cart keeps them. */
export function pricedLineExtras(line: Pick<CartLine, "options" | "customizations">): PricedExtras {
  const options: MenuOptionsInput = [];
  for (const group of line.options ?? []) {
    const choiceIds = group.choices.filter((c) => c.priceDeltaAmount > 0).map((c) => c.choiceId).filter((id): id is string => !!id);
    if (group.groupId && choiceIds.length > 0) options.push({ groupId: group.groupId, choiceIds });
  }
  const filled = (line.customizations ?? []).filter((entry) => customizationPrice(entry) > 0);
  return only(options, Object.fromEntries(filled.map((entry) => [entry.fieldId, FILLED])));
}
