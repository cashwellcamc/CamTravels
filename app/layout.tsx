import type { Metadata } from "next";
import BrandLink from "@/components/BrandLink";
import AuthGate from "@/components/AuthGate";
import SignOutButton from "@/components/SignOutButton";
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
        <AuthGate>
          <header className="fixed top-3 left-3 z-50">
            <div className="flex items-center gap-4 px-3 py-1.5 rounded-lg bg-white/85 dark:bg-gray-900/85 backdrop-blur-sm border border-gray-200/50 dark:border-gray-700/50 shadow-sm">
              <BrandLink />
              <span
                title="Coming soon"
                className="text-sm text-gray-400 dark:text-gray-600 cursor-not-allowed select-none"
              >
                Blog
              </span>
              <SignOutButton />
            </div>
          </header>
          <main>{children}</main>
        </AuthGate>
      </body>
    </html>
  );
}
