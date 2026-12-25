import { notFound } from "next/navigation";
import { PortableText } from "@portabletext/react";
import { getPost, getAllPosts } from "@/sanity/queries";
import type { Metadata } from "next";

export const revalidate = 60;

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.map((p) => ({ slug: p.slug.current }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return {};
  return { title: `${post.title} — Cam's Travels` };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  return (
    <article className="max-w-4xl mx-auto px-8 pt-16 pb-16">
      {post.publishedAt && (
        <div className="text-xs text-gray-400 dark:text-gray-500 mb-2">
          {new Date(post.publishedAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </div>
      )}
      <h1 className="text-3xl font-bold mb-6">{post.title}</h1>
      {post.body && (
        <div className="prose prose-gray dark:prose-invert max-w-none">
          <PortableText value={post.body as Parameters<typeof PortableText>[0]["value"]} />
        </div>
      )}
    </article>
  );
}
