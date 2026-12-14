# PROJECT_SPEC.md — Family App

Dokumentasi acuan utama untuk pengembangan aplikasi web **Family App** (Aplikasi Manajemen Keuangan, Utilitas & Kesehatan Keluarga).

---

## 1. Ringkasan Aplikasi

**Family App** adalah aplikasi web internal keluarga untuk membantu pengelolaan:
- **Keuangan Keluarga** — pencatatan pemasukan, pengeluaran, kategori, anggaran, dan ringkasan arus kas.
- **Utilitas & Tagihan Rumah Tangga** — pemantauan tagihan rutin (listrik, air, internet, iuran, cicilan, dll.), jadwal jatuh tempo, dan status pembayaran.
- **Kesehatan Keluarga** — pencatatan riwayat kesehatan, pemeriksaan, obat/imunisasi, dan catatan medis untuk seluruh anggota keluarga termasuk anak.

---

## 2. Konteks Teknis

| Komponen | Spesifikasi |
| --- | --- |
| **Backend** | Laravel 13 (PHP `^8.3`), Laravel Breeze, Sanctum, Ziggy |
| **Frontend** | Inertia.js (`^2.0`) + React (`18`, JSX) |
| **Styling & Ikon** | Tailwind CSS, Headless UI, `lucide-react` (sudah terinstal) |
| **Build Tool** | Vite (`^8.0`) |
| **Database** | MySQL (sudah terkoneksi di `.env`) |
| **Environment Lokal** | Laragon (`http://family-app.test`) |

---

## 3. Target Pengguna & Model Keluarga

- **Multi-user dalam 1 Keluarga:** Suami dan Istri masing-masing memiliki akun login terpisah (`users`), tetapi terhubung ke satu entitas keluarga yang sama (`families` melalui `family_id`).
- **Anggota Keluarga Tambahan (Non-Login):** Mendukung profil anggota keluarga tambahan (misalnya anak) pada entitas anggota keluarga (`family_members`) untuk kebutuhan pencatatan kesehatan maupun referensi data keluarga lainnya tanpa harus memiliki akun login.

---

## 4. Aturan Desain & UX

### 4.1 Mobile-First & Clean Minimalist
- Prioritaskan kenyamanan penggunaan di layar ponsel (mobile-first), lalu skalakan rapi ke tablet dan desktop.
- Gunakan **card yang bersih**, hierarki tipografi jelas, dan **spacing yang lega** agar mudah dipindai sekilas.
- **Navigasi responsif:** gunakan bottom navigation bar di layar mobile dan sidebar di layar desktop.
- Sediakan tombol **Quick-Add** yang menonjol dan mudah dijangkau (misalnya Floating Action Button / tombol aksi cepat di area ibu jari) untuk pencatatan transaksi, tagihan, atau catatan kesehatan dengan langkah sesedikit mungkin.

### 4.2 Format Lokal Indonesia
- **Mata uang:** tampilkan nominal dalam format Rupiah Indonesia tanpa desimal berlebihan pada UI (contoh: `Rp 150.000`).
- **Input numerik:** semua field input angka/nominal wajib menggunakan atribut `inputMode="numeric"` agar papan ketik angka muncul otomatis di perangkat mobile.
- **Bahasa & Tanggal:** gunakan Bahasa Indonesia dan format tanggal lokal yang familiar (contoh: `14 Des 2026`).

---

## 5. Isolasi Data & Keamanan

- **Wajib Filter `family_id`:** Setiap entitas data domain (keuangan, utilitas, kesehatan, anggota keluarga, kategori, dll.) wajib berelasi dengan `family_id`.
- **Query Scoping:** Setiap query database (`SELECT`, `UPDATE`, `DELETE`) wajib memfilter berdasarkan `family_id` milik user yang sedang login (`auth()->user()->family_id`).
- **Otorisasi Resource:** Setiap aksi baca detail, ubah, atau hapus pada suatu record wajib memverifikasi bahwa `record->family_id === auth()->user()->family_id` (melalui Laravel Policy, Middleware, atau query ter-scope) agar tidak pernah terjadi kebocoran data antar keluarga.

---

## 6. Ruang Lingkup Modul Utama

Bagian ini menjadi kerangka awal fitur yang akan dirinci pada tahap desain skema & implementasi berikutnya:

1. **Manajemen Keluarga & Profil**
   - Identitas keluarga (`families`) dan relasi akun Suami/Istri (`users.family_id`).
   - Daftar profil anggota keluarga (`family_members`) termasuk anak.
2. **Keuangan Keluarga**
   - Pencatatan pemasukan & pengeluaran harian (didukung Quick-Add).
   - Pengelompokan kategori transaksi dan ringkasan saldo/pengeluaran bulanan.
3. **Utilitas & Tagihan**
   - Daftar tagihan rutin rumah tangga, nominal, tanggal jatuh tempo, dan status lunas/belum lunas.
   - Integrasi/pencatatan otomatis atau terhubung dengan transaksi pengeluaran saat tagihan dibayar.
4. **Kesehatan Keluarga**
   - Catatan riwayat kesehatan per anggota keluarga (suami, istri, anak): keluhan, kunjungan dokter/klinik, obat/dosis, jadwal kontrol, atau imunisasi.

---

## 7. Catatan Pengembangan

- Dokumen ini merupakan sumber acuan utama sebelum perubahan skema database, backend, maupun komponen UI dilakukan.
- Setiap penambahan fitur baru harus mematuhi 3 aturan inti di atas: **Mobile-First & Clean Minimalist**, **Format Lokal Indonesia**, dan **Isolasi Data berbasis `family_id`**.
