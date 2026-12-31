// Small unique-id helper. Prefix keeps ids readable in exports/debugging.
let counter = 0;

export function makeId(prefix: string, now: number): string {
  counter += 1;
  return `${prefix}${now.toString(36)}${counter.toString(36)}`;
}
