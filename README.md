# Setarain — Pembagi Kelompok Adil & Setara Gender (SDG 5)

**Lomba Vibe Coding — Classmeet Semester Ganjil SMK Telkom Purwokerto 2026**

- **Kelas:** XI PPLG 1
- **Tema SDG:** SDG 5 — Gender Equality (Kesetaraan Gender)
- **Anggota Tim:**
  1. Khalila Adzani (Absen 16)
  2. Muhammad Ghani Aqila (Absen 22)
  3. Rafif Arga Pratama (Absen 28)

---

## Deskripsi Produk

**Setarain** adalah aplikasi web pembagi kelompok kelas, proyek IT, dan kepanitiaan yang dirancang khusus untuk mewujudkan **SDG 5 (Gender Equality)** langsung dari ruang kelas.

Berbeda dari *randomizer* kelompok biasa, Setarain menyelesaikan 3 ketimpangan nyata di kerja kelompok sekolah:
1. **Mode Anti-Isolasi Gender:** Mencegah satu siswa dari gender minoritas terisolasi sendirian di antara kelompok mayoritas (dipasangkan minimal ber-2 bila jumlah memungkinkan).
2. **Peran Anti-Stereotip & Rotasi Kepemimpinan:** Menyeimbangkan jumlah Ketua Perempuan & Laki-laki serta peran teknis (seperti Coder/Teknis & Desain) tanpa stereotip gender, dengan riwayat rotasi kepemimpinan di browser (`localStorage`).
3. **Fairness Score Real-Time & Bukti Perbandingan:** Menghitung skor keadilan (0–100) secara transparan—bahkan saat guru menukar anggota secara manual—serta menyediakan simulasi perbandingan langsung **Setarain vs Pengacak Biasa**.

---

## Cara Menjalankan (100% Lokal & Bisa Offline)

Tidak membutuhkan database, server khusus, atau instalasi library apa pun:

1. Buka folder `XI_PPLG_1_Setarain`.
2. **Klik dua kali** file `index.html` untuk langsung membukanya di Chrome / Edge / browser modern.
3. *(Opsional)* Bisa juga dijalankan melalui VS Code **Live Server** atau `npx serve .`.

---

## Struktur File

- `index.html` — Struktur utama antarmuka Setarain
- `css/styles.css` — Sistem desain & styling responsif + cetak PDF
- `js/presets.js` — Data preset demo kelas SMK Telkom & template peran
- `js/algorithm.js` — Algoritma pembagian adil, Anti-Isolasi, Peran Anti-Stereotip, & Fairness Evaluator
- `js/app.js` — Pengendali interaksi UI, Mode Tukar Manual, Riwayat (`localStorage`), & Export WA/CSV
- `PitchDeck_XI_PPLG_1_Setarain.pdf` — Pitch Deck resmi untuk presentasi & penilaian

---

## Pengungkapan Penggunaan AI (Sesuai Ketentuan Lomba)

- **Platform AI yang digunakan:** Google Antigravity (Gemini)
- **Bagian yang dibantu AI:** Eksplorasi konsep SDG 5, penyusunan struktur & implementasi kode HTML/CSS/JavaScript (algoritma anti-isolasi, evaluator skor keadilan, dan antarmuka), serta penyusunan tata letak Pitch Deck.
- **Kontribusi Tim (XI PPLG 1):** Mengidentifikasi masalah nyata pembagian kelompok tidak setara di lingkungan kelas SMK, merumuskan ide utama aplikasi pembagi kelompok berbasis kesetaraan gender, menentukan skenario preset & peran relevan untuk jurusan PPLG/TJKT/OSIS, menguji coba alur aplikasi & keadilan hasil, serta menyiapkan presentasi dan *live demo*.
