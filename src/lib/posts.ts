import { getCollection, type CollectionEntry } from "astro:content";

export type Post = CollectionEntry<"posts">;

/** Published posts, newest first. Drafts are excluded everywhere. */
export async function getPosts(): Promise<Post[]> {
  const posts = await getCollection("posts", (p) => !p.data.draft);
  return posts.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
}

/** Blog posts only: service pages (type "page") stay off the /blog index. */
export async function getBlogPosts(): Promise<Post[]> {
  return (await getPosts()).filter((p) => p.data.type === "post");
}

/** Root-relative URL without a trailing slash, matching the site's existing links. */
export const postHref = (post: Post) => `/${post.id}/`;

/** YYYY-MM-DD, the form the schema and sitemap use. */
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

export const postHeadline = (post: Post) =>
  post.data.headline ?? post.data.title.replace(/\.$/, "");

/** "14 Dec 2026", the date readers see. UTC so the build machine's zone can't shift the day. */
export const displayDate = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

/** Minutes to read the body at about 230 words a minute, never under 1. */
export const readingMinutes = (post: Post) => {
  const words = (post.body ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .split(/\s+/)
    .filter((w) => /\w/.test(w)).length;
  return Math.max(1, Math.round(words / 230));
};
