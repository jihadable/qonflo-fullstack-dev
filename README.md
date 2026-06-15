# Mini Task Manager

Aplikasi internal untuk mengelola task sederhana dengan audit log perubahan status yang lengkap.

---

## Cara Menjalankan

### Prerequisites
- Node.js >= 18
- npm >= 9

### Backend

```bash
cd server
npm install
npm run dev
```

Backend berjalan di `http://localhost:3000`.

### Frontend

```bash
cd client
npm install
npm start
```

Frontend berjalan di `http://localhost:5173`.

> Pastikan backend sudah berjalan sebelum membuka frontend. URL backend dikonfigurasi via environment variable `VITE_API_ENDPOINT` (default: `http://localhost:3000`).

---

## Arsitektur

```
qonflo-fullstack-dev/
├── server/
│   └── src/
│       ├── index.ts        # Entry point
│       ├── types.ts
│       ├── routes/
│       │   └── taskRouter.ts
│       └── store/
│           └── inMemory.ts
└── client/
    └── src/
        ├── types.ts
        ├── api.ts
        ├── hooks/
        │   └── useActor.ts
        └── components/
            ├── ActorSelector.tsx
            ├── CreateTaskForm.tsx
            ├── TaskCard.tsx
            └── AuditLogModal.tsx
```

### Alur Data

```
User Action (UI)
     │
     ▼
api.ts (fetch wrapper)
     │
     ▼
Express Router (taskRouter.ts)
     │  ├── Validasi input
     │  ├── Validasi domain (urutan status)
     │  └── Idempotency check
     ▼
store.ts (in-memory)
     │  ├── tasks: Map<id, Task>        ← O(1) lookup
     │  └── auditLogs: AuditLog[]       ← append-only array
```

**Kenapa tidak ada service layer?** Untuk skala ini, menambahkan service layer antara router dan store akan menjadi abstraksi yang prematur. Business logic cukup pendek untuk dibaca langsung di router. Kalau logika mulai kompleks (misal: notifikasi, workflow bercabang), barulah service layer masuk akal.

---

## Asumsi yang Diambil

**1. Actor tidak perlu auth.**
Task ini tidak meminta autentikasi. Actor dipilih via dropdown dari daftar hardcoded. Ini cukup untuk mendemonstrasikan audit log tanpa kompleksitas auth yang tidak diminta.

**2. Types diduplikasi antara frontend dan backend.**
Daripada membuat shared package (`@internal/types`) yang membutuhkan monorepo setup (Turborepo/Nx) dan konfigurasi TypeScript path alias tambahan, types didefinisikan ulang di kedua sisi. Untuk proyek dengan estimasi 3–5 jam, ini trade-off yang wajar. Duplikasi dikelola dengan menjaga kedua file tetap identik secara struktur.

**3. Persistence menggunakan in-memory store.**
Data hilang saat server restart. Ini disebut eksplisit di README (bukan disembunyikan). Pilihannya di sini adalah kecepatan setup — tidak perlu konfigurasi database, tidak ada migration, tidak ada koneksi string. Struktur `inMemory.ts` sengaja dibuat sebagai thin abstraction layer sehingga mudah diganti implementasinya ke database tanpa mengubah router.

**4. Status hanya bisa maju satu langkah (strictly forward).**
Requirement menyebutkan urutan `to_do → pending → in_progress → done`. Saya menginterpretasikan ini sebagai transisi satu arah dan satu langkah — tidak bisa skip, tidak bisa mundur. Ini keputusan domain yang paling ketat, tapi paling aman dari sisi data consistency. Kalau ternyata bisnis butuh rollback status, ini bisa dilonggarkan di satu titik (`taskRouter.ts` baris validasi index).

**5. Audit log task yang dihapus tetap dipertahankan.**
Ketika task dihapus, log-nya tidak ikut terhapus dari array. Ini intentional — audit log adalah catatan historis, bukan data turunan dari task. Di sisi frontend, log task yang sudah dihapus memang tidak bisa diakses lagi lewat UI (karena task-nya tidak muncul), tapi backend tetap menyimpannya.

---

## Trade-off yang Dibuat

### 1. In-memory vs database
**Dipilih:** In-memory store dengan `Map` dan `Array`.

**Trade-off:** Data tidak persisten, tidak bisa scale horizontal. Tapi untuk scope ini, ini membuat kode jauh lebih mudah dibaca dan tidak memerlukan dependency tambahan. Struktur `inMemory.ts` sebagai abstraction layer memastikan bahwa kalau nanti perlu diganti ke PostgreSQL atau SQLite, perubahannya terlokalisir hanya di satu file.

### 2. Fetch ulang semua task vs optimistic update
**Dipilih:** Setelah setiap aksi (create, update, delete), frontend memanggil ulang `GET /tasks`.

**Trade-off:** Lebih banyak network request, tapi state antara frontend dan backend selalu sinkron — tidak ada risiko UI menampilkan data yang stale atau berbeda dengan server. Untuk aplikasi internal dengan user terbatas, ini jauh lebih aman dan lebih mudah di-debug daripada optimistic update yang butuh rollback logic.

### 3. Validasi domain hanya di backend
**Dipilih:** Validasi urutan status dilakukan di backend. Frontend hanya menampilkan tombol untuk status berikutnya yang valid, tapi tidak memblokir request secara eksplisit.

**Trade-off:** UX sedikit kurang responsif (butuh round-trip ke server untuk tahu transisi gagal), tapi backend sebagai single source of truth untuk business rule jauh lebih aman. Validasi di frontend bisa desync kalau business rule berubah.

### 4. Error handling yang minimal di UI
**Dipilih:** Error ditampilkan sebagai teks inline di dekat komponen yang relevan, bukan toast/snackbar sistem.

**Trade-off:** Lebih sederhana dan mudah diimplementasi, tapi kurang konsisten dari sisi UX. Untuk skala ini, ini cukup — tujuannya mendemonstrasikan data flow, bukan design system.

---

## Kalau Ada Waktu Lebih

Urutan prioritas kalau waktu pengerjaan lebih panjang:

1. **Persistent storage** — Ganti in-memory store dengan SQLite via `better-sqlite3`. Tidak butuh server terpisah, cukup satu file database, dan perubahan hanya di `inMemory.ts`.

2. **Filter & sort task** — Filter berdasarkan status (misalnya: "tampilkan hanya in_progress"), sort berdasarkan tanggal dibuat atau diupdate. Ini fitur yang paling sering dibutuhkan di task manager nyata.

3. **Shared types package** — Buat `packages/shared` dengan TypeScript project references supaya types tidak duplikasi manual antara frontend dan backend.

4. **Input validation middleware** — Saat ini validasi tersebar di tiap route handler. Lebih rapi kalau menggunakan `zod` untuk schema validation yang reusable dan error message yang konsisten.

5. **Unit test untuk business logic** — Terutama untuk validasi transisi status dan idempotency check di `taskRouter.ts`. Logic ini cukup krusial dan mudah ditest secara isolated.

---

## Pertanyaan Teknis

### Bagaimana kamu memastikan audit log tidak ter-modifikasi?

Ada dua lapisan perlindungan yang diterapkan:

**Lapisan 1 — API design (by design, tidak ada endpoint untuk modifikasi log).**
Di `taskRouter.ts`, tidak ada route `PUT /audit-logs/:id` atau `DELETE /audit-logs/:id`. Audit log hanya bisa dibaca via `GET /tasks/:id/audit-logs`. Ini berarti bahkan kalau ada bug di frontend atau request yang salah, tidak ada jalan untuk memodifikasi log lewat API.

**Lapisan 2 — Store design (append-only array).**
Di `inMemory.ts`, objek `store` hanya mengekspos method `appendAuditLog()` dan dua method `get`. Tidak ada `updateAuditLog()`, tidak ada `deleteAuditLog()`. Karena `auditLogs` adalah variabel private di module scope, satu-satunya cara menulis ke array itu adalah lewat `appendAuditLog()`.

```typescript
// store.ts — audit log hanya bisa ditambahkan, tidak bisa diubah/dihapus
appendAuditLog(log: AuditLog): AuditLog {
  auditLogs.push(log);
  return log;
},
// Tidak ada updateAuditLog(), tidak ada deleteAuditLog()
```

**Kalau ini production system**, lapisan tambahan yang akan ditambahkan:
- Database dengan constraint `immutable` atau `INSERT-only` permission untuk tabel audit log
- Hashing setiap log entry (chained hash seperti blockchain sederhana) sehingga modifikasi apapun bisa terdeteksi
- Write-ahead log atau event sourcing agar log adalah sumber kebenaran, bukan tabel biasa yang bisa di-UPDATE

---

### Bagian mana yang paling berisiko jika digunakan banyak user?

**In-memory store adalah titik risiko terbesar**, dengan dua masalah utama:

**Race condition pada concurrent writes.** JavaScript runtime Node.js memang single-threaded, jadi dalam satu proses tidak ada true concurrent write. Tapi kalau ada dua request yang masuk hampir bersamaan — misalnya dua user mengubah status task yang sama dalam milidetik yang berdekatan — urutan eksekusi bergantung pada event loop scheduler, bukan pada siapa yang "seharusnya menang". Tidak ada locking mechanism.

Contoh skenario:
```
User A membaca task status: "pending"   ← snapshot lama
User B mengubah ke "in_progress"        ← berhasil
User A (dengan snapshot lama) mengubah ke "in_progress" juga ← seharusnya gagal karena sudah in_progress
```
Dalam implementasi saat ini, request User A akan ditolak karena idempotency check (`task.status === newStatus`), tapi ini hanya kebetulan — bukan karena ada locking yang benar.

**Data hilang saat restart.** Semua data hilang kalau proses Node.js crash atau di-restart. Untuk production, ini tidak acceptable.

**Solusi kalau harus scale:**
- Gunakan database dengan row-level locking (PostgreSQL `SELECT FOR UPDATE`)
- Atau gunakan optimistic locking dengan version/timestamp field di setiap task
- Pisahkan read dan write path kalau traffic tinggi (tapi ini sudah over-engineering untuk task ini)

---

### Jika berkembang menjadi sistem besar, bagian mana yang di-refactor terlebih dahulu?

**Urutan prioritas refactor:**

**1. `inMemory.ts` → Database layer dengan repository pattern.**
Ini yang paling mendesak karena menyentuh dua masalah sekaligus: persistence dan concurrent access. Refactor-nya relatif terlokalisir karena `store` sudah berperan sebagai abstraction layer — router tidak perlu tahu storage apa yang dipakai di baliknya. Cukup ganti implementasi `inMemory.ts` dengan repository yang memanggil database driver.

**2. `taskRouter.ts` → Pisahkan ke Router + Service layer.**
Saat ini satu file menangani HTTP parsing, validasi input, business logic (validasi transisi, idempotency), dan pemanggilan store. Kalau logika bisnis bertambah (misal: notifikasi saat status berubah, SLA tracking, assignment ke user tertentu), file ini akan cepat jadi terlalu besar. Service layer memisahkan "apa yang diminta HTTP" dari "apa yang dilakukan sistem".

**3. Types duplikasi → Shared package.**
Ini risiko yang rendah sekarang tapi akan terasa menyakitkan nanti: kalau ada perubahan di `Task` interface di backend tapi lupa diupdate di frontend, TypeScript tidak akan menangkap error itu sampai runtime. Solusinya adalah monorepo dengan `packages/shared` dan TypeScript project references.

**Yang sengaja tidak di-refactor dulu:** error handling di frontend (sudah cukup fungsional), dan struktur komponen React (sudah cukup modular untuk skala ini). Over-refactoring di area yang tidak bermasalah lebih berbahaya daripada bermanfaat.