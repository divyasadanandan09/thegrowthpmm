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
