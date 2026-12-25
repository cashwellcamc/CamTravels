"use client";

import { useEffect, useRef, useState } from "react";
import type { TripPhoto } from "@/sanity/queries";

const PROJECT_ID = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";
const DATASET    = process.env.NEXT_PUBLIC_SANITY_DATASET    ?? "production";

function photoUrl(ref: string, h = 400): string {
  // ref: "image-{hash}-{WxH}-{fmt}" → "{hash}-{WxH}.{fmt}"
  const path = ref.replace(/^image-/, "").replace(/-([^-]+)$/, ".$1");
  return `https://cdn.sanity.io/images/${PROJECT_ID}/${DATASET}/${path}?h=${h}&auto=format&fit=max`;
}

interface Props {
  tripSlug: string | null;
}

export default function PhotoStrip({ tripSlug }: Props) {
  const [photos,  setPhotos]  = useState<TripPhoto[]>([]);
  const [loading, setLoading] = useState(false);
  const [lightbox, setLightbox] = useState<TripPhoto | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tripSlug) { setPhotos([]); return; }
    setLoading(true);
    fetch(`/api/photos/${tripSlug}`)
      .then(r => r.json())
      .then((data: TripPhoto[]) => setPhotos(data))
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false));
    // Reset scroll position on trip change
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [tripSlug]);

  const visible = !!tripSlug && (loading || photos.length > 0);

  return (
    <>
      {/* Strip */}
      <div
        className={[
          "fixed bottom-0 left-0 right-0 z-30",
          "bg-white/90 dark:bg-gray-900/90 backdrop-blur-md",
          "border-t border-gray-200/60 dark:border-gray-700/60",
          "transition-transform duration-300 ease-in-out",
          visible ? "translate-y-0" : "translate-y-full",
        ].join(" ")}
        style={{ height: 180 }}
      >
        {loading && (
          <div className="flex items-center justify-center h-full">
            <span className="text-xs text-gray-400 dark:text-gray-500">Loading photos…</span>
          </div>
        )}

        {!loading && photos.length > 0 && (
          <div
            ref={scrollRef}
            className="flex items-center gap-3 h-full overflow-x-auto px-4 scroll-smooth"
            style={{ scrollbarWidth: "none" }}
          >
            {photos.map(p => (
              <button
                key={p._id}
                onClick={() => setLightbox(p)}
                className="flex-shrink-0 h-[140px] rounded-xl overflow-hidden focus:outline-none focus:ring-2 focus:ring-blue-400 group relative"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoUrl(p.photo.asset._ref, 400)}
                  alt={p.caption ?? ""}
                  className="h-full w-auto object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  draggable={false}
                />
                {p.caption && (
                  <span className="absolute bottom-0 inset-x-0 px-2 py-1 bg-black/40 text-white text-[10px] leading-tight truncate">
                    {p.caption}
                  </span>
                )}
              </button>
            ))}
            {/* Right fade sentinel */}
            <div className="flex-shrink-0 w-4" />
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-5xl max-h-[90svh] p-2" onClick={e => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl(lightbox.photo.asset._ref, 1600)}
              alt={lightbox.caption ?? ""}
              className="max-h-[85svh] max-w-full rounded-xl object-contain shadow-2xl"
              draggable={false}
            />
            {lightbox.caption && (
              <p className="mt-2 text-center text-sm text-white/80">{lightbox.caption}</p>
            )}
            <button
              onClick={() => setLightbox(null)}
              className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-black/50 text-white text-sm hover:bg-black/70 transition-colors"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
}
