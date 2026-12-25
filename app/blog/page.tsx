import Link from "next/link";
import { getAllPosts } from "@/sanity/queries";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Blog — Cam's Travels",
};

export const dynamic = "force-dynamic";

export default async function BlogPage() {
  const posts = await getAllPosts();

  return (
    <div className="max-w-6xl mx-auto px-8 pt-16 pb-16">
      <h1 className="text-3xl font-bold mb-1">Blog</h1>
      <p className="text-gray-500 dark:text-gray-400 mb-10 text-sm">
        Notes from the road.
      </p>

      {posts.length === 0 ? (
        <p className="text-gray-400 dark:text-gray-500 text-sm">
          No posts yet — check back soon.
        </p>
      ) : (
        <ul className="space-y-6">
          {posts.map((post) => (
            <li key={post._id}>
              <Link
                href={`/blog/${post.slug.current}`}
                className="group block"
              >
                {post.publishedAt && (
                  <div className="text-xs text-gray-400 dark:text-gray-500 mb-1">
                    {new Date(post.publishedAt).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </div>
                )}
                <h2 className="text-lg font-bold group-hover:text-coral transition-colors">
                  {post.title}
                </h2>
                {post.excerpt && (
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 line-clamp-2">
                    {post.excerpt}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
