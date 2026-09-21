import { listTracks } from "./tracks";

/** Лишає з переданих шляхів ті, що є в каталозі підкладок. */
export async function knownTracks(paths: unknown): Promise<string[]> {
  if (!Array.isArray(paths) || paths.length === 0) return [];
  const catalog = new Map((await listTracks()).map((t) => [t.path.toLowerCase(), t.path]));
  const picked = paths
    .filter((p): p is string => typeof p === "string")
    .map((p) => catalog.get(p.toLowerCase()))
    .filter((p): p is string => Boolean(p));
  return [...new Set(picked)];
}
