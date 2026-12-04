let last = 0;

/** An id no other element on the page has, for wiring a label or a description to its element. */
export function uniqueId(prefix: string): string {
  last += 1;
  return `${prefix}-${last}`;
}
