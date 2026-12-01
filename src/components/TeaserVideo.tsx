"use client";

import { useEffect, useRef } from "react";
import { resolveSegments, type RawTeaserSegment, type TeaserSegment } from "@/lib/teaser";

interface TeaserVideoProps {
  src: string;
  /** Potongan manual dari Sanity. Kosong = otomatis. */
  segments?: RawTeaserSegment[] | null;
  className?: string;
  ariaLabel?: string;
}

/**
 * Teaser: memutar beberapa potongan pendek dari satu video secara berurutan
 * lalu mengulang dari potongan pertama. Tanpa suara, tanpa kontrol.
 * Berhenti otomatis saat di luar layar atau tab tersembunyi supaya hemat
 * (penting di gallery yang berisi banyak video sekaligus).
 */
export default function TeaserVideo({ src, segments, className = "", ariaLabel }: TeaserVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const segmentsRef = useRef<TeaserSegment[]>([]);
  const indexRef = useRef(0);
  const visibleRef = useRef(true);
  const rafRef = useRef<number | null>(null);

  // Kunci stabil supaya efek tidak jalan ulang kalau array `segments` dibuat ulang tiap render
  const segmentsKey = JSON.stringify(segments ?? []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const playIfAllowed = () => {
      if (visibleRef.current && !document.hidden && v.paused) v.play().catch(() => {});
    };

    const setup = () => {
      segmentsRef.current = resolveSegments(v.duration, segments);
      indexRef.current = 0;
      const first = segmentsRef.current[0];
      if (first) v.currentTime = first.start;
      playIfAllowed();
    };

    const tick = () => {
      const segs = segmentsRef.current;
      if (segs.length > 0 && !v.paused) {
        const seg = segs[indexRef.current] ?? segs[0];
        const outOfRange = v.currentTime >= seg.start + seg.duration - 0.04 || v.currentTime < seg.start - 0.5;
        if (outOfRange) {
          indexRef.current = (indexRef.current + 1) % segs.length;
          v.currentTime = segs[indexRef.current].start;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    const onVisibility = () => (document.hidden ? v.pause() : playIfAllowed());

    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) playIfAllowed();
        else v.pause();
      },
      { threshold: 0.1 },
    );
    observer.observe(v);

    v.addEventListener("loadedmetadata", setup);
    document.addEventListener("visibilitychange", onVisibility);
    if (v.readyState >= 1) setup();
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      observer.disconnect();
      v.removeEventListener("loadedmetadata", setup);
      document.removeEventListener("visibilitychange", onVisibility);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, segmentsKey]);

  return <video ref={videoRef} src={src} muted playsInline autoPlay preload="auto" tabIndex={-1} aria-label={ariaLabel} onContextMenu={(e) => e.preventDefault()} className={`pointer-events-none select-none ${className}`} />;
}
