# Security Specification — EventCampus

## 1. Data Invariants
1. **Strict PII Isolation**: Data pribadi (`email`, `phone`, `notificationPrefs`) hanya disimpan di `/users/{userId}` dan hanya dapat dibaca oleh pemilik akun (`request.auth.uid == userId`) atau Admin (`isAdmin()`). Daftar rekan sekolah non-PII dipisah ke `/users_directory/{userId}`.
2. **Prevent Self-Assigned Roles**: Pengguna baru tidak dapat menaikkan hak akses (`role`) menjadi `kepala_sekolah` atau `wakasek` saat pendaftaran mandiri. Role awal selalu `siswa_osis` kecuali ditetapkan oleh Admin terverifikasi.
3. **Master Gate Subcollections**: Seluruh subkoleksi di bawah `/kegiatan/{kegiatanId}` (`panitia`, `budget_items`, `rundown`, `timeline`, `realisasi`, `evaluasi`) memverifikasi keberadaan dokumen induk dan hak akses pemilik/panitia/pimpinan sekolah melalui `get()` / `exists()`.
4. **Immutable Ownership & Timestamps**: `ownerId`, `userId`, dan `createdAt` tidak dapat diubah saat `update`, serta wajib cocok dengan `request.time` saat pembuatan.
5. **Terminal State Locking**: Kegiatan berstatus `Selesai` terkunci dari perubahan panitia/pemilik biasa (hanya Admin yang dapat membuka kembali).
6. **Verified Identity**: Semua operasi tulis dan akses data sensitif mewajibkan `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: `GET /kegiatan/evt_1` tanpa `request.auth`.
2. **PII Cross-User Read**: User A mencoba `GET /users/user_b` untuk membaca email/no WA User B.
3. **Self-Assigned Privilege Escalation (Create)**: User baru mencoba `CREATE /users/user_a` dengan `role: "kepala_sekolah"`.
4. **Self-Assigned Privilege Escalation (Update)**: User `siswa_osis` mencoba `UPDATE /users/user_a` mengubah `role` menjadi `"wakasek"`.
5. **Shadow Field Injection**: Mengirim field terlarang `isVerified: true` atau `adminBypass: true` pada `CREATE /kegiatan/evt_1`.
6. **Identity Spoofing**: User A mencoba `CREATE /kegiatan/evt_2` dengan `ownerId: "user_b"`.
7. **ID Poisoning**: Mencoba `CREATE /kegiatan/<1500-char string>` untuk memicu kelelahan memori/kuota.
8. **Client-Timestamp Forgery**: Mengirim `createdAt: "2020-01-01T00:00:00Z"` alih-alih `request.time`.
9. **Orphaned Subcollection Write**: Membuat `/kegiatan/nonexistent_id/budget_items/item_1` tanpa dokumen induk `/kegiatan/nonexistent_id`.
10. **Terminal State Mutation**: Pemilik mencoba mengubah `judul` atau `totalAnggaran` pada kegiatan yang sudah berstatus `"Selesai"`.
11. **Unbounded Array Abuse**: Mengirim array `reminderOffsets` dengan 50 elemen pada `TimelineTask` (melebihi batas `<= 10`).
12. **Blanket Query Scraping**: User biasa mencoba `LIST /reminders` tanpa filter `userId == request.auth.uid`.
