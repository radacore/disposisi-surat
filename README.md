# Sistem Digitalisasi Distribusi Risalah Rapat — DPRD Provinsi Sulawesi Selatan

Aplikasi web full-stack berbasis **Laravel Go** (`go.laravel.com v0.2.0`), **Inertia v3 + React + TypeScript + Tailwind CSS v4**, dan **PostgreSQL** — dirancang untuk berjalan **secara native** (tanpa Docker dan tanpa XAMPP), baik di komputer lokal maupun di **VPS Linux**.

## Fitur Utama (Sesuai PRD)

- **Autentikasi & 6 Peran (RBAC):** `admin`, `notulis`, `kabag_fasilitasi`, `kabag_persidangan`, `sekwan`, dan `penerima`.
- **Manajemen Pengguna & Role (Admin):** CRUD akun, pencarian & filter per role, proteksi hapus diri sendiri dan Administrator terakhir.
- **Alur Verifikasi Berjenjang & Revisi:**
  1. **Notulis** mengunggah draf risalah berformat PDF (validasi magic-byte `%PDF-`, maks. 10 MB, disimpan di direktori privat `storage/app/private/risalah`).
  2. **Kabag Fasilitasi** melakukan verifikasi awal (*Setujui* → `Review Fasilitasi` atau *Kembalikan* → `Revisi` dengan catatan wajib).
  3. **Kabag Persidangan** melakukan verifikasi akhir (`Review Persidangan` → `Menunggu Persetujuan Sekwan` atau *Kembalikan* → `Revisi`).
  4. **Sekretaris Dewan (Sekwan)** memilih target Penerima (Pimpinan & Anggota DPRD), opsional mengunggah PDF final bertanda tangan, lalu menyetujui & merilis (`Terkirim`).
  5. **Penerima** menerima notifikasi internal setelah login, melihat pratinjau/mengunduh PDF, dan status baca individual (`distribusi_risalah.is_dibaca` + `tgl_dibaca`) serta status risalah (`Dibaca`) otomatis terbarui.
- **Tracking 7 Status:** `Draft Dikirim`, `Review Fasilitasi`, `Review Persidangan`, `Revisi`, `Menunggu Persetujuan Sekwan`, `Terkirim`, `Dibaca`.
- **Notifikasi Internal Otomatis:** Tanpa layanan pihak ketiga (WhatsApp/Email/SMS), dilengkapi badge jumlah belum dibaca di header, dropdown cepat, dan halaman daftar notifikasi.

## Menjalankan Secara Native (Lokal / macOS)

Pastikan **Go 1.27+**, **Node.js 22+**, dan **PostgreSQL 16+** berjalan secara native.

```bash
cd risalah-dprd

# 1. Pastikan database PostgreSQL sudah ada & jalankan migrasi + seeder
go run . migrate --seed

# 2. Jalankan mode produksi native (binary sudah terkompilasi + aset ter-build)
./risalah-dprd

# Atau jalankan mode pengembangan (hot-reload Go + Vite)
npm run dev
```

Aplikasi berjalan di **`http://127.0.0.1:8000`**.

### Akun Demo Bawaan Seeder (`password123`)

| Peran | Username |
| --- | --- |
| Administrator | `admin` |
| Notulis | `notulis` |
| Kabag Fasilitasi | `kabag_fasilitasi` |
| Kabag Persidangan | `kabag_persidangan` |
| Sekretaris Dewan (Sekwan) | `sekwan` |
| Penerima (Pimpinan DPRD) | `pimpinan_dprd` |
| Penerima (Anggota DPRD 1) | `anggota_dprd1` |
| Penerima (Anggota DPRD 2) | `anggota_dprd2` |

## Pengujian Otomatis

```bash
go test -v ./...
npm run types:check
npm run build
```

## Build & Deploy Native ke VPS Linux (Tanpa Docker)

```bash
# Build aset frontend
npm run build

# Cross-compile static binary Linux (amd64)
GOOS=linux GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o risalah-dprd-linux .
```

Salin binary `risalah-dprd-linux`, folder `public/build`, `resources/views`, dan file `.env` (dengan `DATABASE_URL=postgres://user:pass@127.0.0.1/risalah_dprd?sslmode=disable` dan `APP_ENV=production`) ke VPS Linux, jalankan `./risalah-dprd-linux migrate --seed`, lalu jalankan `./risalah-dprd-linux` sebagai layanan `systemd` di balik Nginx/Caddy dengan HTTPS.
