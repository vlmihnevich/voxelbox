import { makeFragment, visitFragment, type Fragment } from "./region.ts";

type Order = readonly number[];

// Slot identity survives palette reordering. A copied fragment holds its
// original order, so later Undo never reinstates an older clipboard.
export const naturalOrder = Object.freeze(Array.from({ length: 256 }, (_, i) => i));
export function movedOrder(order: Order, map: ArrayLike<number>) {
  const next = new Array<number>(256);
  for (let i = 0; i < 256; i++) next[map[i]] = order[i];
  return Object.freeze(next);
}
export function indexMap(before: Order | undefined, after: Order | undefined) {
  if (!before || !after || before === after) return null;
  const inverse = new Uint8Array(256);
  for (let i = 0; i < 256; i++) inverse[after[i]] = i;
  return Uint8Array.from(before, (id) => inverse[id]);
}
export function restoreFragment(fragment: Fragment, oldOrder: Order, newOrder: Order): Fragment;
export function restoreFragment(
  fragment: Fragment | null,
  oldOrder: Order,
  newOrder: Order,
): Fragment | null;
export function restoreFragment(fragment: Fragment | null, oldOrder: Order, newOrder: Order) {
  const map = indexMap(oldOrder, newOrder);
  if (!map || !fragment) return fragment;
  return makeFragment([...fragment.size], fragment.origin, fragment.masked, (push) => {
    visitFragment(fragment, (x, y, z, c) => push(x, y, z, map[c]));
  });
}
