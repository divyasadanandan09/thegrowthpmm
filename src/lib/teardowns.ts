import { getCollection, type CollectionEntry } from "astro:content";

export type Teardown = CollectionEntry<"teardowns">;

/** Published teardowns, newest first. Drafts build nowhere. */
export async function getTeardowns(): Promise<Teardown[]> {
  const all = await getCollection("teardowns", (t) => !t.data.draft);
  return all.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
}

export const teardownHref = (t: Teardown) => `/teardowns/${t.id}/`;

/** "9 December 2026", the form printed under the captured hero. */
export const longDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
