/**
 * Setarain — Built-in Class Presets & Role Templates
 * Tim XI PPLG 1 — SMK Telkom Purwokerto (Classmeet Vibe Coding 2026)
 */

window.SetaraPresets = (function () {
  const ROLE_TEMPLATES = {
    pplg: {
      id: 'pplg',
      label: 'Proyek IT / PPLG',
      description: 'Seimbang antara Ketua, Teknis/Coder, UI/UX, & Presenter',
      roles: [
        'Ketua Tim',
        'Teknis / Coder',
        'UI/UX & Desain',
        'Riset & Presenter',
        'QA & Dokumentasi',
        'Analis Sistem'
      ]
    },
    umum: {
      id: 'umum',
      label: 'Tugas Sekolah Umum',
      description: 'Adil untuk diskusi, presentasi, & makalah kelas',
      roles: [
        'Ketua Kelompok',
        'Presenter Utama',
        'Peneliti Materi',
        'Desain & Visual',
        'Notulen & Editor',
        'Koordinator Data'
      ]
    },
    event: {
      id: 'event',
      label: 'Kepanitiaan / OSIS',
      description: 'Hapus stereotip cowok=lapangan, cewek=konsumsi/sekretaris',
      roles: [
        'Koordinator',
        'Teknis & Lapangan',
        'Acara & Kreatif',
        'Humas & Publikasi',
        'Logistik & Alat',
        'Dokumentasi'
      ]
    }
  };

  const CLASS_PRESETS = [
    {
      id: 'xi-pplg-1',
      title: 'XI PPLG 1 (36 Siswa)',
      subtitle: '22 L · 14 P — Simulasi Kelas IT Nyata',
      badge: 'Rekomendasi Demo',
      defaultGroupCount: 6,
      defaultTemplate: 'pplg',
      defaultAntiIsolation: true,
      students: [
        { name: 'Aditya Pratama', gender: 'L', skill: 3 },
        { name: 'Aisyah Nur Ramadhani', gender: 'P', skill: 3 },
        { name: 'Alif Maulana', gender: 'L', skill: 2 },
        { name: 'Alyssa Putri Maharani', gender: 'P', skill: 2 },
        { name: 'Andika Saputra', gender: 'L', skill: 2 },
        { name: 'Aulia Rahma', gender: 'P', skill: 3 },
        { name: 'Bagas Kurniawan', gender: 'L', skill: 1 },
        { name: 'Bintang Ramadhan', gender: 'L', skill: 2 },
        { name: 'Cinta Aurelia', gender: 'P', skill: 2 },
        { name: 'Daffa Rizky', gender: 'L', skill: 3 },
        { name: 'Dea Salsabila', gender: 'P', skill: 1 },
        { name: 'Dimas Arya', gender: 'L', skill: 2 },
        { name: 'Eka Prasetyo', gender: 'L', skill: 1 },
        { name: 'Fadhil Akbar', gender: 'L', skill: 3 },
        { name: 'Farah Nabila', gender: 'P', skill: 3 },
        { name: 'Khalila Adzani', gender: 'P', skill: 3 },
        { name: 'Galang Permana', gender: 'L', skill: 2 },
        { name: 'Hana Khairunnisa', gender: 'P', skill: 2 },
        { name: 'Ilham Hidayat', gender: 'L', skill: 2 },
        { name: 'Intan Permatasari', gender: 'P', skill: 2 },
        { name: 'Kevin Wijaya', gender: 'L', skill: 3 },
        { name: 'Muhammad Ghani Aqila', gender: 'L', skill: 3 },
        { name: 'Lutfi Hakim', gender: 'L', skill: 1 },
        { name: 'Meylani Kusuma', gender: 'P', skill: 2 },
        { name: 'Nadia Azzahra', gender: 'P', skill: 3 },
        { name: 'Naufal Firdaus', gender: 'L', skill: 2 },
        { name: 'Putri Wulandari', gender: 'P', skill: 1 },
        { name: 'Rafif Arga Pratama', gender: 'L', skill: 3 },
        { name: 'Raka Mahendra', gender: 'L', skill: 2 },
        { name: 'Rani Oktaviani', gender: 'P', skill: 2 },
        { name: 'Reza Pahlevi', gender: 'L', skill: 1 },
        { name: 'Rizki Fadillah', gender: 'L', skill: 2 },
        { name: 'Salsa Dewi', gender: 'P', skill: 2 },
        { name: 'Satria Nugroho', gender: 'L', skill: 2 },
        { name: 'Taufik Hidayah', gender: 'L', skill: 1 },
        { name: 'Yusuf Alfarizi', gender: 'L', skill: 2 }
      ]
    },
    {
      id: 'tjkt-minoritas',
      title: 'Kelas TJKT Minoritas (30 Siswa)',
      subtitle: '24 L · 6 P — Uji Mode Anti-Isolasi',
      badge: 'Uji Anti-Isolasi',
      defaultGroupCount: 6,
      defaultTemplate: 'pplg',
      defaultAntiIsolation: true,
      students: [
        { name: 'Agung Setiawan', gender: 'L', skill: 2 },
        { name: 'Anisa Fitriani', gender: 'P', skill: 3 },
        { name: 'Arif Budiman', gender: 'L', skill: 3 },
        { name: 'Bayu Segara', gender: 'L', skill: 2 },
        { name: 'Bima Sakti', gender: 'L', skill: 1 },
        { name: 'Cahya Ramadhan', gender: 'L', skill: 2 },
        { name: 'Dina Safitri', gender: 'P', skill: 2 },
        { name: 'Danu Wicaksono', gender: 'L', skill: 3 },
        { name: 'Edo Kurnia', gender: 'L', skill: 2 },
        { name: 'Fajar Nugraha', gender: 'L', skill: 1 },
        { name: 'Farel Putra', gender: 'L', skill: 2 },
        { name: 'Gita Lestari', gender: 'P', skill: 3 },
        { name: 'Gilang Prasetya', gender: 'L', skill: 3 },
        { name: 'Hafiz Alamsyah', gender: 'L', skill: 2 },
        { name: 'Hendra Wijaya', gender: 'L', skill: 1 },
        { name: 'Irfan Maulana', gender: 'L', skill: 2 },
        { name: 'Joko Santoso', gender: 'L', skill: 2 },
        { name: 'Kayla Melati', gender: 'P', skill: 2 },
        { name: 'Kurnia Sandi', gender: 'L', skill: 3 },
        { name: 'Lukman Hakim', gender: 'L', skill: 1 },
        { name: 'Maulana Yusuf', gender: 'L', skill: 2 },
        { name: 'Nabil Ramadhan', gender: 'L', skill: 3 },
        { name: 'Nayla Syifa', gender: 'P', skill: 3 },
        { name: 'Oki Firmansyah', gender: 'L', skill: 2 },
        { name: 'Pandu Pratama', gender: 'L', skill: 1 },
        { name: 'Rendi Saputra', gender: 'L', skill: 2 },
        { name: 'Rio Febrian', gender: 'L', skill: 3 },
        { name: 'Syifa Aulia', gender: 'P', skill: 1 },
        { name: 'Teguh Wibowo', gender: 'L', skill: 2 },
        { name: 'Wahyu Hidayat', gender: 'L', skill: 2 }
      ]
    },
    {
      id: 'panitia-classmeet',
      title: 'Panitia Classmeet (24 Siswa)',
      subtitle: '12 L · 12 P — Uji Peran Anti-Stereotip',
      badge: '50:50 Setara',
      defaultGroupCount: 4,
      defaultTemplate: 'event',
      defaultAntiIsolation: true,
      students: [
        { name: 'Danish Attar', gender: 'L', skill: 3 },
        { name: 'Lovely Nahda', gender: 'P', skill: 3 },
        { name: 'Raffael Christiano', gender: 'L', skill: 3 },
        { name: 'Devita Cinta', gender: 'P', skill: 2 },
        { name: 'Naufal Mirza', gender: 'L', skill: 2 },
        { name: 'Griselda Felixia', gender: 'P', skill: 3 },
        { name: 'Haidar Ibrahim', gender: 'L', skill: 2 },
        { name: 'Jennie Syahda', gender: 'P', skill: 2 },
        { name: 'Ikraam Alwahid', gender: 'L', skill: 3 },
        { name: 'Earlene Nuri', gender: 'P', skill: 3 },
        { name: 'Zanuar Irayan', gender: 'L', skill: 2 },
        { name: 'Nyimas Ayu', gender: 'P', skill: 2 },
        { name: 'Raffel Reyndra', gender: 'L', skill: 1 },
        { name: 'Sindi Dwi', gender: 'P', skill: 2 },
        { name: 'Rakeh Yusuf', gender: 'L', skill: 2 },
        { name: 'Airin Kartika', gender: 'P', skill: 3 },
        { name: 'Eggi Setiawan', gender: 'L', skill: 1 },
        { name: 'An In Seo', gender: 'P', skill: 2 },
        { name: 'Muhammad Ghani', gender: 'L', skill: 3 },
        { name: 'Khalila Adzani', gender: 'P', skill: 3 },
        { name: 'Rafif Arga', gender: 'L', skill: 2 },
        { name: 'Rania Putri', gender: 'P', skill: 1 },
        { name: 'Bramantyo Adi', gender: 'L', skill: 2 },
        { name: 'Zahra Amelia', gender: 'P', skill: 2 }
      ]
    },
    {
      id: 'mini-demo',
      title: 'Mini Demo Cepat (12 Siswa)',
      subtitle: '6 L · 6 P — Enak Diedit Live di Depan Juri',
      badge: 'Live Edit',
      defaultGroupCount: 3,
      defaultTemplate: 'umum',
      defaultAntiIsolation: true,
      students: [
        { name: 'Khalila Adzani', gender: 'P', skill: 3 },
        { name: 'Muhammad Ghani', gender: 'L', skill: 3 },
        { name: 'Rafif Arga', gender: 'L', skill: 3 },
        { name: 'Aisyah Ramadhani', gender: 'P', skill: 2 },
        { name: 'Daffa Rizky', gender: 'L', skill: 2 },
        { name: 'Farah Nabila', gender: 'P', skill: 3 },
        { name: 'Bagas Kurniawan', gender: 'L', skill: 1 },
        { name: 'Hana Khairunnisa', gender: 'P', skill: 2 },
        { name: 'Kevin Wijaya', gender: 'L', skill: 2 },
        { name: 'Nadia Azzahra', gender: 'P', skill: 1 },
        { name: 'Raka Mahendra', gender: 'L', skill: 2 },
        { name: 'Sinta Wulandari', gender: 'P', skill: 2 }
      ]
    }
  ];

  const SEED_HISTORY = [
    {
      id: 'seed-hist-1',
      title: 'XI PPLG 1 — Proyek Basis Data (Minggu Lalu)',
      date: '06 Des 2026 · 08:15 WIB',
      classPreset: 'XI PPLG 1',
      templateLabel: 'Proyek IT / PPLG',
      fairnessScore: 95,
      totalStudents: 36,
      groupCount: 6,
      leaderP: 3,
      leaderL: 3,
      isolatedCount: 0,
      leaders: [
        { name: 'Aisyah Nur Ramadhani', gender: 'P', group: 'Kelompok 1' },
        { name: 'Daffa Rizky', gender: 'L', group: 'Kelompok 2' },
        { name: 'Farah Nabila', gender: 'P', group: 'Kelompok 3' },
        { name: 'Kevin Wijaya', gender: 'L', group: 'Kelompok 4' },
        { name: 'Nadia Azzahra', gender: 'P', group: 'Kelompok 5' },
        { name: 'Fadhil Akbar', gender: 'L', group: 'Kelompok 6' }
      ]
    }
  ];

  return {
    ROLE_TEMPLATES,
    CLASS_PRESETS,
    SEED_HISTORY
  };
})();
