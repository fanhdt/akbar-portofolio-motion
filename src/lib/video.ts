// src/lib/video.ts

/**
 * Ambil file ID dari berbagai format link Google Drive:
 *  - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 *  - https://drive.google.com/open?id=FILE_ID
 *  - https://drive.google.com/uc?export=download&id=FILE_ID
 *  - https://drive.usercontent.google.com/download?id=FILE_ID
 */
export function getDriveId(url?: string | null): string | null {
  if (!url) return null;
  if (!/drive\.google\.com|drive\.usercontent\.google\.com|docs\.google\.com/.test(url)) return null;

  const filePath = url.match(/\/file\/d\/([a-zA-Z0-9_-]{10,})/);
  if (filePath) return filePath[1];

  const idParam = url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParam) return idParam[1];

  return null;
}

/**
 * URL stream (tanpa UI Drive / watermark) untuk dipakai di <video src>.
 * Lewat route server /api/drive/[id] supaya tidak kena blokir hotlink Google
 * dan seek (Range) tetap jalan. Lihat src/app/api/drive/[id]/route.ts.
 * Syarat: file di Drive harus di-share "Anyone with the link" (Viewer).
 *
 * Mau pakai link Drive langsung dari browser (tanpa server)? Ganti return-nya ke:
 * `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`
 */
export function getDriveVideoSrc(id: string): string {
  return `/api/drive/${id}`;
}

/** Shortcut: dari link apa pun -> URL stream, atau null kalau bukan link Drive. */
export function getDriveSrcFromUrl(url?: string | null): string | null {
  const id = getDriveId(url);
  return id ? getDriveVideoSrc(id) : null;
}
