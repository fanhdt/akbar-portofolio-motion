// src/app/api/drive/[id]/route.ts
//
// Proxy streaming video Google Drive. Browser memanggil /api/drive/FILE_ID,
// server yang mengambil dari Drive. Ini menghindari pemblokiran hotlink
// (referrer/cookie) dari browser, dan meneruskan header Range supaya seek
// (geser frame) tetap jalan tanpa download seluruh file.

import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-zA-Z0-9_-]{10,100}$/;

// Header dari Drive yang aman diteruskan ke browser
const PASSTHROUGH_HEADERS = ["content-length", "content-range", "accept-ranges", "last-modified", "etag"];

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!ID_PATTERN.test(id)) {
    return new Response("Invalid file id", { status: 400 });
  }

  const upstreamUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;

  const upstreamHeaders: Record<string, string> = {
    "User-Agent": "Mozilla/5.0 (compatible; PortfolioVideoProxy/1.0)",
  };
  const range = req.headers.get("range");
  if (range) upstreamHeaders["Range"] = range;

  let upstream: Response;
  try {
    upstream = await fetch(upstreamUrl, {
      headers: upstreamHeaders,
      redirect: "follow",
      cache: "no-store",
      signal: req.signal,
    });
  } catch {
    return new Response("Tidak bisa menghubungi Google Drive", { status: 502 });
  }

  if (!upstream.ok && upstream.status !== 206) {
    return new Response(`Google Drive menolak permintaan (status ${upstream.status}). Pastikan file di-share "Anyone with the link".`, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") ?? "";

  // Kalau Drive membalas halaman HTML (quota habis / butuh login / file tidak publik),
  // jangan diteruskan sebagai video — itu penyebab layar hitam tanpa pesan.
  if (contentType.includes("text/html")) {
    return new Response('Google Drive membalas halaman web, bukan video. Cek bahwa file di-share "Anyone with the link" dan kuota unduhan belum habis.', { status: 502 });
  }

  const headers = new Headers();
  for (const name of PASSTHROUGH_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  // Drive sering mengirim application/octet-stream; paksa jadi video/mp4 supaya <video> mau memutar
  headers.set("Content-Type", contentType && !contentType.includes("octet-stream") ? contentType : "video/mp4");
  if (!headers.has("accept-ranges")) headers.set("Accept-Ranges", "bytes");
  headers.set("Cache-Control", "public, max-age=3600, s-maxage=86400");

  return new Response(upstream.body, { status: upstream.status, headers });
}
