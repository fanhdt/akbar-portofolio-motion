"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface DrivePlayerProps {
  src: string;
}

/** Waktu (ms) tanpa gerakan mouse/sentuhan sebelum kontrol disembunyikan */
const IDLE_HIDE_MS = 2500;

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

type FullscreenEl = HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> };
type FullscreenDoc = Document & { webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => Promise<void> };
type IOSVideo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/**
 * Pemutar video native untuk file Google Drive.
 * - Autoplay (muted, sesuai aturan browser), loop
 * - Tanpa logo/tombol YouTube maupun UI Drive
 * - Kontrol custom (play, seek, mute/volume, fullscreen) yang otomatis
 *   menghilang saat idle dan muncul lagi saat mouse/sentuhan bergerak
 */
export default function DrivePlayer({ src }: DrivePlayerProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);

  /* ---------- tampil / sembunyi kontrol ---------- */
  const scheduleHide = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) setControlsVisible(false);
    }, IDLE_HIDE_MS);
  }, []);

  const showControls = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  /* ---------- sinkron progress (smooth pakai rAF) ---------- */
  useEffect(() => {
    const tick = () => {
      const v = videoRef.current;
      if (v && !isSeeking) setCurrentTime(v.currentTime);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [isSeeking]);

  /* ---------- status fullscreen ---------- */
  useEffect(() => {
    const onChange = () => {
      const doc = document as FullscreenDoc;
      setIsFullscreen(!!(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
    };
  }, []);

  /* ---------- aksi ---------- */
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.muted || v.volume === 0) {
      v.muted = false;
      if (v.volume === 0) v.volume = 0.5;
    } else {
      v.muted = true;
    }
  };

  const handleVolumeChange = (value: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = value;
    v.muted = value === 0;
  };

  const handleSeek = (value: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = value;
    setCurrentTime(value);
  };

  const toggleFullscreen = () => {
    const wrapper = wrapperRef.current as FullscreenEl | null;
    const video = videoRef.current as IOSVideo | null;
    const doc = document as FullscreenDoc;
    if (!wrapper || !video) return;

    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      (document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.())?.catch?.(() => {});
      return;
    }

    if (wrapper.requestFullscreen) wrapper.requestFullscreen().catch(() => {});
    else if (wrapper.webkitRequestFullscreen) wrapper.webkitRequestFullscreen();
    else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen(); // iPhone Safari
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).tagName === "INPUT") return;
    const v = videoRef.current;
    if (!v) return;
    switch (e.key) {
      case " ":
      case "k":
        e.preventDefault();
        togglePlay();
        break;
      case "m":
        toggleMute();
        break;
      case "f":
        toggleFullscreen();
        break;
      case "ArrowLeft":
        v.currentTime = Math.max(0, v.currentTime - 5);
        break;
      case "ArrowRight":
        v.currentTime = Math.min(v.duration || 0, v.currentTime + 5);
        break;
      default:
        return;
    }
    showControls();
  };

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const showUi = controlsVisible || !isPlaying;

  return (
    <div
      ref={wrapperRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseMove={showControls}
      onMouseLeave={() => isPlaying && setControlsVisible(false)}
      onTouchStart={showControls}
      className={`relative w-full bg-black overflow-hidden outline-none select-none ${isFullscreen ? "h-full" : "aspect-video"} ${showUi ? "" : "cursor-none"}`}
    >
      <video
        ref={videoRef}
        src={src}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        controlsList="nodownload noremoteplayback"
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => {
          togglePlay();
          showControls();
        }}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onPlay={() => {
          setIsPlaying(true);
          scheduleHide();
        }}
        onPause={() => {
          setIsPlaying(false);
          setControlsVisible(true);
        }}
        onWaiting={() => setIsBuffering(true)}
        onCanPlay={() => setIsBuffering(false)}
        onPlaying={() => setIsBuffering(false)}
        onVolumeChange={(e) => {
          setIsMuted(e.currentTarget.muted);
          setVolume(e.currentTarget.volume);
        }}
        onError={() => setHasError(true)}
        className="w-full h-full object-contain bg-black"
      />

      {/* Loading spinner */}
      {isBuffering && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-8 rounded-full border-2 border-white/30 border-t-white animate-spin" />
        </div>
      )}

      {/* Error state */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center text-center px-6 text-sm text-white/80">
          Video tidak bisa dimuat. Pastikan file di Google Drive di-share &quot;Anyone with the link&quot;.
        </div>
      )}

      {/* Kontrol bawah — hilang otomatis saat idle */}
      <div
        className={`absolute bottom-0 left-0 right-0 px-4 py-3 bg-gradient-to-t from-black/70 to-transparent flex items-center gap-3 transition-opacity duration-300 ${showUi ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={togglePlay} aria-label={isPlaying ? "Pause" : "Play"} className="text-white shrink-0 hover:scale-110 transition-transform">
          {isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <rect x="6" y="5" width="4" height="14" />
              <rect x="14" y="5" width="4" height="14" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-6 h-6">
              <path d="M8 5v14l11-7z" />
            </svg>
          )}
        </button>

        <span className="text-white text-xs tabular-nums shrink-0 w-9">{formatTime(currentTime)}</span>

        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.05}
          value={currentTime}
          onChange={(e) => handleSeek(Number(e.target.value))}
          onMouseDown={() => setIsSeeking(true)}
          onMouseUp={() => setIsSeeking(false)}
          onTouchStart={() => setIsSeeking(true)}
          onTouchEnd={() => setIsSeeking(false)}
          aria-label="Seek"
          className="flex-1 h-1 accent-white cursor-pointer"
          style={{ background: `linear-gradient(to right, white ${progressPercent}%, rgba(255,255,255,0.3) ${progressPercent}%)` }}
        />

        <span className="text-white text-xs tabular-nums shrink-0 w-9">{formatTime(duration)}</span>

        <div className="flex items-center gap-2 shrink-0">
          <button onClick={toggleMute} aria-label={isMuted ? "Unmute" : "Mute"} className="text-white hover:scale-110 transition-transform">
            {isMuted || volume === 0 ? (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3 9v6h4l5 5V4L7 9H3zm15.5 3l2.5-2.5-1.41-1.41L17.59 12l-2.5-2.5-1.41 1.41L16.18 13l-2.5 2.5 1.41 1.41 2.5-2.5 2.5 2.5 1.41-1.41-2.5-2.5z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0014 8v8a4.5 4.5 0 002.5-4zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
              </svg>
            )}
          </button>
          <input type="range" min={0} max={1} step={0.01} value={isMuted ? 0 : volume} onChange={(e) => handleVolumeChange(Number(e.target.value))} aria-label="Volume" className="w-16 h-1 accent-white cursor-pointer hidden sm:block" />
        </div>

        <button onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"} className="text-white shrink-0 hover:scale-110 transition-transform">
          {isFullscreen ? (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
