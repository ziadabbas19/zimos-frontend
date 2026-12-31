import { stable } from "./treeTools";

/**
 * Three versions of one draft made into one: what was sent, what the merchant
 * has on screen by the time the answer comes, and what the server holds now.
 * Whatever only one side changed since `base` is taken from that side, so an
 * answer never undoes what was typed while it was on its way.
 */
export interface Merged<T> {
  value: T;
  /** Both sides changed the same thing: `mine` was kept, and the merchant should be asked. */
  clash: boolean;
}

const same = (a: unknown, b: unknown) => a === b || (a !== undefined && b !== undefined && stable(a) === stable(b));

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const hasIds = (value: unknown): value is Array<{ id: string }> =>
  Array.isArray(value) && value.every((item) => isRecord(item) && typeof item.id === "string") && new Set(value.map((item) => item.id)).size === value.length;

/** Lists of named things (sections, elements, steps): matched by name, not by place. */
export function mergeList<T>(base: T[], mine: T[], theirs: T[], nameOf: (item: T) => string, mergeItem: (base: T, mine: T, theirs: T) => Merged<T>): Merged<T[]> {
  const [was, here, there] = [base, mine, theirs].map((list) => new Map(list.map((item) => [nameOf(item), item])));
  const orderKept = same(base.map(nameOf), mine.map(nameOf));
  const [lead, rest] = orderKept ? [theirs, mine] : [mine, theirs];
  const names = lead.map(nameOf);
  // What only the other list has goes in after the item it follows there.
  rest.forEach((item, i) => {
    const name = nameOf(item);
    if (!names.includes(name)) names.splice(i === 0 ? 0 : names.indexOf(nameOf(rest[i - 1])) + 1, 0, name);
  });
  let clash = false;
  const value: T[] = [];
  for (const name of names) {
    const [b, m, t] = [was.get(name), here.get(name), there.get(name)];
    if (m !== undefined && t !== undefined) {
      const merged = b !== undefined ? mergeItem(b, m, t) : { value: m, clash: !same(m, t) };
      clash ||= merged.clash;
      value.push(merged.value);
    } else if (b === undefined) {
      value.push((m ?? t) as T);
    } else if (m !== undefined && !same(m, b)) {
      // Removed there, edited here: the edit is kept.
      clash = true;
      value.push(m);
    } else if (t !== undefined && !same(t, b)) clash = true;
  }
  return { value, clash };
}

export function mergeDraft<T>(base: T, mine: T, theirs: T): Merged<T> {
  if (same(mine, base) || same(mine, theirs)) return { value: theirs, clash: false };
  if (same(theirs, base)) return { value: mine, clash: false };
  if (hasIds(base) && hasIds(mine) && hasIds(theirs)) {
    return mergeList<{ id: string }>(base, mine, theirs, (item) => item.id, mergeDraft) as unknown as Merged<T>;
  }
  if (isRecord(base) && isRecord(mine) && isRecord(theirs)) {
    let clash = false;
    const value: Record<string, unknown> = {};
    for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
      const merged = mergeDraft(base[key], mine[key], theirs[key]);
      clash ||= merged.clash;
      if (merged.value !== undefined) value[key] = merged.value;
    }
    return { value: value as T, clash };
  }
  return { value: mine, clash: true };
}
