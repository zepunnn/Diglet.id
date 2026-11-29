<div align="center">

# 🌤️ diglet.id — Digital Wallet

**Dompet digital pribadi bernuansa langit cerah dengan sentuhan Pokémon untuk mencatat arus kas harian, merencanakan *Financial Freedom*, dan merangkum kondisi keuangan secara cerdas bersama AI.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-diglet--id.vercel.app-0EA5E9?style=for-the-badge&logo=vercel&logoColor=white)](https://diglet-id.vercel.app/)
[![React](https://img.shields.io/badge/React-19-38BDF8?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5+-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-F59E0B?style=for-the-badge&logo=firebase&logoColor=white)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

[Coba Aplikasi Live](https://diglet-id.vercel.app/) · [Laporkan Masalah](mailto:zepunchan@gmail.com?subject=%5Bdiglet.id%5D%20Laporan%20Masalah) · [Kirim Saran](mailto:zepunchan@gmail.com?subject=%5Bdiglet.id%5D%20Saran%20Fitur)

</div>

---

## ✨ Tentang Proyek

**diglet.id** dibangun sebagai aplikasi pencatatan keuangan pribadi yang ringan, tenang (*chill*), dan langsung bisa dipakai di laptop maupun HP. Dibandingkan sekadar mencatat angka masuk dan keluar, aplikasi ini membantu pengguna melihat **ke mana porsi uang terbesar mengalir**, membandingkannya dengan **target alokasi *Financial Freedom***, serta menghasilkan **analisis AI dan laporan bulanan siap unduh**.

---

## 🚀 Fitur Utama

### 1. 🔐 Autentikasi Google & Data Pribadi Terisolasi
- Login instan satu ketukan menggunakan **Google Sign-In** (Firebase Authentication).
- Setiap pengguna hanya dapat membaca dan mengelola catatannya sendiri, dilindungi oleh **Firestore Security Rules** yang memvalidasi kepemilikan akun (`uid`), tipe data, batas panjang teks, dan integritas timestamp server.

### 2. 💸 Pencatatan Pemasukan & Pengeluaran Detail
- Catat transaksi harian lengkap dengan nominal Rupiah (`IDR`), tanggal, kategori (*Makan & Minum*, *Kebutuhan Pokok*, *Tagihan & WiFi*, *Transportasi*, *Hiburan & Hobi*, *Sedekah / Donasi*, *Investasi*, *Dana Darurat*, dll.), serta **catatan detail manual** (mis. *"makan siang"*, *"bayar wifi"*, *"beli hobi"*).
- Filter transaksi berdasarkan periode (**Bulan Ini**, **Bulan Lalu**, **Semua**), tipe, kategori, maupun pencarian kata kunci.

### 3. 📊 Visualisasi Grafik Interaktif (Recharts)
- **Donut Chart Persentase (Recharts):** Menampilkan proporsi pengeluaran terbesar dan sumber pemasukan utama lengkap dengan *hover/tap highlight* yang tersinkronisasi dengan daftar peringkat kategori.
- **Tren Arus Kas Harian:** Membandingkan dana masuk dan keluar pada 7 tanggal transaksi terakhir.

### 4. 🎯 Perencana *Financial Freedom* Multi-Metode
Bandingkan realisasi pengeluaranmu secara otomatis terhadap metode pengelolaan dana populer atau atur rasio sendiri:
- **70 / 10 / 10 / 10 (Diglet Seimbang):** 70% Kebutuhan Pokok, 10% Sedekah, 10% Investasi, 10% Dana Darurat.
- **50 / 30 / 20 (All Your Worth — Elizabeth Warren):** 50% Kebutuhan, 30% Gaya Hidup, 20% Masa Depan.
- **60 / 20 / 10 / 10 (The 60% Solution — Richard Jenkins):** 60% Komitmen Tetap, 20% Investasi, 10% Dana Darurat, 10% Hiburan/Berbagi.
- **50 / 20 / 20 / 10 (Berkah & Proteksi / Syariah):** 50% Kebutuhan, 20% Investasi, 20% Dana Darurat, 10% Sedekah.
- **40 / 30 / 20 / 10 (Akselerasi FIRE):** Fokus investasi agresif untuk percepatan kemandirian finansial.
- **Custom 100%:** Sesuaikan persentase setiap pos secara bebas (tervalidasi total tepat 100%).

### 5. 🤖 Analisa Keuangan AI (*Diglet Advisor*)
- Didukung **Google Gemini API** melalui endpoint server-side (`/api/ai/summary`) agar API key tetap aman di server.
- Menghasilkan ringkasan naratif yang santai, evaluasi pos terbesar, kesesuaian dengan metode *Financial Freedom*, tips praktis, serta *roadmap* langkah ke depan yang tersimpan sebagai riwayat di Firestore.

### 6. 📥 Unduh Laporan Bulanan (Excel, CSV & PDF)
- Pilih bulan apa saja (`YYYY-MM`) untuk mengekspor:
  - **Spreadsheet Excel (`.xlsx`) & `.csv`:** Berisi sheet *Ringkasan*, *Pemasukan*, dan *Pengeluaran* lengkap dengan rincian kategori.
  - **Laporan PDF:** Berisi ringkasan arus kas, tabel perbandingan alokasi *Financial Freedom*, serta hasil analisis & rencana strategis AI untuk bulan tersebut.

### 7. 🌓 Mode Terang & Mode Gelap + PWA Mobile
- **Dual Theme:** Beralih antara nuansa langit biru cerah (*Light Mode*) dan langit malam (*Dark Mode*) langsung dari Dashboard, tersimpan otomatis di browser.
- **Installable PWA:** Bisa langsung dipasang di layar utama Android (Chrome / APK TWA) maupun iPhone (Safari) layaknya aplikasi native, lengkap dengan indikator koneksi *offline*.

---

## 🛠️ Tech Stack

| Lapisan | Teknologi |
| :--- | :--- |
| **Frontend & UI** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React |
| **Visualisasi Data** | Recharts (`PieChart`, `ResponsiveContainer`, custom interactive tooltip) |
| **Database & Auth** | Firebase Authentication (Google) & Cloud Firestore |
| **AI & Server** | Google GenAI SDK (`@google/genai`), Express (lokal) & Vercel Serverless Functions |
| **Ekspor Dokumen** | SheetJS (`xlsx`), jsPDF, `jspdf-autotable` |
| **PWA & Mobile** | `vite-plugin-pwa`, Workbox Service Worker, Digital Asset Links (`assetlinks.json`) |

---

## 📁 Struktur Proyek

```text
diglet.id/
├── api/
│   └── ai/summary.ts           # Vercel Serverless Function untuk Analisa AI Gemini
├── public/
│   ├── .well-known/            # Digital Asset Links untuk Android TWA
│   └── ...                     # Ikon SVG & PNG PWA (192x192, 512x512, maskable)
├── src/
│   ├── components/
│   │   ├── AiSummaryView.tsx   # Tampilan analisa & riwayat rangkuman AI
│   │   ├── AuthScreen.tsx      # Halaman landing & login Google
│   │   ├── Charts.tsx          # Donut chart Recharts & grafik arus kas
│   │   ├── Dashboard.tsx       # Workspace utama, KPI, filter & navigasi
│   │   ├── ExportReportsView.tsx # Menu ekspor laporan bulanan Excel/CSV/PDF
│   │   ├── FinancialFreedomView.tsx # Kalkulator & pemilih metode alokasi dana
│   │   ├── SiteFooter.tsx      # Footer identitas kreator & kontak support
│   │   └── TransactionModal.tsx # Modal tambah/ubah transaksi
│   ├── data/
│   │   ├── creatorConfig.ts    # Konfigurasi profil kreator, sosmed & email support
│   │   └── financeConfig.ts    # Kategori, skema Financial Freedom & formatter IDR
│   ├── hooks/
│   │   └── useTheme.ts         # Pengelola tema terang/gelap
│   ├── lib/
│   │   └── firebase.ts         # Inisialisasi Firebase & error handler Firestore
│   └── utils/
│       └── exportReports.ts    # Generator file Excel (.xlsx), CSV, dan PDF
├── firestore.rules             # Aturan keamanan Cloud Firestore
├── firebase-blueprint.json     # Skema entitas & struktur koleksi Firestore
├── server.ts                   # Server Express untuk development & Node production
└── vercel.json                 # Konfigurasi build & SPA rewrite Vercel
```

---

## 💻 Menjalankan Secara Lokal

### 1. Clone Repository & Install Dependensi
```bash
git clone https://github.com/USERNAME/diglet-id.git
cd diglet-id
npm install
```
*(Jika npm menahan eksekusi skrip postinstall pada sistemmu, setujui `esbuild` terlebih dahulu dengan `npm install-scripts approve esbuild @firebase/util`.)*

### 2. Konfigurasi Environment Variables
Salin `.env.example` menjadi `.env` dan isi API Key Gemini dari [Google AI Studio](https://aistudio.google.com/apikey):
```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
```

### 3. Konfigurasi Firebase
1. Buat proyek di [Firebase Console](https://console.firebase.google.com/).
2. Aktifkan **Authentication → Sign-in method → Google**.
3. Buat **Firestore Database** lalu salin dan *Publish* aturan keamanan dari `firestore.rules`.
4. Sesuaikan nilai `firebaseConfig` milikmu di `firebase-applet-config.json` (atau lewat variabel `VITE_FIREBASE_*` pada `.env` / Vercel).

### 4. Jalankan Development Server
```bash
npm run dev
```
Aplikasi akan berjalan di `http://localhost:3000`.

---

## ☁️ Deploy ke Vercel

1. Push repository ke GitHub.
2. Import proyek di **[Vercel](https://vercel.com)** (preset **Vite**, output `dist`).
3. Tambahkan `GEMINI_API_KEY` pada **Environment Variables** di Vercel.
4. Setelah deploy selesai, masukkan domain `.vercel.app` ke **Firebase Console → Authentication → Settings → Authorized domains**.

---

## 👨‍💻 Kreator & Dukungan

Dikembangkan oleh **Zepunnn / Fakhri Muhammad Al Hisyam**.

Menemukan bug, kendala penggunaan, atau punya ide pengembangan fitur baru? Jangan ragu untuk menghubungi:

- **Email Support (Masalah & Saran):** [`fakhrimuhammadalhisyam@gmail.com`](mailto:fakhrimuhammadalhisyam@gmail.com?subject=%5Bdiglet.id%5D%20Masalah%20%2F%20Saran)
- **Live Web App:** [https://diglet-id.vercel.app/](https://diglet-id.vercel.app/)
- **Sosial Media:** Tautan GitHub, Instagram, dan X juga dapat diakses langsung melalui bagian footer aplikasi (`src/data/creatorConfig.ts`).

---

<div align="center">
  <sub>Dibangun dengan ☕ dan semangat membangun pengelolaan keuangan pribadi yang lebih sadar & terarah — <strong>diglet.id</strong></sub>
</div>
