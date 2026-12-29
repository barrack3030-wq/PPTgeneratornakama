# PPT Studio — Premium Presentation Prompt Generator

Aplikasi web statis. Semua proses dan penyimpanan terjadi di browser pengguna: tanpa login, API, atau database.

## Menerbitkan menjadi URL publik
Seluruh aplikasi ada dalam satu file `index.html` (hasil build).
- **Netlify / Vercel:** unggah folder yang berisi `index.html` tersebut.
- **GitHub Pages:** push kode sumber ini ke repo (branch `main`), lalu Settings → Pages → Source: *GitHub Actions*.

Data pengguna terikat pada alamat website. Jika pindah domain, lakukan Export All Data lalu Import Backup.

## Mendapatkan file PowerPoint
- **Di PPT Studio:** tempel jawaban JSON dari AI apa pun pada halaman hasil, lalu *Download PPTX*.
- **Di Gemini Canvas:** pakai tombol *Copy Prompt untuk Slide Gemini*, ekspor ke Google Slides, lalu unduh sebagai .pptx.

## Gambar per slide
Di halaman hasil: upload atau pilih gambar untuk tiap slide, acak dari galeri, atau isi slide kosong dengan hiasan abstrak warna brand. Tidak memakai internet.

## Pengembangan
    npm ci
    npm run dev
    npm run build      # hasil: dist/index.html
    python3 tests/fixtures.py && python3 tests/e2e.py   # perlu playwright, pillow, python-docx, reportlab

## Struktur
- `src/lib` — warna, penyimpanan, ekstraksi dokumen, rencana slide, generator prompt, ekspor
- `src/views` — Dashboard, Brand, Visual Assets, Wizard, Hasil, Pengaturan

## Batasan
- Rencana slide dan AUTO ASSIGN berbasis aturan dan kata kunci, bukan AI.
- PDF hasil scan (tanpa teks) tidak bisa diekstrak.
- Tidak ada sinkronisasi antar perangkat.
