"use client";

import { useEffect, useRef } from "react";

interface DriveLoopClipProps {
  src: string;
  /** Posisi mulai loop, dalam persen durasi video (0-1) */
  startFraction: number;
  /** Panjang loop dalam detik */
  loopDuration?: number;
}

/**
 * Versi Google Drive dari AutoLoopClip: memutar potongan pendek (loop)
 * dari video utama, dimulai dari persentase durasi tertentu.
 */
export default function DriveLoopClip({ src, startFraction, loopDuration = 3 }: DriveLoopClipProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const startRef = useRef(0);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;

    const onLoadedMetadata = () => {
      startRef.current = Math.max(1, (v.duration || 0) * startFraction);
      v.currentTime = startRef.current;
      v.play().catch(() => {});
    };

    const onTimeUpdate = () => {
      if (v.currentTime >= startRef.current + loopDuration || v.currentTime < startRef.current - 0.5) {
        v.currentTime = startRef.current;
      }
    };

    v.addEventListener("loadedmetadata", onLoadedMetadata);
    v.addEventListener("timeupdate", onTimeUpdate);
    if (v.readyState >= 1) onLoadedMetadata();

    return () => {
      v.removeEventListener("loadedmetadata", onLoadedMetadata);
      v.removeEventListener("timeupdate", onTimeUpdate);
    };
  }, [src, startFraction, loopDuration]);

  return (
    <div className="relative w-full aspect-video bg-black overflow-hidden">
      <video ref={videoRef} src={src} autoPlay muted playsInline preload="auto" tabIndex={-1} className="absolute inset-0 w-full h-full object-cover pointer-events-none select-none" />
    </div>
  );
}
