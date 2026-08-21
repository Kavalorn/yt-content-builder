/** Склейка класів: `false`, `null` і `undefined` просто зникають. */
export const cx = (...parts: (string | false | null | undefined)[]): string =>
  parts.filter(Boolean).join(" ");
