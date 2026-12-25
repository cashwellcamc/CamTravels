"use client";

export default function SignOutButton() {
  return (
    <button
      onClick={() => {
        localStorage.removeItem("cam-authed");
        window.location.reload();
      }}
      className="text-sm text-gray-400 dark:text-gray-600 hover:text-gray-700 dark:hover:text-gray-300 transition-colors cursor-pointer"
    >
      Sign out
    </button>
  );
}
