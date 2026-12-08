import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cam's Travels",
  description: "Personal travel maps by Cameron Cashwell",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="text-gray-900 dark:text-gray-100 antialiased">
        <header className="fixed top-3 left-3 z-50">
          <div className="flex items-center gap-4 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-gray-900/85 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
            <Link
              href="/"
              className="text-sm font-semibold text-gray-900 dark:text-gray-100 hover:text-[#D85A30] transition-colors"
            >
              Cam&apos;s Travels
            </Link>
            <Link
              href="/blog"
              className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
            >
              Blog
            </Link>
          </div>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
