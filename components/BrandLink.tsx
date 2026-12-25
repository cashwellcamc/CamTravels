"use client";

import { usePathname, useRouter } from "next/navigation";

export default function BrandLink() {
  const pathname = usePathname();
  const router   = useRouter();

  const handleClick = () => {
    if (pathname === "/") {
      window.dispatchEvent(new CustomEvent("cam-home"));
    } else {
      router.push("/");
    }
  };

  return (
    <button
      onClick={handleClick}
      className="text-sm font-semibold text-gray-900 dark:text-gray-100 hover:text-[#D85A30] transition-colors"
    >
      Cam&apos;s Travels
    </button>
  );
}
