/* eslint-disable @typescript-eslint/no-explicit-any */
export default {
  name: "project",
  title: "Project Motion",
  type: "document",
  fields: [
    {
      name: "title",
      title: "Judul Project",
      type: "string",
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: "slug",
      title: "Slug (URL Unik)",
      type: "slug",
      options: {
        source: "title",
        maxLength: 96,
      },
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: "clientName",
      title: "Nama Client / Universitas",
      type: "string",
    },
    {
      name: "director",
      title: "Director",
      type: "string",
    },
    {
      name: "motionDesign",
      title: "Motion Design By",
      type: "string",
    },
    {
      name: "videoUrl",
      title: "Link Video (Google Drive / YouTube / Vimeo)",
      description: "Disarankan Google Drive: tanpa watermark & tombol YouTube. Share file sebagai 'Anyone with the link', lalu tempel link-nya (format .../file/d/ID/view).",
      type: "url",
      validation: (Rule: any) => Rule.required(),
    },
    // ➕ Video ringan khusus gallery (opsional) supaya halaman depan tidak berat.
    {
      name: "galleryVideoUrl",
      title: "Link Video Ringan untuk Gallery (opsional)",
      description:
        "Versi kecil dari video yang sama (disarankan 540p, tanpa suara, di bawah ±10 MB) khusus untuk halaman depan. Kosongkan kalau mau memakai Link Video utama. Pastikan isinya video yang sama dengan durasi yang sama, supaya detik di 'Potongan Teaser' tetap cocok.",
      type: "url",
    },
    // ➕ Mode tampilan video: Full (utuh) atau Teaser (potongan-potongan pendek).
    // Berlaku untuk video Google Drive. Link YouTube/Vimeo tetap tampil seperti biasa.
    {
      name: "galleryMode",
      title: "Mode Video di Gallery (halaman depan)",
      description: "Teaser = potongan pendek berurutan yang bikin penasaran. Full = video diputar utuh (loop).",
      type: "string",
      options: {
        list: [
          { title: "Teaser (potongan pendek)", value: "teaser" },
          { title: "Full (video utuh)", value: "full" },
        ],
        layout: "radio",
      },
      initialValue: "teaser",
    },
    {
      name: "detailMode",
      title: "Mode Video di Halaman Project (saat diklik)",
      description: "Full = pemutar lengkap dengan kontrol. Teaser = hanya potongan pendek, tanpa kontrol.",
      type: "string",
      options: {
        list: [
          { title: "Full (video utuh + kontrol)", value: "full" },
          { title: "Teaser (potongan pendek)", value: "teaser" },
        ],
        layout: "radio",
      },
      initialValue: "full",
    },
    {
      name: "teaserSegments",
      title: "Potongan Teaser (opsional)",
      description: "Pilih bagian video yang mau ditampilkan di mode Teaser, diputar berurutan lalu diulang. Kosongkan kalau mau otomatis (5 potongan pendek tersebar di sepanjang video).",
      type: "array",
      hidden: ({ document }: any) => document?.galleryMode === "full" && document?.detailMode === "full",
      of: [
        {
          type: "object",
          name: "segment",
          fields: [
            {
              name: "start",
              title: "Mulai di detik ke-",
              type: "number",
              validation: (Rule: any) => Rule.required().min(0),
            },
            {
              name: "duration",
              title: "Lama potongan (detik)",
              type: "number",
              initialValue: 1.5,
              validation: (Rule: any) => Rule.min(0.3).max(10),
            },
          ],
          preview: {
            select: { start: "start", duration: "duration" },
            prepare({ start, duration }: any) {
              return { title: `Mulai detik ${start ?? 0}`, subtitle: `${duration ?? 1.5} detik` };
            },
          },
        },
      ],
    },
    {
      name: "description",
      title: "Deskripsi Project",
      type: "text",
    },
    {
      name: "category",
      title: "Kategori Project",
      type: "string",
      options: {
        list: [
          { title: "Client Project", value: "clients" },
          { title: "Personal Project", value: "personal" },
        ],
        layout: "radio",
      },
      validation: (Rule: any) => Rule.required(),
    },
    // ➕ TAMBAHAN: Styleframes (gambar still-frame, fallback ke video di bawah)
    {
      name: "styleframes",
      title: "Styleframes (gambar)",
      description: "Upload beberapa gambar still-frame. Kosongkan kalau mau pakai video loop otomatis/manual di bawah.",
      type: "array",
      of: [
        {
          type: "image",
          options: { hotspot: true },
          fields: [{ name: "caption", title: "Caption (opsional)", type: "string" }],
        },
      ],
    },
    // ➕ TAMBAHAN: Highlight video loop pendek (override manual untuk auto-loop dari YouTube)
    {
      name: "highlightClips",
      title: "Highlight Clips (video loop pendek)",
      description: "Upload beberapa video pendek (mp4, idealnya 2-5 detik, tanpa suara) untuk ditampilkan sebagai highlight loop. Kalau dikosongkan, sistem otomatis bikin loop dari video utama (YouTube) di beberapa timestamp.",
      type: "array",
      of: [
        {
          type: "file",
          options: { accept: "video/*" },
          fields: [{ name: "caption", title: "Caption (opsional)", type: "string" }],
        },
      ],
    },
  ],
};
