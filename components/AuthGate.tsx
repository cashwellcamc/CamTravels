"use client";

import { useState, useEffect, useRef } from "react";

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const userRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAuthed(localStorage.getItem("cam-authed") === "1");
  }, []);

  useEffect(() => {
    if (authed === false) userRef.current?.focus();
  }, [authed]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username === "Cam" && password === "CamBTravelin") {
      localStorage.setItem("cam-authed", "1");
      setAuthed(true);
    } else {
      setError("Invalid credentials");
      setPassword("");
    }
  };

  if (authed === true) return <>{children}</>;

  return (
    <>
      <div className="blur-sm pointer-events-none select-none" aria-hidden>
        {children}
      </div>

      {authed === false && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-7 w-72">
            <p className="text-sm font-semibold text-gray-800 dark:text-gray-100 mb-5">
              Cam&apos;s Travels
            </p>
            <form onSubmit={handleSubmit} className="flex flex-col gap-3">
              <input
                ref={userRef}
                type="text"
                placeholder="Username"
                autoComplete="username"
                value={username}
                onChange={e => { setUsername(e.target.value); setError(""); }}
                className="w-full px-3 py-2 rounded-lg text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
              <input
                type="password"
                placeholder="Password"
                autoComplete="current-password"
                value={password}
                onChange={e => { setPassword(e.target.value); setError(""); }}
                className="w-full px-3 py-2 rounded-lg text-sm bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
              />
              {error && (
                <p className="text-xs text-red-500 dark:text-red-400">{error}</p>
              )}
              <button
                type="submit"
                className="mt-1 w-full py-2 rounded-lg text-sm font-medium bg-gray-900 dark:bg-gray-100 text-white dark:text-gray-900 hover:bg-gray-700 dark:hover:bg-gray-300 transition-colors"
              >
                Enter
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
