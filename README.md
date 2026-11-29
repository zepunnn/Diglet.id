# diglet.id — Digital Wallet

Aplikasi pencatatan keuangan pribadi berbasis web & PWA (*Progressive Web App*) dengan nuansa langit cerah dan sentuhan tema Pokémon yang santai. Dirancang untuk mencatat pemasukan/pengeluaran harian, memantau proporsi keuangan lewat grafik interaktif, mengatur alokasi *Financial Freedom*, serta mendapatkan analisis AI dan laporan bulanan.

## Fitur Utama

- **Login Praktis dengan Google:** Autentikasi aman menggunakan Firebase Google Sign-In; data setiap pengguna terisolasi di Cloud Firestore.
- **Pencatatan Arus Kas Detail:** Catat pemasukan dan pengeluaran lengkap dengan kategori, nominal, tanggal, pos alokasi, serta keterangan manual.
- **Visualisasi Grafik Interaktif (Recharts):** Grafik donat persentase pengeluaran & sumber pemasukan terbesar serta tren arus kas harian.
- **Perencana Financial Freedom:** Tersedia skema `70/10/10/10` (Kebutuhan, Sedekah, Investasi, Dana Darurat), `50/30/20`, `60/20/10/10`, `50/20/20/10`, `40/30/20/10`, hingga rasio **Custom 100%**.
- **Analisa AI (Gemini):** Ringkasan kondisi keuangan yang santai dan personal beserta saran & *roadmap* menuju *Financial Freedom*.
- **Ekspor Laporan Bulanan:** Unduh catatan keuangan per bulan dalam format **Excel (`.xlsx`) / `.csv`** dan laporan **PDF** berisi analisis AI.
- **Mode Terang & Mode Gelap:** Tersedia *toggle* tema langsung di Dashboard yang mengikuti atau menyimpan preferensi pengguna.
- **Siap Dipasang di HP (PWA):** Dapat di-install langsung dari browser Android/iOS ke layar utama layaknya aplikasi native.

## Teknologi yang Digunakan

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Recharts, Lucide React
- **Database & Auth:** Firebase Authentication (Google) & Cloud Firestore
- **AI & Backend:** Google Gemini API (`@google/genai`), Express (lokal) & Vercel Serverless Functions (`/api/ai/summary`)
- **Ekspor & PWA:** SheetJS (`xlsx`), jsPDF + AutoTable, `vite-plugin-pwa`

## Menjalankan Secara Lokal

1. **Clone repository**
   ```bash
   git clone https://github.com/USERNAME/diglet-id.git
   cd diglet-id
   ```

2. **Install dependensi**
   ```bash
   npm install
   ```

3. **Atur Environment Variables**
   Salin `.env.example` menjadi `.env` lalu isi `GEMINI_API_KEY`:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   ```

4. **Konfigurasi Firebase**
   - Pastikan **Google Sign-In** aktif di *Firebase Authentication* dan **Cloud Firestore** sudah dibuat beserta *Security Rules* dari `firestore.rules`.
   - Sesuaikan konfigurasi proyek Firebase kamu di `firebase-applet-config.json` (atau isi variabel `VITE_FIREBASE_*` pada `.env` / Vercel).

5. **Jalankan server development**
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000` di browser.

## Deploy ke Vercel

1. Push repository ke GitHub.
2. Import repository di [Vercel](https://vercel.com) (preset **Vite**, output `dist`).
3. Tambahkan `GEMINI_API_KEY` pada **Environment Variables** di Vercel.
4. Setelah deploy selesai, tambahkan domain `.vercel.app` ke **Firebase Console → Authentication → Settings → Authorized domains**.