# EventCampus — Platform Manajemen Kegiatan SMA Swasta

Platform perencanaan dan manajemen kegiatan SMA berbasis **React + Vite + Tailwind CSS + Firebase + Gemini AI**, dilengkapi pengingat otomatis (timeline & hari libur nasional), integrasi WhatsApp/Gmail/Google Calendar, serta panduan deployment ke **Cloudflare Pages** dan **Firebase Cloud Functions**.

---

## Fitur Utama
1. **Proposal Wizard 8 Langkah**: Identitas, Konsep, Tujuan, Panitia (Drag & Drop divisi), RAB, Rundown, Timeline (offset pengingat custom), dan Evaluasi + Ekspor PDF (`jsPDF`) & Word (`.doc`).
2. **Kalender & Hari Libur Nasional**: Menggunakan `FullCalendar.js` (Bulan/Minggu/Hari, dukungan swipe di perangkat mobile), penandaan hari libur nasional & cuti bersama 2025–2026 berwarna merah, serta tombol **"Hindari tanggal libur"**.
3. **Realisasi & Evaluasi**: Perbandingan anggaran rencana vs realisasi, unggah dokumentasi ke Firebase Storage, penilaian bintang & rekomendasi, dan ekspor Laporan Evaluasi PDF.
4. **Integrasi WhatsApp, Gmail & Google Calendar**:
   - WhatsApp (`wa.me`) dengan anti-spam **maksimal 5 pesan/menit/user**.
   - Gmail API (pengiriman langsung dengan dialog konfirmasi eksplisit).
   - Google Calendar API (penambahan agenda otomatis beserta pengingat H-1 dan H-3).
5. **AI Asisten Perencana Kegiatan**: Chat bubble & halaman penuh berbasis `@google/genai` (`gemini-4-hydrogen`) melalui rute server `/api/ai/chat`, termasuk fitur **Auto-Fill Proposal** ke Firestore.
6. **Reminder Engine Otomatis**: Reminder Center UI (Mendatang, Histori, Snooze, Mark as Done, Simulasi Pengingat) + Firebase Cloud Functions cron harian pukul `06.00 WIB` (`Asia/Jakarta`) yang idempoten.

---

## 1. Setup Firebase Console
1. Buka [Firebase Console](https://console.firebase.google.com/) dan pilih proyek Anda (`neural-fusion-h9v0l` atau proyek baru).
2. Aktifkan **Authentication → Sign-in method → Google**.
3. Tambahkan domain deployment ke **Authentication → Settings → Authorized domains**:
   - `localhost`
   - `*.pages.dev` (atau domain spesifik Cloudflare Pages Anda, misal `eventcampus.pages.dev`)
   - Domain kustom sekolah (jika ada).
4. Aktifkan **Firestore Database** dan **Firebase Storage**.
5. Deploy aturan keamanan Firestore:
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## 2. Deploy Firebase Cloud Functions (Blaze Plan)
Pastikan proyek Firebase menggunakan paket **Blaze (Pay-as-you-go)** agar Cloud Scheduler (`onSchedule`) aktif.
```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```
Fungsi yang akan ter-deploy di region `asia-southeast2` (Jakarta):
- `dailyReminderCron`: Berjalan setiap hari pukul `06:00 WIB`.
- `monthlyHolidaySyncCron`: Berjalan tiap tanggal 1 pukul `02:00 WIB` untuk menyinkronkan data dari `api-harilibur.vercel.app`.

---

## 3. Deploy Frontend ke Cloudflare Pages (Auto-Deploy GitHub)
1. Push repositori ini ke branch `main` di GitHub.
2. Masuk ke **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Pilih repositori GitHub Anda dan isi konfigurasi build:
   - **Production branch**: `main`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Masuk ke **Settings → Environment variables** dan tambahkan variabel dari `.env.example`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_DATABASE_ID`
5. Setiap push ke `main` akan otomatis memicu build dan deploy ke Cloudflare Pages.

> **Catatan API AI (`/api/ai/chat`)**: Server Express (`server.ts`) menjalankan proxy AI berbasis `GEMINI_API_KEY`. Untuk hosting full-stack, jalankan `npm run build && npm start` pada Node.js 22+ (atau gunakan Cloudflare Pages Functions / Cloud Run untuk endpoint `/api/*`).

---

## 4. Cara Menguji Cron, Rules & Aplikasi Secara Lokal
1. Salin `.env.example` menjadi `.env` dan isi `GEMINI_API_KEY`.
2. Jalankan aplikasi full-stack lokal:
   ```bash
   npm install
   npm run dev
   ```
3. Uji simulasi Reminder Engine langsung di browser lewat menu **Pengingat → Test & Simulate Reminder**.
4. Uji Cloud Functions secara lokal menggunakan Firebase Emulator Suite:
   ```bash
   firebase emulators:start --only functions,firestore
   ```
5. Uji ESLint keamanan `firestore.rules`:
   ```bash
   npx eslint firestore.rules
   ```
