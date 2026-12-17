# AntriYuk

AntriYuk adalah aplikasi antrean digital berbasis Expo dan React Native untuk tugas kelompok perkuliahan. Pengguna dapat memilih layanan, mengambil nomor antrean, melihat tiket, membatalkan antrean, serta mengelola riwayatnya.

## Fitur
- Register, login email/password, dan logout melalui Supabase Auth.
- Login Google OAuth (opsional; memerlukan konfigurasi provider dan redirect).
- Dashboard pengguna: beranda, antrean aktif, riwayat, dan profil.
- Pencarian, kategori, detail tempat dan layanan.
- CRUD antrean: ambil, lihat, ubah status, hapus riwayat.
- Proteksi navigasi berdasarkan sesi dan role.

## Teknologi
- Expo SDK 58, React Native, TypeScript, Expo Router
- Supabase Auth dan PostgreSQL
- AsyncStorage

## Menjalankan aplikasi

Gunakan Node.js yang kompatibel dengan Expo SDK 58 dan jalankan dari root project:

```bash
npm ci
cp .env.example .env
```

Isi URL Supabase serta **anon/publishable key** di file `.env` lokal. Jangan gunakan service_role atau secret key pada aplikasi client. Gunakan database AntriYuk terbaru yang sudah disetujui tim. Lihat [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

```bash
npx expo start --clear
```

Untuk Web:

```bash
npx expo start --web
```

Pemeriksaan:

```bash
npx tsc --noEmit
npx expo-doctor
```

## Anggota kelompok

| Anggota | Tanggung jawab |
|---|---|
| Rizqi | Struktur frontend dan keamanan database |
| Imul | Styling dan implementasi UI |
| Fadlu | Database, backend, dan integrasi |
| Daris | Desain UI/UX menggunakan Figma dan editing video |
| Fiola | PowerPoint |

## Status

Versi penggabungan project untuk UAS. Fitur role dan CRUD berasal dari versi terbaru teman, tetapi schema database aktif dan keamanan server belum diverifikasi. Jangan menjalankan schema lama pada database aktif. Rincian penggabungan dan checklist pengujian ada di [MERGE_NOTES.md](MERGE_NOTES.md).
