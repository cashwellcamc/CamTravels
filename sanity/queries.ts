import { client } from "./client";

export interface PostSummary {
  _id: string;
  title: string;
  slug: { current: string };
  publishedAt: string | null;
  excerpt: string | null;
}

export interface Post extends PostSummary {
  body: unknown[];
}

export async function getAllPosts(): Promise<PostSummary[]> {
  return client.fetch(
    `*[_type == "post" && defined(slug.current)] | order(publishedAt desc) {
      _id, title, slug, publishedAt, excerpt
    }`
  );
}

export async function getPost(slug: string): Promise<Post | null> {
  return client.fetch(
    `*[_type == "post" && slug.current == $slug][0] {
      _id, title, slug, publishedAt, excerpt, body
    }`,
    { slug }
  );
}
