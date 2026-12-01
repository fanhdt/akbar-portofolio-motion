// src/lib/teaser.ts

export type DisplayMode = "teaser" | "full";

export interface TeaserSegment {
  /** Detik mulai potongan */
  start: number;
  /** Panjang potongan dalam detik */
  duration: number;
}

/** Bentuk mentah dari Sanity (duration boleh kosong) */
export interface RawTeaserSegment {
  start?: number | null;
  duration?: number | null;
}

export const DEFAULT_GALLERY_MODE: DisplayMode = "teaser";
export const DEFAULT_DETAIL_MODE: DisplayMode = "full";

export const DEFAULT_SEGMENT_DURATION = 1.5;
const MIN_SEGMENT_DURATION = 0.3;
const MAX_SEGMENT_DURATION = 10;

// Titik awal otomatis (persen durasi video) kalau potongan manual tidak diisi
const AUTO_FRACTIONS = [0.08, 0.28, 0.48, 0.68, 0.88];
const AUTO_DURATION = 1.2;

export function normalizeMode(value: unknown, fallback: DisplayMode): DisplayMode {
  return value === "teaser" || value === "full" ? value : fallback;
}

/**
 * Tentukan daftar potongan teaser untuk video berdurasi `videoDuration`.
 * - Kalau ada potongan manual dari Sanity -> dipakai (dirapikan agar tidak keluar dari durasi video).
 * - Kalau kosong -> otomatis 5 potongan pendek tersebar rata di sepanjang video.
 */
export function resolveSegments(videoDuration: number, manual?: RawTeaserSegment[] | null): TeaserSegment[] {
  if (!isFinite(videoDuration) || videoDuration <= 0) return [];

  const cleanedManual: TeaserSegment[] = [];
  for (const seg of manual ?? []) {
    if (!seg || typeof seg.start !== "number" || !isFinite(seg.start) || seg.start < 0 || seg.start >= videoDuration) continue;

    const wanted = typeof seg.duration === "number" && isFinite(seg.duration) ? seg.duration : DEFAULT_SEGMENT_DURATION;
    const duration = Math.min(Math.max(wanted, MIN_SEGMENT_DURATION), MAX_SEGMENT_DURATION, videoDuration - seg.start);
    if (duration < 0.1) continue;

    cleanedManual.push({ start: seg.start, duration });
  }
  if (cleanedManual.length > 0) return cleanedManual;

  // Video sangat pendek: cukup putar dari awal
  if (videoDuration <= AUTO_DURATION * 2) return [{ start: 0, duration: videoDuration }];

  return AUTO_FRACTIONS.map((fraction) => {
    const start = Math.min(videoDuration * fraction, videoDuration - AUTO_DURATION);
    return { start: Math.max(0, start), duration: AUTO_DURATION };
  });
}
